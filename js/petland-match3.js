/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.3 — 오락실 신작 「스위트 팡팡!」 (Royal Match 스타일)
   8×8 보드 · 30단계 · 콤보 캐스케이드 · 4줄 로켓(row/col) · L/T 폭탄 · 5줄 무지개 간식 · 콤보/점수 · 목표 수집 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
/* v90(?v=90): querySelector 캐시 — 매 프레임 호출 GC 절감 (연결 끊긴 노드만 재조회) */
const _elCache = new Map();
const $ = (s) => { let e = _elCache.get(s); if (e && e.isConnected) return e; e = document.querySelector(s); if (e) _elCache.set(s, e); else _elCache.delete(s); return e; };
const Sfx = () => window.GameAudio || {};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wait = (ms) => new Promise(r => setTimeout(r, ms * (M3._slow || 1)));

/* ---------------- v104(#56495 · 43641): 매치-3 실기기 피드백 — 흰 보드 배경·테두리 제거 · 퍼즐 확대 · 힌트 버튼 딥틸 ---------------- */
const V104_M3_CSS = [
  'html.v104m3 body #arcadePlay[data-game="match3"] #match3Hud .m3-wrap,',
  'html.v104m3 body #arcadePlay.v59[data-game="match3"] #match3Hud.on .m3-wrap { background: transparent !important; background-image: none !important; border: 0 !important; box-shadow: none !important; border-radius: 0 !important; padding: 0 !important; }',
  'html.v104m3 body #arcadePlay[data-game="match3"] #match3Hud #m3Board,',
  'html.v104m3 body #arcadePlay.v59[data-game="match3"] #match3Hud.on #m3Board { background: transparent !important; background-image: none !important; border: 0 !important; box-shadow: none !important; border-radius: 0 !important; padding: 0 !important; }',
  '@media (orientation: portrait) {',
  '  html.v104m3 body #arcadePlay.v59[data-game="match3"] #match3Hud.on { padding: calc(var(--v59-top) + 144px) 8px max(8px, env(safe-area-inset-bottom, 0px)) !important; gap: 6px !important; }',
  '}',
  'html.v104m3 body #arcadePlay[data-game="match3"] #match3Hud #m3HintBtn,',
  'html.v104m3 body #arcadePlay.v59[data-game="match3"] #match3Hud.on #m3HintBtn { background: #0F766E !important; background-image: none !important; color: #FFF8EC !important; border: 0 !important; opacity: 1 !important; box-shadow: 0 3px 10px rgba(15, 118, 110, .24) !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }',
  'html.v104m3 body #arcadePlay.v59[data-game="match3"] #match3Hud.on #m3HintBtn:active { box-shadow: 0 1px 6px rgba(15, 118, 110, .24) !important; }'
].join('\n');
function injectV104Match3Style(){
  try {
    document.documentElement.classList.add('v104m3');
    if (document.getElementById('v104Match3Style')) return;
    const st = document.createElement('style'); st.id = 'v104Match3Style'; st.textContent = V104_M3_CSS;
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
}

/* ---------------- v112(#57317): 매치-3 하단 안내 바·힌트 보기 크림 1톤 + 드롭섀도우 청소 + 자동 섞기 토스트 ----------------
   밝은 크림/파스텔 배경 위 탁한 text-shadow 제거(none + 딥틸 #1E5B52) · 어두운 칩 위 숫자만 미세 단일 그림자 유지 */
const V112_M3_SEL = 'html.v104m3.v112m3 body #arcadePlay[data-game="match3"]';
const V112_M3_SEL59 = 'html.v104m3.v112m3 body #arcadePlay.v59[data-game="match3"]';
const V112_M3_CSS = [
  /* ① 하단 안내 바 — 밝은 크림 1톤 · 딥틸 글씨 · 탁한 그림자 0 */
  V112_M3_SEL + ' #match3Hud #m3Hint {',
  '  background: #FFF8EC !important; background-image: none !important; color: #0F766E !important;',
  '  text-shadow: none !important; border: 0 !important; box-shadow: 0 2px 8px rgba(24,44,42,.12) !important;',
  '  -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
  '  padding: 6px 14px !important; border-radius: 999px !important;',
  '  font-weight: 800 !important; letter-spacing: 0 !important;',
  '}',
  /* ② 힌트 보기 — 다크/딥틸 버튼 → 크림 1톤 카드 · 딥틸 글씨 · 대칭 여백(0 24px · 40px) */
  V112_M3_SEL + ' #match3Hud #m3HintBtn {',
  '  background: #FFF8EC !important; background-image: none !important; color: #0F766E !important;',
  '  text-shadow: none !important; border: 0 !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
  '  padding: 0 24px !important; border-radius: 999px !important; height: 40px !important; min-height: 40px !important;',
  '  display: inline-flex !important; align-items: center !important; justify-content: center !important;',
  '  font: 900 13px/1 \'Jalnan\', \'YGJalnan\', \'여기어때 잘난체\', sans-serif !important; letter-spacing: 0 !important;',
  '  box-shadow: 0 2px 8px rgba(24,44,42,.14) !important;',
  '}',
  V112_M3_SEL + ' #match3Hud #m3HintBtn:active { box-shadow: 0 1px 4px rgba(24,44,42,.16) !important; }',
  /* v59 초슬림 모드(세로): 같은 크림 1톤 유지 · 힌트 바↔버튼 8px 균일 */
  V112_M3_SEL59 + ' #match3Hud.on #m3Hint {',
  '  background: #FFF8EC !important; color: #0F766E !important; text-shadow: none !important; border: 0 !important;',
  '  box-shadow: 0 2px 8px rgba(24,44,42,.12) !important; padding: 6px 14px !important; margin: 0 !important; border-radius: 999px !important;',
  '  font-weight: 800 !important;',
  '}',
  V112_M3_SEL59 + ' #match3Hud.on #m3HintBtn {',
  '  background: #FFF8EC !important; color: #0F766E !important; text-shadow: none !important; border: 0 !important;',
  '  box-shadow: 0 2px 8px rgba(24,44,42,.14) !important; margin: 0 !important; padding: 0 24px !important;',
  '  height: 40px !important; min-height: 40px !important; border-radius: 999px !important;',
  '  -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
  '}',
  V112_M3_SEL59 + ' #match3Hud.on #m3HintBtn:active { box-shadow: 0 1px 4px rgba(24,44,42,.16) !important; }',
  '@media (orientation: portrait) and (max-width: 345px) {',
  '  ' + V112_M3_SEL59 + ' #match3Hud.on #m3Hint { padding: 5px 10px !important; border-radius: 14px !important; }',
  '}',
  /* ③ 매치-3 상단 "이동 N · STAGE N" — 밝은 베이커리 배경 위 흰 글씨+검정 드롭섀도우 → 딥틸 + 깨끗한 1px 하이라이트 */
  'html.v104m3.v112m3 body #arcadePlay.v59 #v59Hud[data-game="match3"] .v59-center b {',
  '  color: #0F766E !important; text-shadow: 0 1px 0 rgba(252,250,247,.72) !important;',
  '}',
  'html.v104m3.v112m3 body #arcadePlay.v59 #v59Hud[data-game="match3"] .v59-center b.low { color: #C2413B !important; }',
  'html.v104m3.v112m3 body #arcadePlay.v59 #v59Hud[data-game="match3"] .v59-center span {',
  '  color: #0F766E !important; text-shadow: 0 1px 0 rgba(252,250,247,.66) !important; font-weight: 800 !important;',
  '}',
  /* ④ 어두운 칩(점수·피버) 위 숫자만 미세 단일 그림자 유지 */
  'html.v104m3.v112m3 body #arcadePlay.v59 #v59Hud[data-game="match3"] .v59-chip em,',
  'html.v104m3.v112m3 body #arcadePlay.v59 #v59Hud[data-game="match3"] .v59-chip b { text-shadow: 0 1px 2px rgba(8, 48, 44, .42) !important; }',
  /* ⑤ 자동 섞기 토스트 — 딥틸 슬림 1줄(32px) · 최대 1개 */
  V112_M3_SEL + ' .m3-toast {',
  '  position: absolute !important; left: 50% !important; top: 10px !important; transform: translateX(-50%);',
  '  display: inline-flex !important; align-items: center !important; justify-content: center !important;',
  '  height: 32px !important; max-height: 32px !important; padding: 0 14px !important; box-sizing: border-box !important;',
  '  max-width: calc(100% - 24px) !important; border-radius: 14px !important; border: 0 !important;',
  '  background: rgba(30,91,82,.92) !important; background-image: none !important; color: #FFF8EC !important;',
  '  font: 800 13px/1 \'Jalnan\', \'YGJalnan\', \'여기어때 잘난체\', sans-serif !important; letter-spacing: .01em !important;',
  '  text-shadow: none !important; white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important;',
  '  pointer-events: none !important; z-index: 16 !important; box-shadow: 0 4px 14px rgba(12,32,28,.22) !important;',
  '  animation: m3ToastIn .22s cubic-bezier(.2,1.35,.4,1) both !important;',
  '}',
  '@keyframes m3ToastIn { from { opacity: 0; transform: translateX(-50%) translateY(-6px) scale(.94); } to { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); } }',
  '@media (prefers-reduced-motion: reduce) {',
  '  ' + V112_M3_SEL + ' .m3-toast { animation: none !important; }',
  '}'
].join('\n');
function injectV112Match3Style(){
  try {
    document.documentElement.classList.add('v112m3');
    if (document.getElementById('v112Match3Style')) return;
    const st = document.createElement('style'); st.id = 'v112Match3Style'; st.textContent = V112_M3_CSS;
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
}

/* ---------------- v117(#58397 · #58407 · #58474 · 43718): 매치-3 애니팡식 팝 마감 ----------------
   ① 상단 HUD 1줄 통합 — ← 줄에 목표 칩(도넛 10/22 · 컵케이크 15/23 · ▾)을 합류(보드 세로 확대)
      · '이동 N' 은 좌(Lv 칩)↔우(점수/피버 칩) 여유 밴드 안에 중앙 정렬(8px 간격 보장 · 길면 자동 축소)
   ② 콤보/연쇄 POP — 반투명·타일 중앙 덮개 제거 → 불투명 스티커 1개만, 목표 줄↔보드 사이 전용 여백 레인에 팝
   ③ 거대 흰 규칙 안내 바 접기 — 기본 규칙은 숨기고 작은 '?' 버튼(탭 시 미니 도움말 시트)으로 이동
      · 힌트 보기 버튼 딥틸 #0F766E 1톤 · 동적 경고(마지막 한 수 등)만 슬림 크림 알약 유지
   ④ 특수 블록 생성/변신·발동 — 0.7→1.25→1.0 탄성 스케일 + 반짝임 별 파티클 */
const V117_M3_SEL = 'html.v117m3.v104m3.v112m3 body #arcadePlay[data-game="match3"]';
const V117_M3_SEL59 = 'html.v117m3.v104m3.v112m3 body #arcadePlay.v59[data-game="match3"]';
const V117_M3_CSS = [
  /* v117 통합 보정: 도움말 시트는 match3 전용 — 다른 게임(rush 등)으로 갈 때 data-game 셀렉터가 풀려 원시 DOM 이 노출되던 문제 차단 */
  'html body #arcadePlay #m3HelpSheet { display: none !important; }',
  /* ① 상단 HUD 1줄 통합 + POP 레인 34px */
  '@media (orientation: portrait) {',
  '  html.v117m3.v104m3.v112m3 body #arcadePlay.v59[data-game="match3"]#arcadePlay #match3Hud.on {',
  '    padding-top: calc(var(--hud-r2) + 40px + var(--hud-row-gap) + 34px) !important;',
  '  }',
  '  ' + V117_M3_SEL59 + ' #v59Hud[data-game="match3"] .v59-slots {',
  '    top: var(--hud-r2) !important; left: 60px !important; right: auto !important;',
  '    height: 40px !important; max-width: calc(100vw - 66px) !important; align-items: center !important; gap: 5px !important;',
  '  }',
  '  ' + V117_M3_SEL59 + ' #v59Hud[data-game="match3"] .v59-slots .m3-goal {',
  '    height: 34px !important; padding: 0 9px 0 4px !important; gap: 4px !important; box-sizing: border-box !important;',
  '  }',
  '  ' + V117_M3_SEL59 + ' #v59Hud[data-game="match3"] .v59-slots .m3-goal .m3-goal-ico { width: 26px !important; height: 26px !important; }',
  '  ' + V117_M3_SEL59 + ' #v59Hud[data-game="match3"] .v59-slots .m3-goal .m3-goal-ico img { width: 23px !important; height: 23px !important; }',
  '  ' + V117_M3_SEL59 + ' #v59Hud[data-game="match3"] .v59-slots .m3-goal b { font: 900 13px/1 \'Jalnan\', sans-serif !important; }',
  '  ' + V117_M3_SEL59 + ' #v59Hud[data-game="match3"] .v59-slots .m3-goal small { font: 700 11.5px/1 \'Jalnan\', sans-serif !important; }',
  '  ' + V117_M3_SEL59 + ' #v59Hud[data-game="match3"] .v59-slots .v59-more {',
  '    width: 36px !important; height: 36px !important; min-width: 36px !important; margin-left: 1px !important;',
  '    pointer-events: auto !important;',
  '  }',
  '  ' + V117_M3_SEL59 + ' #v59Hud[data-game="match3"] .v59-slots .v59-more svg { width: 22px !important; height: 22px !important; }',
  '  ' + V117_M3_SEL59 + ' #v59Hud[data-game="match3"] .v59-center {',
  '    left: var(--m3c-l, 60px) !important; right: var(--m3c-r, 150px) !important; top: var(--hud-r1) !important;',
  '    transform: none !important; width: auto !important; max-width: none !important;',
  '    align-items: center !important; gap: var(--hud-sub-gap) !important;',
  '  }',
  '  ' + V117_M3_SEL59 + ' #v59Hud[data-game="match3"] .v59-center b {',
  '    font-size: var(--m3c-fs, 26px) !important; line-height: 1.04 !important; white-space: nowrap !important;',
  '  }',
  '  ' + V117_M3_SEL59 + ' #v59Hud[data-game="match3"] .v59-center span { max-width: 100% !important; }',
  '}',
  '@media (orientation: portrait) and (max-width: 360px) {',
  '  ' + V117_M3_SEL59 + ' #v59Hud[data-game="match3"] .v59-slots { left: 56px !important; gap: 4px !important; }',
  '  ' + V117_M3_SEL59 + ' #v59Hud[data-game="match3"] .v59-slots .m3-goal { height: 32px !important; padding: 0 7px 0 3px !important; gap: 3px !important; }',
  '  ' + V117_M3_SEL59 + ' #v59Hud[data-game="match3"] .v59-slots .m3-goal .m3-goal-ico { width: 22px !important; height: 22px !important; }',
  '  ' + V117_M3_SEL59 + ' #v59Hud[data-game="match3"] .v59-slots .m3-goal .m3-goal-ico img { width: 20px !important; height: 20px !important; }',
  '  ' + V117_M3_SEL59 + ' #v59Hud[data-game="match3"] .v59-slots .m3-goal b { font-size: 12px !important; }',
  '  ' + V117_M3_SEL59 + ' #v59Hud[data-game="match3"] .v59-slots .m3-goal small { font-size: 11px !important; }',
  '}',
  /* ② 콤보/연쇄 불투명 스티커 POP — 목표 줄↔보드 사이 여백 레인 · 동시 1개 */
  V117_M3_SEL + ' .m3-pop-layer { position: absolute !important; inset: 0 !important; pointer-events: none !important; z-index: 30 !important; overflow: visible !important; }',
  V117_M3_SEL + ' .m3-combo-pop {',
  '  position: absolute !important; transform: translate(-50%, -50%);',
  '  display: inline-flex !important; align-items: center !important; justify-content: center !important; gap: 6px !important;',
  '  box-sizing: border-box !important; height: 30px !important; max-height: 30px !important; padding: 0 12px !important; border-radius: 999px !important;',
  '  background: #0F766E !important; background-image: linear-gradient(180deg, #12897F 0%, #0F766E 62%, #0B5E58 100%) !important;',
  '  border: 2px solid #F59E0B !important; box-shadow: 0 3px 0 rgba(11,94,88,.55), 0 6px 14px rgba(15,118,110,.28) !important;',
  '  color: #FFF8EC !important; opacity: 1; pointer-events: none !important; white-space: nowrap !important;',
  '  font-family: \'Jalnan\', \'YGJalnan\', \'여기어때 잘난체\', sans-serif !important;',
  '  will-change: transform, opacity; transform-origin: 50% 50%;',
  '  animation: m3ComboStickerV117 .76s cubic-bezier(.25,1.4,.4,1) both !important;',
  '}',
  V117_M3_SEL + ' .m3-combo-pop .m3-cp-main { font-size: 16px !important; font-weight: 900 !important; line-height: 1 !important; letter-spacing: .06em !important; color: #FFF8EC !important; text-shadow: 0 1.5px 0 rgba(11,94,88,.65) !important; -webkit-text-stroke: 0 !important; }',
  V117_M3_SEL + ' .m3-combo-pop .m3-cp-main i { font-style: normal !important; color: #FFCE5C !important; }',
  V117_M3_SEL + ' .m3-combo-pop .m3-cp-sub { font-size: 11px !important; font-weight: 900 !important; line-height: 1 !important; color: #0F766E !important; background: #FFF8EC !important; border-radius: 999px !important; padding: 3px 7px !important; text-shadow: none !important; }',
  V117_M3_SEL + ' .m3-combo-pop.c3 .m3-cp-main { font-size: 18px !important; }',
  V117_M3_SEL + ' .m3-combo-pop.c4 .m3-cp-main { font-size: 20px !important; }',
  V117_M3_SEL + ' .m3-combo-pop.c5 .m3-cp-main, ' + V117_M3_SEL + ' .m3-combo-pop.c6 .m3-cp-main { font-size: 22px !important; }',
  V117_M3_SEL + ' .m3-combo-pop.c5, ' + V117_M3_SEL + ' .m3-combo-pop.c6 { background: #0F766E !important; background-image: linear-gradient(180deg, #12897F 0%, #0F766E 58%, #0B5E58 100%) !important; border: 2px solid #FFF8EC !important; box-shadow: 0 0 0 3px #F59E0B, 0 6px 16px rgba(15,118,110,.35) !important; }',
  V117_M3_SEL + ' .m3-combo-pop.c5 .m3-cp-main, ' + V117_M3_SEL + ' .m3-combo-pop.c6 .m3-cp-main { color: #FFF8EC !important; text-shadow: 0 1.5px 0 rgba(11,94,88,.65) !important; }',
  V117_M3_SEL + ' .m3-combo-pop.c5 .m3-cp-main i, ' + V117_M3_SEL + ' .m3-combo-pop.c6 .m3-cp-main i { color: #FFCE5C !important; }',
  '@keyframes m3ComboStickerV117 {',
  '  0% { transform: translate(-50%, -50%) scale(.7) rotate(-5deg); opacity: 0; }',
  '  18% { transform: translate(-50%, -50%) scale(1.25) rotate(2deg); opacity: 1; }',
  '  36% { transform: translate(-50%, -50%) scale(.95) rotate(-1deg); opacity: 1; }',
  '  54% { transform: translate(-50%, -50%) scale(1.04) rotate(0deg); opacity: 1; }',
  '  72% { transform: translate(-50%, -50%) scale(1) rotate(0deg); opacity: 1; }',
  '  100% { transform: translate(-50%, -50%) scale(1) rotate(0deg); opacity: 0; }',
  '}',
  /* ②-b 점수·특수 생성 플로팅 — 반투명 글씨 → 불투명 딥틸 알약 (같은 종류 1개만) */
  V117_M3_SEL + ' #m3Float .m3-fl {',
  '  font-family: \'Jalnan\', \'YGJalnan\', \'여기어때 잘난체\', sans-serif !important; font-weight: 900 !important;',
  '  font-size: 13px !important; line-height: 1 !important; letter-spacing: 0 !important;',
  '  color: #FFF8EC !important; -webkit-text-stroke: 0 !important; text-shadow: none !important;',
  '  background: #0F766E !important; background-image: none !important;',
  '  border: 1.5px solid rgba(255,255,255,.95) !important; border-radius: 999px !important;',
  '  padding: 4px 9px !important; box-shadow: 0 2px 6px rgba(10,30,26,.32) !important;',
  '  white-space: nowrap !important;',
  '}',
  V117_M3_SEL + ' #m3Float .m3-fl.sp { background: #0F766E !important; font-size: 12.5px !important; }',
  V117_M3_SEL + ' #m3Float .m3-fl.sc { font-size: 14px !important; background: #0F766E !important; }',
  /* ③ 하단 규칙 바 접기 + '?' 도움말 버튼 + 힌트 보기 딥틸 1톤 */
  V117_M3_SEL + ' #m3Actions { display: contents; }',
  V117_M3_SEL + ' #m3Actions #m3HintBtn {',
  '  background: #0F766E !important; background-image: none !important; color: #FFF8EC !important; border: 0 !important; opacity: 1 !important;',
  '  box-shadow: 0 2px 8px rgba(8,40,36,.28) !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; text-shadow: none !important;',
  '}',
  V117_M3_SEL + ' #m3Actions #m3HintBtn:active { box-shadow: 0 1px 4px rgba(8,40,36,.28) !important; }',
  V117_M3_SEL + ' #m3Actions #m3HelpBtn {',
  '  width: 40px !important; height: 40px !important; min-height: 40px !important; padding: 0 !important; margin: 0 !important;',
  '  border-radius: 999px !important; border: 0 !important; background: #FFF8EC !important; background-image: none !important; color: #0F766E !important;',
  '  box-shadow: 0 2px 8px rgba(24,44,42,.18) !important; display: inline-flex !important; align-items: center !important; justify-content: center !important;',
  '  font: 900 18px/1 \'Jalnan\', \'YGJalnan\', \'여기어때 잘난체\', sans-serif !important; cursor: pointer !important; -webkit-tap-highlight-color: transparent !important;',
  '}',
  V117_M3_SEL + ' #m3Actions #m3HelpBtn:active { transform: scale(.94) !important; }',
  '@media (orientation: portrait) {',
  '  ' + V117_M3_SEL59 + ' #match3Hud.on #m3Hint.m3-rule-hide { display: none !important; }',
  '  ' + V117_M3_SEL59 + ' #match3Hud.on #m3Hint:not(.m3-rule-hide) {',
  '    position: static !important; left: auto !important; right: auto !important; top: auto !important; bottom: auto !important; transform: none !important;',
  '    width: auto !important; max-width: 100% !important; margin: 0 !important; padding: 4px 12px !important; border-radius: 999px !important;',
  '    background: #FFF8EC !important; color: #0F766E !important; border: 0 !important; box-shadow: 0 2px 8px rgba(24,44,42,.14) !important;',
  '    font-family: \'Jalnan\', \'YGJalnan\', sans-serif !important; font-weight: 800 !important; font-size: 12px !important; line-height: 1.25 !important;',
  '    white-space: nowrap !important; word-break: normal !important; overflow: visible !important; text-overflow: clip !important; text-align: center !important;',
  '  }',
  '  ' + V117_M3_SEL59 + ' #match3Hud.on #m3Actions {',
  '    display: flex !important; align-items: center !important; justify-content: center !important; gap: 8px !important;',
  '    flex: 0 0 auto !important; margin: 0 !important; padding: 0 !important; position: relative !important; z-index: 95 !important; pointer-events: auto !important;',
  '  }',
  '  ' + V117_M3_SEL59 + ' #match3Hud.on #m3Actions #m3HintBtn {',
  '    position: static !important; left: auto !important; right: auto !important; top: auto !important; bottom: auto !important; transform: none !important;',
  '    display: inline-flex !important; align-items: center !important; justify-content: center !important;',
  '    height: 40px !important; min-height: 40px !important; padding: 0 24px !important; margin: 0 !important; border-radius: 999px !important;',
  '    background: #0F766E !important; background-image: none !important; color: #FFF8EC !important; border: 0 !important; opacity: 1 !important;',
  '    box-shadow: 0 2px 8px rgba(8,40,36,.28) !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
  '    font: 900 13px/1 \'Jalnan\', \'YGJalnan\', \'여기어때 잘난체\', sans-serif !important; letter-spacing: 0 !important; text-shadow: none !important;',
  '  }',
  '  ' + V117_M3_SEL59 + ' #match3Hud.on #m3Actions #m3HintBtn:active { transform: translateY(2px) !important; box-shadow: 0 1px 4px rgba(8,40,36,.28) !important; }',
  '}',
  /* ③-b 도움말 미니 시트 */
  V117_M3_SEL + ' #m3HelpSheet {',
  '  position: fixed !important; left: 50% !important; bottom: calc(env(safe-area-inset-bottom, 0px) + 112px) !important;',
  '  transform: translateX(-50%) !important; width: min(88vw, 330px) !important; max-width: calc(100vw - 24px) !important; box-sizing: border-box !important;',
  '  padding: 12px 14px 11px !important; border-radius: 20px !important; background: #FFF8EC !important; background-image: none !important;',
  '  color: #0F766E !important; border: 0 !important; box-shadow: 0 12px 32px rgba(12,32,28,.32) !important;',
  '  font-family: \'Jalnan\', \'YGJalnan\', \'여기어때 잘난체\', sans-serif !important; text-align: left !important;',
  '  z-index: 140 !important; display: none !important; pointer-events: auto !important;',
  '}',
  V117_M3_SEL + ' #m3HelpSheet.on { display: block !important; animation: m3HelpIn .18s cubic-bezier(.2,1.3,.4,1) both !important; }',
  '@keyframes m3HelpIn { from { opacity: 0; transform: translateX(-50%) translateY(8px) scale(.96); } to { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); } }',
  V117_M3_SEL + ' #m3HelpSheet .m3-help-head { display: flex !important; align-items: center !important; justify-content: space-between !important; margin: 0 0 8px !important; }',
  V117_M3_SEL + ' #m3HelpSheet .m3-help-head b { font-size: 14px !important; font-weight: 900 !important; color: #0F766E !important; line-height: 1.1 !important; }',
  V117_M3_SEL + ' #m3HelpSheet .m3-help-x { width: 28px !important; height: 28px !important; min-height: 28px !important; padding: 0 !important; border-radius: 999px !important; border: 0 !important; background: #EFECE6 !important; color: #0F766E !important; font: 900 13px/1 \'Jalnan\', sans-serif !important; display: inline-flex !important; align-items: center !important; justify-content: center !important; cursor: pointer !important; }',
  V117_M3_SEL + ' #m3HelpSheet .m3-help-grid { display: grid !important; grid-template-columns: 1fr 1fr !important; gap: 6px !important; }',
  V117_M3_SEL + ' #m3HelpSheet .m3-help-row { display: flex !important; align-items: center !important; gap: 6px !important; padding: 7px 8px !important; border-radius: 13px !important; background: #F3EFE8 !important; min-width: 0 !important; box-sizing: border-box !important; }',
  V117_M3_SEL + ' #m3HelpSheet .m3-help-ico { width: 30px !important; height: 30px !important; flex: 0 0 30px !important; border-radius: 10px !important; background: #FFF8EC !important; display: inline-flex !important; align-items: center !important; justify-content: center !important; overflow: hidden !important; }',
  V117_M3_SEL + ' #m3HelpSheet .m3-help-ico img { width: 26px !important; height: 26px !important; object-fit: contain !important; display: block !important; }',
  V117_M3_SEL + ' #m3HelpSheet .m3-help-tx { display: flex !important; flex-direction: column !important; gap: 2px !important; min-width: 0 !important; }',
  V117_M3_SEL + ' #m3HelpSheet .m3-help-tx b { font-size: 12.5px !important; font-weight: 900 !important; color: #0F766E !important; line-height: 1.1 !important; white-space: nowrap !important; }',
  V117_M3_SEL + ' #m3HelpSheet .m3-help-tx em { font-style: normal !important; font-size: 11.5px !important; font-weight: 700 !important; color: #6E787C !important; line-height: 1.15 !important; white-space: nowrap !important; }',
  V117_M3_SEL + ' #m3HelpSheet .m3-help-tip { margin: 8px 0 0 !important; font-size: 11.5px !important; font-weight: 800 !important; color: #0F766E !important; line-height: 1.3 !important; text-align: center !important; }',
  /* ④ 특수 블록 생성/변신 · 발동 — 탄성 스케일 + 별 반짝임 */
  V117_M3_SEL + ' #m3Board .m3-cell .m3-tile.sp-born { filter: drop-shadow(0 0 10px rgba(255,224,102,.95)) drop-shadow(0 2px 0 rgba(42,30,18,.28)) !important; }',
  V117_M3_SEL + ' #m3Board .m3-cell .m3-tile.blast { animation: m3ElasticBlastV117 .28s cubic-bezier(.3,1.55,.45,1) both !important; }',
  '@keyframes m3ElasticBlastV117 { 0% { transform: scale(.7); } 55% { transform: scale(1.25); filter: brightness(1.35); } 100% { transform: scale(1); } }',
  V117_M3_SEL + ' .m3-star {',
  '  position: absolute !important; pointer-events: none !important;',
  '  background: var(--sc, #FFE066) !important;',
  '  clip-path: polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%) !important;',
  '  filter: drop-shadow(0 0 4px rgba(255,224,102,.9));',
  '  animation: m3StarFlyV117 .54s cubic-bezier(.2,.7,.3,1) both !important;',
  '}',
  '@keyframes m3StarFlyV117 {',
  '  0% { transform: translate(-50%, -50%) scale(.25) rotate(0deg); opacity: 0; }',
  '  22% { opacity: 1; }',
  '  70% { transform: translate(calc(-50% + var(--dx, 0px)), calc(-50% + var(--dy, 0px))) scale(1.15) rotate(120deg); opacity: 1; }',
  '  100% { transform: translate(calc(-50% + var(--dx2, 0px)), calc(-50% + var(--dy2, 0px))) scale(.4) rotate(210deg); opacity: 0; }',
  '}'
].join('\n');
function injectV117Match3Style(){
  try {
    document.documentElement.classList.add('v117m3');
    if (document.getElementById('v117Match3Style')) return;
    const st = document.createElement('style'); st.id = 'v117Match3Style'; st.textContent = V117_M3_CSS;
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
}

/* ---------------- v127: 매치-3 최종 손맛·시각 마감 ----------------
   ① 애니팡식 탄성 팝 — 부풀며 번쩍(1.32) → 오므라짐(.86) → 짜부라져 팡(.12). 특수 발동(pop.blast)도 폭발 후 팡까지 이어지게 보정
   ② 색 대비 — 웜크림 보드 위 타일에 크림 림 + 특수 간식은 허니골드 글로우 (검정·네온 보라 0)
   ③ 콤보 스티커·점수 알약·버튼을 웜크림 #FFF8EC · 딥틸 #0F766E · 허니골드 #F59E0B 1톤으로 통일
   ④ 자동 섞기 토스트는 보드 위 여백 레인으로 올려 보드 첫 줄을 가리지 않게 */
/* 선택자에 #match3Hud를 포함해 기존 arcade-play.css의 3-ID !important 규칙(#arcadePlay #match3Hud #m3Board .m3-cell 등)을 정당하게 덮는다 */
const V127_M3_BASE = 'html.v127m3.v117m3.v104m3.v112m3 body #arcadePlay[data-game="match3"]';
const V127_M3_SEL = V127_M3_BASE + ' #match3Hud';
const V127_M3_SEL59 = V127_M3_BASE + '.v59 #match3Hud.on';
const V127_M3_CHECKER = [1, 3, 5, 7, 10, 12, 14, 16].map(k => V127_M3_SEL + ' #m3Board .m3-cell:nth-child(16n + ' + k + ')').join(', ');
const V127_M3_CSS = [
  /* ① 애니팡식 탄성 팝 */
  V127_M3_SEL + ' #m3Board .m3-cell .m3-tile.pop { animation: m3PopElasticV127 .19s cubic-bezier(.3,1.5,.45,1) forwards !important; }',
  '@keyframes m3PopElasticV127 {',
  '  0% { transform: scale(1) rotate(0deg); filter: brightness(1) saturate(1); }',
  '  34% { transform: scale(1.32) rotate(5deg); filter: brightness(1.7) saturate(1.22) drop-shadow(0 0 6px #FFF8EC); }',
  '  60% { transform: scale(.86) rotate(-3deg); opacity: 1; }',
  '  100% { transform: scale(.12) rotate(4deg); opacity: 0; }',
  '}',
  /* ①-b 특수 발동(pop.blast) — v117 blast가 pop을 덮어 순간이동하듯 사라지던 것 → 탄성 폭발 후 팡 */
  V127_M3_SEL + ' #m3Board .m3-cell .m3-tile.pop.blast { animation: m3PopBlastV127 .19s cubic-bezier(.3,1.55,.4,1) forwards !important; }',
  '@keyframes m3PopBlastV127 {',
  '  0% { transform: scale(.76); filter: brightness(1.1); }',
  '  32% { transform: scale(1.34); filter: brightness(1.8) saturate(1.25) drop-shadow(0 0 8px #F59E0B); }',
  '  58% { transform: scale(.98) rotate(-3deg); opacity: 1; }',
  '  100% { transform: scale(.1) rotate(4deg); opacity: 0; }',
  '}',
  /* ② 색 대비 — 웜크림 림 + 특수 간식 허니골드 글로우 */
  V127_M3_SEL + ' #m3Board .m3-cell .m3-tile { filter: drop-shadow(0 0 1px #FFF8EC) drop-shadow(0 2.5px 0 rgba(42,30,18,.34)); }',
  V127_M3_SEL + ' #m3Board .m3-cell .m3-tile:is(.sp-row,.sp-col,.sp-bomb,.sp-rainbow,.sp-prop) { filter: drop-shadow(0 0 2px #FFF8EC) drop-shadow(0 0 7px #F59E0B) drop-shadow(0 2.5px 0 rgba(42,30,18,.34)) !important; }',
  V127_M3_SEL + ' #m3Board .m3-cell .m3-tile.sp-born { filter: drop-shadow(0 0 3px #FFF8EC) drop-shadow(0 0 10px #F59E0B) drop-shadow(0 2px 0 rgba(42,30,18,.28)) !important; }',
  /* ③ 1톤 — 보드 칸 웜크림 + 허니 체커 */
  V127_M3_SEL + ' #m3Board .m3-cell { background: rgba(255,248,236,.88) !important; border-color: rgba(255,248,236,.98) !important; box-shadow: inset 0 -2px 0 rgba(15,118,110,.10), 0 1px 2px rgba(15,118,110,.08) !important; }',
  V127_M3_CHECKER + ' { background: rgba(245,158,11,.13) !important; }',
  V127_M3_SEL + ' #m3Board .m3-cell.sel, ' + V127_M3_SEL + ' #m3Board .m3-cell.suggested { background: #FFF8EC !important; outline: 3px solid #0F766E !important; outline-offset: -2px; }',
  /* ③-b 콤보 스티커 — 딥틸 알약 · 허니골드 테두리 · 웜크림 글씨 (주황/분홍 그라데이션 제거) */
  V127_M3_SEL + ' .m3-combo-pop { background: #0F766E !important; background-image: linear-gradient(180deg, #12897F 0%, #0F766E 62%, #0B5E58 100%) !important; border: 2px solid #F59E0B !important; box-shadow: 0 3px 0 rgba(11,94,88,.55), 0 6px 14px rgba(15,118,110,.28) !important; max-width: calc(100% - 16px) !important; overflow: hidden !important; }',
  V127_M3_SEL + ' .m3-combo-pop .m3-cp-main { color: #FFF8EC !important; text-shadow: 0 1.5px 0 rgba(11,94,88,.65) !important; }',
  V127_M3_SEL + ' .m3-combo-pop .m3-cp-main i { color: #FFCE5C !important; }',
  V127_M3_SEL + ' .m3-combo-pop .m3-cp-sub { background: #FFF8EC !important; color: #0F766E !important; }',
  V127_M3_SEL + ' .m3-combo-pop.c5, ' + V127_M3_SEL + ' .m3-combo-pop.c6 { background-image: linear-gradient(180deg, #12897F 0%, #0F766E 58%, #0B5E58 100%) !important; border: 2px solid #FFF8EC !important; box-shadow: 0 0 0 3px #F59E0B, 0 6px 16px rgba(15,118,110,.35) !important; }',
  V127_M3_SEL + ' .m3-combo-pop.c5 .m3-cp-main, ' + V127_M3_SEL + ' .m3-combo-pop.c6 .m3-cp-main { color: #FFF8EC !important; }',
  V127_M3_SEL + ' .m3-combo-pop.c5 .m3-cp-main i, ' + V127_M3_SEL + ' .m3-combo-pop.c6 .m3-cp-main i { color: #FFCE5C !important; }',
  /* ③-c 점수·특수 알약 — 웜크림/딥틸 반전 페어 */
  V127_M3_SEL + ' #m3Float .m3-fl { background: #FFF8EC !important; color: #0F766E !important; border: 1.5px solid #0F766E !important; box-shadow: 0 2px 6px rgba(15,118,110,.24) !important; }',
  V127_M3_SEL + ' #m3Float .m3-fl.sp { background: #0F766E !important; color: #FFF8EC !important; border-color: #FFF8EC !important; font-size: 12.5px !important; }',
  V127_M3_SEL + ' #m3Float .m3-fl.sc { background: #FFF8EC !important; color: #0F766E !important; font-size: 14px !important; }',
  V127_M3_SEL + ' #m3Float .m3-fl.big { background: #0F766E !important; color: #FFF8EC !important; border: 2px solid #F59E0B !important; font-size: 16px !important; padding: 6px 14px !important; }',
  /* ③-d 버튼·안내 — 딥틸 버튼 + 웜크림 보조 */
  V127_M3_SEL + ' #m3Actions #m3HintBtn, ' + V127_M3_SEL59 + ' #m3Actions #m3HintBtn { background: #0F766E !important; color: #FFF8EC !important; }',
  V127_M3_SEL + ' #m3Actions #m3HelpBtn { background: #FFF8EC !important; color: #0F766E !important; }',
  V127_M3_SEL + ' #m3Hint, ' + V127_M3_SEL59 + ' #m3Hint:not(.m3-rule-hide) { background: #FFF8EC !important; color: #0F766E !important; }',
  V127_M3_BASE + ' #m3HelpSheet { background: #FFF8EC !important; color: #0F766E !important; }',
  /* ④ 자동 섞기 토스트 — 세로 모드는 보드 위 여백 레인(-34px)으로 올려 보드 첫 줄 가림 0 */
  V127_M3_SEL + ' .m3-toast { background: #0F766E !important; color: #FFF8EC !important; }',
  '@media (orientation: portrait) {',
  '  ' + V127_M3_SEL59 + ' .m3-toast { top: -34px !important; }',
  '}'
].join('\n');
function injectV127Match3Style(){
  try {
    document.documentElement.classList.add('v127m3');
    if (document.getElementById('v127Match3Style')) return;
    const st = document.createElement('style'); st.id = 'v127Match3Style'; st.textContent = V127_M3_CSS;
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
}

/* ---------------- v135: 애니팡·로얄매치급 폭발·비행 연출 CSS ---------------- */
const V135_M3_SEL = 'html.v104m3.v112m3.v117m3.v127m3.v135m3 body #arcadePlay[data-game="match3"]';
const V135_M3_CSS = [
  /* ① 캔디 스프링클 가루 — 작은 알약 조각이 회전하며 포물선으로 튀어나간다 */
  V135_M3_SEL + ' .m3-sprinkle {',
  '  position: absolute !important; pointer-events: none !important;',
  '  width: var(--sw, 8px) !important; height: calc(var(--sw, 8px) * .42) !important;',
  '  border-radius: 999px !important; background: var(--sc, #FFE066) !important;',
  '  box-shadow: 0 0 4px rgba(255,248,236,.95), 0 1px 0 rgba(58,31,12,.28) !important;',
  '  animation: m3SprinkleFlyV135 .62s cubic-bezier(.18,.72,.3,1) both !important;',
  '}',
  '@keyframes m3SprinkleFlyV135 {',
  '  0% { transform: translate(-50%, -50%) rotate(0deg) scale(.4); opacity: 0; }',
  '  16% { opacity: 1; }',
  '  60% { transform: translate(calc(-50% + var(--dx, 0px) * .82), calc(-50% + var(--dy, 0px) * .82 - var(--peak, 14px))) rotate(calc(var(--rot, 220deg) * .6)) scale(1.12); opacity: 1; }',
  '  100% { transform: translate(calc(-50% + var(--dx, 0px)), calc(-50% + var(--dy, 0px) + 18px)) rotate(var(--rot, 220deg)) scale(.58); opacity: 0; }',
  '}',
  /* ② (v151) 충격파 링 제거 — 두 번째 잔파는 v151 설탕 컨페티·다이아 버스트(fxSugarBurst)가 대신한다 */
  /* ③ 미션 카운터로 포물선 비행하는 간식 + 목표 칩 '톡!' 튀는 반응 */
  '.m3-goal-fly { position: fixed !important; transform: translate(-50%, -50%); pointer-events: none !important; z-index: 640 !important; object-fit: contain; filter: drop-shadow(0 0 5px rgba(255,248,236,.95)) drop-shadow(0 3px 0 rgba(58,31,12,.3)); will-change: transform, opacity; }',
  '#m3Goals .m3-goal.goal-hit, .v59-slots .m3-goal.goal-hit {',
  '  animation: m3GoalHitV135 .44s cubic-bezier(.3,1.7,.4,1) both !important;',
  '  box-shadow: 0 0 0 2px #F59E0B, 0 0 12px rgba(245,158,11,.75) !important;',
  '}',
  '@keyframes m3GoalHitV135 {',
  '  0% { transform: scale(1); }',
  '  34% { transform: scale(1.32) rotate(-5deg); }',
  '  62% { transform: scale(.9) rotate(3deg); }',
  '  82% { transform: scale(1.1) rotate(-1deg); }',
  '  100% { transform: scale(1) rotate(0deg); }',
  '}',
  /* ④ 콤보 스티커 — 연쇄가 오를수록 커지고 금빛 아우라가 번쩍인다 */
  V135_M3_SEL + ' .m3-combo-pop[data-chain="4"] { box-shadow: 0 0 0 3px #F59E0B, 0 0 16px rgba(255,206,92,.6), 0 6px 16px rgba(15,118,110,.35) !important; }',
  V135_M3_SEL + ' .m3-combo-pop[data-chain="5"] .m3-cp-main, ' + V135_M3_SEL + ' .m3-combo-pop[data-chain="6"] .m3-cp-main { font-size: 24px !important; }',
  V135_M3_SEL + ' .m3-combo-pop[data-chain="6"] .m3-cp-main, ' + V135_M3_SEL + ' .m3-combo-pop[data-chain="7"] .m3-cp-main, ' + V135_M3_SEL + ' .m3-combo-pop[data-chain="8"] .m3-cp-main { font-size: 26px !important; color: #FFE87A !important; }',
  V135_M3_SEL + ' .m3-combo-pop[data-chain="5"], ' + V135_M3_SEL + ' .m3-combo-pop[data-chain="6"], ' + V135_M3_SEL + ' .m3-combo-pop[data-chain="7"], ' + V135_M3_SEL + ' .m3-combo-pop[data-chain="8"] {',
  '  border: 2px solid #FFE87A !important;',
  '  box-shadow: 0 0 0 3px #F59E0B, 0 0 20px rgba(255,206,92,.8), 0 6px 16px rgba(15,118,110,.35) !important;',
  '}',
  '@keyframes m3ComboAuraV135 { 0% { filter: brightness(1) drop-shadow(0 0 2px rgba(255,206,92,.4)); } 50% { filter: brightness(1.16) drop-shadow(0 0 9px rgba(255,206,92,.95)); } 100% { filter: brightness(1) drop-shadow(0 0 2px rgba(255,206,92,.4)); } }'
].join('\n');
function injectV135Match3Style(){
  try {
    document.documentElement.classList.add('v135m3');
    if (document.getElementById('v135Match3Style')) return;
    const st = document.createElement('style'); st.id = 'v135Match3Style'; st.textContent = V135_M3_CSS;
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
}

/* ---------------- v144: 스위트 팡팡! 콤보·피버 연출 & 타격감 강화 ----------------
   ① 연속 콤보 2×/3×/4×+ — 단계별 테두리 색(허니골드 → 앰버 → 오렌지 → 코랄) · 스케일 펀치(--m3pk 1.14→1.34)
   ② 3콤보 이상 — 보드 테두리 허니 피버 글로우 펄스 (#match3Hud.m3-chain-3 / .m3-chain-4)
   ③ 하트 파티클(.m3-heart) · 특수 십자 파동(.m3-cross h/v) · (v151) 3중 폭발 파동은 메가 버스트(fxMegaBurst)로 교체
   ④ 남은 이동 5회 이하 — v59 '이동 N' 빨강 알약 + 0.7s 펄스 (.low) · 구 HUD #m3Moves.low */
const V144_M3_SEL = 'html.v144m3.v135m3.v127m3.v117m3.v112m3.v104m3 body #arcadePlay[data-game="match3"]';
const V144_M3_HUD = V144_M3_SEL + ' #match3Hud';
const V144_M3_CSS = [
  /* ① 콤보 스티커 — 단계별 펀치 애니메이션(공통) */
  V144_M3_HUD + ' .m3-combo-pop { animation: m3ComboPunchV144 .78s cubic-bezier(.22,1.5,.36,1) both !important; transform-origin: 50% 50%; }',
  '@keyframes m3ComboPunchV144 {',
  '  0% { transform: translate(-50%, -50%) scale(.62) rotate(-6deg); opacity: 0; }',
  '  16% { transform: translate(-50%, -50%) scale(var(--m3pk, 1.18)) rotate(3deg); opacity: 1; }',
  '  36% { transform: translate(-50%, -50%) scale(.94) rotate(-1.5deg); opacity: 1; }',
  '  54% { transform: translate(-50%, -50%) scale(1.06) rotate(0deg); opacity: 1; }',
  '  74% { transform: translate(-50%, -50%) scale(1) rotate(0deg); opacity: 1; }',
  '  100% { transform: translate(-50%, -50%) scale(.9) rotate(0deg); opacity: 0; }',
  '}',
  /* ①-a 2콤보 — 허니골드 테두리 · 펀치 1.14 */
  V144_M3_HUD + ' .m3-combo-pop[data-chain="2"] { --m3pk: 1.14; border-color: #F59E0B !important; box-shadow: 0 3px 0 rgba(11,94,88,.55), 0 0 14px rgba(245,158,11,.55), 0 6px 14px rgba(15,118,110,.28) !important; }',
  /* ①-b 3콤보 — 앰버 테두리 + 딥틸 링 · 펀치 1.2 */
  V144_M3_HUD + ' .m3-combo-pop[data-chain="3"] { --m3pk: 1.2; border: 2px solid #FFB020 !important; box-shadow: 0 0 0 3px #0F766E, 0 0 18px rgba(255,176,32,.78), 0 6px 16px rgba(15,118,110,.32) !important; }',
  V144_M3_HUD + ' .m3-combo-pop[data-chain="3"] .m3-cp-main { font-size: 19px !important; color: #FFF8EC !important; }',
  V144_M3_HUD + ' .m3-combo-pop[data-chain="3"] .m3-cp-main i { color: #FFE87A !important; }',
  /* ①-c 4콤보 — 오렌지 테두리 + 웜크림 링 · 펀치 1.27 */
  V144_M3_HUD + ' .m3-combo-pop[data-chain="4"] { --m3pk: 1.27; border: 2.5px solid #F97316 !important; box-shadow: 0 0 0 3px #FFF8EC, 0 0 22px rgba(249,115,22,.8), 0 6px 16px rgba(180,83,9,.35) !important; }',
  V144_M3_HUD + ' .m3-combo-pop[data-chain="4"] .m3-cp-main { font-size: 21px !important; color: #FFE87A !important; }',
  V144_M3_HUD + ' .m3-combo-pop[data-chain="4"] .m3-cp-main i { color: #FFB020 !important; }',
  V144_M3_HUD + ' .m3-combo-pop[data-chain="4"] .m3-cp-sub { background: #FFE87A !important; color: #7C2D12 !important; }',
  /* ①-d 5콤보+ — 코랄-레드 불꽃 테두리 · 펀치 1.34 */
  V144_M3_HUD + ' .m3-combo-pop[data-chain="5"], ' + V144_M3_HUD + ' .m3-combo-pop[data-chain="6"], ' + V144_M3_HUD + ' .m3-combo-pop[data-chain="7"], ' + V144_M3_HUD + ' .m3-combo-pop[data-chain="8"] { --m3pk: 1.34; border: 3px solid #FF6B3D !important; box-shadow: 0 0 0 3px #FFE87A, 0 0 26px rgba(255,107,61,.85), 0 6px 18px rgba(180,83,9,.4) !important; }',
  V144_M3_HUD + ' .m3-combo-pop[data-chain="5"] .m3-cp-main, ' + V144_M3_HUD + ' .m3-combo-pop[data-chain="6"] .m3-cp-main, ' + V144_M3_HUD + ' .m3-combo-pop[data-chain="7"] .m3-cp-main, ' + V144_M3_HUD + ' .m3-combo-pop[data-chain="8"] .m3-cp-main { font-size: 23px !important; color: #FFE87A !important; }',
  V144_M3_HUD + ' .m3-combo-pop[data-chain="5"] .m3-cp-main i, ' + V144_M3_HUD + ' .m3-combo-pop[data-chain="6"] .m3-cp-main i, ' + V144_M3_HUD + ' .m3-combo-pop[data-chain="7"] .m3-cp-main i, ' + V144_M3_HUD + ' .m3-combo-pop[data-chain="8"] .m3-cp-main i { color: #FF6B3D !important; }',
  /* ② 3콤보 이상 — 보드 테두리 피버 글로우 펄스 */
  V144_M3_HUD + '.m3-chain-3 #m3Board { border-radius: 16px !important; animation: m3BoardGlow3V144 .62s ease-in-out infinite alternate !important; }',
  V144_M3_HUD + '.m3-chain-4 #m3Board { border-radius: 16px !important; animation: m3BoardGlow4V144 .62s ease-in-out infinite alternate !important; }',
  '@keyframes m3BoardGlow3V144 { from { box-shadow: 0 0 0 3px rgba(245,158,11,.42), 0 0 14px 2px rgba(245,158,11,.28); } to { box-shadow: 0 0 0 3px rgba(255,176,32,.82), 0 0 26px 6px rgba(245,158,11,.58); } }',
  '@keyframes m3BoardGlow4V144 { from { box-shadow: 0 0 0 3px rgba(249,115,22,.5), 0 0 16px 3px rgba(249,115,22,.35); } to { box-shadow: 0 0 0 4px rgba(255,107,61,.9), 0 0 30px 8px rgba(249,115,22,.65); } }',
  /* ③ 하트 파티클 */
  V144_M3_SEL + ' .m3-heart { position: absolute !important; pointer-events: none !important; z-index: 9 !important; animation: m3HeartFlyV144 .62s cubic-bezier(.2,.7,.3,1) both !important; filter: drop-shadow(0 1px 2px rgba(120,24,44,.32)); will-change: transform, opacity; }',
  V144_M3_SEL + ' .m3-heart svg { display: block !important; width: 100% !important; height: 100% !important; }',
  '@keyframes m3HeartFlyV144 { 0% { transform: translate(-50%,-50%) scale(.2) rotate(0deg); opacity: 0; } 20% { opacity: 1; } 60% { transform: translate(calc(-50% + var(--dx, 0px)), calc(-50% + var(--dy, 0px))) scale(1.12) rotate(14deg); opacity: 1; } 100% { transform: translate(calc(-50% + var(--dx2, 0px)), calc(-50% + var(--dy2, 0px))) scale(.5) rotate(-10deg); opacity: 0; } }',
  /* ④ 특수 십자 파동 · 3중 폭발 파동 */
  V144_M3_SEL + ' .m3-cross { position: absolute !important; pointer-events: none !important; z-index: 8 !important; border-radius: 999px !important; opacity: 0; background: linear-gradient(90deg, rgba(255,248,236,0) 0%, var(--cc, #5FD0FF) 16%, #FFFFFF 50%, var(--cc, #5FD0FF) 84%, rgba(255,248,236,0) 100%) !important; box-shadow: 0 0 18px 4px var(--cc, #5FD0FF) !important; will-change: transform, opacity; }',
  V144_M3_SEL + ' .m3-cross.h { animation: m3CrossWaveHV144 .44s cubic-bezier(.16,.8,.3,1) both !important; }',
  V144_M3_SEL + ' .m3-cross.v { background: linear-gradient(180deg, rgba(255,248,236,0) 0%, var(--cc, #5FD0FF) 16%, #FFFFFF 50%, var(--cc, #5FD0FF) 84%, rgba(255,248,236,0) 100%) !important; animation: m3CrossWaveVV144 .44s cubic-bezier(.16,.8,.3,1) both !important; }',
  '@keyframes m3CrossWaveHV144 { 0% { transform: scale(.05, 1.5); opacity: 0; } 20% { opacity: 1; } 100% { transform: scale(1, .42); opacity: 0; } }',
  '@keyframes m3CrossWaveVV144 { 0% { transform: scale(1.5, .05); opacity: 0; } 20% { opacity: 1; } 100% { transform: scale(.42, 1); opacity: 0; } }',
  /* ④ (v151) 3중 폭발 파동 링 제거 — v151 크로스 플레어·섬광 코어·컨페티(fxMegaBurst)로 대체 */
  /* ⑤ 남은 이동 5회 이하 — 빨강 알약 + 펄스 (v59 HUD '이동 N' · 구 HUD #m3Moves) */
  'html.v144m3 body #arcadePlay.v59 #v59Hud[data-game="match3"] .v59-center b.low { color: #FFF8EC !important; background: #C2413B !important; background-image: linear-gradient(180deg, #E84545 0%, #C2413B 100%) !important; border-radius: 999px !important; margin-bottom: 7px !important; box-shadow: 0 2px 0 4px #C2413B, 0 2px 0 6px #FFF8EC, 0 4px 14px 2px rgba(232,69,69,.55) !important; text-shadow: 0 1px 0 rgba(120,20,20,.55) !important; animation: m3MovesPulseV144 .7s ease-in-out infinite alternate !important; transform-origin: 50% 50%; }',
  'html.v144m3 body #arcadePlay.v59 #v59Hud[data-game="match3"] .v59-center b.low + span { color: #E84545 !important; }',
  '@keyframes m3MovesPulseV144 { from { transform: scale(1); } to { transform: scale(1.05); filter: brightness(1.12); } }',
  V144_M3_HUD + ' #m3Moves.low { color: #FFF8EC !important; background: #C2413B !important; border-radius: 999px !important; box-shadow: 0 0 0 5px #C2413B, 0 0 12px 2px rgba(232,69,69,.5) !important; animation: m3MovesPulseV144 .7s ease-in-out infinite alternate !important; }',
  '@media (prefers-reduced-motion: reduce) {',
  '  ' + V144_M3_HUD + ' .m3-combo-pop, ' + V144_M3_SEL + ' .m3-heart, ' + V144_M3_SEL + ' .m3-cross.h, ' + V144_M3_SEL + ' .m3-cross.v, ' + V144_M3_SEL + ' .m3-core, ' + V144_M3_SEL + ' .m3-xflare i, ' + V144_M3_SEL + ' .m3-confetti, ' + V144_M3_SEL + ' .m3-diamond { animation-duration: .01s !important; }',
  '  html.v144m3 body #arcadePlay.v59 #v59Hud[data-game="match3"] .v59-center b.low { animation: none !important; }',
  '}'
].join('\n');
function injectV144Match3Style(){
  try {
    document.documentElement.classList.add('v144m3');
    if (document.getElementById('v144Match3Style')) return;
    const st = document.createElement('style'); st.id = 'v144Match3Style'; st.textContent = V144_M3_CSS;
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
}

/* ---------------- v151(#66704): 「스위트 팡팡!」 평면 라인원(확대 링) 완전 제거 → 화려한 캔디 폭발 VFX ----------------
   사용자 제보: "스위트 팡팡 또 라인원 나온다 그효과 모든게임에서 빼고 더 화려하게 바꾸라니까??"
   ① 짧은 크림/골드 섬광 코어(.m3-core) — 방사형 글로우가 톡 하고 번쩍
   ② 십자 빛살(.m3-xflare) — 가로·세로·대각 빛살이 중심에서 뻗으며 회전
   ③ 설탕 컨페티 파편(.m3-confetti d/r/t) — 다이아·리본·삼각 조각이 중력 포물선으로 흩날림
   ④ 회전 다이아 스파클(.m3-diamond) — 다이아몬드 결정이 200°+ 회전하며 튀어오름
   ⑤ 타일 바운스(.m3-tile.bounce) — 콤보·특수 발동 순간 주변 타일이 탄성 있게 출렁
   전부 transform/opacity 애니메이션만 사용(리플로우 0) · 파티클 상한은 JS fxPush 가 제어 */
const V151_M3_SEL = 'html.v151m3.v144m3.v135m3.v127m3.v117m3.v112m3.v104m3 body #arcadePlay[data-game="match3"]';
const V151_M3_CSS = [
  /* ① 섬광 코어 — 짧은 크림→골드 방사형 글로우 (테두리·원형 라인 없음) */
  V151_M3_SEL + ' .m3-core {',
  '  position: absolute !important; pointer-events: none !important; z-index: 9 !important;',
  '  transform: translate(-50%, -50%); mix-blend-mode: screen;',
  '  background: radial-gradient(circle, #FFFFFF 0%, #FFF8EC 20%, #FFE87A 42%, var(--cc, #FFE033) 58%, rgba(255, 224, 102, 0) 74%) !important;',
  '  animation: m3CoreFlashV151 .34s cubic-bezier(.16,.8,.3,1) both !important;',
  '  will-change: transform, opacity;',
  '}',
  '@keyframes m3CoreFlashV151 {',
  '  0% { transform: translate(-50%, -50%) scale(.2) rotate(0deg); opacity: 0; }',
  '  22% { transform: translate(-50%, -50%) scale(1.16) rotate(12deg); opacity: 1; }',
  '  58% { transform: translate(-50%, -50%) scale(.94) rotate(24deg); opacity: .82; }',
  '  100% { transform: translate(-50%, -50%) scale(1.52) rotate(40deg); opacity: 0; }',
  '}',
  /* ② 십자 빛살(cross-flare) — 중심에서 4~8줄기 빛살이 뻗으며 회전 */
  V151_M3_SEL + ' .m3-xflare {',
  '  position: absolute !important; width: 0 !important; height: 0 !important; pointer-events: none !important; z-index: 9 !important;',
  '}',
  V151_M3_SEL + ' .m3-xflare i {',
  '  position: absolute !important; left: 0 !important; top: 0 !important; display: block !important;',
  '  width: var(--fl, 120px) !important; height: var(--ft, 10px) !important;',
  '  margin-left: calc(var(--fl, 120px) / -2) !important; margin-top: calc(var(--ft, 10px) / -2) !important;',
  '  border-radius: 999px !important; transform-origin: 50% 50%; opacity: 0;',
  '  background: linear-gradient(90deg, rgba(255,248,236,0) 0%, var(--cc, #FFE033) 22%, #FFFFFF 50%, var(--cc, #FFE033) 78%, rgba(255,248,236,0) 100%) !important;',
  '  box-shadow: 0 0 14px 3px var(--cc, #FFE033) !important;',
  '  animation: m3XFlareV151 .44s cubic-bezier(.16,.82,.3,1) var(--fd, 0ms) both !important;',
  '  will-change: transform, opacity;',
  '}',
  '@keyframes m3XFlareV151 {',
  '  0% { transform: rotate(var(--fr, 0deg)) scaleX(.06) scaleY(.45); opacity: 0; }',
  '  18% { opacity: 1; }',
  '  52% { transform: rotate(var(--fr, 0deg)) scaleX(1.06) scaleY(1); opacity: 1; }',
  '  100% { transform: rotate(var(--fr, 0deg)) scaleX(1.28) scaleY(.12); opacity: 0; }',
  '}',
  /* ③ 설탕 컨페티 파편 — 다이아(d)·리본(r)·삼각(t) 조각이 중력 포물선으로 흩날린다 */
  V151_M3_SEL + ' .m3-confetti {',
  '  position: absolute !important; pointer-events: none !important; z-index: 10 !important;',
  '  background: var(--cc, #FFE033) !important; opacity: 0;',
  '  box-shadow: 0 0 6px rgba(255, 248, 236, .72) !important;',
  '  animation: m3ConfettiFlyV151 .68s cubic-bezier(.18,.72,.3,1) var(--fd, 0ms) both !important;',
  '  will-change: transform, opacity;',
  '}',
  V151_M3_SEL + ' .m3-confetti.d { clip-path: polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%) !important; }',
  V151_M3_SEL + ' .m3-confetti.r { clip-path: polygon(0% 8%, 100% 0%, 100% 92%, 0% 100%) !important; border-radius: 2px !important; }',
  V151_M3_SEL + ' .m3-confetti.t { clip-path: polygon(50% 0%, 100% 100%, 0% 100%) !important; }',
  '@keyframes m3ConfettiFlyV151 {',
  '  0% { transform: translate(-50%, -50%) rotate(0deg) scale(.3); opacity: 0; }',
  '  14% { opacity: 1; }',
  '  56% { transform: translate(calc(-50% + var(--dx, 0px) * .72), calc(-50% + var(--dy, 0px) * .72 - var(--peak, 18px))) rotate(calc(var(--rot, 240deg) * .55)) scale(1.1); opacity: 1; }',
  '  100% { transform: translate(calc(-50% + var(--dx, 0px)), calc(-50% + var(--dy, 0px) + var(--drop, 26px))) rotate(var(--rot, 240deg)) scale(.5); opacity: 0; }',
  '}',
  /* ④ 회전 다이아 스파클 — 다이아몬드 결정이 200°+ 회전하며 튀어오른다 */
  V151_M3_SEL + ' .m3-diamond {',
  '  position: absolute !important; pointer-events: none !important; z-index: 10 !important;',
  '  background: linear-gradient(135deg, #FFFFFF 0%, var(--sc, #FFE033) 46%, #FFB24A 100%) !important;',
  '  clip-path: polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%) !important;',
  '  filter: drop-shadow(0 0 5px var(--sc, #FFE066));',
  '  animation: m3DiamondSpinV151 .58s cubic-bezier(.2,.7,.3,1) var(--fd, 0ms) both !important;',
  '  will-change: transform, opacity;',
  '}',
  '@keyframes m3DiamondSpinV151 {',
  '  0% { transform: translate(-50%, -50%) rotate(0deg) scale(.2); opacity: 0; }',
  '  20% { opacity: 1; }',
  '  64% { transform: translate(calc(-50% + var(--dx, 0px)), calc(-50% + var(--dy, 0px))) rotate(200deg) scale(1.16); opacity: 1; }',
  '  100% { transform: translate(calc(-50% + var(--dx2, 0px)), calc(-50% + var(--dy2, 0px))) rotate(320deg) scale(.36); opacity: 0; }',
  '}',
  /* ⑤ 타일 바운스 — 콤보·특수 발동 순간 타일이 탄성 있게 출렁 */
  V151_M3_SEL + ' #m3Board .m3-cell .m3-tile.bounce { animation: m3TileBounceV151 .42s cubic-bezier(.3,1.5,.45,1) both !important; }',
  '@keyframes m3TileBounceV151 {',
  '  0% { transform: scale(1) translateY(0) rotate(0deg); }',
  '  30% { transform: scale(1.16) translateY(-9%) rotate(-3deg); }',
  '  56% { transform: scale(.93) translateY(0) rotate(2deg); }',
  '  78% { transform: scale(1.06) translateY(-3%) rotate(-1deg); }',
  '  100% { transform: scale(1) translateY(0) rotate(0deg); }',
  '}',
  '@media (prefers-reduced-motion: reduce) {',
  '  ' + V151_M3_SEL + ' .m3-core, ' + V151_M3_SEL + ' .m3-xflare i, ' + V151_M3_SEL + ' .m3-confetti, ' + V151_M3_SEL + ' .m3-diamond, ' + V151_M3_SEL + ' #m3Board .m3-cell .m3-tile.bounce { animation-duration: .01s !important; }',
  '}'
].join('\n');
function injectV151Match3Style(){
  try {
    document.documentElement.classList.add('v151m3');
    if (document.getElementById('v151Match3Style')) return;
    const st = document.createElement('style'); st.id = 'v151Match3Style'; st.textContent = V151_M3_CSS;
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
}

const N = 6; /* v170(44543): 8×8 → 6×6 — 모바일 세로에서 간식 조각 ~1.5배 확대(탭 감각·가독성) · board data-n/--n 로 CSS 가 따라온다 */
const M3 = W.arcade.m3 = W.arcade.m3 || { active: false, grid: [], cells: [], stage: 1, runId: 0 };

/* ---------------- 간식 타입 아이콘 (인라인 SVG · 이모지 금지) ---------------- */
const TART = [
  { ko: '쿠키', c: '#d79a55', d: '#8a5a26', hi: '#f3c98a' },
  { ko: '사탕', c: '#ff6f91', d: '#b23a5a', hi: '#ffc2d2' },
  { ko: '도넛', c: '#ffb24a', d: '#b06f12', hi: '#ffe0a8' },
  { ko: '컵케이크', c: '#a98bff', d: '#5a3fbf', hi: '#dccfff' },
  { ko: '롤리팝', c: '#45c9ff', d: '#1a7dab', hi: '#c4efff' },
  { ko: '마카롱', c: '#63d97a', d: '#238b3e', hi: '#c6f5cf' }
];
const INK = '#2a1e12';
/* v10.0: v100 간식 PNG (m3-candy-1..6) + 특수(로켓 가로/세로 · 폭탄 · 무지개) */
const M3Q = (function(){ try { const b = (D.V96 && D.V96.MG_BASE) || ''; const q = b.indexOf('?'); return q >= 0 ? b.slice(q) : '?v=37'; } catch (e) { return '?v=37'; } })();
function tileImg(t, sp){
  const q = M3Q;
  if (sp === 'row') return '<img class="m3-candy-img sp" src="assets/minigames/v100/m3-rocket-h.png' + q + '" alt="" draggable="false">';
  if (sp === 'col') return '<img class="m3-candy-img sp" src="assets/minigames/v100/m3-rocket-v.png' + q + '" alt="" draggable="false">';
  if (sp === 'bomb') return '<img class="m3-candy-img sp" src="assets/minigames/v100/m3-bomb.png' + q + '" alt="" draggable="false">';
  if (sp === 'rainbow') return '<img class="m3-candy-img sp" src="assets/minigames/v100/m3-rainbow.png' + q + '" alt="" draggable="false">';
  /* v57(#49574·43278): 2×2 네모 매치 → 프로펠러(유도 폭탄) 3D 글래시 아이콘 (artpack orbit_blade 재사용) */
  if (sp === 'prop') return '<img class="m3-candy-img sp" src="assets/artpack/boosters-a/orbit_blade.webp' + q + '" alt="" draggable="false">';
  return '<img class="m3-candy-img" src="assets/minigames/v100/m3-candy-' + ((t % 6) + 1) + '.png' + q + '" alt="" draggable="false">';
}
function tileSvg(t){
  const a = TART[t % TART.length]; const k = t % TART.length;
  const gA = 'm3ga' + k, gB = 'm3gb' + k;
  const defs = '<defs><radialGradient id="' + gA + '" cx="34%" cy="26%" r="82%"><stop offset="0%" stop-color="' + a.hi + '"/><stop offset="52%" stop-color="' + a.c + '"/><stop offset="100%" stop-color="' + a.d + '"/></radialGradient>' +
    '<linearGradient id="' + gB + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + a.hi + '"/><stop offset="100%" stop-color="' + a.c + '"/></linearGradient></defs>';
  const O = ' stroke="#3a1f0c" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"';
  const G = '<ellipse cx="18.5" cy="15.5" rx="6" ry="3" fill="rgba(255,255,255,.82)" transform="rotate(-24 18.5 15.5)"/>';
  const SH = '<ellipse cx="24" cy="43.5" rx="13" ry="2.6" fill="rgba(58,31,12,.22)"/>';
  if (k === 0) return '<svg viewBox="0 0 48 48">' + defs + SH + '<circle cx="24" cy="24" r="17.5" fill="url(#' + gA + ')"' + O + '/><circle cx="17" cy="20" r="2.7" fill="' + a.d + '"' + O + '/><circle cx="29.5" cy="17.5" r="2.5" fill="' + a.d + '"' + O + '/><circle cx="31" cy="29.5" r="2.9" fill="' + a.d + '"' + O + '/><circle cx="19" cy="31" r="2.5" fill="' + a.d + '"' + O + '/>' + G + '</svg>';
  if (k === 1) return '<svg viewBox="0 0 48 48">' + defs + SH + '<path d="M17 24l-11-8v16z" fill="url(#' + gB + ')"' + O + '/><path d="M31 24l11-8v16z" fill="url(#' + gB + ')"' + O + '/><rect x="13.5" y="13.5" width="21" height="21" rx="9" fill="url(#' + gA + ')"' + O + '/><path d="M22 14.5l-4 19M28 14.5l-4 19" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="2.6" stroke-linecap="round"/>' + G + '</svg>';
  if (k === 2) return '<svg viewBox="0 0 48 48">' + defs + SH + '<circle cx="24" cy="24" r="17.5" fill="url(#' + gA + ')"' + O + '/><circle cx="24" cy="24" r="7.2" fill="#fff3dd"' + O + '/><path d="M12 20c2.5-5 7-8 12-8.5" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="3" stroke-linecap="round"/><path d="M16 34l1.6-2.6M23 36l-.8-2.8M30 34l-1.8-2.6M35 28l-2.2-1.8" stroke="' + a.hi + '" stroke-width="2.8" stroke-linecap="round"/></svg>';
  if (k === 3) return '<svg viewBox="0 0 48 48">' + defs + SH + '<path d="M13 26h22l-2.6 16H15.6z" fill="url(#' + gB + ')"' + O + '/><path d="M17 30v9M24 30v9M31 30v9" stroke="' + a.d + '" stroke-width="1.8" stroke-linecap="round" opacity=".55"/><path d="M12 27c-1.5-7 4.5-11 8-11 0-4.5 8.5-4.5 8.5 0 3.5 0 9.5 4 8 11z" fill="url(#' + gA + ')"' + O + '/><circle cx="24" cy="10.5" r="3.4" fill="#ff5f7a"' + O + '/><ellipse cx="19" cy="20" rx="5" ry="2.6" fill="rgba(255,255,255,.8)" transform="rotate(-22 19 20)"/></svg>';
  if (k === 4) return '<svg viewBox="0 0 48 48">' + defs + SH + '<path d="M24 27v15" stroke="' + a.d + '" stroke-width="4.6" stroke-linecap="round"/><path d="M24 27v15" stroke="#fff3dd" stroke-width="1.6" stroke-linecap="round"/><circle cx="24" cy="20" r="16" fill="url(#' + gA + ')"' + O + '/><path d="M24 20a5.5 5.5 0 0 1 5.5 5.5M24 20a10 10 0 0 0-9-4.5M24 20a4.5 4.5 0 0 0-4.5 4.5" fill="none" stroke="' + a.hi + '" stroke-width="3.2" stroke-linecap="round"/><ellipse cx="17" cy="11.5" rx="4.6" ry="2.4" fill="rgba(255,255,255,.8)" transform="rotate(-28 17 11.5)"/></svg>';
  return '<svg viewBox="0 0 48 48">' + defs + SH + '<ellipse cx="24" cy="32" rx="16.5" ry="8.5" fill="url(#' + gB + ')"' + O + '/><rect x="10" y="21" width="28" height="7.5" rx="3.6" fill="#fff7ea"' + O + '/><ellipse cx="24" cy="17" rx="16.5" ry="9" fill="url(#' + gA + ')"' + O + '/><path d="M13 24.5c5 2.4 17 2.4 22 0" fill="none" stroke="' + a.hi + '" stroke-width="2" stroke-linecap="round" opacity=".7"/><ellipse cx="17.5" cy="12.5" rx="5.4" ry="2.6" fill="rgba(255,255,255,.85)" transform="rotate(-18 17.5 12.5)"/></svg>';
}
function spBadge(sp){
  /* v9.9 (#41940): 뭉개진 특수 타일 표시 → Royal Match / Anipang 풍 선명한 벡터 아이콘
     row/col = 양방향 발광 로켓 화살 · bomb = 반짝 심지 둥근 폭탄 · rainbow = 광택 무지개 별 */
  if (sp === 'row') return '<i class="m3-spb sp-row" aria-hidden="true"><svg viewBox="0 0 28 28"><circle cx="14" cy="14" r="12" fill="rgba(15,118,110,.92)" stroke="#3DE0FF" stroke-width="2"/><path d="M5 14h3M20 14h3" stroke="#FFF8EC" stroke-width="2.2" stroke-linecap="round"/><path d="M4.5 14l4.2-4.2v8.4zM23.5 14l-4.2-4.2v8.4z" fill="#5FD0FF" stroke="#0B5E58" stroke-width="1.5" stroke-linejoin="round"/><path d="M14 17.2c-2.1-1.8-2.1-4.6 0-8 2.1 3.4 2.1 6.2 0 8z" fill="#FFE033" stroke="#0B5E58" stroke-width="1.4"/></svg></i>';
  if (sp === 'col') return '<i class="m3-spb sp-col" aria-hidden="true"><svg viewBox="0 0 28 28"><circle cx="14" cy="14" r="12" fill="rgba(15,118,110,.92)" stroke="#3DE0FF" stroke-width="2"/><path d="M14 5v3M14 20v3" stroke="#FFF8EC" stroke-width="2.2" stroke-linecap="round"/><path d="M14 4.5l4.2 4.2h-8.4zM14 23.5l4.2-4.2h-8.4z" fill="#5FD0FF" stroke="#0B5E58" stroke-width="1.5" stroke-linejoin="round"/><path d="M17.2 14c-1.8-2.1-4.6-2.1-8 0 3.4 2.1 6.2 2.1 8 0z" fill="#FFE033" stroke="#0B5E58" stroke-width="1.4"/></svg></i>';
  if (sp === 'bomb') return '<i class="m3-spb sp-bomb" aria-hidden="true"><svg viewBox="0 0 28 28"><circle cx="13" cy="16" r="9.2" fill="#3A3350" stroke="#0B5E58" stroke-width="2.2"/><circle cx="10" cy="12.6" r="2.6" fill="rgba(255,248,236,.60)"/><path d="M20 9.5c.6-2.4 2.4-3.4 4.6-3" fill="none" stroke="#8A6A3A" stroke-width="2.2" stroke-linecap="round"/><circle cx="25" cy="6.4" r="2.6" fill="#FFE033" stroke="#FF5A3C" stroke-width="1.4"/><path d="M25 2.4v1.4M25 9v1.4M21 6.4h1.4M27.6 6.4H29" stroke="#FF8A3C" stroke-width="1.4" stroke-linecap="round"/></svg></i>';
  if (sp === 'rainbow') return '<i class="m3-spb sp-rainbow" aria-hidden="true"><svg viewBox="0 0 28 28"><defs><linearGradient id="m3Rb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF5C9E"/><stop offset=".35" stop-color="#FFC83D"/><stop offset=".7" stop-color="#3DE0FF"/><stop offset="1" stop-color="#8CE690"/></linearGradient></defs><path d="M14 2.2l3.4 7.4 8 .9-6 5.4 1.7 7.9L14 19.8 6.9 23.8 8.6 15.9l-6-5.4 8-.9z" fill="url(#m3Rb)" stroke="#0B5E58" stroke-width="2.2" stroke-linejoin="round"/><path d="M10.4 10.2c1-1.6 2.4-2.6 4.2-3" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="1.8" stroke-linecap="round"/></svg></i>';
  return '';
}

/* ---------------- 순수 보드 로직 ---------------- */
function rndType(){ return (Math.random() * M3.colors) | 0; }
function newCell(t){ return { t: t != null ? t : rndType(), sp: 0 }; }
function cloneGrid(g){ return g.map(c => c ? { t: c.t, sp: c.sp || 0 } : null); }

function findRuns(grid){
  const runs = [];
  for (let r = 0; r < N; r++) { let c = 0; while (c < N) { const cell = grid[r * N + c]; if (!cell || cell.sp === 'rainbow') { c++; continue; } let e = c + 1; while (e < N && grid[r * N + e] && grid[r * N + e].sp !== 'rainbow' && grid[r * N + e].t === cell.t) e++; if (e - c >= 3) { const idx = []; for (let x = c; x < e; x++) idx.push(r * N + x); runs.push({ dir: 'h', t: cell.t, idx, len: e - c }); } c = e; } }
  for (let c = 0; c < N; c++) { let r = 0; while (r < N) { const cell = grid[r * N + c]; if (!cell || cell.sp === 'rainbow') { r++; continue; } let e = r + 1; while (e < N && grid[e * N + c] && grid[e * N + c].sp !== 'rainbow' && grid[e * N + c].t === cell.t) e++; if (e - r >= 3) { const idx = []; for (let y = r; y < e; y++) idx.push(y * N + c); runs.push({ dir: 'v', t: cell.t, idx, len: e - r }); } r = e; } }
  return runs;
}
function findComplexes(grid){
  const runs = findRuns(grid); if (!runs.length) return [];
  const parent = runs.map((_, i) => i);
  const find = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  const union = (a, b) => { a = find(a); b = find(b); if (a !== b) parent[b] = a; };
  const owner = new Map();
  runs.forEach((run, i) => { for (const idx of run.idx) { if (owner.has(idx)) union(i, owner.get(idx)); else owner.set(idx, i); } });
  const map = new Map();
  runs.forEach((run, i) => { const k = find(i); if (!map.has(k)) map.set(k, { t: run.t, runs: [], cells: new Set() }); const g = map.get(k); g.runs.push(run); for (const idx of run.idx) g.cells.add(idx); });
  return Array.from(map.values());
}
function swapCells(grid, a, b){ const t = grid[a]; grid[a] = grid[b]; grid[b] = t; }
/* v57(#49574·43278): 같은 간식 2×2 네모 매치 → 프로펠러(유도 폭탄) 생성 (Royal Match · Candy Crush Fish 규칙)
   must 가 있으면 그 칸 중 하나를 포함하는 2×2만 인정 — 스와이프 직후 교환 칸이 걸린 네모만 발동한다. */
function findSquares(grid, must){
  const out = []; const used = new Set(); const mustSet = (must && must.length) ? new Set(must) : null;
  for (let r = 0; r < N - 1; r++) for (let c = 0; c < N - 1; c++) {
    const a = r * N + c, b = a + 1, d = a + N, e = d + 1;
    const ca = grid[a], cb = grid[b], cd = grid[d], ce = grid[e];
    if (!ca || !cb || !cd || !ce) continue;
    if (ca.sp === 'rainbow' || cb.sp === 'rainbow' || cd.sp === 'rainbow' || ce.sp === 'rainbow') continue;
    if (ca.t !== cb.t || ca.t !== cd.t || ca.t !== ce.t) continue;
    if (used.has(a) || used.has(b) || used.has(d) || used.has(e)) continue;
    if (mustSet && !(mustSet.has(a) || mustSet.has(b) || mustSet.has(d) || mustSet.has(e))) continue;
    [a, b, d, e].forEach(i => used.add(i));
    out.push({ cells: [a, b, d, e], t: ca.t, r, c });
  }
  return out;
}
function findAnyMove(grid){
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const idx = r * N + c; const a = grid[idx]; if (!a) continue;
    if (a.sp === 'rainbow') { for (const [dr, dc] of [[0, 1], [1, 0]]) { const r2 = r + dr, c2 = c + dc; if (r2 < N && c2 < N && grid[r2 * N + c2]) return [idx, r2 * N + c2]; } }
    for (const [dr, dc] of [[0, 1], [1, 0]]) { const r2 = r + dr, c2 = c + dc; if (r2 >= N || c2 >= N) continue; const j = r2 * N + c2; const bb = grid[j]; if (!bb) continue; if (bb.sp === 'rainbow' || (a.sp && bb.sp)) return [idx, j]; swapCells(grid, idx, j); const ok = findRuns(grid).some(run => run.idx.includes(idx) || run.idx.includes(j)) || findSquares(grid, [idx, j]).length > 0; swapCells(grid, idx, j); if (ok) return [idx, j]; }
  }
  return null;
}

/* ---------------- 보드 렌더 ---------------- */
function cellEl(idx){
  let el = M3.cells[idx];
  if (!el) {
    el = document.createElement('button'); el.type = 'button'; el.className = 'm3-cell'; el.setAttribute('data-idx', idx);
    el.setAttribute('data-r', (idx / N) | 0); el.setAttribute('data-c', idx % N);
    el.setAttribute('aria-label', ((idx / N) | 0) + 1 + '행 ' + (idx % N + 1) + '열 간식');
    M3.cells[idx] = el;
  }
  return el;
}
/* v160: 낙하 애니메이션 길이를 한 곳에서 계산 — renderBoard 애니메이션과 resolveCascades 대기가 같은 값을 쓴다
   (기존: 애니메이션 210~410ms 인데 대기는 230ms 고정 → 다음 연쇄가 낙하 도중 끊어 그려져 뚝뚝 끊겨 보였다) */
function m3FallDur(rows, combo){
  return 190 + Math.min(130, Math.round((rows || 1) * 22)) + ((combo || 0) >= 2 ? 34 : 0);
}
function renderBoard(opt){
  opt = opt || {};
  const board = $('#m3Board'); if (!board) return;
  if (!M3.cells.length || M3._boardRef !== board) { board.innerHTML = ''; M3.cells = []; M3._boardRef = board; for (let i = 0; i < N * N; i++) board.appendChild(cellEl(i)); }
  for (let i = 0; i < N * N; i++) {
    const el = cellEl(i); const c = M3.grid[i];
    const key = c ? (c.t + ':' + (c.sp || 0)) : 'x';
    el.classList.remove('suggested'); el.classList.remove('m3-auto-hint');
    el.classList.toggle('sel', M3.sel === i);
    el.setAttribute('aria-pressed', String(M3.sel === i));
    el.classList.toggle('empty', !c);
    if (el.getAttribute('data-k') === key) continue;
    el.setAttribute('data-k', key);
    const kind = c && ({row:'가로 로켓', col:'세로 로켓', bomb:'폭탄', rainbow:'무지개', prop:'프로펠러'})[c.sp];
    el.setAttribute('aria-label', (Math.floor(i/N)+1) + '행 ' + (i%N+1) + '열 ' +
      (c ? '간식 ' + (c.t+1) + (kind ? ' ' + kind : '') : '빈칸'));
    if (!c) { el.innerHTML = ''; continue; }
    el.innerHTML = '<span class="m3-tile t' + c.t + (c.sp ? ' sp-' + c.sp : '') + '">' + tileImg(c.t, c.sp || 0) + '</span>';
  }
  if (opt.falls) {
    const sz = (board.clientWidth || 360) / N;
    /* v160: 모든 착지에 가벼운 스쿼시&스트레치(기본 0.06) · 연쇄가 오를수록 살짝 더 탱글(체인6+ 0.15) — GPU transform 만 사용 */
    const combo = opt.combo || 0;
    const sq = combo >= 2 ? Math.min(0.15, 0.08 + (combo - 2) * 0.02) : 0.06;
    opt.falls.forEach((rows, idx) => {
      if (!rows) return; const el = cellEl(idx); const tile = el.querySelector('.m3-tile'); if (!tile || !tile.animate) return;
      const dur = m3FallDur(rows, combo) + 40;
      try {
        /* 낙하(이징으로 감속) → 착지 순간 납작 스쿼시 → 살짝 튀는 스트레치 반동 → 정착 (transform/opacity 전용) */
        const hop = Math.max(1.2, sz * 0.04 * (0.7 + Math.max(0, combo - 2) * 0.1));
        const travel = 'translateY(' + (-rows * sz) + 'px)';
        const rest = 'translateY(0)';
        tile.animate([
          { transform: travel + ' scale(1.05, 1.05)', opacity: 0.9, offset: 0, easing: 'cubic-bezier(.22,.72,.32,1.06)' },
          { transform: rest + ' scale(1, 1)', opacity: 1, offset: 0.56, easing: 'cubic-bezier(.3,.7,.4,1)' },
          { transform: rest + ' scale(' + (1 + sq).toFixed(3) + ',' + (1 - sq * 0.8).toFixed(3) + ')', offset: 0.70, easing: 'cubic-bezier(.2,.75,.3,1)' },
          { transform: 'translateY(' + (-hop).toFixed(1) + 'px) scale(' + (1 - sq * 0.35).toFixed(3) + ',' + (1 + sq * 0.55).toFixed(3) + ')', offset: 0.85, easing: 'ease-out' },
          { transform: rest + ' scale(1, 1)', offset: 1 }
        ], { duration: dur, fill: 'backwards' });
      } catch (e) {}
    });
  }
  /* v117: 특수 블록 생성/변신 — 짧고 쫀득한 탄성 스케일 0.7 → 1.25 → 1.0 + 금빛 글로우 */
  if (opt.born) for (const idx of opt.born) {
    const tile = cellEl(idx).querySelector('.m3-tile'); if (!tile) continue;
    try { tile.classList.remove('sp-born'); void tile.offsetWidth; tile.classList.add('sp-born'); } catch (e) {}
    setTimeout(() => { try { tile.classList.remove('sp-born'); } catch (e) {} }, 760 * (M3._slow || 1));
    if (tile.animate) { try { tile.animate([
      { transform: 'scale(0.7) rotate(-6deg)', offset: 0 },
      { transform: 'scale(1.25) rotate(4deg)', offset: 0.55 },
      { transform: 'scale(0.94) rotate(-1deg)', offset: 0.78 },
      { transform: 'scale(1) rotate(0)', offset: 1 }
    ], { duration: 300, easing: 'cubic-bezier(.3,1.55,.5,1)' }); } catch (e) {} }
  }
  if (opt.pop) for (const idx of opt.pop) { const tile = cellEl(idx).querySelector('.m3-tile'); if (tile) { tile.classList.remove('bounce'); tile.style.animationDelay = ''; tile.classList.add('pop'); } }
  if (opt.specialFx) for (const idx of opt.specialFx) { const tile = cellEl(idx).querySelector('.m3-tile'); if (tile) tile.classList.add('blast'); }
  if (opt.shake) for (const idx of opt.shake) { const el = cellEl(idx); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
}
function updateHud(){
  const st = M3.stageCfg; if (!st) return;
  const set = (id, v) => { const e = $(id); if (e && e.textContent !== String(v)) e.textContent = v; };
  set('#m3Stage', 'STAGE ' + M3.stage);
  set('#m3Moves', '이동 ' + M3.moves);
  set('#m3Score', M3.score);
  const mv = $('#m3Moves'); if (mv) { mv.classList.toggle('low', M3.moves <= 5 && !M3.over); mv.classList.toggle('last', M3.moves === 1 && !M3.over); }
  const goals = $('#m3Goals');
  if (goals) {
    const html = M3.goals.map((g, i) => { const a = TART[g.t]; const done = g.got >= g.need; return '<span class="m3-goal' + (done ? ' done' : '') + '" data-gi="' + i + '"><i class="m3-goal-ico t' + g.t + '">' + tileImg(g.t, 0) + '</i><b>' + Math.min(g.got, g.need) + '<small>/' + g.need + '</small></b></span>'; }).join('');
    if (goals.getAttribute('data-h') !== html) { goals.innerHTML = html; goals.setAttribute('data-h', html); }
  }
  const cb = $('#m3Combo'); if (cb) { const on = M3.combo >= 2; cb.classList.toggle('on', on); const txt = on ? ('COMBO ×' + M3.combo) : ''; if (cb.textContent !== txt) { cb.textContent = txt; if (on) { cb.classList.remove('pop'); void cb.offsetWidth; cb.classList.add('pop'); } } }
  /* v79: v59 초슬림 HUD의 콤보 표시도 연쇄가 오를 때마다 짧게 팝 */
  if (M3.combo >= 2 && M3._comboFx !== M3.combo) {
    M3._comboFx = M3.combo;
    try { const vsub = document.querySelector('#v59Hud[data-game="match3"] .v59-center span'); if (vsub) { vsub.classList.remove('combo-pop'); void vsub.offsetWidth; vsub.classList.add('combo-pop'); } } catch (e) {}
  } else if (M3.combo < 2) M3._comboFx = 0;
  // v57: FEVER 미터 — 매 매치·특수·콤보로 실시간 충전, 100% → FEVER TIME! ×2 점수
  const feverOn = (M3.feverT || 0) > 0;
  const hudEl = $('#match3Hud'); if (hudEl) { hudEl.classList.toggle('fever-on', feverOn); hudEl.classList.toggle('m3-low-moves', M3.moves <= 5 && !M3.over); hudEl.classList.toggle('m3-last-move', M3.moves === 1 && !M3.over); }
  const ff = $('#m3FeverFill'); if (ff) { const pct = feverOn ? (M3.feverT / FEVER_DUR * 100) : (M3.fever || 0); const w = clamp(pct, 0, 100).toFixed(1) + '%'; if (ff.style.width !== w) ff.style.width = w; }
  const fb = $('#m3FeverBar'); if (fb) { fb.classList.toggle('hot', feverOn); fb.classList.toggle('ready', !feverOn && M3.fever >= 100); }
  const ft = $('#m3FeverTxt'); if (ft) { const txt = feverOn ? ('FEVER TIME! ×2 · ' + M3.feverT.toFixed(1) + '초') : (M3.fever >= 100 ? 'FEVER 준비 완료!' : '콤보로 충전! ' + Math.round(M3.fever || 0) + '%'); if (ft.textContent !== txt) ft.textContent = txt; }
  const hint = $('#m3Hint');
  if (hint) {
    /* v96(#43580): 하단 안내는 12px 1줄 컴팩트 — 말줄임 0 (짧고 읽기 좋게)
       v117(#58397): 기본 규칙 문구('4개=로켓 …')는 거대 흰 바 → 숨기고 '?' 도움말 시트로 이동.
       동적 안내(마지막 한 수·이동 5 이하·구출)만 슬림 크림 알약으로 표시 */
    let txt = M3.rescue ? '철창 옆 매치·특수 간식으로 구출!' : '4개=로켓 · L/T=폭탄 · 5개=무지개 · 2×2=프로펠러';
    let dyn = !!M3.rescue;
    if (!M3.over && M3.moves === 1) { txt = '마지막 한 수! 목표를 채우면 클리어!'; dyn = true; }
    else if (!M3.over && M3.moves <= 5) { txt = '이동 ' + M3.moves + '번 남았어요! 콤보로 몰아치세요!'; dyn = true; }
    hint.classList.toggle('m3-rule-hide', !dyn);
    if (hint.textContent !== txt) hint.textContent = txt;
  }
  const board = $('#m3Board'); if (board) board.classList.toggle('win-pulse', !!M3.over && M3.won);
  try { syncMatch3V59Layout(); } catch (e) {}
}
/* v96(#43580): 매치-3 세로 흐름 자동 맞춤 — 삼성 인터넷 짧은 뷰포트(390×700)에서도
   상단 HUD → 목표칩 줄 → 8×8 보드 → 1줄 안내 → 힌트 보기 버튼이 8~10px 간격으로 겹침 0.
   v59 초슬림 HUD 모드에서 남은 세로 공간을 실측해 1:1 정사각 보드 폭(--m3sz)을 클램프한다. */
function fitMatch3Board(){
  const hud = $('#match3Hud'); if (!hud || !hud.classList.contains('on')) return;
  const board = $('#m3Board'), wrap = $('.m3-wrap'); if (!board || !wrap) return;
  const ap = $('#arcadePlay');
  if (!ap || !ap.classList.contains('v59')) { if (board.style.getPropertyValue('--m3sz')) { board.style.removeProperty('--m3sz'); M3._fitKey = ''; } return; }
  const H = hud.clientHeight, W = hud.clientWidth; if (H < 120 || W < 120) return;
  let cs, ws; try { cs = getComputedStyle(hud); ws = getComputedStyle(wrap); } catch (e) { return; }
  const px = (v) => parseFloat(v) || 0;
  const pT = px(cs.paddingTop), pB = px(cs.paddingBottom), pL = px(cs.paddingLeft), pR = px(cs.paddingRight);
  const gap = px(cs.rowGap) || px(cs.gap) || 8;
  const chromeH = px(ws.paddingTop) + px(ws.paddingBottom) + px(ws.borderTopWidth) + px(ws.borderBottomWidth);
  const chromeW = px(ws.paddingLeft) + px(ws.paddingRight) + px(ws.borderLeftWidth) + px(ws.borderRightWidth);
  let otherH = 0, others = 0;
  for (const el of hud.children) {
    if (el === wrap) continue;
    if (el.offsetParent === null) continue; /* display:none 부모(숨긴 구형 HUD 칩) 제외 */
    const s = getComputedStyle(el); if (s.display === 'none' || s.position === 'absolute' || s.position === 'fixed') continue;
    otherH += el.offsetHeight; others++;
  }
  const availH = H - pT - pB - gap * others - otherH - chromeH;
  const availW = W - pL - pR - chromeW;
  const size = Math.max(160, Math.floor(Math.min(availW, availH)));
  const key = size + ':' + W + ':' + H + ':' + otherH + ':' + others;
  if (M3._fitKey === key) return;
  M3._fitKey = key;
  board.style.setProperty('--m3sz', size + 'px');
}
/* ---------------- v117: v59 초슬림 HUD 밴드 실측 · 불투명 콤보 스티커 POP · '?' 도움말 시트 ---------------- */
function syncMatch3V59Layout(){
  try {
    const hud = document.getElementById('v59Hud'); const ap = document.getElementById('arcadePlay');
    if (!hud || !ap || !ap.classList.contains('v59') || hud.getAttribute('data-game') !== 'match3') return;
    const lv = hud.querySelector('.v59-lv'), chips = hud.querySelector('.v59-chips'), center = hud.querySelector('.v59-center');
    if (!lv || !chips || !center) return;
    const hr = hud.getBoundingClientRect(); if (hr.width < 120) return;
    const lr = lv.getBoundingClientRect(), cr = chips.getBoundingClientRect();
    if (lr.width < 1 || cr.width < 1) return;
    const gap = 8;
    const l = Math.max(0, Math.round(lr.right - hr.left + gap));
    const r = Math.max(0, Math.round(hr.right - cr.left + gap));
    const avail = Math.max(48, Math.round((cr.left - lr.right) - gap * 2));
    const big = center.querySelector('b'); const txt = big ? (big.textContent || '') : '';
    /* '이동 32' 글자 폭 근사: 한글 1em · 숫자 0.58em · 공백 0.3em */
    let em = 0; for (let i = 0; i < txt.length; i++) { const ch = txt.charAt(i); em += /\s/.test(ch) ? 0.3 : (/[0-9]/.test(ch) ? 0.58 : 1); }
    if (!em) em = 3.4;
    const fs = Math.max(14, Math.min(26, Math.floor(avail / em)));
    const k = l + ':' + r + ':' + fs;
    if (hud._m3cK !== k) {
      hud._m3cK = k;
      hud.style.setProperty('--m3c-l', l + 'px'); hud.style.setProperty('--m3c-r', r + 'px'); hud.style.setProperty('--m3c-fs', fs + 'px');
    }
  } catch (e) {}
}
function m3PopLayer(){
  const hud = $('#match3Hud'); if (!hud) return null;
  let layer = hud.querySelector('.m3-pop-layer');
  if (!layer) { layer = document.createElement('div'); layer.className = 'm3-pop-layer'; hud.appendChild(layer); }
  return layer;
}
function m3ComboPopPos(){
  const hud = $('#match3Hud'), board = $('#m3Board');
  if (!hud || !board) return { x: 195, y: 120 };
  const hr = hud.getBoundingClientRect(), br = board.getBoundingClientRect();
  if (hr.width < 10 || br.width < 10) return { x: (hr.width || 390) / 2, y: 120 };
  /* 목표 줄(← 행) 바로 아래 · 보드 첫 줄 위 — 전용 여백 레인 중앙 */
  /* v127: 팝 세로 중심 = 보드 윗변에서 17px 위(여백 레인 중앙). 화면이 아주 짧아도 18px 아래로는 내려가지 않게 클램프 */
  return { x: Math.round(br.left - hr.left + br.width / 2), y: Math.round(Math.max(18, br.top - hr.top - 17)) };
}
let _m3ComboEl = null, _m3ComboKey = '', _m3ComboT = 0;
function showComboPop(chain){
  chain = Math.max(2, chain | 0);
  const now = Date.now(); const key = 'combo:' + chain;
  if (_m3ComboKey === key && now - _m3ComboT < 140) { M3._popSkips = (M3._popSkips || 0) + 1; return null; }
  _m3ComboKey = key; _m3ComboT = now;
  const layer = m3PopLayer(); if (!layer) return null;
  try { layer.querySelectorAll('.m3-combo-pop').forEach(n => n.remove()); } catch (e) {}
  if (_m3ComboEl) { try { _m3ComboEl.remove(); } catch (e) {} _m3ComboEl = null; }
  /* v127: 같은 레인을 쓰는 자동 섞기 토스트가 떠 있으면 내려 콤보 글씨와 겹치지 않게 */
  try { const _wr = $('.m3-wrap'); const _tt = _wr && _wr.querySelector('.m3-toast'); if (_tt) _tt.remove(); } catch (e) {}
  const sub = chain >= 5 ? '불꽃 연쇄!' : chain >= 3 ? '연쇄 폭발!' : '';
  const el = document.createElement('div');
  el.className = 'm3-combo-pop c' + Math.min(6, chain) + (chain >= 5 ? ' hot' : '');
  el.setAttribute('role', 'status');
  el.setAttribute('data-chain', String(Math.min(8, chain))); /* v135: 연쇄 4+ 금빛 아우라 · 6+ 크기/골드 강조 */
  el.innerHTML = '<b class="m3-cp-main">COMBO <i>×</i>' + chain + '</b>' + (sub ? '<span class="m3-cp-sub">' + sub + '</span>' : '');
  const pos = m3ComboPopPos();
  el.style.left = pos.x + 'px'; el.style.top = pos.y + 'px';
  layer.appendChild(el); _m3ComboEl = el;
  setTimeout(() => { try { el.remove(); } catch (e) {} if (_m3ComboEl === el) _m3ComboEl = null; }, 760 * (M3._slow || 1));
  return el;
}
function clearComboPop(){ try { if (_m3ComboEl) _m3ComboEl.remove(); } catch (e) {} _m3ComboEl = null; _m3ComboKey = ''; _m3ComboT = 0; }
const M3_HELP_ROWS = [['row', '4개 일직선', '가로·세로 로켓'], ['bomb', 'L·T 모양', '3×3 폭탄'], ['rainbow', '5개 일직선', '무지개 간식'], ['prop', '2×2 네모', '프로펠러']];
function m3HelpIcon(sp){
  const q = M3Q;
  if (sp === 'row') return 'assets/minigames/v100/m3-rocket-h.png' + q;
  if (sp === 'bomb') return 'assets/minigames/v100/m3-bomb.png' + q;
  if (sp === 'rainbow') return 'assets/minigames/v100/m3-rainbow.png' + q;
  return 'assets/artpack/boosters-a/orbit_blade.webp' + q;
}
function ensureM3HelpUI(){
  try {
    const hud = $('#match3Hud'); if (!hud) return;
    let act = document.getElementById('m3Actions');
    if (!act) { act = document.createElement('div'); act.id = 'm3Actions'; act.className = 'm3-actions'; hud.appendChild(act); }
    const hintBtn = document.getElementById('m3HintBtn');
    if (hintBtn && hintBtn.parentNode !== act) act.appendChild(hintBtn);
    let hb = document.getElementById('m3HelpBtn');
    if (!hb) {
      hb = document.createElement('button'); hb.type = 'button'; hb.id = 'm3HelpBtn'; hb.className = 'm3-help-btn';
      hb.setAttribute('aria-label', '특수 간식 도움말'); hb.textContent = '?';
      act.appendChild(hb);
    } else if (hb.parentNode !== act) act.appendChild(hb);
    if (hb && !hb._m3Bound) {
      hb._m3Bound = true;
      hb.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); toggleM3Help(); });
    }
    let sheet = document.getElementById('m3HelpSheet');
    if (!sheet) {
      sheet = document.createElement('div'); sheet.id = 'm3HelpSheet'; sheet.className = 'm3-help-sheet';
      sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', '특수 간식 도움말'); sheet.setAttribute('aria-hidden', 'true');
      const rows = M3_HELP_ROWS.map(r => '<div class="m3-help-row"><i class="m3-help-ico"><img src="' + m3HelpIcon(r[0]) + '" alt="" draggable="false"></i><span class="m3-help-tx"><b>' + r[1] + '</b><em>' + r[2] + '</em></span></div>').join('');
      sheet.innerHTML = '<div class="m3-help-head"><b>특수 간식</b><button type="button" class="m3-help-x" aria-label="도움말 닫기">✕</button></div>' +
        '<div class="m3-help-grid">' + rows + '</div>' +
        '<p class="m3-help-tip">특수 간식끼리 서로 바꾸면 한 번에 크게 터져요!</p>';
      const ap = $('#arcadePlay') || document.body; ap.appendChild(sheet);
      sheet.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); closeM3Help(); });
    }
  } catch (e) {}
}
function openM3Help(){
  const s = document.getElementById('m3HelpSheet'); if (!s) return;
  s.classList.add('on'); s.setAttribute('aria-hidden', 'false');
  clearTimeout(M3._helpT); M3._helpT = setTimeout(closeM3Help, 5000);
}
function closeM3Help(){
  const s = document.getElementById('m3HelpSheet'); if (!s) return;
  s.classList.remove('on'); s.setAttribute('aria-hidden', 'true');
  clearTimeout(M3._helpT); M3._helpT = 0;
}
function toggleM3Help(){ const s = document.getElementById('m3HelpSheet'); if (!s) return; if (s.classList.contains('on')) closeM3Help(); else openM3Help(); }
function floatAt(idx, text, cls){
  const layer = $('#m3Float'); const wrap = $('.m3-wrap'); const c = cellCenter(idx); if (!layer || !wrap || !c) return;
  /* v117: 불투명 딥틸 알약 + 같은 종류(score/sp)는 동시 1개만 — 겹침·반투명 뭉개짐 0 */
  const token = (cls || '').trim().split(/\s+/)[0];
  if (token) { try { layer.querySelectorAll('.m3-fl.' + token).forEach(n => n.remove()); } catch (e) {} }
  /* v57: #m3Float(absolute inset0, .m3-wrap 기준) — .m3-fl 은 absolute 로 셀 중심 위에 정확히 띄운다 (backdrop-filter containing block 영향 제거) */
  const el = document.createElement('span'); el.className = 'm3-fl ' + (cls || ''); el.textContent = text;
  /* v127: 특수생성(sp) 알약은 위로 · 점수(sc) 알약은 아래로 — 붙어 있는 칸에 동시에 떠도 두 알약이 겹치지 않는다 */
  const dy = token === 'sp' ? -c.sz * 0.30 : token === 'sc' ? c.sz * 0.28 : -c.sz * 0.08;
  el.style.left = c.x + 'px'; el.style.top = (c.y + dy) + 'px';
  layer.appendChild(el); setTimeout(() => { try { el.remove(); } catch (e) {} }, 780 * (M3._slow || 1));
}
/* ---------------- v9.4 주스 VFX: 팝 파티클 · 로켓 빔 · 폭탄 충격파 · 번개 · 콤보 배너 (v57 폭발력 강화) ---------------- */
function fxLayer(){ const wrap = $('.m3-wrap'); if (!wrap) return null; let fx = wrap.querySelector('.m3-fx'); if (!fx) { fx = document.createElement('div'); fx.className = 'm3-fx'; wrap.appendChild(fx); } return fx; }
function boardMetrics(){ const b = $('#m3Board'); const w = $('.m3-wrap'); if (!b || !w) return null; const br = b.getBoundingClientRect(), wr = w.getBoundingClientRect(); const sz = br.width / N; return { x: br.left - wr.left, y: br.top - wr.top, w: br.width, h: br.height, sz }; }
function cellCenter(idx){
  const el = M3.cells && M3.cells[idx]; const wrap = $('.m3-wrap');
  if (el && wrap && el.getBoundingClientRect) { const r = el.getBoundingClientRect(), wr = wrap.getBoundingClientRect(); if (r.width > 0) { const sz = r.width; return { x: r.left - wr.left + sz / 2, y: r.top - wr.top + sz / 2, sz, box: { x: r.left - wr.left, y: r.top - wr.top, w: r.width, h: r.height } }; } }
  const m = boardMetrics(); if (!m) return null; return { x: m.x + ((idx % N) + 0.5) * m.sz, y: m.y + (((idx / N) | 0) + 0.5) * m.sz, sz: m.sz, m };
}
/* ---------------- v170 병렬 2 (#70537): 가벼운 단일 <canvas> 파티클 버스트 ----------------
   무거운 DOM 폭죽(.m3-p · .m3-sprinkle · .m3-star · .m3-confetti · .m3-diamond 수십~수백 노드 + CSS 애니메이션) 대신
   .m3-wrap 안 단일 캔버스 1장에 파티클을 그리고, 파티클이 살아 있는 동안만 rAF 1개로 돌린다(비면 스스로 정지).
   2D 컨텍스트를 못 얻는 환경(단위 테스트 jsdom 등)은 기존 DOM 경로로 안전 폴백 → 기존 연출 계약 100% 보존.
   평면 링 금지 규칙 준수: 캔버스 원호 미사용 — 사각·마름모·4각 별 다각형만. 전용 FX 난수(fxRnd)만 사용. */
const M3_PFX_MAX = 460;
const PFX = { cv: null, cx: null, raf: 0, last: 0, w: 0, h: 0, dpr: 1, parts: [], wrap: null };

function pfxAvail(){
  try {
    if (typeof CanvasRenderingContext2D === 'undefined') return false;
    if (typeof document === 'undefined' || !document.createElement) return false;
    return true;
  } catch (e) { return false; }
}
function pfxEnsure(){
  if (PFX.cx && PFX.cv && PFX.cv.parentNode) return PFX.cx;
  const wrap = $('.m3-wrap'); if (!wrap) return null;
  let cv = wrap.querySelector('canvas.m3-pfx');
  if (!cv) { cv = document.createElement('canvas'); cv.className = 'm3-pfx'; cv.setAttribute('aria-hidden', 'true'); wrap.appendChild(cv); }
  cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:9;';
  let cx = null; try { cx = cv.getContext('2d', { alpha: true }); } catch (e) { cx = null; }
  if (!cx || !cx.fillRect) return null;
  PFX.cv = cv; PFX.cx = cx; PFX.wrap = wrap;
  return cx;
}
function pfxResize(){
  const wrap = PFX.wrap || $('.m3-wrap'); if (!wrap || !PFX.cv) return false;
  const w = Math.round(wrap.clientWidth || 0), h = Math.round(wrap.clientHeight || 0);
  if (!(w > 4) || !(h > 4)) return false;   /* 레이아웃 전(0px) — 그리지 않는다 */
  const dpr = Math.min(1.5, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  if (PFX.w !== w || PFX.h !== h || PFX.dpr !== dpr) { PFX.w = w; PFX.h = h; PFX.dpr = dpr; PFX.cv.width = Math.round(w * dpr); PFX.cv.height = Math.round(h * dpr); }
  return true;
}
function pfxStop(){ if (PFX.raf) { try { cancelAnimationFrame(PFX.raf); } catch (e) {} } PFX.raf = 0; PFX.last = 0; }
function pfxClear(){
  PFX.parts.length = 0; pfxStop();
  try { if (PFX.cx && PFX.cv) { PFX.cx.setTransform(1, 0, 0, 1, 0, 0); PFX.cx.clearRect(0, 0, PFX.cv.width, PFX.cv.height); } } catch (e) {}
}
function pfxStarPath(x, r){
  const ir = r * 0.34; x.beginPath();
  for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4; const rad = (i & 1) ? ir : r; const px = Math.cos(an) * rad, py = Math.sin(an) * rad; if (i === 0) x.moveTo(px, py); else x.lineTo(px, py); }
  x.closePath();
}
function pfxColor(kind, i, color, palette, r){
  if (kind === 'star' || kind === 'diamond') return (i % 3 === 0) ? '#FFFFFF' : (color || '#FFE066');
  if (kind === 'sprinkle' || kind === 'confetti') return (i === 0 && color) ? color : ((palette && palette.length && palette[(r() * palette.length) | 0]) || color || '#FFE066');
  return color || '#FFE066';
}
/* 파티클 n개 방출 — 캔버스 경로로 그렸으면 true, 폴백(DOM)이면 false */
function pfxEmit(kind, px, py, color, count, spread, sz, rng, palette){
  if (!pfxAvail()) return false;
  const x = pfxEnsure(); if (!x) return false;
  if (!pfxResize()) return false;
  const r = rng || fxRnd; const n = Math.max(1, Math.min(18, count || 8)); const sp = spread || 1; const s0 = Math.max(8, sz || 36);
  const parts = PFX.parts;
  for (let i = 0; i < n; i++) {
    const ang = (Math.PI * 2 * i / n) + r() * 1.1;
    let spd, g, life, s, vr, h = 0;
    if (kind === 'dot') { spd = s0 * (1.9 + r() * 2.1) * sp; g = s0 * 5.0; life = 0.42 + r() * 0.1; s = s0 * (0.11 + r() * 0.12); vr = 0; }
    else if (kind === 'sprinkle') { spd = s0 * (1.7 + r() * 2.0) * sp; g = s0 * 6.8; life = 0.58 + r() * 0.12; s = Math.max(5, s0 * (0.14 + r() * 0.1)); vr = (r() < 0.5 ? -1 : 1) * (3 + r() * 6); h = -s0 * 0.9; }
    else if (kind === 'confetti') { spd = s0 * (1.6 + r() * 1.9) * sp; g = s0 * 7.2; life = 0.66 + r() * 0.16; s = Math.max(5, s0 * (0.13 + r() * 0.1)); vr = (r() < 0.5 ? -1 : 1) * (4 + r() * 8); h = -s0 * 1.0; }
    else if (kind === 'star') { spd = s0 * (1.5 + r() * 1.6) * sp; g = s0 * 2.4; life = 0.56 + r() * 0.14; s = Math.max(7, s0 * (0.2 + r() * 0.14)); vr = (r() < 0.5 ? -1 : 1) * (2 + r() * 4); h = -s0 * 0.35; }
    else { spd = s0 * (1.5 + r() * 1.6) * sp; g = s0 * 2.2; life = 0.54 + r() * 0.14; s = Math.max(6, s0 * (0.16 + r() * 0.12)); vr = (r() < 0.5 ? -1 : 1) * (3 + r() * 5); h = -s0 * 0.3; }
    parts.push({ shape: kind, x: px, y: py, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd * 0.86 + h, g: g, drag: 1.6, rot: r() * 6.28, vr: vr, s: s, c: pfxColor(kind, i, color, palette, r), life: life, max: life });
  }
  if (parts.length > M3_PFX_MAX) parts.splice(0, parts.length - M3_PFX_MAX);
  M3.pfxBits = (M3.pfxBits || 0) + n; M3.pfxBursts = (M3.pfxBursts || 0) + 1; M3.pfxLastKind = kind;
  if (!PFX.raf) { PFX.last = 0; try { PFX.raf = requestAnimationFrame(pfxFrame); } catch (e) { PFX.raf = 0; } }
  return true;
}
function pfxFrame(ts){
  PFX.raf = 0;
  const x = PFX.cx; if (!x) return;
  const now = (typeof ts === 'number' && ts > 0) ? ts : ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now());
  let dt = PFX.last ? (now - PFX.last) / 1000 : 0.016; PFX.last = now;
  if (!(dt > 0)) dt = 0.016; if (dt > 0.05) dt = 0.05;
  if (typeof document !== 'undefined' && document.hidden) dt = 0;
  const parts = PFX.parts;
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.life -= dt;
    if (p.life <= 0) { parts.splice(i, 1); continue; }
    p.vy += p.g * dt; p.vx *= Math.max(0, 1 - p.drag * dt); p.vy *= Math.max(0, 1 - p.drag * dt * 0.45);
    p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
  }
  try {
    x.setTransform(PFX.dpr, 0, 0, PFX.dpr, 0, 0);
    x.clearRect(0, 0, PFX.w, PFX.h);
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i]; const a = Math.max(0, Math.min(1, p.life / p.max));
      x.globalAlpha = Math.min(1, a * 1.5); x.fillStyle = p.c;
      if (p.shape === 'dot') { const s = p.s * (0.6 + 0.4 * a); x.fillRect(p.x - s / 2, p.y - s / 2, s, s); continue; }
      x.save(); x.translate(p.x, p.y); x.rotate(p.rot);
      if (p.shape === 'star') { pfxStarPath(x, p.s * (0.55 + 0.45 * a)); x.fill(); }
      else if (p.shape === 'diamond') { x.beginPath(); x.moveTo(0, -p.s * 1.25); x.lineTo(p.s * 0.72, 0); x.lineTo(0, p.s * 1.25); x.lineTo(-p.s * 0.72, 0); x.closePath(); x.fill(); }
      else if (p.shape === 'confetti') x.fillRect(-p.s / 2, -p.s * 0.32, p.s, p.s * 0.64);
      else x.fillRect(-p.s / 2, -p.s * 0.22, p.s, p.s * 0.44);
      x.restore();
    }
    x.globalAlpha = 1;
  } catch (e) {}
  if (parts.length) { try { PFX.raf = requestAnimationFrame(pfxFrame); } catch (e) { PFX.raf = 0; } }
  else { try { x.clearRect(0, 0, PFX.w, PFX.h); } catch (e) {} PFX.last = 0; }
}
function pfxState(){ return { on: !!PFX.cx, live: PFX.parts.length, raf: !!PFX.raf, w: PFX.w, h: PFX.h, dpr: PFX.dpr, max: M3_PFX_MAX, bursts: M3.pfxBursts || 0, bits: M3.pfxBits || 0, lastKind: M3.pfxLastKind || null }; }
function fxBurst(idx, color, count, spread, rng){
  const c = cellCenter(idx); if (!c) return;
  const _r = rng || Math.random; /* v135: 새 연출은 전용 FX 난수(rng)만 써서 게임 난수열(보드 리필)을 건드리지 않는다 */
  const n = count || 7; const sp = spread || 1;
  /* v170: 캔버스 파티클 우선 — DOM 폭죽(.m3-p)은 폴백에서만 */
  if (pfxEmit('dot', c.x, c.y, color, n, sp, c.sz, _r)) return;
  const fx = fxLayer(); if (!fx) return;
  for (let i = 0; i < n; i++) {
    const d = document.createElement('i'); d.className = 'm3-p'; d.style.left = c.x + 'px'; d.style.top = c.y + 'px'; d.style.background = color;
    const ang = (Math.PI * 2 * i / n) + _r() * 0.8, dist = c.sz * (0.42 + _r() * 0.78) * sp;
    d.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'px'); d.style.setProperty('--dy', (Math.sin(ang) * dist).toFixed(1) + 'px');
    d.style.width = d.style.height = (c.sz * (0.11 + _r() * 0.12)).toFixed(1) + 'px';
    fx.appendChild(d); setTimeout(() => { try { d.remove(); } catch (e) {} }, 560 * (M3._slow || 1));
  }
}
function fxBeam(idx, dir, color){
  const fx = fxLayer(); const c = cellCenter(idx); const wrap = $('.m3-wrap'); if (!fx || !c || !wrap) return;
  const wr = wrap.getBoundingClientRect(); const bw = wr.width, bh = wr.height;
  const thick = Math.max(13, c.sz * 0.42);
  const el = document.createElement('i'); el.className = 'm3-beam ' + (dir === 'v' ? 'v' : 'h');
  if (dir === 'v') { el.style.left = (c.x - thick / 2) + 'px'; el.style.top = '4px'; el.style.width = thick + 'px'; el.style.height = (bh - 8) + 'px'; }
  else { el.style.left = '4px'; el.style.top = (c.y - thick / 2) + 'px'; el.style.width = (bw - 8) + 'px'; el.style.height = thick + 'px'; }
  el.style.setProperty('--bc', color); fx.appendChild(el);
  setTimeout(() => { try { el.remove(); } catch (e) {} }, 470 * (M3._slow || 1));
}
/* ---------------- v151(#66704): 평면 라인원(확대 링) 완전 제거 → 화려한 캔디 폭발 VFX ----------------
   섬광 코어 · 십자 빛살 · 설탕 컨페티 파편 · 회전 다이아 스파클 · 타일 바운스 · 콤보 버스트
   전부 transform/opacity 애니메이션 only · 파티클 상한(fxPush) · 전용 FX 난수(fxRnd)만 사용 */
const M3_FX_CAP = 180; /* v151: .m3-fx 안 동시 FX 노드 상한 — 대량 연쇄에서 GC/리플로우 폭주 방지 */
const M3_CONFETTI_COLS = ['#FFE066', '#FF6F91', '#45C9FF', '#63D97A', '#FFB24A', '#A98BFF', '#FFF8EC', '#FF5C9E'];
/* v151: FX 레이어에 노드 추가 — 상한을 넘으면 작은 파티클부터 정리 (배너·섬광·코어·빛살·빔 등 큰 효과는 보존) */
function fxPush(fx, el){
  if (!fx || !el) return false;
  try {
    if (fx.childElementCount >= M3_FX_CAP) {
      const kids = fx.children; let victim = null;
      /* 1순위: 작은 파티클(가루·스파크·스프링클·컨페티·다이아·별·하트·고스트) */
      for (let i = 0; i < kids.length; i++) {
        const c = kids[i]; if (c === el || !c.classList) continue;
        if (c.classList.contains('m3-p') || c.classList.contains('m3-spark') || c.classList.contains('m3-sprinkle') || c.classList.contains('m3-confetti') || c.classList.contains('m3-diamond') || c.classList.contains('m3-star') || c.classList.contains('m3-heart') || c.classList.contains('m3-ghost')) { victim = c; break; }
      }
      /* 2순위: 그 외 (배너·섬광·코어·빛살·빔·번개·십자·궤적·비행체는 보존) */
      if (!victim) for (let i = 0; i < kids.length; i++) {
        const c = kids[i]; if (c === el || !c.classList) continue;
        if (c.classList.contains('m3-banner') || c.classList.contains('m3-flash') || c.classList.contains('m3-core') || c.classList.contains('m3-xflare') || c.classList.contains('m3-beam') || c.classList.contains('m3-zap') || c.classList.contains('m3-cross') || c.classList.contains('m3-arc') || c.classList.contains('m3-fly')) continue;
        victim = c; break;
      }
      if (victim) victim.remove();
    }
    fx.appendChild(el); return true;
  } catch (e) { return false; }
}
/* 짧은 크림/골드 섬광 코어 — 방사형 글로우가 톡 번쩍 (테두리·원형 라인 0) */
function fxFlashCore(idx, color, scale){
  const fx = fxLayer(); const c = cellCenter(idx); if (!fx || !c) return;
  const sc = Math.max(0.6, Math.min(4.2, scale || 2.1));
  const el = document.createElement('i'); el.className = 'm3-core';
  el.style.left = c.x + 'px'; el.style.top = c.y + 'px';
  const size = c.sz * (1.25 + sc * 0.52);
  el.style.width = size.toFixed(1) + 'px'; el.style.height = size.toFixed(1) + 'px';
  el.style.setProperty('--cc', color || '#FFE033');
  fxPush(fx, el);
  M3.flashCores = (M3.flashCores || 0) + 1;
  setTimeout(() => { try { el.remove(); } catch (e) {} }, 420 * (M3._slow || 1));
}
/* 십자 빛살(cross-flare) — 중심에서 가로·세로·대각 빛살이 뻗으며 회전 (opt.diag=false 면 십자만 · opt.delay 지연ms) */
function fxCrossFlare(idx, color, scale, opt){
  const fx = fxLayer(); const c = cellCenter(idx); if (!fx || !c) return;
  opt = opt || {};
  const sc = Math.max(0.6, Math.min(5.2, scale || 2.1));
  const len = c.sz * (2.1 + sc * 1.15);
  const thick = Math.max(7, c.sz * (0.13 + sc * 0.034));
  const delay = opt.delay || 0;
  const el = document.createElement('i'); el.className = 'm3-xflare';
  el.style.left = c.x + 'px'; el.style.top = c.y + 'px';
  el.style.setProperty('--cc', color || '#FFE033');
  el.style.setProperty('--fl', len.toFixed(1) + 'px');
  el.style.setProperty('--ft', thick.toFixed(1) + 'px');
  const rays = opt.diag === false ? [0, 90] : [0, 90, 45, -45];
  for (let k = 0; k < rays.length; k++) {
    const r = document.createElement('i'); r.style.setProperty('--fr', rays[k] + 'deg');
    r.style.setProperty('--fd', (delay + k * 16) + 'ms');
    if (k >= 2) {
      /* 대각 빛살은 CSS 변수(--fl·--ft)로 짧고 가늘게 — !important 규칙도 그대로 통한다 */
      r.style.setProperty('--fl', (len * 0.62).toFixed(1) + 'px');
      r.style.setProperty('--ft', Math.max(5, thick * 0.7).toFixed(1) + 'px');
    }
    el.appendChild(r);
  }
  fxPush(fx, el);
  M3.crossFlares = (M3.crossFlares || 0) + 1;
  setTimeout(() => { try { el.remove(); } catch (e) {} }, (620 + delay) * (M3._slow || 1));
}
/* 설탕 컨페티 파편 — 다이아·리본·삼각 조각이 중력 포물선으로 흩날린다 */
function fxConfetti(idx, color, count, spread){
  const c = cellCenter(idx); if (!c) return;
  const n = Math.max(1, Math.min(18, count || 8)); const sp = spread || 1;
  /* v170: 캔버스 단일 레이어 우선(무거운 .m3-confetti DOM 폭죽 대체) · 카운터는 동일하게 누적 */
  if (pfxEmit('confetti', c.x, c.y, color, n, sp, c.sz, fxRnd, M3_CONFETTI_COLS)) { M3.confettiBits = (M3.confettiBits || 0) + n; return; }
  const fx = fxLayer(); if (!fx) return;
  const _r = fxRnd;
  const shapes = ['d', 'r', 't'];
  for (let i = 0; i < n; i++) {
    const d = document.createElement('i'); d.className = 'm3-confetti ' + shapes[(i + ((_r() * 3) | 0)) % 3];
    d.style.left = c.x + 'px'; d.style.top = c.y + 'px';
    d.style.setProperty('--cc', (i === 0 && color) ? color : M3_CONFETTI_COLS[(_r() * M3_CONFETTI_COLS.length) | 0]);
    const ang = (Math.PI * 2 * i / n) + _r() * 1.1, dist = c.sz * (0.5 + _r() * 0.85) * sp;
    d.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'px');
    d.style.setProperty('--dy', (Math.sin(ang) * dist * 0.82).toFixed(1) + 'px');
    d.style.setProperty('--peak', (c.sz * (0.14 + _r() * 0.34)).toFixed(1) + 'px');
    d.style.setProperty('--drop', (c.sz * (0.22 + _r() * 0.3)).toFixed(1) + 'px');
    d.style.setProperty('--rot', ((_r() < 0.5 ? -1 : 1) * (180 + _r() * 420)).toFixed(0) + 'deg');
    d.style.setProperty('--fd', (_r() * 50).toFixed(0) + 'ms');
    const w = Math.max(5, c.sz * (0.13 + _r() * 0.1));
    d.style.width = w.toFixed(1) + 'px'; d.style.height = (w * (0.6 + _r() * 0.55)).toFixed(1) + 'px';
    fxPush(fx, d);
    setTimeout(() => { try { d.remove(); } catch (e) {} }, 780 * (M3._slow || 1));
  }
  M3.confettiBits = (M3.confettiBits || 0) + n;
}
/* 회전 다이아 스파클 — 다이아몬드 결정이 200°+ 회전하며 튀어오른다 */
function fxDiamonds(idx, color, count){
  const c = cellCenter(idx); if (!c) return;
  const n = Math.max(1, Math.min(14, count || 5));
  if (pfxEmit('diamond', c.x, c.y, color, n, 1, c.sz, fxRnd)) { M3.diamondBits = (M3.diamondBits || 0) + n; return; }
  const fx = fxLayer(); if (!fx) return;
  const _r = fxRnd;
  for (let i = 0; i < n; i++) {
    const d = document.createElement('i'); d.className = 'm3-diamond';
    d.style.left = c.x + 'px'; d.style.top = c.y + 'px';
    d.style.setProperty('--sc', i % 3 === 0 ? '#FFFFFF' : (color || '#FFE066'));
    const ang = (Math.PI * 2 * i / n) + _r() * 0.8, dist = c.sz * (0.42 + _r() * 0.62);
    const dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist;
    d.style.setProperty('--dx', dx.toFixed(1) + 'px'); d.style.setProperty('--dy', dy.toFixed(1) + 'px');
    d.style.setProperty('--dx2', (dx * 1.3).toFixed(1) + 'px'); d.style.setProperty('--dy2', (dy * 1.3).toFixed(1) + 'px');
    d.style.setProperty('--fd', (_r() * 50).toFixed(0) + 'ms');
    const ss = Math.max(6, c.sz * (0.16 + _r() * 0.12));
    d.style.width = ss.toFixed(1) + 'px'; d.style.height = (ss * 1.25).toFixed(1) + 'px';
    fxPush(fx, d);
    setTimeout(() => { try { d.remove(); } catch (e) {} }, 700 * (M3._slow || 1));
  }
  M3.diamondBits = (M3.diamondBits || 0) + n;
}
/* 타일 바운스 — 주변 타일이 탄성 있게 출렁 (span 0 = 중심+상하좌우 5칸 · 거리별 28ms 지연) */
function fxTileBounce(idx, opt){
  opt = opt || {};
  const r0 = (idx / N) | 0, c0 = idx % N;
  const span = opt.span == null ? 1 : opt.span;
  const max = Math.min(9, opt.max || 9);
  const offs = span <= 0 ? [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] : null;
  const tiles = [];
  try { const prev = document.querySelectorAll('#m3Board .m3-tile.bounce'); for (let pk = 0; pk < prev.length; pk++) { prev[pk].classList.remove('bounce'); prev[pk].style.animationDelay = ''; } } catch (e) {}
  if (offs) {
    for (let k = 0; k < offs.length && tiles.length < max; k++) {
      const r = r0 + offs[k][0], c = c0 + offs[k][1]; if (r < 0 || r >= N || c < 0 || c >= N) continue;
      const cell = cellEl(r * N + c); const tile = cell && cell.querySelector ? cell.querySelector('.m3-tile') : null;
      if (tile) tiles.push({ tile: tile, d: (Math.abs(offs[k][0]) + Math.abs(offs[k][1])) * 28 + (opt.delay || 0) });
    }
  } else {
    for (let dr = -span; dr <= span; dr++) for (let dc = -span; dc <= span; dc++) {
      if (tiles.length >= max) continue;
      const r = r0 + dr, c = c0 + dc; if (r < 0 || r >= N || c < 0 || c >= N) continue;
      const cell = cellEl(r * N + c); const tile = cell && cell.querySelector ? cell.querySelector('.m3-tile') : null;
      if (!tile) continue;
      tiles.push({ tile: tile, d: (Math.abs(dr) + Math.abs(dc)) * 28 + (opt.delay || 0) });
    }
  }
  for (let k = 0; k < tiles.length; k++) {
    const t = tiles[k];
    try { t.tile.classList.remove('bounce'); void t.tile.offsetWidth; t.tile.style.animationDelay = t.d + 'ms'; t.tile.classList.add('bounce'); } catch (e) {}
  }
  if (tiles.length) {
    M3.tileBounces = (M3.tileBounces || 0) + 1;
    setTimeout(() => { try { for (let k = 0; k < tiles.length; k++) { tiles[k].tile.classList.remove('bounce'); tiles[k].tile.style.animationDelay = ''; } } catch (e) {} }, 640 * (M3._slow || 1));
  }
  return tiles.length;
}
/* 섬광 코어 + 십자 빛살 (+ 다이아) — 구 충격파 링의 자리를 대신한다 (v151) */
function fxBurstCore(idx, color, scale){
  const sc = Math.max(0.7, Math.min(4.2, scale || 2.1));
  try { fxFlashCore(idx, color, sc); } catch (e) {}
  try { fxCrossFlare(idx, color || '#FFE033', sc, { diag: sc >= 2.6 }); } catch (e) {}
  try { fxDiamonds(idx, color || '#FFE066', Math.min(8, Math.round(2 + sc))); } catch (e) {}
  M3.burstCores = (M3.burstCores || 0) + 1;
}
/* 설탕 컨페티 + 다이아 버스트 — 구 2겹 링의 자리를 대신한다 (v151) */
function fxSugarBurst(idx, color, scale){
  const sc = Math.max(0.7, Math.min(4.4, scale || 2.2));
  try { fxConfetti(idx, color, Math.min(16, Math.round(5 + sc * 2)), 0.85 + sc * 0.16); } catch (e) {}
  try { fxDiamonds(idx, color || '#FFE066', Math.min(8, Math.round(2 + sc * 1.2))); } catch (e) {}
  M3.sugarBursts = (M3.sugarBursts || 0) + 1;
}
/* 메가 버스트 — 섬광 코어 + 8줄기 십자 빛살(한 박자 늦은 2차 빛살) + 별·다이아·컨페티·하트 + 타일 바운스 (v151) */
function fxMegaBurst(idx, color, scale){
  const sc = Math.max(0.8, Math.min(5.6, scale || 3.0));
  const col = color || '#FFE033';
  try { fxFlashCore(idx, col, sc); } catch (e) {}
  try { fxCrossFlare(idx, col, sc, { diag: true }); } catch (e) {}
  try { fxCrossFlare(idx, '#FFF8EC', sc * 0.7, { diag: false, delay: 70 }); } catch (e) {}
  try { fxStars(idx, col, Math.min(14, Math.round(4 + sc * 1.4)), fxRnd); } catch (e) {}
  try { fxDiamonds(idx, col, Math.min(12, Math.round(3 + sc * 1.2))); } catch (e) {}
  try { fxConfetti(idx, col, Math.min(18, Math.round(7 + sc * 2.2)), 0.9 + sc * 0.14); } catch (e) {}
  if (sc >= 3.4) { try { fxHearts(idx, '#FF6B81', Math.min(8, Math.round(sc + 2)), fxRnd); } catch (e) {} }
  try { fxTileBounce(idx, { span: 1, max: 9 }); } catch (e) {}
  M3.megaBursts = (M3.megaBursts || 0) + 1;
}
/* 콤보 버스트 — 연쇄가 오를수록 보드에 섬광 코어·십자 빛살·컨페티·다이아·타일 바운스가 커진다 (v151) */
function fxComboBurst(chain, idx){
  const n = Math.max(2, (chain | 0) || 2);
  const col = n >= 6 ? '#FF5C9E' : n >= 5 ? '#FF6B3D' : n >= 4 ? '#FF7A2F' : n >= 3 ? '#FFB020' : '#F59E0B';
  try { fxFlashCore(idx, col, 1.3 + n * 0.42); } catch (e) {}
  try { fxCrossFlare(idx, col, 1.1 + n * 0.42, { diag: n >= 4 }); } catch (e) {}
  try { fxConfetti(idx, col, Math.min(18, 5 + n * 2), 1 + n * 0.08); } catch (e) {}
  try { fxDiamonds(idx, n >= 4 ? '#FFF3A0' : '#FFE066', Math.min(10, 3 + n)); } catch (e) {}
  try { fxTileBounce(idx, { span: n >= 4 ? 1 : 0, max: n >= 4 ? 9 : 5 }); } catch (e) {}
  M3.comboBursts = (M3.comboBursts || 0) + 1; M3.lastComboBurst = n;
  return n;
}
/* v80(§16): 특수 블록 발동 — 밝은 스파크 파티클 버스트(흰 코어 + 색 글로우) · 색별 잔상 */
function fxSpark(idx, color, count){
  const fx = fxLayer(); const c = cellCenter(idx); if (!fx || !c) return;
  const n = count || 10;
  for (let i = 0; i < n; i++) {
    const d = document.createElement('i'); d.className = 'm3-spark'; d.style.left = c.x + 'px'; d.style.top = c.y + 'px'; d.style.setProperty('--sc', color);
    const ang = (Math.PI * 2 * i / n) + Math.random() * 0.9, dist = c.sz * (0.55 + Math.random() * 0.95);
    d.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'px'); d.style.setProperty('--dy', (Math.sin(ang) * dist).toFixed(1) + 'px');
    const w = c.sz * (0.1 + Math.random() * 0.1); d.style.width = w.toFixed(1) + 'px'; d.style.height = w.toFixed(1) + 'px';
    fx.appendChild(d); setTimeout(() => { try { d.remove(); } catch (e) {} }, 520 * (M3._slow || 1));
  }
}
function fxGhost(idx, color){
  const fx = fxLayer(); const c = cellCenter(idx); if (!fx || !c) return;
  const el = document.createElement('i'); el.className = 'm3-ghost'; el.style.left = c.x + 'px'; el.style.top = c.y + 'px'; el.style.setProperty('--gc', color);
  const size = c.sz * 1.05; el.style.width = size + 'px'; el.style.height = size + 'px';
  fx.appendChild(el); setTimeout(() => { try { el.remove(); } catch (e) {} }, 480 * (M3._slow || 1));
}
/* v117(변신·발동 강화): 반짝임 별 파티클 — 황금 별이 회전하며 사방으로 튀어나간다 */
function fxStars(idx, color, count, rng){
  const c = cellCenter(idx); if (!c) return;
  const _r = rng || Math.random; /* v135: 기본은 기존과 동일(Math.random) · 새 연출은 전용 FX 난수 전달 */
  const n = count || 8;
  if (pfxEmit('star', c.x, c.y, color, n, 1, c.sz, _r)) return;
  const fx = fxLayer(); if (!fx) return;
  for (let i = 0; i < n; i++) {
    const d = document.createElement('i'); d.className = 'm3-star';
    d.style.left = c.x + 'px'; d.style.top = c.y + 'px';
    d.style.setProperty('--sc', i % 3 === 0 ? '#FFFFFF' : (color || '#FFE066'));
    const ang = (Math.PI * 2 * i / n) + _r() * 0.8, dist = c.sz * (0.5 + _r() * 0.6);
    const dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist;
    d.style.setProperty('--dx', dx.toFixed(1) + 'px'); d.style.setProperty('--dy', dy.toFixed(1) + 'px');
    d.style.setProperty('--dx2', (dx * 1.25).toFixed(1) + 'px'); d.style.setProperty('--dy2', (dy * 1.25).toFixed(1) + 'px');
    const ss = Math.max(7, c.sz * (0.2 + _r() * 0.14));
    d.style.width = ss.toFixed(1) + 'px'; d.style.height = ss.toFixed(1) + 'px';
    d.style.animationDelay = (_r() * 60).toFixed(0) + 'ms';
    fx.appendChild(d); setTimeout(() => { try { d.remove(); } catch (e) {} }, 720 * (M3._slow || 1));
  }
}
/* ---------------- v135: 애니팡·로얄매치급 폭발·비행 연출 ---------------- */
const M3_SPRINKLE_COLS = ['#FFE066', '#FF6F91', '#45C9FF', '#63D97A', '#FFB24A', '#A98BFF', '#FFF8EC'];
/* v135 전용 FX 난수 — 게임 규칙(Math.random 보드 리필·봇 시뮬)과 분리해 시각 효과가 난수열을 소비하지 않게 */
let _m3FxSeed = 0x9e3779b9;
function fxRnd(){ _m3FxSeed = (Math.imul(_m3FxSeed, 1664525) + 1013904223) | 0; return ((_m3FxSeed >>> 8) & 0xffffff) / 0x1000000; }
/* 다중 컬러 캔디 스프링클 가루 — 작은 알약 조각이 회전하며 튀고 살짝 떨어진다 */
function fxSprinkle(idx, color, count, spread){
  const c = cellCenter(idx); if (!c) return;
  const n = count || 8; const sp = spread || 1;
  if (pfxEmit('sprinkle', c.x, c.y, color, n, sp, c.sz, fxRnd, M3_SPRINKLE_COLS)) return;
  const fx = fxLayer(); if (!fx) return;
  const _r = fxRnd;
  for (let i = 0; i < n; i++) {
    const d = document.createElement('i'); d.className = 'm3-sprinkle';
    d.style.left = c.x + 'px'; d.style.top = c.y + 'px';
    d.style.setProperty('--sc', (i === 0 && color) ? color : M3_SPRINKLE_COLS[(_r() * M3_SPRINKLE_COLS.length) | 0]);
    const ang = (Math.PI * 2 * i / n) + _r() * 1.4, dist = c.sz * (0.55 + _r() * 0.95) * sp;
    d.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'px');
    d.style.setProperty('--dy', (Math.sin(ang) * dist * 0.86).toFixed(1) + 'px');
    d.style.setProperty('--peak', (c.sz * (0.12 + _r() * 0.32)).toFixed(1) + 'px');
    d.style.setProperty('--rot', ((_r() < 0.5 ? -1 : 1) * (160 + _r() * 300)).toFixed(0) + 'deg');
    d.style.setProperty('--sw', Math.max(6, c.sz * (0.14 + _r() * 0.1)).toFixed(1) + 'px');
    fx.appendChild(d); setTimeout(() => { try { d.remove(); } catch (e) {} }, 660 * (M3._slow || 1));
  }
}
/* ---------------- v144: 하트 파티클 · 십자 파동 · 콤보 테두리 글로우 (v151: 3중 파동 링 → fxMegaBurst) ---------------- */
/* 하트 버스트 — 콤보가 오를수록 코랄 하트가 회전하며 튀어오른다 (인라인 SVG · 이모지 0 · 전용 FX 난수) */
function fxHearts(idx, color, count, rng){
  const fx = fxLayer(); const c = cellCenter(idx); if (!fx || !c) return;
  const _r = rng || fxRnd; const n = count || 6;
  M3.heartBursts = (M3.heartBursts || 0) + 1;
  for (let i = 0; i < n; i++) {
    const d = document.createElement('i'); d.className = 'm3-heart';
    d.style.left = c.x + 'px'; d.style.top = c.y + 'px';
    const col = i % 3 === 0 ? '#FF8FA3' : (color || '#FF5C7A');
    d.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.6C7.4 17.2 3 13.6 3 9.3 3 6.4 5.2 4.2 8 4.2c1.6 0 3.1.8 4 2.1.9-1.3 2.4-2.1 4-2.1 2.8 0 5 2.2 5 5.1 0 4.3-4.4 7.9-9 12.3z" fill="' + col + '" stroke="#FFF8EC" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    const ang = (Math.PI * 2 * i / n) + _r() * 0.7, dist = c.sz * (0.5 + _r() * 0.7);
    const dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist - c.sz * 0.25;
    d.style.setProperty('--dx', dx.toFixed(1) + 'px'); d.style.setProperty('--dy', dy.toFixed(1) + 'px');
    d.style.setProperty('--dx2', (dx * 1.22).toFixed(1) + 'px'); d.style.setProperty('--dy2', (dy * 1.22 - c.sz * 0.45).toFixed(1) + 'px');
    const ss = Math.max(8, c.sz * (0.24 + _r() * 0.14));
    d.style.width = ss.toFixed(1) + 'px'; d.style.height = ss.toFixed(1) + 'px';
    d.style.animationDelay = (_r() * 50).toFixed(0) + 'ms';
    fx.appendChild(d); setTimeout(() => { try { d.remove(); } catch (e) {} }, 700 * (M3._slow || 1));
  }
}
/* 십자 파동 — 로켓 발동/생성 순간 가로·세로 두 줄기 빛이 칸 중심에서 보드 끝까지 쭉 뻗는다 */
function fxCrossWave(idx, color){
  const fx = fxLayer(); const c = cellCenter(idx); const wrap = $('.m3-wrap'); if (!fx || !c || !wrap) return;
  const wr = wrap.getBoundingClientRect(); const bw = wr.width, bh = wr.height;
  const thick = Math.max(16, c.sz * 0.62);
  M3.crossWaves = (M3.crossWaves || 0) + 1;
  for (const dir of ['h', 'v']) {
    const el = document.createElement('i'); el.className = 'm3-cross ' + dir;
    if (dir === 'h') { el.style.left = '0px'; el.style.top = (c.y - thick / 2) + 'px'; el.style.width = bw + 'px'; el.style.height = thick + 'px'; el.style.transformOrigin = c.x + 'px 50%'; }
    else { el.style.left = (c.x - thick / 2) + 'px'; el.style.top = '0px'; el.style.width = thick + 'px'; el.style.height = bh + 'px'; el.style.transformOrigin = '50% ' + c.y + 'px'; }
    el.style.setProperty('--cc', color || '#5FD0FF');
    fx.appendChild(el); setTimeout(() => { try { el.remove(); } catch (e) {} }, 540 * (M3._slow || 1));
  }
}
/* 3콤보 이상 — 보드 테두리 피버 글로우 클래스 토글 (0 이면 해제) */
function setComboGlow(chain){
  try {
    const hud = $('#match3Hud'); if (!hud) return;
    const n = chain | 0;
    hud.classList.toggle('m3-chain-3', n >= 3 && n < 4);
    hud.classList.toggle('m3-chain-4', n >= 4);
    if (n > (M3.comboGlowMax || 0)) M3.comboGlowMax = n;
    M3.comboGlow = n >= 3 ? n : 0;
  } catch (e) {}
}
/* 풀 파티클 팝 — 캔디 가루 + 스프링클 + 별 + (v151) 섬광 코어·십자 빛살·설탕 컨페티·다이아. power<0.7 이면 가볍게(대량 매치·저사양 프레임 부하 제한) · 전부 전용 FX 난수 사용 */
function fxCandyPop(idx, color, opt){
  opt = opt || {}; const k = opt.power || 1;
  if (k < 0.7) { try { fxBurst(idx, color, 3, 0.95, fxRnd); } catch (e) {} try { fxSprinkle(idx, color, 2, 0.95); } catch (e) {} try { fxConfetti(idx, color, 2, 0.95); } catch (e) {} return; }
  try { fxBurst(idx, color, Math.round(4 * k) + 2, 1 + (k - 1) * 0.15, fxRnd); } catch (e) {}
  try { fxSprinkle(idx, color, Math.round(4 * k) + 1, 1 + (k - 1) * 0.15); } catch (e) {}
  try { fxStars(idx, color || '#FFE066', Math.round(2 * k) + 2, fxRnd); } catch (e) {}
  try { fxFlashCore(idx, '#FFE87A', 1.4 + 0.3 * k); } catch (e) {}
  try { fxCrossFlare(idx, color || '#FFE066', 1.2 + 0.3 * k, { diag: k >= 1.3 }); } catch (e) {}
  try { fxConfetti(idx, color || '#FFE066', Math.min(10, Math.round(4 + 4 * k)), 0.9 + 0.16 * k); } catch (e) {}
  try { fxDiamonds(idx, color || '#FFE066', Math.min(6, Math.round(2 + k))); } catch (e) {}
}
/* v135: 미션 타깃 비행 — 터진 도넛/컵케이크가 포물선으로 상단 미션 카운터까지 날아가 '톡!' 튀는 연출 */
function fxGoalFly(idx, t, gi){
  try {
    if (gi == null || gi < 0) return 0;
    const cell = M3.cells && M3.cells[idx]; if (!cell || !cell.getBoundingClientRect) return 0;
    const cr = cell.getBoundingClientRect(); if (!cr || cr.width < 2) return 0;
    const cands = document.querySelectorAll('.m3-goal[data-gi="' + gi + '"]');
    let goalEl = null;
    for (let i = 0; i < cands.length; i++) { const r = cands[i].getBoundingClientRect ? cands[i].getBoundingClientRect() : null; if (r && r.width > 2) { goalEl = cands[i]; break; } }
    let tx, ty;
    if (goalEl) { const gr = goalEl.getBoundingClientRect(); tx = gr.left + gr.width / 2; ty = gr.top + gr.height / 2; }
    else { tx = cr.left + cr.width / 2; ty = Math.max(24, cr.top - 90); }
    const sx = cr.left + cr.width / 2, sy = cr.top + cr.height / 2;
    const m = /src="([^"]+)"/.exec(tileImg(t, 0)); if (!m) return 0;
    const fly = document.createElement('img'); fly.className = 'm3-goal-fly'; fly.alt = ''; fly.draggable = false; fly.src = m[1];
    const fs = Math.max(20, Math.min(40, cr.width * 0.62));
    fly.style.left = sx + 'px'; fly.style.top = sy + 'px'; fly.style.width = fs + 'px'; fly.style.height = fs + 'px';
    (document.body || document.documentElement).appendChild(fly);
    const dx = tx - sx, dy = ty - sy;
    const peak = Math.min(110, 34 + Math.abs(dx) * 0.18 + Math.abs(dy) * 0.12);
    const dur = Math.round(400 * (M3._slow || 1));
    try {
      if (fly.animate) fly.animate([
        { transform: 'translate(-50%,-50%) scale(.82) rotate(0deg)', opacity: 0.95, offset: 0 },
        { transform: 'translate(calc(-50% + ' + (dx * 0.48).toFixed(1) + 'px), calc(-50% + ' + (dy * 0.48 - peak).toFixed(1) + 'px)) scale(1.22) rotate(-16deg)', opacity: 1, offset: 0.46, easing: 'cubic-bezier(.2,.6,.4,1)' },
        { transform: 'translate(calc(-50% + ' + dx.toFixed(1) + 'px), calc(-50% + ' + dy.toFixed(1) + 'px)) scale(.5) rotate(12deg)', opacity: 0.92, offset: 1 }
      ], { duration: dur, easing: 'cubic-bezier(.25,.55,.35,1)' });
    } catch (e) {}
    setTimeout(() => {
      try { fly.remove(); } catch (e) {}
      try {
        const gl = document.querySelectorAll('.m3-goal[data-gi="' + gi + '"]');
        for (let j = 0; j < gl.length; j++) { const g = gl[j]; if (g.getBoundingClientRect && g.getBoundingClientRect().width <= 2) continue; g.classList.remove('goal-hit'); void g.offsetWidth; g.classList.add('goal-hit'); (function(el){ setTimeout(function(){ try { el.classList.remove('goal-hit'); } catch (e) {} }, Math.round(460 * (M3._slow || 1))); })(g); }
      } catch (e) {}
    }, Math.max(0, dur - 30));
    return 1;
  } catch (e) { return 0; }
}
function fxZap(color, fromAbove){
  const fx = fxLayer(); const m = boardMetrics(); if (!fx || !m) return;
  const x0 = m.x + 3, x1 = m.x + m.w - 3, y0 = m.y + 3, y1 = m.y + m.h - 3;
  const pts = []; const segs = 9;
  if (fromAbove) {
    const sx = x0 + Math.random() * (x1 - x0), sy = y0;
    for (let i = 0; i <= segs; i++) { const t = i / segs; pts.push((sx + (Math.random() - 0.5) * m.sz * (i ? 1.1 : 0)).toFixed(0) + ',' + (sy + t * (y1 - y0) + (Math.random() - 0.5) * m.sz * 0.4).toFixed(0)); }
  } else {
    for (let i = 0; i <= segs; i++) {
      pts.push((x0 + (i / segs) * (x1 - x0) + (i ? (Math.random() - 0.5) * m.sz * 0.9 : 0)).toFixed(0) + ',' + (y0 + ((i % 2) ? 0.84 : 0.16) * (y1 - y0) + (Math.random() - 0.5) * m.sz * 0.55).toFixed(0));
    }
  }
  const sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  sv.setAttribute('class', 'm3-zap'); sv.setAttribute('width', '100%'); sv.setAttribute('height', '100%');
  const mk = (w2, c2, op) => { const pl = document.createElementNS('http://www.w3.org/2000/svg', 'polyline'); pl.setAttribute('points', pts.join(' ')); pl.setAttribute('fill', 'none'); pl.setAttribute('stroke', c2); pl.setAttribute('stroke-width', String(w2)); pl.setAttribute('stroke-linejoin', 'round'); pl.setAttribute('stroke-linecap', 'round'); if (op) pl.setAttribute('opacity', op); return pl; };
  sv.appendChild(mk(11, color, '.55')); sv.appendChild(mk(4.5, '#ffffff'));
  fx.appendChild(sv); setTimeout(() => { try { sv.remove(); } catch (e) {} }, 480 * (M3._slow || 1));
}
function fxQuake(power){
  M3.shakes = (M3.shakes || 0) + 1; M3.lastShake = power || 'sm';   /* v170: 미세 화면 흔들림 카운터 */
  const w = $('.m3-wrap'); if (!w || !w.animate) return;
  const d = power === 'lg' ? 6 : power === 'md' ? 4 : 2.5;
  try {
    w.animate([
      { transform: 'translate(0,0) rotate(0deg)' },
      { transform: 'translate(' + (-d) + 'px,' + (d * 0.6) + 'px) rotate(' + (-d * 0.15) + 'deg)' },
      { transform: 'translate(' + d + 'px,' + (-d * 0.5) + 'px) rotate(' + (d * 0.12) + 'deg)' },
      { transform: 'translate(' + (-d * 0.55) + 'px,' + (d * 0.35) + 'px) rotate(' + (-d * 0.07) + 'deg)' },
      { transform: 'translate(0,0) rotate(0deg)' }
    ], { duration: power === 'sm' ? 170 : 240, easing: 'ease-out' });
  } catch (e) {}
}
/* v89: 특수 합체 전용 — 화면 전체 컬러 섬광(보드 위 짧은 플래시) */
function fxFlashScreen(color){
  const fx = fxLayer(); if (!fx) return;
  const el = document.createElement('i'); el.className = 'm3-flash'; el.style.setProperty('--fc', color || '#FFE87A'); fx.appendChild(el);
  setTimeout(() => { try { el.remove(); } catch (e) {} }, 300 * (M3._slow || 1)); /* v91: 섬광 0.3초 이내 */
}
/* v89: 특수 블록 2개 합체 전용 빅 연출 — 전용 배너 + 화면 쉐이크(강) + 컬러 빔/스파크 버스트 */
function fxFusion(kind, a, b){
  const ra = (a / N) | 0, ca = a % N, rb = (b / N) | 0, cb = b % N;
  try { M3.fusions = (M3.fusions || 0) + 1; M3.lastFusion = kind; } catch (e) {}
  try { fxFlashScreen(kind === 'bombbomb' ? '#FFB24A' : (kind === 'rainbow' || kind === 'rainbow2') ? '#FF8AD0' : kind === 'rocketbomb' ? '#FFD45E' : '#9FE4FF'); } catch (e) {}
  try { fxQuake('lg'); } catch (e) {}
  try {
    if (kind === 'rocketrocket') {
      fxBanner('더블 로켓! 십자 대폭발!', 'fusion big');
      try { fxCrossWave(a, '#5FD0FF'); fxCrossWave(b, '#9FE4FF'); } catch (e) {}
      fxBeam(a, 'h', '#5FD0FF'); fxBeam(a, 'h', '#FFFFFF'); fxBeam(a, 'v', '#5FD0FF'); fxBeam(a, 'v', '#FFFFFF');
      fxBeam(b, 'h', '#3DE0FF'); fxBeam(b, 'v', '#3DE0FF');
      fxBurstCore(a, '#5FD0FF', 3.4); fxBurstCore(b, '#FFFFFF', 3.0);
      fxSpark(a, '#BFF0FF', 26); fxSpark(b, '#FFE033', 20);
      for (let x = 0; x < N; x += 2) fxBurst(ra * N + x, '#5FD0FF', 5, 1.0);
      for (let y = 0; y < N; y += 2) fxBurst(y * N + ca, '#FFFFFF', 5, 1.0);
    } else if (kind === 'rocketbomb') {
      fxBanner('로켓+폭탄! 3줄 대폭발!', 'fusion big');
      try { fxCrossWave(b, '#FFB24A'); } catch (e) {}
      for (let d = -1; d <= 1; d++) {
        if (rb + d >= 0 && rb + d < N) { fxBeam(b + d * N, 'h', '#FFB24A'); fxBeam(b + d * N, 'h', '#FFFFFF'); }
        if (cb + d >= 0 && cb + d < N) { fxBeam(b + d, 'v', '#5FD0FF'); fxBeam(b + d, 'v', '#FFFFFF'); }
      }
      fxBurstCore(b, '#FFB24A', 3.8); fxBurstCore(b, '#FFE033', 4.6); fxBurstCore(a, '#FFFFFF', 2.6);
      fxSpark(b, '#FFE033', 32); fxSpark(a, '#BFF0FF', 18);
      for (let d = -1; d <= 1; d++) { for (let x = 0; x < N; x += 3) if (rb + d >= 0 && rb + d < N) fxBurst((rb + d) * N + x, '#FFD45E', 5, 1.0); }
    } else if (kind === 'bombbomb') {
      fxBanner('더블 폭탄! 5×5 초대형 폭발!', 'fusion big');
      try { fxMegaBurst(b, '#FFE033', 5.4); } catch (e) {}
      fxBurstCore(b, '#FFB24A', 4.2); fxBurstCore(b, '#FFE033', 5.4);
      setTimeout(() => { try { fxBurstCore(b, '#FFFFFF', 6.4); } catch (e) {} }, 70 * (M3._slow || 1));
      fxSpark(b, '#FFE033', 36);
      for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) { const rr = rb + dr, c2 = cb + dc; if (rr >= 0 && rr < N && c2 >= 0 && c2 < N) fxBurst(rr * N + c2, (dr === 0 && dc === 0) ? '#FFF3A0' : (Math.abs(dr) === 2 || Math.abs(dc) === 2 ? '#FFB24A' : '#FFE033'), 5, 1.05); }
    } else if (kind === 'prop2') {
      fxBanner('프로펠러×2! 3연 유도 폭발!', 'fusion big');
      try { fxMegaBurst(b, '#FFD45E', 3.6); } catch (e) {}
      fxBurstCore(b, '#FFD45E', 3.6); fxBurstCore(b, '#FFE033', 4.4); fxSpark(b, '#FFE87A', 26);
    } else if (kind === 'propbomb') {
      fxBanner('프로펠러+폭탄! 유도 대폭발!', 'fusion big');
      try { fxMegaBurst(b, '#FFD45E', 3.4); } catch (e) {}
      fxBurstCore(b, '#FFB24A', 3.4); fxSpark(b, '#FFE033', 22);
    } else if (kind === 'propb') {
      fxBanner('프로펠러 합체! 유도 폭발!', 'fusion big');
      try { fxMegaBurst(b, '#FFD45E', 3.0); } catch (e) {}
      fxBurstCore(b, '#FFD45E', 3.0); fxSpark(b, '#FFE87A', 18);
    } else if (kind === 'rainbow') {
      fxBanner('무지개 합체! 전면 폭발!', 'fusion big rainbow');
      try { fxMegaBurst(b, '#FF8AD0', 5.0); } catch (e) {}
      fxZap('#FF5C9E', true); fxZap('#FFE033'); fxZap('#3DE0FF', true); fxZap('#8CE690');
      fxBurstCore(a, '#FF8AD0', 4.2); fxBurstCore(b, '#FFE033', 5.0);
      fxSpark(b, '#FFE033', 34); fxSpark(a, '#3DE0FF', 22);
      for (let k = 0; k < 8; k++) fxBurst((Math.random() * N * N) | 0, ['#FF5C9E', '#FFE033', '#3DE0FF', '#8CE690'][k % 4], 6, 1.15);
      try { if (D.V96 && D.V96.confetti) D.V96.confetti(document.body, 44); } catch (e) {}
    } else if (kind === 'rainbow2') {
      fxBanner('무지개×2! 보드 전체 대폭발!', 'fusion big rainbow');
      try { fxMegaBurst(b, '#FFE033', 5.6); } catch (e) {}
      fxZap('#FF5C9E', true); fxZap('#FFE033'); fxZap('#3DE0FF', true); fxZap('#8CE690');
      fxBurstCore(a, '#FF8AD0', 4.6); fxBurstCore(b, '#FFE033', 5.6);
      fxSpark(b, '#FFE033', 40); fxSpark(a, '#FF8AD0', 26);
      for (let k = 0; k < 10; k++) fxBurst((Math.random() * N * N) | 0, ['#FF5C9E', '#FFE033', '#3DE0FF', '#8CE690'][k % 4], 6, 1.3);
      try { if (D.V96 && D.V96.confetti) D.V96.confetti(document.body, 64); } catch (e) {}
    }
  } catch (e) {}
  try { if (D.V96 && D.V96.haptic) D.V96.haptic([18, 30, 18]); } catch (e) {}
  try { Sfx().m3Combo && Sfx().m3Combo(8); } catch (e) {}
}
/* v57: 프로펠러 유도 비행 — 출발 칸 → 목표 칸 곡선 궤적 + 회전하는 3D 프로펠러 + 착지 충격파 */
function fxPropArc(fromIdx, toIdx){
  const fx = fxLayer(); const wrap = $('.m3-wrap'); const a = cellCenter(fromIdx), b = cellCenter(toIdx); if (!fx || !wrap || !a || !b) return;
  const wr = wrap.getBoundingClientRect();
  const mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - Math.max(54, a.sz * 1.9);
  const sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  sv.setAttribute('class', 'm3-arc'); sv.setAttribute('width', String(wr.width)); sv.setAttribute('height', String(wr.height));
  sv.setAttribute('viewBox', '0 0 ' + wr.width + ' ' + wr.height);
  const pth = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  pth.setAttribute('d', 'M ' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) + ' Q ' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + b.x.toFixed(1) + ' ' + b.y.toFixed(1));
  pth.setAttribute('fill', 'none'); pth.setAttribute('stroke', '#FFE87A'); pth.setAttribute('stroke-width', '5'); pth.setAttribute('stroke-linecap', 'round');
  pth.setAttribute('stroke-dasharray', '10 8'); pth.setAttribute('opacity', '.95');
  sv.appendChild(pth); fx.appendChild(sv);
  const fly = document.createElement('img'); fly.className = 'm3-fly'; fly.src = 'assets/artpack/boosters-a/orbit_blade.webp' + M3Q; fly.alt = ''; fly.draggable = false;
  const fs = Math.max(24, a.sz * 0.76); fly.style.width = fs + 'px'; fly.style.height = fs + 'px';
  fly.style.left = (a.x - fs / 2) + 'px'; fly.style.top = (a.y - fs / 2) + 'px';
  fx.appendChild(fly);
  try {
    const frames = [];
    for (let k = 0; k <= 14; k++) {
      const t = k / 14, x = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * mx + t * t * b.x, y = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * my + t * t * b.y;
      frames.push({ transform: 'translate(' + (x - a.x).toFixed(1) + 'px,' + (y - a.y).toFixed(1) + 'px) rotate(' + (t * 900).toFixed(0) + 'deg) scale(' + (1.15 - t * 0.3).toFixed(2) + ')' });
    }
    fly.animate(frames, { duration: 330, easing: 'cubic-bezier(.3,.05,.5,1)', fill: 'forwards' });
  } catch (e) {}
  setTimeout(() => { try { fly.remove(); sv.remove(); } catch (e) {} }, 540 * (M3._slow || 1));
  setTimeout(() => { try { fxBurstCore(toIdx, '#FFD45E', 2.3); fxSugarBurst(toIdx, '#FFD45E', 1.8); fxBurst(toIdx, '#FFE033', 12, 1.3); fxBurst(toIdx, '#FF8AD0', 6, 1.1); } catch (e) {} }, 300 * (M3._slow || 1));
}
function feverBump(){ const fb = $('#m3FeverBar'); if (!fb) return; fb.classList.remove('gain'); void fb.offsetWidth; fb.classList.add('gain'); }
const FEVER_DUR = 9;
/* v57: FEVER 게이지 실시간 충전 — 100% 도달 시 FEVER TIME! (×2 점수 9초) */
function feverCharge(amount){
  if (!M3 || M3.over) return;
  if (M3.feverT > 0) return;
  const add = Math.max(0, amount || 0); if (!add) return;
  M3.fever = Math.min(100, (M3.fever || 0) + add);
  M3.lastGain = Math.round(add * 10) / 10;
  if (M3.fever >= 100) { startFever(); return; }
  try { feverBump(); } catch (e) {}
  updateHud();
}
function startFever(){
  M3.fever = 0; M3.feverT = FEVER_DUR; M3.feverCount = (M3.feverCount || 0) + 1;
  try {
    fxBanner('FEVER TIME!', 'fever');
    const bd = $('#m3Board'); if (bd) { bd.classList.remove('fever-pop'); void bd.offsetWidth; bd.classList.add('fever-pop'); }
    fxBurstCore(27, '#FF8AD0', 3.0); fxBurstCore(27, '#FFE033', 4.2);
    try { fxMegaBurst(27, '#FFE87A', 3.4); } catch (e) {}
    try { fxConfetti(27, '#FF8AD0', 16, 1.7); } catch (e) {}
    for (const ci of [19, 27, 28, 36]) fxBurst(ci, '#FFE033', 8, 1.2);
    /* v79: FEVER 시작 — 보드 미세 쉐이크 + 상승 피치 팡파르 강화 */
    try { fxQuake('md'); } catch (e) {}
    try { const vsub = document.querySelector('#v59Hud[data-game="match3"] .v59-center span'); if (vsub) { vsub.classList.remove('combo-pop'); void vsub.offsetWidth; vsub.classList.add('combo-pop'); } } catch (e) {}
    try { if (D.V96 && D.V96.confetti) D.V96.confetti(document.body, 46); } catch (e) {}
    try { if (D.V96 && D.V96.haptic) D.V96.haptic([16, 30, 18]); } catch (e) {}
    try { Sfx().moleFever && Sfx().moleFever(); Sfx().m3Combo && Sfx().m3Combo(6); } catch (e) {}
    setTimeout(() => { try { Sfx().gemChime && Sfx().gemChime(12); } catch (e) {} }, 130);
    setTimeout(() => { try { Sfx().m3Combo && Sfx().m3Combo(8); Sfx().gemChime && Sfx().gemChime(14); } catch (e) {} }, 280);
  } catch (e) {}
  updateHud();
}
function fxBanner(text, cls){ const fx = fxLayer(); if (!fx) return; const old = fx.querySelector('.m3-banner'); if (old) try { old.remove(); } catch (e) {} const el = document.createElement('div'); el.className = 'm3-banner ' + (cls || ''); el.textContent = text; fx.appendChild(el); setTimeout(() => { try { el.remove(); } catch (e) {} }, 820 * (M3._slow || 1)); }
/* v112: 매치-3 전용 깔끔 토스트 — 딥틸 슬림 1줄(32px) · 항상 최대 1개만 */
function m3Toast(text){
  const wrap = $('.m3-wrap'); if (!wrap) return null;
  try { const old = wrap.querySelector('.m3-toast'); if (old) old.remove(); } catch (e) {}
  /* v127: 레인에 떠 있는 콤보 스티커와 겹치지 않게 내리고 새 토스트만 */
  try { clearComboPop(); } catch (e) {}
  const el = document.createElement('div'); el.className = 'm3-toast'; el.textContent = text; el.setAttribute('role', 'status');
  wrap.appendChild(el);
  setTimeout(() => { try { el.remove(); } catch (e) {} }, 1500 * (M3._slow || 1));
  return el;
}
/* v112: 5연속 콤보 → 피버 자동 폭발 연출 — 황금 틴트(≤0.18) + (v151) 코어·빛살·컨페티·메가 버스트 + 스파크 + 색종이 14 + 게이지 +28%.
   이미 FEVER TIME 중이거나 방금 게이지 100%로 FEVER가 터졌으면 중복 충전·배너 덮어쓰기를 하지 않는다. */
function fxFeverBurst(chain){
  if (!M3 || M3.over) return false;
  M3.feverBursts = (M3.feverBursts || 0) + 1;
  const wasFever = (M3.feverT || 0) > 0;
  try { fxFlashScreen('#F4B63F'); } catch (e) {}
  try { fxQuake('md'); } catch (e) {}
  try {
    fxBurstCore(27, '#F4B63F', 3.8); fxBurstCore(28, '#FFE87A', 3.0);
    try { fxMegaBurst(27, '#FFE87A', 3.4); } catch (e) {}
    setTimeout(() => { try { fxBurstCore(27, '#FFF8EC', 4.4); } catch (e) {} }, 70 * (M3._slow || 1));
    try { fxConfetti(27, '#FFE87A', 14, 1.5); } catch (e) {}
    try { fxTileBounce(27, { span: 1, max: 9 }); } catch (e) {}
    for (const i of [19, 20, 27, 28, 35, 36]) fxBurst(i, '#F4B63F', 6, 1.15);
    fxSpark(27, '#FFE87A', 18); fxGhost(27, '#F4B63F');
    try { fxHearts(27, '#FF6B81', 8, fxRnd); } catch (e) {}
  } catch (e) {}
  try { if (D.V96 && D.V96.confetti) D.V96.confetti(document.body, 14); } catch (e) {}
  try { if (D.V96 && D.V96.haptic) D.V96.haptic([14, 24, 14]); } catch (e) {}
  try { Sfx().m3Combo && Sfx().m3Combo(7); Sfx().gemChime && Sfx().gemChime(12); } catch (e) {}
  let charged = 0;
  if (!wasFever && !((M3.feverT || 0) > 0)) {
    try { feverCharge(28); charged = 28; } catch (e) {}
  }
  /* 게이지가 100%를 넘어 FEVER TIME! 이 시작됐으면 그 배너를 덮지 않는다 */
  if (!((M3.feverT || 0) > 0)) { try { fxBanner('5연쇄 피버 폭발!', 'fever'); } catch (e) {} }
  return { chain: chain || 5, charged: charged, fever: wasFever || (M3.feverT || 0) > 0 };
}
/* ---------------- v104(#56344·#56363): 이중 스티커 POP 글씨 + 합체 히트스톱 + 코인 보너스 토스트 ---------------- */
function ensurePopText(){
  if (window.CPL_POP || window.__cplPopReq) return;
  window.__cplPopReq = 1;
  try {
    const sc = document.querySelector('script[src*="petland-match3.js"]');
    const q = sc && sc.src.indexOf('?') >= 0 ? sc.src.slice(sc.src.indexOf('?')) : '';
    const el = document.createElement('script'); el.async = true; el.src = 'js/petland-pop-text.js' + q; (document.head || document.documentElement).appendChild(el);
  } catch (e) {}
}
/* v112: CPL_POP 연동 — 같은 연쇄 중복 호출·짧은 간격 연타를 막는 쿨다운 가드(화면 도배 방지) */
const POP_MIN_GAP = 340;
function popGate(now, key, minGap){
  const gap = minGap == null ? POP_MIN_GAP : minGap;
  const last = M3._lastPop;
  if (last && key && last.key === key) return false;
  if (last && now - last.t < gap) return false;
  M3._lastPop = { t: now, key: key || '' };
  return true;
}
function popReset(){ M3._lastPop = null; M3._popSkips = 0; }
function m3Pop(text, sub, kind, idx, fallbackCls, opt){
  opt = opt || {};
  if (opt.minGap != null || opt.key) {
    const now = (typeof opt.now === 'number') ? opt.now : Date.now();
    if (!popGate(now, opt.key || text, opt.minGap)) { M3._popSkips = (M3._popSkips || 0) + 1; return false; }
  }
  const P = window.CPL_POP;
  if (P && typeof P.show === 'function') {
    try {
      const wrap = $('.m3-wrap'); const wr = wrap && wrap.getBoundingClientRect ? wrap.getBoundingClientRect() : null;
      let x = (window.innerWidth || 390) / 2, y = (window.innerHeight || 700) * 0.42;
      if (wr && wr.width > 0) {
        if (idx != null) { const c = cellCenter(idx); if (c) { x = wr.left + c.x; y = wr.top + Math.max(6, c.y - c.sz * 0.8); } else { x = wr.left + wr.width / 2; y = wr.top + wr.height * 0.42; } }
        else { x = wr.left + wr.width / 2; y = wr.top + wr.height * 0.42; }
      }
      P.show(text, sub || '', kind || 'combo', x, y);
      return true;
    } catch (e) {}
  }
  fxBanner(text, fallbackCls || 'combo');
  return false;
}
/* 특수 블록 2개 합체 — 28ms 히트스톱(프레임 정지) + 코인 보너스 토스트 */
function hitstop(ms){ return new Promise((r) => setTimeout(r, ms == null ? 28 : ms)); }
const FUSION_COIN = { rainbow2: 12, rainbow: 8, bombbomb: 8, rocketbomb: 6, rocketrocket: 6, prop2: 6, propbomb: 6, propb: 4 };
function fusionCoinBonus(){
  const bonus = FUSION_COIN[M3.lastFusion] || 5;
  M3.fusionCoins = (M3.fusionCoins || 0) + bonus;
  try { if (D.game) { D.game.coins = (D.game.coins || 0) + bonus; if (typeof D.save === 'function') D.save(); } } catch (e) {}
  coinToast('코인 보너스 +' + bonus);
  return bonus;
}
function coinToast(text){
  const wrap = $('.m3-wrap'); if (!wrap) return;
  let host = wrap.querySelector('.m3-coin-toasts');
  if (!host) { host = document.createElement('div'); host.className = 'm3-coin-toasts'; host.style.cssText = 'position:absolute;left:50%;top:11%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:4px;pointer-events:none;z-index:12;'; wrap.appendChild(host); }
  const el = document.createElement('div'); el.className = 'm3-coin-toast'; el.textContent = text;
  /* v127: 검정 배지 제거 — 딥틸 #0F766E · 웜크림 글씨 #FFF8EC · 허니골드 테두리 */
  el.style.cssText = "display:inline-block;padding:5px 12px;border-radius:999px;background:#0F766E;color:#FFF8EC;border:2px solid #F59E0B;font:800 13px 'Jalnan','YGJalnan','여기어때 잘난체',sans-serif;letter-spacing:.02em;white-space:nowrap;box-shadow:0 4px 10px rgba(15,118,110,.30);";
  host.appendChild(el);
  try { if (el.animate) el.animate([{ opacity: 0, transform: 'translateY(8px) scale(.7)' }, { opacity: 1, transform: 'translateY(0) scale(1.06)', offset: .22 }, { opacity: 1, transform: 'translateY(-4px) scale(1)', offset: .74 }, { opacity: 0, transform: 'translateY(-16px) scale(.96)' }], { duration: 1250, easing: 'ease-out' }); } catch (e) {}
  setTimeout(() => { try { el.remove(); } catch (e) {} }, 1300);
}

function goalsDone(){ return M3.goals.every(g => g.got >= g.need); }
function goalsRemain(){ return M3.goals.reduce((n, g) => n + Math.max(0, g.need - g.got), 0); }

/* ---------------- 시작 / 종료 ---------------- */
// 두세 색을 고르게 모으도록 중복 목표를 피하고 후반 이동 여유를 줄인다.
const baseStage = D.match3Stage;
/* v112: 무한 스테이지(31+) 난이도 커브 — 목표는 점근 수렴(최대 44 → 목표당 26) · 이동 하한 20 · 별 컷 완만 스케일 */
D.match3Stage = function(stage){
  const st = baseStage(stage), n = st.n;
  st.moves = Math.max(20, 36 - Math.floor(Math.min(n, 96) / 6)); /* v112: 30→31 · 66→25 · 96+→20 (음수·0 방지) */
  const count = n <= 3 ? 2 : 3;
  /* 30까지는 기존 곡선 그대로, 31+는 30 + 14·(1 − e^−(n−30)/24) → 44에 수렴 */
  const nn = n <= 30 ? n : 30 + 14 * (1 - Math.exp(-(n - 30) / 24));
  /* v127: 초반 1~3판 실보드 봇 시뮬 — 36이동 중 28~49%만 쓰고 끝나던 과한 여유(목표 45~47개)를 76·80·84개로 올림.
     초보 95~100% · 보통/숙련 100% 클리어를 유지하면서 이동의 절반 안팎을 쓰게 만든 최종 손맛 곡선 (4단계+ 기존 곡선 불변) */
  const total = n <= 3 ? 72 + n * 4 : 45 + Math.floor(nn * 0.75);
  st.targets = Array.from({ length: count }, (_, i) => ({
    t: (2 * n + i) % st.colors, need: Math.floor((total + i) / count)
  }));
  st.infinite = n > 30;
  st.curve = Math.round(nn * 100) / 100;
  if (n > 30) {
    /* 별 컷: 30 이후 완만하게(+160/판) → 3별 도전 여지 유지 */
    const bs = 1600 + 30 * 320 + (n - 30) * 160;
    st.baseScore = bs; st.star1 = bs; st.star2 = Math.round(bs * 1.15); st.star3 = Math.round(bs * 1.55);
  }
  return st;
};
W.startMatch3 = function(stage){
  const st = D.match3Stage(stage);
  // 구출 목표도 마지막 이동까지 시도할 수 있도록 용암을 이동 수에 맞춘다.
  if (st.rescue) st.lavaStep = 100 / (st.moves + 1);
  const bd = D.match3Board(stage);
  M3.runId++; const runId = M3.runId;
  M3.active = true; M3.stage = st.n; M3.stageCfg = st; M3.colors = st.colors;
  /* v57: 5스테이지 단위 6챕터 베이커리 월드 배경 (1~5 · 6~10 · 11~15 · 16~20 · 21~25 · 26~30) */
  M3.chapter = ((Math.floor((st.n - 1) / 5) % 6) + 6) % 6; /* v84: 31+ 도 5판 단위 6바이옴 무한 순환 */
  { const apEl = $('#arcadePlay'); if (apEl) apEl.setAttribute('data-m3ch', String(M3.chapter)); }
  { const hudEl = $('#match3Hud'); if (hudEl) { hudEl.classList.remove('fever-on'); hudEl.classList.remove('m3-chain-3'); hudEl.classList.remove('m3-chain-4'); hudEl.classList.remove('m3-low-moves'); hudEl.classList.remove('m3-last-move'); } }
  M3.comboGlow = 0; M3.comboGlowMax = 0; M3.crossWaves = 0; M3.megaBursts = 0; M3.heartBursts = 0; M3.lastHitstop = 0;
  M3.burstCores = 0; M3.sugarBursts = 0; M3.flashCores = 0; M3.crossFlares = 0; M3.confettiBits = 0; M3.diamondBits = 0; M3.tileBounces = 0; M3.comboBursts = 0; M3.lastComboBurst = 0; /* v151 */
  M3.grid = bd.grid.map((t, i) => newCell(t));
  M3.moves = st.moves; M3.score = 0; M3.combo = 0; M3.maxChain = 0; M3.chain = 0; M3.sel = null;
  M3.over = false; M3.won = false; M3.busy = false; M3.result = null; M3.time = 0; M3.cleared = 0; M3.specialsMade = 0; M3.cascades = 0; M3.propTriggers = 0; M3.fusions = 0; M3.lastFusion = null; M3.fusionCoins = 0; M3.hitstops = 0;
  // v9.5 (#39927/#39914): 캔디 베이커리 FEVER 미터 — 콤보 캐스케이드로 채우면 8초 ×2 점수!
  M3.fever = 0; M3.feverT = 0; M3.feverCount = 0; M3.lastGain = 0; M3._comboFx = 0;
  M3.feverBursts = 0; M3.autoShuffles = 0; M3._popSkips = 0; M3._lastPop = null; M3.goalFlyCount = 0; M3.candyPopCount = 0; /* v135 */
  M3._idleT = 0; M3._autoHintPair = null; M3._autoHintN = 0; M3._hintT = 0;
  M3.pfxBits = 0; M3.pfxBursts = 0; M3.pfxLastKind = null; M3.shakes = 0; M3.lastShake = null; /* v170: 캔버스 파티클·미세 흔들림 통계 초기화 */
  try { pfxClear(); } catch (e) {}
  M3.goals = st.targets.map(t => ({ t: t.t, need: t.need, got: 0 }));
  try { if (W.m3RescueInit) W.m3RescueInit(M3, st); else M3.rescue = null; } catch (e) { M3.rescue = null; }
  M3.runId = runId;
  M3._hintMove = findAnyMove(cloneGrid(M3.grid));
  /* v50(#48746): 시작 보드에 가능한 매치가 0개면 즉시 재배치(소프트락 0) */
  if (!M3._hintMove) { shuffleBoard(); M3._hintMove = findAnyMove(cloneGrid(M3.grid)); }
  const board = $('#m3Board'); if (board) { board.classList.remove('win-pulse'); board.setAttribute('data-n', N); board.style.setProperty('--n', N); }
  const fl = $('#m3Float'); if (fl) fl.innerHTML = '';
  /* v57: 새 판 시작 시 모든 셀 강제 재렌더 (이전 판의 pop/blast 잔상 제거) */
  if (M3.cells && M3.cells.length) for (const el of M3.cells) { if (el) { el.setAttribute('data-k', ''); el.innerHTML = ''; } }
  try { closeM3Help(); } catch (e) {}
  try { clearComboPop(); } catch (e) {}
  try { const pl = m3PopLayer(); if (pl) pl.innerHTML = ''; } catch (e) {}
  renderBoard(); updateHud();
  /* v96(#43580): 표시 직후 레이아웃 실측 → 보드 크기 자동 클램프 (폰트 로드 후 1회 재측정) */
  M3._fitKey = ''; try { requestAnimationFrame(function(){ try { syncMatch3V59Layout(); fitMatch3Board(); } catch (e) {} }); setTimeout(function(){ try { syncMatch3V59Layout(); fitMatch3Board(); } catch (e) {} }, 90); } catch (e) {}
  try { Sfx().uiOpen && Sfx().uiOpen(); Sfx().annStart && Sfx().annStart(); } catch (e) {}
  return { ok: true, stage: M3.stage, moves: M3.moves, goals: M3.goals.map(g => ({ t: g.t, need: g.need })) };
};
W.stopMatch3 = function(){ M3.runId++; M3.active = false; M3.busy = false; M3.sel = null; M3._hintT = 0; M3._idleT = 0; try { clearAutoHint(); } catch (e) {} try { closeM3Help(); } catch (e) {} try { clearComboPop(); } catch (e) {} try { setComboGlow(0); } catch (e) {} try { if (W.m3RescueClear) W.m3RescueClear(); } catch (e) {} try { pfxClear(); } catch (e) {} };

/* ---------------- 콤보 해소 (매치 → 특수 → 낙하 → 재매치) ---------------- */
function goalNeededTypes(){ const need = {}; for (const g of (M3.goals || [])) { const r = g.need - g.got; if (r > 0) need[g.t] = (need[g.t] || 0) + r; } return need; }
/* v57: 프로펠러 유도 타깃 — 남은 목표 간식 색 > 구출 철창 > 특수 블록 > 일반 타일 */
function pickPropTarget(origin, exclude){
  const need = goalNeededTypes();
  const cageIdx = []; if (M3.rescue && M3.rescue.cages) for (const cg of M3.rescue.cages) if (!cg.freed) cageIdx.push(cg.idx);
  let best = -1, bestScore = -1;
  for (let i = 0; i < N * N; i++) {
    const c = M3.grid[i]; if (!c || i === origin) continue; if (exclude && exclude.has(i)) continue;
    let sc = Math.random() * 5;
    const nr = need[c.t]; if (nr) sc += 46 + Math.min(60, nr * 4);
    if (c.sp === 'rainbow') sc += 95; else if (c.sp) sc += 58;
    for (const ci of cageIdx) { const cr = (ci / N) | 0, cc = ci % N; if (ci === i) { sc += 130; break; } if (Math.abs(((i / N) | 0) - cr) <= 1 && Math.abs((i % N) - cc) <= 1) { sc += 48; break; } }
    if (sc > bestScore) { bestScore = sc; best = i; }
  }
  return best;
}
function expandSpecials(clearSet){
  const q = Array.from(clearSet); const added = [];
  const add = (i) => { if (i >= 0 && i < N * N && !clearSet.has(i) && M3.grid[i]) { clearSet.add(i); q.push(i); added.push(i); } };
  while (q.length) {
    const i = q.pop(); const c = M3.grid[i]; if (!c || !c.sp) continue; const r = (i / N) | 0, cc = i % N; const sp = c.sp;
    if (sp === 'row') { for (let x = 0; x < N; x++) add(r * N + x); }
    else if (sp === 'col') { for (let y = 0; y < N; y++) add(y * N + cc); }
    else if (sp === 'bomb') {
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = r + dr, c2 = cc + dc; if (rr >= 0 && rr < N && c2 >= 0 && c2 < N) add(rr * N + c2); }
      for (const d of [[-2, 0], [2, 0], [0, -2], [0, 2]]) { const rr = r + d[0], c2 = cc + d[1]; if (rr >= 0 && rr < N && c2 >= 0 && c2 < N) add(rr * N + c2); }
    }
    else if (sp === 'prop') {
      /* v57(#49574): 2×2 네모 → 프로펠러(유도 폭탄). 목표 간식/고가치 타일로 유도 비행 → 도착지 3×3 + 출발지 주변 3×3 제거 */
      const tg = pickPropTarget(i);
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = r + dr, c2 = cc + dc; if (rr >= 0 && rr < N && c2 >= 0 && c2 < N) add(rr * N + c2); }
      if (tg >= 0) {
        const tr = (tg / N) | 0, tc = tg % N;
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = tr + dr, c2 = tc + dc; if (rr >= 0 && rr < N && c2 >= 0 && c2 < N) add(rr * N + c2); }
        try { fxPropArc(i, tg); } catch (e) {}
      }
      M3.propTriggers = (M3.propTriggers || 0) + 1;
      try { Sfx().m3Special && Sfx().m3Special('prop'); } catch (e) {}
    }
    else if (sp === 'rainbow') { let tt = c.rainbowT; if (tt == null) { const cnt = {}; for (const x of M3.grid) if (x) cnt[x.t] = (cnt[x.t] || 0) + 1; tt = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0]; tt = tt != null ? +tt : 0; } for (let j = 0; j < N * N; j++) if (M3.grid[j] && M3.grid[j].t === tt) add(j); }
  }
  return added;
}
async function resolveCascades(runId, initial){
  M3.chain = 0; let firstAdd = initial ? Array.from(initial) : null;
  const swapPair = (M3.lastSwap && M3.lastSwap.length === 2) ? M3.lastSwap.slice() : null;
  while (M3.runId === runId) {
    let clearSet = new Set();
    let creates = [];
    if (firstAdd) { firstAdd.forEach(i => clearSet.add(i)); firstAdd = null; expandSpecials(clearSet); }
    else {
      const comps = findComplexes(M3.grid);
      const usedCells = new Set();
      for (const g of comps) {
        for (const i of g.cells) { clearSet.add(i); usedCells.add(i); }
        const hRun = g.runs.filter(r => r.dir === 'h').sort((a, b) => b.len - a.len)[0];
        const vRun = g.runs.filter(r => r.dir === 'v').sort((a, b) => b.len - a.len)[0];
        const hLen = hRun ? hRun.len : 0, vLen = vRun ? vRun.len : 0, best = Math.max(hLen, vLen);
        let sp = 0;
        if (best >= 5) sp = 'rainbow'; else if (hLen >= 3 && vLen >= 3) sp = 'bomb'; else if (best === 4) sp = (hLen === 4 ? 'row' : 'col');
        if (!sp) continue;
        const run = hLen >= vLen ? hRun : vRun;
        /* v116(감사 2 #3): (a && b) ?? c 우선순위 버그 — 연쇄 2차+에서 false ?? c → false 가 앵커가 되던 문제.
           스와이프 앵커는 연쇄 0에서만 쓰고, 없거나 연쇄 2차+면 런 중앙으로 폴백(인덱스 0 보존을 위해 ?? 사용) */
        const swapAnchor = !M3.chain ? (M3.lastSwap ? M3.lastSwap.find(i => run.idx.includes(i)) : undefined) : undefined;
        const anchor = sp === 'bomb'
          ? hRun.idx.find(i => g.runs.some(v => v.dir === 'v' && v.idx.includes(i)))
          : (swapAnchor ?? run.idx[Math.floor(run.len / 2)]);
        creates.push({ idx: anchor, sp, t: g.t });
      }
      /* v57(#49574·43278): 스와이프 직후 2×2 같은 간식 네모 → 프로펠러(유도 폭탄) 생성 (Royal Match · Candy Crush Fish 규칙).
         우선순위: 5직선 무지개 > L/T 폭탄 > 4직선 로켓 > 2×2 프로펠러 (런 매치와 겹치는 2×2는 런 우선) */
      if (!M3.chain && swapPair && swapPair.length === 2) {
        const boxes = findSquares(M3.grid, swapPair);
        for (const bx of boxes) {
          if (bx.cells.some(i => usedCells.has(i))) continue;
          for (const i of bx.cells) { clearSet.add(i); usedCells.add(i); }
          const anchor = bx.cells.find(i => swapPair.includes(i));
          creates.push({ idx: anchor != null ? anchor : bx.cells[3], sp: 'prop', t: bx.t });
          try { Sfx().m3Special && Sfx().m3Special('prop'); } catch (e) {}
        }
      }
      if (!clearSet.size && !creates.length) break;

      // 이전 특수 효과를 먼저 처리하고 새로 만든 특수 블록을 보호한다.
      expandSpecials(clearSet);
      creates.forEach(c => clearSet.delete(c.idx));
    }
    if (!clearSet.size && !creates.length) break;
    M3.chain++; M3.cascades++; M3.maxChain = Math.max(M3.maxChain, M3.chain);
    const feverOn = M3.feverT > 0;
    if (M3.feverT > 0) { M3.feverT = Math.max(0, M3.feverT - 0.30); }
    const chainMul = (1 + (M3.chain - 1) * 0.5) * (feverOn ? 2 : 1);
    const clearArr = Array.from(clearSet).filter(i => M3.grid[i]);
    const specialsAct = clearArr.filter(i => M3.grid[i] && M3.grid[i].sp);
    if (M3.rescue && W.m3RescueHit) { try { W.m3RescueHit(M3, clearArr, creates); } catch (e) {} }
    // v57: FEVER 게이지 — 매 매치 · 특수 생성/발동 · 체인 콤보마다 실시간 충전 (0→100%)
    if (!feverOn) {
      const charge = clearArr.length * 2.4 + specialsAct.length * 9 + creates.length * 16 + (M3.chain >= 2 ? 7 : 0);
      feverCharge(charge);
    }
    // v57: 특수 블록 폭발 VFX — 로켓 백색 코어 빔 · (v151) 폭탄 섬광 코어·십자 빛살·컨페티 · 무지개 다색 번개 · 프로펠러 유도 궤적 + 보드 마이크로 셰이크
    try {
      let quake = 0;
      for (const i of specialsAct) {
        const sp = M3.grid[i].sp; const col = TART[M3.grid[i].t % TART.length].c;
        const rr = (i / N) | 0, cc = i % N;
        /* v117: 특수 발동 순간 반짝임 별 + 탄성 팝(.blast) */
        try { fxStars(i, sp === 'rainbow' ? '#FF8AD0' : sp === 'bomb' ? '#FFE066' : '#BFF0FF', 9); } catch (e) {}
        if (sp === 'row') {
          fxBeam(i, 'h', '#5FD0FF'); fxBeam(i, 'h', '#FFFFFF');
          try { fxBurstCore(i, '#5FD0FF', 2.2); } catch (e) {}
          for (let x = 0; x < N; x += 3) fxBurst(rr * N + x, col, 5, 0.95);
          fxSpark(i, '#BFF0FF', 12); fxGhost(i, '#5FD0FF');
          quake = Math.max(quake, 1);
        } else if (sp === 'col') {
          fxBeam(i, 'v', '#5FD0FF'); fxBeam(i, 'v', '#FFFFFF');
          try { fxBurstCore(i, '#5FD0FF', 2.2); } catch (e) {}
          for (let y = 0; y < N; y += 3) fxBurst(y * N + cc, col, 5, 0.95);
          fxSpark(i, '#BFF0FF', 12); fxGhost(i, '#5FD0FF');
          quake = Math.max(quake, 1);
        } else if (sp === 'bomb') {
          fxBurstCore(i, '#FFB24A', 2.3); setTimeout(() => { try { fxBurstCore(i, '#FFE033', 3.2); } catch (e) {} }, 80);
          for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const r2 = rr + dr, c2 = cc + dc; if (r2 >= 0 && r2 < N && c2 >= 0 && c2 < N) fxBurst(r2 * N + c2, (dr === 0 && dc === 0) ? '#FFF3A0' : col, 5, 1.05); }
          fxSpark(i, '#FFE033', 18); fxGhost(i, '#FFB24A');
          quake = Math.max(quake, 2);
        } else if (sp === 'rainbow') {
          fxZap('#FF5C9E', true); fxZap('#FFE033'); fxZap('#3DE0FF', true); fxZap('#8CE690');
          fxBurstCore(i, '#FF8AD0', 3.2); fxQuake('md'); fxBanner('RAINBOW!', 'rainbow');
          fxSpark(i, '#FFE033', 22); fxGhost(i, '#FF8AD0');
          try { if (D.V96 && D.V96.confetti) D.V96.confetti(document.body, 30); } catch (e) {}
          quake = Math.max(quake, 2);
        } else if (sp === 'prop') {
          fxBurstCore(i, '#FFD45E', 1.9); fxBurst(i, '#FFE033', 9, 1.15);
          fxSpark(i, '#FFE87A', 12); fxGhost(i, '#FFD45E');
          quake = Math.max(quake, 1);
        }
      }
      if (specialsAct.length && quake) fxQuake(quake >= 2 ? 'md' : 'sm');
      clearArr.forEach((i, k) => { const _c = TART[M3.grid[i].t % TART.length].c; if (k % 2 === 0 || clearArr.length < 6) fxBurst(i, _c, clearArr.length > 12 ? 5 : 7); if (k % 2 === 0) fxGhost(i, _c); });
      /* v135: 애니팡·로얄매치급 강화 레이어 — 전용 FX 난수(fxRnd)만 써서 게임 난수열·봇 밸런스에 영향 0.
         특수 타일 광선/섬광 강화 + 터질 때 다중 컬러 캔디 가루·별·스프링클 + (v151) 설탕 컨페티·십자 빛살·다이아 + 미세 화면 흔들림 */
      try {
        for (const i of specialsAct) {
          const sp = M3.grid[i].sp; const rr2 = (i / N) | 0, cc2 = i % N;
          if (sp === 'row') { fxFlashScreen('#BFF0FF'); fxSprinkle(i, '#BFF0FF', 12, 1.3); fxSugarBurst(i, '#5FD0FF', 2.8); fxCrossWave(i, '#5FD0FF'); for (let x = 1; x < N; x += 3) fxStars(rr2 * N + x, '#BFF0FF', 4, fxRnd); }
          else if (sp === 'col') { fxFlashScreen('#BFF0FF'); fxSprinkle(i, '#BFF0FF', 12, 1.3); fxSugarBurst(i, '#5FD0FF', 2.8); fxCrossWave(i, '#9FE4FF'); for (let y = 1; y < N; y += 3) fxStars(y * N + cc2, '#BFF0FF', 4, fxRnd); }
          else if (sp === 'bomb') { fxFlashScreen('#FFE87A'); fxSprinkle(i, '#FFE033', 16, 1.4); fxSugarBurst(i, '#FF8A3C', 3.5); fxMegaBurst(i, '#FFE033', 3.8); fxStars(i, '#FFE066', 12, fxRnd); }
          else if (sp === 'rainbow') { fxFlashScreen('#FF8AD0'); fxSprinkle(i, '#FF8AD0', 22, 1.6); fxSugarBurst(i, '#FFE033', 4.4); fxMegaBurst(i, '#FFE033', 4.6); fxStars(i, '#FFE066', 16, fxRnd); }
          else if (sp === 'prop') { fxSprinkle(i, '#FFE87A', 8, 1.1); fxSugarBurst(i, '#FFD45E', 2.6); fxMegaBurst(i, '#FFD45E', 3.0); }
        }
        clearArr.forEach((i, k) => {
          const _c = TART[M3.grid[i].t % TART.length].c;
          const _pk = k < 6 ? (M3.chain >= 4 ? 1.45 : M3.chain >= 2 ? 1.22 : 1.05) : 0.55;
          if (_pk >= 0.7) M3.candyPopCount = (M3.candyPopCount || 0) + 1;
          fxCandyPop(i, _c, { power: _pk });
        });
        if (!specialsAct.length && clearArr.length >= 4) fxQuake(clearArr.length >= 10 ? 'md' : 'sm');
      } catch (e) {}
      if (M3.chain >= 2) {
        /* v117(#58397·#58407): 반투명 CPL_POP 중앙 덮개 제거 → 불투명 스티커 1개만 목표 줄↔보드 사이 여백 레인에 팝 */
        try { showComboPop(M3.chain); } catch (e) {}
        /* v79: 연쇄 타격감 — 콤보 스티커 팝에 맞춘 짧은 보드 미세 쉐이크 */
        fxQuake(M3.chain >= 4 ? 'md' : 'sm');
        /* v144: 콤보 단계별 하트·별 파티클 버스트 + 3콤보 이상 피버 테두리 글로우 */
        try {
          const _ca = clearArr.length ? clearArr[Math.floor(clearArr.length / 2)] : 27;
          fxHearts(_ca, M3.chain >= 4 ? '#FF5C7A' : '#FF7A8C', Math.min(10, 2 + M3.chain * 2), fxRnd);
          fxStars(_ca, M3.chain >= 4 ? '#FFE066' : '#FFD45E', Math.min(14, 4 + M3.chain * 2), fxRnd);
          setComboGlow(M3.chain);
          /* v151: 콤보 버스트 — 연쇄가 오를수록 보드에 섬광 코어·십자 빛살·컨페티·다이아·타일 바운스 */
          fxComboBurst(M3.chain, _ca);
        } catch (e) {}
      }
      /* v112: 5연속 콤보 도달 → 피버 자동 폭발 연출(한 수당 1회) */
      if (M3.chain === 5) { try { fxFeverBurst(5); } catch (e) {} }
    } catch (e) {}
    // 점수 · 목표 · 연출
    let gain = 0; const popArr = []; let goalFlys = 0;
    for (const i of clearArr) {
      const c = M3.grid[i]; if (!c) continue;
      const tt = c.t; const gi = M3.goals.findIndex(g => g.t === tt); if (gi >= 0) {
        M3.goals[gi].got++;
        /* v135: 미션 타깃이면 포물선 비행 — 한 캐스케이드 최대 8개까지만 (연출 폭주 방지) */
        if (goalFlys < 8) { goalFlys++; try { if (fxGoalFly(i, tt, gi)) M3.goalFlyCount = (M3.goalFlyCount || 0) + 1; } catch (e) {} }
      }
      const pts = Math.round(30 * chainMul); gain += pts; M3.cleared++;
      popArr.push(i);
    }
    for (const cr of creates) {
      const c = M3.grid[cr.idx]; if (!c) continue; c.sp = cr.sp; if (cr.sp === 'rainbow') c.rainbowT = null; M3.specialsMade++; gain += 120;
      floatAt(cr.idx, cr.sp === 'rainbow' ? '무지개 간식!' : cr.sp === 'bomb' ? '폭탄 간식!' : cr.sp === 'prop' ? '프로펠러 간식!' : '로켓 간식!', 'sp');
      /* v117: 생성/변신 순간 반짝임 별 파티클 */
      try { fxStars(cr.idx, cr.sp === 'rainbow' ? '#FF8AD0' : cr.sp === 'bomb' ? '#FFE066' : cr.sp === 'prop' ? '#FFE87A' : '#BFF0FF', 10); } catch (e) {}
      /* v144: 특수 간식 생성 순간 — 로켓=십자 파동 · 폭탄/무지개/프로펠러=폭발 파동 */
      try {
        if (cr.sp === 'row' || cr.sp === 'col') fxCrossWave(cr.idx, cr.sp === 'row' ? '#5FD0FF' : '#9FE4FF');
        else if (cr.sp === 'bomb') { fxBurstCore(cr.idx, '#FFB24A', 2.4); fxMegaBurst(cr.idx, '#FFE033', 3.2); }
        else if (cr.sp === 'rainbow') { fxSugarBurst(cr.idx, '#FF8AD0', 3.2); fxMegaBurst(cr.idx, '#FFE033', 3.8); }
        else if (cr.sp === 'prop') { fxMegaBurst(cr.idx, '#FFD45E', 2.8); }
      } catch (e) {}
    }
    M3.score += gain; M3.combo = M3.chain;
    if (clearArr.length) {
      const ci = clearArr[Math.floor(clearArr.length / 2)];
      /* v117: '+50 콤보!' 반투명 덧글 제거 — 점수만 불투명 알약 1개 (콤보 수치는 위 스티커가 담당) */
      floatAt(ci, '+' + gain, 'sc');
    }
    // v9.5 (#39964): 특수 타일 생성 시 — 주변 매치 칸들이 타깃 칸으로 쏙 빨려 들어갔다가(merge pull) → 흰빛 플래시 + 팝 + (v151) 섬광 코어·십자 빛살!
    if (creates.length) {
      try {
        for (const cr of creates) {
          const ar2 = (cr.idx / N) | 0, ac2 = cr.idx % N; fxBurstCore(cr.idx, TART[cr.t % TART.length].c, 2.2); fxSpark(cr.idx, TART[cr.t % TART.length].c, 14); fxGhost(cr.idx, TART[cr.t % TART.length].c);
          for (const i of clearArr) { if (i === cr.idx) continue; const r2 = (i / N) | 0, c2 = i % N; if (Math.abs(r2 - ar2) + Math.abs(c2 - ac2) > 2) continue; const tile = cellEl(i).querySelector('.m3-tile'); if (tile && tile.animate) { try { tile.animate([{ transform: 'translate(0,0) scale(1)', filter: 'brightness(1)' }, { transform: 'translate(' + ((ac2 - c2) * 105) + '%,' + ((ar2 - r2) * 105) + '%) scale(.42)', filter: 'brightness(2.2)' }], { duration: 150, easing: 'cubic-bezier(.55,0,.9,.45)', fill: 'forwards' }); } catch (e) {} } }
        }
      } catch (e) {}
      await wait(155); if (M3.runId !== runId) return;
    }
    /* v135: 특수 발동·3연쇄+ 짧은 히트스톱 — 터지는 순간 화면이 '탁' 멈춘 뒤 팝 (뒤 190ms 대기에서 흡수해 전체 박자 유지) */
    /* v144: 특수 생성·발동·3연쇄+ 짧은 히트스톱 (최대 40ms) — 생성(creates)도 '탁' 멈춰 손맛 강화 */
    let _hsMs = 0;
    if (specialsAct.length || creates.length || M3.chain >= 3) { try { _hsMs = Math.min(40, 14 + M3.chain * 4 + (specialsAct.length ? 10 : 0) + (creates.length ? 8 : 0)); M3.hitstops = (M3.hitstops || 0) + 1; M3.lastHitstop = _hsMs; await hitstop(_hsMs); } catch (e) {} if (M3.runId !== runId) return; }
    renderBoard({ pop: popArr, born: creates.map(c => c.idx), specialFx: clearArr.filter(i => M3.grid[i] && M3.grid[i].sp) });
    try {
      Sfx().m3Pop && Sfx().m3Pop(M3.chain, Math.min(6, clearArr.length));
      if (clearArr.length >= 5 || creates.length || specialsAct.length) Sfx().m3Special && Sfx().m3Special();
      /* v79: 연쇄가 오를수록 반음계로 더 높게 — 콤보 화음 + 계단식 젬 차임 */
      if (M3.chain >= 2) { Sfx().m3Combo && Sfx().m3Combo(M3.chain); Sfx().gemChime && Sfx().gemChime(Math.min(12, 2 + M3.chain * 2)); }
    } catch (e) {}
    updateHud();
    const shk = $('#m3Board'); if (shk && (M3.chain >= 2 || specialsAct.length)) { shk.classList.remove('cascade'); void shk.offsetWidth; shk.classList.add('cascade'); }
    await wait(Math.max(0, 190 - _hsMs)); if (M3.runId !== runId) return;
    // 제거
    for (const i of clearArr) M3.grid[i] = null;
    renderBoard();
    await wait(40); if (M3.runId !== runId) return;
    // 낙하 + 리필
    const falls = new Array(N * N).fill(0);
    for (let c = 0; c < N; c++) {
      let write = N - 1;
      for (let r = N - 1; r >= 0; r--) { const cell = M3.grid[r * N + c]; if (cell) { if (write !== r) { M3.grid[write * N + c] = cell; M3.grid[r * N + c] = null; falls[write * N + c] = write - r; } write--; } }
      const newCount = write + 1; const colT = [];
      for (let r = write; r >= 0; r--) { const cell = newCell(); M3.grid[r * N + c] = cell; falls[r * N + c] = newCount + (write - r) * 0.6; }
    }
    let maxFall = 0; for (let fi = 0; fi < falls.length; fi++) if (falls[fi] > maxFall) maxFall = falls[fi];
    renderBoard({ falls, combo: M3.chain });
    try { Sfx().m3Swap && Sfx().m3Swap(); } catch (e) {}
    /* v160: 고정 230ms 대신 실제 낙하 애니메이션 길이만큼 기다려 착지 전에 다음 연쇄가 끊지 않게 */
    const fallWait = (maxFall > 0 ? m3FallDur(maxFall, M3.chain) : 230) + 16;
    await wait(fallWait); if (M3.runId !== runId) return;
    M3.lastSwap = null;
    if (M3.chain >= 12) break;
  }
  try { setComboGlow(0); } catch (e) {}
}

/* v160: 타일 슬라이드 공용 헬퍼 — dx/dy 는 "출발 칸 → 지금 칸" 오프셋(칸 단위). GPU transform 만 사용(리플로우 0) */
function m3SlideTiles(specs, sz, dur, easing, popScale){
  specs.forEach(([idx, dx, dy]) => {
    const tile = cellEl(idx).querySelector('.m3-tile'); if (!tile || !tile.animate) return;
    try {
      tile.animate([
        { transform: 'translate(' + (dx * sz) + 'px,' + (dy * sz) + 'px) scale(' + (popScale || 1.05) + ')' },
        { transform: 'translate(0,0) scale(1)' }
      ], { duration: dur, easing: easing || 'cubic-bezier(.3,1.3,.45,1)' });
    } catch (e) {}
  });
}

async function trySwap(a, b){
  if (M3.busy || M3.over) return false;
  M3._idleT = 0; clearAutoHint();
  const runId = M3.runId; M3.busy = true; M3.sel = null;
  const board = $('#m3Board'); const sz = (board && board.clientWidth || 360) / N;
  const ar = (a / N) | 0, ac = a % N, br = (b / N) | 0, bc = b % N;
  const ca = M3.grid[a], cb = M3.grid[b];
  if (!ca || !cb) { M3.busy = false; return false; }
  const aHadSp = !!ca.sp, bHadSp = !!cb.sp;
  swapCells(M3.grid, a, b); M3.lastSwap = [a, b];
  renderBoard();
  // v160: 스왑 애니메이션 — 두 타일이 서로의 자리로 미끄러지며 살짝 부풀었다가 탄성 있게 정착 (transform 전용 · 185ms)
  m3SlideTiles([[a, bc - ac, br - ar], [b, ac - bc, ar - br]], sz, 185, 'cubic-bezier(.3,1.3,.45,1)', 1.06);
  try { Sfx().m3Swap && Sfx().m3Swap(); } catch (e) {}
  await wait(178); if (M3.runId !== runId) return false;
  const comps = findComplexes(M3.grid);
  const aNow = M3.grid[a], bNow = M3.grid[b];
  const rainbowSwap = (aNow && aNow.sp === 'rainbow') || (bNow && bNow.sp === 'rainbow');
  const bothSpecial = aHadSp && bHadSp;
  const hasSquare = comps.length ? false : findSquares(M3.grid, [a, b]).length > 0;
  if (!comps.length && !rainbowSwap && !bothSpecial && !hasSquare) {
    // 되돌리기 — 제자리로 탄성 있게 미끌어 돌아오며 살짝 흔들림 (v160: 뚝 끊기는 즉시 스냅 대신 부드러운 복귀)
    swapCells(M3.grid, a, b); M3.lastSwap = null; renderBoard({ shake: [a, b] });
    m3SlideTiles([[a, bc - ac, br - ar], [b, ac - bc, ar - br]], sz, 205, 'cubic-bezier(.34,1.45,.5,1)', 1.03);
    try { Sfx().m3Bad && Sfx().m3Bad(); } catch (e) {}
    if (navigator.vibrate && D.game.settings.vibration !== false) { try { navigator.vibrate(8); } catch (e) {} }
    await wait(196); if (M3.runId !== runId) return false;
    M3.busy = false; updateHud(); UI.arcade?.checkPendingPause?.(); return false;
  }
  // 유효한 수: 이동 소모
  M3.moves = Math.max(0, M3.moves - 1);
  let initial = null;
  if (rainbowSwap || bothSpecial) {
    initial = new Set([a, b]);
    if (rainbowSwap) {
      const other = aNow.sp === 'rainbow' ? bNow : aNow;
      const bothRainbow = (aNow.sp === 'rainbow' && bNow.sp === 'rainbow');
      const otherSp = other.sp;
      let horizontal = false;
      M3.grid.forEach((cell, i) => {
        if (other.sp !== 'rainbow' && cell.t !== other.t) return;
        initial.add(i);
        if (!cell.sp && other.sp && other.sp !== 'rainbow') {
          /* v57: 무지개 + 로켓/폭탄/프로펠러 — 그 색 전체를 해당 특수로 바꿔 즉시 발동 */
          if (other.sp === 'bomb') cell.sp = 'bomb';
          else if (other.sp === 'prop') cell.sp = 'prop';
          else { horizontal = !horizontal; cell.sp = horizontal ? 'row' : 'col'; }
        }
      });
      // 선택한 색만 지우고 기본 무지개 자동 발동은 건너뛴다.
      for (const cell of [aNow, bNow]) if (cell.sp === 'rainbow') cell.sp = 0;
      /* v89: 무지개 + 특수(로켓·폭탄·프로펠러) / 무지개×2 — 합체 전용 빅 배너 + 강한 쉐이크 + 컬러 빔 */
      fxFusion(bothRainbow ? 'rainbow2' : 'rainbow', a, b);
    } else {
      /* v57: 두 특수 블록 스와이프 합체 — Royal Match 공식 조합 (로켓+로켓 교차 · 로켓+폭탄 3행3열 · 폭탄+폭탄 5×5 · 프로펠러 유도 조합) */
      const sa = aNow.sp, sb = bNow.sp;
      aNow.sp = 0; bNow.sp = 0;
      const propCnt = (sa === 'prop' ? 1 : 0) + (sb === 'prop' ? 1 : 0);
      const bombCnt = (sa === 'bomb' ? 1 : 0) + (sb === 'bomb' ? 1 : 0);
      const add3x3 = (center) => { const cr = (center / N) | 0, cc = center % N; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = cr + dr, c2 = cc + dc; if (rr >= 0 && rr < N && c2 >= 0 && c2 < N) initial.add(rr * N + c2); } };
      const addBombAt = (center) => { add3x3(center); const cr = (center / N) | 0, cc = center % N; for (const d of [[-2, 0], [2, 0], [0, -2], [0, 2]]) { const rr = cr + d[0], c2 = cc + d[1]; if (rr >= 0 && rr < N && c2 >= 0 && c2 < N) initial.add(rr * N + c2); } };
      const addCrossAt = (center) => { const cr = (center / N) | 0, cc = center % N; for (let x = 0; x < N; x++) initial.add(cr * N + x); for (let y = 0; y < N; y++) initial.add(y * N + cc); };
      if (propCnt === 2) {
        initial.add(b);
        const usedTg = new Set();
        for (let k = 0; k < 3; k++) {
          const tg = pickPropTarget(b, usedTg); if (tg < 0) break;
          usedTg.add(tg); add3x3(tg);
          try { fxPropArc(b, tg); } catch (e) {}
        }
        M3.propTriggers = (M3.propTriggers || 0) + 3;
        fxFusion('prop2', a, b);
      } else if (propCnt === 1) {
        const otherSp = sa === 'prop' ? sb : sa;
        const tg = pickPropTarget(b);
        initial.add(b);
        if (tg >= 0) {
          try { fxPropArc(b, tg); } catch (e) {}
          if (otherSp === 'bomb') addBombAt(tg); else { addCrossAt(tg); add3x3(tg); }
          add3x3(tg);
        } else add3x3(b);
        M3.propTriggers = (M3.propTriggers || 0) + 1;
        fxFusion(otherSp === 'bomb' ? 'propbomb' : 'propb', a, b);
      } else {
        for (let i = 0; i < N * N; i++) {
          const dy = Math.abs(Math.floor(i / N) - br), dx = Math.abs(i % N - bc);
          if (bombCnt === 2 ? Math.max(dx, dy) <= 2 : Math.min(dx, dy) <= bombCnt) initial.add(i);
        }
        /* v89: 로켓+로켓(십자) · 로켓+폭탄(3줄 십자) · 폭탄+폭탄(5×5) — 전용 빅 배너 + 강한 쉐이크 + 컬러 빔/스파크 */
        fxFusion(bombCnt === 2 ? 'bombbomb' : (bombCnt === 1 ? 'rocketbomb' : 'rocketrocket'), a, b);
      }
    }
    /* v104(#56344): 특수 블록 2개 합체 — 28ms 히트스톱 + 코인 보너스 토스트 */
    try { M3.hitstops = (M3.hitstops || 0) + 1; await hitstop(28); } catch (e) {}
    if (runId !== M3.runId) return false;
    try { fusionCoinBonus(); } catch (e) {}
    renderBoard();
    await wait(95);
    if (runId !== M3.runId) return false;
  }
  updateHud();
  await resolveCascades(runId, initial);
  if (M3.runId !== runId) return false;
  renderBoard(); updateHud();
  // v9.6: 간식 매치-3 구출 스테이지 — 이동마다 용암 상승 + 구출 판정
  if (M3.rescue && W.m3RescueMove) { try { const lr = W.m3RescueMove(M3); if (lr && lr.lose) { await match3Lose(runId); return true; } } catch (e) {} }
  // 승리 / 패배 판정
  if (goalsDone() && (!M3.rescue || M3.rescue.freed >= M3.rescue.need)) { await match3Win(runId); return true; }
  if (M3.moves <= 0) { await match3Lose(runId); return true; }
  // 남은 수 체크 + 막힌 보드 섞기
  const mv = findAnyMove(cloneGrid(M3.grid)); M3._hintMove = mv;
  if (!mv) {
    /* v112: 이동 불가(데드락) → 즉시 자동 무료 셔플(0.35초 내) + '자동 섞기!' 깔끔 토스트 */
    autoShuffle();
    await wait(240); if (M3.runId !== runId) return true;
  }
  M3.busy = false; M3.lastSwap = null; updateHud(); UI.arcade?.checkPendingPause?.();
  return true;
}
function floatCenter(text){
  const layer = $('#m3Float'); const board = $('#m3Board'); const wrap = $('.m3-wrap'); if (!layer || !board || !wrap) return;
  const b = board.getBoundingClientRect(), wr = wrap.getBoundingClientRect(); const el = document.createElement('span'); el.className = 'm3-fl big'; el.textContent = text;
  el.style.left = (b.left - wr.left + b.width / 2) + 'px'; el.style.top = (b.top - wr.top + b.height * 0.42) + 'px'; layer.appendChild(el);
  setTimeout(() => { try { el.remove(); } catch (e) {} }, 900 * (M3._slow || 1));
}
/* v112: 셔플 결과 검증 — '즉시 매치 0 · 유효한 수 1개 이상' */
function boardPlayable(g){ return !findRuns(g).length && !!findAnyMove(cloneGrid(g)); }
/* v112: L자 3매치 씨앗 심기 — 어떤 보드든 유효한 수를 직접 보장 */
function _plantMove(g, colors){
  const spots = [[0, 0], [4, 4], [2, 5], [5, 2], [1, 6], [6, 1], [3, 3], [7, 4], [4, 7], [0, 5]];
  for (const [r, c] of spots) {
    if (r < 0 || r + 1 >= N || c + 2 >= N) continue;
    const a = r * N + c, b = a + 1, d = a + 2, e = (r + 1) * N + c + 2;
    if (!g[a] || !g[b] || !g[d] || !g[e]) continue;
    if (g[d].sp === 'rainbow' || g[e].sp === 'rainbow') continue;
    const old = [g[a].t, g[b].t, g[d].t, g[e].t];
    const t = (Math.random() * colors) | 0;
    const t2 = (t + 1 + ((Math.random() * (colors - 1)) | 0)) % colors;
    g[a].t = t; g[b].t = t; g[d].t = t2; g[e].t = t;
    /* d↔e 스왑 시 a·b·d 3연속 — 단 즉시 매치가 생기면(터져서 무효) 원복 */
    if (boardPlayable(g)) return true;
    g[a].t = old[0]; g[b].t = old[1]; g[d].t = old[2]; g[e].t = old[3];
  }
  return boardPlayable(g);
}
function shuffleBoard(){
  const base = cloneGrid(M3.grid);
  const colors = Math.max(3, M3.colors || 6);
  /* 1) 타일·특수 위치를 통째로 섞기 (성분 보존 · 기존 방식) */
  const cells = cloneGrid(M3.grid);
  for (let attempt = 0; attempt < 80; attempt++) {
    for (let i = cells.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      swapCells(cells, i, j);
    }
    if (findRuns(cells).length) continue;
    if (findAnyMove(cloneGrid(cells))) { M3.grid = cells.map(c => ({ t: c.t, sp: c.sp || 0 })); return true; }
  }
  /* 2) 색만 다시 뽑기 — 특수 타일(sp)은 그 자리에 유지 */
  for (let attempt = 0; attempt < 60; attempt++) {
    const g = base.map(c => c ? { t: (Math.random() * colors) | 0, sp: c.sp || 0 } : null);
    if (boardPlayable(g)) { M3.grid = g; return true; }
  }
  /* 3) L자 3매치 씨앗 심기 — 유효한 수 100% 보장 */
  for (let attempt = 0; attempt < 60; attempt++) {
    const g = base.map(c => c ? { t: (Math.random() * colors) | 0, sp: c.sp || 0 } : null);
    if (findRuns(g).length) continue;
    if (_plantMove(g, colors)) { M3.grid = g; return true; }
  }
  /* 4) 최후: 시드 보드 재생성(초기 배치가 유효한 수를 보장) + 특수 속성만 보존 */
  const sb = D.match3Board(M3.stage);
  M3.grid = sb.grid.map((t, i) => ({ t, sp: (base[i] && base[i].sp) || 0 }));
  if (!findAnyMove(cloneGrid(M3.grid))) _plantMove(M3.grid, colors);
  return true;
}
/* v112: 데드락 자동 무료 셔플 — 이동 소모 0 · 0.35초 안에 '자동 섞기!' 토스트까지 */
function autoShuffle(){
  shuffleBoard();
  M3.autoShuffles = (M3.autoShuffles || 0) + 1;
  M3._hintMove = findAnyMove(cloneGrid(M3.grid));
  clearAutoHint();
  renderBoard(); updateHud();
  m3Toast('자동 섞기!');
  try { Sfx().m3Swap && Sfx().m3Swap(); } catch (e) {}
  try { if (D.V96 && D.V96.haptic) D.V96.haptic(12); } catch (e) {}
  return M3._hintMove;
}
/* v50(#48746): 캔디크러쉬 사가 'Sugar Crush' — 클리어 시 남은 이동 수만큼 보드를 특수 간식으로 바꿔 연쇄 폭발 */
async function sugarCrush(runId){
  const moves = M3.moves; if (moves <= 0) return 0;
  const free = []; for (let i = 0; i < N * N; i++) if (M3.grid[i]) free.push(i);
  for (let k = 0; k < free.length; k++) { const j = k + Math.floor(Math.random() * (free.length - k)); const t = free[k]; free[k] = free[j]; free[j] = t; }
  const n = Math.min(moves, free.length, 9); if (!n) return 0;
  const kinds = ['row', 'col', 'bomb', 'rainbow', 'prop']; const made = [];
  for (let k = 0; k < n; k++) { const c = M3.grid[free[k]]; if (!c) continue; c.sp = kinds[k % kinds.length]; if (c.sp === 'rainbow') c.rainbowT = null; made.push(free[k]); M3.specialsMade++; }
  fxBanner('SUGAR CRUSH!', 'fever');
  try { Sfx().m3Special && Sfx().m3Special(); Sfx().m3Combo && Sfx().m3Combo(8); } catch (e) {}
  for (const i of made) { try { fxStars(i, '#FFE066', 9); } catch (e) {} }
  renderBoard({ born: made });
  await wait(220); if (M3.runId !== runId) return 0;
  const clearSet = new Set(made);
  for (const i of made) { const c = M3.grid[i]; if (!c) continue; if (c.sp === 'row') { fxBeam(i, 'h', '#5fd0ff'); fxBeam(i, 'h', '#ffffff'); } else if (c.sp === 'col') { fxBeam(i, 'v', '#5fd0ff'); fxBeam(i, 'v', '#ffffff'); } else if (c.sp === 'bomb') { fxBurstCore(i, '#ffb24a', 2.3); setTimeout(() => { try { fxBurstCore(i, '#FFE033', 3.1); } catch (e) {} }, 80); } else if (c.sp === 'rainbow') { fxZap('#FF5C9E', true); fxZap('#FFE033'); fxZap('#3DE0FF', true); fxZap('#8CE690'); fxBanner('RAINBOW!', 'rainbow'); } else if (c.sp === 'prop') { fxBurstCore(i, '#FFD45E', 1.9); } }
  expandSpecials(clearSet);
  const arr = Array.from(clearSet).filter(i => M3.grid[i]); let gain = 0;
  for (const i of arr) { const c = M3.grid[i]; if (!c) continue; const gi = M3.goals.findIndex(g => g.t === c.t); if (gi >= 0) M3.goals[gi].got++; gain += 60; M3.cleared++; fxBurst(i, TART[c.t % TART.length].c); }
  M3.score += gain; M3.chain = Math.max(M3.chain, 1); M3.maxChain = Math.max(M3.maxChain, M3.chain);
  renderBoard({ pop: arr }); try { Sfx().m3Pop && Sfx().m3Pop(3, 6); } catch (e) {} updateHud();
  await wait(280); if (M3.runId !== runId) return 0;
  for (const i of arr) M3.grid[i] = null;
  renderBoard(); updateHud();
  return gain;
}
async function match3Win(runId){
  M3.busy = true; M3.over = true; M3.won = true;
  try { closeM3Help(); clearComboPop(); } catch (e) {}
  // v50(#48746): Sugar Crush — 남은 이동 수를 특수 블록으로 변환해 연쇄 보너스 폭발
  let scBonus = 0;
  if (M3.moves > 0) { try { scBonus = await sugarCrush(runId); } catch (e) {} if (M3.runId !== runId) return; if (scBonus > 0) { M3.moves = 0; floatCenter('슈가 크러시! +' + scBonus + '!'); await wait(300); if (M3.runId !== runId) return; } }
  // 남은 이동 보너스: 남은 수 × 90점 + 무지개 간식으로 마무리 폭발
  const bonus = M3.moves * 90; M3.score += bonus;
  if (M3.rescue) { const rb = 500 + M3.rescue.need * 250; M3.score += rb; floatCenter('구출 보너스 +' + rb + '!'); try { if (W.m3RescueWin) W.m3RescueWin(M3); } catch (e) {} }
  if (bonus > 0) floatCenter('남은 이동 보너스 +' + bonus + '!');
  updateHud();
  try { Sfx().m3Combo && Sfx().m3Combo(6); } catch (e) {}
  await wait(520); if (M3.runId !== runId) return;
  const st = M3.stageCfg;
  const stars = M3.score >= st.star3 ? 3 : M3.score >= st.star2 ? 2 : 1;
  const coins = Math.round(30 + M3.stage * 8 + stars * 10 + Math.min(60, Math.floor(M3.score / 400)));
  const res = D.arcadeResult('match3', { win: true, stage: M3.stage, stars, coins, xp: 18 + M3.stage * 3, score: M3.score, maxCombo: M3.maxChain });
  M3.result = res; W.arcade.lastResult = res;
  const board = $('#m3Board'); if (board) board.classList.add('win-pulse');
  try { Sfx().pdWin && Sfx().pdWin(); } catch (e) {}
  setTimeout(() => { if (M3.runId === runId && typeof W.onArcadeEnd === 'function') { try { W.onArcadeEnd('match3', res); } catch (e) {} } }, 260);
}
async function match3Lose(runId){
  M3.busy = true; M3.over = true; M3.won = false;
  try { closeM3Help(); clearComboPop(); } catch (e) {}
  floatCenter(goalsRemain() <= 2 ? '한 끗 차이! 거의 다 됐어요!' : '이동을 모두 썼어요!');
  updateHud();
  try { Sfx().error && Sfx().error(); } catch (e) {}
  await wait(520); if (M3.runId !== runId) return;
  const res = D.arcadeResult('match3', { win: false, stage: M3.stage, stars: 0, coins: Math.round(8 + M3.stage * 2), xp: 8 + M3.stage, score: M3.score, maxCombo: M3.maxChain });
  if (goalsRemain() <= 2) res.bonus = '한 끗 차이! 다시 도전하면 충분해요';
  M3.result = res; W.arcade.lastResult = res;
  try { Sfx().defeat && Sfx().defeat(); } catch (e) {}
  setTimeout(() => { if (M3.runId === runId && typeof W.onArcadeEnd === 'function') { try { W.onArcadeEnd('match3', res); } catch (e) {} } }, 220);
}

/* ---------------- 입력 (탭-탭 + 스와이프) ---------------- */
function onTap(idx){
  if (!M3.active || M3.over || M3.busy) return { ok: false };
  M3._idleT = 0; clearAutoHint();
  if (M3.sel == null) { M3.sel = idx; renderBoard(); try { Sfx().uiSelect && Sfx().uiSelect(); } catch (e) {} return { ok: true, sel: idx }; }
  if (M3.sel === idx) { M3.sel = null; renderBoard(); return { ok: true, sel: null }; }
  const a = M3.sel; const ar = (a / N) | 0, ac = a % N, br = (idx / N) | 0, bc = idx % N;
  if (Math.abs(ar - br) + Math.abs(ac - bc) === 1) { return trySwap(a, idx); }
  M3.sel = idx; renderBoard(); try { Sfx().uiSelect && Sfx().uiSelect(); } catch (e) {} return { ok: true, sel: idx };
}
UI.match3Tap = onTap;
W.match3Tap = onTap;
W.match3FindMove = function(){ return findAnyMove(cloneGrid(M3.grid)); };

/* v83: 4.5초 무입력 시 매칭 가능한 쌍을 은은하게 흔들림·반짝임으로 자동 힌트 */
function clearAutoHint(){
  try { if (M3._autoHintPair) { for (const i of M3._autoHintPair) { const el = M3.cells[i]; if (el) el.classList.remove('m3-auto-hint'); } M3._autoHintPair = null; } } catch (e) {}
}
function showAutoHint(){
  try {
    const pair = findAnyMove(cloneGrid(M3.grid)); M3._hintMove = pair;
    if (!pair || pair.length !== 2) return false;
    if (M3._autoHintPair && M3._autoHintPair[0] === pair[0] && M3._autoHintPair[1] === pair[1]) { for (const i of pair) { const el = cellEl(i); el.classList.add('m3-auto-hint'); } return true; }
    clearAutoHint(); M3._autoHintPair = pair.slice();
    for (const i of pair) { const el = cellEl(i); el.classList.add('suggested', 'm3-auto-hint'); }
    M3._autoHintN = (M3._autoHintN || 0) + 1;
    const hint = $('#m3Hint'); if (hint) { hint.classList.remove('m3-rule-hide'); hint.textContent = '힌트: 반짝이는 두 간식을 바꿔 보세요!'; }
    /* v154: 자동 힌트 알약이 나타난 만큼 보드를 즉시 재-fit — 360×640 스냅 순간 overflow 잘림 0 */
    try { fitMatch3Board(); } catch (e) {}
    return true;
  } catch (e) { return false; }
}
W.updateMatch3 = function(dt){
  if (!M3.active) return; M3.time += dt;
  /* v96(#43580): 구출 패널·리사이즈로 가용 높이가 바뀌면 보드 크기 갱신 (0.35초 간격, 값 같으면 no-op) */
  if (M3._fitT == null) M3._fitT = 0;
  M3._fitT -= dt;
  if (M3._fitT <= 0) { M3._fitT = 0.35; try { fitMatch3Board(); syncMatch3V59Layout(); } catch (e) {} }
  /* v117: 점수/피버 칩 폭이 바뀌면 '이동 N' 밴드 실측 재동기화 (0.15s) */
  if (M3._v59T == null) M3._v59T = 0;
  M3._v59T -= dt;
  if (M3._v59T <= 0) { M3._v59T = 0.15; try { syncMatch3V59Layout(); } catch (e) {} }
  /* v83: 무입력 4.5초마다 자동 힌트 (busy·종료 상태 제외) */
  if (!M3.over && !M3.busy) {
    M3._idleT = (M3._idleT || 0) + dt;
    if (M3._idleT >= 4.5) { M3._idleT = 0; showAutoHint(); }
  } else if (M3.busy && M3._autoHintPair) clearAutoHint();
  if (M3.feverT > 0 && !M3.busy) {
    M3.feverT = Math.max(0, M3.feverT - dt);
    const tick = Math.ceil(M3.feverT * 10);
    if (tick !== M3._feverTick || M3.feverT === 0) { M3._feverTick = tick; updateHud(); }
  }
};

W.match3Hud = function(){
  if (!M3.active && !M3.stageCfg) return null;
  return { stage: M3.stage, chapter: M3.chapter || 0, moves: M3.moves, score: M3.score, goals: M3.goals.map(g => ({ t: g.t, need: g.need, got: g.got })), over: M3.over, won: M3.won, busy: M3.busy, chain: M3.chain, combo: M3.combo, fever: Math.round(M3.fever || 0), feverT: +(M3.feverT || 0).toFixed(1), feverMax: FEVER_DUR };
};
W.match3State = function(){
  return { active: M3.active, stage: M3.stage, lastStage: M3.stage, N: N, colors: M3.colors || 6, chapter: M3.chapter || 0, moves: M3.moves, score: M3.score, chain: M3.chain, combo: M3.combo, maxChain: M3.maxChain, cascades: M3.cascades,
    goals: (M3.goals || []).map(g => ({ t: g.t, need: g.need, got: g.got })), goalsDone: M3.goals ? goalsDone() : false, goalsRemain: M3.goals ? goalsRemain() : 0,
    over: !!M3.over, won: !!M3.won, busy: !!M3.busy, sel: M3.sel, cleared: M3.cleared || 0, specialsMade: M3.specialsMade || 0, propTriggers: M3.propTriggers || 0, fusions: M3.fusions || 0, lastFusion: M3.lastFusion || null, fusionCoins: M3.fusionCoins || 0, hitstops: M3.hitstops || 0, fever: Math.round(M3.fever || 0), feverT: +(M3.feverT || 0).toFixed(1), feverCount: M3.feverCount || 0, feverMax: FEVER_DUR,
    grid: (M3.grid || []).map(c => c ? { t: c.t, sp: c.sp || 0 } : null), result: M3.result || null, time: +(M3.time || 0).toFixed(1),
    feverBursts: M3.feverBursts || 0, autoShuffles: M3.autoShuffles || 0, popSkips: M3._popSkips || 0, infinite: !!(M3.stageCfg && M3.stageCfg.infinite),
    /* v144: 콤보 글로우·십자/폭발 파동·하트 파티클·마지막 히트스톱(ms) · v151: 라인원 제거 후 새 캔디 폭발 카운터 */
    comboGlow: M3.comboGlow || 0, comboGlowMax: M3.comboGlowMax || 0, crossWaves: M3.crossWaves || 0, megaBursts: M3.megaBursts || 0, heartBursts: M3.heartBursts || 0, lastHitstop: M3.lastHitstop || 0,
    burstCores: M3.burstCores || 0, sugarBursts: M3.sugarBursts || 0, flashCores: M3.flashCores || 0, crossFlares: M3.crossFlares || 0,
    confettiBits: M3.confettiBits || 0, diamondBits: M3.diamondBits || 0, tileBounces: M3.tileBounces || 0, comboBursts: M3.comboBursts || 0, lastComboBurst: M3.lastComboBurst || 0,
    star2: M3.stageCfg ? M3.stageCfg.star2 : 0, star3: M3.stageCfg ? M3.stageCfg.star3 : 0, movesLeftWarn: M3.moves <= 5,
    /* v170(#70537): 단일 캔버스 파티클 버스트·미세 흔들림 카운터 */
    pfxBits: M3.pfxBits || 0, pfxBursts: M3.pfxBursts || 0, pfxLive: PFX.parts.length, pfxOn: !!PFX.cx, pfxMax: M3_PFX_MAX,
    shakes: M3.shakes || 0, lastShake: M3.lastShake || null };
};
/* v57: QA·검증용 디버그 (실게임 동작에는 영향 없음) */
W.match3Debug = {
  fxBeam: fxBeam, fxBurstCore: fxBurstCore, fxZap: fxZap, fxPropArc: fxPropArc, fxBanner: fxBanner, fxQuake: fxQuake, fxBurst: fxBurst, fxFusion: fxFusion, fxFlashScreen: fxFlashScreen, swapPair: function(a, b){ return trySwap(a, b); },
  /* v170(#70537): 단일 캔버스 파티클 레이어 검증 훅 */
  pfxEmit: pfxEmit, pfxClear: pfxClear, pfxFrame: pfxFrame, pfxState: pfxState, pfxParts: function(){ return PFX.parts; },
  feverCharge: feverCharge, startFever: startFever, pickPropTarget: pickPropTarget,
  pop: m3Pop, hitstop: hitstop, coinToast: coinToast, fusionCoinBonus: fusionCoinBonus, ensurePopText: ensurePopText,
  setSlow: function(f){ M3._slow = f || 1; },
  setCell: function(idx, t, sp){ const c = M3.grid[idx]; if (!c) return; c.t = t; c.sp = sp === undefined ? (c.sp || 0) : sp; if (c.sp === 'rainbow') c.rainbowT = null; },
  render: function(){ renderBoard(); updateHud(); },
  findSquares: function(must){ return findSquares(M3.grid, must); },
  autoHint: showAutoHint, clearAutoHint: clearAutoHint, idle: function(){ return +(M3._idleT || 0).toFixed(2); }, hintPair: function(){ return M3._autoHintPair ? M3._autoHintPair.slice() : null; }, hintN: function(){ return M3._autoHintN || 0; }, showAutoHint: showAutoHint,
  /* v112 QA: 무한 커브·데드락 셔플·콤보 팝 가드·피버 폭발 검증용 */
  findAnyMove: function(g){ return findAnyMove(cloneGrid(g || M3.grid)); },
  findRuns: function(g){ return findRuns(g || M3.grid).map(r => ({ dir: r.dir, t: r.t, len: r.len })); },
  boardPlayable: function(g){ return boardPlayable(g || M3.grid); },
  shuffleBoard: shuffleBoard, autoShuffle: autoShuffle, autoShuffleToast: function(){ return m3Toast('자동 섞기!'); },
  stageCfg: function(n){ return D.match3Stage(n == null ? M3.stage : n); },
  feverBurst: fxFeverBurst, popGate: popGate, popReset: popReset,
  popState: function(){ return { last: M3._lastPop || null, skips: M3._popSkips || 0 }; },
  toast: m3Toast, css112: V112_M3_CSS, css117: V117_M3_CSS, css127: V127_M3_CSS, style127: injectV127Match3Style, comboPopPos: m3ComboPopPos, floatAt: floatAt,
  /* v135: 스프링클·미션 타깃 비행·콤보 강화 검증 */
  fxSprinkle: fxSprinkle, fxGoalFly: fxGoalFly, fxCandyPop: fxCandyPop, fxSugarBurst: fxSugarBurst, css135: V135_M3_CSS, style135: injectV135Match3Style,
  /* v144: 콤보 단계·피버 글로우·하트/십자/메가 버스트 검증 */
  fxHearts: fxHearts, fxCrossWave: fxCrossWave, fxMegaBurst: fxMegaBurst, comboGlow: setComboGlow, css144: V144_M3_CSS, style144: injectV144Match3Style,
  /* v151(#66704): 라인원 제거 — 섬광 코어·십자 빛살·컨페티·다이아·타일 바운스·콤보 버스트 검증 */
  fxFlashCore: fxFlashCore, fxCrossFlare: fxCrossFlare, fxConfetti: fxConfetti, fxDiamonds: fxDiamonds, fxTileBounce: fxTileBounce, fxComboBurst: fxComboBurst, fxPush: fxPush, fxCap: M3_FX_CAP, css151: V151_M3_CSS, style151: injectV151Match3Style,
  goalFlies: function(){ return M3.goalFlyCount || 0; },
  /* v117 QA: 애니팡식 팝·도움말 시트·v59 밴드 동기화·별 파티클 검증용 */
  comboPop: showComboPop, comboPopClear: clearComboPop, comboPopEl: function(){ return _m3ComboEl; },
  fxStars: fxStars, helpOpen: openM3Help, helpClose: closeM3Help, helpToggle: toggleM3Help,
  helpEl: function(){ return document.getElementById('m3HelpSheet'); },
  actionsEl: function(){ return document.getElementById('m3Actions'); },
  syncV59: syncMatch3V59Layout, setMoves: function(n){ M3.moves = Math.max(0, n | 0); updateHud(); },
  resolve: function(initial){ return resolveCascades(M3.runId, initial || new Set()); },
  setGrid: function(arr){ M3.grid = arr.map(c => c ? { t: (c.t != null ? c.t : c), sp: c.sp || 0 } : null); }
};

/* ---------------- 초기 바인딩 ---------------- */
function bind(){
  try { ensurePopText(); } catch (e) {}
  try { injectV104Match3Style(); } catch (e) {}
  try { injectV112Match3Style(); } catch (e) {}
  try { injectV117Match3Style(); } catch (e) {}
  try { injectV127Match3Style(); } catch (e) {}
  try { injectV135Match3Style(); } catch (e) {}
  try { injectV144Match3Style(); } catch (e) {}
  try { injectV151Match3Style(); } catch (e) {}
  const board = $('#m3Board');
  if (board && !board._m3Bound) {
    board._m3Bound = true; let downIdx = null, downT = 0, downX = 0, downY = 0, swiped = false;
    board.addEventListener('pointerdown', (e) => { const c = e.target.closest('.m3-cell'); if (!c) return; try { if (M3._helpT) closeM3Help(); } catch (er) {} downIdx = +c.getAttribute('data-idx'); downT = performance.now(); downX = e.clientX; downY = e.clientY; swiped = false; M3._idleT = 0; clearAutoHint(); });
    // v9.5 (#39927): 스와이프 교환 — 18px 이상 끌면 그 방향 이웃 칸과 즉시 애니메이션 교환 (무효면 탄성 되돌림)
    board.addEventListener('pointermove', (e) => {
      if (downIdx == null || swiped || M3.busy || M3.over) return;
      const dx = e.clientX - downX, dy = e.clientY - downY;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 14) return;
      const r = (downIdx / N) | 0, c = downIdx % N; let tr = r, tc = c;
      if (Math.abs(dx) > Math.abs(dy)) tc += dx > 0 ? 1 : -1; else tr += dy > 0 ? 1 : -1;
      if (tr < 0 || tr >= N || tc < 0 || tc >= N) return;
      swiped = true; const a = downIdx; downIdx = null; M3.sel = null; renderBoard(); trySwap(a, tr * N + tc);
    });
    board.addEventListener('pointerup', (e) => {
      if (swiped) { swiped = false; downIdx = null; return; }
      const c = e.target.closest('.m3-cell'); if (!c) return; const upIdx = +c.getAttribute('data-idx');
      if (downIdx == null) return;
      if (upIdx !== downIdx && performance.now() - downT < 420) {
        const dr = Math.abs(((downIdx / N) | 0) - ((upIdx / N) | 0)), dc = Math.abs((downIdx % N) - (upIdx % N));
        if (dr + dc === 1) { const a = M3.sel != null ? M3.sel : downIdx; M3.sel = null; downIdx = null; trySwap(a, upIdx); return; }
      }
      downIdx = null; onTap(upIdx);
    });
    board.addEventListener('pointercancel', () => { downIdx = null; swiped = false; });
  }
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!t.closest) return;
    if (t.closest('#m3Exit')) { try { Sfx().click && Sfx().click(); } catch (er) {} if (UI.arcade && UI.arcade.exitGameToField) UI.arcade.exitGameToField(); return; }
    if (t.closest('#m3HelpBtn') || t.closest('#m3HelpSheet')) return;
    if (M3._helpT) closeM3Help();
  });
  /* v96(#43580): 초기 안내도 1줄 컴팩트 문구로 — 리사이즈 시 보드 크기 재계산 */
  { const h0 = $('#m3Hint'); if (h0) { h0.textContent = '4개=로켓 · L/T=폭탄 · 5개=무지개 · 2×2=프로펠러'; h0.classList.add('m3-rule-hide'); } }
  if (!window._m3FitBound) {
    window._m3FitBound = true;
    window.addEventListener('resize', () => { M3._fitKey = ''; try { fitMatch3Board(); } catch (e) {} });
    window.addEventListener('orientationchange', () => { M3._fitKey = ''; setTimeout(() => { try { fitMatch3Board(); } catch (e) {} }, 120); });
  }
  if (board && !$('#m3HintBtn')) {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'm3HintBtn'; btn.textContent = '힌트 보기';
    $('#match3Hud').appendChild(btn);
    board.addEventListener('click', e => {
      const cell = e.target.closest('.m3-cell');
      if (cell && e.detail === 0) onTap(Number(cell.dataset.idx));
    });
  }
  /* v117(#58397): 힌트 보기 + '?' 도움말 버튼 한 줄(#m3Actions) · 도움말 시트 */
  try { ensureM3HelpUI(); } catch (e) {}
  const hintBtn = $('#m3HintBtn');
  if (hintBtn && !hintBtn._m3Bound) {
    hintBtn._m3Bound = true;
    hintBtn.addEventListener('click', () => {
      if (!M3.active || M3.busy || M3.over) return;
      const pair = W.match3FindMove(); if (!pair) return;
      M3.sel = null; M3._idleT = 0; clearAutoHint(); renderBoard();
      for (const i of pair) cellEl(i).classList.add('suggested');
      { const _h = $('#m3Hint'); if (_h) { _h.classList.remove('m3-rule-hide'); _h.textContent = '표시된 두 간식을 바꿔 보세요'; } }
      try { fitMatch3Board(); } catch (e) {}
    });
  }
}

injectV104Match3Style();
injectV112Match3Style();
injectV117Match3Style();
injectV127Match3Style();
injectV135Match3Style();
injectV144Match3Style();
injectV151Match3Style();
D.match3Bind = bind;
})(window.CPL);
