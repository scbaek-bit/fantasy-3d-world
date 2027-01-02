/* ══════════════════════════════════════════════════════════════════════════════
   js/bundle-minigames-v92-151.js — v175 병렬 3 런타임 JS 번들 (연속 Concat · index.html 로드 순서 100% 동일)
   원본 9개: petland-match3.js → petland-suika.js → petland-mole.js → petland-wild-v93.js → petland-v93.js → petland-v94.js → petland-v95.js → petland.js → petland-v151-dungeon-ui.js
   각 청크 앞 ─── [i/n] 원본파일명 ─── 마커 · 청크 경계 \n;\n 안전 구분자(세미콜론 누락 대비)
   원본 텍스트 무수정(1바이트도 변경 없음) — 생성 2027-01-02 v175
   ══════════════════════════════════════════════════════════════════════════════ */

/* ─── [1/9] petland-match3.js ─── */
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

;

/* ─── [2/9] petland-suika.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.5 — 오락실 신작 「펫 수박게임」 (Suika Game standard)
   캔버스 2D · 고정 서브스텝 원형 물리(8회 위치 보정 + 단일 속도 임펄스) · 합체 연쇄 콤보 · 스쿼시/스트레치 · 가산 합체 버스트 VFX · 위험선 2초 룰 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const $ = (s) => document.querySelector(s);
const Sfx = () => window.GameAudio || {};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;

/* ---------------- 논리 캔버스 / 상자 좌표 ---------------- */
const CW = 420, CH = 600;
const IX0 = 60, IX1 = 360;          // v10.1: 더 좁아진 유리 상자 (펫 구슬 대비 비율↑ → 5번째 낙하 전후 연쇄 합체!)
const ITOP = 104, IFL = 570;        // 내부 천장(입구) / 바닥
const DANGER_Y = 134;               // 위험선 (상단 입구 + 30)
const DROP_Y = 60;                  // 현재 구슬 대기 높이
const GRAVITY = 1180;               // 참고: dev.to suika 엔진(1120), kookjd7759 GAME_SPEED 1.3 배율
const E_FRUIT = 0.11, E_WALL = 0.06; // kookjd7759: FRUIT_RESTITUTION 0.11 · WORLD_RESTITUTION 0.06
const MU = 0.32;                    // 접선 마찰 (kookjd7759 static/dynamic 0.68/0.52 보다 약간 낮게 → 부드러운 굴러감)
const REST_V = 45;                  // 이 속도 이하의 정지는 튐 0 (dev.to 휴면 임계값)
const DANGER_LIMIT = 2.0;           // 위험선 체류 2초 → 게임 오버 (suika.games 1.0~1.5s · kookjd7759 2.5s 절충)
const DANGER_RED = 0.5;             // 0.5초 후 위험선 적색 (kookjd7759 DANGER_LINE_RED_DELAY_SECONDS)
const DROP_CD = 0.5;                // 드롭 간 최소 간격

/* 11단계 진화 사슬: 병아리 → 꿀벌 → 코알라 → 고양이 → 강아지 → 토끼 → 여우 → 판다 → 호랑이 → 북극곰 → 왕관 사자 */
const TIERS = [
  { key: 'chick', ko: '병아리',   r: 15,  color: '#ffd45e', light: '#fff2b8', dark: '#c9932a', pts: 0 },
  { key: 'bee',   ko: '꿀벌',     r: 19,  color: '#ffb347', light: '#ffe0a0', dark: '#c9781a', pts: 2 },
  { key: 'koala', ko: '코알라',   r: 24,  color: '#b8c4d6', light: '#e6edf7', dark: '#6f7f96', pts: 4 },
  { key: 'cat',   ko: '고양이',   r: 30,  color: '#9fb6e8', light: '#dbe7ff', dark: '#5d76b8', pts: 8 },
  { key: 'dog',   ko: '강아지',   r: 37,  color: '#f0c48a', light: '#ffe9c8', dark: '#b47c3c', pts: 14 },
  { key: 'bunny', ko: '토끼',     r: 45,  color: '#f7c9db', light: '#ffe9f1', dark: '#c47b98', pts: 22 },
  { key: 'fox',   ko: '여우',     r: 55,  color: '#ff9a55', light: '#ffd0a8', dark: '#c45e22', pts: 34 },
  { key: 'panda', ko: '판다',     r: 66,  color: '#e9eef5', light: '#ffffff', dark: '#9aa6b8', pts: 50 },
  { key: 'tiger', ko: '호랑이',   r: 78,  color: '#ffc04d', light: '#ffe7a8', dark: '#c4861e', pts: 72 },
  { key: 'polar', ko: '북극곰',   r: 91,  color: '#bfe4ff', light: '#eef8ff', dark: '#6f9fc8', pts: 100 },
  { key: 'lion',  ko: '왕관 사자', r: 105, color: '#ffe08a', light: '#fff6cc', dark: '#c9962e', pts: 140 }
];
const MAX_TIER = TIERS.length - 1;
const DOUBLE_LION_BONUS = 400;

/* ---------------- 상태 ---------------- */
const SK = W.arcade.sk = W.arcade.sk || { active: false, orbs: [], fx: null };
SK.orbs = []; SK.parts = []; SK.rings = []; SK.texts = []; SK.imgs = {};
for (let i = 0; i < 220; i++) SK.parts.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 3, color: '#fff', drag: 2.2, grav: 260, star: false });
let _uid = 1;
let bgPat = null, bgPatCtx = null, _dpr = 0, _cw = 0, _ch = 0, _scale = 1, _offX = 0, _offY = 0;
let canvasEl = null, boundCanvas = null;

function tierKey(t){ return TIERS[t].key; }
/* v9.9 (#41994): 수박게임 전용 아트 팩 — suika-0..10.png (광택 펫-과일 오브) + suika-bg.jpg (햇살 과수원) */
function suikaUrl(name, ext){ try { return (D.V96 && D.V96.mgUrl) ? D.V96.mgUrl(name, ext) : ('assets/minigames/' + name + ext); } catch (e) { return 'assets/minigames/' + name + ext; } }
// Only exact identity matches: leave the koala, polar bear and crown lion on original art.
const SU14_ART=Object.freeze({chick:'lemon_chick',bee:'orange_bee',cat:'strawberry_cat',dog:'peach_dog',bunny:'grape_rabbit',fox:'apple_fox',panda:'pineapple_panda',tiger:'melon_tiger'});
function su14Url(T,i){return SU14_ART[T.key]?suikaUrl('p114/suika/'+SU14_ART[T.key],'.webp'):suikaUrl('suika-'+i,'.png');}
function ensureImgs(){
  TIERS.forEach((T, i) => {
    if (SK.imgs[T.key]) return;
    const original=suikaUrl('suika-'+i,'.png'), url=su14Url(T,i);
    const el = new Image(); const rec = { el, ready: false, url, newArt:url!==original };
    el.onerror=()=>{if(rec.newArt){rec.newArt=false;rec.url=original;el.src=original;}};
    el.onload = () => { rec.ready = true; };
    if (url) el.src = url;
    SK.imgs[T.key] = rec;
  });
  if (!SK.bgImg) { const bi = new Image(); const brec = { el: bi, ready: false }; bi.onload = () => { brec.ready = true; }; bi.src = suikaUrl('suika-bg', '.jpg'); SK.bgImg = brec; }
}
function vibrate(ms){ try { if (D.game.settings.vibration !== false && navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

/* ---------------- 사운드 헬퍼 ---------------- */
function sfxDrop(){ try { Sfx().suikaDrop && Sfx().suikaDrop(); } catch (e) {} }
function sfxMerge(tier, combo){ try { Sfx().suikaMerge ? Sfx().suikaMerge(tier, combo) : (Sfx().m3Pop && Sfx().m3Pop(combo, tier)); } catch (e) {} }
function sfxBoom(){ try { Sfx().suikaBoom && Sfx().suikaBoom(); } catch (e) {} }
function sfxSteady(){ try { Sfx().suikaSteady && Sfx().suikaSteady(); } catch (e) {} }

/* ---------------- 오브 생성 / 스폰 풀 ---------------- */
function makeOrb(tier, x, y, vx, vy){
  const T = TIERS[tier];
  return { id: _uid++, tier, x, y, vx: vx || 0, vy: vy || 0, r: T.r, inv: 1 / (T.r * T.r), age: 0, sq: 0, sqV: 0, popT: 0, dead: false, hitT: 0 };
}
/* v10.1: 구체 미션 목표 — 「코알라 2마리 만들기!」 처럼 만들 펫과 마릿수가 명확 */
function suikaMission(stage){
  const tier = stage <= 3 ? 2 : stage <= 6 ? 3 : stage <= 10 ? 4 : stage <= 15 ? 5 : stage <= 22 ? 6 : 7;
  const need = stage <= 6 ? 2 : 3;
  return { tier, need, got: 0, ko: TIERS[tier].ko };
}
function randTier(){
  const maxT = SK.cfg ? SK.cfg.spawnMax : 4; const w = [];
  for (let i = 0; i < maxT; i++) w.push(1 / (1 + i * 0.72));
  let sum = 0; for (const x of w) sum += x;
  let r = Math.random() * sum;
  for (let i = 0; i < maxT; i++) { r -= w[i]; if (r <= 0) return i; }
  return 0;
}

/* ---------------- VFX ---------------- */
function spawnPart(x, y, color, opt){
  opt = opt || {};
  for (let i = 0; i < SK.parts.length; i++) {
    const p = SK.parts[i]; if (p.active) continue;
    const a = opt.ang != null ? opt.ang + (Math.random() - 0.5) * (opt.spread || TAU) : Math.random() * TAU;
    const sp = (opt.speed || 190) * (0.45 + Math.random() * 0.75);
    p.active = true; p.x = x; p.y = y; p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp - (opt.up || 40);
    p.life = p.max = (opt.life || 0.5) * (0.7 + Math.random() * 0.5);
    p.size = (opt.size || 4.2) * (0.6 + Math.random() * 0.8);
    p.color = color; p.drag = opt.drag != null ? opt.drag : 2.4; p.grav = opt.grav != null ? opt.grav : 300;
    p.star = !!opt.star && Math.random() < 0.55;
    return;
  }
}
function burstAt(x, y, tier){
  const T = TIERS[tier];
  const n = 12 + Math.min(10, tier * 2);
  for (let i = 0; i < n; i++) spawnPart(x, y, i % 3 === 0 ? '#ffffff' : T.light, { speed: 210 + tier * 14, life: 0.52, size: 4 + tier * 0.25, star: tier >= 4, up: 70 });
  for (let i = 0; i < 6; i++) spawnPart(x, y, T.color, { speed: 120 + tier * 8, life: 0.42, size: 4.6, grav: 140 });
  addRing(x, y, T.color, 14 + tier * 3, T.r * (1.5 + Math.min(0.9, tier * 0.08)), 0.42, 4 + Math.min(3, tier * 0.3));
  if (tier >= 6) addRing(x, y, '#ffffff', 8, T.r * 1.15, 0.3, 3);
}
function addRing(x, y, color, r0, r1, life, width){
  if (SK.rings.length > 14) SK.rings.shift();
  SK.rings.push({ x, y, color, r0, r1, life, max: life, width: width || 4 });
}
function addText(x, y, text, color, size, life){
  if (SK.texts.length > 16) SK.texts.shift();
  SK.texts.push({ x: clamp(x, 46, CW - 46), y, text, color: color || '#fff', size: size || 22, life: life || 0.95, max: life || 0.95 });
}
function addTrauma(v){ SK.trauma = Math.min(1, (SK.trauma || 0) + v); }

/* ---------------- 시작 / 정지 ---------------- */
W.startSuika = function(stage){
  stage = clamp(Math.round(stage || 1), 1, 30);
  const cfg = D.suikaStage(stage);
  SK.active = true; SK.stage = stage; SK.cfg = cfg;
  SK.score = 0; SK.combo = 0; SK.comboT = 0; SK.maxCombo = 0; SK.drops = 0; SK.merges = 0; SK.bestTier = 0;
  SK.orbs = []; SK.rings = []; SK.texts = []; SK.parts.forEach(p => { p.active = false; });
  SK.over = false; SK.won = false; SK.result = null; SK.dangerT = 0; SK.trauma = 0; SK.shakeT = 0;
  SK.dropCd = 0.35; SK.aimX = CW / 2; SK.dragging = false; SK.t = 0; SK.time = 0; SK.hitstop = 0; SK.flash = 0;
  SK.current = { tier: randTier() }; SK.next = { tier: randTier() };
  SK.mission = suikaMission(stage);
  try { const st = $('#suikaStage'); if (st && st.parentNode && !$('#v101SuikaMission')) { const sp = document.createElement('span'); sp.id = 'v101SuikaMission'; sp.className = 'sk-mission v101-sk-mission'; st.parentNode.insertBefore(sp, st.nextSibling); } } catch (e) {}
  SK.finishAt = 0; SK.dangerWarned = false;
  ensureImgs();
  syncCanvas(); renderChain(); updateHud(true);
  try { Sfx().annStart && Sfx().annStart(); } catch (e) {}
  return { ok: true, stage, target: cfg.target, star2: cfg.star2, star3: cfg.star3 };
};
W.stopSuika = function(){
  SK.active = false; SK.dragging = false;
  SK.orbs = [];
};
W.suikaUiSync = function(){ syncCanvas(); renderChain(); updateHud(true); };

/* ---------------- 입력 ---------------- */
function canvasPos(e){
  const c = canvasEl; if (!c) return null;
  const b = c.getBoundingClientRect();
  const px = (e.clientX - b.left) * (_cw / Math.max(1, b.width));
  const py = (e.clientY - b.top) * (_ch / Math.max(1, b.height));
  return { x: (px - _offX) / _scale, y: (py - _offY) / _scale };
}
function clampAimX(x){
  const r = SK.current ? TIERS[SK.current.tier].r : 15;
  return clamp(x, IX0 + r + 3, IX1 - r - 3);
}
function bindCanvas(){
  const c = $('#suikaCanvas'); canvasEl = c;
  if (!c || boundCanvas === c) return;
  boundCanvas = c;
  c.addEventListener('pointerdown', (e) => {
    if (!SK.active || SK.over) return;
    const p = canvasPos(e); if (!p) return;
    SK.aimX = clampAimX(p.x); SK.dragging = true;
    try { c.setPointerCapture(e.pointerId); } catch (er) {}
    e.preventDefault();
  });
  c.addEventListener('pointermove', (e) => {
    if (!SK.active || !SK.dragging) return;
    const p = canvasPos(e); if (!p) return;
    SK.aimX = clampAimX(p.x);
    e.preventDefault();
  });
  const up = (e) => {
    if (!SK.active || !SK.dragging) return;
    SK.dragging = false;
    const p = canvasPos(e); if (p && p.y > 0 && p.y < CH) SK.aimX = clampAimX(p.x);
    drop();
  };
  c.addEventListener('pointerup', up);
  c.addEventListener('pointercancel', () => { SK.dragging = false; });
  // 키보드: ←/→ 이동, Space/Enter 드롭
  window.addEventListener('keydown', (e) => {
    if (!SK.active || W.arcade.active !== 'suika' || SK.over) return;
    if (e.code === 'ArrowLeft') { SK.aimX = clampAimX(SK.aimX - 16); e.preventDefault(); }
    else if (e.code === 'ArrowRight') { SK.aimX = clampAimX(SK.aimX + 16); e.preventDefault(); }
    else if (e.code === 'Space' || e.code === 'Enter') { drop(); e.preventDefault(); }
  });
}
document.addEventListener('click', (e) => {
  const t = e.target; if (!t || !t.closest) return;
  if (t.closest('#suikaExit')) { try { Sfx().click && Sfx().click(); } catch (er) {} if (UI.arcade && UI.arcade.exitGameToField) UI.arcade.exitGameToField(); }
});

function drop(){
  if (!SK.active || SK.over || SK.dropCd > 0 || !SK.current) return false;
  const tier = SK.current.tier; const r = TIERS[tier].r;
  const x = clamp(SK.aimX, IX0 + r + 2, IX1 - r - 2);
  const o = makeOrb(tier, x, DROP_Y, 0, 40); o.age = 0;
  SK.orbs.push(o);
  SK.drops++;
  SK.current = { tier: SK.next.tier }; SK.next = { tier: randTier() };
  SK.dropCd = DROP_CD;
  SK.aimX = clampAimX(x);
  sfxDrop(); vibrate(6);
  updateHud(true);
  return true;
}
/* 테스트/검증용: 논리 x 좌표에 즉시 드롭 */
W.suikaDropAt = function(lx){
  if (!SK.active || SK.over) return { ok: false };
  if (SK.dropCd > 0) SK.dropCd = 0;
  SK.aimX = clampAimX(lx); return { ok: drop(), tier: SK.orbs.length ? SK.orbs[SK.orbs.length - 1].tier : -1 };
};

/* ---------------- 물리 (고정 서브스텝) ---------------- */
function physicsStep(h){
  const orbs = SK.orbs;
  // 1) 적분
  for (let i = 0; i < orbs.length; i++) {
    const o = orbs[i]; if (o.dead) continue;
    o.age += h; o.hitT = Math.max(0, (o.hitT || 0) - h);
    o.vy += GRAVITY * h; o.vx *= 0.9993; o.vy *= 0.999;
    o.x += o.vx * h; o.y += o.vy * h;
    // 스쿼시/스트레치 스프링 (stiffness 220, damping 20 → 15% 이내)
    o.sqV += (-240 * o.sq - 18 * o.sqV) * h; o.sq += o.sqV * h; o.sq = clamp(o.sq, -0.24, 0.24);
    if (o.popT > 0) o.popT = Math.max(0, o.popT - h);
  }
  const merges = [];
  const ITER = 5;
  for (let iter = 0; iter < ITER; iter++) {
    // 2) 원-원 충돌: 위치 보정(모든 iter) + 속도 임펄스(iter 0만) — dev.to 8-pass Baumgarte 방식
    for (let i = 0; i < orbs.length; i++) {
      const a = orbs[i]; if (a.dead) continue;
      for (let j = i + 1; j < orbs.length; j++) {
        const b = orbs[j]; if (b.dead) continue;
        const dx = b.x - a.x, dy = b.y - a.y; const min = a.r + b.r;
        if (dx > min || dx < -min || dy > min || dy < -min) continue; // AABB 빠른 거름
        const d2 = dx * dx + dy * dy; if (d2 >= min * min) continue;
        let d = Math.sqrt(d2); let nx, ny;
        if (d < 0.001) { nx = 0; ny = -1; d = 0.001; } else { nx = dx / d; ny = dy / d; }
        const pen = min - d;
        if (iter === 0 && a.tier === b.tier && a.age > 0.03 && b.age > 0.03) merges.push([a, b]);
        // 위치 보정 85% · 슬롭 0.08
        const corr = Math.max(0, pen - 0.08) * 0.85; const invSum = a.inv + b.inv;
        const ca = corr * (a.inv / invSum), cb = corr * (b.inv / invSum);
        a.x -= nx * ca; a.y -= ny * ca; b.x += nx * cb; b.y += ny * cb;
        if (iter === 0) {
          const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
          const vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            const e = Math.abs(vn) > REST_V ? E_FRUIT : 0;
            const jImp = -(1 + e) * vn / invSum;
            a.vx -= jImp * nx * a.inv; a.vy -= jImp * ny * a.inv;
            b.vx += jImp * nx * b.inv; b.vy += jImp * ny * b.inv;
            // 접선 마찰
            const tx = -ny, ty = nx; const vt = rvx * tx + rvy * ty;
            let jt = -vt / invSum; const maxF = MU * Math.abs(jImp);
            jt = clamp(jt, -maxF, maxF);
            a.vx -= jt * tx * a.inv; a.vy -= jt * ty * a.inv;
            b.vx += jt * tx * b.inv; b.vy += jt * ty * b.inv;
            // 임팩트 스쿼시 + 먼지
            const imp = Math.abs(vn);
            if (imp > 120) {
              a.sqV -= Math.min(0.75, imp * 0.001); b.sqV -= Math.min(0.75, imp * 0.001);
              if (imp > 320 && (a.hitT <= 0 || b.hitT <= 0)) { a.hitT = 0.12; b.hitT = 0.12; dust((a.x + b.x) / 2, (a.y + b.y) / 2, pen); }
            }
          }
        }
      }
    }
    // 3) 벽 / 바닥
    for (let i = 0; i < orbs.length; i++) {
      const o = orbs[i]; if (o.dead) continue;
      if (o.x - o.r < IX0) {
        o.x = IX0 + o.r; if (o.vx < 0) { if (iter === 0) wallImpact(o, Math.abs(o.vx)); o.vx = Math.abs(o.vx) > REST_V ? -o.vx * 0.10 : 0; o.vy *= 0.95; }
      } else if (o.x + o.r > IX1) {
        o.x = IX1 - o.r; if (o.vx > 0) { if (iter === 0) wallImpact(o, Math.abs(o.vx)); o.vx = Math.abs(o.vx) > REST_V ? -o.vx * 0.10 : 0; o.vy *= 0.95; }
      }
      if (o.y + o.r > IFL) {
        o.y = IFL - o.r; if (o.vy > 0) { if (iter === 0) { wallImpact(o, o.vy); if (o.vy > 380) dust(o.x, IFL - 2, 5); } o.vy = o.vy > REST_V ? -o.vy * E_WALL : 0; o.vx *= 0.93; }
      }
    }
  }
  // 4) 정지 임계값 (미세 진동 제거)
  for (let i = 0; i < orbs.length; i++) {
    const o = orbs[i]; if (o.dead) continue;
    if (Math.abs(o.vx) < 2.2) o.vx = 0;
    if (Math.abs(o.vy) < 2.2) o.vy = 0;
  }
  // 5) 합체 처리 (같은 tier 접촉 → 한 단계 위로)
  if (merges.length) {
    for (let k = 0; k < merges.length; k++) {
      const pair = merges[k]; const a = pair[0], b = pair[1];
      if (a.dead || b.dead) continue;
      a.dead = true; b.dead = true;
      doMerge(a, b);
    }
  }
  // 6) dead 제거
  for (let i = orbs.length - 1; i >= 0; i--) if (orbs[i].dead) orbs.splice(i, 1);
}
function wallImpact(o, imp){
  if (imp > 160) o.sqV -= Math.min(0.5, imp * 0.0007);
}
function dust(x, y, n){
  for (let i = 0; i < Math.min(5, Math.max(2, n | 0)); i++) spawnPart(x + (Math.random() - 0.5) * 14, y, 'rgba(255,244,224,.85)', { speed: 60, life: 0.34, size: 3.4, grav: -20, up: 20 });
}

/* ---------------- 합체 ---------------- */
function doMerge(a, b){
  const tier = a.tier;
  const mx = (a.x * a.r + b.x * b.r) / (a.r + b.r);
  const my = (a.y * a.r + b.y * b.r) / (a.r + b.r);
  const nvx = (a.vx * 0.5 + b.vx * 0.5) * 0.55, nvy = (a.vy * 0.5 + b.vy * 0.5) * 0.55;
  SK.merges++;
  SK.combo = SK.comboT > 0 ? SK.combo + 1 : 1;
  SK.comboT = 1.6;
  SK.maxCombo = Math.max(SK.maxCombo, SK.combo);
  const mult = 1 + Math.min(1.0, (SK.combo - 1) * 0.2);

  if (tier >= MAX_TIER) {
    // 왕관 사자 2마리 합체 → 상자에서 사라짐 (수박 2개 포프 · 대량 보너스)
    const gain = Math.round(DOUBLE_LION_BONUS * mult);
    SK.score += gain;
    burstAt(mx, my, MAX_TIER); burstAt(mx, my, MAX_TIER);
    addRing(mx, my, '#fff3b0', 20, 260, 0.7, 8); addRing(mx, my, '#ffd45e', 10, 180, 0.5, 5);
    addText(mx, my - 28, '더블 라이온! +' + gain, '#ffe033', 30, 1.3);
    addText(mx, my + 14, SK.combo >= 2 ? '콤보 ×' + SK.combo + ' (' + mult.toFixed(1) + '배)' : 'LEGEND!', '#fff', 20, 1.1);
    addTrauma(0.85); SK.flash = 0.55; sfxBoom(); vibrate(46);
    for (let i = 0; i < 26; i++) spawnPart(mx, my, i % 2 ? '#fff3b0' : '#ffd45e', { speed: 360, life: 0.8, size: 6, star: true, up: 90 });
    finishIfGoal(); updateHud(true);
    return;
  }

  const nt = tier + 1; const T = TIERS[nt];
  const n = makeOrb(nt, mx, my, nvx, nvy);
  n.age = 0.5; // 새 구슬은 즉시 위험선 판정에 포함 (단, born 이후 0.4s 안정)
  n.popT = 0.24; n.sq = -0.14; n.sqV = 0.75;
  if (SK.mission && nt === SK.mission.tier) { SK.mission.got++; addText(mx, (my - 70 < 128 ? my + 74 : my - 70), '미션! ' + SK.mission.ko + ' ' + SK.mission.got + '/' + SK.mission.need, '#fff7a0', 22, 1.1); }
  // 상자 경계 보정
  n.x = clamp(n.x, IX0 + n.r, IX1 - n.r); n.y = Math.min(n.y, IFL - n.r);
  SK.orbs.push(n);
  SK.bestTier = Math.max(SK.bestTier, nt);

  const gain = Math.round(T.pts * mult);
  SK.score += gain;
  burstAt(mx, my, nt);
  addText(mx, my - 12, '+' + gain, '#fff7d0', 20 + Math.min(8, nt), 0.9);
  if (SK.combo >= 2) { addText(mx, my - 36, '×' + SK.combo + (SK.combo >= 3 ? ' CHAIN!' : ' COMBO!'), '#ffe033', SK.combo >= 3 ? 28 : 23, 1.0); }
  addTrauma(Math.min(0.55, 0.16 + nt * 0.035));
  SK.shakeT = Math.max(SK.shakeT, 0.12);
  sfxMerge(nt, SK.combo); vibrate(nt >= 5 ? 22 : 10);
  if (nt === 9) addText(mx, my - 58, '북극곰 탄생!', '#bfe4ff', 24, 1.0);
  if (nt === MAX_TIER) { addText(mx, my - 60, '왕관 사자 진화!!', '#ffe033', 28, 1.2); sfxBoom(); addTrauma(0.6); SK.flash = 0.35; vibrate(40); }
  finishIfGoal();
  updateHud(true);
}

/* ---------------- 종료 ---------------- */
function finishIfGoal(){
  if (SK.over || !SK.cfg) return false;
  if (SK.score >= SK.cfg.target || (SK.mission && SK.mission.got >= SK.mission.need)) { win(); return true; }
  return false;
}
function win(){
  if (SK.over) return;
  SK.over = true; SK.won = true;
  const cfg = SK.cfg; const st = SK.stage;
  const missionDone = !!(SK.mission && SK.mission.got >= SK.mission.need);
  const stars = (missionDone && SK.score >= cfg.star2) || SK.score >= cfg.star3 ? 3 : (missionDone || SK.score >= cfg.star2) ? 2 : 1;
  const coins = Math.round(30 + st * 8 + stars * 10 + Math.min(60, Math.floor(SK.score / 40)));
  const res = D.arcadeResult('suika', { win: true, stage: st, stars, coins, xp: 18 + st * 3, score: SK.score, maxCombo: SK.maxCombo });
  SK.result = res; W.arcade.lastResult = res;
  try { Sfx().pdWin && Sfx().pdWin(); } catch (e) {}
  addText(CW / 2, 250, 'STAGE CLEAR!', '#ffe033', 36, 1.4);
  for (let i = 0; i < 30; i++) spawnPart(CW / 2 + (Math.random() - 0.5) * 260, 220 + Math.random() * 160, i % 3 === 0 ? '#ffe033' : i % 3 === 1 ? '#ff8ad0' : '#63d8ff', { speed: 320, life: 1.0, size: 6, star: true, up: 120 });
  const runStage = st;
  SK._endT = setTimeout(() => {
    if (SK.active && SK.stage === runStage && typeof W.onArcadeEnd === 'function') { try { W.onArcadeEnd('suika', res); } catch (e) {} }
  }, 520);
  updateHud(true);
}
function lose(){
  if (SK.over) return;
  SK.over = true; SK.won = false;
  const st = SK.stage;
  const res = D.arcadeResult('suika', { win: false, stage: st, stars: 0, coins: Math.round(8 + st * 2), xp: 8 + st, score: SK.score, maxCombo: SK.maxCombo });
  res.bonus = SK.score >= SK.cfg.target * 0.8 ? '한 끗 차이! 다시 도전하면 충분해요' : null;
  SK.result = res; W.arcade.lastResult = res;
  addText(CW / 2, 250, 'GAME OVER', '#ff7a6a', 36, 1.4);
  addTrauma(0.8); sfxSteady();
  try { Sfx().defeat && Sfx().defeat(); } catch (e) {}
  const runStage = st;
  SK._endT = setTimeout(() => {
    if (SK.active && SK.stage === runStage && typeof W.onArcadeEnd === 'function') { try { W.onArcadeEnd('suika', res); } catch (e) {} }
  }, 560);
  updateHud(true);
}

/* ---------------- HUD (DOM) ---------------- */
function renderChain(){
  const el = $('#suikaChain'); if (!el) return;
  const html = TIERS.map((T, i) => '<span class="sk-node' + (i === MAX_TIER ? ' crown' : '') + '" title="' + T.ko + '"><img src="' + su14Url(T,i) + '" alt="' + T.ko + '"></span>').join('<i class="sk-arrow" aria-hidden="true"><svg class="v162-gl v162-gl-right" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 5.5L16 12l-6.5 6.5"/></svg></i>');
  if (el.getAttribute('data-h') !== html) { el.innerHTML = html; el.setAttribute('data-h', html); }
}
function setTxt(id, v){ const e = $(id); if (e && e.textContent !== String(v)) e.textContent = v; }
function updateHud(force){
  if (!SK.cfg) return;
  setTxt('#suikaStage', 'STAGE ' + SK.stage);
  const ms = $('#v101SuikaMission'); if (ms && SK.mission) { const mt = '🎯 ' + SK.mission.ko + ' ' + Math.min(SK.mission.need, SK.mission.got) + '/' + SK.mission.need + '마리!'; if (ms.textContent !== mt) ms.textContent = mt; ms.classList.toggle('done', SK.mission.got >= SK.mission.need); }
  setTxt('#suikaScore', SK.score);
  setTxt('#suikaGoal', '/ ' + SK.cfg.target);
  const fill = $('#suikaGoalFill'); if (fill) { const pct = clamp(SK.score / SK.cfg.target * 100, 0, 100); const w = pct.toFixed(1) + '%'; if (fill.style.width !== w) fill.style.width = w; fill.classList.toggle('near', pct >= 75); }
  const cb = $('#suikaCombo'); if (cb) { const on = SK.combo >= 2 && SK.comboT > 0 && !SK.over; cb.classList.toggle('on', on); setTxt('#suikaCombo', on ? '콤보 ×' + SK.combo : ''); }
  const st = $('#suikaStars'); if (st) { const s = SK.score >= SK.cfg.star3 ? 3 : SK.score >= SK.cfg.star2 ? 2 : SK.score >= SK.cfg.target ? 1 : 0; if (st.getAttribute('data-s') !== String(s)) { st.setAttribute('data-s', s); st.innerHTML = [0, 1, 2].map(i => '<i class="' + (i < s ? 'on' : '') + '">★</i>').join(''); } }
  const dt = $('#suikaDropInfo'); if (dt) setTxt('#suikaDropInfo', '낙하 ' + SK.drops);
}

/* ---------------- 프레임 업데이트 ---------------- */
W.updateSuika = function(dt){
  if (!SK.active) return;
  dt = clamp(dt || 0.016, 0, 0.05);
  bindCanvas(); ensureImgs();
  SK.t += dt; SK.time += dt;
  updateHud(false);
  // 히트스톱 (30~60ms)
  if (SK.hitstop > 0) { SK.hitstop = Math.max(0, SK.hitstop - dt); }
  else if (!SK.over) {
    if (SK.comboT > 0) { SK.comboT -= dt; if (SK.comboT <= 0) { SK.combo = 0; } }
    if (SK.dropCd > 0) SK.dropCd = Math.max(0, SK.dropCd - dt);
    // 고정 서브스텝 (최대 4)
    const sub = Math.max(1, Math.min(4, Math.ceil(dt / 0.0125)));
    const h = dt / sub;
    for (let s = 0; s < sub; s++) physicsStep(h);
    // 위험선 체류
    let breach = false;
    for (const o of SK.orbs) { if (o.age > 0.55 && o.y - o.r < DANGER_Y) { breach = true; break; } }
    if (breach) {
      SK.dangerT += dt;
      if (SK.dangerT > DANGER_RED && !SK.dangerWarned) { SK.dangerWarned = true; sfxSteady(); }
      if (SK.dangerT >= DANGER_LIMIT) lose();
    } else { SK.dangerT = 0; SK.dangerWarned = false; }
  }
  // 트라우마 감쇠 · 플래시
  SK.trauma = Math.max(0, (SK.trauma || 0) - dt * 1.8);
  SK.flash = Math.max(0, (SK.flash || 0) - dt * 2.6);
  SK.shakeT = Math.max(0, (SK.shakeT || 0) - dt);
  // 파티클 / 링 / 텍스트
  for (const p of SK.parts) {
    if (!p.active) continue;
    p.life -= dt; if (p.life <= 0) { p.active = false; continue; }
    const damp = Math.exp(-p.drag * dt); p.vx *= damp; p.vy = p.vy * damp + p.grav * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
  for (let i = SK.rings.length - 1; i >= 0; i--) { const r = SK.rings[i]; r.life -= dt; if (r.life <= 0) SK.rings.splice(i, 1); }
  for (let i = SK.texts.length - 1; i >= 0; i--) { const tx = SK.texts[i]; tx.life -= dt; tx.y -= 34 * dt; if (tx.life <= 0) SK.texts.splice(i, 1); }
  draw();
};

/* ---------------- 캔버스 동기화 ---------------- */
function syncCanvas(){
  const c = $('#suikaCanvas'); if (!c) { canvasEl = null; return; }
  canvasEl = c;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cw = Math.max(1, Math.round(c.clientWidth * dpr)), ch = Math.max(1, Math.round(c.clientHeight * dpr));
  if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; _dpr = dpr; }
  _cw = c.width; _ch = c.height;
  _scale = Math.min(_cw / CW, _ch / CH);
  _offX = (_cw - _scale * CW) / 2; _offY = (_ch - _scale * CH) / 2;
}
function makeBgPattern(){
  const pc = document.createElement('canvas'); pc.width = 28; pc.height = 28; const x = pc.getContext('2d');
  x.fillStyle = '#fff3dc'; x.fillRect(0, 0, 28, 28);
  x.fillStyle = 'rgba(214,160,90,.20)'; x.beginPath(); x.arc(14, 14, 2.2, 0, TAU); x.fill();
  x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.arc(7, 7, 1.4, 0, TAU); x.fill();
  bgPatCtx = pc;
}
function roundRect(ctx, x, y, w, h, r){
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

/* ---------------- 렌더 ---------------- */
function drawDropCloud(ctx, x, y, r, cd){
  const s = Math.max(0.8, Math.min(1.15, r / 26));
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // 집게 팔 (작은 claw)
  ctx.strokeStyle = '#b07a45'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-10, 6); ctx.quadraticCurveTo(-14, 16, -9, 22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, 6); ctx.quadraticCurveTo(14, 16, 9, 22); ctx.stroke();
  // 구름 몸통
  ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = '#b07a45'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-30, 4); ctx.bezierCurveTo(-40, -18, -14, -26, -4, -16); ctx.bezierCurveTo(2, -30, 30, -26, 26, -8); ctx.bezierCurveTo(42, -4, 38, 12, 26, 10); ctx.bezierCurveTo(20, 18, -20, 18, -30, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
  // 얼굴
  ctx.fillStyle = '#4A3321'; const blink = cd > 0.6 && cd < 0.8;
  if (blink) { ctx.lineWidth = 3; ctx.strokeStyle = '#4A3321'; ctx.beginPath(); ctx.moveTo(-12, -6); ctx.lineTo(-4, -6); ctx.moveTo(4, -6); ctx.lineTo(12, -6); ctx.stroke(); }
  else { ctx.beginPath(); ctx.arc(-8, -6, 3.2, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(8, -6, 3.2, 0, TAU); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,140,150,.55)'; ctx.beginPath(); ctx.arc(-16, 0, 3.4, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(16, 0, 3.4, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#4A3321'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(0, 1, 4, 0.15, Math.PI - 0.15); ctx.stroke();
  ctx.restore();
}
function drawOrb(ctx, o, tier, alpha){
  const T = TIERS[tier];
  const pop = o.popT > 0 ? 1 + 0.44 * Math.sin(Math.PI * (1 - o.popT / 0.24)) : 1;
  const sx = (1 - o.sq * 0.85) * pop, sy = (1 + o.sq * 0.85) * pop;
  const r = tier === (o.tier != null ? o.tier : -1) ? o.r : T.r;
  ctx.save(); ctx.translate(o.x, o.y); ctx.scale(sx, sy);
  if (alpha != null) ctx.globalAlpha = alpha;
  const artImg = SK.imgs[T.key];
  if (artImg && artImg.ready) {
    // v9.9: 전용 광택 오브 PNG (suika-0..10.png) — 베이스 원 없이 그대로 그려 입체감·광택을 살린다
    ctx.beginPath(); ctx.ellipse(0, T.r * 0.9, T.r * 0.7, T.r * 0.19, 0, 0, TAU); ctx.fillStyle = 'rgba(70,40,14,.16)'; ctx.fill();
    if(artImg.newArt){ctx.save();ctx.beginPath();ctx.arc(0,0,r,0,TAU);const fill=ctx.createRadialGradient(-r*.3,-r*.4,r*.12,0,0,r);fill.addColorStop(0,T.light);fill.addColorStop(1,T.dark);ctx.fillStyle=fill;ctx.fill();ctx.clip();const d=r*2.02;ctx.drawImage(artImg.el,-d/2,-d/2,d,d);ctx.restore();ctx.beginPath();ctx.arc(0,0,r-.4,0,TAU);ctx.strokeStyle='rgba(255,255,255,.44)';ctx.lineWidth=1;ctx.stroke();}
    else { const d2=T.r*2.18;ctx.drawImage(artImg.el,-d2/2,-d2/2,d2,d2); }
    if (tier === MAX_TIER) { const tw = 0.5 + 0.5 * Math.sin(SK.t * 6); ctx.strokeStyle = 'rgba(255,224,80,' + (0.45 + tw * 0.4).toFixed(2) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, T.r + 4 + tw * 2, 0, TAU); ctx.stroke(); }
    ctx.restore(); return;
  }
  // 구슬 베이스 (광택 있는 젤리)
  ctx.beginPath(); ctx.arc(0, 0, T.r, 0, TAU);
  const g = ctx.createRadialGradient(-T.r * 0.36, -T.r * 0.42, T.r * 0.08, 0, 0, T.r * 1.06);
  g.addColorStop(0, T.light); g.addColorStop(0.5, T.color); g.addColorStop(1, T.dark);
  ctx.fillStyle = g; ctx.fill();
  // 펫 포트레이트 (3D 스냅샷) — 원 안에 꽉 차게
  const img = SK.imgs[T.key];
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, T.r - 0.5, 0, TAU); ctx.clip();
  if (img && img.ready) { ctx.drawImage(img.el, -T.r * 0.88, -T.r * 0.92, T.r * 1.76, T.r * 1.76); }
  // 구면 음영 (아래쪽 어둡게 + 림 라이트)
  const sh = ctx.createRadialGradient(-T.r * 0.3, -T.r * 0.36, T.r * 0.35, 0, 0, T.r * 1.12);
  sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.68, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(62,32,10,.30)');
  ctx.fillStyle = sh; ctx.fillRect(-T.r, -T.r, T.r * 2, T.r * 2);
  // 유리 글로시 하이라이트
  ctx.beginPath(); ctx.ellipse(-T.r * 0.38, -T.r * 0.5, T.r * 0.36, T.r * 0.19, -0.55, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,.66)'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(T.r * 0.42, T.r * 0.46, T.r * 0.2, T.r * 0.09, -0.6, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,.26)'; ctx.fill();
  ctx.restore();
  // 테두리 링
  ctx.lineWidth = Math.max(2, T.r * 0.06); ctx.strokeStyle = 'rgba(70,42,20,.58)'; ctx.beginPath(); ctx.arc(0, 0, T.r, 0, TAU); ctx.stroke();
  ctx.lineWidth = Math.max(1.2, T.r * 0.032); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(0, 0, T.r - ctx.lineWidth * 0.5 - 1.5, -2.5, -1.05); ctx.stroke();
  if (tier === MAX_TIER) { // 왕관 사자 반짝임
    const tw = 0.5 + 0.5 * Math.sin(SK.t * 6);
    ctx.strokeStyle = 'rgba(255,224,80,' + (0.45 + tw * 0.4).toFixed(2) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, T.r + 4 + tw * 2, 0, TAU); ctx.stroke();
  }
  ctx.restore();
}

function draw(){
  const c = canvasEl; if (!c) return;
  ctx2: { const cc = c.getBoundingClientRect(); if (!cc.width || !cc.height) return; }
  syncIfNeeded(c);
  const ctx = c.getContext('2d');
  if (!ctx) return;
  // 배경 (전체 캔버스)
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (SK.bgImg && SK.bgImg.ready) {
    const bim = SK.bgImg.el; const ir = bim.naturalWidth / Math.max(1, bim.naturalHeight), cr = _cw / Math.max(1, _ch); let dw = _cw, dh = _ch;
    if (ir > cr) { dw = _ch * ir; } else { dh = _cw / ir; }
    ctx.drawImage(bim, (_cw - dw) / 2, (_ch - dh) / 2, dw, dh);
  } else { if (!bgPat) makeBgPattern(); bgPat = ctx.createPattern(bgPatCtx, 'repeat'); ctx.fillStyle = bgPat; ctx.fillRect(0, 0, _cw, _ch); }
  ctx.setTransform(_scale, 0, 0, _scale, _offX, _offY);
  // 화면 흔들림 (트라우마 제곱 · 최대 8px)
  const tr = (SK.trauma || 0) * (SK.trauma || 0);
  const shx = tr * 8 * Math.sin(SK.t * 61), shy = tr * 8 * Math.cos(SK.t * 53);
  ctx.save(); ctx.translate(shx, shy);

  /* ---- 상자 뒤판 (따뜻한 나무 프레임 + 유리) ---- */
  // 프레임 그림자
  ctx.save(); ctx.shadowColor = 'rgba(84,46,14,.38)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 10;
  roundRect(ctx, 8, 86, CW - 16, 500, 30);
  const wood = ctx.createLinearGradient(0, 86, 0, 586);
  wood.addColorStop(0, '#e0a565'); wood.addColorStop(0.45, '#c48246'); wood.addColorStop(1, '#96562a');
  ctx.fillStyle = wood; ctx.fill();
  ctx.restore();
  // 나무 결
  ctx.save(); roundRect(ctx, 8, 86, CW - 16, 500, 30); ctx.clip();
  ctx.strokeStyle = 'rgba(120,66,24,.22)'; ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) { const y = 96 + i * 72; ctx.beginPath(); ctx.moveTo(8, y); ctx.bezierCurveTo(120, y + 8, 290, y - 8, CW - 8, y + 3); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,228,186,.30)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(14, 104); ctx.bezierCurveTo(130, 96, 280, 112, CW - 14, 100); ctx.stroke();
  ctx.restore();
  // 안쪽 베벨
  roundRect(ctx, 22, 98, CW - 44, 476, 22); ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,232,196,.40)'; ctx.stroke();
  roundRect(ctx, 30, 102, CW - 60, 470, 18); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(74,40,12,.45)'; ctx.stroke();

  // 유리 내부
  ctx.save(); roundRect(ctx, IX0, ITOP, IX1 - IX0, IFL - ITOP, 14); ctx.clip();
  const inner = ctx.createLinearGradient(0, ITOP, 0, IFL);
  inner.addColorStop(0, 'rgba(255,253,248,0.94)'); inner.addColorStop(0.55, 'rgba(255,248,232,0.9)'); inner.addColorStop(1, 'rgba(255,238,200,0.92)');
  ctx.fillStyle = inner; ctx.fillRect(IX0, ITOP, IX1 - IX0, IFL - ITOP);
  // 내부 벽 판자 결
  ctx.strokeStyle = 'rgba(190,130,70,.16)'; ctx.lineWidth = 2;
  for (let i = 1; i < 6; i++) { const y = ITOP + i * 78; ctx.beginPath(); ctx.moveTo(IX0, y); ctx.lineTo(IX1, y); ctx.stroke(); }
  // 바닥 그림자
  const fl = ctx.createLinearGradient(0, IFL - 46, 0, IFL);
  fl.addColorStop(0, 'rgba(160,96,36,0)'); fl.addColorStop(1, 'rgba(160,96,36,.24)');
  ctx.fillStyle = fl; ctx.fillRect(IX0, IFL - 46, IX1 - IX0, 46);

  // 위험선 (점선)
  const dz = SK.dangerT || 0;
  const isRed = dz > DANGER_RED;
  ctx.save();
  ctx.setLineDash([9, 7]); ctx.lineDashOffset = -(SK.t * (isRed ? 46 : 12)) % 16;
  ctx.lineWidth = isRed ? 3.4 : 2.4;
  ctx.strokeStyle = isRed ? 'rgba(255,59,48,' + (0.75 + 0.25 * Math.sin(SK.t * 16)).toFixed(2) + ')' : 'rgba(224,90,58,.55)';
  if (isRed) { ctx.shadowColor = '#ff3b30'; ctx.shadowBlur = 10; }
  ctx.beginPath(); ctx.moveTo(IX0 + 6, DANGER_Y); ctx.lineTo(IX1 - 6, DANGER_Y); ctx.stroke();
  ctx.restore();
  if (isRed) {
    ctx.save(); ctx.font = '700 17px Jalnan, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
    ctx.lineWidth = 4; ctx.strokeStyle = '#fff3dc'; ctx.strokeText('위험!', IX1 - 10, DANGER_Y - 3); ctx.fillStyle = '#ff3b30'; ctx.fillText('위험!', IX1 - 10, DANGER_Y - 3);
    // 남은 시간 게이지
    const left = clamp(1 - dz / DANGER_LIMIT, 0, 1);
    ctx.fillStyle = 'rgba(255,59,48,.22)'; roundRect(ctx, IX1 - 96, DANGER_Y + 5, 86, 8, 4); ctx.fill();
    ctx.fillStyle = '#ff3b30'; roundRect(ctx, IX1 - 96, DANGER_Y + 5, 86 * left, 8, 4); ctx.fill();
    ctx.restore();
  }

  // 구슬들
  for (const o of SK.orbs) drawOrb(ctx, o, o.tier);

  // 유리 글로시 반사 (구슬 위 살짝)
  ctx.save();
  ctx.globalAlpha = 0.10; ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(IX0 + 26, ITOP); ctx.lineTo(IX0 + 76, ITOP); ctx.lineTo(IX0 + 12, IFL); ctx.lineTo(IX0 - 38, IFL); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(IX0 + 104, ITOP); ctx.lineTo(IX0 + 122, ITOP); ctx.lineTo(IX0 + 58, IFL); ctx.lineTo(IX0 + 40, IFL); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore(); // 유리 클립 끝

  // 유리 테두리 하이라이트 (프레임 안쪽)
  roundRect(ctx, IX0 - 1, ITOP - 1, IX1 - IX0 + 2, IFL - ITOP + 2, 14); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.stroke();

  /* ---- 현재 드롭 구슬 + 가이드 ---- */
  if (!SK.over && SK.current) {
    const T = TIERS[SK.current.tier];
    const bob = Math.sin(SK.t * 3.2) * 2.4;
    const ax = clamp(SK.aimX, IX0 + T.r + 3, IX1 - T.r - 3);
    // 가이드 점선
    ctx.save(); ctx.globalAlpha = 0.34; ctx.setLineDash([4, 8]); ctx.lineWidth = 2.5; ctx.strokeStyle = '#c48246';
    ctx.beginPath(); ctx.moveTo(ax, DROP_Y + T.r + 4 + bob); ctx.lineTo(ax, IFL - 8); ctx.stroke(); ctx.restore();
    // 착지 예상 마커
    ctx.save(); ctx.globalAlpha = 0.30; ctx.strokeStyle = '#c48246'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(ax, IFL - 5, T.r * 0.9, T.r * 0.24, 0, 0, TAU); ctx.stroke(); ctx.restore();
    // v10.1: 구름 집게 마스코트 (머리 위에서 현재 구슬을 살짝 잡고 있음)
    drawDropCloud(ctx, ax, DROP_Y + bob - T.r - 14, T.r, SK.dropCd > 0 ? clamp(SK.dropCd / DROP_CD, 0, 1) : 0);
    // 현재 구슬
    const cur = { x: ax, y: DROP_Y + bob, r: T.r, tier: SK.current.tier, sq: 0, popT: 0 };
    drawOrb(ctx, cur, SK.current.tier);
    // 드롭 쿨다운 링
    if (SK.dropCd > 0) {
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(ax, DROP_Y + bob, T.r + 6, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - SK.dropCd / DROP_CD)); ctx.stroke(); ctx.restore();
    }
    // 다음 구슬 버블 (미리보기)
    const nx = 386, ny = 46, nr = 27;
    ctx.save();
    ctx.shadowColor = 'rgba(84,46,14,.35)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
    ctx.beginPath(); ctx.arc(nx, ny, nr, 0, TAU); ctx.fillStyle = '#fffaf0'; ctx.fill();
    ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.arc(nx, ny, nr - 3, 0, TAU); ctx.clip();
    const nT = TIERS[SK.next.tier]; const nimg = SK.imgs[nT.key];
    ctx.fillStyle = nT.light; ctx.fillRect(nx - nr, ny - nr, nr * 2, nr * 2);
    if (nimg && nimg.ready) ctx.drawImage(nimg.el, nx - nr * 0.86, ny - nr * 0.9, nr * 1.72, nr * 1.72);
    ctx.restore();
    ctx.lineWidth = 3.4; ctx.strokeStyle = '#c48246'; ctx.beginPath(); ctx.arc(nx, ny, nr, 0, TAU); ctx.stroke();
    ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(nx, ny, nr - 2.4, -2.4, -1.1); ctx.stroke();
    ctx.save(); ctx.font = '700 14px Jalnan, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = '#fff3dc'; ctx.strokeText('다음', nx, 11); ctx.fillStyle = '#8a5222'; ctx.fillText('다음', nx, 11);
    ctx.restore();
  }

  /* ---- 합체 VFX: 가산 버스트 + 링 + 플로팅 텍스트 ---- */
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const p of SK.parts) {
    if (!p.active) continue;
    const u = p.life / p.max; const a = Math.max(0, Math.min(1, u * 1.4));
    ctx.globalAlpha = a; ctx.fillStyle = p.color;
    if (p.star) {
      const s = p.size * (0.7 + u * 0.8); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate((1 - u) * 3);
      ctx.beginPath(); for (let k = 0; k < 4; k++) { const ang = k * Math.PI / 2; const rr = k % 2 === 0 ? s * 1.8 : s * 0.62; ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); ctx.lineTo(Math.cos(ang + Math.PI / 4) * s * 0.5, Math.sin(ang + Math.PI / 4) * s * 0.5); } ctx.closePath(); ctx.fill(); ctx.restore();
    } else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.5 + u * 0.6), 0, TAU); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
  for (const r of SK.rings) {
    const u = 1 - r.life / r.max; const rad = r.r0 + (r.r1 - r.r0) * (1 - (1 - u) * (1 - u));
    ctx.globalAlpha = Math.max(0, 1 - u); ctx.strokeStyle = r.color; ctx.lineWidth = Math.max(1, r.width * (1 - u * 0.6));
    ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, TAU); ctx.stroke();
  }
  ctx.restore();

  // 플로팅 스코어 텍스트
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const t of SK.texts) {
    const u = t.life / t.max; const a = Math.max(0, Math.min(1, u * 2.2)); const pop = 1 + 0.25 * Math.max(0, 1 - (1 - u) * 6);
    ctx.globalAlpha = a; ctx.font = '800 ' + Math.round(t.size * pop) + 'px Jalnan, sans-serif';
    ctx.lineWidth = Math.max(4, t.size * 0.24); ctx.strokeStyle = '#3a1f0c'; ctx.lineJoin = 'round'; ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.color; ctx.fillText(t.text, t.x, t.y);
  }
  ctx.restore();

  ctx.restore(); // 화면 흔들림 끝

  // 붉은 플래시 (위험/라이온)
  if (SK.flash > 0.01) {
    ctx.save(); ctx.globalAlpha = Math.min(0.45, SK.flash); ctx.fillStyle = '#ff5a3c'; ctx.fillRect(0, 0, CW, CH); ctx.restore();
  }
}

function syncIfNeeded(c){
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cw = Math.max(1, Math.round(c.clientWidth * dpr)), ch = Math.max(1, Math.round(c.clientHeight * dpr));
  if (c.width !== cw || c.height !== ch || _cw !== cw || _ch !== ch) {
    c.width = cw; c.height = ch; _dpr = dpr; _cw = cw; _ch = ch;
    _scale = Math.min(_cw / CW, _ch / CH); _offX = (_cw - _scale * CW) / 2; _offY = (_ch - _scale * CH) / 2;
  }
}

/* ---------------- 검증용 상태 · 디버그 ---------------- */
W.suikaHud = function(){
  if (!SK.active && !SK.cfg) return null;
  return { stage: SK.stage, score: SK.score, target: SK.cfg ? SK.cfg.target : 0, combo: SK.combo, maxCombo: SK.maxCombo, drops: SK.drops, merges: SK.merges, over: SK.over, won: SK.won, dangerT: +(SK.dangerT || 0).toFixed(2) };
};
W.suikaState = function(){
  return {
    active: !!SK.active, stage: SK.stage, target: SK.cfg ? SK.cfg.target : 0, star2: SK.cfg ? SK.cfg.star2 : 0, star3: SK.cfg ? SK.cfg.star3 : 0,
    score: SK.score, combo: SK.combo, maxCombo: SK.maxCombo, drops: SK.drops, merges: SK.merges, bestTier: SK.bestTier,
    over: !!SK.over, won: !!SK.won, dangerT: +(SK.dangerT || 0).toFixed(2), dropCd: +(SK.dropCd || 0).toFixed(2),
    current: SK.current ? SK.current.tier : -1, next: SK.next ? SK.next.tier : -1, aimX: Math.round(SK.aimX),
    orbs: SK.orbs.map(o => ({ tier: o.tier, x: Math.round(o.x), y: Math.round(o.y), r: o.r, vx: Math.round(o.vx), vy: Math.round(o.vy), age: +o.age.toFixed(2) })),
    mission: SK.mission ? { tier: SK.mission.tier, ko: SK.mission.ko, need: SK.mission.need, got: SK.mission.got } : null, box: { ix0: IX0, ix1: IX1 },
    result: SK.result || null, time: +(SK.time || 0).toFixed(1),
    canvas: canvasEl ? { w: canvasEl.width, h: canvasEl.height, cw: canvasEl.clientWidth, ch: canvasEl.clientHeight } : null
  };
};
W.suikaDebug = {
  spawn(tier, x, y, vx, vy){ if (!SK.active) return null; const o = makeOrb(clamp(tier, 0, MAX_TIER), x, y, vx || 0, vy || 0); o.age = 1.0; SK.orbs.push(o); return SK.orbs.length - 1; },
  clear(){ SK.orbs = []; return 0; },
  setScore(v){ SK.score = Math.max(0, v || 0); finishIfGoal(); updateHud(true); return SK.score; },
  setAim(x){ SK.aimX = clampAimX(x); return SK.aimX; },
  forceDropCd(v){ SK.dropCd = v || 0; return SK.dropCd; },
  lastOrb(){ const o = SK.orbs[SK.orbs.length - 1]; return o ? { tier: o.tier, x: o.x, y: o.y, r: o.r } : null; }
};

})(window.CPL);

;

/* ─── [3/9] petland-mole.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.5 — 오락실 신작 「펫 두더지 팡!」 (Whac-A-Mole fever arcade standard)
   3×3 / 3×4 3D 두더지 굴 · 텔레그래프 흔들림 · 해골/황금 팡팡 펫/폭탄 해골 · 망치 강타 VFX · 피버 콤보 바(×2/×3) · 30단계 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const $ = (s) => document.querySelector(s);
const Sfx = () => window.GameAudio || {};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const FEVER_FULL = 16;         // 참고: bobob — 노멀 1칸, 황금 3칸(여기선 2칸), 16~20칸이면 피버
const FEVER_TIME = 6;          // 피버 6초 (점수 ×2 · 폭탄 등장 중단)
const HEARTS = 3;
const BASE_PTS = { skel: 10, gold: 30, bomb: 0 };
const GOLD_KEYS = ['chick', 'bee', 'cat', 'dog', 'bunny', 'fox', 'panda', 'koala', 'penguin', 'hamster'];

/* ---------------- 상태 ---------------- */
const ML = W.arcade.ml = W.arcade.ml || { active: false };
ML.holes = []; ML.fx = null;
let _boardBound = null;

function vibrate(ms){ try { if (D.game.settings.vibration !== false && navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }
function fmt(sec){ sec = Math.max(0, sec); const m = Math.floor(sec / 60), s = Math.floor(sec % 60); return m + ':' + String(s).padStart(2, '0'); }
function petPortrait(){ const keys = GOLD_KEYS.filter(k => D.PETS && D.PETS[k]); const k = keys[(Math.random() * keys.length) | 0] || 'chick'; return W.portrait ? W.portrait(k) : ''; }
/* v9.9 (#42026): 두더지 팡! 코믹 아트 팩 — mole-hole / mole-skel / mole-skel-hit / mole-gold-pet / mole-bomb / mole-mallet (220px PNG) */
const MGQ = (function(){ try { const b = (D.V96 && D.V96.MG_BASE) || ''; const q = b.indexOf('?'); return q >= 0 ? b.slice(q) : '?v=37'; } catch (e) { return '?v=37'; } })();
const MG = (n) => 'assets/minigames/' + n + MGQ;
const HIT_WORDS = ['아야!', '으악!', '으앙~', '헤헤!', '따끔!'];

/* ---------------- SVG 크리처 ---------------- */
const SVG_SKEL = '<svg viewBox="0 0 80 92" aria-hidden="true">' +
  '<ellipse cx="40" cy="86" rx="24" ry="5" fill="rgba(0,0,0,.22)"/>' +
  '<path d="M18 44c0-16 10-28 22-28s22 12 22 28c0 9-3 15-8 19v8c0 4-4 7-9 7H35c-5 0-9-3-9-7v-8c-5-4-8-10-8-19z" fill="#f4eedd" stroke="#3a2a1c" stroke-width="3.4" stroke-linejoin="round"/>' +
  '<path d="M24 34l12 2-12 5zM56 34l-12 2 12 5z" fill="#3a2a1c"/>' +
  '<circle cx="31" cy="46" r="6.2" fill="#2a1c12"/><circle cx="49" cy="46" r="6.2" fill="#2a1c12"/>' +
  '<circle cx="32.6" cy="44.2" r="1.8" fill="#ffd45e"/><circle cx="50.6" cy="44.2" r="1.8" fill="#ffd45e"/>' +
  '<path d="M34 61h12M40 57v7M31 70l4 4 5-4 5 4 4-4" fill="none" stroke="#3a2a1c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<path d="M20 20c4-6 10-9 20-9s16 3 20 9" fill="none" stroke="#c98a3a" stroke-width="5" stroke-linecap="round"/>' +
  '</svg>';
const SVG_BOMB = '<svg viewBox="0 0 80 92" aria-hidden="true">' +
  '<ellipse cx="40" cy="86" rx="24" ry="5" fill="rgba(0,0,0,.22)"/>' +
  '<path d="M20 42c0-15 9-26 20-26s20 11 20 26c0 11-5 18-11 22H31c-6-4-11-11-11-22z" fill="#3a2f4a" stroke="#160f20" stroke-width="3.4" stroke-linejoin="round"/>' +
  '<path d="M28 34l11 3-11 4zM52 34l-11 3 11 4z" fill="#ff5a3c"/>' +
  '<circle cx="31" cy="46" r="5.6" fill="#160f20"/><circle cx="49" cy="46" r="5.6" fill="#160f20"/>' +
  '<circle cx="32.4" cy="45" r="2.1" fill="#ff5a3c"/><circle cx="50.4" cy="45" r="2.1" fill="#ff5a3c"/>' +
  '<path d="M32 66h16M35 66v5M40 66v6M45 66v5" fill="none" stroke="#c9b8e0" stroke-width="3" stroke-linecap="round"/>' +
  '<path d="M40 17c2-7 8-9 13-8" fill="none" stroke="#8a6a3a" stroke-width="4" stroke-linecap="round"/>' +
  '<circle cx="55" cy="9" r="5" fill="#ffe033" stroke="#ff5a3c" stroke-width="2.4"/><circle cx="55" cy="9" r="9" fill="rgba(255,200,60,.35)"/>' +
  '</svg>';
const SVG_MALLET = '<svg viewBox="0 0 64 64" aria-hidden="true"><g transform="rotate(-32 32 32)"><rect x="12" y="6" width="32" height="20" rx="6" fill="#d79a5b" stroke="#3a2210" stroke-width="3.4"/><rect x="12" y="6" width="32" height="7" rx="3" fill="#f0c08a"/><rect x="42" y="11" width="8" height="12" rx="2.5" fill="#ffd45e" stroke="#3a2210" stroke-width="3"/><rect x="25" y="25" width="7" height="34" rx="3.2" fill="#b9773c" stroke="#3a2210" stroke-width="3.2"/></g></svg>';
const SVG_STAR = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 3l5.6 13.4L44 18l-11 9.6L36.4 43 24 35.4 11.6 43 15 27.6 4 18l14.4-1.6z" fill="#ffe033" stroke="#3a2210" stroke-width="3" stroke-linejoin="round"/></svg>';

/* ---------------- 보드 빌드 ---------------- */
function buildBoard(){
  const board = $('#moleBoard'); if (!board) return;
  if (_boardBound === board && ML.boardStage === ML.stage) return;
  _boardBound = board; ML.boardStage = ML.stage;
  const cfg = ML.cfg; board.style.setProperty('--cols', cfg.cols || 3);
  board.className = 'mk-board' + (cfg.holes === 12 ? ' n12' : ' n9');
  let html = '';
  for (let i = 0; i < cfg.holes; i++) {
    html += '<button type="button" class="mole-hole" data-hole="' + i + '" aria-label="두더지 굴 ' + (i + 1) + '">' +
      '<img class="mole-burrow" src="' + MG('mole-hole.png') + '" alt="" draggable="false">' +
      '<span class="mole-window">' +
        '<span class="mole-crit skel"><img class="mk-skel-img" src="' + MG('mole-skel.png') + '" alt="" draggable="false"><img class="mk-bonk-img" src="' + MG('mole-skel-hit.png') + '" alt="" draggable="false"></span>' +
        '<span class="mole-crit bomb"><img src="' + MG('mole-bomb.png') + '" alt="" draggable="false"></span>' +
      '</span>' +
      '<img class="mole-lipimg" src="' + MG('mole-hole.png') + '" alt="" draggable="false">' +
      '<span class="mole-crumb c1"></span><span class="mole-crumb c2"></span><span class="mole-crumb c3"></span>' +
      '</button>';
  }
  board.innerHTML = html;
  ML.holeEls = Array.from(board.querySelectorAll('.mole-hole'));
  ML.holeEls.forEach((el, i) => {
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); W.moleTap(i); });
  });
  if (!ML.fx) { ML.fx = $('#moleFx'); }
}
function setHoleClass(i, cls, type){
  const el = ML.holeEls && ML.holeEls[i]; if (!el) return;
  el.classList.remove('tele', 'up', 'down', 'type-skel', 'type-gold', 'type-bomb', 'bonked');
  if (cls) el.classList.add(cls);
  if (type) el.classList.add('type-' + type);
  if (type === 'gold') {
    const w = el.querySelector('.mole-window');
    if (w && !w.querySelector('.mole-crit.gold')) {
      const g = document.createElement('span'); g.className = 'mole-crit gold';
      g.innerHTML = '<img src="' + MG('mole-gold-pet.png') + '" alt="황금 팡팡 펫" draggable="false"><i class="gold-ring"></i>';
      w.appendChild(g);
    }
  }
}

/* ---------------- VFX ---------------- */
/* v9.9: 코믹 피격 반응 — 말풍선(아야!/으악!/으앙~/헤헤!/따끔!) + FX.boom 퍼프 + 별 */
function comicHit(i, kind){
  const fx = ML.fx; const c = holeCenter(i); if (!fx || !c) return;
  const b = document.createElement('span'); b.className = 'mk-say ' + (kind || 'hit'); b.textContent = HIT_WORDS[(Math.random() * HIT_WORDS.length) | 0];
  b.style.left = c.x + 'px'; b.style.top = (c.y - c.h * 0.30) + 'px'; fx.appendChild(b);
  setTimeout(() => { try { b.remove(); } catch (e) {} }, 820);
  try { const FXb = D.FX || window.FX; const fr = fx.getBoundingClientRect(); if (FXb && FXb.boom) FXb.boom({ x: fr.left + c.x, y: fr.top + c.y - 8, intensity: kind === 'gold' ? 1.3 : kind === 'bomb' ? 0.9 : 1.05, color: kind === 'gold' ? '#FFD75E' : '#FFF3C4', kind: 'star', sound: false, haptic: false, shake: false, spread: 0.7 }); } catch (e) {}
  /* v10.1(36478): 밝은 충격파 링 + 별 버스트 + Jalnan 아야!/+점수 팝 */
  try {
    const ring = document.createElement('i'); ring.className = 'mk-ring ' + (kind || 'hit'); ring.style.left = c.x + 'px'; ring.style.top = c.y + 'px'; fx.appendChild(ring); setTimeout(() => { try { ring.remove(); } catch (e) {} }, 420);
    for (let k = 0; k < 6; k++) { const st = document.createElement('i'); st.className = 'mk-star' + (kind === 'gold' ? ' gold' : ''); st.style.left = (c.x + (Math.random() - 0.5) * 30) + 'px'; st.style.top = (c.y + 6) + 'px'; st.style.setProperty('--dx', ((Math.random() - 0.5) * 90).toFixed(0) + 'px'); st.style.setProperty('--dy', (-30 - Math.random() * 60).toFixed(0) + 'px'); fx.appendChild(st); setTimeout(() => { try { st.remove(); } catch (e) {} }, 520); }
  } catch (e) {}
}
/* v10.8(#45692): 빈 굴 헛스윙 — 먼지 퍼프 + '헛!' 팝 + boing */
function fxWhiff(i){
  const fx = ML.fx; const c = holeCenter(i); if (!fx || !c) return;
  ML.whiffs = (ML.whiffs || 0) + 1;
  try {
    const w = document.createElement('span'); w.className = 'mk-pop scare'; w.textContent = '헛!'; w.style.left = c.x + 'px'; w.style.top = (c.y - 10) + 'px'; fx.appendChild(w); setTimeout(() => { try { w.remove(); } catch (e) {} }, 640);
    const d = document.createElement('i'); d.className = 'mk-dust'; d.style.left = c.x + 'px'; d.style.top = (c.y + 10) + 'px'; fx.appendChild(d); setTimeout(() => { try { d.remove(); } catch (e) {} }, 440);
  } catch (e) {}
  try { Sfx().moleWhiff && Sfx().moleWhiff(); } catch (e) {}
  try { ML.holeEls && ML.holeEls[i] && ML.holeEls[i].classList.add('whiff'); setTimeout(() => { try { ML.holeEls[i].classList.remove('whiff'); } catch (e) {} }, 200); } catch (e) {}
}
function holeCenter(i){
  const el = ML.holeEls && ML.holeEls[i]; const fx = ML.fx; if (!el || !fx) return null;
  const b = el.getBoundingClientRect(), f = fx.getBoundingClientRect();
  return { x: b.left - f.left + b.width / 2, y: b.top - f.top + b.height * 0.42, w: b.width, h: b.height };
}
function fxBurst(i, kind, pts){
  const fx = ML.fx; const c = holeCenter(i); if (!fx || !c) return;
  // 망치 강타 (v10.1: 104px 스냅 스윙)
  let m = fx.querySelector('.mk-mallet'); if (!m) { m = document.createElement('div'); m.className = 'mk-mallet'; fx.appendChild(m); }
  m.style.left = c.x + 'px'; m.style.top = c.y + 'px'; m.innerHTML = '<img class="mk-mallet-img" src="' + MG('mole-mallet.png') + '" alt="" draggable="false">';
  m.classList.remove('swing'); void m.offsetWidth; m.classList.add('swing');
  // 별 충격
  const b = document.createElement('i'); b.className = 'mk-burst ' + kind;
  b.style.left = c.x + 'px'; b.style.top = c.y + 'px'; b.innerHTML = SVG_STAR;
  fx.appendChild(b); setTimeout(() => { try { b.remove(); } catch (e) {} }, 460);
  // 점수 팝
  if (pts != null) {
    const p = document.createElement('span'); p.className = 'mk-pop ' + kind; p.textContent = pts;
    p.style.left = c.x + 'px'; p.style.top = (c.y - 18) + 'px'; fx.appendChild(p);
    setTimeout(() => { try { p.remove(); } catch (e) {} }, 760);
  }
}
function fxBanner(text, cls){
  const fx = ML.fx; if (!fx) return;
  const old = fx.querySelector('.mk-banner'); if (old) try { old.remove(); } catch (e) {}
  const b = document.createElement('div'); b.className = 'mk-banner ' + (cls || ''); b.textContent = text; fx.appendChild(b);
  setTimeout(() => { try { b.remove(); } catch (e) {} }, 780);
}
function fxFlash(kind){
  const fx = ML.fx; if (!fx) return;
  const f = document.createElement('i'); f.className = 'mk-flash ' + kind; fx.appendChild(f);
  setTimeout(() => { try { f.remove(); } catch (e) {} }, 260);
}

/* ---------------- 시작 / 정지 ---------------- */
W.startMole = function(stage){
  stage = clamp(Math.round(stage || 1), 1, 30);
  const cfg = D.moleStage(stage);
  ML.active = true; ML.stage = stage; ML.cfg = cfg;
  ML.score = 0; ML.target = cfg.target; ML.time = 0; ML.duration = cfg.duration;
  ML.hearts = HEARTS; ML.combo = 0; ML.maxCombo = 0; ML.fever = 0; ML.feverT = 0;
  ML.hits = 0; ML.misses = 0; ML.bombs = 0; ML.over = false; ML.won = false; ML.result = null;
  ML.spawnT = 0.22; ML.shake = 0; ML.hitstop = 0; ML.perfects = 0; ML.feverCount = 0;
  ML.holes = [];
  for (let i = 0; i < cfg.holes; i++) ML.holes.push({ state: 'idle', type: null, t: 0, upDur: 0, hit: false });
  ML.fx = $('#moleFx');
  if (ML.fx) { ML.fx.innerHTML = ''; }
  buildBoard();
  ML.holeEls && ML.holeEls.forEach((el) => { el.classList.remove('tele', 'up', 'down', 'type-skel', 'type-gold', 'type-bomb', 'bonked'); });
  const st = $('#moleStageWrap'); if (st) st.classList.remove('fever', 'shake');
  updateHud(true);
  try { Sfx().annStart && Sfx().annStart(); } catch (e) {}
  return { ok: true, stage, target: cfg.target, holes: cfg.holes, duration: cfg.duration };
};
W.stopMole = function(){
  ML.active = false;
  if (ML.fx) ML.fx.innerHTML = '';
  const st = $('#moleStageWrap'); if (st) st.classList.remove('fever', 'shake');
  ML.holeEls && ML.holeEls.forEach((el) => el.classList.remove('tele', 'up', 'down', 'type-skel', 'type-gold', 'type-bomb', 'bonked'));
};
W.moleUiSync = function(){ buildBoard(); updateHud(true); };

/* ---------------- 입력 (탭) ---------------- */
W.moleTap = function(i){
  if (!ML.active || ML.over) return { ok: false };
  const h = ML.holes[i]; if (!h) return { ok: false };
  if (h.state === 'tele') {
    // 아직 올라오기 전에 치면 겁먹고 도망 → 콤보 초기화 (해는 없음)
    h.state = 'down'; h.t = 0; h.hit = true; resetCombo();
    setHoleClass(i, 'down', h.type);
    fxBurst(i, 'scare', null);
    try { Sfx().moleScare && Sfx().moleScare(); } catch (e) {}
    updateHud(true);
    return { ok: true, result: 'scare', combo: ML.combo };
  }
  if (h.state !== 'up' || h.hit) {
    /* v10.8(#45692): 빈 굴 헛스윙 피드백 — 헛! + 먼지 퍼프 + boing (연타 중 과다 재생 방지 0.16s) */
    const now = performance.now(); if (!h._whiffAt || now - h._whiffAt > 160) { h._whiffAt = now; fxWhiff(i); }
    return { ok: false, result: 'empty', whiff: true };
  }
  h.hit = true;
  const reaction = h.t;
  if (h.type === 'bomb') {
    ML.hearts = Math.max(0, ML.hearts - 1); ML.bombs++;
    ML.score = Math.max(0, ML.score - 20);
    resetCombo(); ML.fever = 0; ML.feverT = 0;
    const st = $('#moleStageWrap'); if (st) { st.classList.remove('fever'); }
    h.state = 'down'; h.t = 0; setHoleClass(i, 'down', 'bomb'); ML.holeEls[i].classList.add('bonked');
    fxBurst(i, 'bomb', -20); comicHit(i, 'bomb'); fxFlash('bad'); fxBanner('폭탄! 콤보 리셋', 'bad');
    ML.shake = 0.4; ML.hitstop = 0.06;
    try { Sfx().moleBomb && Sfx().moleBomb(); } catch (e) {}
    vibrate(46);
    updateHud(true);
    if (ML.hearts <= 0) { finish(false, 'heart'); }
    return { ok: true, result: 'bomb', hearts: ML.hearts, score: ML.score };
  }
  // 해골 / 황금 팡팡 펫
  ML.combo++; ML.maxCombo = Math.max(ML.maxCombo, ML.combo);
  const mult = ML.combo >= 10 ? 3 : ML.combo >= 5 ? 2 : 1;
  let pts = BASE_PTS[h.type] * mult * (ML.feverT > 0 ? 2 : 1);
  if (h.type === 'gold' && reaction < 0.22) { pts += 5; ML.perfects++; }
  if (reaction < 0.14) { pts += 5; ML.perfects++; }
  ML.score += pts; ML.hits++;
  if (h.type === 'gold') { ML.fever = Math.min(FEVER_FULL, ML.fever + 2); } else if (ML.feverT <= 0) ML.fever = Math.min(FEVER_FULL, ML.fever + 1);
  if (ML.fever >= FEVER_FULL && ML.feverT <= 0) {
    ML.feverT = FEVER_TIME; ML.fever = 0; ML.feverCount++;
    fxBanner('FEVER!! ×2 점수!', 'fever'); fxFlash('gold');
    const st = $('#moleStageWrap'); if (st) st.classList.add('fever');
    try { Sfx().moleFever && Sfx().moleFever(); } catch (e) {}
    vibrate(26);
  }
  h.state = 'down'; h.t = 0; setHoleClass(i, 'down', h.type); ML.holeEls[i].classList.add('bonked');
  if (ML.combo === 5) fxBanner('콤보 ×2!', 'good');
  if (ML.combo === 10) fxBanner('콤보 ×3!', 'hot');
  const burn = ML.combo >= 10 ? 'hot' : h.type === 'gold' ? 'gold' : '';
  fxBurst(i, burn || 'hit', '+' + pts);
  comicHit(i, h.type === 'gold' ? 'gold' : (burn === 'hot' ? 'hot' : 'hit'));
  ML.hitstop = 0.03;
  try { Sfx().moleBonk && Sfx().moleBonk(h.type === 'gold', ML.combo); } catch (e) {}
  if (ML.combo >= 2) { try { const A = window.GameAudio || {}; if (A.gemChime) A.gemChime(ML.combo); else if (A.coin) A.coin(); } catch (e) {} } /* v10.1: 콤보 상승 차임 */
  vibrate(h.type === 'gold' ? 20 : 10);
  updateHud(true);
  if (ML.score >= ML.target) finish(true, 'goal');
  return { ok: true, result: h.type, pts, combo: ML.combo, mult, score: ML.score };
};
function resetCombo(){ if (ML.combo >= 5) fxBanner('콤보 끊김!', 'bad'); ML.combo = 0; }

/* ---------------- 종료 ---------------- */
function finish(won, why){
  if (ML.over) return;
  ML.over = true; ML.won = !!won;
  const st = ML.stage; const cfg = ML.cfg;
  let stars = 0;
  if (won) stars = ML.score >= cfg.star3 ? 3 : ML.score >= cfg.star2 ? 2 : 1;
  const coins = won ? Math.round(30 + st * 8 + stars * 10 + Math.min(60, Math.floor(ML.score / 50))) : Math.round(8 + st * 2);
  const res = D.arcadeResult('mole', { win: !!won, stage: st, stars: won ? stars : 0, coins, xp: won ? 18 + st * 3 : 8 + st, score: ML.score, maxCombo: ML.maxCombo });
  if (!won && why === 'time' && ML.score >= cfg.target * 0.8) res.bonus = '한 끗 차이! 다시 도전하면 충분해요';
  ML.result = res; W.arcade.lastResult = res;
  ML.holes.forEach((h, i) => { if (h.state === 'up' || h.state === 'tele') { h.state = 'idle'; setHoleClass(i, null, null); } });
  if (won) {
    fxBanner('STAGE CLEAR!', 'good');
    try { Sfx().pdWin && Sfx().pdWin(); } catch (e) {}
  } else {
    fxBanner('GAME OVER', 'bad'); fxFlash('bad');
    try { Sfx().defeat && Sfx().defeat(); } catch (e) {}
  }
  updateHud(true);
  ML._endT = setTimeout(() => {
    if (ML.active && ML.stage === st && !ML._ended) { ML._ended = true; if (typeof W.onArcadeEnd === 'function') { try { W.onArcadeEnd('mole', res); } catch (e) {} } }
  }, won ? 480 : 560);
}
W.moleDebug = {
  timeLeft(sec){ if (ML.active) ML.time = Math.max(0, ML.duration - (sec == null ? 1 : sec)); return ML.time; },
  forceSpawn(i, type){ const cfg = ML.cfg; if (!ML.active || ML.over) return null; const h = ML.holes[i]; if (!h) return null; h.type = type || 'skel'; h.state = 'up'; h.t = 0; h.hit = false; h.upDur = 99; h.teleT = 0; setHoleClass(i, 'up', h.type); return { i, type: h.type }; },
  setHearts(n){ ML.hearts = clamp(n | 0, 0, HEARTS); updateHud(true); return ML.hearts; },
  forceFever(v){ ML.fever = v == null ? FEVER_FULL : v; return ML.fever; },
  state(){ return { active: !!ML.active, stage: ML.stage || 0, score: ML.score || 0, target: ML.target || 0, time: +(ML.time || 0).toFixed(1), duration: ML.duration || 0, hearts: ML.hearts == null ? 3 : ML.hearts, combo: ML.combo || 0, maxCombo: ML.maxCombo || 0, fever: ML.fever || 0, feverT: +(ML.feverT || 0).toFixed(1), hits: ML.hits || 0, misses: ML.misses || 0, bombs: ML.bombs || 0, over: !!ML.over, won: !!ML.won, holes: (ML.holes || []).map(h => ({ state: h.state, type: h.type, t: +(h.t || 0).toFixed(2), hit: !!h.hit })), result: ML.result || null }; }
};

/* ---------------- HUD ---------------- */
function setTxt(id, v){ const e = $(id); if (e && e.textContent !== String(v)) e.textContent = v; }
function updateHud(force){
  if (!ML.cfg) return;
  setTxt('#moleStage', 'STAGE ' + ML.stage + (ML.cfg.holes === 12 ? ' · 3×4' : ' · 3×3'));
  setTxt('#moleScore', ML.score);
  setTxt('#moleGoal', '/ ' + ML.target);
  const left = Math.max(0, ML.duration - ML.time);
  setTxt('#moleTimer', fmt(left));
  const tf = $('#moleTimerFill'); if (tf) { const w = clamp(left / ML.duration * 100, 0, 100).toFixed(1) + '%'; if (tf.style.width !== w) tf.style.width = w; tf.classList.toggle('low', left <= 8); }
  const sf = $('#moleGoalFill'); if (sf) { const w = clamp(ML.score / Math.max(1, ML.target) * 100, 0, 100).toFixed(1) + '%'; if (sf.style.width !== w) sf.style.width = w; }
  // 하트
  const hs = $('#moleHearts'); if (hs) { const key = String(ML.hearts); if (hs.getAttribute('data-h') !== key) { hs.setAttribute('data-h', key); hs.innerHTML = [0, 1, 2].map(i => '<i class="' + (i < ML.hearts ? 'on' : '') + '">♥</i>').join(''); } }
  // 콤보 배지
  const cb = $('#moleCombo'); if (cb) { const on = ML.combo >= 2 && !ML.over; cb.classList.toggle('on', on); cb.classList.toggle('x2', ML.combo >= 5 && ML.combo < 10); cb.classList.toggle('x3', ML.combo >= 10); setTxt('#moleCombo', on ? '콤보 ×' + ML.combo + (ML.combo >= 10 ? '  ×3!' : ML.combo >= 5 ? '  ×2!' : '') : ''); }
  // 피버 게이지
  const ff = $('#moleFeverFill'); const fl = $('#moleFeverLabel');
  if (ff) { const pct = ML.feverT > 0 ? (ML.feverT / FEVER_TIME * 100) : (ML.fever / FEVER_FULL * 100); const w = clamp(pct, 0, 100).toFixed(1) + '%'; if (ff.style.width !== w) ff.style.width = w; }
  const fb = $('#moleFeverBar'); if (fb) { fb.classList.toggle('on', ML.feverT > 0); fb.classList.toggle('ready', ML.fever >= FEVER_FULL && ML.feverT <= 0); }
  if (fl) { const txt = ML.feverT > 0 ? 'FEVER ×2! ' + ML.feverT.toFixed(1) + '초' : (ML.fever >= FEVER_FULL ? 'FEVER 준비 완료!' : '피버 ' + ML.fever + ' / ' + FEVER_FULL); if (fl.textContent !== txt) fl.textContent = txt; }
}

/* ---------------- 업데이트 ---------------- */
function pickType(){
  const c = ML.cfg;
  if (ML.feverT > 0) return Math.random() < 0.22 ? 'gold' : 'skel';   // 피버 중엔 폭탄 등장 중단
  const r = Math.random();
  if (r < c.bombChance) return 'bomb';
  if (r < c.bombChance + c.goldChance) return 'gold';
  return 'skel';
}
W.updateMole = function(dt){
  if (!ML.active || !ML.cfg) return;
  dt = clamp(dt || 0.016, 0, 0.05);
  if (ML.over) { updateHud(false); return; }
  // 히트스톱 (30~60ms)
  if (ML.hitstop > 0) { ML.hitstop = Math.max(0, ML.hitstop - dt); return; }
  ML.time += dt;
  if (ML.feverT > 0) {
    ML.feverT = Math.max(0, ML.feverT - dt);
    if (ML.feverT <= 0) { const st = $('#moleStageWrap'); if (st) st.classList.remove('fever'); }
  }
  if (ML.shake > 0) { ML.shake = Math.max(0, ML.shake - dt); const st = $('#moleStageWrap'); if (st) st.classList.toggle('shake', ML.shake > 0.02); }
  const cfg = ML.cfg;
  // 스폰 스케줄
  ML.spawnT -= dt;
  if (ML.spawnT <= 0) {
    const activeN = ML.holes.filter(h => h.state === 'tele' || h.state === 'up').length;
    if (activeN < cfg.maxUp) {
      const idle = []; ML.holes.forEach((h, i) => { if (h.state === 'idle') idle.push(i); });
      if (idle.length) {
        const i = idle[(Math.random() * idle.length) | 0]; const h = ML.holes[i];
        h.type = pickType(); h.state = 'tele'; h.t = cfg.telegraph; h.teleT = cfg.telegraph; h.hit = false;
        setHoleClass(i, 'tele', h.type);
      }
    }
    ML.spawnT = cfg.spawnEvery * (ML.feverT > 0 ? 0.62 : 1) * (0.82 + Math.random() * 0.36);
  }
  // 굴 상태 머신
  for (let i = 0; i < ML.holes.length; i++) {
    const h = ML.holes[i];
    if (h.state === 'tele') {
      h.t -= dt;
      if (h.t <= 0) { h.state = 'up'; h.t = 0; h.upDur = cfg.upTime * (h.type === 'bomb' ? 1.35 : h.type === 'gold' ? 0.76 : 1); setHoleClass(i, 'up', h.type); }
      else if (h.teleT - h.t > 0.22 && ML.holeEls[i]) ML.holeEls[i].classList.add('tele2');
    } else if (h.state === 'up') {
      h.t += dt;
      if (h.t >= h.upDur) {
        // 안 쳤으면 도망 → 콤보 리셋 (해는 없음)
        if (!h.hit) { ML.misses++; if (h.type !== 'bomb') resetCombo(); }
        h.state = 'down'; h.t = 0; setHoleClass(i, 'down', h.type);
      }
    } else if (h.state === 'down') {
      /* v10.8: 피격 띠리리 모션(0.26s)이 끝날 때까지 유지 */
      h.t += dt; if (h.t >= 0.25) { h.state = 'idle'; h.type = null; setHoleClass(i, null, null); }
    }
  }
  // 시간 초과
  if (ML.time >= ML.duration) { finish(ML.score >= ML.target, 'time'); }
  updateHud(false);
};

W.moleHud = function(){
  if (!ML.active && !ML.cfg) return null;
  return { stage: ML.stage, score: ML.score, target: ML.target, time: +ML.time.toFixed(1), duration: ML.duration, hearts: ML.hearts, combo: ML.combo, maxCombo: ML.maxCombo, fever: ML.fever, feverT: +ML.feverT.toFixed(1), over: ML.over, won: ML.won };
};
W.moleState = function(){
  const s = W.moleDebug.state();
  return Object.assign(s, { active: !!ML.active, star2: ML.cfg ? ML.cfg.star2 : 0, star3: ML.cfg ? ML.cfg.star3 : 0, whiffs: ML.whiffs || 0, holes: (ML.holes || []).map((h, i) => ({ state: h.state, type: h.type, t: +(h.t || 0).toFixed(2), hit: !!h.hit })), holeRects: ML.holeEls && ML.active ? ML.holeEls.map(el => { const b = el.getBoundingClientRect(); return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2), w: Math.round(b.width) }; }) : [] });
};

document.addEventListener('click', (e) => {
  const t = e.target; if (!t || !t.closest) return;
  if (t.closest('#moleExit')) { try { Sfx().click && Sfx().click(); } catch (er) {} if (UI.arcade && UI.arcade.exitGameToField) UI.arcade.exitGameToField(); }
});

})(window.CPL);

;

/* ─── [4/9] petland-wild-v93.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.3 — 200×200m 광활한 오픈월드 확장
   + 해골 성채 관문(0,-92) · 달빛 호수 아치 다리(-66,56) · 깊은 숲(-72,-62) · 바람 언덕 모래해안(74,-56)
   + 살아있는 숲 몬스터 생태계: 광장 안전지대(몬스터 0) · 해골 패트롤/캠프 · 보물 상자 · 갇힌 펫 구출 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI; const THREE = window.THREE;
const Sfx = () => window.GameAudio || {};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const WILD = W.wildV93 = { inited: false, mobs: [], pool: [], chests: [], cages: [], camps: [], arrows: [], t: 0, safeR: 20, lastHurtT: 0, kills: 0, rescues: 0, opened: 0,
  /* v88: 돌발 레이드 — 황금 보물 슬라임 (일정 간격/처치 누적마다 광장 외곽 출현) */
  raid: { active: false, ent: null, group: null, beam: null, beam2: null, ring: null, parts: null, spot: null, t: 0, dur: 72, next: 48, killsAtLast: 0, count: 0, dyingT: 0, bannerT: 0, hudT: 0, bannerEl: null } };
const CAMP_DEFS = [
  // v9.4: 1차 링 순찰 캠프 — 광장 안전지대(r 20) 바로 밖 r 24~38m, 북·동·서·남·북서·북동 대로변 (즉시 몬스터 조우)
  { x: 0, z: -30, boss: false }, { x: 34, z: 6, boss: false }, { x: -34, z: -4, boss: false }, { x: 4, z: 34, boss: false },
  { x: -24, z: -27, boss: false }, { x: 27, z: -24, boss: true },
  // 2차 링 먼 외곽 캠프
  { x: -88, z: -70, boss: false }, { x: -93, z: -38, boss: false }, { x: -56, z: -90, boss: false },
  { x: 72, z: -52, boss: false }, { x: 88, z: -30, boss: false },
  { x: 0, z: -68, boss: false }, { x: -18, z: -86, boss: true }, { x: 18, z: -86, boss: true },
  /* v90: 서리 설원 전용 캠프 + 미니 보스(거대 얼음 골렘 '서리 수호자') */
  { x: 46, z: -79.5, boss: true, snow: true }
];
const CHEST_DEFS = [[-88, -66], [-90, -34], [70, -56], [0, -70], [-56, -86], [86, -34], [42.5, -70.5, 'snow']]; /* v90: 설원 전용 보물상자 추가 */
const CAGE_DEFS = [[-88, -56], [-84, -48], [-60, 50], [62, -40], [20, -72], [-34, 44]];
const LANDMARKS = { citadel: { x: 0, z: -84, r: 14 }, lake: { x: -66, z: 56, r: 13 }, deepforest: { x: -72, z: -62, r: 22 }, hill: { x: 74, z: -56, r: 18 }, snowfield: { x: 46, z: -74, r: 18 } };
/* v121: 지역별 몬스터 로스터 — Quaternius Ultimate Monsters (CC0 1.0) big·blob·flying 100% 통일
   사람형(해골·전사·마법사) 0 · 역할(근접·도적·원거리·보스)별 밸런스는 기존 그대로, 겉모습만 몬스터 */
const REGION_ROSTER = {
  citadel: { warrior: 'big/orc',     rogue: 'blob/alien',             archer: 'flying/ghost',          boss: 'big/orc_skull' },
  patrol:  { warrior: 'big/cactoro', rogue: 'blob/green_spiky_blob',  archer: 'flying/ghost_skull',    boss: 'big/mushroom_king' },
  forest:  { warrior: 'big/frog',    rogue: 'blob/alien',            archer: 'flying/ghost',          boss: 'big/demon' }, /* v146(#65537): blob/ninja 영구 제외 */
  meadow:  { warrior: 'big/bunny',   rogue: 'blob/cactoro',           archer: 'flying/armabee_evolved', boss: 'big/blue_demon' },
  wraith:  { warrior: 'blob/yeti',   rogue: 'big/ninja',              archer: 'flying/ghost_skull',    boss: 'flying/ghost' },
  shore:   { warrior: 'big/fish',    rogue: 'big/frog',               archer: 'flying/squidle',        boss: 'big/alien' },
  tide:    { warrior: 'blob/green_blob', rogue: 'big/fish',           archer: 'flying/glub',           boss: 'flying/squidle' },
  snow:    { warrior: 'big/yeti',    rogue: 'blob/alien',            archer: 'flying/goleling',       boss: 'big/yeti' }   /* v90: 서리 설원 로스터 · v146(#65537): blob/ninja 영구 제외 */
};
const CAMP_REGION = ['citadel', 'patrol', 'forest', 'meadow', 'wraith', 'patrol', 'wraith', 'forest', 'wraith', 'shore', 'tide', 'citadel', 'citadel', 'patrol', 'snow'];
const FOE_HOVER = {}; /* v121: 비행형은 몬스터 모델 자체 부양 높이(baked) 사용 */

/* ================================================================ v165 — 야생(field) 잔여 2D Sprite/Sakuga 소탕 (공유 지오메트리·재질 3D 다면체 발광)
   해골 성채 포탈 글로우·등롱·설원 결정·채집 수정·서리 수호자 오라·황금 슬라임 오라·궁수 마법 화살 글로우 등
   빌보드 THREE.Sprite 를 3D 다면체 메시로 교체하고, Sakuga 2D 플립북은 LowPolyVFX 3D 파편·충격파로 라우팅한다. 2D Sprite 0장. */
const _WILD3D_GEO = {}, _WILD3D_MAT = {};
function wild3dGeo(kind){
  let g = _WILD3D_GEO[kind];
  if (g) return g;
  if (kind === 'star') g = new THREE.OctahedronGeometry(0.5, 0);
  else if (kind === 'flame') g = new THREE.ConeGeometry(0.42, 1.15, 5);
  else g = new THREE.IcosahedronGeometry(0.5, 1);
  try { g.userData.wild3dShared = true; } catch (e) {}
  _WILD3D_GEO[kind] = g; return g;
}
function wild3dMat(color, opacity, own){
  const col = color != null ? color : 0xffffff, op = opacity == null ? 0.8 : opacity;
  /* v166: 3D 글로우 화이트아웃 제거 — NormalBlending 틴트 + 저투명/축소 */
  if (own) return new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.NormalBlending, toneMapped: false, fog: false });
  const k = col + '|' + op;
  let m = _WILD3D_MAT[k];
  if (!m) { m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.NormalBlending, toneMapped: false, fog: false }); try { m.userData.wild3dShared = true; } catch (e) {} _WILD3D_MAT[k] = m; }
  return m;
}
function wild3dGlow(color, opacity, size, opt){
  opt = opt || {};
  const m = new THREE.Mesh(wild3dGeo(opt.kind || 'orb'), wild3dMat(color, opacity, !!opt.own));
  if (size != null) m.scale.setScalar(size);
  m.renderOrder = opt.renderOrder != null ? opt.renderOrder : 4; m.userData.wild3d = opt.kind || 'glow';
  if (opt.x != null || opt.y != null || opt.z != null) m.position.set(opt.x || 0, opt.y || 0, opt.z || 0);
  return m;
}
/* v165: Sakuga 2D 플립북 → 3D 충격파 + LowPolyVFX 파편/연기 (미탑재 시 무해 no-op) */
function wildSak3D(effect, o){
  try {
    const Fd = W.field; if (!Fd || !Fd.scene) return 0;
    o = o || {};
    const x = o.x || 0, y = o.y != null ? o.y : 1.0, z = o.z || 0, col = o.color != null ? o.color : 0xffd45e, size = Math.max(0.4, +o.size || 2.4);
    const V = D.V144VFX;
    if (V && V.shockwave) { try { V.shockwave(Fd.scene, x, z, { color: col, r0: 0.3, r1: Math.max(2.4, Math.min(7.0, size * 0.55)), life: 0.45, opacity: 0.9, y: 0.55 }); } catch (e1) {} }
    const LP = (typeof window !== 'undefined' && window.LowPolyVFX) ? window.LowPolyVFX : null;
    if (LP) {
      LP.attach(Fd.scene);
      LP.sparks({ x: x, y: Math.max(0.6, y * 0.5), z: z }, { colors: [col, 0xffffff], count: effect === 'ko_finisher' ? 10 : 6, size: 0.8, speed: 1.3, life: 1.0 });
      if (effect === 'ko_finisher') { try { LP.smoke({ x: x, y: Math.max(0.8, y * 0.5), z: z }, { colors: [0xffd27a, 0xfff3c4], count: 3, size: 0.9, power: 1.0, life: 0.9 }); } catch (e2) {} }
    }
    return 1;
  } catch (e) { return 0; }
}

/* v121: 몬스터 몹 팩토리 — Quaternius Ultimate Monsters lite GLB → 기존 월드 몹 인터페이스 { group, model, mixer, mats, acts, cur, flashT } */
function makeSkel(srcKey, h){
  if (!W.monClone) return null;
  const M = W.monClone(srcKey, { h: h, shadow: true });
  if (!M) return null;
  if (!M.acts.atk) M.acts.atk = M.acts.idle;
  if (!M.acts.cast) M.acts.cast = M.acts.atk;
  if (!M.acts.run) M.acts.run = M.acts.walk || M.acts.idle;
  if (!M.acts.walk) M.acts.walk = M.acts.run || M.acts.idle;
  if (!M.acts.die) M.acts.die = M.acts.hit || M.acts.idle;
  return M;
}

function play(m, name, ts, force){
  const a = m && m.acts && m.acts[name]; if (!a) return;
  if (m.cur === a && !force) { if (ts) a.timeScale = ts; return; }
  const pv = m.cur; a.reset(); a.timeScale = ts || 1; a.setEffectiveWeight(1); a.play();
  if (pv && pv !== a) { try { a.crossFadeFrom(pv, 0.12, false); } catch (e) { try { pv.stop(); } catch (er) {} } }
  m.cur = a;
}
function flash(m, ms){ if (!m) return; const dur = ms || 0.12; m.flashT = dur; for (const mm of m.mats) { if (!mm) continue; if (!mm.userData) mm.userData = {}; if (!mm.userData._fOrig) mm.userData._fOrig = { c: mm.color ? mm.color.getHex() : null, e: mm.emissive ? mm.emissive.getHex() : null, ei: mm.emissiveIntensity != null ? mm.emissiveIntensity : 1 }; if (mm.emissive) { mm.emissive.setHex(0xffffff); mm.emissiveIntensity = 1.3; } } if (m._flashTo) clearTimeout(m._flashTo); const _mm2 = m; m._flashTo = setTimeout(() => { try { unflash(_mm2); _mm2.flashT = 0; } catch (e) {} }, Math.max(80, Math.round(dur * 1000))); }
function unflash(m){ if (!m) return; for (const mm of m.mats) { if (!mm) continue; if (mm.userData && mm.userData._fOrig) { const o = mm.userData._fOrig; if (mm.emissive && o.e != null) { mm.emissive.setHex(o.e); mm.emissiveIntensity = o.ei != null ? o.ei : 1; } mm.userData._fOrig = undefined; } } }

/* v9.9: 몬스터 공격 예고 연출 — 붉은 발광 틴트 + 붉은 바닥 링(사거리) + 전방 부채꼴 아크 */
function mobTele(M, on, u){
  try {
    const _big = M.role === 'boss' || M.elite;   /* v83: 보스·정예 전용 대형 예고 링 */
    if (!M.tele && on) {
      M.tele = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.0, 28), new THREE.MeshBasicMaterial({ color: 0xff4a3a, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      M.tele.rotation.x = -Math.PI / 2; M.tele.position.y = 0.085; M.tele.visible = false; M.group.add(M.tele);
      M.teleArc = new THREE.Mesh(new THREE.RingGeometry(0.45, 1.0, 18, 1, -0.62, 1.24), new THREE.MeshBasicMaterial({ color: 0xff7a5a, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      M.teleArc.rotation.x = -Math.PI / 2; M.teleArc.rotation.z = 0; M.teleArc.position.y = 0.09; M.teleArc.visible = false; M.group.add(M.teleArc);
      if (_big) {
        M.teleFill = new THREE.Mesh(new THREE.CircleGeometry(0.97, 32), new THREE.MeshBasicMaterial({ color: 0xff3a22, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }));
        M.teleFill.rotation.x = -Math.PI / 2; M.teleFill.position.y = 0.075; M.teleFill.visible = false; M.group.add(M.teleFill);
        M.teleWarn = new THREE.Mesh(new THREE.RingGeometry(0.972, 1.0, 40), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
        M.teleWarn.rotation.x = -Math.PI / 2; M.teleWarn.position.y = 0.095; M.teleWarn.visible = false; M.group.add(M.teleWarn);
      }
    }
    const _ru = u || 0; const _ringMax = M.role === 'boss' ? 2.45 : (M.role === 'archer' ? 2.4 : 2.2);
    if (M.tele) { M.tele.visible = !!on; M.tele.scale.setScalar(_ringMax * (0.55 + 0.45 * _ru)); M.tele.material.opacity = (_big ? 0.32 + 0.62 * _ru : 0.25 + 0.55 * _ru); }
    if (M.teleArc) { M.teleArc.visible = !!on && M.role !== 'archer'; M.teleArc.scale.setScalar((M.role === 'boss' ? 2.62 : 2.35) * (0.55 + 0.45 * _ru)); M.teleArc.material.opacity = 0.22 + 0.5 * _ru; }
    if (M.teleFill) { M.teleFill.visible = !!on; M.teleFill.scale.setScalar(_ringMax * (0.55 + 0.45 * _ru)); M.teleFill.material.opacity = 0.06 + 0.26 * _ru * _ru; }
    if (M.teleWarn) { M.teleWarn.visible = !!on; M.teleWarn.scale.setScalar(_ringMax * (0.55 + 0.45 * _ru)); M.teleWarn.material.opacity = 0.35 + 0.55 * _ru; }
    if (M.m && M.m.mats) M.m.mats.forEach(mm => { if (mm.emissive) { if (on) { mm.emissive.setHex(0xff2a1a); mm.emissiveIntensity = 0.6 + 0.65 * (u || 0); } else { mm.emissive.setHex(mm.userData.baseEmissive || 0); mm.emissiveIntensity = mm.userData.baseEmissiveI != null ? mm.userData.baseEmissiveI : 1; } } });
  } catch (e) {}
}

/* ---------------- 확장 지형/랜드마크 빌드 ---------------- */
function buildLandmarks(){
  const Fd = W.field; const sc = Fd.scene; if (!sc || WILD._landBuilt) return; WILD._landBuilt = true;
  const kk = W.ASSETS.kk || {};
  const put = (name, x, z, opt) => { try { if (!kk[name]) return null; const o = W.cloneGltf(kk[name], opt || {}); o.model.position.x = x; o.model.position.z = z; sc.add(o.model); return o.model; } catch (e) { return null; } };
  // 1) 거대 해골 성채 관문 (북쪽 0,-84) — 광장에서도 우뚝 보이는 랜드마크
  try {
    const GZ = -84;
    const dark = new THREE.MeshStandardMaterial({ color: 0x4a4560, roughness: 0.85 });
    const darker = new THREE.MeshStandardMaterial({ color: 0x2c2840, roughness: 0.8 });
    const glow = new THREE.MeshBasicMaterial({ color: 0xff5e4d });
    for (const sx of [-1, 1]) {
      // v9.4: 광장에서 더 웅장하게 — 타워 36m·아치 29m·포탈 글로우 확대
      const tw = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.8, 36, 8), dark); tw.position.set(sx * 11.6, 18, GZ); sc.add(tw);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(5.7, 8.6, 8), darker); cap.position.set(sx * 11.6, 40.2, GZ); sc.add(cap);
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(5.4, 15.5, 2.6), dark); b1.position.set(sx * 6.4, 15, GZ); sc.add(b1);
      const rune = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.25), glow); rune.position.set(sx * 6.4, 18.4, GZ + 1.3); sc.add(rune);
      const lamp = wild3dGlow(0xff6a5a, 0.18, 2.85, { x: sx * 6.4, y: 18.4, z: GZ + 1.7 }); sc.add(lamp); /* v165: 등롱 빌보드 → 3D 다면체 발광 */
    }
    const arch = new THREE.Mesh(new THREE.BoxGeometry(13.0, 6.2, 3.2), darker); arch.position.set(0, 29.0, GZ); sc.add(arch);
    const door = new THREE.Mesh(new THREE.BoxGeometry(7.6, 22.0, 0.9), new THREE.MeshStandardMaterial({ color: 0x14101c, roughness: 0.6, emissive: 0x4a0c20, emissiveIntensity: 1.1 })); door.position.set(0, 11.0, GZ - 0.4); sc.add(door);
    const portalGlow = wild3dGlow(0xff5e4d, 0.16, 8.4, { x: 0, y: 11.4, z: GZ + 0.9 }); sc.add(portalGlow); WILD.portalGlow = portalGlow; /* v165: 포탈 글로우 빌보드 → 공유 재질 3D 다면체 발광 */
    for (let i = 0; i < 8; i++) { const sx = i % 2 ? 1 : -1; const z = GZ + 12 + Math.floor(i / 2) * 2.5; const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 3.2, 5), new THREE.MeshStandardMaterial({ color: 0xd8d0bc, roughness: 0.8 })); sp.position.set(sx * 6.8, 1.6, z); sc.add(sp); }
    for (let i = 0; i < 6; i++) { put('column', -9.4 + i * 3.76, GZ + 12 - (i % 2) * 1.2, { h: 4.2, center: true }); }
    /* v78: 해골 성채 타워·성벽·기둥도 충돌체 등록 — 캐릭터가 성벽을 뚫고 지나가지 않게 */
    if (Fd.solids) { const addC = (cx, cz, cr, ck) => { if (!Fd.solids.some(q => Math.abs(q.x - cx) < 0.05 && Math.abs(q.z - cz) < 0.05)) Fd.solids.push({ x: cx, z: cz, r: cr, kind: ck || 'ruin' }); };
      addC(11.6, GZ, 4.35, 'tower'); addC(-11.6, GZ, 4.35, 'tower'); addC(6.4, GZ, 2.45, 'wall'); addC(-6.4, GZ, 2.45, 'wall');
      for (let i = 0; i < 6; i++) addC(-9.4 + i * 3.76, GZ + 12 - (i % 2) * 1.2, 0.56, 'column'); }
  } catch (e) {}
  // 2) 달빛 호수 + 아치 나무다리 (남서 -66,56)
  try {
    const L = LANDMARKS.lake;
    const water = new THREE.Mesh(new THREE.CircleGeometry(L.r, 48), new THREE.MeshStandardMaterial({ color: 0x58c2ee, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.9, envMapIntensity: 1.5 })); water.rotation.x = -Math.PI / 2; water.position.set(L.x, 0.05, L.z); sc.add(water);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(L.r + 0.1, 0.35, 8, 56), new THREE.MeshStandardMaterial({ color: 0xcdbf9c, roughness: 0.9 })); rim.rotation.x = Math.PI / 2; rim.position.set(L.x, 0.1, L.z); sc.add(rim);
    // 아치 다리 (호수 남북을 가로지름)
    const wood = new THREE.MeshStandardMaterial({ color: 0xa9743f, roughness: 0.82 }); const woodD = new THREE.MeshStandardMaterial({ color: 0x7a5228, roughness: 0.85 });
    const n = 26; for (let i = 0; i < n; i++) { const u = i / (n - 1); const z = L.z - L.r - 1.2 + u * (L.r * 2 + 2.4); const y = 0.35 + Math.sin(u * Math.PI) * 1.6; const plank = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 1.05), wood); plank.position.set(L.x, y, z); plank.rotation.x = Math.cos(u * Math.PI) * 0.32; sc.add(plank); if (i % 4 === 0) for (const sx of [-1.25, 1.25]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 0.14), woodD); post.position.set(L.x + sx, y + 0.5, z); sc.add(post); const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 4.4), woodD); rail.position.set(L.x + sx, y + 0.95, z + 1.9); rail.rotation.x = Math.cos(u * Math.PI) * 0.3; sc.add(rail); } }
    put('post_lantern', L.x - 4.8, L.z - 12.6, { h: 2.0, center: true }); put('post_lantern', L.x + 4.8, L.z + 12.6, { h: 2.0, center: true });
    put('tree_single_a', L.x - 15, L.z + 4, { h: 4.4, ry: 0.4, center: true }); put('tree_single_a', L.x + 15, L.z - 6, { h: 4.0, ry: 1.7, center: true });
    if (Fd.solids) { [[L.x - 4.8, L.z - 12.6, 0.34, 'lamp'], [L.x + 4.8, L.z + 12.6, 0.34, 'lamp'], [L.x - 15, L.z + 4, 0.56, 'tree'], [L.x + 15, L.z - 6, 0.52, 'tree']].forEach(([cx, cz, cr, ck]) => { if (!Fd.solids.some(q => Math.abs(q.x - cx) < 0.05 && Math.abs(q.z - cz) < 0.05)) Fd.solids.push({ x: cx, z: cz, r: cr, kind: ck }); }); }
    WILD.lakeWater = water;
  } catch (e) {}
  // 3) 바람 언덕 · 모래 해안 (북동 74,-56)
  try {
    const H = LANDMARKS.hill;
    const sand = new THREE.Mesh(new THREE.CircleGeometry(H.r, 40), new THREE.MeshStandardMaterial({ map: W.tex.sand, color: 0xf3e2b0, roughness: 0.96 })); sand.rotation.x = -Math.PI / 2; sand.position.set(H.x, 0.03, H.z); sc.add(sand);
    put('building_windmill_green', H.x + 4, H.z - 6, { h: 6.4, ry: 0.8, center: true });
    put('flag_green', H.x - 8, H.z + 6, { h: 1.8, center: true }); put('flag_green', H.x + 10, H.z + 8, { h: 1.8, center: true });
    for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 + (i % 3) * 0.4, 0), new THREE.MeshStandardMaterial({ color: 0xb9a98c, roughness: 0.9 })); r.position.set(H.x - 12 + i * 6, 0.5, H.z + 12 - (i % 2) * 3); sc.add(r); }
    /* v78: 바람 언덕 풍차·모래 바위 충돌체 */
    if (Fd.solids) { const addH = (cx, cz, cr, ck) => { if (!Fd.solids.some(q => Math.abs(q.x - cx) < 0.05 && Math.abs(q.z - cz) < 0.05)) Fd.solids.push({ x: cx, z: cz, r: cr, kind: ck || 'rock' }); };
      addH(H.x + 4, H.z - 6, 2.0, 'building');
      for (let i = 0; i < 5; i++) addH(H.x - 12 + i * 6, H.z + 12 - (i % 2) * 3, (0.9 + (i % 3) * 0.4) * 0.95, 'rock'); }
  } catch (e) {}
  // 4) 깊은 숲 외곽 혼합 숲 (v81: 소나무 62 + 둥근 활엽수 34 = 96그루 · 크기/회전 변주 · 실시간 그림자) — (-72,-62) 중심
  try {
    const er = D._rng(9313); const N = 96, NP = 62, NB = N - NP;
    const tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.32, 2.2, 6), new THREE.MeshStandardMaterial({ color: 0x5a3a1c, roughness: 0.95 }), N);
    const lv = new THREE.InstancedMesh(new THREE.ConeGeometry(1.5, 3.6, 7), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }), NP);
    const bl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.72, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true }), NB);
    const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(), e4 = new THREE.Euler(); const cc = new THREE.Color();
    const outerSpots = []; /* v82: 깊은 숲 외곽 나무도 카메라-플레이어 가림 페이드 대상으로 등록 */
    for (let i = 0; i < N; i++) {
      const a = er() * 6.28, r = 16 + er() * 26; const x = clamp(-72 + Math.cos(a) * r, -99, 99), z = clamp(-62 + Math.sin(a) * r, -99, 99);
      const sc0 = 0.8 + er() * 0.9; e4.set(0, er() * 6.28, 0); q4.setFromEuler(e4);
      s4.set(sc0, sc0 * (0.9 + er() * 0.25), sc0); p4.set(x, 1.1 * sc0, z); m4.compose(p4, q4, s4); tr.setMatrixAt(i, m4);
      if (i < NP) { p4.set(x, 3.25 * sc0, z); m4.compose(p4, q4, s4); lv.setMatrixAt(i, m4); cc.setHSL(0.33 + er() * 0.05, 0.52 + er() * 0.14, 0.25 + er() * 0.09); lv.setColorAt(i, cc); }
      else { p4.set(x, 2.95 * sc0, z); s4.set(sc0 * 1.08, sc0 * 0.98, sc0 * 1.04); m4.compose(p4, q4, s4); bl.setMatrixAt(i - NP, m4); cc.setHSL(0.285 + er() * 0.07, 0.5 + er() * 0.16, 0.26 + er() * 0.1); bl.setColorAt(i - NP, cc); }
      if (Fd.solids) Fd.solids.push({ x: x, z: z, r: 0.38, kind: 'tree' });
      outerSpots.push([x, z, (i < NP ? 1.5 : 1.72 * 1.08) * sc0 + 0.15]);
    }
    tr.instanceMatrix.needsUpdate = lv.instanceMatrix.needsUpdate = bl.instanceMatrix.needsUpdate = true;
    if (lv.instanceColor) lv.instanceColor.needsUpdate = true; if (bl.instanceColor) bl.instanceColor.needsUpdate = true;
    tr.castShadow = true; lv.castShadow = true; bl.castShadow = true; lv.receiveShadow = true; bl.receiveShadow = true;
    sc.add(tr); sc.add(lv); sc.add(bl); WILD.outerTrees = N; WILD.outerPines = NP; WILD.outerBroad = NB;
    try {
      if (W._mkInstFade && Fd.occluders) {
        const trF = W._mkInstFade(tr, N), lvF = W._mkInstFade(lv, NP), blF = W._mkInstFade(bl, NB);
        for (let oi = 0; oi < N; oi++) {
          const attrs = oi < NP ? [[trF, oi], [lvF, oi]] : [[trF, oi], [blF, oi - NP]];
          Fd.occluders.push({ kind: 'inst', x: outerSpots[oi][0], z: outerSpots[oi][1], r: outerSpots[oi][2], cur: 1, _last: 1, _hit: false, _flag: false, attrs: attrs, mesh: oi < NP ? lv : bl });
        }
        WILD.outerOccluders = N;
      }
    } catch (e) {}
  } catch (e) {}
  // 6) v89: 서리 설원 (외곽 북동 46,-74 · r 18) — 설원 바닥 · 눈 덮인 소나무 · 얼음 수정 · 눈사람 · 눈길
  try {
    const SN = LANDMARKS.snowfield; const sr = D._rng(9389);
    const addSolid = (cx, cz, cr, ck) => { if (Fd.solids && !Fd.solids.some(q => Math.abs(q.x - cx) < 0.05 && Math.abs(q.z - cz) < 0.05)) Fd.solids.push({ x: cx, z: cz, r: cr, kind: ck || 'prop' }); };
    /* ① 설원 바닥 — 눈 텍스처 원형 18.6m + 하얀 눈턱 링 */
    const snowTex = (W.tex.snow || W.tex.sand).clone(); snowTex.needsUpdate = true; snowTex.wrapS = snowTex.wrapT = THREE.RepeatWrapping; snowTex.repeat.set(4, 4);
    const snowFloor = new THREE.Mesh(new THREE.CircleGeometry(SN.r + 0.6, 56), new THREE.MeshStandardMaterial({ map: snowTex, color: 0xe6f1ff, roughness: 0.84, envMapIntensity: 0.45 }));
    snowFloor.rotation.x = -Math.PI / 2; snowFloor.position.set(SN.x, 0.045, SN.z); snowFloor.receiveShadow = true; sc.add(snowFloor);
    const rim2 = new THREE.Mesh(new THREE.RingGeometry(SN.r + 0.3, SN.r + 1.0, 56), new THREE.MeshStandardMaterial({ color: 0xeef8ff, roughness: 0.9, transparent: true, opacity: 0.85 }));
    rim2.rotation.x = -Math.PI / 2; rim2.position.set(SN.x, 0.052, SN.z); sc.add(rim2);
    /* ② 눈 덮인 소나무 22그루 (인스턴싱) — 가장자리 링 위주, 남서 입구(광장 쪽)는 비워 둔다 */
    const N_SN = 22; const snSpots = []; let snTry = 0;
    while (snSpots.length < N_SN && snTry++ < 900) {
      const a = sr() * Math.PI * 2; const rr = snSpots.length < 16 ? 10.5 + sr() * 6.6 : 5.4 + sr() * 4.2;
      const x = SN.x + Math.cos(a) * rr, z = SN.z + Math.sin(a) * rr * 0.94;
      /* 입구(남서쪽 = 광장 방향) 통로 비움 */
      const ang = Math.atan2(z - SN.z, x - SN.x);
      if (ang > 2.42 && ang < 3.12 && rr < 13.5) continue;
      if (Math.hypot(x - (SN.x + 1.2), z - (SN.z + 4.6)) < 2.2) continue;   /* 눈사람 자리 */
      if (Math.hypot(x - 46, z + 79.5) < 5.6) continue;   /* v90: 서리 수호자 캠프 자리 */
      if (snSpots.some(q => Math.hypot(q[0] - x, q[1] - z) < 1.85)) continue;
      snSpots.push([x, z, 0.82 + sr() * 0.72]);
    }
    const snTrunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.25, 1.3, 6), new THREE.MeshStandardMaterial({ color: 0x6a4a2c, roughness: 0.95 }), N_SN);
    const snLow = new THREE.InstancedMesh(new THREE.ConeGeometry(1.14, 1.5, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, flatShading: true }), N_SN);
    const snMid = new THREE.InstancedMesh(new THREE.ConeGeometry(0.88, 1.32, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, flatShading: true }), N_SN);
    const snCap = new THREE.InstancedMesh(new THREE.ConeGeometry(0.6, 1.12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, flatShading: true }), N_SN);
    const mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), pp = new THREE.Vector3(), ss = new THREE.Vector3(), ee = new THREE.Euler(), cl = new THREE.Color();
    snSpots.forEach((sp, i) => {
      const x = sp[0], z = sp[1], k = sp[2]; ee.set(0, sr() * 6.28, 0); qq.setFromEuler(ee);
      ss.set(k, k, k); pp.set(x, 0, z); mm.compose(pp, qq, ss); snTrunk.setMatrixAt(i, mm);
      pp.set(x, 0.72 * k, z); mm.compose(pp, qq, ss); snLow.setMatrixAt(i, mm); cl.setHSL(0.57 + sr() * 0.03, 0.5 + sr() * 0.12, 0.32 + sr() * 0.08); snLow.setColorAt(i, cl);
      pp.set(x, 1.46 * k, z); mm.compose(pp, qq, ss); snMid.setMatrixAt(i, mm); cl.setHSL(0.57, 0.28 + sr() * 0.12, 0.68 + sr() * 0.08); snMid.setColorAt(i, cl);
      pp.set(x, 1.98 * k, z); mm.compose(pp, qq, ss); snCap.setMatrixAt(i, mm); cl.set(0xffffff); snCap.setColorAt(i, cl);
      addSolid(x, z, 0.42, 'tree');
    });
    [snTrunk, snLow, snMid, snCap].forEach(m => { m.count = snSpots.length; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.castShadow = true; m.receiveShadow = true; sc.add(m); });
    /* ③ 얼음 수정 7개 — 꺠끗한 하늘빛 발광 결정 + 글로우 스프라이트 */
    const snCryGeo = new THREE.OctahedronGeometry(0.36, 0); snCryGeo.scale(1, 2.7, 1);
    const snCryMat = new THREE.MeshStandardMaterial({ color: 0x8fe2ff, emissive: 0x2f9fff, emissiveIntensity: 0.72, roughness: 0.16, metalness: 0.25, transparent: true, opacity: 0.95 });
    const snCry = new THREE.InstancedMesh(snCryGeo, snCryMat, 7);
    const crySpots = [[-6.5, -5.5, 1.0], [7.2, -6.2, 0.85], [10.8, 3.6, 1.05], [-9.6, 4.4, 0.9], [2.6, -10.6, 1.15], [-3.2, 9.8, 0.8], [6.4, 8.8, 0.92]];
    crySpots.forEach((c, i) => {
      const x = SN.x + c[0], z = SN.z + c[1], k = c[2]; ee.set((i % 3 - 1) * 0.14, i * 1.1, (i % 2 ? 1 : -1) * 0.16); qq.setFromEuler(ee);
      ss.set(k, k, k); pp.set(x, 0.92 * k, z); mm.compose(pp, qq, ss); snCry.setMatrixAt(i, mm);
      addSolid(x, z, 0.36 * k + 0.1, 'crystal');
      { const gl = wild3dGlow(0x6fc8ff, 0.14, 0.5 * k, { x: x, y: 1.25 * k, z: z }); sc.add(gl); } /* v165: 얼음 결정 글로우 → 3D 다면체(공유 재질) */
    });
    snCry.instanceMatrix.needsUpdate = true; snCry.castShadow = true; sc.add(snCry);
    /* ④ 눈사람 — 눈덩이 3단 + 당근 코 + 숯 눈·단추 + 모자 + 나뭇가지 팔 */
    {
      const g = new THREE.Group(); g.position.set(SN.x + 1.2, 0, SN.z + 4.6); g.rotation.y = Math.PI * 0.92;
      const msnow = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, envMapIntensity: 0.35 });
      const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.78, 18, 14), msnow); s1.position.y = 0.72; g.add(s1);
      const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 12), msnow); s2.position.y = 1.62; g.add(s2);
      const s3 = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), msnow); s3.position.y = 2.36; g.add(s3);
      const mcoal = new THREE.MeshStandardMaterial({ color: 0x24222c, roughness: 0.6 });
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 6), mcoal); eyeL.position.set(-0.15, 2.46, 0.37); g.add(eyeL);
      const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 6), mcoal); eyeR.position.set(0.15, 2.46, 0.37); g.add(eyeR);
      for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), mcoal); b.position.set(0, 1.84 - k * 0.24, 0.505 - k * 0.045); g.add(b); }
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.36, 10), new THREE.MeshStandardMaterial({ color: 0xff8a2e, roughness: 0.55 })); nose.rotation.x = Math.PI / 2; nose.position.set(0, 2.36, 0.62); g.add(nose);
      const hatMat = new THREE.MeshStandardMaterial({ color: 0x2e2c44, roughness: 0.7 });
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.06, 16), hatMat); brim.position.y = 2.72; g.add(brim);
      const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.3, 0.36, 16), hatMat); hat.position.y = 2.92; g.add(hat);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.31, 0.09, 16), new THREE.MeshStandardMaterial({ color: 0xe84545, roughness: 0.6 })); band.position.y = 2.79; g.add(band);
      const armMat = new THREE.MeshStandardMaterial({ color: 0x7a4f28, roughness: 0.9 });
      const aL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.95, 6), armMat); aL.position.set(-0.72, 1.82, 0.05); aL.rotation.z = 1.02; g.add(aL);
      const aR = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.95, 6), armMat); aR.position.set(0.72, 1.86, 0.05); aR.rotation.z = -0.94; g.add(aR);
      g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      sc.add(g); WILD.snowman = g; addSolid(SN.x + 1.2, SN.z + 4.6, 0.78, 'snowman');
    }
    /* ⑤ 눈길 — 기존 북동 북쪽 길 끝(18,-80) → 설원 입구(36,-74) · 입구 → 중앙(42,-72.5) */
    {
      const pathMat = new THREE.MeshStandardMaterial({ map: W.tex.snow, color: 0xf2fbff, roughness: 0.86, polygonOffset: true, polygonOffsetFactor: -1 });
      const strip2 = (x1, z1, x2, z2, w) => { const dx = x2 - x1, dz = z2 - z1; const len = Math.hypot(dx, dz); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), pathMat); m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(dx, dz); m.position.set((x1 + x2) / 2, 0.04, (z1 + z2) / 2); m.receiveShadow = true; sc.add(m); };
      strip2(18, -80, 31.5, -75.5, 2.6); strip2(31.5, -75.5, 40, -73.5, 3.4);
    }
    WILD.snowInfo = { x: SN.x, z: SN.z, r: SN.r, trees: snSpots.length, crystals: crySpots.length, snowman: true, floor: !!snowFloor, flakes: 44, camp: { x: 46, z: -79.5 }, chest: { x: 42.5, z: -70.5 }, harvestSpots: 3, snowBoss: true };
  } catch (e) { WILD.snowErr = String(e && e.stack || e); }
  // 5) 외곽 흙길 (평면 스트립)
  try {
    const sandTex = W.tex.sand.clone(); sandTex.needsUpdate = true; sandTex.wrapS = sandTex.wrapT = THREE.RepeatWrapping; sandTex.repeat.set(2, 10);
    const mat = new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1 });
    const strip = (x1, z1, x2, z2, w) => { const dx = x2 - x1, dz = z2 - z1; const len = Math.hypot(dx, dz); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), mat); m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(dx, dz); m.position.set((x1 + x2) / 2, 0.03, (z1 + z2) / 2); m.receiveShadow = true; sc.add(m); };
    strip(0, -46, 0, -82, 3.8); strip(-42, -42, -62, -54, 2.8); strip(-62, -54, -86, -68, 2.8); strip(-86, -68, -90, -38, 2.4); strip(32, -28, 70, -54, 2.8); strip(-36, 28, -62, 52, 2.8); strip(0, -40, -18, -80, 2.4); strip(0, -40, 18, -80, 2.4);
  } catch (e) {}
}

/* ---------------- 몬스터 · 상자 · 우리 초기화 ---------------- */
function buildEcosystem(){
  const Fd = W.field; const sc = Fd.scene; if (!sc || WILD._ecoBuilt || !W.ASSETS.monsterReady) return; WILD._ecoBuilt = true;
  /* v121: 몬스터 크기 확대 — manifest targetHeight 기준 (big 2.2m · blob 1.4m · flying 1.5m · boss 2.8m) */
  const ROLE_H = { warrior: 2.2, rogue: 1.4, archer: 1.5, boss: 2.8 };
  CAMP_DEFS.forEach((cd, ci) => {
    const reg = REGION_ROSTER[CAMP_REGION[ci] || 'citadel'] || REGION_ROSTER.citadel;
    const comp = cd.boss ? ['boss', 'warrior', 'rogue', 'archer'] : ['warrior', 'rogue', 'archer'];
    const camp = { x: cd.x, z: cd.z, boss: cd.boss, snow: !!cd.snow, region: CAMP_REGION[ci] || 'citadel', mobs: [] };
    comp.forEach((role, k) => {
      if (cd.snow && role === 'boss') return;   /* v90: 설원 보스는 거대 얼음 골렘(별도 메시) */
      const src = reg[role] || role; const m = makeSkel(src, ROLE_H[role]) || makeSkel('blob/green_blob', ROLE_H[role]); if (!m) return;
      m.group.visible = false; sc.add(m.group);
      WILD.pool.push({ m, role, src: m && m.src ? m.src : src, hover: FOE_HOVER[src] || 0, active: false, dying: false, dieT: 0 });
      const a = k / comp.length * 6.28 + ci * 0.7; const r = 1.6 + (k % 2) * 1.4;
      const ent = spawnMob(role, cd.x + Math.cos(a) * r, cd.z + Math.sin(a) * r, cd.x, cd.z, src);
      if (ent) camp.mobs.push(ent);
    });
    if (cd.snow) buildSnowGolem(sc, camp);
    WILD.camps.push(camp);
  });
  // 보물 상자
  CHEST_DEFS.forEach(([x, z, tag], i) => {
    const o = W.cloneGltf(W.ASSETS.kk && W.ASSETS.kk.chest_gold ? W.ASSETS.kk.chest_gold : (W.ASSETS.kk && W.ASSETS.kk.crate_a_big) || { scene: null }, { h: 1.0, ry: i * 0.7, center: true });
    if (!o || !o.model) return; o.model.position.set(x, 0, z); sc.add(o.model);
    WILD.chests.push({ x, z, model: o.model, opened: false, respawn: 0, snow: tag === 'snow' });
  });
  // 갇힌 펫 우리
  const bars = new THREE.MeshStandardMaterial({ color: 0x8a6a3c, roughness: 0.7, metalness: 0.3 });
  CAGE_DEFS.forEach(([x, z], i) => {
    const grp = new THREE.Group(); grp.position.set(x, 0, z);
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 5), bars); bar.position.set(Math.cos(a) * 0.9, 0.85, Math.sin(a) * 0.9); grp.add(bar); }
    const top = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.06, 6, 16), bars); top.rotation.x = Math.PI / 2; top.position.y = 1.7; grp.add(top);
    const key = D.PET_KEYS[(i * 5 + 3) % D.PET_KEYS.length]; const pet = W.makePet(key, { height: 0.62, shadow: false });
    if (pet) { pet.group.position.set(0, 0, 0); grp.add(pet.group); }
    sc.add(grp);
    WILD.cages.push({ x, z, grp, pet, key, freed: false, t: i });
  });
  /* v90: 서리 설원 채집 수정 3개 — 가까이 가면 채집(코인+사탕+XP · 75초 뒤 재생) */
  WILD.snowHarvest = [];
  try {
    const hMat = new THREE.MeshStandardMaterial({ color: 0xa8f0ff, emissive: 0x3fc0ff, emissiveIntensity: 1.0, roughness: 0.12, metalness: 0.2, transparent: true, opacity: 0.95, flatShading: true });
    [[49.8, -75.2], [43.0, -72.0], [51.3, -69.3]].forEach(([hx, hz], i) => {
      const grp = new THREE.Group(); grp.position.set(hx, 0, hz);
      const g1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), hMat); g1.scale.set(1, 2.5, 1); g1.position.set(0, 0.78, 0); g1.rotation.z = 0.12; grp.add(g1);
      const g2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), hMat); g2.scale.set(1, 2.1, 1); g2.position.set(0.36, 0.5, 0.12); g2.rotation.z = -0.4; grp.add(g2);
      const g3 = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), hMat); g3.scale.set(1, 1.9, 1); g3.position.set(-0.34, 0.46, -0.08); g3.rotation.z = 0.42; grp.add(g3);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.0, 28), new THREE.MeshBasicMaterial({ color: 0x7fe0ff, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; grp.add(ring);
      let glow = null; try { glow = wild3dGlow(0x7fe0ff, 0.16, 0.8, { x: 0, y: 0.9, z: 0, own: true }); grp.add(glow); } catch (e) {} /* v165: 채집 수정 글로우 → 3D 다면체(점멸 opacity) */
      sc.add(grp);
      WILD.snowHarvest.push({ x: hx, z: hz, grp, ring, glow, alive: true, respawn: 0, t: i * 1.3, harvested: 0 });
    });
  } catch (e) {}
}
/* ================================================================ v121: 서리 수호자 — 거대 설원 예티(big/yeti · 얼음 틴트) + 푸른 얼음 오라 */
function buildSnowGolem(sc, camp){
  let m = null;
  try {
    const g = new THREE.Group();
    const mc = W.monClone('big/yeti', { h: 3.3, tint: 0x7fd0ff, tintK: 0.36, shadow: true });
    if (!mc) return null;
    if (mc.acts.idle) mc.acts.idle.play();
    g.add(mc.group);
    const coreMat = new THREE.MeshStandardMaterial({ color: 0x9ff0ff, emissive: 0x4fd0ff, emissiveIntensity: 1.3, roughness: 0.1, transparent: true, opacity: 0.95, flatShading: true });
    /* 푸른 얼음 오라: 지면 이중 링 + 회전 결정 + 글로우 스프라이트 */
    const ring1 = new THREE.Mesh(new THREE.RingGeometry(2.5, 3.05, 44), new THREE.MeshBasicMaterial({ color: 0x6fd8ff, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); ring1.rotation.x = -Math.PI / 2; ring1.position.y = 0.09; g.add(ring1);
    const ring2 = new THREE.Mesh(new THREE.RingGeometry(1.75, 1.95, 40), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); ring2.rotation.x = -Math.PI / 2; ring2.position.y = 2.3; g.add(ring2);
    let glow = null; try { glow = wild3dGlow(0x5fd0ff, 0.16, 3.4, { x: 0, y: 2.5, z: 0, own: true }); g.add(glow); } catch (e) {} /* v165: 서리 수호자 오라 → 3D 다면체 */
    const orbit = new THREE.Group(); orbit.position.y = 2.7;
    for (let k = 0; k < 3; k++) { const c2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), coreMat); c2.scale.set(1, 1.8, 1); const a2 = k / 3 * Math.PI * 2; c2.position.set(Math.cos(a2) * 2.25, Math.sin(a2 * 1.3) * 0.3, Math.sin(a2) * 2.25); orbit.add(c2); }
    g.add(orbit);
    g.visible = false; sc.add(g);
    m = { group: g, model: mc.model, mixer: mc.mixer, mats: mc.mats, acts: mc.acts, cur: null, flashT: 0, parts: { ring1, ring2, glow, orbit, core: null } };
  } catch (e) { return null; }
  const ent = { m, role: 'boss', src: 'big/yeti', snowBoss: true, hover: 0, active: false, dying: false, dieT: 0 };
  WILD.pool.push(ent); WILD.snowBoss = ent;
  return spawnSnowGolem(camp, ent);
}
function spawnSnowGolem(camp, ent){
  const P = ent || WILD.snowBoss; if (!P || !P.m) return null;
  P.active = true; P.dying = false; P.dieT = 0; P.sqT = 0; P.sqAmt = 0; P.group = P.m.group; P.m.group.visible = true; if (P.m._flashTo) clearTimeout(P.m._flashTo); unflash(P.m); P.m.flashT = 0;
  P.x = camp.x; P.z = camp.z + 0.4; P.hx = camp.x; P.hz = camp.z; P.ang = 0; P.ph = 0;
  const atk = Math.max(6, (W.heroGear ? W.heroGear().atk : 12)); P.maxHp = Math.round(atk * 48); P.hp = P.maxHp; P.sx = camp.x; P.sz = camp.z + 0.4; /* v92 시뮬: 설원 골렘 30→48 (전사 12.1s·숙련 10.4s → 19.4s·16.6s) */
  P.spd = 2.2; P.dmg = 18; P.atkCd = 0; P.atkT = 0; P.phase = ''; P.phaseT = 0; P.swingHit = true; P.wanderT = 2; P.state = 'idle';
  P.group.position.set(P.x, 0, P.z); P.group.rotation.y = Math.PI; P.group.scale.set(1, 1, 1); mobTele(P, false, 0);
  play(P.m, 'idle', 1, true);
  if (camp && camp.mobs.indexOf(P) < 0) camp.mobs.push(P);
  return P;
}
function harvestSnowCrystal(H){
  if (!H || !H.alive) return false;
  H.alive = false; H.grp.visible = false; H.respawn = 75; H.harvested = (H.harvested || 0) + 1; WILD.snowHarvested = (WILD.snowHarvested || 0) + 1;
  const g = D.game; const coins = 25 + Math.floor(Math.random() * 26); g.coins += coins; try { D.trackDaily && D.trackDaily('coinsEarned', coins); } catch (e) {}
  g.treats = (g.treats || 0) + 1; try { D.addHeroXp && D.addHeroXp(6); } catch (e) {}
  floatAt('+' + coins + ' 코인', H.x, 2.0, H.z, '#ffe033', true); floatAt('사탕 +1', H.x, 2.45, H.z, '#8fe6ff', true); /* v91: 짧은 단어 2줄 분리 */
  const Fd = W.field; if (Fd && Fd.fx) { Fd.fx.burst(H.x, 1.0, H.z, { color: 0x9fe8ff, count: 18, speed: 2.8, up: 2.6, size: 0.3, life: 0.6, tex: 'star_01' }); Fd.fx.ring(H.x, H.z, { color: 0x7fe0ff, r0: 0.3, r1: 2.2, life: 0.45 }); }
  try { Sfx().jingleWin && Sfx().jingleWin(); } catch (e) {}
  D.save(); UI.refreshHud && UI.refreshHud();
  return true;
}

/* v92(가상 플레이어 시뮬): 몹 HP = 공격력 × 배율 — 일반 6 · 정예(warrior) 9 · 캠프 보스 30 (전사 TTK 1.7s · 2.5s · 8.6s / 숙련 로그 1.5s · 2.2s · 7.5s) */
function mobMaxHpFor(role, _hatk){ return role === 'boss' ? Math.round(_hatk * 30) : role === 'warrior' ? Math.round(_hatk * 9) : Math.round(_hatk * 6); }
function respawnMobFrom(P, x, z, hx, hz){
  P.active = true; P.dying = false; P.dieT = 0; P.sqT = 0; P.sqAmt = 0; P.group = P.m.group; P.m.group.scale.set(1, 1, 1); P.m.group.visible = true; if (P.m._flashTo) clearTimeout(P.m._flashTo); unflash(P.m); P.m.flashT = 0; P.x = x; P.z = z; P.hx = hx; P.hz = hz; P.sx = x; P.sz = z; P.ang = Math.random() * 6.28; P.ph = Math.random() * 6.28; P.state = 'idle';
  { const _hatk = Math.max(6, (W.heroGear ? W.heroGear().atk : 12)); P.maxHp = mobMaxHpFor(P.role || 'rogue', _hatk); P.hp = P.maxHp; }
  P.atkCd = 0; P.atkT = 0; P.phase = ''; P.phaseT = 0; P.swingHit = true; P.wanderT = 1 + Math.random() * 2; P.group.position.set(x, 0, z); P.group.rotation.y = Math.PI; mobTele(P, false, 0);
  try { P.m.mixer.stopAllAction(); } catch (e) {} play(P.m, 'idle', 1, true);
  return P;
}
function spawnMob(role, x, z, hx, hz, src){
  const P = WILD.pool.find(q => q.role === role && (!src || q.src === src) && !q.active && !q.dying); if (!P) return null;
  respawnMobFrom(P, x, z, hx, hz);
  P.role = role; P.spd = role === 'boss' ? 2.6 : role === 'rogue' ? 4.6 : 3.0 + (role === 'warrior' ? 0.2 : 0.7); P.dmg = role === 'boss' ? 16 : role === 'warrior' ? 10 : 7;
  return P;
}
/* v142: 플로팅 숫자 미세 분산 — 연타로 같은 자리에 숫자가 겹치지 않게 5칸 황금각 순환 오프셋(무작위 난사 제거) */
const FLT_SPREAD = [[0, 0], [0.55, 0.26], [-0.55, 0.26], [0.32, -0.20], [-0.32, -0.20]];
let _fltSeq = 0;
function floatAt(text, x, y, z, color, big, crit){ try { if (UI.floatTextWorld && W.field.cam) { const _sp = FLT_SPREAD[(_fltSeq++) % FLT_SPREAD.length], _k = big ? 0.6 : 1; UI.floatTextWorld(text, x + _sp[0] * _k, y + _sp[1] * _k, z, color || '#FFF8EC', W.field.cam, { dur: crit ? 0.95 : 0.8, big: !!big, crit: !!crit }); } } catch (e) {} }

/* ================================================================ v88 — 돌발 레이드: 황금 보물 슬라임 (필드 광장 외곽) + 황금 빛기둥 + 슬림 이벤트 배너 */
const RAID_SPOTS = [[0, -25, '북쪽'], [26, -13, '북동쪽'], [-24, 8, '서쪽'], [4, 24, '남쪽'], [18, -19, '북동쪽'], [-19, -17, '북서쪽']];
function raidEnsureBuilt(){
  const R = WILD.raid; if (R.group) return;
  const Fd = W.field; const sc = Fd && Fd.scene; if (!sc) return;
  const g = new THREE.Group(); g.visible = false;
  /* v121: 황금 보물 슬라임 = Quaternius Ultimate Monsters blob/pink_blob 황금 틴트(2.7m) + 보물 왕관 + 회전 코인 고리 + 황금 빛기둥 */
  const mc = W.monClone('blob/pink_blob', { h: 2.7, tint: 0xffb81e, tintK: 0.88, emissive: 0x8a5200, emissiveI: 0.45, shadow: true });
  if (!mc) return;
  if (mc.acts.idle) mc.acts.idle.play();
  const body = mc.group; g.add(body);
  /* 보물 왕관: 금띠 + 보석(빨강·파랑) + 뾰족 5개 */
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xffd94a, roughness: 0.22, metalness: 0.85, emissive: 0x6a3e00, emissiveIntensity: 0.5, side: THREE.DoubleSide });
  const crown = new THREE.Group(); crown.position.set(0, 2.62, 0.12);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.24, 16, 1, true), crownMat); crown.add(band);
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; const sp2 = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 6), crownMat); sp2.position.set(Math.cos(a) * 0.46, 0.26, Math.sin(a) * 0.46); crown.add(sp2); }
  const gemR = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), new THREE.MeshStandardMaterial({ color: 0xff4a6a, emissive: 0x8a1020, emissiveIntensity: 0.8, roughness: 0.2 })); gemR.position.set(0, 0.02, 0.5); crown.add(gemR);
  const gemB = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), new THREE.MeshStandardMaterial({ color: 0x4ac8ff, emissive: 0x0e4a7a, emissiveIntensity: 0.8, roughness: 0.2 })); gemB.position.set(0.42, 0.02, 0.22); crown.add(gemB);
  g.add(crown);
  /* 회전하는 황금 코인 고리 + 아래 발광 */
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.07, 8, 44), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  halo.rotation.x = Math.PI / 2; halo.position.y = 1.5; g.add(halo);
  const glow = wild3dGlow(0xffd45e, 0.16, 2.1, { x: 0, y: 1.5, z: 0, own: true }); g.add(glow); /* v165: 황금 슬라임 오라 → 3D 다면체 */
  const tele = new THREE.Mesh(new THREE.RingGeometry(0.82, 1.0, 40), new THREE.MeshBasicMaterial({ color: 0xff6a3a, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); tele.rotation.x = -Math.PI / 2; tele.position.y = 0.08; tele.visible = false; g.add(tele);
  sc.add(g);
  /* 황금 빛기둥 (광장에서도 보이는 안내 기둥) */
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.95, 34, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd45e, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false })); beam.position.y = 17; beam.visible = false; sc.add(beam);
  const beam2 = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.4, 34, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffb02e, transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false })); beam2.position.y = 17; beam2.visible = false; sc.add(beam2);
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.4, 3.2, 48), new THREE.MeshBasicMaterial({ color: 0xffd45e, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.07; ring.visible = false; sc.add(ring);
  R.group = g; R.beam = beam; R.beam2 = beam2; R.ring = ring; R.mixer = mc.mixer; R.parts = { body, crown, halo, glow, tele, mats: mc.mats };
  let bn = document.getElementById('fieldRaidBanner');
  if (!bn) { bn = document.createElement('div'); bn.id = 'fieldRaidBanner'; bn.className = 'field-raid-banner'; bn.setAttribute('aria-live', 'polite'); (document.getElementById('hud') || document.body).appendChild(bn); }
  if (!bn._frbBound) { bn._frbBound = true; bn.addEventListener('click', function(e){ if (e.target && e.target.closest && e.target.closest('.frb-x')) { e.preventDefault(); e.stopPropagation(); raidBannerDismiss(); } }); }
  R.bannerEl = bn;
}
/* v91(?v=92): 돌발 레이드 배지 — 우선순위 큐로 동시 1개만. 다른 배지에 밀리면 대기 후 재개
   v113(#57666·#57677): 미니게임(오락실) 플레이 중 전면 숨김 + 1탭 × 닫기 + 6~8초 자동 페이드 */
function raidBannerInGame(){
  try {
    if (document.querySelector('#arcadePlay.show, #arcadeResult.show')) return true;
    if (W.arcade && (W.arcade.active || W.arcade.paused)) return true;
    /* v114(#57835): 오락실 허브·미니게임 단계·도감 등 어떤 모달이 열려 있어도 돌발 레이드 배너를 모달 위로 띄우지 않는다 */
    if (document.querySelector('.v9-modal.open, .v9-modal[aria-hidden="false"]')) return true;
  } catch (e) {}
  return false;
}
/* v142(#63539): 레이드 배너 위치를 HUD 열(좌상단 정보 칸 · 우상단 도구) 바로 아래로 자동 계산 — 우측 펼전 순서를 가리지 않는다 */
function raidBannerPlace(el){
  try {
    var top = 196;
    ['hudTL', 'hudTR'].forEach(function(id){ var n = document.getElementById(id); if (!n) return; try { var cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') return; } catch (e) {} var b = n.getBoundingClientRect(); if (b && b.height > 1) top = Math.max(top, Math.round(b.bottom) + 8); });
    el.style.setProperty('--v142-frb-top', top + 'px');
  } catch (e) {}
}
function raidBannerApply(){ const R = WILD.raid; const el = R && R.bannerEl; if (!el) return; if ((D.app && D.app.mode && D.app.mode !== 'field') || raidBannerInGame() || R.bannerDismissed) { el.className = 'field-raid-banner'; try { if (window.CPL && window.CPL.V125 && window.CPL.V125.placeFieldToast) window.CPL.V125.placeFieldToast(); } catch (e) {} try { if (window.CPL_FTUE && window.CPL_FTUE.reposition) window.CPL_FTUE.reposition(); } catch (e) {} return; } /* 필드 밖(던전·오락실)에서는 배지 숨김 */ raidBannerPlace(el); el.className = R.bannerCls || 'field-raid-banner'; el.innerHTML = R.bannerHtml || ''; try { if (window.CPL && window.CPL.V125 && window.CPL.V125.placeFieldToast) window.CPL.V125.placeFieldToast(); } catch (e) {} try { if (window.CPL_FTUE && window.CPL_FTUE.reposition) window.CPL_FTUE.reposition(); } catch (e) {} /* v149(#44059): 배너가 뜨거나 사라진 같은 프레임에 토스트 위치를 다시 계산 — 350ms tick 을 기다리지 않는다 · v150(#44069): FTUE 알약도 같은 프레임에 배너 아래로 */ }
function raidBannerHide(){ const R = WILD.raid; const el = R && R.bannerEl; if (el) el.className = 'field-raid-banner'; }
function raidBannerDismiss(){ const R = WILD.raid; if (!R) return; R.bannerDismissed = true; R.bannerT = 0; raidBannerClear(); raidBannerHide(); }
function raidBannerSet(cls, html){
  const R = WILD.raid; if (!R || !R.bannerEl || R.bannerDismissed) return;
  R.bannerCls = 'field-raid-banner ' + (cls || ''); R.bannerHtml = (html || '') + '<button type="button" class="frb-x" aria-label="레이드 알림 닫기"><svg class="v162-gl v162-gl-close" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button>';
  try { if (UI && UI.alert) UI.alert.show('raid', 60, raidBannerApply, raidBannerHide, 0); else raidBannerApply(); } catch (e) { raidBannerApply(); }
}
function raidBannerClear(){ try { if (UI && UI.alert) UI.alert.clear('raid'); else raidBannerHide(); } catch (e) {} }
function raidSpawn(){
  const R = WILD.raid; raidEnsureBuilt(); if (!R.group) return false;
  const Fd = W.field; const P = Fd.player;
  const spot = RAID_SPOTS[(R.count + Math.floor(Math.random() * RAID_SPOTS.length)) % RAID_SPOTS.length]; R.count++;
  const g = D.game; const atk = Math.max(8, (W.heroGear ? W.heroGear().atk : 12));
  const hp = Math.max(140, Math.round(atk * 50)); /* v92 시뮬: 레이드 슬라임 38→50 (전사 11.0s → 14.4s) */
  R.spot = spot; R.ent = { x: spot[0], z: spot[1], hx: spot[0], hz: spot[1], hp, maxHp: hp, active: true, awake: false, phase: '', phaseT: 0, spd: 2.3, dmg: 14, teleDur: 0.72, flashT: 0, swingHit: true, id: R.count };
  R.active = true; R.t = 0; R.dur = 72; R.dyingT = 0; R.killsAtLast = WILD.kills; R.bannerT = 7.0; R.bannerDismissed = false;
  R.group.visible = true; R.group.position.set(spot[0], 0, spot[1]); R.group.scale.setScalar(1); R.group.rotation.y = Math.PI;
  R.parts.tele.visible = false;
  R.beam.position.set(spot[0], 17, spot[1]); R.beam.visible = true; R.beam2.position.set(spot[0], 17, spot[1]); R.beam2.visible = true;
  R.ring.position.set(spot[0], 0.07, spot[1]); R.ring.visible = true;
  const dist = Math.round(Math.hypot(spot[0] - P.x, spot[1] - P.z));
  raidBannerSet('on spawn', '<span class="frb-kicker">돌발 레이드!</span><b>황금 보물 슬라임</b><em>' + spot[2] + ' ' + dist + 'm</em>');
  try { UI.toast('돌발 레이드! 황금 빛기둥이 가리키는 ' + spot[2] + '쪽으로 가 보세요!', 'good'); } catch (e) {}
  try { const S = window.GameAudio || {}; if (S.horn) S.horn(); if (S.roar) S.roar(); } catch (e) {}
  try { if (Fd.fx) { Fd.fx.ring(spot[0], spot[1], { color: 0xffd45e, r0: 1.2, r1: 7.0, life: 0.8, opacity: 1 }); Fd.fx.burst(spot[0], 2.0, spot[1], { color: 0xffe066, count: 28, speed: 4.2, up: 4.0, size: 0.34, life: 0.8, tex: 'star_01', grav: 4 }); } } catch (e) {}
  Fd.kick = Math.max(Fd.kick || 0, 0.35);
  try { if (navigator.vibrate && g.settings.vibration !== false) navigator.vibrate([20, 30, 40]); } catch (e) {}
  return true;
}
function raidHit(dmg){
  const R = WILD.raid; const E = R.ent; if (!R.active || !E || E.hp <= 0) return 0;
  dmg = Math.max(1, Math.round(dmg || 1));
  const crit = Math.random() < 0.18; if (crit) dmg = Math.max(1, Math.round(dmg * 1.6));
  E.hp -= dmg; E.flashT = 0.1; E.awake = true;
  R.parts.mats.forEach(mm => { if (mm.emissive) { mm.emissive.setHex(0xffffff); mm.emissiveIntensity = 1.5; } });
  floatAt(String(dmg), E.x, 3.5, E.z, crit ? '#FFE066' : '#FFFFFF', crit, crit); /* v183 (#44722): 별표 제거 — crit 플래그로 골드 위계 */
  const Fd = W.field; if (Fd.fx) Fd.fx.burst(E.x, 1.9, E.z, { color: 0xffe066, count: crit ? 10 : 5, speed: 2.6, up: 2.0, size: 0.26, life: 0.34, tex: 'star_01' });
  try { const S = window.GameAudio || {}; if (S.thud) S.thud(); } catch (e) {}
  if (E.hp <= 0) raidKill();
  return dmg;
}
function raidKill(){
  const R = WILD.raid; const E = R.ent; const Fd = W.field; const P = Fd.player; const g = D.game;
  E.hp = 0; R.active = false; R.dyingT = 0.65; WILD.kills++;
  R.parts.tele.visible = false; R.beam.visible = false; R.beam2.visible = false; R.ring.visible = false;
  /* 보상: 대량 코인 분수 + 확정 희귀~전설 장비/진화 사탕 */
  const coins = 140 + Math.floor(Math.random() * 90) + ((g.daily && g.daily.day) || 1) * 10; /* v94(?v=94 밸런스): 레이드 220+130 → 140+90 (평균 295→185, -37%) — 필드 분당 골드 과잉 교정 */
  const treats = 4 + Math.floor(Math.random() * 3);
  try { D.addHeroXp && D.addHeroXp(60); } catch (e) {}
  /* v105: 레이드 보상도 전부 드랍 아이템으로 — 전설 황금 기둥 + 장비 등급 빔 */
  const drops = [{ kind: 'coin', n: coins }, { kind: 'treat', n: treats }, { kind: 'goldcandy', n: 1 }];
  let eqTxt = ''; let eqId = null;
  try {
    const cls = (g.hero || {}).cls || 'knight'; g.hero.owned = g.hero.owned || {};
    const cand = [cls + '_w1', cls + '_s1', cls + '_w2']; const wt = { [cls + '_w1']: 0.55, [cls + '_s1']: 0.30, [cls + '_w2']: 0.15 };
    const pool = cand.filter(id => D.EQUIPS_BY_ID && D.EQUIPS_BY_ID[id] && !g.hero.owned[id]);
    if (pool.length) {
      let tot = 0; pool.forEach(id => tot += (wt[id] || 0.2)); let r = Math.random() * tot; eqId = pool[0];
      for (const id of pool) { r -= (wt[id] || 0.2); if (r <= 0) { eqId = id; break; } }
      const ee = D.EQUIPS_BY_ID[eqId];
      eqTxt = (ee.rarity === 'legend' ? '전설' : ee.rarity === 'epic' ? '영웅' : '희귀') + ' 장비 「' + ee.ko + '」';
      const _rid = eqId; drops.push({ kind: 'gear', n: 1, rarity: ee.rarity === 'legend' ? 'legend' : ee.rarity === 'epic' ? 'epic' : 'rare', text: eqTxt + ' 획득!', fn: () => { g.hero.owned[_rid] = true; try { UI.toast(eqTxt + ' 획득!', 'good'); } catch (er) {} } });
    } else if (D.EQUIPS_BY_ID && D.EQUIPS_BY_ID[cls + '_w2']) {
      const id = cls + '_w2'; g.hero.equipLv = g.hero.equipLv || {}; const lv = g.hero.equipLv[id] || 0;
      if (lv < 5) { g.hero.equipLv[id] = lv + 1; eqTxt = '전설 장비 「' + D.EQUIPS_BY_ID[id].ko + '」 +' + (lv + 1); }
      drops.push({ kind: 'gear', n: 1, rarity: 'legend', text: eqTxt + ' 강화!', fn: () => { try { UI.toast(eqTxt + ' 강화!', 'good'); } catch (er) {} } });
    }
  } catch (e) {}
  if (!eqTxt) { drops.push({ kind: 'treat', n: 3 }); eqTxt = '진화 사탕 +3'; }
  if (Fd.fx) {
    for (let i = 0; i < 7; i++) setTimeout(() => { try { if (Fd.fx) Fd.fx.burst(E.x + (Math.random() - 0.5) * 2.6, 2.2 + Math.random() * 1.6, E.z + (Math.random() - 0.5) * 2.6, { color: 0xffd84a, count: 22, speed: 4.6, up: 8.6, size: 0.36, life: 1.15, tex: 'star_01', grav: 12 }); } catch (e) {} }, 120 + i * 90);
    Fd.fx.ring(E.x, E.z, { color: 0xffd45e, r0: 0.6, r1: 6.8, life: 0.7, opacity: 1 });
    Fd.fx.ring(E.x, E.z, { color: 0xfff3c4, r0: 0.3, r1: 3.6, life: 0.5, opacity: 0.95 });
    Fd.fx.burst(E.x, 2.4, E.z, { color: 0xffe066, count: 44, speed: 5.6, up: 5.2, size: 0.34, life: 0.95, tex: 'star_01', grav: 9 });
  }
  try { wildSak3D('ko_finisher', { x: E.x, y: 2.4, z: E.z, color: 0xffd45e, size: 11 }); } catch (e) {}
  Fd.hitstop = Math.max(Fd.hitstop || 0, 0.18); Fd.slowmoT = Math.max(Fd.slowmoT || 0, 0.2); Fd.kick = Math.max(Fd.kick || 0, 0.6);
  if (W.Loot && W.Loot.drop) W.Loot.drop('field', drops, E.x, E.z, { boss: true });
  else { g.coins += coins; g.treats = (g.treats || 0) + treats; }
  try { UI.toast('황금 보물 슬라임 격파! 떨어진 황금 보물을 주워 보세요!', 'good'); } catch (e) {}
  R.bannerT = 3.4; R.bannerDismissed = false; raidBannerSet('on kill', '<span class="frb-kicker">레이드 격파!</span><b>+' + coins + ' 코인</b><em>' + eqTxt + '</em>');
  try { const S = window.GameAudio || {}; if (S.bossFanfare) S.bossFanfare(); else if (S.victory) S.victory(); if (S.jingleJackpot) S.jingleJackpot(); } catch (e) {}
  try { if (navigator.vibrate && g.settings.vibration !== false) navigator.vibrate([40, 30, 80]); } catch (e) {}
  R.next = 55 + Math.random() * 25; R.killsAtLast = WILD.kills;
  D.save(); UI.refreshHud && UI.refreshHud(); if (UI.updateHeroStatus) UI.updateHeroStatus();
}
function raidEscape(){
  const R = WILD.raid; R.active = false; R.dyingT = 0.45;
  if (R.beam) R.beam.visible = false; if (R.beam2) R.beam2.visible = false; if (R.ring) R.ring.visible = false; if (R.parts) R.parts.tele.visible = false;
  R.next = 32 + Math.random() * 20; R.killsAtLast = WILD.kills; R.bannerDismissed = true;
  try { UI.toast('황금 슬라임이 보물을 감추고 사라졌어요… 다음 레이드를 노려 보세요!', 'warn'); } catch (e) {}
  raidBannerClear();
}
function raidUpdate(dt, t){
  const R = WILD.raid; const Fd = W.field; const P = Fd.player; const g = D.game;
  if (!R.active && R.dyingT <= 0) {
    R.next -= dt;
    if (R.next <= 0 || (WILD.kills - R.killsAtLast) >= 26) { if (D.app && D.app.mode === 'field') raidSpawn(); }
    if (R.bannerT > 0) { R.bannerT -= dt; if (R.bannerT <= 0) raidBannerClear(); }
    return;
  }
  if (R.dyingT > 0) {
    R.dyingT -= dt; const u = Math.max(0, R.dyingT / 0.65);
    if (R.group) { R.group.scale.setScalar(Math.max(0.001, u)); R.group.position.y = (1 - u) * 0.8; }
    if (R.dyingT <= 0 && R.group) { R.group.visible = false; R.group.scale.setScalar(1); }
    return;
  }
  const E = R.ent; if (!E) return;
  R.t += dt;
  const dP = Math.hypot(P.x - E.x, P.z - E.z);
  /* 빛기둥·고리·왕관·고리 애니메이션 */
  if (R.beam) R.beam.material.opacity = 0.2 + 0.1 * Math.sin(t * 2.6);
  if (R.beam2) R.beam2.material.opacity = 0.07 + 0.04 * Math.sin(t * 1.8);
  if (R.ring) { R.ring.scale.setScalar(1 + 0.08 * Math.sin(t * 3.1)); R.ring.material.opacity = 0.42 + 0.26 * Math.sin(t * 3.3); }
  if (R.parts) { R.parts.halo.rotation.z = t * 1.7; R.parts.crown.rotation.y = Math.sin(t * 1.4) * 0.32; R.parts.glow.material.opacity = 0.12 + 0.04 * Math.sin(t * 4.2); }

  if (E.flashT > 0) { E.flashT -= dt; if (E.flashT <= 0) { R.parts.mats.forEach(mm => { if (mm && mm.emissive) { mm.emissive.setHex(mm.userData.baseE); mm.emissiveIntensity = mm.userData.baseEI; } }); } }

  /* AI: 9m 안이면 깨어나 추격 → 0.72초 예고 링 → 강타(3m) */
  if (!E.awake && dP < 8.5) { E.awake = true; try { UI.toast('황금 보물 슬라임이 반응했어요!', 'warn'); } catch (e) {} }
  if (E.awake && dP > 26) E.awake = false;
  if (E.awake) {
    const dx = P.x - E.x, dz = P.z - E.z; const dd = dP || 1;
    R.group.rotation.y = Math.atan2(dx, dz);
    if (E.phase === 'windup') {
      E.phaseT -= dt; R.parts.tele.visible = true; R.parts.tele.position.set(E.x, 0.08, E.z);
      const uu = 1 - Math.max(0, E.phaseT) / E.teleDur; R.parts.tele.scale.setScalar(3.0 * (0.6 + 0.4 * uu)); R.parts.tele.material.opacity = 0.25 + 0.55 * uu;
      R.parts.mats.forEach(mm => { if (mm.emissive) { mm.emissive.setHex(0xff5a2a); mm.emissiveIntensity = 0.5 + 0.6 * uu; } });
      if (E.phaseT <= 0) {
        E.phase = 'swing'; E.phaseT = 0.22; E.swingHit = false; R.parts.tele.visible = false;
        if (Fd.fx) Fd.fx.ring(E.x, E.z, { color: 0xff8a3a, r0: 0.3, r1: 3.2, life: 0.32, opacity: 0.9 });
      }
    } else if (E.phase === 'swing') {
      E.phaseT -= dt;
      if (!E.swingHit) {
        if (dd > 2.2) { const nx = E.x + dx / dd * E.spd * 1.4 * dt, nz = E.z + dz / dd * E.spd * 1.4 * dt; if (W.canWalk(nx, nz)) { E.x = nx; E.z = nz; } }
        if (E.phaseT <= 0.12) { E.swingHit = true;
          if (dd <= 3.0) { hurtHero(E.dmg, E); if (Fd.fx) Fd.fx.ring(E.x, E.z, { color: 0xffb03a, r0: 0.4, r1: 3.6, life: 0.36, opacity: 0.95 }); Fd.kick = Math.max(Fd.kick || 0, 0.4); try { const S = window.GameAudio || {}; if (S.thud) S.thud(); } catch (e) {} }
        }
      }
      if (E.phaseT <= 0) { E.phase = 'cool'; E.phaseT = 1.05; }
    } else if (E.phase === 'cool') {
      E.phaseT -= dt; if (dd > 3.0) { const nx = E.x + dx / dd * E.spd * dt, nz = E.z + dz / dd * E.spd * dt; if (W.canWalk(nx, nz)) { E.x = nx; E.z = nz; } }
      if (E.phaseT <= 0 && dd < 3.4) { E.phase = 'windup'; E.teleDur = 0.72; E.phaseT = E.teleDur; }
    } else if (dd > 3.0) {
      const nx = E.x + dx / dd * E.spd * dt, nz = E.z + dz / dd * E.spd * dt; if (W.canWalk(nx, nz)) { E.x = nx; E.z = nz; }
    } else { E.phase = 'windup'; E.teleDur = 0.72; E.phaseT = E.teleDur; }
  } else if (E.phase === 'windup') { E.phase = ''; R.parts.tele.visible = false; }
  /* 점프 젤리 바운드 + 흔들림 */
  const hop = Math.abs(Math.sin(t * 3.2)) * 0.2; R.group.position.set(E.x, hop, E.z);
  const sc = 1 + 0.05 * Math.sin(t * 6.4);
  R.parts.body.scale.set(sc, 1 / sc, sc);
  if (R.mixer) R.mixer.update(dt);
  /* 시간 초과 → 도망 */
  if (R.t >= R.dur) { raidEscape(); return; }
  /* 슬림 이벤트 배너 갱신 (0.25초) */
  R.hudT -= dt; R.bannerT -= dt;
  if (R.bannerT <= 0 && !R.bannerDismissed) { R.bannerDismissed = true; raidBannerClear(); raidBannerHide(); } /* v113: 6~8초 뒤 자동 페이드 아웃(다음 스폰·격파 때 재등장) */
  if (R.hudT <= 0) {
    R.hudT = 0.25;
    if (R.bannerEl && !R.bannerDismissed) {
      const left = Math.max(0, Math.ceil(R.dur - R.t)); const dist = Math.round(dP);
      if (R.t < 3.8) { /* 출현 강조 배너 유지 */ }
      else { raidBannerSet('on live', '<span class="frb-kicker">돌발 레이드</span><b>황금 슬라임</b><em>' + (E.awake ? '교전 중' : (R.spot[2] + ' ' + dist + 'm')) + ' · ' + left + '초</em>'); }
    }
  }
}
/* v9.4: 해골 궁수 발광 화살 — 실제로 날아가 명중하는 마법 화살 메시 */
function makeArrowMesh(){
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.62), new THREE.MeshBasicMaterial({ color: 0xe6ccff })); shaft.position.z = 0.06; g.add(shaft);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 6), new THREE.MeshBasicMaterial({ color: 0xfff2b0 })); tip.rotation.x = Math.PI / 2; tip.position.z = 0.48; g.add(tip);
  const fletch = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.16), new THREE.MeshBasicMaterial({ color: 0xff7ad0 })); fletch.position.z = -0.26; g.add(fletch);
  const glow = wild3dGlow(0xc58bff, 0.2, 0.45, { own: true }); glow.position.z = 0.2; g.add(glow); /* v165: 마법 화살 글로우 → 3D 다면체 */
  g.visible = false; g.userData.glow = glow; return g;
}
function spawnArrow(M){
  const Fd = W.field; const P = Fd.player; if (!Fd || !Fd.scene) return;
  if (!WILD._arrowRoot) { WILD._arrowRoot = new THREE.Group(); Fd.scene.add(WILD._arrowRoot); }
  let A = WILD.arrows.find(q => !q.alive);
  if (!A) { const mesh = makeArrowMesh(); WILD._arrowRoot.add(mesh); A = { alive: false, mesh }; WILD.arrows.push(A); }
  A.alive = true; A.sx = M.x; A.sz = M.z; A.tx = P.x; A.tz = P.z; A.t = 0; A.dur = Math.max(0.24, Math.hypot(P.x - M.x, P.z - M.z) / 17); A.dmg = Math.round(M.dmg * 0.7);
  A.mesh.visible = true; A.mesh.position.set(M.x, 1.15, M.z); A.mesh.lookAt(P.x, 1.05, P.z);
  try { Sfx().bowShot && Sfx().bowShot(); } catch (e) {}
  if (Fd.fx) Fd.fx.burst(M.x, 1.2, M.z, { color: 0xc58bff, count: 8, speed: 1.8, up: 1.2, size: 0.24, life: 0.4, tex: 'magic_01' });
}

/* ---------------- v81(#54235): 필드 위에 시트·시트·미니게임 오버레이가 열려 있으면 몬스터 AI 정지 + 플레이어 무적 ---------------- */
function wildUiPaused(){
  try {
    if (D.app && D.app.mode !== 'field') return true;
    if (W.arcade && (W.arcade.active || W.arcade.paused)) return true;
    if (document.querySelector('.v9-modal.open')) return true;            /* 가방·도감·상점·오락실 허브·월드맵·설정·출석 등 모든 시트 */
    if (document.querySelector('#arcadePlay.show, #arcadeResult.show')) return true;
    if (document.body && (document.body.classList.contains('aeg-open') || document.body.classList.contains('creator-open'))) return true;
    const egg = document.getElementById('aquaEggModal'); if (egg && egg.classList.contains('open')) return true;
    const rm = document.getElementById('v101Roadmap'); if (rm && rm.classList.contains('open')) return true;
    const aux = document.getElementById('arcadePause'); if (aux && aux.open) return true;
    return false;
  } catch (e) { return false; }
}
W.wildUiPaused = wildUiPaused;
/* ---------------- 매 프레임: 몬스터 AI · 상자 · 우리 ---------------- */
function updateWild(dt){
  const Fd = W.field; if (!Fd || !Fd.scene) return;
  if (D.app.mode !== 'field') return;
  /* v81(#54235): 오버레이 열림 = 필드 몬스터 완전 일시정지(이동·공격·화살·상자·회복 타이머 모두 정지) */
  const _uiP = wildUiPaused(); WILD._uiPaused = _uiP; if (_uiP) return;
  if (!WILD._ecoBuilt) { W.initWildV93(); if (!WILD._ecoBuilt) return; }
  /* v83: 보스 격파 슬로모 — 야생 몬스터·화살·상자도 같은 배율로 감속 */
  if ((Fd.slowmoT || 0) > 0) dt *= 0.28;
  const P = Fd.player; const g = D.game; const t = (WILD.t += dt);
  const level = g.hero?.lvl || 1, gearLevel = g.hero?.gearLv || 1;
  if (P.hp == null || P.hpLevel !== level || P.hpGearLevel !== gearLevel) {
    P.hpLevel = level;
    P.hpGearLevel = gearLevel;
    W.syncHeroHealth();
  }
  const pSafe = Math.hypot(P.x, P.z) < WILD.safeR;
  // 몬스터
  for (const M of WILD.pool) {
    if (!M.active) continue;
    if (M.dying) { M.dieT -= dt; if (M.dieT > 0) { M.m.mixer.update(dt); } else { M.dying = false; M.active = false; M.m.group.visible = false; M.hp = 0; if (M.state === 'chase' && !M.boss) {} } continue; }
    if (M.flashT > 0) { M.flashT -= dt; if (M.flashT <= 0) unflash(M.m); }
    const dHome = Math.hypot(M.x - M.hx, M.z - M.hz), dP = Math.hypot(P.x - M.x, P.z - M.z);
    const leash = pSafe || dHome > 26;
    if (leash && M.phase) { M.phase = ''; M.phaseT = 0; mobTele(M, false, 0); }
    if (!leash && dP < 12.5 && !pSafe) M.state = 'chase';
    else if (dP > 20 || leash) M.state = 'idle';
    if (M.state === 'chase') {
      const stopD = M.role === 'archer' ? 7.5 : 1.7;
      if (M.phase === 'windup') {
        /* v9.9: 0.45초 예고 — 붉은 틴트 + 붉은 바닥 링/부채꼴이 차오르고, 웅크리며 뒤로 당김 → 그 사이에 피하면 회피! */
        /* v83: 보스는 0.72초 대형 예고 링(채움 원 + 경고 이중 링)으로 강화 */
        M.phaseT -= dt; M.group.rotation.y = Math.atan2(P.x - M.x, P.z - M.z);
        const uu = clamp(1 - M.phaseT / (M.teleDur || 0.45), 0, 1); mobTele(M, true, uu);
        play(M.m, 'idle', 1);
        if (dP > (M.role === 'archer' ? 13 : 4.2)) { M.phase = ''; mobTele(M, false, 0); }
        else if (M.phaseT <= 0) {
          M.phase = 'swing'; M.phaseT = 0.24; M.swingHit = false; mobTele(M, false, 0);
          play(M.m, M.role === 'archer' ? 'cast' : 'atk', 1.7, true);
          if (M.role === 'archer') spawnArrow(M);
          if (Fd.fx) Fd.fx.ring(M.x + Math.sin(M.group.rotation.y) * 1.0, M.z + Math.cos(M.group.rotation.y) * 1.0, { color: 0xff6a5a, r0: 0.3, r1: M.role === 'archer' ? 1.0 : 1.8, life: 0.28 });
          try { Sfx().whoosh && Sfx().whoosh(0); Sfx().moleTap && 0; } catch (e) {}
        }
      } else if (M.phase === 'swing') {
        /* v9.9: 실제 스윙 — 앞으로 돌진 + 타격 프레임(0.12s)에 데미지 + 붉은/흰 검기 아크 */
        M.phaseT -= dt;
        const dirx = Math.sin(M.group.rotation.y), dirz = Math.cos(M.group.rotation.y);
        if (!M.swingHit) {
          if (M.role !== 'archer' && dP > 1.25) { const nx = M.x + dirx * 6.4 * dt, nz = M.z + dirz * 6.4 * dt; const po = W.pushOutSolid ? W.pushOutSolid(nx, nz, 0.4) : [nx, nz]; M.x = po[0]; M.z = po[1]; }
          if (M.phaseT <= 0.12) {
            M.swingHit = true;
            if (M.role !== 'archer') {
              const dx2 = P.x - M.x, dz2 = P.z - M.z; const d2 = Math.hypot(dx2, dz2) || 1; const dot = (dx2 * dirx + dz2 * dirz) / d2;
              if (Fd.fx) Fd.fx.burst(M.x + dirx * 1.2, 1.05, M.z + dirz * 1.2, { color: 0xff9a7a, count: 10, speed: 3.0, up: 1.7, size: 0.28, life: 0.32, tex: 'star_08' });
              if (d2 <= 2.45 && dot > 0.05) hurtHero(M.dmg, M);
            }
          }
        }
        if (M.phaseT <= 0) { M.phase = 'cool'; M.phaseT = M.role === 'archer' ? 1.5 : 0.8; }
      } else if (M.phase === 'cool') {
        M.phaseT -= dt;
        if (dP > stopD) { M.phase = ''; }
        else { M.group.rotation.y = Math.atan2(P.x - M.x, P.z - M.z); play(M.m, 'idle', 1); if (M.phaseT <= 0) { M.phase = 'windup'; M.teleDur = M.role === 'boss' ? 0.72 : 0.45; M.phaseT = M.teleDur; } }
      } else if (dP > stopD) {
        const dx = (P.x - M.x) / dP, dz = (P.z - M.z) / dP; const nx = M.x + dx * M.spd * dt, nz = M.z + dz * M.spd * dt; if (W.canWalk(nx, nz)) { M.x = nx; M.z = nz; } M.group.rotation.y = Math.atan2(dx, dz); play(M.m, M.role === 'archer' && dP < 9 ? 'idle' : 'run', 1.15 + Math.min(0.5, M.spd * 0.06));
      } else {
        M.group.rotation.y = Math.atan2(P.x - M.x, P.z - M.z); play(M.m, 'idle', 1); M.phase = 'windup'; M.teleDur = M.role === 'boss' ? 0.72 : 0.45; M.phaseT = M.teleDur; mobTele(M, false, 0);
      }
      if (W.pushOutSolid) { const po = W.pushOutSolid(M.x, M.z, 0.4); M.x = po[0]; M.z = po[1]; }
    } else {
      M.wanderT -= dt; if (M.wanderT <= 0) { M.wanderT = 2 + Math.random() * 3; M.ang = Math.random() * 6.28; M.moving = Math.random() < 0.6; }
      if (M.moving) { const nx = M.x + Math.sin(M.ang) * 0.9 * dt, nz = M.z + Math.cos(M.ang) * 0.9 * dt; if (Math.hypot(nx - M.hx, nz - M.hz) < 4 && W.canWalk(nx, nz)) { M.x = nx; M.z = nz; } M.group.rotation.y = M.ang; play(M.m, 'walk', 0.9); }
      else play(M.m, 'idle', 1);
      if (dHome > 22) { const dx = (M.hx - M.x) / dHome, dz = (M.hz - M.z) / dHome; M.x += dx * M.spd * 0.7 * dt; M.z += dz * M.spd * 0.7 * dt; }
      if (W.pushOutSolid) { const po = W.pushOutSolid(M.x, M.z, 0.4); M.x = po[0]; M.z = po[1]; }
      M.hp = Math.min(M.maxHp, M.hp + dt * 3);
    }
    /* v80: 피격 스쿼시·스트레치 — 맞은 순간 세로로 눌리고 가로로 퍼졌다가 0.13초 만에 복원 */
    if (M.sqT > 0) { M.sqT -= dt; const _sq = Math.max(0, M.sqT / 0.13); const _sv = Math.sin(_sq * Math.PI) * (M.sqAmt || 0.22); M.group.scale.set(1 + _sv * 0.55, 1 - _sv, 1 + _sv * 0.55); if (M.sqT <= 0) M.group.scale.set(1, 1, 1); }
    M.group.position.set(M.x, M.hover ? M.hover + Math.sin(t * 2.4 + (M.ph || 0)) * 0.12 : 0, M.z); M.m.mixer.update(dt);
    if (M.snowBoss && M.m.parts) { const pz2 = M.m.parts; pz2.orbit.rotation.y = t * 1.2; pz2.ring1.rotation.z = t * 0.4; pz2.ring2.rotation.z = -t * 0.7; pz2.ring1.material.opacity = 0.32 + 0.16 * Math.sin(t * 2.3); if (pz2.glow) pz2.glow.material.opacity = 0.12 + 0.04 * Math.sin(t * 3.1); if (pz2.core) pz2.core.material.emissiveIntensity = 1.1 + 0.35 * Math.sin(t * 4.2); }
  }
  // v9.4: 궁수 발광 화살 비행 · 명중
  for (const A of WILD.arrows) {
    if (!A.alive) continue;
    A.t += dt; const u = Math.min(1, A.t / A.dur);
    const ax = A.sx + (A.tx - A.sx) * u, az = A.sz + (A.tz - A.sz) * u; const ay = 1.15 + Math.sin(u * Math.PI) * 0.55 - u * 0.12;
    A.mesh.position.set(ax, ay, az);
    if (A.mesh.userData.glow) A.mesh.userData.glow.material.opacity = 0.18 + 0.05 * Math.sin(t * 30 + ax);
    if (Fd.fx && Math.random() < 0.4) Fd.fx.burst(ax, ay, az, { color: 0xc58bff, count: 1, speed: 0.5, up: 0.3, size: 0.17, life: 0.24, tex: 'magic_01' });
    if (u >= 1) { A.alive = false; A.mesh.visible = false; if (Fd.fx) Fd.fx.burst(A.tx, 1.1, A.tz, { color: 0xc58bff, count: 7, speed: 1.7, up: 1.2, size: 0.22, life: 0.32, tex: 'magic_01' }); if (Math.hypot(P.x - A.tx, P.z - A.tz) <= 0.85) hurtHero(A.dmg, null); }
  }
  // 보물 상자 열기 (가까이 가면)
  for (const C of WILD.chests) {
    if (C.opened) { C.respawn -= dt; if (C.respawn <= 0) { C.opened = false; C.model.visible = true; } continue; }
    C.model.position.y = Math.sin(t * 2 + C.x) * 0.04;
    /* v80: 보물상자 주변 부드러운 반짝이 — 8m 안일 때만, 0.9~1.7초 간격 2개 */
    if (Fd.fx && Math.hypot(P.x - C.x, P.z - C.z) < 8) { C.sparkT = (C.sparkT || 0) - dt; if (C.sparkT <= 0) { C.sparkT = 0.9 + Math.random() * 0.8; Fd.fx.burst(C.x + (Math.random() - 0.5) * 0.7, 0.78 + Math.random() * 0.35, C.z + (Math.random() - 0.5) * 0.7, { color: 0xffe08a, count: 2, speed: 0.5, up: 1.1, size: 0.2, life: 0.6, tex: 'star_01' }); } }
    if (Math.hypot(P.x - C.x, P.z - C.z) < 1.7) openChest(C);
  }
  // v90: 서리 설원 채집 수정 — 접근 시 채집 · 75초 뒤 재생
  if (WILD.snowHarvest) for (const H of WILD.snowHarvest) {
    if (!H.alive) { H.respawn -= dt; if (H.respawn <= 0) { H.alive = true; H.grp.visible = true; H.grp.scale.setScalar(0.01); H.growT = 0; } continue; }
    if (H.growT != null && H.growT < 1) { H.growT = Math.min(1, H.growT + dt * 2.4); H.grp.scale.setScalar(0.01 + 0.99 * H.growT); }
    const dH = Math.hypot(P.x - H.x, P.z - H.z);
    if (dH < 26) { H.grp.rotation.y = t * 0.8 + H.t; if (H.glow) H.glow.material.opacity = 0.12 + 0.04 * Math.sin(t * 3 + H.t); if (H.ring) H.ring.scale.setScalar(1 + 0.08 * Math.sin(t * 2.4 + H.t)); }
    if (dH < 1.75) harvestSnowCrystal(H);
  }
  // 갇힌 펫 구출
  for (const Cg of WILD.cages) {
    if (Cg.freed) { if (Cg.pet) { Cg.pet.group.position.y = Math.abs(Math.sin(t * 6)) * 0.18; } continue; }
    if (Cg.pet) { Cg.pet.group.rotation.y = Math.sin(t * 1.4 + Cg.t) * 0.5; }
    if (Math.hypot(P.x - Cg.x, P.z - Cg.z) < 1.5) freeCage(Cg);
  }
  /* v92 시뮬: 캠프 리스폰 — 캠프 전멸 후 45초(설원 90초) 뒤 플레이어가 30m 밖이면 재소환. 리스폰이 없어 필드 48마리가 3.6~5.5분에 전멸하고 이후 10여 분간 빈 필드가 되던 문제 해결 */
  for (const c of WILD.camps) {
    if (!c.mobs || !c.mobs.length) continue;
    let aliveN = 0; for (const M of c.mobs) if (M.active && !M.dying) { aliveN++; break; }
    if (aliveN > 0) { c.restT = 0; c.restWait = 0; continue; }
    if (!c.restWait) { c.restWait = c.snow ? 90 : 45; c.restT = c.restWait; continue; }
    c.restT -= dt;
    if (c.restT > 0) continue;
    if (Math.hypot(P.x - c.x, P.z - c.z) < 30) { c.restT = 0.25; continue; }
    for (const M of c.mobs) {
      if (M.active || M.dying) continue;
      if (M.snowBoss) spawnSnowGolem(c, M); else respawnMobFrom(M, M.sx != null ? M.sx : c.x, M.sz != null ? M.sz : c.z, c.x, c.z);
    }
    c.restWait = 0; c.restT = 0;
  }
  // v88: 돌발 레이드 (황금 보물 슬라임)
  try { raidUpdate(dt, t); } catch (e) { try { window.__v88err = 'raid:' + (e && e.stack || e); } catch (er) {} }
  // 안전지대 밖 체력 자연 회복
  if (t - WILD.lastHurtT > 4.5 && P.hp < P.maxHp) P.hp = Math.min(P.maxHp, P.hp + dt * 5);
}
function hurtHero(dmg, M){
  const Fd = W.field; const P = Fd.player; if (P.hp == null) return;
  /* v81(#54235): 시트·미니게임 오버레이가 열려 있는 동안 무적 */
  if (WILD._uiPaused || wildUiPaused()) return;
  const g = D.game; if (Fd.dodgeT > 0 || g.flags?.god) return;
  /* v83: 피격 직후 0.75s 짧은 무적(깜빡임) — 연속 피격 폭사 방지 */
  if ((Fd.invulnT || 0) > 0) return;
  dmg = W.heroDamageTaken(P, dmg);
  P.hp = Math.max(0, P.hp - dmg); WILD.lastHurtT = WILD.t;
  /* v44(?v=44): 피격·넉백이 시선을 뒤집지 못하게 잠금 — Sticky Target Lock 유지 (#47938) */
  Fd.facingLockT = Math.max(Fd.facingLockT || 0, 0.9);
  floatAt('-' + dmg, P.x, 2.0, P.z, '#ff8a7a');
  try { Sfx().hurt && Sfx().hurt(); } catch (e) {}
  if (navigator.vibrate && g.settings.vibration !== false) { try { navigator.vibrate(18); } catch (e) {} }
  Fd.kick = 0.25; Fd.heroSquash = 0.4; Fd.heroSquashDir = -1;
  /* v9.9: 피격 리코일 — 맞은 반대 방향으로 넉백 + 붉은 충격 링 */
  if (M) { const ax = P.x - M.x, az = P.z - M.z; const al = Math.hypot(ax, az) || 1; P.vx = (P.vx || 0) + ax / al * 6.5; P.vz = (P.vz || 0) + az / al * 6.5; }
  Fd.hurtFlashT = 0.3; Fd.invulnT = 0.75;
  if (Fd.fx) Fd.fx.ring(P.x, P.z, { color: 0xff6a5a, r0: 0.3, r1: 1.5, life: 0.26 });
  if (P.hp <= 0) { P.hp = P.maxHp; P.x = 0; P.z = 5.6; P.vx = 0; P.vz = 0; UI.toast('해골들에게 둘러싸였지만 광장에서 다시 일어났어요!', 'warn'); if (Fd.fx) Fd.fx.ring(0, 5.6, { color: 0xffe08a, r0: 0.3, r1: 3.0, life: 0.6 }); }
  UI.updateHeroStatus && UI.updateHeroStatus();
}
function hitMob(M, dmg, opt){
  const Fd = W.field; const P = Fd.player; opt = opt || {};
  dmg = Math.max(1, Math.round(dmg || 1)); /* v10.0: 0 데미지 팝업 금지 */
  const crit = Math.random() < 0.15; if (crit) dmg = Math.max(1, Math.round(dmg * 1.7));
  /* v44(?v=44): 타격한 적을 Sticky Target Lock 으로 고정 — 기존 락이 없거나 이 적이 락 대상일 때만 (다른 적 공격으로 시선 뺏김 방지) */
  try { if (W.lockTarget) { const _cur = W.getLockedTarget ? W.getLockedTarget('field') : null; if (!_cur || _cur === M) W.lockTarget('field', M); } } catch (e) {}
  M.hp -= dmg; flash(M.m, 0.09); M.sqT = 0.13; M.sqAmt = crit ? 0.36 : 0.22; M.state = 'chase';
  const dx = M.x - P.x, dz = M.z - P.z; const dd = Math.hypot(dx, dz) || 1; const kb = opt.kb != null ? opt.kb : 1.0; M.x += dx / dd * kb; M.z += dz / dd * kb;
  floatAt(String(dmg), M.x, 1.75, M.z, crit ? '#FFE066' : '#FFFFFF', crit, crit); /* v183 (#44722): 별표 제거 — crit 플래그로 골드 위계 */
  /* v142: 적 피격 레이어 — 같은 프레임 다중 타격에 보이스가 쏠리지 않게 90ms 스로틀 */
  try { if (Sfx().monsterHurt) { const _hn = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); if (_hn - (hitMob._hurtSfxAt || -1e9) > 90) { hitMob._hurtSfxAt = _hn; Sfx().monsterHurt(); } } } catch (e) {}
  if (Fd.fx && Math.random() < 0.6) Fd.fx.burst(M.x, 1.0, M.z, { color: 0xfff0d8, count: crit ? 6 : 3, speed: 2.0, up: 1.6, size: 0.22, life: 0.32, tex: 'smoke_03' });
  if (M.hp <= 0) killMob(M);
  return { dmg, crit };
}
function killMob(M){
  const Fd = W.field; const P = Fd.player; const g = D.game;
  M.dying = true; M.dieT = 0.6; M.hp = 0; M.state = 'dead'; M.sqT = 0.17; M.sqAmt = 0.42; play(M.m, 'die', 1.7, true);
  WILD.kills++; g.flags = g.flags || {};
  const boss = M.role === 'boss';
  const snowB = !!M.snowBoss;
  /* v105: RPG 정석 드랍 — 코인·진화 사탕·물약·부적을 발밑에 실제 아이템으로 떨어뜨린다 (2회 바운스 → 등급별 빛기둥 → 자석 흡입 → 합산 팝) */
  const coins = Math.round((boss ? 45 : 9) + Math.random() * (boss ? 25 : 8));
  const drops = [{ kind: 'coin', n: coins }];
  if (Math.random() < (boss ? 1 : 0.24)) drops.push({ kind: 'treat', n: boss ? 3 : 1 });
  if (Math.random() < (boss ? 1 : 0.12)) drops.push({ kind: 'scroll', n: 1 });
  if (Math.random() < (boss ? 0.55 : 0.12)) drops.push({ kind: 'potion', n: 1 });
  if (Math.random() < (boss ? 0.4 : 0.07)) drops.push({ kind: 'charm', n: 1 });
  if (boss) { D.addHeroXp(20); }
  if (snowB) {
    /* v105: 서리 수호자 격파 보상 — 코인·사탕·희귀 장비도 드랍으로 */
    const bCoins = 140 + Math.floor(Math.random() * 60); try { D.addHeroXp(40); } catch (e) {}
    drops.push({ kind: 'coin', n: bCoins }, { kind: 'treat', n: 4 });
    let eqTxt2 = ''; try { const cls = (g.hero || {}).cls || 'knight'; g.hero.owned = g.hero.owned || {}; const cand = [cls + '_w1', cls + '_s1']; const id0 = cand.find(id => D.EQUIPS_BY_ID && D.EQUIPS_BY_ID[id] && !g.hero.owned[id]); if (id0) { const ee = D.EQUIPS_BY_ID[id0]; eqTxt2 = (ee.rarity === 'legend' ? '전설' : ee.rarity === 'epic' ? '영웅' : '희귀') + ' 장비 「' + ee.ko + '」'; drops.push({ kind: 'gear', n: 1, rarity: ee.rarity === 'legend' ? 'legend' : ee.rarity === 'epic' ? 'epic' : 'rare', text: eqTxt2 + ' 획득!', fn: () => { g.hero.owned[id0] = true; try { UI.toast(eqTxt2 + ' 획득!', 'good'); } catch (er) {} } }); } else { drops.push({ kind: 'goldcandy', n: 1 }); } } catch (e) {}
    WILD.snowBossKills = (WILD.snowBossKills || 0) + 1;
    /* v110: 서리 수호자(설원 보스) — 미보유 공룡이 있으면 공룡 알 100% 확정 드랍(전설 황금 빛기둥 7m · '공룡 알 획득!' POP · 부화 연출) */
    try {
      const dk = D.dinoPick ? D.dinoPick(['rare', 'legendary']) : null;
      if (dk) {
        drops.unshift({ kind: 'dinoegg', n: 1, rarity: 'legend', nm: '공룡 알', col: 0xFFC83D, popCol: '#FFD43B', text: '공룡 알 획득!', hold: 1.5, fn: () => {
          try { D.grantPet(dk, { allowDup: true }); D.save && D.save(); } catch (er) {}
          try { UI.toast('공룡 「' + D.PETS[dk].ko + '」 부화 성공! (' + D.dinoCount() + '/' + D.DINO_KEYS.length + ')', 'good'); } catch (er) {}
          try { W.spawnPartyPets && W.spawnPartyPets(); } catch (er) {}
          try { window.CPL_POP && window.CPL_POP.show('공룡 알 획득!', D.PETS[dk].ko + ' 부화 성공', 'levelup', window.innerWidth * 0.5, window.innerHeight * 0.42); } catch (er) {}
          try { Sfx().eggHatch && Sfx().eggHatch(); } catch (er) {} /* v111: 전설 공룡 알 부화 팡파르 */
          try { if (UI.poke) UI.poke({ key: dk, title: '공룡 알 부화!', text: D.PETS[dk].ko + '가 도감 ' + D.codexCount() + '/' + D.PET_TOTAL + '에 등록되었어요!' }); } catch (er) {}
          try { if (D.advanceStory) D.advanceStory('friend'); } catch (er) {}
        } });
      }
    } catch (e) {}
    try { UI.toast('서리 수호자 격파! 떨어진 보물을 주워 보세요!', 'good'); } catch (e) {}
    try { Sfx().bossFanfare && Sfx().bossFanfare(); Sfx().jingleJackpot && Sfx().jingleJackpot(); } catch (e) {}
  }
  if (W.Loot && W.Loot.drop) W.Loot.drop('field', drops, M.x, M.z, { boss: !!boss || snowB });
  else { drops.forEach(d => { if (d.kind === 'coin') { g.coins += d.n; D.trackDaily && D.trackDaily('coinsEarned', d.n); } else if (d.kind === 'treat') g.treats = (g.treats || 0) + d.n; else if (d.kind === 'potion') g.potions = (g.potions || 0) + d.n; else if (d.kind === 'charm') g.charms = (g.charms || 0) + d.n; else if (d.kind === 'goldcandy') g.evoGold = (g.evoGold || 0) + d.n; else if (d.kind === 'scroll') D.addHeroXp(6 * d.n); }); }
  if (Fd.fx) { Fd.fx.burst(M.x, 1.0, M.z, { color: 0xf2ead8, count: boss ? 24 : 10, speed: boss ? 3.6 : 2.4, up: 2.4, size: boss ? 0.34 : 0.26, life: 0.5, tex: 'smoke_03' }); Fd.fx.ring(M.x, M.z, { color: 0xffe9a8, r0: 0.25, r1: boss ? 3.2 : 1.6, life: 0.35 }); Fd.fx.burst(M.x, 0.9, M.z, { color: 0xffd84a, count: boss ? 18 : 6, speed: boss ? 3.4 : 2.2, up: 4.2, size: boss ? 0.3 : 0.24, life: 0.62, tex: 'star_01', grav: 9 }); if (boss) Fd.fx.ring(M.x, M.z, { color: 0xffd45e, r0: 0.4, r1: 4.6, life: 0.5, opacity: 1 }); }
  Fd.kick = Math.max(Fd.kick || 0, boss ? 0.58 : 0.22);
  /* v83: 보스 격파 — 짧은 히트스톱 0.20s + 슬로모 0.22s + 코인·파티클 버스트 */
  if (boss) {
    Fd.hitstop = Math.max(Fd.hitstop || 0, 0.20); Fd.slowmoT = Math.max(Fd.slowmoT || 0, 0.22);
    if (Fd.fx) {
      Fd.fx.burst(M.x, 1.3, M.z, { color: 0xffd84a, count: 40, speed: 5.4, up: 4.8, size: 0.3, life: 0.9, tex: 'star_01', grav: 9 });
      Fd.fx.burst(M.x, 1.1, M.z, { color: 0xfff3b0, count: 26, speed: 3.9, up: 3.4, size: 0.24, life: 0.72, tex: 'circle_03', grav: 7 });
      Fd.fx.ring(M.x, M.z, { color: 0xffe066, r0: 0.5, r1: 5.6, life: 0.62, opacity: 1 });
    }
    try { wildSak3D('ko_finisher', { x: M.x, y: 2.2, z: M.z, color: 0xff6a4a, size: 12 }); } catch (e) {}
  }
  try { Sfx().monsterDie && Sfx().monsterDie(); } catch (e) {}
  if (navigator.vibrate && g.settings.vibration !== false) { try { navigator.vibrate(boss ? 30 : 10); } catch (e) {} }
  D.save(); UI.refreshHud && UI.refreshHud();
}
function openChest(C){
  const g = D.game; C.opened = true; C.respawn = 150; if (C.model) C.model.visible = false; WILD.opened++;
  /* v89+: 설원 보물상자(snow)는 코인 90~149 + 진화 사탕 +2 + XP 16 */
  const coins = C.snow ? 60 + Math.floor(Math.random() * 40) : 28 + Math.floor(Math.random() * 36); /* v94(?v=94 밸런스): 상자 40~89→28~63(평균 65→46) · 설원 90~149→60~99(평균 120→80) */
  const tr = C.snow ? (2 + (Math.random() < 0.5 ? 1 : 0)) : (1 + (Math.random() < 0.4 ? 1 : 0)); D.addHeroXp(C.snow ? 16 : 10);
  /* v105: 상자 보상도 드랍으로 — 코인·사탕 + 물약/부적/황금 사탕 */
  const drops = [{ kind: 'coin', n: coins }, { kind: 'treat', n: tr }];
  if (Math.random() < (C.snow ? 0.5 : 0.32)) drops.push({ kind: 'potion', n: 1 });
  if (Math.random() < (C.snow ? 0.35 : 0.15)) drops.push({ kind: 'charm', n: 1 });
  if (C.snow && Math.random() < 0.5) drops.push({ kind: 'goldcandy', n: 1 });
  if (W.Loot && W.Loot.drop) W.Loot.drop('field', drops, C.x, C.z, { boss: !!C.snow });
  else { g.coins += coins; g.treats = (g.treats || 0) + tr; }
  try { Sfx().jingleJackpot && Sfx().jingleJackpot(); } catch (e) {}
  const Fd = W.field; if (Fd.fx) { Fd.fx.burst(C.x, 1.0, C.z, { color: 0xffe08a, count: 22, speed: 3.0, up: 2.6, size: 0.32, life: 0.7, tex: 'star_01' }); Fd.fx.ring(C.x, C.z, { color: 0xffe08a, r0: 0.3, r1: 2.6, life: 0.5 }); }
  try { Sfx().jingleWin && Sfx().jingleWin(); } catch (e) {}
  D.save(); UI.refreshHud && UI.refreshHud();
}
function freeCage(Cg){
  const g = D.game; Cg.freed = true; WILD.rescues++;
  const Fd = W.field;
  Cg.grp.children.filter(o => o.geometry && o.geometry.type === 'CylinderGeometry' || (o.geometry && o.geometry.type === 'TorusGeometry')).forEach(o => { o.visible = false; });
  const coins = 20 + Math.floor(Math.random() * 20);
  if (W.Loot && W.Loot.drop) W.Loot.drop('field', [{ kind: 'coin', n: coins }, { kind: 'treat', n: 1 }], Cg.x, Cg.z); else { g.coins += coins; g.treats += 1; }
  let petName = '';
  if (Math.random() < 0.35) { const pool = D.PET_KEYS.filter(k => !D.hasPet(k)); if (pool.length) { const key = pool[(Math.random() * pool.length) | 0]; D.grantPet(key); petName = D.PETS[key].ko; UI.toast('갇혔던 「' + petName + '」를 구출했어요!', 'good'); } }
  /* v91: 긴 한 줄 → 짧은 단어로 분리(+코인 / 사탕 +1 / 새 친구는 토스트) */
  if (petName) setTimeout(function(){ try { floatAt(petName + ' 구출!', Cg.x, 3.1, Cg.z, '#ffe033', true); } catch (e) {} }, 220);
  if (Fd.fx) { Fd.fx.burst(Cg.x, 1.0, Cg.z, { color: 0x8ce690, count: 20, speed: 2.8, up: 2.6, size: 0.3, life: 0.7, tex: 'star_06' }); Fd.fx.ring(Cg.x, Cg.z, { color: 0x8ce690, r0: 0.3, r1: 2.4, life: 0.5 }); }
  try { Sfx().capturePop && Sfx().capturePop(); } catch (e) {}
  D.save(); UI.refreshHud && UI.refreshHud();
}

/* ---------------- 영웅 공격이 실제 몬스터에 적중 ---------------- */
function strike(r, isSkill){
  const Fd = W.field; if (!Fd || !WILD._ecoBuilt) return 0;
  const P = Fd.player; const g = W.heroGear(); let hits = 0;
  const range = isSkill ? 5.2 : Math.max(3.4, g.range * 0.92 + 1.4); const arc = isSkill ? 2.4 : 1.0;
  const sx = isSkill ? P.x + Math.sin(P.facing) * 2.2 : P.x, sz = isSkill ? P.z + Math.cos(P.facing) * 2.2 : P.z;
  const baseDmg = isSkill ? Math.round(g.atk * 2.4 * 1.6) : r.dmg;
  for (const M of WILD.pool) {
    if (!M.active || M.dying || M.hp <= 0) continue;
    const dx = M.x - sx, dz = M.z - sz; const d = Math.hypot(dx, dz); if (d > range + (M.role === 'boss' ? 1.2 : 0.3)) continue;
    if (!isSkill) { const da = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - P.facing), Math.cos(Math.atan2(dx, dz) - P.facing))); if (da > arc) continue; }
    hitMob(M, baseDmg, { kb: isSkill ? 1.8 : (r.finisher ? 1.4 : 0.7) }); hits++;
  }
  // v88: 돌발 레이드 — 황금 보물 슬라임도 타격 대상
  if (WILD.raid && WILD.raid.active) {
    const RE = WILD.raid.ent;
    if (RE && RE.hp > 0) {
      const dx = RE.x - sx, dz = RE.z - sz; const d = Math.hypot(dx, dz);
      if (d <= range + 1.5) { const hitRaid = isSkill || Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - P.facing), Math.cos(Math.atan2(dx, dz) - P.facing))) <= arc; if (hitRaid) { raidHit(baseDmg); hits++; } }
    }
  }
  // v9.9: 부술 수 있는 바위도 스킬 범위에 포함 (일반 공격은 _heroFieldCommit 에서 처리)
  if (isSkill && Fd.rocks && W.hitRock) for (const rk of Fd.rocks) { if (!rk.alive) continue; const dd = Math.hypot(rk.x - sx, rk.z - sz); if (dd > range + rk.r) continue; W.hitRock(rk, baseDmg); hits++; }
  // 공격으로 상자/우리도 열 수 있음
  for (const C of WILD.chests) if (!C.opened && Math.hypot(C.x - sx, C.z - sz) < range) openChest(C);
  for (const Cg of WILD.cages) if (!Cg.freed && Math.hypot(Cg.x - P.x, Cg.z - P.z) < Math.max(1.9, range * 0.8)) freeCage(Cg);
  return hits;
}

// Native starter combat geometry. Projectiles use swept XZ contact (no tunnelling).
function starterContact(shape,x,z,r){
  if(shape.kind==='segment'){
    const dx=shape.b.x-shape.a.x,dz=shape.b.z-shape.a.z,ox=shape.a.x-x,oz=shape.a.z-z;
    const rr=r+shape.radius,A=dx*dx+dz*dz,C=ox*ox+oz*oz-rr*rr;
    if(C<=0)return 0;if(A<=1e-9)return null;
    const B=2*(ox*dx+oz*dz),disc=B*B-4*A*C;if(disc<0)return null;
    const t=(-B-Math.sqrt(disc))/(2*A);return t>=0&&t<=1?t:null;
  }
  const dx=x-shape.x,dz=z-shape.z,d=Math.hypot(dx,dz);
  if(d>shape.range+r)return null;
  if(shape.kind==='sector'&&d>.65&&Math.abs(Math.atan2(Math.sin(Math.atan2(dx,dz)-shape.angle),Math.cos(Math.atan2(dx,dz)-shape.angle)))>shape.arc)return null;
  return d;
}
W.starterContact=starterContact;
W.resolveStarterImpact=function(scope,shape){
  const Fd=W.field;if(!Fd||!WILD._ecoBuilt)return null;
  const candidates=[];
  for(const m of WILD.pool)if(m.active&&!m.dying&&m.hp>0)candidates.push({o:m,kind:'mob',r:m.role==='boss'?.9:.45});
  if(WILD.raid&&WILD.raid.active&&WILD.raid.ent&&WILD.raid.ent.hp>0)candidates.push({o:WILD.raid.ent,kind:'raid',r:1.6});
  for(const r of Fd.rocks||[])if(r.alive&&W.hitRock)candidates.push({o:r,kind:'rock',r:r.r||.5});
  for(const c of WILD.chests)if(!c.opened)candidates.push({o:c,kind:'chest',r:.6});
  for(const c of WILD.cages)if(!c.freed)candidates.push({o:c,kind:'cage',r:.7});
  const found=candidates.filter(c=>!scope.seen.has(c.o)).map(c=>({...c,t:starterContact(shape,c.o.x,c.o.z,c.r)})).filter(c=>c.t!==null).sort((a,b)=>a.t-b.t);
  if(!found.length)return null;
  let targets=found,contact={x:found[0].o.x,z:found[0].o.z};
  if(shape.kind==='segment'){
    const f=found[0];contact={x:shape.a.x+(shape.b.x-shape.a.x)*f.t,z:shape.a.z+(shape.b.z-shape.a.z)*f.t};
    targets=[f];
    if(shape.splash)targets.push(...candidates.filter(c=>c.o!==f.o&&!scope.seen.has(c.o)&&Math.hypot(c.o.x-contact.x,c.o.z-contact.z)<=shape.splash+c.r));
  }
  for(const c of targets){
    const o=c.o;scope.seen.add(o);
    if(c.kind==='mob'){
      hitMob(o,scope.dmg,{kb:scope.skill?1.5:.7});
      if(scope.skill&&scope.g.cls==='knight'&&!o.dying){o.phase='cool';o.phaseT=o.role==='boss'?.25:.75;mobTele(o,false,0);}
    }else if(c.kind==='rock')W.hitRock(o,scope.dmg);
    else if(c.kind==='raid')raidHit(scope.dmg);
    else if(c.kind==='chest')openChest(o);else if(c.kind==='cage')freeCage(o);
    const color=scope.g.cls==='mage'?0xc2a0ff:0xffe5a0;
    /* v161(#44182): 평면 별 스프라이트 버스트(star_08) 제거 → LowPolyVFX 각진 3D 불티가 타격점에서 터진다 */
    try { const LPw = (typeof window!=='undefined') ? window.LowPolyVFX : null; if (LPw && Fd.scene) { LPw.attach(Fd.scene); LPw.sparks({ x: o.x, y: 1.05, z: o.z }, { count: scope.skill ? 12 : 7, size: scope.skill ? 0.16 : 0.11, power: scope.skill ? 1.25 : 0.95, life: 0.9, spread: 0.14, colors: [color, 0xffffff] }); } } catch (e) {}
    if(scope.skill)Fd.fx?.ring(o.x,o.z,{color,r0:.25,r1:1.7,life:.30});
  }
  return {count:targets.length,contact};
};

W.commitWildStrike = r=>strike(r,false);
W.initWildV93 = function(){
  const Fd = W.field; if (!Fd || !Fd.scene) return;
  if (!WILD._landBuilt) buildLandmarks();
  if (!WILD._ecoBuilt) { buildEcosystem(); if (!WILD._ecoBuilt) return; }
  if (WILD.inited) return; WILD.inited = true;
  try { Fd.scene.fog = new THREE.Fog(0xd6ecff, 132, 440); } catch (e) {}
  try { Fd.camPitch = 0.46; } catch (e) {}
  // W.updateField 래핑 (몬스터/상자/우리 업데이트)
  if (W.updateField && !W.updateField._wildV93) { const _u = W.updateField; W.updateField = function(dt, input){ _u.apply(this, arguments); try { updateWild(dt); } catch (e) {} }; W.updateField._wildV93 = true; }
  if (W.resetCam && !W.resetCam._wildV93) { const _r = W.resetCam; W.resetCam = function(){ const r = _r.apply(this, arguments); try { W.field.camPitch = 0.46; } catch (e) {} return r; }; W.resetCam._wildV93 = true; }
  if (W.heroFieldAttack && !W.heroFieldAttack._wildV93) { const _a = W.heroFieldAttack; W.heroFieldAttack = function(){ const r = _a.apply(this, arguments); if (r && r.ok && !r.pending) { try { r.hits = strike(r, false); } catch (e) {} } return r; }; W.heroFieldAttack._wildV93 = true; }
  if (W.heroFieldSkill && !W.heroFieldSkill._wildV93) { const _s = W.heroFieldSkill; W.heroFieldSkill = function(){ const r = _s.apply(this, arguments); if (r && r.ok && !r.pending) { try { r.hits = strike(r, true); } catch (e) {} } return r; }; W.heroFieldSkill._wildV93 = true; }
};
function R2(v){ return +(v || 0).toFixed(1); }
W.raidSpawn = raidSpawn; W.raidKill = raidKill; W.raidHit = raidHit;
W.wildState = function(){
  const P = W.field ? W.field.player : null; const mobs = WILD.pool.filter(M => M.active && !M.dying);
  return { inited: WILD.inited, eco: !!WILD._ecoBuilt, land: !!WILD._landBuilt, bound: D.WORLD_BOUND, safeR: WILD.safeR,
    snowfield: (function(){ const s0 = WILD.snowInfo || null; if (!s0) return null; const camp = WILD.camps.find(c => c.snow); const hList = WILD.snowHarvest || []; const sb = WILD.snowBoss; const ch = WILD.chests.find(c => c.snow); return Object.assign({}, s0, { camp: camp ? { x: camp.x, z: camp.z, mobs: camp.mobs.length } : null, boss: sb ? { alive: !!(sb.active && !sb.dying), hp: Math.round(sb.hp || 0), maxHp: sb.maxHp || 0, x: +(sb.x || 0).toFixed(1), z: +(sb.z || 0).toFixed(1), kind: 'icegolem', name: '서리 수호자' } : null, harvest: { total: hList.length, alive: hList.filter(h => h.alive).length, harvested: WILD.snowHarvested || 0 }, chest: ch ? { x: ch.x, z: ch.z, opened: !!ch.opened } : null, bossKills: WILD.snowBossKills || 0 }); })(), snowErr: WILD.snowErr || null,
    pool: WILD.pool.length, mobs: mobs.length, mobsDetail: mobs.slice(0, 14).map(M => ({ role: M.role, src: M.src, x: +M.x.toFixed(1), z: +M.z.toFixed(1), hp: M.hp, state: M.state })),
    camps: WILD.camps.length, chests: WILD.chests.length, chestsOpened: WILD.opened, cages: WILD.cages.length, rescues: WILD.rescues, kills: WILD.kills,
    heroHp: P && P.hp != null ? Math.round(P.hp) : null, heroMaxHp: P ? Math.round(P.maxHp || 0) : null, campsDetail: WILD.camps.map(c => ({ x: c.x, z: c.z, mobs: c.mobs.length, boss: c.boss })),
    outerTrees: WILD.outerTrees || 0, landmarks: LANDMARKS,
    raid: { active: !!WILD.raid.active, t: +R2(WILD.raid.t), dur: WILD.raid.dur, next: +R2(WILD.raid.next), count: WILD.raid.count, spot: WILD.raid.spot, ent: WILD.raid.ent ? { x: +WILD.raid.ent.x.toFixed(1), z: +WILD.raid.ent.z.toFixed(1), hp: Math.round(WILD.raid.ent.hp), maxHp: WILD.raid.ent.maxHp, awake: !!WILD.raid.ent.awake, phase: WILD.raid.ent.phase || '' } : null, banner: WILD.raid.bannerEl ? { cls: WILD.raid.bannerEl.className, text: WILD.raid.bannerEl.textContent } : null },
    heroInvulnT: +((W.field && W.field.invulnT) || 0).toFixed(2), slowmoT: +((W.field && W.field.slowmoT) || 0).toFixed(2), hurtFlashT: +((W.field && W.field.hurtFlashT) || 0).toFixed(2), hitstop: +((W.field && W.field.hitstop) || 0).toFixed(3) };
};
W.wildForceRespawn = function(){ // 테스트/복구: 캠프 몬스터 재소환 (지역 로스터 유지)
  WILD.pool.forEach(M => { if (!M.dying) { M.active = false; M.m.group.visible = false; } });
  WILD.camps.forEach((c, ci) => { c.mobs = []; const reg = REGION_ROSTER[CAMP_REGION[ci] || 'citadel'] || REGION_ROSTER.citadel; const comp = c.boss ? ['boss', 'warrior', 'rogue', 'archer'] : ['warrior', 'rogue', 'archer']; comp.forEach((role, k) => { if (c.snow && role === 'boss') return; const a = k / comp.length * 6.28 + ci * 0.7; const r = 1.6 + (k % 2) * 1.4; const ent = spawnMob(role, c.x + Math.cos(a) * r, c.z + Math.sin(a) * r, c.x, c.z, reg[role] || role); if (ent) c.mobs.push(ent); }); if (c.snow) spawnSnowGolem(c); });
  return WILD.pool.filter(M => M.active).length;
};
})(window.CPL);

;

/* ─── [5/9] petland-v93.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.3 — 닉네임 시스템(기본값·중복 번호·언제든 변경) · 프로필 메뉴 · v9.3 배선 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const Sfx = () => window.GameAudio || {};

/* ---------------- HUD · 프로필 이름 표시 ---------------- */
UI.applyPlayerName = function(){
  const nm = D.playerName();
  const hn = $('#heroName'); if (hn && hn.textContent !== nm) hn.textContent = nm;
  const hh = $('#heroHud'); if (hh) hh.setAttribute('data-name', nm);
  const pr = $('#petRing'); // 대표 펫 설명에는 영향 없음
  const poke = $('#pokeName'); // 말풍선 이름은 펫 이름 유지
  document.title = '팡팡 펫 월드 — ' + nm;
};
const _origRefreshHud93 = UI.refreshHud;
UI.refreshHud = function(){ const r = _origRefreshHud93.apply(this, arguments); try { UI.applyPlayerName(); } catch (e) {} return r; };
if (UI.updateHeroStatus) { const _origUHS93 = UI.updateHeroStatus; UI.updateHeroStatus = function(){ const r = _origUHS93.apply(this, arguments); try { UI.applyPlayerName(); } catch (e) {} return r; }; }

/* ---------------- 설정 → 프로필 / 캐릭터 ---------------- */
const _origRenderMenu93 = UI.renderMenu;
UI.renderMenu = function(){
  _origRenderMenu93.apply(this, arguments);
  const body = $('#menuBody'); if (!body) return;
  const nm = D.playerName(); const c = D.HERO_CLASSES[(D.game.hero || {}).cls || 'knight'] || D.HERO_CLASSES.knight;
  const html = '<div class="opt-profile" id="optProfile">' +
      '<div class="op-ava" data-cls="' + ((D.game.hero || {}).cls || 'knight') + '">' + (UI.icon ? UI.icon(c.icon || 'sword') : '') + '</div>' +
      '<div class="op-main"><span class="op-kicker">프로필 · ' + esc(c.ko) + ' Lv.' + ((D.game.hero || {}).lvl || 1) + '</span>' +
        '<label for="optNameInput">모험가 이름</label>' +
        '<div class="op-row"><input id="optNameInput" type="text" maxlength="' + D.PLAYER_NAME_MAX + '" value="' + esc(nm) + '" placeholder="' + esc(D.DEFAULT_PLAYER_NAME) + '" autocomplete="off" enterkeyhint="done"><button type="button" id="optNameSave" class="mbtn">저장</button></div>' +
      '</div></div>';
  const fallback = body.querySelector('#optHero') ? '' :
    '<div class="opt-row"><span>캐릭터</span><button type="button" id="optHero" class="mbtn">캐릭터 변경 · ' + esc(c.ko) + '</button></div>';
  body.insertAdjacentHTML('afterbegin', html + fallback);
};
function saveNameFrom(input, silent){
  const r = D.setPlayerName(input ? input.value : '');
  if (input) input.value = r.name;
  UI.applyPlayerName();
  UI.toast(silent ? '이름을 「' + r.name + '」로 저장했어요!' : '이름이 「' + r.name + '」로 바뀌었어요!', 'good');
  try { Sfx().uiConfirm && Sfx().uiConfirm(); } catch (e) {}
  return r.name;
}
document.addEventListener('click', (e) => {
  const t = e.target;
  if (t.closest && t.closest('#optNameSave')) { const inp = $('#optNameInput'); saveNameFrom(inp); return; }
});

/* ---------------- 캐릭터 선택창 닉네임 입력 ---------------- */
function bindCreatorName(){
  const inp = $('#crNameInput'); if (!inp || inp._v93Bound) return; inp._v93Bound = true;
  /* v9.8-C Rule #17: 입력 중/포커스 아웃만으로 닉네임이 확정·저장되지 않음 — 닉네임 변경권은 #crStart 확인 시에만 소모 */
  inp.addEventListener('input', () => { inp._touched = true; });
  inp.addEventListener('blur', () => { const nm = D.cleanPlayerName(inp.value, false); inp.value = nm; });
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
  const _origOpen = UI.openCreator;
  UI.openCreator = function(opts){
    const ni = $('#crNameInput'); if (ni) { ni._touched = false; ni.value = D.playerName(); }
    return _origOpen.apply(this, arguments);
  };
}

/* ---------------- 초기화 ---------------- */
UI.initV93 = function(){
  try { bindCreatorName(); } catch (e) {}
  try { if (D.match3Bind) D.match3Bind(); } catch (e) {}
  try { if (W.initWildV93) W.initWildV93(); } catch (e) {}
  try { if (W.canWalk && !W.canWalk._wildV93) { const _cw = W.canWalk; W.canWalk = function(x, z){ const ok = _cw.apply(this, arguments); if (!ok) return false; if (Math.hypot(x + 66, z - 56) < 12.9) return Math.abs(x + 66) < 1.35; return ok; }; W.canWalk._wildV93 = true; } } catch (e) {}
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target && e.target.id === 'optNameInput') { e.preventDefault(); saveNameFrom(e.target); } });
  UI.applyPlayerName();
  // FANTASY 검증 API 확장 (boot 후에 window.FANTASY 가 만들어지므로 여기서 연결)
  try {
    const api = window.FANTASY && window.FANTASY.api; if (api) {
      api.playerName = () => D.playerName();
      api.setPlayerName = (v) => D.setPlayerName(v);
      api.ensureUniqueName = (name, peers) => D.ensureUniqueName(name, peers);
      api.creatorOpenedAt = () => UI._creatorOpenedAt || 0;
      api.openSvShop = () => { UI.arcade && UI.arcade.openSvShop && UI.arcade.openSvShop(); return true; };
      api.closeSvShop = () => { UI.arcade && UI.arcade.closeSvShop && UI.arcade.closeSvShop(); return true; };
      api.openSurvivalPrep = (stage, opts) => { UI.arcade && UI.arcade.openSurvivalPrep && UI.arcade.openSurvivalPrep(stage || 1, opts || {}); return true; };
      api.match3State = () => W.match3State ? W.match3State() : null;
      api.match3FindMove = () => W.match3FindMove ? W.match3FindMove() : null;
      api.match3Tap = (idx) => W.match3Tap ? W.match3Tap(idx) : null;
      api.wildState = () => W.wildState ? W.wildState() : null;
      api.wildForceRespawn = () => W.wildForceRespawn ? W.wildForceRespawn() : 0;
      api.heroFieldAttack = () => W.heroFieldAttack ? W.heroFieldAttack() : null;
      api.heroFieldSkill = () => W.heroFieldSkill ? W.heroFieldSkill() : null;
    }
  } catch (e) {}
};

window.__CPL_V93_API = {
  playerName(){ return D.playerName(); },
  ensureUniqueName(name, peers){ return D.ensureUniqueName(name, peers); },
  applyPlayerName(){ UI.applyPlayerName(); return D.playerName(); }
};
})(window.CPL);

;

/* ─── [6/9] petland-v94.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.4 — 카페 꾸미기 가구 트레이 · v9.4 배선 · 검증 API */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const Sfx = () => window.GameAudio || {};

/* ================================================================ 1) 카페 꾸미기 — 보유 가구 트레이 */
function ownedList(){
  const g = D.game; const out = [];
  D.FURNITURE.forEach(f => {
    const o = g.furniture ? g.furniture[f.id] : null; const n = o ? (o.n || 0) : 0; if (n <= 0) return;
    const placed = Object.values(g.furnSlots || {}).filter(id => id === f.id).length;
    out.push({ f, n, placed, free: Math.max(0, n - placed) });
  });
  return out;
}
function freeSlot(kind){
  const g = D.game; const arr = kind === 'floor' ? D.FLOOR_SLOTS : D.CORNER_SLOTS; const pre = kind === 'floor' ? 'f' : 'c';
  for (let i = 0; i < arr.length; i++) { const key = pre + i; if (!g.furnSlots[key]) return { key, idx: i }; }
  return null;
}
UI.cafeTrayRender = function(){
  const list = $('#cafeTrayList'); if (!list) return;
  const items = ownedList();
  if (!items.length) {
    list.innerHTML = '<div class="ct-empty"><span>가구가 없어요!</span><button type="button" data-ct-shop="1">상점 가기</button></div>';
  } else {
    list.innerHTML = items.map(it => {
      const thumb = (W.assetThumb && W.assetThumb('furn:' + it.f.id)) || '';
      return '<button type="button" class="ct-card' + (it.free <= 0 ? ' full' : '') + '" data-ct-place="' + it.f.id + '" aria-label="' + esc(it.f.ko) + ' 놓기">' +
        (thumb ? '<img src="' + thumb + '" alt="">' : '<span class="ct-ph">' + (UI.icon ? UI.icon('home') : '') + '</span>') +
        (it.placed ? '<i class="ct-badge">배치 ' + it.placed + '</i>' : '') +
        '<b>' + esc(it.f.ko) + '</b><small>보유 ' + it.n + (it.free > 0 ? ' · 놓기 ' + it.free : ' · 모두 배치') + '</small></button>';
    }).join('');
  }
  UI.cafeTraySync();
};
UI.cafeTraySync = function(){
  const sel = UI._cafeSelSlot || null;
  const hasSel = !!(sel && D.game.furnSlots && D.game.furnSlots[sel]);
  const rot = $('#cafeTrayRot'); if (rot) rot.disabled = !hasSel;
  const st = $('#cafeTrayStore'); if (st) st.disabled = !hasSel;
  const hint = $('#cafeTrayHint');
  if (hint) hint.textContent = hasSel ? '선택: 『' + (D.FURN_BY_ID[D.game.furnSlots[sel]] ? D.FURN_BY_ID[D.game.furnSlots[sel]].ko : '가구') + '』 · 바닥 탭 이동' : '가구를 탭해 방에 놓으세요';
  if (UI.cafeTrayRender && document.body.classList.contains('cafe-editing')) {
    // 배치 수 뱃지만 가볍게 갱신
    const list = $('#cafeTrayList');
    if (list) list.querySelectorAll('[data-ct-place]').forEach(card => {
      const id = card.getAttribute('data-ct-place'); const f = D.FURN_BY_ID[id]; const o = D.game.furniture[id]; const n = o ? (o.n || 0) : 0;
      const placed = Object.values(D.game.furnSlots || {}).filter(x => x === id).length; const free = Math.max(0, n - placed);
      card.classList.toggle('full', free <= 0); const sm = card.querySelector('small'); if (sm) sm.textContent = '보유 ' + n + (free > 0 ? ' · 놓기 ' + free : ' · 모두 배치');
      const badge = card.querySelector('.ct-badge'); if (placed && badge) badge.textContent = '배치 ' + placed;
    });
  }
};
UI.cafeTrayOpen = function(){
  const tray = $('#cafeTray'); if (!tray) return;
  tray.classList.add('on'); tray.setAttribute('aria-hidden', 'false');
  UI._cafePrevSel = UI._cafeSelSlot || null; UI._cafeSelSlot = null;
  UI.cafeTrayRender();
};
UI.cafeTrayClose = function(){
  const tray = $('#cafeTray'); if (!tray) return;
  tray.classList.remove('on'); tray.setAttribute('aria-hidden', 'true'); UI._cafeSelSlot = null;
};
UI.cafeTrayPlaceOwned = function(id){
  const g = D.game; const f = D.FURN_BY_ID[id]; if (!f) return { ok: false };
  const n = g.furniture[id] ? (g.furniture[id].n || 0) : 0;
  const placed = Object.values(g.furnSlots || {}).filter(x => x === id).length;
  if (placed >= n) { UI.toast('모두 배치 중이에요! 「상점」에서 더 살 수 있어요.', 'warn'); return { ok: false, reason: 'placed' }; }
  const sl = freeSlot(f.kind);
  if (!sl) { UI.toast((f.kind === 'floor' ? '바닥' : '코너') + ' 자리가 가득 찼어요!', 'warn'); return { ok: false, reason: 'full' }; }
  g.furnSlots[sl.key] = id;
  try { W.rebuildCafeFurniture && W.rebuildCafeFurniture(id); } catch (e) {}
  try { W.cafeEditReselect && W.cafeEditReselect(sl.key); } catch (e) {}
  try { W.cafeAIRequery && W.cafeAIRequery(); } catch (e) {}
  D.save(); try { Sfx().craft && Sfx().craft(); } catch (e) {}
  UI.toast('「' + f.ko + '」을(를) 놓았어요!', 'good');
  UI.updateCafeHud && UI.updateCafeHud(); UI.refreshHud && UI.refreshHud(); UI.cafeTraySync();
  return { ok: true, slot: sl.key, id };
};

/* 기존 꾸미기 함수 래핑: 트레이 열기/닫기 · 선택 동기화 */
try {
  const _enter = W.cafeEditEnter;
  W.cafeEditEnter = function(){ const r = _enter.apply(this, arguments); try { UI.cafeTrayOpen(); } catch (e) {} return r; };
  const _exit = W.cafeEditExit;
  W.cafeEditExit = function(){ const r = _exit.apply(this, arguments); try { UI.cafeTrayClose(); } catch (e) {} return r; };
  const _rot = W.cafeEditRotate;
  W.cafeEditRotate = function(){ const r = _rot.apply(this, arguments); try { UI.cafeTraySync(); } catch (e) {} return r; };
  const _store = W.cafeEditStore;
  W.cafeEditStore = function(){ const r = _store.apply(this, arguments); if (r) UI._cafeSelSlot = null; try { UI.cafeTraySync(); UI.cafeTrayRender(); } catch (e) {} return r; };
  const _resel = W.cafeEditReselect;
  W.cafeEditReselect = function(slot){ UI._cafeSelSlot = slot || null; const r = _resel.apply(this, arguments); try { UI.cafeTraySync(); } catch (e) {} return r; };
} catch (e) {}

document.addEventListener('click', (e) => {
  const t = e.target; if (!t || !t.closest) return;
  if (t.closest('[data-ct-shop]') || t.closest('#cafeTrayShop')) { try { Sfx().click && Sfx().click(); } catch (er) {} if (W.cafeEditExit) W.cafeEditExit(); if (W.openShop) W.openShop('furn'); return; }
  const pl = t.closest('[data-ct-place]'); if (pl) { UI.cafeTrayPlaceOwned(pl.getAttribute('data-ct-place')); return; }
  if (t.closest('#cafeTrayRot')) { if (W.cafeEditRotate) W.cafeEditRotate(); return; }
  if (t.closest('#cafeTrayStore')) { if (W.cafeEditStore) W.cafeEditStore(); return; }
  if (t.closest('#cafeTrayDone')) { if (W.cafeEditExit) W.cafeEditExit(); return; }
});

/* ================================================================ 2) 초기화 · 검증 API */
UI.initV94 = function(){
  try { UI.cafeTrayRender && UI.cafeTrayRender(); } catch (e) {}
  try {
    const api = window.FANTASY && window.FANTASY.api; if (api) {
      api.cafeTrayState = () => { const tray = $('#cafeTray'); const cards = document.querySelectorAll('#cafeTrayList .ct-card').length; const empty = !!document.querySelector('#cafeTrayList .ct-empty'); return { open: !!(tray && tray.classList.contains('on')), cards, empty, sel: UI._cafeSelSlot || null, editing: document.body.classList.contains('cafe-editing') }; };
      api.cafePlaceOwned = (id) => UI.cafeTrayPlaceOwned(id);
      api.survivalWeaponPools = () => { const S = W.arcade.sv || {}; return { bolts: (S.boltPool || []).filter(b => b.g.visible).length, axes: (S.axePool || []).filter(g => g.visible).length, orbs: (S.spinOrbs || []).filter(o => o.visible).length }; };
      api.floatStyle = () => { const el = document.querySelector('#emoteLayer .float3d') || document.createElement('div'); const cs = getComputedStyle(el); return { size: cs.fontSize, stroke: cs.webkitTextStrokeWidth, weight: cs.fontWeight }; };
    }
  } catch (e) {}
};
})(window.CPL);

;

/* ─── [7/9] petland-v95.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.5 — 존별 BGM 무드 · 절차적 VFX 텍스처 · 장비(가방) 탭 · 직업 변경 · 전체화면 · 던전 HUD 보조 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI, THREE = window.THREE;
const $ = (s) => document.querySelector(s);
const Sfx = () => window.GameAudio || {};
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* v162(#68762·#68772): 기능성 폰트 기호(▴·▾) 금지 — 균일 2.4px 선 인라인 SVG (단품 테스트 샌드박스용 리터널 폴백 동일) */
const V162_CHEV_UP = (UI && UI.GLYPH && UI.GLYPH.chevUp) || '<svg class="v162-gl v162-gl-up" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 15L12 8.5 18.5 15"/></svg>';
const V162_CHEV_DOWN = (UI && UI.GLYPH && UI.GLYPH.chevDown) || '<svg class="v162-gl v162-gl-down" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 9L12 15.5 18.5 9"/></svg>';

/* ================================================================ 1) 존별 BGM 무드 (#39826) */
W.zoneMoodFor = function(id){
  const t = D.game.time; const isNight = (t >= 0.62 && t < 0.88) || t >= 0.88 || t < 0.08;
  if (id === 'citadel') return 'citadel';
  if (id === 'forest' || id === 'deepforest') return isNight ? 'night' : 'forest';
  if (id === 'lake' || id === 'pond') return isNight ? 'night' : 'lake';
  if (id === 'snowfield') return 'snow'; /* v111: 서리 설원 전용 BGM 무드(글로켄슈필·윈드벨) */
  if (isNight) return 'night';
  return 'plaza';
};
W.fieldMood = function(){
  let id = 'plaza';
  try { id = UI.arcade && UI.arcade.zoneInfo ? UI.arcade.zoneInfo().id : 'plaza'; } catch (e) {}
  return W.zoneMoodFor(id);
};
W.applyMood = function(mood){ try { Sfx().setMood && Sfx().setMood(mood || 'plaza'); } catch (e) {} return mood; };

/* ================================================================ 2) 절차적 VFX 텍스처 (흰 사각형 금지) */
const _vfxCache = {};
W.vfxTex = function(name){
  const key = String(name || 'star').toLowerCase();
  let kind = 'star';
  if (key.indexOf('glow') >= 0 || key.indexOf('light') >= 0 || key.indexOf('circle') >= 0 || key === 'magic_01') kind = 'glow';
  else if (key.indexOf('smoke') >= 0) kind = 'smoke';
  else if (key.indexOf('flame') >= 0) kind = 'flame';
  else if (key.indexOf('spark') >= 0) kind = 'spark';
  else if (key.indexOf('twirl') >= 0 || key.indexOf('slash') >= 0) kind = 'slash';
  if (_vfxCache[kind]) return _vfxCache[kind];
  const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d');
  /* v160(#44196): 방사형 그라데이션은 지금의 변환(translate) 좌표계 기준으로 만들어야 한다 —
     translate(48,48) 뒤에도 (48,48) 로 만들면 중심이 캔버스 (96,96) 구석으로 밀려 별·스파크가
     '작은 흰 네모 블롭'(alpha≤45)으로만 그려진다. cx/cy 를 받아 현재 좌표계에 맞춘다. */
  const g = (r0, r1, stops) => { const gr = x.createRadialGradient(48, 48, r0, 48, 48, r1); stops.forEach(s => gr.addColorStop(s[0], s[1])); return gr; };
  const g0 = (r0, r1, stops) => { const gr = x.createRadialGradient(0, 0, r0, 0, 0, r1); stops.forEach(s => gr.addColorStop(s[0], s[1])); return gr; };
  if (kind === 'glow') {
    x.fillStyle = g(0, 48, [[0, 'rgba(255,255,255,1)'], [0.28, 'rgba(255,255,255,.85)'], [0.62, 'rgba(255,255,255,.28)'], [1, 'rgba(255,255,255,0)']]); x.fillRect(0, 0, 96, 96);
  } else if (kind === 'smoke') {
    x.fillStyle = g(0, 48, [[0, 'rgba(255,255,255,.55)'], [0.5, 'rgba(255,255,255,.3)'], [1, 'rgba(255,255,255,0)']]); x.beginPath(); x.arc(48, 48, 46, 0, 6.29); x.fill();
  } else if (kind === 'flame') {
    // 위로 뾰족한 불꽃 (radial + 세로 그라데이션)
    const fg = x.createLinearGradient(0, 92, 0, 6); fg.addColorStop(0, 'rgba(255,255,255,.95)'); fg.addColorStop(0.45, 'rgba(255,255,255,.55)'); fg.addColorStop(1, 'rgba(255,255,255,0)');
    x.save(); x.translate(48, 56); x.rotate(Math.PI); x.beginPath(); x.moveTo(0, -40); x.bezierCurveTo(34, -6, 26, 30, 0, 34); x.bezierCurveTo(-26, 30, -34, -6, 0, -40); x.closePath(); x.restore(); x.fillStyle = fg; x.fill();
    x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.arc(48, 58, 22, 0, 6.29); x.fill();
  } else if (kind === 'spark') {
    // 4각 별 스파크
    x.translate(48, 48); x.fillStyle = g0(0, 44, [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']]);
    x.beginPath(); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; x.lineTo(Math.cos(a) * 46, Math.sin(a) * 46); x.lineTo(Math.cos(a + Math.PI / 4) * 12, Math.sin(a + Math.PI / 4) * 12); } x.closePath(); x.fill();
  } else if (kind === 'slash') {
    x.translate(48, 48); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 8; x.lineCap = 'round';
    x.beginPath(); x.arc(0, 0, 34, -2.5, -0.7); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 14; x.beginPath(); x.arc(0, 0, 28, -2.4, -0.8); x.stroke();
  } else {
    // 8각 글로시 스타 (star_01/06/08)
    x.translate(48, 48); x.fillStyle = g0(0, 46, [[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,.85)'], [1, 'rgba(255,255,255,0)']]);
    x.beginPath(); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; const rr = k % 2 === 0 ? (k % 4 === 0 ? 46 : 30) : 13; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath(); x.fill();
  }
  const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; _vfxCache[kind] = tex; return tex;
};
function patchVfxAssets(){
  if (!W.ASSETS) return;
  W.ASSETS.vfx = W.ASSETS.vfx || {};
  const need = ['star_01', 'star_06', 'star_08', 'circle_03', 'smoke_03', 'flame_02', 'light_01', 'magic_01', 'spark_01', 'spark_04', 'twirl_01'];
  need.forEach(k => { if (!W.ASSETS.vfx[k]) W.ASSETS.vfx[k] = W.vfxTex(k); });
}

/* ================================================================ 3) 장비 시스템 (#39837) */
const EQ_RARY = { common: { ko: '일반', cls: 'r-common' }, rare: { ko: '희귀', cls: 'r-rare' }, epic: { ko: '영웅', cls: 'r-epic' }, legend: { ko: '전설', cls: 'r-legend' } };
/* v132: 상위 티어 아이콘 — v124 이후 미사용이던 48팩 무기·방어구 + 신규 희귀/전설 8종을
   가방 장비 카드 · 상점 장비 강화 · 도감 장비 탭에 1:1 매칭 (기본 w0·s0 은 클래스 기본 장비 그대로) */
const WEAPON_TIER_KO = {
  knight: ['단단한 롱소드', '드래곤 블레이드'], barbarian: ['전투 도끼', '전설의 할버드'], mage: ['얼음 수정 마법봉', '불사조 지팡이'],
  rogue: ['곡도 단검', '바람 쌍단검'], ranger: ['긴 장궁', '천둥 활'], paladin: ['성스러운 철퇴', '성스러운 망치'],
  ninja: ['그림자 수리검', '연옥 바람총'], witch: ['번개 마법봉', '별 마법봉'], blackknight: ['심연의 낫', '심연의 서리창'],
  vampire: ['핏빛 팔보호대', '혈월 단검'], druid: ['대지의 창', '세계수 수정구'], cleric: ['축복의 마법봉', '천상의 성서']
};
const OFFHAND_NAMES = {
  knight: ['나무 원형 방패', '영웅의 황금 갑옷'], barbarian: ['가죽 목제 방패', '불사조 방패'], mage: ['마력 수정', '별빛 수정'],
  rogue: ['독묻은 단검', '그림자 보조검'], ranger: ['화살통', '하늘 날개 부츠'], paladin: ['성광 방패', '태양의 방패'],
  ninja: ['보조 수리검', '월영 두건'], witch: ['마법 부적', '별빛 마도서'], blackknight: ['흑철 방패', '심연의 흉갑'],
  vampire: ['천사 반지', '붉은 달 엘릭서'], druid: ['나뭇잎 관', '고대 숲의 띠'], cleric: ['기도서', '축복의 성서']
};
/* v133: 전설·신화 장비 8종(legend8)을 EQUIP_ART 상위 티어에 1:1 연결 — 이름(WEAPON_TIER_KO·OFFHAND_NAMES)도 아이콘과 일치시켰다 */
const EQUIP_ART = {
  knight: ['sword', 'longsword', 'dragon_blade', 'round_shield', 'golden_armor'],
  barbarian: ['battle_axe', 'axe', 'halberd', 'round_shield', 'phoenix_shield'],
  mage: ['magic_staff', 'ice_wand', 'phoenix_staff', 'crystal_orb', 'mythic_gem'],
  rogue: ['dual_daggers', 'scimitar', 'wind_dagger', 'throwing_knife', 'dagger'],
  ranger: ['crossbow', 'longbow', 'thunder_bow', 'quiver_of_arrows', 'wing_boots'],
  paladin: ['warhammer', 'mace', 'holy_hammer', 'kite_shield', 'emerald_shield'],
  ninja: ['katana', 'throwing_knife', 'blowgun', 'throwing_knife', 'cloak'],
  witch: ['magic_wand', 'lightning_rod', 'star_wand', 'amulet', 'spell_tome'],
  blackknight: ['longsword', 'shadow_scythe', 'frost_spear', 'tower_shield', 'chest_plate_armor'],
  vampire: ['gauntlets', 'bracers', 'dagger', 'angel_ring', 'mana_elixir'],
  druid: ['magic_staff', 'spear', 'crystal_orb', 'guard_helmet', 'belt'],
  cleric: ['spell_tome', 'magic_wand', 'spell_tome', 'spell_tome', 'spell_tome']
};
const EQUIP_ART_BY_ID = {};
(() => { const keys = ['_w0', '_w1', '_w2', '_s0', '_s1']; Object.keys(EQUIP_ART).forEach(cls => { keys.forEach((k, i) => { EQUIP_ART_BY_ID[cls + k] = EQUIP_ART[cls][i]; }); }); })();
D.EQUIP_ART = EQUIP_ART;
D.equipIcon = function(id){ return EQUIP_ART_BY_ID[id] || 'sword'; };
function mkWeapons(cls){
  const C = D.HERO_CLASSES[cls]; const tk = WEAPON_TIER_KO[cls] || ['단단한 무기', '전설의 무기'];
  return [
    { id: cls + '_w0', slot: 'weapon', cls, ko: C.weapon, rarity: 'common', style: 'A', tier: 1, atk: 0, def: 0, hp: 0, spd: 0, cost: 0, desc: '처음부터 들고 있는 기본 무기' },
    { id: cls + '_w1', slot: 'weapon', cls, ko: tk[0], rarity: 'rare', style: 'B', tier: 3, atk: 6, def: 0, hp: 0, spd: 0, cost: 120, desc: '강화된 손잡이와 빛나는 날 — 공격 +6' },
    { id: cls + '_w2', slot: 'weapon', cls, ko: tk[1], rarity: 'legend', style: 'C', tier: 6, atk: 15, def: 2, hp: 10, spd: 2, cost: 320, desc: '황금빛 룬이 타오르는 전설 장비 — 공격 +15' }
  ];
}
function mkOffhand(cls){
  const names = OFFHAND_NAMES;
  const arr = names[cls] || names.knight;
  return [
    { id: cls + '_s0', slot: 'shield', cls, ko: arr[0], rarity: 'common', style: 'A', tier: 1, atk: 0, def: 4, hp: 10, spd: 0, cost: 0, desc: '방어 +4 · 체력 +10' },
    { id: cls + '_s1', slot: 'shield', cls, ko: arr[1], rarity: 'epic', style: 'B', tier: 4, atk: 2, def: 12, hp: 26, spd: 1, cost: 220, desc: '방어 +12 · 체력 +26 · 공격 +2' }
  ];
}
D.EQUIPS = [];
D.EQUIPS_BY_ID = {};
D.registerClassEquipment = function(cls){
  if (!D.HERO_CLASSES[cls]) return;
  [...mkWeapons(cls), ...mkOffhand(cls)].forEach(e => {
    if (D.EQUIPS_BY_ID[e.id]) return;
    D.EQUIPS.push(e); D.EQUIPS_BY_ID[e.id] = e;
  });
};
D.HERO_ORDER.forEach(D.registerClassEquipment);
D.defaultEquip = function(cls){ return { weapon: cls + '_w0', shield: cls + '_s0' }; };
/* v77(#53937): 기본 장비(cost 0) 보유는 '현재 클래스 것'만 — 새 게임/초기화 시 선택한 클래스의 무기 1 + 방패 1(2/60)만 보유/장착.
   다른 클래스 기본 장비는 해당 클래스를 선택/해금할 때(hero.owned) 또는 구매·드롭으로 획득한다. 기존 세이브 호환(SAVE_KEY·SAVE_VERSION 무변경). */
D.equipOwned = function(id){
  const e = D.EQUIPS_BY_ID[id]; if (!e) return false;
  const h = (D.game && D.game.hero) || {}; const cls = h.cls || 'knight';
  if (e.cost === 0) return e.cls === cls || !!(h.owned && h.owned[id]);
  return !!(h.owned && h.owned[id]);
};
D.equipLv = function(id){ const g = D.game.hero || {}; return Math.max(0, ((g.equipLv || {})[id]) || 0); };
D.equipBonus = function(id){ const e = D.EQUIPS_BY_ID[id]; if (!e) return { atk: 0, def: 0, hp: 0, spd: 0 }; const lv = D.equipLv(id); return { atk: e.atk + lv * 2, def: e.def + lv * 1, hp: e.hp + lv * 4, spd: e.spd + (lv > 0 ? 0.3 * lv : 0) }; };
D.upgradeCost = function(id){ const lv = D.equipLv(id); return 40 + lv * 35; };
/* v10.5 (#44707): 무기·갑옷 '벗기' 실제 상태 — 무기 해제 = 맨손(eq.weapon=null, ATK 40%), 갑옷 해제 = 가벼운 기본 옷(h.armorOn=false).
   D.EQUIPS(60종) 레지스트리는 그대로 두고(회귀 테스트 보존) 갑옷은 hero.armorOn 플래그로 소유·토글한다. */
W.BARE_HAND_ATK_MUL = 0.4;
D.BARE_HAND_ATK_MUL = 0.4;
// Preserve the field level curve and dungeon base. Gear HP applies once in either mode.
function heroMaxHp(mode, hero, equipmentHp){
  const level = Math.max(1, hero.lvl || 1);
  const base = mode === 'dungeon' ? 180 : 104 + (level - 1) * 12;
  return base + equipmentHp + (Math.max(1, hero.gearLv || 1) - 1) * 8;
}
// DEF 16 is the starter loadout. Keep that damage baseline and round once.
W.heroDamageTaken = function(player, raw, boss = false){
  if (!(raw > 0)) return 0;
  const cls = D.game.hero?.cls;
  const factor = player.block ? 0.75 : cls === 'barbarian' ? 1.15 : boss && cls === 'rogue' ? 1.05 : 1;
  return Math.max(1, Math.round(raw * factor * 56 / (40 + (player.defense ?? 16))));
};
W.syncHeroHealth = function(){
  const hero = D.game.hero || {};
  const gear = W.equipState();
  const bonus = gear.bonus.hp;
  function sync(player, mode){
    if (!player) return;
    // Refresh even on swaps that leave maximum HP unchanged.
    player.moveSpeed = gear.stats.spd;
    player.defense = gear.stats.def;
    player.block = gear.cls === 'knight' && gear.shieldOn;
    const next = heroMaxHp(mode, hero, bonus);
    if (player.maxHp === next && player.hp != null) return;
    // Keep fractional HP: rounding here would allow healing by swapping gear.
    const ratio = player.hp == null || !(player.maxHp > 0) ? 1 : player.hp / player.maxHp;
    player.maxHp = next;
    player.hp = Math.min(1, Math.max(0, ratio)) * next;
  }
  sync(W.field?.player, 'field');
  if (W.dungeon?.state === 'play') sync(W.dungeon.player, 'dungeon');
};
W.equipState = function(){
  const h = D.game.hero || {}; const cls = h.cls || 'knight'; const eq = Object.assign(D.defaultEquip(cls), h.equip || {});
  const bareHand = !!(h.equip && Object.prototype.hasOwnProperty.call(h.equip, 'weapon') && h.equip.weapon === null);
  if (bareHand) eq.weapon = null;
  else if (D.EQUIPS_BY_ID[eq.weapon] == null || D.EQUIPS_BY_ID[eq.weapon].cls !== cls || D.EQUIPS_BY_ID[eq.weapon].slot !== 'weapon') eq.weapon = cls + '_w0';
  /* v10.8(#45189): 방패 해제 = eq.shield = null (왼손 진짜 비움) — 기본 방패로 되돌리는 버그 수정 */
  const bareShield = !!(h.equip && Object.prototype.hasOwnProperty.call(h.equip, 'shield') && h.equip.shield === null);
  if (bareShield) eq.shield = null;
  else if (D.EQUIPS_BY_ID[eq.shield] == null || D.EQUIPS_BY_ID[eq.shield].cls !== cls || D.EQUIPS_BY_ID[eq.shield].slot !== 'shield') eq.shield = cls + '_s0';
  h.equip = eq;
  const armorOn = h.armorOn !== false;
  const w = eq.weapon ? D.equipBonus(eq.weapon) : { atk: 0, def: 0, hp: 0, spd: 0 };
  const s = eq.shield ? D.equipBonus(eq.shield) : { atk: 0, def: 0, hp: 0, spd: 0 };
  /* v10.8(#45199): 여행자 튜닉 설명과 코드 100% 일치 — 갑옷 벗어도 공격력 안 떨어짐 (갑옷 atk: 0) */
  const ar = armorOn ? { atk: 0, def: 6, hp: 20, spd: 0 } : { atk: 0, def: 0, hp: 0, spd: 0 };
  const g = W.heroBaseGear ? W.heroBaseGear() : (W._heroGearBase ? W._heroGearBase() : null);
  const base = g || { atk: 12, gearLv: 1, cls };
  const bonus = { atk: w.atk + s.atk + ar.atk, def: w.def + s.def + ar.def, hp: w.hp + s.hp + ar.hp, spd: w.spd + s.spd + ar.spd };
  const gearLv = Math.max(1, h.gearLv || 1);
  const baseAtk = bareHand ? Math.round(base.atk * D.BARE_HAND_ATK_MUL) : base.atk;
  const wDef = D.EQUIPS_BY_ID[eq.weapon];
  const sDef = eq.shield ? D.EQUIPS_BY_ID[eq.shield] : null;
  return {
    cls, ko: (D.HERO_CLASSES[cls] || {}).ko || cls, equip: eq,
    weapon: wDef || null, shield: sDef || null,
    weaponOn: !!eq.weapon, shieldOn: !!eq.shield, bareShield, armorOn, bareHand,
    stats: { atk: baseAtk + w.atk + s.atk + ar.atk, def: 6 + bonus.def, hp: heroMaxHp(D.app?.mode, h, bonus.hp), spd: +((base.spd ?? D.HERO_CLASSES[cls]?.spd ?? 7.4) + bonus.spd).toFixed(2) },
    bonus, gearLv, glow: Math.min(1, (gearLv - 1) * 0.28 + (wDef && wDef.rarity === 'legend' ? 0.45 : 0)),
    owned(id){ const e = D.EQUIPS_BY_ID[id]; if (!e) return false; return D.equipOwned(id); }
  };
};
function refreshHeroNow(){
  try { if (W.refreshFieldHero) W.refreshFieldHero(); } catch (e) {}
  try {
    const G = W.dungeon; if (G && G.scene && G.hero) { G.hero.dispose?.(); G.scene.remove(G.hero.group); G.hero = W.makeClassHero ? W.makeClassHero((D.game.hero || {}).cls || 'knight', {}) : null; if (G.hero) { G.scene.add(G.hero.group); G.hero.group.position.set(G.player.x, 0, G.player.z); } }
  } catch (e) {}
}
W.equipItem = function(id){
  const e = D.EQUIPS_BY_ID[id]; if (!e) return { ok: false };
  const h = D.game.hero = D.game.hero || { cls: 'knight', gearLv: 1 };
  if (e.cls !== (h.cls || 'knight')) return { ok: false, reason: 'class' };
  const eq = Object.assign(D.defaultEquip(h.cls || 'knight'), h.equip || {});
  if (!D.equipOwned(id)) return { ok: false, reason: 'locked', cost: e.cost };
  eq[e.slot] = id; h.equip = eq; D.save(); refreshHeroNow();
  try { Sfx().uiConfirm && Sfx().uiConfirm(); } catch (er) {}
  return { ok: true, slot: e.slot, id, stats: W.equipState().stats };
};
W.unequipItem = function(slot){
  if (!['weapon','shield','armor'].includes(slot)) return {ok:false, reason:'slot'};
  const h = D.game.hero = D.game.hero || { cls: 'knight', gearLv: 1 }; const cls = h.cls || 'knight'; const eq = Object.assign(D.defaultEquip(cls), h.equip || {});
  if (slot === 'weapon') { eq.weapon = null; }
  else if (slot === 'armor') { h.armorOn = false; }
  else { eq.shield = null; /* v10.8(#45189): 방패 해제 = 진짜 비움 */ }
  h.equip = eq; D.save(); refreshHeroNow();
  return { ok: true, slot, stats: W.equipState().stats, weaponOn: eq.weapon !== null, shieldOn: eq.shield !== null, armorOn: h.armorOn !== false };
};
W.setShieldOn = function(on){ const h = D.game.hero = D.game.hero || { cls: 'knight', gearLv: 1 }; const cls = h.cls || 'knight'; const eq = Object.assign(D.defaultEquip(cls), h.equip || {}); if (!on) eq.shield = null; else if (!eq.shield) eq.shield = cls + '_s0'; h.equip = eq; D.save(); refreshHeroNow(); return { ok: true, shieldOn: eq.shield !== null, stats: W.equipState().stats }; };
/* v10.8(#45233): 장비 전체 해제 1탭 — 무기·방패·갑옷 한 번에 싹! */
W.unequipAll = function(){ const h = D.game.hero = D.game.hero || { cls: 'knight', gearLv: 1 }; const cls = h.cls || 'knight'; const eq = Object.assign(D.defaultEquip(cls), h.equip || {}); eq.weapon = null; eq.shield = null; h.armorOn = false; h.equip = eq; D.save(); refreshHeroNow(); return { ok: true, stats: W.equipState().stats, weaponOn: false, shieldOn: false, armorOn: false }; };
W.setArmorOn = function(on){ const h = D.game.hero = D.game.hero || { cls: 'knight', gearLv: 1 }; h.armorOn = !!on; D.save(); refreshHeroNow(); return { ok: true, armorOn: h.armorOn, stats: W.equipState().stats }; };
W.setWeaponOn = function(on){ const h = D.game.hero = D.game.hero || { cls: 'knight', gearLv: 1 }; const cls = h.cls || 'knight'; const eq = Object.assign(D.defaultEquip(cls), h.equip || {}); if (!on) eq.weapon = null; else if (!eq.weapon) eq.weapon = cls + '_w0'; h.equip = eq; D.save(); refreshHeroNow(); return { ok: true, weaponOn: eq.weapon !== null, stats: W.equipState().stats }; };
W.buyEquip = function(id){
  const e = D.EQUIPS_BY_ID[id];
  if (!e || e.id !== id) return { ok: false };
  if (e.cls !== (D.game.hero?.cls || 'knight')) return {ok:false, reason:'class'};
  const h = D.game.hero = D.game.hero || { cls: 'knight', gearLv: 1 }; h.owned = h.owned || {};
  if (h.owned[id] || D.equipOwned(id)) return { ok: true, already: true };
  if ((D.game.coins || 0) < e.cost) return { ok: false, reason: 'coins', cost: e.cost };
  D.game.coins -= e.cost; h.owned[id] = true; D.save();
  return W.equipItem(id);
};
W.upgradeEquip = function(id){
  const e = D.EQUIPS_BY_ID[id]; if (!e) return { ok: false };
  const h = D.game.hero = D.game.hero || { cls: 'knight', gearLv: 1 }; h.owned = h.owned || {};
  if (!D.equipOwned(id)) return { ok: false, reason: 'locked' };
  const lv = D.equipLv(id); if (lv >= 5) return { ok: false, reason: 'max' };
  const cost = D.upgradeCost(id); if ((D.game.coins || 0) < cost) return { ok: false, reason: 'coins', cost };
  D.game.coins -= cost; h.equipLv = h.equipLv || {}; h.equipLv[id] = lv + 1; D.save(); refreshHeroNow();
  try { Sfx().anvil && Sfx().anvil(); } catch (er) {}
  return { ok: true, id, lv: lv + 1, cost };
};
/* v70(#52749): 원터치 최적 장착 — 보유 장비(무기·보조·갑옷)를 총 스탯 점수(ATK·DEF·HP·SPD + 등급)로 비교해 슬롯별 최강을 자동 장착 */
W.autoEquipBest = function(){
  const h = D.game.hero = D.game.hero || { cls: 'knight', gearLv: 1 };
  const cls = h.cls || 'knight';
  const before = W.equipState(); const b0 = Object.assign({}, before.stats);
  const st = before;
  const RARW = { common: 0, rare: 1, epic: 2, legend: 3 };
  const score = (id) => { const e = D.EQUIPS_BY_ID[id]; if (!e) return -1; const b = D.equipBonus(id); return b.atk * 3 + b.def * 2 + b.hp * 0.5 + b.spd * 2 + (RARW[e.rarity] || 0) * 0.01; };
  /* 같은 클래스·같은 슬롯의 보유 아이템 중 최고 점수 (기본 장비 cost 0은 항상 보유) */
  const bestOf = (slot) => { let best = null, bs = -1; D.EQUIPS.forEach(e => { if (e.cls !== cls || e.slot !== slot || !st.owned(e.id)) return; const s = score(e.id); if (s > bs) { bs = s; best = e; } }); return best; };
  const eq = Object.assign(D.defaultEquip(cls), h.equip || {});
  const changed = [];
  const bw = bestOf('weapon'); if (bw && eq.weapon !== bw.id) { eq.weapon = bw.id; changed.push(bw.ko); }
  const bs = bestOf('shield'); if (bs && eq.shield !== bs.id) { eq.shield = bs.id; changed.push(bs.ko); }
  if (h.armorOn === false) { h.armorOn = true; changed.push(armorInfo(cls).name); }
  h.equip = eq;
  if (changed.length) { D.save(); refreshHeroNow(); }
  const after = W.equipState(); const a0 = Object.assign({}, after.stats);
  return { ok: true, changed: changed.length > 0, changedItems: changed, before: b0, after: a0, dAtk: a0.atk - b0.atk, dDef: a0.def - b0.def, dHp: a0.hp - b0.hp };
};

/* 장비 3D 썸네일 베이킹 (실제 makeClassHero 소품/방패 그룹 렌더) */
let _eqRig = null;
/* v172 병렬 5 (#71271): 베이킹이 끝나면 장비 썸네일 전용 WebGL 컨텍스트를 즉시 해제(dispose+forceContextLoss) */
W.releaseEquipThumbRig = function(){
  try { if (_eqRig) { _eqRig.r.dispose(); try { _eqRig.r.forceContextLoss(); } catch (e) {} } } catch (e) {}
  _eqRig = null;
  return true;
};
function bakeEquips(){
  W._thumbs = W._thumbs || {};
  try {
    /* 이미 모든 장비 썸네일이 있으면 컨텍스트를 새로 만들지 않는다(재호출 0) */
    if (D.HERO_ORDER && D.EQUIPS && !D.HERO_ORDER.some(cls => D.EQUIPS.some(e => e.cls === cls && !W._thumbs['eq:' + e.id]))) { try { W.releaseEquipThumbRig(); } catch (e) {} return; }
    if (!_eqRig) {
      const c = document.createElement('canvas'); c.width = c.height = 96;
      /* v144: preserveDrawingBuffer:false — c.toDataURL 은 r.render 직후 같은 태스크에서 동기 수행 */
      /* v172 병렬 5 (#71271): 모바일 antialias OFF(MSAA 백버퍼 절감) — 데스크톱만 antialias */
      const r = new THREE.WebGLRenderer({ canvas: c, antialias: !(W && W.isMobile), alpha: true, preserveDrawingBuffer: false }); r.setPixelRatio(1); r.setSize(96, 96, false); r.outputEncoding = THREE.sRGBEncoding;
      const sc = new THREE.Scene(); if (W.envTex) sc.environment = W.envTex; sc.add(new THREE.HemisphereLight(0xffffff, 0x9fb8a8, 1.0)); const dl = new THREE.DirectionalLight(0xfff2d8, 1.3); dl.position.set(2.5, 4, 3.5); sc.add(dl);
      _eqRig = { r, sc, cam: new THREE.PerspectiveCamera(30, 1, 0.05, 30), c };
    }
    D.HERO_ORDER.forEach(cls => {
      const hg = D.game.hero || {}; const keep = { cls: hg.cls, equip: hg.equip };
      D.game.hero = Object.assign({}, hg, { cls, gearLv: 1, equip: { weapon: cls + '_w0', shield: cls + '_s0' } });
      let h = null; try { h = W.makeClassHero(cls, { height: 1.42 }); } catch (e) {}
      D.game.hero.cls = keep.cls; if (keep.equip) D.game.hero.equip = keep.equip;
      if (!h) return;
      const renderGroup = (key, obj) => {
        if (W._thumbs[key]) return;
        try {
          const wrap = new THREE.Group(); const grp = obj;
          const box = new THREE.Box3().setFromObject(grp); const ctr = new THREE.Vector3(); box.getCenter(ctr); const sz = new THREE.Vector3(); box.getSize(sz);
          grp.position.sub(ctr); wrap.add(grp); wrap.rotation.set(0.25, 0.6, -0.35); _eqRig.sc.add(wrap);
          const d = Math.max(sz.x, sz.y, sz.z) * 1.8 + 0.5; _eqRig.cam.position.set(d * 0.35, d * 0.4, d); _eqRig.cam.lookAt(0, 0, 0);
          _eqRig.r.render(_eqRig.sc, _eqRig.cam); W._thumbs[key] = _eqRig.c.toDataURL('image/png');
          _eqRig.sc.remove(wrap);
        } catch (e) {}
      };
      // weapon/offhand: 3 styles → clone prop? buildWeaponProp not exported; use prop with different scale/rotation per style + shield prop
      D.EQUIPS.filter(e => e.cls === cls).forEach(e => {
        const key = 'eq:' + e.id;
        if (W._thumbs[key]) return;
        try {
          const src = e.slot === 'weapon' ? h.prop : (h.shieldProp || h.prop);
          if (!src) return;
          const clone = src.clone(true);
          const sc = e.style === 'C' ? 1.35 : e.style === 'B' ? 1.15 : 1.0;
          clone.scale.setScalar(sc);
          if (e.rarity !== 'common') { clone.traverse(o => { if (o.isMesh && o.material && o.material.emissive) { try { o.material = o.material.clone(); o.material.emissive = new THREE.Color(e.rarity === 'legend' ? 0xffb020 : e.rarity === 'epic' ? 0x9a5bff : 0x3fa0ff); o.material.emissiveIntensity = e.rarity === 'legend' ? 0.9 : 0.55; } catch (er) {} } }); }
          renderGroup(key, clone);
        } catch (err) {}
      });
      try { h.group && h.group.parent && h.group.parent.remove(h.group); } catch (e) {}
    });
  } catch (e) {} finally { try { W.releaseEquipThumbRig(); } catch (e) {} }
}

/* heroGear 래핑: 장비 보너스 합산 + 장비 룩(무기 스타일) 전달 */
const _heroGearBase = W.heroGear;
W._heroGearBase = _heroGearBase;
W.heroGear = function(){
  const g = _heroGearBase.apply(this, arguments);
  try {
    const st = W.equipState();
    g.atk = st.stats.atk; g.def = st.stats.def; g.hpMax = st.stats.hp; g.spd = st.stats.spd;
    g.weapon = st.weapon ? (st.weapon.ko + (st.weapon.rarity !== 'common' && D.equipLv(st.weapon.id) > 0 ? ' (+' + D.equipLv(st.weapon.id) * 2 + ')' : '')) : '맨손';
    g.equipStyle = st.weapon ? st.weapon.style : 'A'; g.shieldStyle = st.shield ? st.shield.style : 'A'; g.equipWeapon = st.weapon ? st.weapon.id : null; g.equipShield = st.shield ? st.shield.id : null;
    g.weaponOn = st.weaponOn; g.armorOn = st.armorOn; g.shieldOn = st.shieldOn;
    g.glow = Math.min(1, (g.gearLv - 1) * 0.28 + (st.weapon ? (st.weapon.rarity === 'legend' ? 0.4 : st.weapon.rarity === 'epic' ? 0.25 : st.weapon.rarity === 'rare' ? 0.15 : 0) : 0));
  } catch (e) {}
  return g;
};

/* ---------------- 가방 UI: 장비 탭 ---------------- */
/* v65(#52187): 가방 탭에 3D 아이콘 — 소지품=가방 토큰 · 장비=검 (장비 창은 가방 아이콘 안으로 통합) */
const _bagTabIco = (kind) => kind === 'equip'
  ? '<img class="bag-tab-ico" src="assets/icons/chibi/128/sword.png?v=174" alt="" draggable="false">'
  : '<img class="bag-tab-ico" src="assets/ui/hud-icons/hud-bag-128.webp" alt="" draggable="false">';
const _bagTabsHtml = (active) => '<div class="bag-tabs"><button type="button" class="bag-tab' + (active !== 'equip' ? ' on' : '') + '" data-bag-tab="items">' + _bagTabIco('items') + '소지품</button><button type="button" class="bag-tab' + (active === 'equip' ? ' on' : '') + '" data-bag-tab="equip">' + _bagTabIco('equip') + '장비</button></div>';
UI._bagTab = 'items';
const _renderBag = UI.renderBag;
UI.renderBag = function(){
  const body = $('#bagBody'); if (!body) { return _renderBag.apply(this, arguments); }
  const tab = UI._bagTab || 'items';
  if (tab !== 'equip') {
    _renderBag.apply(this, arguments);
    body.innerHTML = _bagTabsHtml('items') + body.innerHTML;
    return;
  }
  body.innerHTML = _bagTabsHtml('equip') + equipHtml();
};
/* ---------------- v151(#66802): 직업별 갑옷 1:1 매칭 ----------------
   전 직업 공통 하드코딩('여행자 튜닉' + 갈색 천 아이콘)을 현재 캐릭터 직업(D.game.hero.cls)의
   실제 3D 갑옷 이름·설명·테마 칩·치비 아이콘으로 교체 — 12클래스 전부. */
const CLASS_ARMOR = {
  knight:      { name: '강철 판금 갑옷',   theme: '강철',   ink: '#5f7fa6', soft: '#e7eef7', icon: 'chest_plate_armor', desc: '강철 판금과 붉은 망토 — 정면에서 버텨 내는 묵직한 방어' },
  barbarian:   { name: '야수 가죽 갑옷',   theme: '야수',   ink: '#a2632c', soft: '#f7ead9', icon: 'leather_armor',     desc: '짐승 가죽을 두른 야성 — 부딪힐수록 단단해지는 방어' },
  mage:        { name: '별빛 로브',        theme: '별빛',   ink: '#7a5cd6', soft: '#efeafc', icon: 'cloak',             desc: '별가루가 흐르는 로브 — 마법사를 감싸는 가벼운 수호' },
  rogue:       { name: '그림자 가죽옷',    theme: '그림자', ink: '#4f6170', soft: '#e6ecf0', icon: 'leather_armor',     desc: '그림자에 녹아드는 가죽옷 — 소리 없이 몸을 지켜요' },
  ranger:      { name: '숲 가죽 튜닉',     theme: '숲',     ink: '#3f8a55', soft: '#e4f3e8', icon: 'cloak',             desc: '숲의 이끼빛 가죽 튜닉 — 바람과 나뭇잎을 닮은 방어' },
  paladin:     { name: '황금 성기사 판금', theme: '성광',   ink: '#b5851a', soft: '#fbf1d6', icon: 'golden_armor',      desc: '태양 문양 황금 판금 — 성광으로 감싸는 성스러운 방어' },
  ninja:       { name: '그림자 닌자 복',   theme: '그림자', ink: '#414a63', soft: '#e5e8f1', icon: 'cloak',             desc: '어둠에 스며드는 닌자 복 — 잔상처럼 빠르게 지켜요' },
  witch:       { name: '별빛 마녀 로브',   theme: '별빛',   ink: '#9a4fd0', soft: '#f4e8fb', icon: 'cloak',             desc: '별가루 자락이 흐르는 로브 — 저주를 비껴 내는 수호' },
  blackknight: { name: '심연 흑철 판금',   theme: '심연',   ink: '#5b4b96', soft: '#ebe7f8', icon: 'chest_plate_armor', desc: '칠흑 흑철 판금 — 심연의 어둠이 감싸는 중갑' },
  vampire:     { name: '핏빛 귀족 망토',   theme: '핏빛',   ink: '#a83244', soft: '#fae6e9', icon: 'cape',              desc: '핏빛 안감의 귀족 망토 — 어둠 속에서 우아하게 지켜요' },
  druid:       { name: '대자연 잎새 로브', theme: '자연',   ink: '#4a8f52', soft: '#e7f3e6', icon: 'cloak',             desc: '이끼와 이파리가 얽힌 로브 — 숲이 감싸 주는 방어' },
  cleric:      { name: '축복의 사제 예복', theme: '축복',   ink: '#b08a2e', soft: '#f9f0d8', icon: 'golden_armor',      desc: '성광 자수가 놓인 예복 — 축복으로 감싸는 방어' }
};
D.CLASS_ARMOR = CLASS_ARMOR;
function armorInfo(cls){
  const c = cls || (D.game && D.game.hero && D.game.hero.cls) || 'knight';
  return CLASS_ARMOR[c] || CLASS_ARMOR.knight;
}
function armorCard(){
  const st = W.equipState(); const on = st.armorOn; const ar = armorInfo(st.cls);
  return '<div class="eq-card r-common armor' + (on ? ' equipped' : '') + '" data-eq-card="armor" data-armor-cls="' + esc(st.cls) + '">' +
    '<span class="eq-thumb"><img class="chibi-eq-ic" src="assets/icons/chibi/128/' + ar.icon + '.png?v=174" alt="" draggable="false"></span>' +
    '<div class="eq-info"><b>' + esc(ar.name) + '</b><span class="eq-rar r-common eq-armor-chip" data-armor-theme="' + esc(ar.theme) + '" style="color:' + ar.ink + ' !important; background:' + ar.soft + ' !important; border-color:' + ar.ink + ' !important;">' + esc(ar.theme) + '</span>' +
    '<small><span class="eq-delta">' + (on ? '방어 +6 · 체력 +20' : '해제됨 · 가벼운 기본 옷 차림') + '</span></small>' +
    '<small>' + (on ? esc(ar.desc) : '갑옷을 벗고 가볍게 — 3D 모델도 기본 옷으로 바뀌어요') + '</small></div>' +
    '<button type="button" class="eq-act' + (on ? ' off' : '') + '" data-armor-toggle="1">' + (on ? '해제' : '착용') + '</button></div>';
}
function equipHtml(){
  const st = W.equipState(); const cls = st.cls; const g = D.game;
  const items = D.EQUIPS.filter(e => e.cls === cls);
  const card = (e) => {
    const eq = st.equip[e.slot] === e.id; const owned = st.owned(e.id); const lv = D.equipLv(e.id); const R = EQ_RARY[e.rarity] || EQ_RARY.common;
    /* v132: 슬롯·티어별 1:1 치비 아이콘 (D.equipIcon) — 보조 9클래스가 전부 round_shield 로 뜨던 오류 완치 */
    /* v134: 장비 아이콘 = 실제 손에 든 3D GLB 무기·보조 1:1 렌더 PNG (D.equipIconSrc) · v141: 60/60 전 슬롯 3D 아이콘(폴백 0) */
    const thumb = (e.slot === 'weapon' || e.slot === 'shield') ? (D.equipIconSrc ? D.equipIconSrc(e.id) : ('assets/icons/chibi/128/' + D.equipIcon(e.id) + '.png?v=174')) : ('assets/icons/chibi/128/' + armorInfo(cls).icon + '.png?v=174');
    const b = D.equipBonus(e.id);
    const deltas = [];
    if (b.atk) deltas.push('공격 +' + b.atk);
    if (b.def) deltas.push('방어 +' + b.def);
    if (b.hp) deltas.push('체력 +' + b.hp);
    if (b.spd) deltas.push('속도 +' + Number(b.spd.toFixed(2)));
    return '<div class="eq-card ' + R.cls + (eq ? ' equipped' : '') + (owned ? '' : ' locked') + '" data-eq-card="' + e.id + '">' +
      '<span class="eq-thumb"><img class="chibi-eq-ic" src="' + thumb + '" alt="" draggable="false"></span>' +
      '<div class="eq-info"><b>' + esc(e.ko) + (lv > 0 ? ' +' + lv : '') + '</b><span class="eq-rar ' + R.cls + '">' + R.ko + '</span>' +
      '<small>' + (deltas.length ? '<span class="eq-delta">' + deltas.join(' · ') + '</span>' : esc(e.desc)) + '</small>' +
      '</div>' +
      (owned ? '<button type="button" class="eq-act' + (eq ? ' off' : '') + '" data-eq-toggle="' + e.id + '">' + (eq ? '해제' : '장착') + '</button>'
             : '<button type="button" class="eq-act" data-eq-buy="' + e.id + '">' + (UI.icon ? UI.icon('coin') : '') + e.cost + '</button>') +
      (owned ? '<button type="button" class="eq-up' + ((lv < 5 && (g.coins || 0) >= D.upgradeCost(e.id)) ? ' can' : '') + '" data-eq-up="' + e.id + '"' + (lv >= 5 ? ' disabled' : '') + '>' + (lv >= 5 ? 'MAX' : '강화 ' + D.upgradeCost(e.id)) + '</button>' : '') +
      '</div>';
  };
  return '<div class="eq-head">' +
      '<div class="eq-hero"><img src="' + (W.assetThumb ? W.assetThumb('gear:' + cls) : '') + '" alt=""><div><b>' + st.ko + ' 모험가 <em>Lv.' + (Math.max(1, (g.hero || {}).lvl || 1)) + '</em></b><small>' + esc(D.HERO_CLASSES[cls].role) + ' · 장비 강화 Lv.' + st.gearLv + ' · ' + (st.weaponOn ? '무기 착용' : '맨손') + ' / ' + (st.shieldOn ? '보조 장비 착용' : '보조 장비 없음') + ' / ' + (st.armorOn ? '갑옷 착용' : '기본 옷') + '</small></div></div>' +
      '<button type="button" class="v9-btn small" id="eqAllOffBtn" data-eq-alloff="1">전체 해제</button>' +
      '<button type="button" class="v9-btn small solid" id="eqAutoBtn" data-eq-auto="1">'+ (UI.icon ? UI.icon('spark') : '') + '최적 장착</button>' +
      '<button type="button" class="v9-btn small" id="eqClassBtn" data-eq-class="1">'+ (UI.icon ? UI.icon('swap') : '') + '직업 변경</button>' +
    '</div>' +
    '<div class="eq-stats">' +
      '<div class="eq-stat atk"><small>공격 ATK</small><b>' + st.stats.atk + '</b></div>' +
      '<div class="eq-stat def"><small>방어 DEF</small><b>' + st.stats.def + '</b></div>' +
      '<div class="eq-stat hp"><small>최대 체력</small><b>' + st.stats.hp + '</b></div>' +
      '<div class="eq-stat spd"><small>속도 SPD</small><b>' + st.stats.spd + '</b></div>' +
    '</div>' +
    '<div class="eq-section"><h5>' + (UI.icon ? UI.icon('armor') : '') + '갑옷 <em>벗으면 가벼운 기본 옷 차림으로 바뀌어요</em></h5><div class="eq-grid">' + armorCard() + '</div></div>' +
    '<div class="eq-section"><h5>' + (UI.icon ? UI.icon('sword') : '') + '무기 <em>해제하면 기본 공격력의 40%로 싸워요</em></h5><div class="eq-grid">' + items.filter(e => e.slot === 'weapon').map(card).join('') + '</div></div>' +
    '<div class="eq-section"><h5><img class="chibi-eq-ic eq-h-ic" src="assets/icons/chibi/128/royal_crown_helm.png?v=174" alt="" draggable="false">보조 장비 <em>방패·투구·부적으로 방어와 체력을 올려요</em></h5><div class="eq-grid">' + items.filter(e => e.slot === 'shield').map(card).join('') + '</div></div>' +
    '<div class="eq-foot"><span class="eq-stat" style="flex:1;display:flex;justify-content:center;gap:6px;align-items:center">' + (UI.icon ? UI.icon('coin') : '') + '보유 코인 <b>' + (g.coins || 0) + '</b></span></div>';
}
/* v70(#52749): 가방 모달 안에서 바로 보이는 결과 토스트 — 전역 토스트(#toastLayer)는 모달 열림 시 숨김·#hud 스택 아래라 모달 안에 직접 띄운다 */
function bagToast(text){
  try {
    const m = document.getElementById('bagModal'); if (!m) return;
    let el = m.querySelector('.bag-toast');
    if (!el) { el = document.createElement('div'); el.className = 'bag-toast'; el.setAttribute('role', 'status'); m.appendChild(el); }
    el.textContent = text; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    clearTimeout(el._t); el._t = setTimeout(() => { el.classList.remove('on'); }, 4000);
  } catch (e) {}
}
/* v127: 장비 교체 즉시 스탯 변화(+N / -N) — ATK · DEF · HP · SPD */
function eqDeltaText(b0, a0){
  b0 = b0 || {}; a0 = a0 || {}; const p = [];
  const s = function(lab, k, digits){ const raw = (a0[k] || 0) - (b0[k] || 0); const d = digits ? Math.round(raw * 100) / 100 : Math.round(raw); if (!d) return; const v = digits ? Math.abs(d).toFixed(digits) : String(Math.abs(d)); p.push(lab + ' ' + (d > 0 ? '+' : '-') + v); };
  s('ATK', 'atk'); s('DEF', 'def'); s('HP', 'hp'); s('SPD', 'spd', 2);
  return p.join(' · ');
}
document.addEventListener('click', (e) => {
  const t = e.target; if (!t || !t.closest) return;
  const tab = t.closest('[data-bag-tab]'); if (tab) { UI._bagTab = tab.getAttribute('data-bag-tab') === 'equip' ? 'equip' : 'items'; try { Sfx().uiSelect && Sfx().uiSelect(); } catch (er) {} UI.renderBag(); return; }
  if (t.closest('#eqClassBtn')) { try { UI.closeBag(); } catch (er) {} if (UI.openCreator) UI.openCreator({ mode: 'switch' }); return; }
  /* v70(#52749): 원터치 최적 장착 — 가방 소지품 탭(#bagAutoEquipBtn) · 장비 탭(#eqAutoBtn) 공용 */
  if (t.closest('#eqAutoBtn, #bagAutoEquipBtn, [data-eq-auto]')) {
    const r = W.autoEquipBest ? W.autoEquipBest() : null;
    if (r && r.ok) {
      if (r.changed) { bagToast('최적 장착 완료! (공격력 +' + r.dAtk + ' / 방어력 +' + r.dDef + ')'); try { Sfx().uiConfirm && Sfx().uiConfirm(); } catch (er) {} }
      else bagToast('이미 최고 장비 장착 중');
    }
    UI.renderBag(); UI.refreshHud && UI.refreshHud(); return;
  }
  if (t.closest('[data-eq-alloff]')) { const r = W.unequipAll(); if (r && r.ok) UI.toast('장비 전체 해제! 무기·보조 장비·갑옷을 벗었어요 (ATK ' + r.stats.atk + ' · DEF ' + r.stats.def + ')', 'good'); UI.renderBag(); UI.refreshHud && UI.refreshHud(); return; }
  const tg = t.closest('[data-eq-toggle]'); if (tg) {
    const id = tg.getAttribute('data-eq-toggle'); const st = W.equipState(); const e = D.EQUIPS_BY_ID[id];
    const b0 = Object.assign({}, st.stats);
    if (e.slot === 'armor') { const on = !st.armorOn; const r = W.setArmorOn(on); if (r && r.ok) { const dd = eqDeltaText(b0, r.stats); UI.toast((on ? armorInfo(st.cls).name + ' 착용! 방어 ' + r.stats.def : '갑옷 해제 · 가벼운 기본 옷 차림 (방어 ' + r.stats.def + ')') + (dd ? ' · ' + dd : ''), 'good'); } UI.renderBag(); UI.refreshHud && UI.refreshHud(); return; }
    const wasOn = st.equip[e.slot] === id;
    const r = wasOn ? W.unequipItem(e.slot) : W.equipItem(id);
    if (r && r.ok) { const dd = eqDeltaText(b0, r.stats); UI.toast((wasOn ? (e.slot === 'weapon' ? e.ko + ' 해제 · 맨손 (ATK ' + r.stats.atk + ')' : e.ko + ' 해제 · 왼손 비움 (방어 ' + r.stats.def + ')') : e.ko + ' 장착! ATK ' + r.stats.atk) + (dd ? ' · ' + dd : ''), 'good'); } else if (r && r.reason === 'locked') UI.toast('먼저 구매해야 해요 (코인 ' + e.cost + ')', 'warn');
    UI.renderBag(); UI.refreshHud && UI.refreshHud(); return;
  }
  const arTg = t.closest('[data-armor-toggle]'); if (arTg) {
    const st = W.equipState(); const on = !st.armorOn; const b0 = Object.assign({}, st.stats); const r = W.setArmorOn(on);
    if (r && r.ok) { const dd = eqDeltaText(b0, r.stats); UI.toast((on ? armorInfo(st.cls).name + ' 착용! 방어 ' + r.stats.def : '갑옷 해제 · 가벼운 기본 옷 차림 (방어 ' + r.stats.def + ')') + (dd ? ' · ' + dd : ''), 'good'); }
    UI.renderBag(); UI.refreshHud && UI.refreshHud(); return;
  }
  const by = t.closest('[data-eq-buy]'); if (by) {
    const id = by.getAttribute('data-eq-buy'); const r = W.buyEquip(id); const e = D.EQUIPS_BY_ID[id];
    if (r && r.ok) UI.toast('구매 완료! 「' + e.ko + '」 장착!', 'good'); else if (r) UI.toast(r.reason === 'coins' ? '코인이 부족해요! (필요 ' + e.cost + ')' : '구매할 수 없어요.', 'warn');
    UI.renderBag(); UI.refreshHud && UI.refreshHud(); return;
  }
  const up = t.closest('[data-eq-up]'); if (up) {
    const id = up.getAttribute('data-eq-up'); const r = W.upgradeEquip(id); const e = D.EQUIPS_BY_ID[id];
    if (r && r.ok) { UI.toast('「' + e.ko + '」 +' + r.lv + ' 강화! (코인 -' + r.cost + ')', 'good'); try { Sfx().forgeSuccess && Sfx().forgeSuccess(); } catch (er) {} }
    else if (r) UI.toast(r.reason === 'max' ? '이미 최대 강화(+5)예요!' : '코인이 부족해요! (필요 ' + (r.cost || D.upgradeCost(id)) + ')', 'warn');
    UI.renderBag(); UI.refreshHud && UI.refreshHud(); return;
  }
});

/* ================================================================ 4) 직업 변경 · 전체화면 버튼 (#39837/#39938) */
function ensureMenuExtras(){
  const mb = $('#menuBody');
  if (mb && !mb.querySelector('#optClassSwitch')) {
    const row = document.createElement('div'); row.className = 'opt-row';
    row.innerHTML = '<span>캐릭터</span><button type="button" id="optClassSwitch" class="mbtn hero-switch">' + (UI.icon ? UI.icon('swap') : '') + '직업 변경 · 5클래스 캐릭터</button>';
    const anchor = mb.querySelector('#optHudReset') ? mb.querySelector('#optHudReset').closest('.opt-row') : null;
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(row, anchor); else mb.appendChild(row);
  }
  if (mb && !mb.querySelector('#optFullscreen')) {
    const row = document.createElement('div'); row.className = 'opt-row';
    row.innerHTML = '<span>화면</span><button type="button" id="optFullscreen" class="mbtn fs-btn" aria-pressed="' + (document.fullscreenElement ? 'true' : 'false') + '">' + (document.fullscreenElement ? '전체화면 끄기' : '전체화면 켜기') + '</button>';
    mb.appendChild(row);
  }
  const grid = document.querySelector('#hudMenu .hm-grid');
  if (grid && !grid.querySelector('#hmClassSwitch')) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'hm-item'; b.id = 'hmClassSwitch';
    b.innerHTML = (UI.icon ? UI.icon('swap') : '') + '<b>직업 변경</b><small>클래스 변경권 필요</small>';
    grid.insertBefore(b, grid.firstChild);
  }
}
const _renderMenu = UI.renderMenu; UI.renderMenu = function(){ _renderMenu.apply(this, arguments); ensureMenuExtras(); };
const _openMenu = UI.openMenu; UI.openMenu = function(){ _openMenu.apply(this, arguments); ensureMenuExtras(); };
const _openHudMenu = UI.openHudMenu; if (_openHudMenu) UI.openHudMenu = function(){ _openHudMenu.apply(this, arguments); ensureMenuExtras(); };

function fsIcon(){ return ''; } /* v85: 선 SVG 제거 — #hudTR #optFullscreenTop::before 3D 아이콘(assets/ui/menu-fullscreen.png)이 표시됨 */
function fsSync(){D.Fullscreen?.sync();}
UI.toggleFullscreen=function(){return D.Fullscreen?.toggle();};
function placeFullscreenButtons(){
  // 메인 HUD: 설정 옆(우측 상단 툴바)
  const tools = document.querySelector('#hudTR .v9-tr-tools');
  if (tools && !tools.querySelector('#optFullscreenTop')) {
    const b = document.createElement('button'); b.type = 'button'; b.id = 'optFullscreenTop'; b.className = 'v9-iconbtn fs-btn'; b.setAttribute('aria-label', '전체화면'); b.setAttribute('aria-pressed', 'false');
    b.innerHTML = fsIcon() + '<span>전체화면</span>';
    const menuBtn = tools.querySelector('#btnMenu'); if (menuBtn) tools.insertBefore(b, menuBtn); else tools.appendChild(b);
  }
  fsSync();
}
document.addEventListener('click', (e) => {
  const t = e.target; if (!t || !t.closest) return;
  if (t.closest('#hmClassSwitch') || t.closest('#optClassSwitch')) { try { Sfx().click && Sfx().click(); } catch (er) {} try { UI.closeHudMenu && UI.closeHudMenu(true); } catch (er) {} try { UI.closeMenu && UI.closeMenu(); } catch (er) {} if (UI.openCreator) UI.openCreator({ mode: 'switch' }); return; }
});

/* ================================================================ 5) 던전 HUD 보조 (방 이름 · 미니맵) */
/* v10.5 (#44240): 하단 공격 버튼을 가리던 보라 알약(.dg-roommap) 제거 → 상단 슬림 바 방 이름 + 지도 접기 토글 */
let _dgMapBound = false;
UI.dungeonHudTick = function(rm){
  const ui = $('#dungeonUI'); if (!ui) return;
  const old = ui.querySelector('.dg-roommap'); if (old) old.remove();
  if (!_dgMapBound) {
    _dgMapBound = true;
    const tg = document.getElementById('dungeonMapToggle');
    if (tg && !tg._bound) { tg._bound = true; tg.addEventListener('click', () => { const col = ui.classList.toggle('map-collapsed'); tg.setAttribute('aria-pressed', col ? 'true' : 'false'); tg.innerHTML = col ? ('지도' + V162_CHEV_UP) : ('지도' + V162_CHEV_DOWN); }); }
    /* v51(41780): 투명 글라스 미니맵 탭 → 확대 보기 토글 */
    const mc = document.getElementById('dungeonMinimap');
    if (mc && !mc._dgBound) { mc._dgBound = true; mc.setAttribute('role', 'button'); mc.setAttribute('aria-label', '던전 미니맵 확대 보기'); mc.setAttribute('tabindex', '0'); const tog = (ev) => { try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {} if (W.dungeonToggleMap) W.dungeonToggleMap(); try { Sfx().click && Sfx().click(); } catch (e) {} }; mc.addEventListener('click', tog); mc.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') tog(ev); }); }
  }
};

/* ================================================================ 5.5) 말풍선 (#40034 · #40048 — 아주 작고 은은하게, 최대 3개 · 쿨다운) */
const _PET_LINES = ['냠냠! 간식 어디 있어?', '같이 놀자~!', '오늘 기분 최고야!', '나 안 귀여워?', '쓰다듬어 줘!', '배고파아…', '저기 반짝이는 거 뭐지?'];
const _MOB_LINES_HIT = ['크악!', '아야!', '간다!', '덤벼!', '으르렁!'];
const _MOB_LINES_LOW = ['살려줘…!', '버틸 수가 없어…', '으악 도망쳐!'];
const _MOB_LINES_DIE = ['크윽…', '으악…!', '꺄악…'];
const _MOB_LINES_SPOT = ['누구냐!', '침입자다!', '여긴 못 들어와!'];
UI.say = function(key, text, x, y, z, cam, dur, alive){
  try {
    if (D.game.settings && D.game.settings.showBubbles === false) return false;
    if (UI.worldBubblesBlocked && UI.worldBubblesBlocked()) return false; /* v150(#44069): 모달 열림 중 말풍선 금지 */
    UI._sayLast = UI._sayLast || {}; const now = performance.now(); const _dgMode = !!(D.app && D.app.mode === 'dungeon');
    if (UI._sayLast[key] && now - UI._sayLast[key] < (_dgMode ? 4200 : 11000)) return false;
    /* v172 병렬 5 (#44612·#44622): 월드 말풍선은 전역 동시 최대 1개 — 새 말풍선이 이전 것(요정·마을주민·다른 펫·적)을 최신 우선으로 교체 */
    if (typeof UI.clearWorldBubble === 'function') UI.clearWorldBubble();
    else { (UI._bubbles || []).forEach(b => { try { b.el.remove(); } catch (e) {} }); UI._bubbles.length = 0; }
    if (!cam || !UI.bubbleAt) return false;
    UI._sayLast[key] = now; UI.bubbleAt(String(text).slice(0, 22), x, y, z, cam, dur || 1.8, alive); return true;
  } catch (e) { return false; }
};
W.say = UI.say;
let _fieldSayT = 0;
setInterval(() => {
  try {
    if (!D.app || D.app.mode !== 'field') return;
    const Fd = W.field; if (!Fd || !Fd.cam) return;
    const now = performance.now(); if (now - _fieldSayT < 2600) return; _fieldSayT = now;
    const P = Fd.player; if (!P) return;
    let cam = Fd.cam;
    // 1) 가까운 야생 몬스터 (스팟/저체력/피격)
    const pool = (W.wildV93 && W.wildV93.pool) || [];
    const near = pool.filter(M => M.active && !M.dying && M.m && Math.hypot(M.x - P.x, M.z - P.z) < 15);
    if (near.length) {
      const M = near[(Math.random() * near.length) | 0]; const k = 'mob' + (M.ph != null ? M.ph : Math.floor(M.x * 3 + M.z * 5));
      let txt = null, key = k, y = 2.2;
      if (M.hp != null && M.maxHp && M.hp / M.maxHp < 0.25) { txt = _MOB_LINES_LOW[(Math.random() * _MOB_LINES_LOW.length) | 0]; key = k + ':low'; }
      else if (M.aggro || M.state === 'chase' || M.state === 'atk') { txt = _MOB_LINES_SPOT[(Math.random() * _MOB_LINES_SPOT.length) | 0]; key = k + ':spot'; }
      if (txt) UI.say(key, txt, M.x, y, M.z, cam, 1.7);
    }
    // 2) 가까운 야생 펫 (놀이/간식)
    if (Fd.wild && Fd.wild.length && Math.random() < 0.6) {
      const w = Fd.wild.filter(q => q.pet && q.pet.group && q.pet.group.visible && Math.hypot(q.x - P.x, q.z - P.z) < 12)[0];
      if (w) UI.say('pet:' + w.key, _PET_LINES[(Math.random() * _PET_LINES.length) | 0], w.x, 1.9, w.z, cam, 1.9, function(){ return !!(w.pet && w.pet.group && w.pet.group.visible && w.pet.group.parent); });
    }
  } catch (e) {}
}, 2200);

/* ================================================================ 6) 초기화 */
UI.initV95 = function(){
  patchVfxAssets();
  try { placeFullscreenButtons(); } catch (e) {}
  try { ensureMenuExtras(); } catch (e) {}
  try { bakeEquips(); } catch (e) {}
  try {
    const api = window.FANTASY && window.FANTASY.api; if (api) {
      api.equipState = () => { const s = W.equipState(); return { cls: s.cls, weapon: s.equip.weapon, shield: s.equip.shield, stats: s.stats, bonus: s.bonus, tab: UI._bagTab, weaponOn: s.weaponOn, shieldOn: s.shieldOn, armorOn: s.armorOn, bareHand: s.bareHand, bareShield: s.bareShield }; };
      api.equipItem = (id) => W.equipItem(id);
      api.unequipItem = (slot) => W.unequipItem(slot);
      api.unequipAll = () => W.unequipAll();
      api.setWeaponOn = (on) => W.setWeaponOn(on); api.setArmorOn = (on) => W.setArmorOn(on);
      api.equipProbe = () => { const s = W.equipState(); const Fd = W.field; const h = Fd && Fd.hero; let ins = null; try { ins = h && h.inspect ? h.inspect() : null; } catch (e) {} const g = W.heroGear(); return { weaponOn: s.weaponOn, armorOn: s.armorOn, atk: s.stats.atk, def: s.stats.def, weapon: s.weapon ? s.weapon.ko : '맨손', gearAtk: g.atk, gearWeapon: g.weapon, inspect: ins, heroVisible: !!(h && h.group && h.group.visible), heroInScene: !!(h && h.group && h.group.parent) }; };
      api.upgradeEquip = (id) => W.upgradeEquip(id);
      api.bagTab = (t) => { UI._bagTab = t; UI.renderBag(); return UI._bagTab; };
      api.mood = () => ({ mood: window.GameAudio.getMood ? window.GameAudio.getMood() : null, field: W.fieldMood(), bgm: window.GameAudio.status ? window.GameAudio.status().bgm : null });
      api.toggleFullscreen = () => UI.toggleFullscreen();
    }
  } catch (e) {}
};
/* 로딩 완료 후 한 번 더 (vfx 대체 텍스처 · 장비 썸네일) */
setTimeout(() => { try { patchVfxAssets(); } catch (e) {} try { placeFullscreenButtons(); } catch (e) {} }, 1500);
setTimeout(() => { try { bakeEquips(); } catch (e) {} }, 3500);

})(window.CPL);

;

/* ─── [8/9] petland.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.2 — 부트 · 입력(멀티터치 오빗/핀치) · 모드 전환 · 히스토리 내비 · 메인 루프 */
window.CPL = window.CPL || {};
(function(D){
window.CPL.D = D;
'use strict';
const W = D.W, UI = D.UI, THREE = window.THREE;
/* v90(?v=90): querySelector 캐시 — 매 프레임 호출 GC 절감 (연결 끊긴 노드만 재조회) */
const _elCache = new Map();
const $ = (s) => { let e = _elCache.get(s); if (e && e.isConnected) return e; e = document.querySelector(s); if (e) _elCache.set(s, e); else _elCache.delete(s); return e; };
const $$ = (s) => Array.from(document.querySelectorAll(s));
/* v162(#68762·#68772): 기능성 폰트 기호(▼) 금지 — 균일 2.4px 선 인라인 SVG */
const V162_CHEV_DOWN = (UI && UI.GLYPH && UI.GLYPH.chevDown) || '<svg class="v162-gl v162-gl-down" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 9L12 15.5 18.5 9"/></svg>';
const Sfx = window.GameAudio;
const app = D.app = { mode: 'boot', frames: 0, started: false, t: 0, last: 0, ready: false, joy: { x: 0, z: 0, active: false, pid: null }, keys: {}, hudShown: false, arcadeActive: false, dungeonActive: false };
// v9.2: 오락실 허브(arcade-ui)가 D.app.enterArcade/exitArcade 를 호출 → 실제 모드 전환·게임 시작 (v9.1 미니게임 먹통의 원인)
app.enterArcade = function(gameId, stage, opts){ return enterArcade(gameId, stage, opts); };
app.exitArcade = function(toHub){ return exitArcade(!!toHub); };
app.enterCafe = enterCafe; app.exitCafe = exitCafe; app.enterArena = enterArena; app.exitArena = exitArena;
app.enterDungeon = enterDungeon; app.exitDungeon = exitDungeon;

function setMode(m){
  const prev = app.mode; app.mode = m;
  /* v170 병렬 2 (#70532): 단일 활성 루프 게이트 — 모드가 바뀌면 현재 활성 1개만 남기고 나머지 루프 rAF 를 pause/resume */
  try { const AM = window.CPL && window.CPL.ActiveMode; if (AM) AM.set(m); } catch (er) {}
  if (prev !== m) { try { if ((prev === 'field' || prev === 'dungeon') && W.clearDashGhosts) W.clearDashGhosts(); } catch (er) {} }
  if (prev !== m) { try { (UI._emotes || []).forEach(e => { try { e.img.remove(); } catch (er) {} }); UI._emotes.length = 0; (UI._bubbles || []).forEach(q => { try { q.el.remove(); } catch (er) {} }); UI._bubbles = []; (UI._floats || []).forEach(q => { try { q.el.remove(); } catch (er) {} }); UI._floats = []; } catch (er) {} }
  document.body.classList.toggle('mode-title', m === 'title');
  document.body.classList.toggle('mode-field', m === 'field');
  document.body.classList.toggle('mode-cafe', m === 'cafe');
  document.body.classList.toggle('mode-arena', m === 'arena');
  document.body.classList.toggle('mode-arcade', m === 'arcade');
  document.body.classList.toggle('mode-dungeon', m === 'dungeon');
}
function sfxClick(){ try { Sfx && Sfx.unlock && Sfx.unlock(); Sfx && Sfx.click && Sfx.click(); } catch (e) {} }
function applySettings(){
  const s = D.game.settings;
  try { Sfx && Sfx.setMuted && Sfx.setMuted(!!s.muted); Sfx && Sfx.setVolumes && Sfx.setVolumes({ bgm: s.bgm, sfx: s.sfx, voice: s.voice != null ? s.voice : s.sfx }); } catch (e) {}
  try { const _gm = s.gfxMode || 'auto'; if (W.setQuality) W.setQuality(_gm === 'auto' ? 'auto' : _gm); } catch (e) {}
  try { document.body.style.setProperty('--joy-op', s.joyOpacity != null ? s.joyOpacity : 0.34); } catch (e) {}
  try { W.applyVisibilityPrefs && W.applyVisibilityPrefs(); } catch (e) {}
  updateMuteBtn();
}
function updateMuteBtn(){
  const b = $('#titleMusic'); if (!b) return;
  const muted = !!(D.game.settings && D.game.settings.muted);
  b.innerHTML = muted ? UI.ICON.mute : UI.ICON.sound;
  b.setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기');
  b.setAttribute('aria-pressed', muted ? 'false' : 'true');
  b.classList.toggle('muted', muted);
}
function toggleMute(){
  D.game.settings.muted = !D.game.settings.muted; applySettings(); D.save(); sfxClick();
}

/* ------------------------------------------------------------------ 시작 */
function beginField(){
  try { if (W.initWildV93) W.initWildV93(); } catch (e) {}
  if (app.started) return;
  app.started = true;
  D.ensureStarter();
  if (D.Front) D.Front.start(); else { const ts = $('#titleScr'); if (ts) ts.classList.add('done'); }
  const hud = $('#hud'); if (hud) hud.classList.remove('hidden');
  setMode('field');
  W.field.player.x = 0; W.field.player.z = 5.6; W.field.player.y = 0; W.field.player.vy = 0; W.field.player.facing = Math.PI; W.field.player.vx = 0; W.field.player.vz = 0;
  try { if (W.clearTargetLock) { W.clearTargetLock('field'); W.clearTargetLock('dungeon'); } W.field.lockedTarget = null; W.field.facingLockT = 0; } catch (e) {} /* v44(#47938): 새 진입 시 타깃 락 초기화 */
  // v9.5 (#39771/#39793): 첫 진입부터 지도 순간이동과 똑같은 카메라·이동 기준으로 초기화
  if (W.resetFieldCameraAndBasis) W.resetFieldCameraAndBasis(); else if (W.resetCam) W.resetCam();
  try { const _F = W.field; if (_F) { _F.combo = 0; _F.comboT = 0; _F.atkCount = 0; _F.lastAtkAt = 0; _F.heroReactT = 0; } if (W.dungeon) { W.dungeon.strike = { combo: 0 }; } } catch (e) {} // v9.5 (#40234): 모드 진입 때 콤보 초기화
  W.spawnWildPets(); W.spawnPartyPets();
  try { (UI._bubbles || []).forEach(q => { try { q.el.remove(); } catch (er) {} }); UI._bubbles = []; (UI._floats || []).forEach(q => { try { q.el.remove(); } catch (er) {} }); UI._floats = []; } catch (er) {}
  UI.refreshHud(); UI.applyHudLayout(); UI.applyHandSwap && UI.applyHandSwap();
  try { Sfx && Sfx.unlock && Sfx.unlock(); Sfx && Sfx.startTitle && Sfx.startTitle(); } catch (e) {}
  try { Sfx && Sfx.setMood && Sfx.setMood((W.fieldMood && W.fieldMood()) || (D.game.time >= 0.62 && D.game.time < 0.88 ? 'night' : 'plaza')); } catch (e) {}
  const st = D.currentStory(); const lead = D.leader();
  if (st) setTimeout(() => { if (app.mode === 'field') UI.poke({ key: lead ? lead.key : 'dog', title: st.title, text: st.say }); }, 520);
  UI.refreshInfoChips && UI.refreshInfoChips();
  D.save();
}
function startGame(){
  if (app.started || !app.ready || (D.Front && D.Front.state !== 'title') || (D.V96 && D.V96.cut && D.V96.cut.active)) return;
  const _now = performance.now(); if (app._startLast && _now - app._startLast < 600) return; if (document.querySelector('#creatorScr.open')) return; app._startLast = _now;
  // v9.2: 새 세이브(또는 캐릭터 선택 전)는 '터치하여 시작' → 5클래스 캐릭터 선택 → '이 캐릭터로 시작!' → 광장
  if (!D.game.creatorDone && UI.openCreator) { try { Sfx && Sfx.unlock && Sfx.unlock(); } catch (e) {} UI.openCreator({ mode: 'new', onDone: () => beginField() }); return; }
  beginField();
}

/* ------------------------------------------------------------------ 필드 상호작용 */
function tameWild(key){
  const g = D.game; const w = W.field.wild.find(x => x.key === key); if (!w) return { ok: false };
  if (W.field.capture) return { ok: false, reason: 'busy' };
  if (g.snacks <= 0) { UI.toast('간식이 부족해요! 카페 상점이나 오락실 보상으로 모아 보세요.', 'warn'); return { ok: false, reason: 'snack' }; }
  g.snacks -= 1; D.save(); UI.refreshHud();
  const ok = W.startCapture(key);
  if (!ok) { g.snacks += 1; D.save(); UI.refreshHud(); return { ok: false, reason: 'start' }; }
  UI.toast('간식을 던졌다! 흔들… 흔들…', 'good');
  return { ok: true, started: true, key };
}
W.onCaptureDone = function(key, x, z){
  const g = D.game;
  const ent = D.grantPet(key); g.tamed = (g.tamed || 0) + 1; D.save();
  try { if (W.fairySay) W.fairySay('잘했어! 💛', true); } catch (e) {}
  UI.toast('팡! 「' + D.PETS[key].ko + '」 친구가 되었어요! (' + D.codexCount() + '/' + D.PET_TOTAL + ')', 'good');
  W.spawnWildPets(); W.spawnPartyPets();
  UI.refreshHud();
  if (D.advanceStory('friend')) {
    const next = D.currentStory(); const lead = D.leader();
    if (next) setTimeout(() => UI.poke({ key: lead ? lead.key : 'dog', title: next.title, text: next.say }), 650);
  } else {
    setTimeout(() => UI.poke({ key, title: '새 친구!', text: D.PETS[key].ko + '가 도감 ' + D.codexCount() + '/' + D.PET_TOTAL + '에 등록되었어요! 카페와 결투장에서 함께 활약해요.' }), 520);
  }
  return ent;
};
function doContext(){
  const ctx = W.findContext(); if (!ctx) return null;
  if (ctx.type === 'wild') return tameWild(ctx.key);
  if (ctx.type === 'cafe') { enterCafe(); return 'cafe'; }
  if (ctx.type === 'arena') { enterArena(null); return 'arena'; }
  if (ctx.type === 'arcade') { if (UI.arcade) UI.arcade.openHub(); return 'arcade'; }
  if (ctx.type === 'dungeon') { enterDungeon(); return 'dungeon'; }
  return null;
}

/* ------------------------------------------------------------------ 카페 */
function enterCafe(){
  if (app.mode === 'cafe') return;
  D.checkCharmGrants();
  W.rebuildCafeFurniture(); W.spawnCafePets();
  setMode('cafe'); UI.enterCafeUI();
  try { W.cafeAIInit && W.cafeAIInit(); } catch (e) {}
  try { UI.maybeStartVip && UI.maybeStartVip(false); } catch (e) {}
  try { Sfx && Sfx.setMood && Sfx.setMood('cafe'); Sfx && Sfx.door && Sfx.door(); } catch (e) {}
  if (UI.nav) UI.nav.push('cafe', () => exitCafe(true));
}
function exitCafe(fromNav){
  if (app.mode !== 'cafe') return;
  try { W.cafeEditExit && W.cafeEditExit(); W.cafeClearSkeleton && W.cafeClearSkeleton(); W.cafeDeselect && W.cafeDeselect(); } catch (e) {}
  setMode('field'); UI.exitCafeUI(); W.spawnPartyPets(); W.spawnWildPets(); UI.refreshHud();
  if (W.resetFieldCameraAndBasis) W.resetFieldCameraAndBasis(); // v9.5: 카페 나가기 → 필드 기준 재정렬
  try { Sfx && Sfx.setMood && Sfx.setMood((W.fieldMood && W.fieldMood()) || 'plaza'); Sfx && Sfx.door && Sfx.door(); } catch (e) {}
  if (UI.nav && !fromNav && UI.nav.has('cafe')) { UI.nav.drop('cafe'); UI.nav.programmaticBack(); }
  setTimeout(showPendingPoke, 350);
}

/* ------------------------------------------------------------------ 결투장 */
function enterArena(cupId){
  if (app.mode === 'field') setMode('arena');
  if (app.mode !== 'arena') return;
  if (cupId) {
    const r = W.arenaStart(cupId);
    if (!r.ok) { UI.toast(r.reason === 'locked' ? ('도감 ' + (((D.CUPS || []).find(c => c.id === cupId) || {}).needCodex || 12) + '/' + D.PET_KEYS.length + '를 모으면 마스터 컵이 열려요!') : r.reason === 'nopet' ? '먼저 광장에서 첫 친구를 만들어요!' : '지금은 도전할 수 없어요.', 'warn'); if (!W.arena.cup) { if (UI.arcade && UI.arcade.closeArenaUI) UI.closeArenaUI(); setMode('field'); } return r; }
    app._arenaShown = 'battle'; app._arenaResShown = null;
    UI.showArenaBattle();
    if (UI.nav) { if (UI.nav.isTop('arenaLadder')) UI.nav.replaceTop('arenaBattle', () => exitArena(true)); else if (!UI.nav.has('arenaBattle')) UI.nav.push('arenaBattle', () => exitArena(true)); }
    return r;
  }
  W.arenaClear();
  UI.openLadder();
  if (UI.nav) UI.nav.push('arenaLadder', () => exitArena(true));
  return { ok: true };
}
function exitArena(fromNav){
  const wasArena = app.mode === 'arena' || (UI.arcade && UI.arcade.closeArenaUI);
  W.arenaClear(); UI.closeArenaUI(); setMode('field'); W.spawnPartyPets(); W.spawnWildPets(); UI.refreshHud();
  if (W.resetFieldCameraAndBasis) W.resetFieldCameraAndBasis(); // v9.5: 결투장 나가기 → 필드 기준 재정렬
  try { Sfx && Sfx.setMood && Sfx.setMood((W.fieldMood && W.fieldMood()) || 'plaza'); } catch (e) {}
  app._arenaShown = null; app._arenaResShown = null;
  try { if (UI.arcade && UI.arcade.updateArenaFx) UI.arcade.updateArenaFx(); } catch (e) {}
  if (UI.nav && !fromNav) { const had = UI.nav.has('arenaBattle') || UI.nav.has('arenaLadder') || UI.nav.has('arenaForfeit'); UI.nav.drop('arenaBattle'); UI.nav.drop('arenaLadder'); UI.nav.drop('arenaForfeit'); if (had) UI.nav.programmaticBack(); }
  setTimeout(showPendingPoke, 350);
}
function showPendingPoke(){ if (!D.pendingPoke) return; const p = D.pendingPoke; D.pendingPoke = null; UI.poke(p); }
function onArenaWin(res){
  UI.refreshHud();
  if (UI.arenaWinFx) UI.arenaWinFx(res);
  if (res && res.win && res.storyAdvanced) { const next = D.currentStory(); const lead = D.leader(); if (next) D.pendingPoke = { key: lead ? lead.key : 'dog', title: next.title, text: next.say }; }
}
function onArenaLose(res){
  UI.refreshHud();
  if (UI.arenaDefeatFx) UI.arenaDefeatFx(res);
}
W.onArenaEnd(onArenaWin, onArenaLose);
W.onTip = function(){ UI.refreshHud(); };

/* ------------------------------------------------------------------ 오락실 */
function enterArcade(gameId, stage, opts){
  opts = opts || {};
  if (!D.ARCADE_GAMES[gameId]) return { ok: false };
  const fromHub = !!(UI.nav && UI.nav.isTop('arcadeHub'));
  if (UI.arcade && UI.arcade.closeHub) UI.arcade.closeHub(true);
  app.arcadeActive = true;
  setMode('arcade');
  /* v170 병렬 2 (#70532): 미니게임 식별 모드(match3·tileking·rush·survival·aqua)로 게이트 확정 — 2D 게임이면 is3DPaused()=true → 3D 렌더 0 */
  try { const AM = window.CPL && window.CPL.ActiveMode; if (AM) AM.set(AM.MODES.indexOf(gameId) >= 0 ? gameId : 'arcade'); } catch (er) {}
  /* v172 병렬 5 (#71271): 미니게임 진입 시 보조 WebGL 컨텍스트 정리 — 본게임 렌더러(+게임 렌더러)만 남겨 모바일 GPU 메모리·컨텍스트 경합 제거 */
  try { ['releasePortraitRig', 'releaseThumbRig', 'releaseEquipThumbRig'].forEach(function(k){ if (typeof W[k] === 'function') W[k](); }); } catch (er) {}
  const hud = $('#hud'); if (hud) hud.classList.remove('hidden');
  if (W.arcade) W.arcade.hotMode = !!opts.hot;
  const r = W.arcadeStart(gameId, stage || 1, opts);
  if (UI.arcade && UI.arcade.showGameUI) UI.arcade.showGameUI(gameId);
  try { if (Sfx && Sfx.unlock) Sfx.unlock(); if (Sfx && Sfx.minigameMood) Sfx.minigameMood(gameId); else if (Sfx && Sfx.setMood) Sfx.setMood('mg_' + gameId); } catch (e) {}
  if (UI.nav) { if (fromHub) UI.nav.replaceTop('arcadePlay', () => exitArcade(true, true)); else UI.nav.push('arcadePlay', () => exitArcade(true, true)); }
  return r;
}
function exitArcade(toHub, fromNav){
  app.arcadeActive = false;
  try { W.arcadeQuit && W.arcadeQuit(); } catch (e) {}
  const p = $('#arcadePlay'); if (p) { p.classList.remove('show'); p.setAttribute('aria-hidden', 'true'); }
  const res = $('#arcadeResult'); if (res) { res.classList.remove('show'); res.setAttribute('aria-hidden', 'true'); }
  setMode('field');
  const hud = $('#hud'); if (hud) hud.classList.remove('hidden');
  W.spawnPartyPets(); W.spawnWildPets(); UI.refreshHud();
  if (W.resetFieldCameraAndBasis) W.resetFieldCameraAndBasis(); // v9.5: 오락실 나가기 → 필드 기준 재정렬
  try { Sfx && Sfx.setMood && Sfx.setMood((W.fieldMood && W.fieldMood()) || 'plaza'); } catch (e) {}
  if (UI.nav && !fromNav && UI.nav.has('arcadePlay')) { UI.nav.drop('arcadePlay'); UI.nav.programmaticBack(); }
  if (toHub && UI.arcade && UI.arcade.openHub) setTimeout(() => UI.arcade.openHub(), 60);
  return true;
}
W.onArcadeEnd = function(game, res){ if (UI.arcade && UI.arcade.showResult) UI.arcade.showResult(res, game); };

/* ------------------------------------------------------------------ 던전 */
function enterDungeon(){
  if (app.mode !== 'field') return { ok: false };
  const r = W.enterDungeon(); app.dungeonActive = true;
  setMode('dungeon');
  try { if (UI.alert) UI.alert.clear('raid'); } catch (e) {} /* v91: 던전 진입 시 필드 레이드 배지 내림(동시 배지 겹침 0) */
  /* v50(#48856): 던전 내부에 필드 전용 말풍선·컨텍스트 버튼('던전 입장!')이 남지 않게 숨김 */
  try { UI.closePoke && UI.closePoke(); const bc = document.querySelector('#btnContext'); if (bc) bc.classList.remove('show'); const pk = document.querySelector('#poke'); if (pk) { pk.classList.remove('on'); pk.setAttribute('aria-hidden', 'true'); } } catch (e) {}
  W.syncHeroHealth?.();
  const hud = $('#hud'); if (hud) hud.classList.remove('hidden');
  const du = $('#dungeonUI'); if (du) du.classList.add('show');
  const cl = $('#dungeonClear'); if (cl) { cl.classList.remove('on'); cl.innerHTML = ''; }
  app._dgRoom = -1; UI.refreshHud();
  if (UI.nav) UI.nav.push('dungeon', () => exitDungeon(true));
  UI.updateHeroStatus && UI.updateHeroStatus();
  return r;
}
/* v84: 다음 층(N+1)으로 즉시 하강 — 테마 전환 + 층 스케일 HP/보상으로 재입장 */
function descendFloor(n){
  const cl = $('#dungeonClear'); if (cl) { cl.classList.remove('on'); cl.innerHTML = ''; }
  const r = W.enterDungeon(n, { nextFloor: true }); app.dungeonActive = true;
  try { Sfx && Sfx.floorUp && Sfx.floorUp(); } catch (e) {} /* v86: 다음 층(N+1층) 깔끔한 하강 큐 */
  if (UI.nav && !UI.nav.has('dungeon')) UI.nav.push('dungeon', () => exitDungeon(true));
  W.syncHeroHealth?.();
  const du = $('#dungeonUI'); if (du) du.classList.add('show');
  const hud = $('#hud'); if (hud) hud.classList.remove('hidden');
  app._dgRoom = -1; UI.refreshHud(); UI.updateHeroStatus && UI.updateHeroStatus();
  /* v127: 층 전환 토스트는 petland-dungeon.js enterDungeon 의 1줄 `N층 · 테마` 하나만 — 중복 토스트 제거 */
  return r;
}
function exitDungeon(fromNav){
  if (app.mode !== 'dungeon') return;
  W.exitDungeon(); app.dungeonActive = false;
  setMode('field');
  const hud = $('#hud'); if (hud) hud.classList.remove('hidden');
  const du = $('#dungeonUI'); if (du) du.classList.remove('show');
  const cl = $('#dungeonClear'); if (cl) { cl.classList.remove('on'); cl.innerHTML = ''; }
  const Fd = W.field; Fd.player.x = 42.2; Fd.player.z = -19.6; Fd.player.vx = 0; Fd.player.vz = 0;
  if (W.resetFieldCameraAndBasis) W.resetFieldCameraAndBasis(); // v9.5 (#39793): 던전에서 나오면 이동 기준이 뒤집히지 않게 카메라·기반 재정렬
  W.spawnPartyPets(); W.spawnWildPets(); UI.refreshHud();
  try { Sfx && Sfx.setMood && Sfx.setMood((W.fieldMood && W.fieldMood()) || 'plaza'); } catch (e) {}
  if (UI.nav && !fromNav && UI.nav.has('dungeon')) { UI.nav.drop('dungeon'); UI.nav.programmaticBack(); }
  return true;
}
W.onDungeonClear = function(res){
  const cl = $('#dungeonClear'); if (!cl) return;
  const ic = UI.icon || (() => '');
  res = res || {};
  const dg = W.dungeon || {};
  const fl = Math.max(1, Number(res.floor || dg.floor || 1) || 1); const nf = fl + 1;
  const thKo = (dg.theme && dg.theme.ko) || (W.dungeonThemeFor ? ((W.dungeonThemeFor(fl) || {}).ko || '') : '');
  const nthKo = (W.dungeonThemeFor && (W.dungeonThemeFor(nf) || {}).ko) || '';
  /* v127: 과한 보상 배지·긴 문장 제거 → 핵심 수치 1줄 요약 + 다음 층/귀환만 */
  const sumTxt = W.dungeonRewardSummary ? W.dungeonRewardSummary('clear', res) : '';
  const nextLine = nthKo ? '다음 ' + nf + '층 · ' + nthKo : '';
  const unlockLine = res.first ? '희귀·신화 야생 해금!' : '';
  const safe = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* v151 (#66951·#66963): `던전 클리어!` 웜크림/딥틸 보상 카드 — 클리어 시간·콤보·골드·경험치·상자 보상 + [마을로] ↔ [다음 층 도전] */
  const st = dg.clearStats || {};
  const tsec = Number(st.time || 0);
  const timeTxt = (st.time != null) ? (Math.floor(tsec / 60) + ':' + String(Math.round(tsec % 60)).padStart(2, '0')) : '';
  const comboN = st.combo || st.bestCombo || dg.bestCombo || 0;
  const xpN = Number(st.xp || 0);
  const dgcChip = (ico, label, val) => '<span class="dgc-chip"><i class="dgc-ico" aria-hidden="true">' + ico + '</i><b>' + safe(label) + '</b><em>' + safe(val) + '</em></span>';
  const chips = [];
  if (res.coins) chips.push(dgcChip('🪙', '골드', '+' + res.coins));
  if (xpN) chips.push(dgcChip('⭐', '경험치', '+' + xpN));
  if (res.treats) chips.push(dgcChip('🍬', '진화 사탕', '+' + res.treats));
  if (res.evoGold) chips.push(dgcChip('🌟', '황금 사탕', '+' + res.evoGold));
  if (st.chests) chips.push(dgcChip('🎁', '보물 상자', st.chests + '개'));
  if (!chips.length && sumTxt) chips.push(dgcChip('🎁', '보상', sumTxt));
  cl.innerHTML = '<div class="res-card win dg-clear-card">' +
    '<span class="res-kicker">' + safe((thKo ? thKo + ' · ' : '') + fl + '층 수호자의 대성당') + '</span>' +
    '<h3 class="res-title">던전 클리어!</h3>' +
    '<div class="dgc-meta">' + (timeTxt ? '<span class="dgc-met"><small>클리어 시간</small><b>' + timeTxt + '</b></span>' : '') +
      (comboN ? '<span class="dgc-met"><small>최고 콤보</small><b>×' + comboN + '</b></span>' : '') +
      '<span class="dgc-met"><small>층</small><b>' + fl + '층</b></span></div>' +
    (chips.length ? '<div class="dgc-chips">' + chips.join('') + '</div>' : '') +
    /* v163(#69063): 합류 친구 썸네일 — 종 이름과 1:1 인 종 아트 우선(UI.petJoinArt · 여우 = apple_fox) → 없으면 3D 포트레이트 */
    (res.pet && D.PETS[res.pet] ? '<div class="res-pet"><img src="' + ((UI.petJoinArt && UI.petJoinArt(res.pet)) || W.portrait(res.pet)) + '" alt="' + safe(D.PETS[res.pet].ko) + '"><b>' + safe(D.PETS[res.pet].ko) + '</b><small>새 친구 합류!</small></div>' : '') +
    (res.dinoPet && D.PETS[res.dinoPet] ? '<div class="res-pet"><img src="' + ((UI.petJoinArt && UI.petJoinArt(res.dinoPet)) || W.portrait(res.dinoPet)) + '" alt="' + safe(D.PETS[res.dinoPet].ko) + '"><b>' + safe(D.PETS[res.dinoPet].ko) + '</b><small>공룡 보상 합류!</small></div>' : '') +
    ((nextLine || unlockLine) ? '<p class="res-sub">' + safe([nextLine, unlockLine].filter(Boolean).join(' · ')) + '</p>' : '') +
    '<div class="res-btns"><button type="button" class="v9-btn" id="dgClearExit">' + ic('home') + '마을로</button><button type="button" class="v9-btn solid alt" id="dgClearNext">다음 층 도전' + V162_CHEV_DOWN + '</button><button type="button" class="v9-btn ghost" id="dgClearStay">계속 탐험 — 방 안에 머물기</button></div>' +
    '<p class="dgc-portal-hint">빛나는 <b>마을 귀환 포탈</b>로 들어가도 마을로 돌아가요</p></div>';
  cl.classList.add('on');
  const nx = $('#dgClearNext'); if (nx) nx.addEventListener('click', () => { cl.classList.remove('on'); descendFloor(nf); });
  /* v84(#54497·#54510): '계속 탐험' 소프트락 완치 — 오버레이만 닫던 버그, state='play' 즉시 복구 */
  const stb = $('#dgClearStay'); if (stb) stb.addEventListener('click', () => { const g = W.dungeon; if (g && g.state === 'clear') g.state = 'play'; cl.classList.remove('on'); try { UI.toast && UI.toast('빛나는 마을 귀환 포탈로 들어가면 마을로 돌아가요!', 'good'); } catch (e) {} });
  const ex = $('#dgClearExit'); if (ex) ex.addEventListener('click', () => { cl.classList.remove('on'); exitDungeon(); });
};
/* v151 (#66951): 플레이어가 쓰러졌을 때 — 조용히 입구로 튕기지 않고 `쓰러졌어요` + [다시 도전] / [마을로] */
W.onDungeonDown = function(info){
  const cl = $('#dungeonClear'); if (!cl) return;
  info = info || {};
  const dg = W.dungeon || {};
  const fl = Math.max(1, Number(info.floor || dg.floor || 1) || 1);
  const thKo = (dg.theme && dg.theme.ko) || (W.dungeonThemeFor ? ((W.dungeonThemeFor(fl) || {}).ko || '') : '');
  const safe = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  cl.innerHTML = '<div class="res-card lose dg-down-card">' +
    '<span class="res-kicker">' + safe((thKo ? thKo + ' · ' : '') + fl + '층') + '</span>' +
    '<h3 class="res-title">쓰러졌어요</h3>' +
    '<p class="res-sub">던전 입구에서 다시 일어나 도전할 수 있어요.<br>다시 도전하면 보스가 조금 회복돼요.</p>' +
    '<div class="res-btns"><button type="button" class="v9-btn" id="dgDownExit">마을로</button><button type="button" class="v9-btn solid alt" id="dgDownRetry">다시 도전</button></div></div>';
  cl.classList.add('on');
  const rt = $('#dgDownRetry'); if (rt) rt.addEventListener('click', () => { const r = W.dungeonRevive && W.dungeonRevive(); if (r && r.ok) cl.classList.remove('on'); });
  const ex = $('#dgDownExit'); if (ex) ex.addEventListener('click', () => { cl.classList.remove('on'); exitDungeon(); });
};

/* ------------------------------------------------------------------ 조이스틱 · 키보드 */
function initJoy(){
  const zone = $('#joyZone'), base = $('#joyBase'), knob = $('#joyKnob');
  if (!zone || !base || !knob) return;
  let pid = null, cx = 0, cy = 0, capturedEl = null; const R = 42;
  // v9.2: 왼쪽 엄지 존 — 안전 여백 + 좌/우 손 반전 지원 (base 지름 108 → 중심 72px)
  const rest = () => {
    const w = window.innerWidth, h = window.innerHeight;
    const swap = !!(D.game.hudPrefs && D.game.hudPrefs.handSwap);
    /* v135(#62936): 본게임 조이스틱 bottom +22px 올림 — 엄지 조작감 개선 (22 → 44) · v143(#43931): 하단 네비 바(+12)만큼 더 올림 */
    const bottomM = (app.mode === 'arena') ? 56 : 68; /* v144(#64398): 하단 3버튼 네비 바 안전 여백 +12 (56→68) · 결투장은 기존 56 유지 */
    base.classList.remove('on');
    base.style.left = Math.round((swap ? w - 72 : 72)) + 'px'; base.style.top = Math.round(h - bottomM - 54) + 'px';
    knob.style.transform = 'translate(-50%,-50%)';
  };
  // Reset both the visual pad and the movement vector when its anchor changes.
  const resetJoy = () => {
    const el = capturedEl, id = pid;
    capturedEl = null;
    pid = app.joy.pid = null;
    app.joy.x = app.joy.z = 0;
    if (el?.hasPointerCapture?.(id)) el.releasePointerCapture(id);
    rest();
  };
  UI._joyRest = resetJoy;
  rest();
  const start = (e, el) => {
    if ((app.mode !== 'field' && app.mode !== 'arena' && app.mode !== 'dungeon') || pid != null) return;
    if (e.target && e.target.closest && e.target.closest('button')) return;   // 버튼이 항상 우선!
    pid = e.pointerId; app.joy.pid = pid; capturedEl = el; cx = e.clientX; cy = e.clientY;
    base.classList.add('on'); base.style.left = cx + 'px'; base.style.top = cy + 'px';
    knob.style.transform = 'translate(-50%,-50%)';
    try { el.setPointerCapture(pid); } catch (er) {}
    e.preventDefault();
  };
  zone.addEventListener('pointerdown', (e) => { if (app.mode === 'field') start(e, zone); });
  // v9.2 아레나 / v9.5(#39771) 던전: 조이스틱 판정은 원형 base 자체에만 (화면 하단 전체를 가로막지 않는다)
  base.addEventListener('pointerdown', (e) => { if (app.mode === 'arena' || app.mode === 'dungeon') start(e, base); });
  const move = (e) => {
    if (e.pointerId !== pid) return;
    let dx = e.clientX - cx, dy = e.clientY - cy; const len = Math.hypot(dx, dy);
    const dead = R * 0.14; const k = len < dead ? 0 : Math.min(1, (len - dead) / (R - dead));
    if (len > 0.001) { app.joy.x = dx / len * k; app.joy.z = dy / len * k; } else { app.joy.x = 0; app.joy.z = 0; }
    knob.style.transform = 'translate(-50%,-50%) translate(' + (dx / Math.max(1, len) * Math.min(len, R)).toFixed(1) + 'px,' + (dy / Math.max(1, len) * Math.min(len, R)).toFixed(1) + 'px)';
    e.preventDefault();
  };
  zone.addEventListener('pointermove', move); base.addEventListener('pointermove', move);
  const up = e => { if (pid === e.pointerId) resetJoy(); };
  for (const el of [zone, base]) {
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      el.addEventListener(event, up);
    }
  }
  const clearInput = () => {
    for (const key of Object.keys(app.keys)) app.keys[key] = false;
    resetJoy();
  };
  window.addEventListener('blur', clearInput);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearInput(); app.last = performance.now(); });
  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
    app.keys[e.code] = true;
    if (e.code === 'Space') { e.preventDefault(); if (app.mode === 'arena') { const r = W.arenaRush && W.arenaRush(); if (r && r.perfect) UI.toast('PERFECT COUNTER! 2× 피해!', 'good'); } else jumpPlayer(); }
    if (e.code === 'KeyE') doContext();
    if (e.code === 'KeyF') { if (app.mode === 'field') W.heroFieldAttack && W.heroFieldAttack(); else if (app.mode === 'dungeon') W.dungeonForceAttack && W.dungeonForceAttack(); else if (app.mode === 'arena') W.arenaAttack && W.arenaAttack(); }
    if (e.code === 'KeyR') { if (app.mode === 'field') W.heroFieldSkill && W.heroFieldSkill(); else if (app.mode === 'dungeon') W.dungeonForceSkill && W.dungeonForceSkill(); else if (app.mode === 'arena') W.arenaSkill && W.arenaSkill(); }
    if ((e.code === 'ShiftLeft' || e.code === 'KeyQ')) { if (app.mode === 'field') W.heroFieldDodge && W.heroFieldDodge(); else if (app.mode === 'dungeon') W.dungeonDodge && W.dungeonDodge(); else if (app.mode === 'arena') W.arenaDash && W.arenaDash(); }
    if (e.code === 'Escape') { if (UI.hudEdit.active) UI.exitHudEdit(); UI.confirmResetClose(); const trm = document.getElementById('titleResetConfirm'); if (trm) { trm.classList.remove('open'); trm.setAttribute('aria-hidden', 'true'); } UI.closeCodex(); UI.closeBag(); UI.closeMenu(); UI.closePoke(); if (UI.closeHudMenu) UI.closeHudMenu(); if (UI.closePetStatus) UI.closePetStatus(); if (UI.closeGacha) UI.closeGacha(); }
  });
  window.addEventListener('keyup', (e) => { app.keys[e.code] = false; });
}
/* v51(#48868): 실시간 콤보 카운터 HUD (필드·던전 공용) */
let _comboEl = null, _comboLast = '';
function updateComboHud(n, active, isDungeon){
  try {
    if (!_comboEl) { _comboEl = document.createElement('div'); _comboEl.id = 'comboHud'; _comboEl.className = 'combo-hud'; _comboEl.setAttribute('aria-hidden', 'true'); document.body.appendChild(_comboEl); }
    const show = active && n >= 2;
    const key = show ? (isDungeon ? 'D' : 'F') + n : '';
    if (key !== _comboLast) {
      _comboLast = key;
      if (show) {
        _comboEl.innerHTML = '<b>콤보 <em>×' + n + '</em></b><i class="cb-bar"></i>';
        _comboEl.classList.toggle('hot', n >= 5);
        _comboEl.classList.remove('go'); void _comboEl.offsetWidth; _comboEl.classList.add('go', 'on');
      } else _comboEl.classList.remove('on', 'go', 'hot');
    }
    if (show) { const bar = _comboEl.querySelector('.cb-bar'); if (bar) bar.style.animationDuration = '1.3s'; }
  } catch (e) {}
}
function jumpPlayer(){
  const p = W.field.player;
  if (app.mode === 'dungeon') {
    /* v51(#48868): 던전 점프 — 버튼/스페이스로 도약 + 착지 먼지 Sakuga */
    const g = W.dungeon; const dp = g && g.player; if (!dp) return;
    if ((dp.jumpY || 0) > 0.05) return;
    dp.jumpVy = 9.6; dp.jumpY = 0.06;
    /* v168: 2D Sakuga 대신 3D LowPolyVFX 먼지 퍼프(각진 구름 · NormalBlending) */
    try { const LP = window.LowPolyVFX; if (LP && g.scene) { LP.attach(g.scene); LP.smoke({ x: dp.x, y: 0.18, z: dp.z }, { count: 3, size: 0.3, power: 0.8, life: 0.42, spread: 0.22, colors: [0xd8c2a0, 0xf2e7cf] }); } } catch (e) {}
    if (g.hero && g.hero.acts && g.hero.acts.Jump) { try { g.hero.play('Jump', 1.25, true); } catch (e) {} }
    try { Sfx && Sfx.jump && Sfx.jump(); } catch (e) {}
    try { if (D.game.settings.vibration !== false && navigator.vibrate) navigator.vibrate(8); } catch (e) {}
    if (typeof W.heroFieldDodge === 'function' && false) {}
    app.dgJumpT = 0.05;
    return;
  }
  if (app.mode !== 'field' || p.jumping) return;
  p.jumping = true; p.vy = 6.6;
  W.field.heroSquash = 0.5; W.field.heroSquashDir = -1; W.field.heroRollT = 0;
  /* v170(44476): 필드 점프에도 Jump 클립 재생(기존엔 던전만) — 점프 중 idle 포즈로 미끄러지지 않는다 */
  try { const _h = W.field.hero; const _ja = _h && _h.acts && _h.acts.Jump; if (_ja) { _h.play('Jump', 1.35, true); _h._atkT = Math.max(_h._atkT || 0, 0.30); } } catch (e) {}
  if (W.field.fx) W.field.fx.burst(p.x, 0.18, p.z, { color: 0xf2e7cf, count: 8, speed: 1.4, up: 0.7, size: 0.28, life: 0.4, tex: 'smoke_03' });
  /* v168: 착지 먼지 2D Sakuga → 3D LowPolyVFX 먼지 퍼프 + 불티 */
  try { const LP = window.LowPolyVFX; if (LP && W.field && W.field.scene) { LP.attach(W.field.scene); LP.smoke({ x: p.x, y: 0.16, z: p.z }, { count: 3, size: 0.28, power: 0.7, life: 0.4, spread: 0.2, colors: [0xd8c2a0, 0xf2e7cf] }); LP.sparks({ x: p.x, y: 0.2, z: p.z }, { count: 3, size: 0.1, power: 0.8, life: 0.3, spread: 0.16, colors: [0xd8c2a0, 0xffffff] }); } } catch (e) {}
  try { Sfx && Sfx.jump && Sfx.jump(); } catch (e) {}
  try { if (D.game.settings.vibration !== false && navigator.vibrate) navigator.vibrate(8); } catch (e) {}
}

/* ------------------------------------------------------------------ 캔버스 멀티터치 (필드 카메라 오빗/핀치 · 오락실 터치) */
function initCanvasTouch(){
  const cv = W.canvas; if (!cv) return;
  const ptrs = new Map();
  const arPtrs = new Map();
  const pinchDist = () => { const a = Array.from(ptrs.values()); return a.length >= 2 ? Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) : 0; };
  const dgPtrs = new Map(); const dgPinch = () => { const a = Array.from(dgPtrs.values()); return a.length >= 2 ? Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) : 0; };
  cv.addEventListener('pointerdown', (e) => {
    if (app.mode === 'field') { ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptrs.size === 2) W.field._pinchStart = W.field.camDist || 10.5; try { cv.setPointerCapture(e.pointerId); } catch (er) {} }
    else if (app.mode === 'dungeon') { /* v10.5 (#44254): 던전 360° 드래그 오빗 + 핀치 줌 (조이스틱·전투 버튼과 pointerId로 분리) */
      if (e.target && e.target.closest && e.target.closest('button')) return;
      dgPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (dgPtrs.size === 2) W.dungeon._pinchStart = W.dungeon.camDist || 15.5; try { cv.setPointerCapture(e.pointerId); } catch (er) {}
    }
    else if (app.mode === 'arcade') { arPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }); try { cv.setPointerCapture(e.pointerId); } catch (er) {} }
  });
  cv.addEventListener('pointermove', (e) => {
    if (app.mode === 'field') {
      const p = ptrs.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; const sens = D.game.settings.camSens || 1;
      if (ptrs.size >= 2) { const d = pinchDist(); if (d > 10) { const f = W.field; if (!f._pinch0) f._pinch0 = d; const ratio = Math.max(0.05, d / f._pinch0); f.camDist = D.clamp((f._pinchStart || 10.5) / ratio, 3.5, 42); f.camTouched = 2.2; } }
      else if (ptrs.size === 1 && (Math.abs(dx) + Math.abs(dy)) > 0.5) W.orbitCam(dx, dy, sens);
    } else if (app.mode === 'dungeon') {
      const p = dgPtrs.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; const sens = D.game.settings.camSens || 1;
      if (dgPtrs.size >= 2) { const d = dgPinch(); if (d > 10) { const g = W.dungeon; if (!g._pinch0) g._pinch0 = d; const ratio = Math.max(0.05, d / g._pinch0); g.camDist = D.clamp((g._pinchStart || 15.5) * ratio, 8, 24); g._pinch0 = d; g.camTouched = 2.2; } }
      else if (dgPtrs.size === 1 && (Math.abs(dx) + Math.abs(dy)) > 0.5) W.dungeonOrbit(dx, dy, sens);
    } else if (app.mode === 'arcade') {
      const p = arPtrs.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      const game = W.arcade && W.arcade.active;
      if (game === 'rush') W.arcadePointerDrag(dx, dy);
      else if (game === 'survival') { const ox = p.x - p.sx, oy = p.y - p.sy; const l = Math.hypot(ox, oy); const k = Math.min(1, l / 46); W.arcadeInput(l > 4 ? ox / l * k : 0, l > 4 ? oy / l * k : 0); W.arcade._touch = true; }
    }
  });
  const up = (e) => {
    if (ptrs.has(e.pointerId)) { ptrs.delete(e.pointerId); if (ptrs.size < 2) { W.field._pinch0 = 0; W.field._pinchStart = 0; } }
    if (dgPtrs.has(e.pointerId)) { dgPtrs.delete(e.pointerId); if (dgPtrs.size < 2) { W.dungeon._pinch0 = 0; W.dungeon._pinchStart = 0; } }
    if (arPtrs.has(e.pointerId)) { arPtrs.delete(e.pointerId); if (W.arcade && W.arcade._touch && !arPtrs.size) { W.arcadeInput(0, 0); W.arcade._touch = false; } }
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', (e) => {
    if (app.mode === 'field') { e.preventDefault(); const f = W.field; f.camDist = D.clamp((f.camDist || 10.5) * (1 + Math.sign(e.deltaY) * 0.08), 3.5, 42); f.camTouched = 2.2; }
    else if (app.mode === 'dungeon') { e.preventDefault(); const g = W.dungeon; g.camDist = D.clamp((g.camDist || 15.5) * (1 + Math.sign(e.deltaY) * 0.08), 8, 24); g.camTouched = 2.2; }
  }, { passive: false });
}

/* ------------------------------------------------------------------ 이벤트 바인딩 */
function bindUI(){
  $('#btnStart').addEventListener('click', (e) => { e.preventDefault(); sfxClick(); startGame(); });
  /* v72(#53125): 타이틀 '처음부터 시작' — 1회 인게임 확인 모달 → 저장 초기화 → 캐릭터 선택 진입 */
  (function bindTitleReset(){
    const openM = () => { const m = document.getElementById('titleResetConfirm'); if (!m) return; m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); };
    const closeM = () => { const m = document.getElementById('titleResetConfirm'); if (!m) return; m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); };
    const trBtn = document.getElementById('btnTitleReset');
    if (trBtn) trBtn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); sfxClick(); openM(); });
    const trNo = document.getElementById('titleResetNo'); if (trNo) trNo.addEventListener('click', (e) => { e.preventDefault(); sfxClick(); closeM(); });
    const trYes = document.getElementById('titleResetYes');
    if (trYes) trYes.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation(); sfxClick(); closeM();
      try { D.reset(); } catch (er) {}
      try { document.getElementById('titleStartLabel').textContent = '시작하기!'; } catch (er) {}
      const tp = document.getElementById('titleProfile'); if (tp) tp.hidden = true;
      const rp = document.getElementById('titleReplay'); if (rp) rp.hidden = true;
      if (trBtn) trBtn.hidden = true;
      app._startLast = 0;
      if (UI.openCreator) {
        try { Sfx && Sfx.unlock && Sfx.unlock(); } catch (er) {}
        UI.openCreator({ mode: 'new', onDone: () => beginField() });
      } else { location.reload(); }
    });
    const m = document.getElementById('titleResetConfirm');
    if (m) m.addEventListener('pointerdown', (e) => { if (e.target === m) closeM(); });
  })();
  $('#titleMusic').addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); toggleMute(); });

  $('#codexChip').addEventListener('click', () => { sfxClick(); UI.openCodex(); });
  $('#questLine').addEventListener('click', () => {
    sfxClick(); const st = D.currentStory();
    if (st && st.id === 'cafe' && app.mode === 'field') { enterCafe(); return; }
    if (W.cycleGuide) { const t = W.cycleGuide(); }
  });
  $('#petRing').addEventListener('click', () => { sfxClick(); if (UI.openPetStatus) UI.openPetStatus(); else { const l = D.leader(); UI.openCodex(l ? l.key : null); } });
  /* ?v=117: 우상단 금색 버튼(#btnArena 자리) = 통합 랭킹 1개 버튼 — 결투장은 전체 메뉴(#hmArena) 타일로 이동 */
  $('#btnArena').addEventListener('click', () => { sfxClick(); if (window.CPL_V114WIRE && window.CPL_V114WIRE.openRank && window.CPL_V114WIRE.openRank('codex')) return; if (app.mode === 'field') enterArena(null); });
  { const _hmArena = $('#hmArena'); if (_hmArena) _hmArena.addEventListener('click', () => { sfxClick(); try { UI.closeHudMenu && UI.closeHudMenu(true); } catch (e) {} try { UI.nav && UI.nav.drop('hudMenu'); } catch (e) {} if (app.mode === 'field') enterArena(null); }); }
  { const _hmRank = $('#hmRank'); if (_hmRank) _hmRank.addEventListener('click', () => { sfxClick(); try { UI.closeHudMenu && UI.closeHudMenu(true); } catch (e) {} try { UI.nav && UI.nav.drop('hudMenu'); } catch (e) {} if (window.CPL_V114WIRE && window.CPL_V114WIRE.openRank) window.CPL_V114WIRE.openRank('codex'); }); }
  $('#btnCafe').addEventListener('click', () => { sfxClick(); if (app.mode === 'field') enterCafe(); });
  $('#btnBag').addEventListener('click', () => { sfxClick(); UI.openBag(); });
  $('#btnMenu').addEventListener('click', () => { sfxClick(); UI.openMenu(); });
  $('#btnJump').addEventListener('pointerdown', (e) => { e.preventDefault(); try { Sfx && Sfx.unlock && Sfx.unlock(); } catch (er) {} jumpPlayer(); });
  $('#btnAttack').addEventListener('pointerdown', (e) => { e.preventDefault(); sfxClick(); if (app.mode === 'field') { const r = W.heroFieldAttack && W.heroFieldAttack(); if (r && r.ok) { try { if (r.finisher) navigator.vibrate && D.game.settings.vibration !== false && navigator.vibrate(22); } catch (er) {} } } else if (app.mode === 'dungeon') { W.dungeonForceAttack && W.dungeonForceAttack(); } });
  $('#btnSkill').addEventListener('pointerdown', (e) => {
    e.preventDefault(); sfxClick();
    if (app.mode === 'field') { const r = W.heroFieldSkill && W.heroFieldSkill(); if (r && !r.ok && r.reason === 'cd') UI.toast('스킬 쿨다운 ' + r.cd + '초!', 'warn'); }
    else if (app.mode === 'dungeon') { const r = W.dungeonForceSkill && W.dungeonForceSkill(); if (r && !r.ok && r.reason === 'cd') UI.toast('스킬 쿨다운 ' + r.cd + '초!', 'warn'); }
  });
  $('#btnDodge').addEventListener('pointerdown', (e) => {
    e.preventDefault(); sfxClick();
    if (app.mode === 'field') W.heroFieldDodge && W.heroFieldDodge(); else if (app.mode === 'dungeon') W.dungeonDodge && W.dungeonDodge();
  });
  $('#btnContext').addEventListener('pointerdown', (e) => { e.preventDefault(); sfxClick(); doContext(); });

  $('#pokeNext').addEventListener('click', () => { sfxClick(); UI.closePoke(); });
  $('#codexClose').addEventListener('click', () => { sfxClick(); UI.closeCodex(); });
  $('#bagClose').addEventListener('click', () => { sfxClick(); UI.closeBag(); });
  $('#menuClose').addEventListener('click', () => { sfxClick(); UI.closeMenu(); });
  $$('.v9-modal').forEach(m => m.addEventListener('pointerdown', (e) => { if (e.target === m && m.id !== 'worldMapModal') { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); } }));

  // 도감
  $('#codexGrid').addEventListener('click', (e) => { const c = e.target.closest('.cx-cell'); if (c) UI.codexClick(c.getAttribute('data-key')); });
  $('#codexDetail').addEventListener('click', (e) => {
    const g = D.game; const own = g.captured.filter(c => c.key === UI.codexSel); const ent = own.find(c => c.uid === UI.codexVar) || own[0]; if (!ent) return;
    /* v127: 대표/동행 교체 즉시 스탯 델타(+N / -N) 반영 */
    const core = (x) => (UI.petCoreStats ? UI.petCoreStats(x) : { atk: D.petAtk(x), hp: D.petMaxHp(x), spd: D.petSpeed(x) });
    const before = core(D.leader() || ent);
    if (e.target.closest('#cdLeader')) { D.setLeader(ent.uid); sfxClick(); const dd = UI.statDeltaText ? UI.statDeltaText(UI.statDelta(before, core(D.leader() || ent))) : ''; UI.toast('「' + D.PETS[ent.key].ko + '」 대표 펫 교체!' + (dd ? ' · ' + dd : ''), 'good'); }
    else if (e.target.closest('#cdParty')) { const was = g.party.includes(ent.uid); const ok = D.toggleParty(ent.uid); if (!ok && !g.party.includes(ent.uid)) UI.toast('동행은 최대 ' + (UI.PARTY_MAX || 3) + '마리까지예요.', 'warn'); sfxClick(); const dd = UI.statDeltaText ? UI.statDeltaText(UI.statDelta(before, core(D.leader() || ent))) : ''; if (ok) UI.toast('「' + D.PETS[ent.key].ko + '」 ' + (was ? '동행 해제' : '동행 편성') + (dd ? ' · ' + dd : ''), 'good'); }
    else if (e.target.closest('#cdTreat') || e.target.closest('#cdGoldTreat')) {
      const golden = !!e.target.closest('#cdGoldTreat');
      const r = D.useTreat(ent.uid, golden);
      if (r.ok) { sfxClick(); const ev = r.evo || {}; if (ev.lvTierUp || ev.moveUnlocked || ev.auraUp) { UI.evoFlash(); UI.toast((r.golden ? '황금 진화! ' : '진화! ') + '「' + D.PETS[ent.key].ko + '」 Lv.' + r.lvl + (ev.moveUnlocked ? ' · 필살기 「' + ev.moveName + '」 해금!' : ' · 성장!'), 'good'); D.advanceStory('cafe'); try { Sfx && Sfx.forgeSuccess && Sfx.forgeSuccess(); } catch (er) {} } else UI.toast('진화 사탕 냠냠! 「' + D.PETS[ent.key].ko + '」 Lv.' + r.lvl + '!', 'good'); }
      else UI.toast(r.reason === 'max' ? '이미 최고 레벨이에요!' : (golden ? '황금 진화 사탕이 부족해요.' : '진화 사탕이 부족해요.'), 'warn');
    }
    UI.refreshHud(); UI.renderCodex(); if (app.mode === 'field') W.spawnPartyPets();
  });

  // 가방
  $('#bagBody').addEventListener('click', (e) => { const b = e.target.closest('[data-bag-party]'); if (!b) return; const uid = +b.getAttribute('data-bag-party'); const ok = D.toggleParty(uid); if (!ok) UI.toast('파티는 최대 3마리까지예요.', 'warn'); sfxClick(); UI.renderBag(); UI.refreshHud(); if (app.mode === 'field') W.spawnPartyPets(); });

  // 설정 (기본 버튼 — 나머지 세부 설정은 life/arcade-ui 위임 핸들러)
  $('#menuBody').addEventListener('click', (e) => {
    if (e.target.closest('#optMute')) { toggleMute(); UI.renderMenu(); }
    else if (e.target.closest('#optHudReset')) { UI.resetHudLayout(); sfxClick(); }
    else if (e.target.closest('#optReset')) { sfxClick(); UI.confirmResetOpen(); }
  });
  $('#resetNo').addEventListener('click', () => { sfxClick(); UI.confirmResetClose(); });
  $('#resetYes').addEventListener('click', () => { try { Sfx && Sfx.click && Sfx.click(); } catch (e) {} D.reset(); location.reload(); });

  /* v116(감사 1 #7): #hudEditDone/#hudEditReset 바인딩은 petland-v92.js 한 곳만 유지(중복 클릭 핸들러 제거) */

  // 카페
  $('#cafeExit').addEventListener('click', () => { sfxClick(); exitCafe(); });
  $('#furnBar').addEventListener('click', (e) => { const b = e.target.closest('.furn-item'); if (!b) return; sfxClick(); UI.cafeClickFurn(b.getAttribute('data-furn')); });
  $('#cafeFeed').addEventListener('click', (e) => {
    const b = e.target.closest('[data-dish-btn]'); if (b) { sfxClick(); UI.feedClick(b.getAttribute('data-dish-btn')); return; }
    if (e.target.closest('#feedTarget')) { sfxClick(); UI.cafeCycleTarget(); }
  });

  // 결투장
  $('#cupList').addEventListener('click', (e) => { const b = e.target.closest('[data-cup-go]'); if (!b || b.disabled) return; sfxClick(); enterArena(b.getAttribute('data-cup-go')); });
  $('#arenaClose').addEventListener('click', () => { sfxClick(); exitArena(); });
  $('#arenaExit').addEventListener('click', () => { sfxClick(); if (UI.requestArenaExit) UI.requestArenaExit(); else exitArena(); });
  $('#arenaRush').addEventListener('click', () => { const r = W.arenaRush(); if (r && r.ok) { sfxClick(); if (r.perfect) UI.toast('PERFECT COUNTER! 2× 피해!', 'good'); } });
  $('#arenaDash').addEventListener('click', () => { if (W.arenaDash()) sfxClick(); });
  $('#arenaHeal').addEventListener('click', () => { if (W.arenaHeal()) sfxClick(); });
  $('#arenaSwap').addEventListener('click', () => { if (W.arenaSwap()) { UI.renderArenaBattle(true); sfxClick(); } });
  $('#arenaResult').addEventListener('click', (e) => {
    const again = e.target.closest('#arenaAgain'); const back = e.target.closest('#arenaBack');
    if (again) { sfxClick(); const cup = W.arena.result ? W.arena.result.cup : null; $('#arenaResult').classList.remove('show'); W.arenaClear(); if (cup) enterArena(cup); else UI.openLadder(); }
    else if (back) { sfxClick(); exitArena(); }
  });
  $('#arenaBattle').addEventListener('click', (e) => { if (e.target.closest('button')) return; if (W.arena.state === 'vs' && W.arena.vsT > 0.15) W.arena.vsT = 0.15; });

  // 던전
  $('#dungeonExit').addEventListener('click', () => { sfxClick(); exitDungeon(); });

  UI.initHudDrag();
  if (UI.arcade && UI.arcade.bind) UI.arcade.bind();
  if (W.bindLife) W.bindLife();
}

/* ------------------------------------------------------------------ 프레임 루프 (dt 0.05 클램프 · 120Hz 대응) */
/* v90(?v=90): 성능 수술 — ① hidden 탭 완전 정지 ② 시트/모달이 3D 화면을 가린 동안 업데이트·렌더 0 (0.2초 스로틀 검사) */
let _wbT = -1, _wbOn = false;
function worldBlocked(){
  if (app.t - _wbT < 0.2) return _wbOn;
  _wbT = app.t;
  try { _wbOn = !!document.querySelector('.v9-modal.open, .v96-modal.open, #dayReceipt.open'); } catch (e) { _wbOn = false; }
  return _wbOn;
}
function frame(ts){
  requestAnimationFrame(frame);
  const now = (typeof ts === 'number' && ts > 0) ? ts : performance.now();
  let rawDt = (now - app.last) / 1000; app.last = now;
  if (!(rawDt > 0)) rawDt = 0.016; const dt = Math.min(rawDt, 0.05);
  if (document.hidden) return;                       /* ① 백그라운드 탭: 업데이트·렌더 0 */
  /* v170 병렬 2 (#70532): 2D 미니게임(스위트 팡팡!·타일 트리오!)이 활성인 동안에는 3D 월드/타이틀 업데이트·렌더를 통째로 건너뛴다 → 100% 자원을 2D 게임에 */
  /* v170 병렬 2 (#70532): 2D 미니게임(스위트 팡팡!·타일 트리오!)이 활성인 동안에는 3D 월드/타이틀 업데이트·렌더를 통째로 건너뛴다 → 100% 자원을 2D 게임에 */
  if (app.mode !== 'arcade' && window.CPL && window.CPL.ActiveMode && window.CPL.ActiveMode.is3DPaused()) return;
  /* v172 병렬 5 (#71271): isMainWorldPaused() — 2D 미니게임 + 자체 렌더러 아쿠아(aqua)까지 본게임 3D 월드 업데이트·렌더 0 */
  if (app.mode !== 'arcade' && window.CPL && window.CPL.ActiveMode && window.CPL.ActiveMode.isMainWorldPaused && window.CPL.ActiveMode.isMainWorldPaused()) return;
  app.frames++; app.t += dt;
  if (W.qualityMode === 'auto' && W.startAutoFpsProbe) { try { W.startAutoFpsProbe(); } catch (e) {} } /* v106: 첫 2초 실측 FPS 자동 등급 */
  if (app.mode === 'title') { if(D.Front && !D.Front.live && !(D.V96 && D.V96.cut && D.V96.cut.active)) return; if(!(D.V96?.cut?.active&&D.V96.cut.timeline?.state().paused))W.updateTitle(dt); if(D.V96?.cut?.active)D.V96.updateCutscene?.(dt); W.renderer.render(W.title.scene, W.title.cam); if (UI.updateEmotes) UI.updateEmotes(dt); return; }
  if (app.mode === 'field') {
    if (worldBlocked()) return;                      /* ② 모달/시트 열림: 뒤쪽 3D rAF 스킵 */
    let ix = app.joy.x, iz = app.joy.z;
    const K = app.keys;
    const kx = ((K.KeyD || K.ArrowRight) ? 1 : 0) - ((K.KeyA || K.ArrowLeft) ? 1 : 0);
    const kz = ((K.KeyS || K.ArrowDown) ? 1 : 0) - ((K.KeyW || K.ArrowUp) ? 1 : 0);
    if (kx || kz) { const l = Math.hypot(kx, kz); ix = kx / l; iz = kz / l; }
    W.updateField(dt, { x: ix, z: iz });
    W.renderer.render(W.field.scene, W.field.cam);
    UI.updateLabels(); UI.updateContextLabel();
    if (UI.updateEmotes) UI.updateEmotes(dt);
    if (W.multiplayer) { try { W.multiplayer.update(dt); } catch (e) {} }
    app._mmT = (app._mmT || 0) - dt;
    if (app._mmT <= 0) { app._mmT = 0.14; const c = document.getElementById('minimap'); if (c) W.drawMinimap(c.getContext('2d'), 192); updateComboHud(W.field.combo || 0, (W.field.comboT || 0) > 0, false); }
    app._slowT = (app._slowT || 0) - dt;
    if (app._slowT <= 0) { app._slowT = 0.5; if (UI.arcade && UI.arcade.tickDayReceipt) UI.arcade.tickDayReceipt(); if (UI.arcade && UI.arcade.updateZoneChip) UI.arcade.updateZoneChip(); try { Sfx && Sfx.setMood && Sfx.setMood((W.fieldMood && W.fieldMood()) || 'plaza'); } catch (e) {} }
    return;
  }
  if (app.mode === 'cafe') {
    if (worldBlocked()) return;
    W.updateCafe(dt);
    W.renderer.render(W.cafe.scene, W.cafe.cam);
    if (UI.updateEmotes) UI.updateEmotes(dt);
    app._cafeT = (app._cafeT || 0) - dt;
    if (app._cafeT <= 0) { app._cafeT = 0.25; UI.updateCafeHud(); UI.refreshHud(); if (UI.updateVipPanel) UI.updateVipPanel(); }
    return;
  }
  if (app.mode === 'arena') {
    if (worldBlocked()) return;
    const K = app.keys; let ix = app.joy.x, iz = app.joy.z;
    const kx = ((K.KeyD || K.ArrowRight) ? 1 : 0) - ((K.KeyA || K.ArrowLeft) ? 1 : 0);
    const kz = ((K.KeyS || K.ArrowDown) ? 1 : 0) - ((K.KeyW || K.ArrowUp) ? 1 : 0);
    if (kx || kz) { const l = Math.hypot(kx, kz); ix = kx / l; iz = kz / l; }
    W.arena.input.x = ix; W.arena.input.z = iz;
    W.updateArena(dt);
    W.renderer.render(W.arena.scene, W.arena.cam);
    if (UI.updateEmotes) UI.updateEmotes(dt);
    if (UI.arcade && UI.arcade.updateArenaFx) UI.arcade.updateArenaFx();
    const st = W.arena.state;
    if (st === 'fight' || st === 'vs') {
      if (app._arenaShown !== 'battle') { app._arenaShown = 'battle'; UI.showArenaBattle(); }
      app._arT = (app._arT || 0) - dt;
      if (app._arT <= 0) { app._arT = 0.1; UI.renderArenaBattle(false); }
    }
    if ((st === 'win' || st === 'lose') && W.arena.result && app._arenaResShown !== W.arena.result) { app._arenaResShown = W.arena.result; UI.showArenaResult(W.arena.result, W.arenaState()); }
    return;
  }
  if (app.mode === 'dungeon') {
    if (worldBlocked()) return;
    const K = app.keys; let ix = app.joy.x, iz = app.joy.z;
    const kx = ((K.KeyD || K.ArrowRight) ? 1 : 0) - ((K.KeyA || K.ArrowLeft) ? 1 : 0);
    const kz = ((K.KeyS || K.ArrowDown) ? 1 : 0) - ((K.KeyW || K.ArrowUp) ? 1 : 0);
    if (kx || kz) { const l = Math.hypot(kx, kz); ix = kx / l; iz = kz / l; }
    /* v51(#48905): 연속 탐험 프리징 완치 — updateDungeon 예외가 렌더 루프를 멈추지 않게 가드 */
    try { W.updateDungeon(dt, { x: ix, z: iz }); app._dgErr = null; } catch (e) { app._dgErr = String((e && e.message) || e); if (!app._dgErrWarned) { app._dgErrWarned = 1; try { console.warn('[dungeon update guard]', e); } catch (er) {} } }
    W.renderer.render(W.dungeon.scene, W.dungeon.cam);
    if (UI.updateEmotes) UI.updateEmotes(dt);
    app._dgT = (app._dgT || 0) - dt;
    if (app._dgT <= 0) {
      app._dgT = 0.12; const ds = W.dungeonState();
      const rm = document.getElementById('dungeonRoom'); if (rm && ds.roomType) { const _rr = (ds.rooms || []).find(r => r.id === ds.roomNow) || {}; const _bi = D.DUNGEON.biomes[ds.roomType] || {}; const _dth = W.dungeonThemeFor ? W.dungeonThemeFor(ds.floor || 1) : null; const _rtxt = (ds.floor ? ds.floor + '층 ' : '') + (_rr.ko || _bi.ko || '던전') + ' ' + (ds.roomNow + 1) + '/' + ds.roomCount; /* v84: 층·바이옴 배지 */
        /* v52: 방 이름이 길면 잘림 대신 가로 스와이프 + 부드러운 마퀴로 전체를 읽을 수 있게 */
        if (rm.dataset.txt !== _rtxt) { rm.dataset.txt = _rtxt; rm.innerHTML = '<span></span>'; const _sp = rm.firstElementChild; if (_sp) _sp.textContent = _rtxt; rm.scrollLeft = 0; rm.classList.remove('mq'); requestAnimationFrame(() => { try { const sp2 = rm.firstElementChild; const ov = sp2 ? (sp2.scrollWidth - rm.clientWidth) : 0; if (ov > 2) { rm.style.setProperty('--dg-shift', (ov + 4) + 'px'); rm.classList.add('mq'); } } catch (e) {} }); }
      } // v9.5: miniboss/boss 방 이름 안전 표시
      const hf = document.getElementById('dungeonHpFill'); if (hf) hf.style.width = Math.max(0, Math.round(ds.player.hp / ds.player.maxHp * 100)) + '%';
      /* v51(41780): 194.74576271186442 / 252 14자리 소수점 → Math.round 정수 표시 */
      const ht = document.getElementById('dungeonHp'); if (ht) ht.textContent = Math.max(0, Math.round(ds.player.hp)) + ' / ' + Math.round(ds.player.maxHp);
      /* v151 (#66845): 던전 MP 바 필수 표시 — V105 실데이터 */
      const _dgMp = (D.V105 && D.V105.mp) ? D.V105.mp() : 0; const _dgMpMax = (D.V105 && D.V105.maxMp) ? D.V105.maxMp() : 60;
      const dgMf = document.getElementById('dungeonMpFill'); if (dgMf) dgMf.style.width = Math.max(0, Math.min(100, Math.round(_dgMp / Math.max(1, _dgMpMax) * 100))) + '%';
      const dgMt = document.getElementById('dungeonMp'); if (dgMt) dgMt.textContent = Math.round(_dgMp) + ' / ' + Math.round(_dgMpMax);
      if (UI.updateHeroStatus) UI.updateHeroStatus();
      updateComboHud(ds.combo || 0, (ds.comboT || 0) > 0, true);
      const bb = document.getElementById('dungeonBoss'); if (bb) { const on = ds.boss && ds.boss.alive && ds.boss.state !== 'sleep'; bb.classList.toggle('on', !!on); if (ds.boss) { const bf = document.getElementById('dungeonBossFill'); if (bf) bf.style.width = Math.round(ds.boss.hp / ds.boss.maxHp * 100) + '%'; const bt = document.getElementById('dungeonBossTxt'); if (bt) bt.textContent = Math.max(0, Math.round(ds.boss.hp)) + ' / ' + Math.round(ds.boss.maxHp); } }
    }
    return;
  }
  if (app.mode === 'arcade') {
    { let _pd = app._arcPauseEl; if (!_pd) { _pd = app._arcPauseEl = document.getElementById('arcadePause'); } if (_pd && _pd.open) return; } /* v90: 일시정지 메뉴 열림 = 뒤쪽 미니게임 rAF 스킵 */
    const K = app.keys; let ix = 0, iz = 0;
    if (W.arcade && W.arcade.active === 'survival') {
      // v9.2: 터치 드래그 중에는 터치 입력을 유지! (v9.1 은 매 프레임 0으로 덮어써서 서바이벌 이동이 먹통이었음)
      if (W.arcade._touch) { const tin = W.arcade.input || { x: 0, z: 0 }; ix = tin.x || 0; iz = tin.z || 0; }
      else { const kx = ((K.KeyD || K.ArrowRight) ? 1 : 0) - ((K.KeyA || K.ArrowLeft) ? 1 : 0); const kz = ((K.KeyS || K.ArrowDown) ? 1 : 0) - ((K.KeyW || K.ArrowUp) ? 1 : 0); if (kx || kz) { const l = Math.hypot(kx, kz); ix = kx / l; iz = kz / l; } W.arcadeInput(ix, iz); }
    }
    try { W.updateArcade(dt, { x: ix, z: iz }); } catch (e) { if (!app._arcErrWarned) { app._arcErrWarned = 1; try { console.warn('[arcade update guard]', e); } catch (er) {} } }
    try { if (UI.arcade && UI.arcade.updateArcadeUI) UI.arcade.updateArcadeUI(dt); } catch (e) { if (!app._arcUiErrWarned) { app._arcUiErrWarned = 1; try { console.warn('[arcade ui guard]', e); } catch (er) {} } }
    if (UI.updateEmotes) UI.updateEmotes(dt);
    return;
  }
}

/* ------------------------------------------------------------------ 로딩 & 부트 */
function setLoad(p, phase){ if(D.Front)D.Front.progress(p,phase); }
function hideLoading(){ if(D.Front)D.Front.hideLoading(); }
function bootError(e){
  console.error('[CPL boot]',e);
  if(D.Front)D.Front.fail(D.bootBlockedReason || D.saveBlockedReason || '게임을 시작하지 못했어요. 연결 상태를 확인한 뒤 다시 시도해 주세요.');
}

function boot(){
  if (app.booting || app.ready || (D.Front && D.Front.state==='error')) return; app.booting = true;
  try {
    if (D.bootBlockedReason) throw new Error(D.bootBlockedReason);
    const had = D.load(); if (D.saveBlockedReason) throw new Error(D.saveBlockedReason); if (!had) { D.ensureStarter(); D.save(); }
    D.ensureStarter();
    applySettings();
    bindUI(); initJoy(); initCanvasTouch();
    if (UI.initV92) UI.initV92();
    if (UI.initV93) UI.initV93();
    if (UI.initV94) UI.initV94();
    if (UI.initV95) UI.initV95();
    try { if (W.multiplayer && W.multiplayer.init) W.multiplayer.init(); } catch (e) {}
    setLoad(0.02, '모험 준비 중');
    W.loadAll((p) => setLoad(0.02 + p * 0.82, '월드와 캐릭터 불러오는 중')).then(() => {
      setLoad(0.86, '생활 에셋 준비 중');
      // 생활 에셋(음식 GLB) → 3D 썸네일
      const lifeReady = W.loadLifeAssets ? W.loadLifeAssets() : Promise.resolve(true);
      return lifeReady.then(() => {
        setLoad(0.9, '마을과 탐험 지역 준비 중');
        W.buildTitleScene();
        W.buildFieldScene();
        W.buildCafeScene();
        W.buildArenaScene();
        setLoad(0.94, '펫과 장비 미리보기 준비 중');
        W.renderAllPortraits();
        if (W.initLife) { try { W.initLife(); } catch (e) {} }
        W.spawnWildPets(); W.spawnPartyPets(); W.rebuildCafeFurniture();
        UI.initLabels(); UI.refreshHud(); UI.applyHudLayout();
        setMode('title'); app.started = false;
        document.body.classList.remove('boot'); document.body.classList.add('title-on');
        if(D.Front && !D.Front.ready()) return;
        app.ready = true; app.last = performance.now();
        setTimeout(() => { hideLoading(); }, 180);
        requestAnimationFrame(frame);
        console.log('[PANGPANG PET WORLD] v' + D.VERSION + ' ready · pets 24 · portraits ' + Object.keys(W.PORTRAITS).length + ' · thumbs ' + Object.keys(W._thumbs || {}).length);
      });
    }).catch(bootError);
  } catch (e) {
    bootError(e);
  }
}

/* ------------------------------------------------------------------ 검증 · 디버그 API */
window.FANTASY = {
  ready: false,
  get version(){ return D.VERSION; },
  state(){
    const g = D.game; const f = W.field;
    return {
      ready: app.ready, started: app.started, mode: app.mode, frames: app.frames, version: D.VERSION,
      saveKey: D.SAVE_KEY, saveVersion: g.version, coins: g.coins, snacks: g.snacks, treats: g.treats, evoGold: g.evoGold,
      codex: D.codexCount(), total: D.PET_TOTAL, captured: g.captured.map(c => ({ uid: c.uid, key: c.key, lvl: c.lvl, xp: c.xp, aura: c.aura })),
      party: g.party.slice(), charm: D.charm(), tips: g.tipsCollected, totalTips: g.totalTips,
      story: { step: g.story.step, done: g.story.done, cur: D.currentStory() ? D.currentStory().id : null },
      player: { x: +f.player.x.toFixed(2), z: +f.player.z.toFixed(2), y: +f.player.y.toFixed(2), speed: +(f.player.speed || 0).toFixed(2) },
      night: !!f.night, nightAmt: +f.nightAmt.toFixed(2), time: +g.time.toFixed(3), ctx: f.ctx,
      world: { bound: D.WORLD_BOUND, cam: W.camInfo ? W.camInfo() : null, guide: W.guideInfo ? W.guideInfo() : null, instTrees: f.instTrees && f.instTrees[0] ? f.instTrees[0].count : 0, instGrass: f.instGrass ? f.instGrass.count : 0 },
      wild: f.wild.map(w => ({ key: w.key, x: +w.x.toFixed(1), z: +w.z.toFixed(1), night: w.night, visible: w.pet.group.visible, bonus: !!w.bonus })),
      partyInstances: f.party.length, three: THREE.REVISION, envMap: !!W.envTex, portraits: Object.keys(W.PORTRAITS).length,
      trophies: Object.assign({}, g.trophies), cupsWon: Object.assign({}, g.cupsWon),
      arcade: { master: g.arcade.master.lv, games: { rush: g.arcade.games.rush.pity, petdoku: g.arcade.games.petdoku.pity, survival: g.arcade.games.survival.pity }, tickets: g.arcade.tickets, shards: g.arcade.shards, buffTickets: g.arcade.buffTickets, hot: D.arcadeHotInfo() },
      dungeon: { cleared: g.dungeon.cleared, bossDefeated: g.dungeon.bossDefeated, rareUnlocked: g.dungeon.rareUnlocked },
      daily: { day: g.daily.day, coinsEarned: g.daily.coinsEarned, petsNew: g.daily.petsNew, arcadeWins: g.daily.arcadeWins, receiptPending: g.daily.receiptPending },
      vip: { active: g.vip.active, served: g.vip.served },
      hero: W.heroGear ? W.heroGear() : null,
      audio: (Sfx && Sfx.status) ? Sfx.status() : null,
      gfx: { calls: W.renderer.info.render.calls, tris: W.renderer.info.render.triangles, pixelRatio: W.renderer.getPixelRatio(), geometries: W.renderer.info.memory.geometries, textures: W.renderer.info.memory.textures, shadowAuto: W.field.sun && W.field.sun.shadow ? W.field.sun.shadow.autoUpdate : null },
      hud: { tl: rect('#hudTL'), tr: rect('#hudTR'), goal: rect('#codexChip'), petRing: rect('#petRing'), ctxBtn: rect('#btnContext'), bottom: rect('#hudBottom') }
    };
  },
  api: {
    start(){ const b = $('.title-start'); if (b) b.click(); return app.started; },
    startDirect(){ startGame(); return app.started; },
    enterCafe, exitCafe, enterArena, exitArena, enterArcade, exitArcade, enterDungeon, exitDungeon, descendFloor,
    startCup(cupId){ return enterArena(cupId); },
    doContext, tame(key){ return tameWild(key); },
    setPos(x, z){ W.field.player.x = x; W.field.player.z = z; W.field.cam.position.set(x, 5.8, z + 9.5); return true; },
    nearWild(key){ const w = W.field.wild.find(q => q.key === key); if (!w) return null; W.field.player.x = w.x + 1.6; W.field.player.z = w.z + 0.4; return { x: W.field.player.x, z: W.field.player.z }; },
    setTime(t){ D.game.time = t; return D.game.time; },
    jump: jumpPlayer,
    attack(){ return W.heroFieldAttack && W.heroFieldAttack(); },
    openCodex(key){ UI.openCodex(key); return true; }, closeCodex(){ UI.closeCodex(); return true; },
    openBag(){ UI.openBag(); return true; }, closeBag(){ UI.closeBag(); return true; },
    openMenu(){ UI.openMenu(); return true; }, closeMenu(){ UI.closeMenu(); return true; },
    codexInfo(){
      const cells = $$('#codexGrid .cx-cell');
      const cols = getComputedStyle($('#codexGrid')).gridTemplateColumns.split(' ').filter(Boolean).length;
      return { open: $('#codexModal').classList.contains('open'), cells: cells.length, cols, rows: Math.ceil(cells.length / Math.max(1, cols)),
        has: cells.filter(c => c.classList.contains('has')).length, locked: cells.filter(c => c.classList.contains('locked')).length,
        sil: cells.filter(c => c.querySelector('img.sil')).length,
        lockedText: cells.filter(c => c.classList.contains('locked')).slice(0, 3).map(c => c.textContent.replace(/\s+/g, ' ').trim()),
        hints: cells.filter(c => c.classList.contains('locked')).map(c => c.querySelector('.cx-meta').textContent),
        portraits: cells.filter(c => c.classList.contains('has') && (c.querySelector('img') || {}).src && c.querySelector('img').src.indexOf('data:image') === 0).length,
        milestones: $$('#codexMilestones .ms-item').map(m => ({ text: m.textContent, on: m.classList.contains('on') })),
        detail: ($('#codexDetail') || {}).textContent || '' };
    },
    arenaState(){ return Object.assign(W.arenaState(), { dom: null }); },
    captureInfo(){ return W.captureInfo(); },
    streak(){ return { streak: D.game.streak || 0, best: D.game.bestStreak || 0 }; },
    arenaRush(){ return W.arenaRush(); }, arenaHeal(){ return W.arenaHeal(); }, arenaSwap(){ return W.arenaSwap(); }, arenaDash(){ return W.arenaDash(); },
    arenaInput(x, z){ W.arena.input.x = x; W.arena.input.z = z; return true; },
    arenaDom(){
      const r = (s) => rect(s);
      return { uiShown: $('#arenaUI').classList.contains('show'), round: ($('#arenaRound') || {}).textContent || '', battle: $('#arenaBattle').classList.contains('show'), ladder: $('#arenaLadder').classList.contains('show'),
        resultShown: $('#arenaResult').classList.contains('show'), resultText: ($('#arenaResult') || {}).textContent || '',
        rush: r('#arenaRush'), dash: r('#arenaDash'), heal: r('#arenaHeal'), swap: r('#arenaSwap'), hpFills: $$('.af-hp-fill').map(e => ({ side: e.getAttribute('data-side'), w: e.style.width, idx: e.getAttribute('data-fidx') })),
        floats: $$('#arenaFxLayer .afx-float').map(e => e.textContent), tele: $$('#arenaFxLayer .afx-tele').length, combo: ($('#arenaCombo') || {}).textContent || '' };
    },
    cafeInfo(){
      const Cf = W.cafe; const c2 = $('#cafeCharm');
      return { mode: app.mode, charm: D.charm(), charmText: c2 ? c2.textContent : '', tips: D.game.tipsCollected, visitors: Cf.visitors.length, pets: Cf.pets.length, furnPlaced: Object.keys(D.game.furnSlots).length, furnMeshes: Cf.furnMeshes.length,
        cam: W.cafe.cam ? W.cafe.cam.position.toArray().map(v => +v.toFixed(2)) : null, bg: W.cafe.scene ? '#' + W.cafe.scene.background.getHexString() : null,
        room: Cf.scene ? Cf.scene.children.length : 0, feedTarget: UI.cafeTarget, furnButtons: $$('#furnBar .furn-item').length,
        tipInterval: +(5.4 / (1 + D.charm() / 50)).toFixed(2), tipVal: 2 + Math.floor(D.charm() / 20),
        camera: W.cafeCameraState ? W.cafeCameraState() : null, ai: W.cafeAIState ? W.cafeAIState() : null, petCardOn: $('#cafePetCard') && $('#cafePetCard').classList.contains('on') };
    },
    cafeSelect(uid){ return W.cafeSelect(uid); }, cafeDeselect(){ return W.cafeDeselect(); }, cafeInteract(uid, act){ return W.cafeInteract(uid, act); },
    cafeAIState(){ return W.cafeAIState ? W.cafeAIState() : null; }, cafeSpawnSkeleton(){ return !!W.cafeSpawnSkeleton(); }, cafeClearSkeleton(){ W.cafeClearSkeleton(); return true; },
    cafeEditEnter(){ W.cafeEditEnter(); return true; }, cafeEditExit(){ W.cafeEditExit(); return true; }, cafeRotate(){ return W.cafeEditRotate(); }, cafeStore(){ return W.cafeEditStore(); }, cafeMove(i){ return W.cafeMoveSelected(i); },
    cafeCam(o){ if (o) { Object.assign(W.cafeAI.cam, o); } return W.cafeCameraState(); },
    placeFurn(id){ return UI.cafeClickFurn(id); },
    feed(dishId){ return UI.feedClick(dishId); },
    setCafeTarget(uid){ UI.cafeTarget = +uid; UI.updateCafeHud(); return UI.cafeTarget; },
    grantPet(key, lvl){ const e = D.grantPet(key, { lvl: lvl || 1 }); D.save(); W.spawnWildPets(); W.spawnPartyPets(); UI.refreshHud(); return e; },
    addCoins(n){ D.game.coins += n; D.save(); UI.refreshHud(); return D.game.coins; },
    setPetLevel(uid, lvl){ const e = D.petByUid(+uid) || D.leader(); if (!e) return null; e.lvl = Math.max(1, Math.min(30, +lvl)); e.xp = 0; D.save(); UI.refreshHud(); return e.lvl; },
    giveDish(id, n){ D.game.dishes[id] = (D.game.dishes[id] || 0) + (n || 1); D.save(); UI.updateCafeHud(); return D.game.dishes[id]; },
    addSnacks(n){ D.game.snacks += (n || 1); D.save(); UI.refreshHud(); return D.game.snacks; },
    addTreats(n){ D.game.treats += (n || 1); D.save(); UI.refreshHud(); return D.game.treats; },
    addEvoGold(n){ D.game.evoGold += (n || 1); D.save(); UI.refreshHud(); return D.game.evoGold; },
    save(){ D.save(); return true; },
    resetSave(){ D.reset(); return true; },
    saveInfo(){ return { key: D.SAVE_KEY, version: D.game.version, has: !!localStorage.getItem(D.SAVE_KEY), legacy: !!localStorage.getItem('cube-pet-land-v19-save'), rawLen: (localStorage.getItem(D.SAVE_KEY) || '').length }; },
    portrait(key){ return W.portrait(key); },
    fieldInfo(){ const f = W.field; return { x: f.player.x, z: f.player.z, cam: f.cam.position.toArray().map(v => +v.toFixed(2)), camInfo: W.camInfo(), wild: f.wild.map(w => ({ key: w.key, x: +w.x.toFixed(1), z: +w.z.toFixed(1), night: w.night, vis: w.pet.group.visible, bonus: !!w.bonus })), party: f.party.map(p => p.key), labels: $$('.wild-label').filter(e => +e.style.opacity > 0.1).map(e => e.textContent), nearLabels: $$('.wild-label.near').filter(e => +e.style.opacity > 0.1).map(e => e.textContent), poiDoors: $$('.poi-label.door').map(e => e.textContent), pois: $$('.poi-label').length, ctx: f.ctx, guide: W.guideInfo ? W.guideInfo() : null, beacons: f.beacons.length, heroCls: f.hero ? f.hero.cls : null, heroAtk: W.heroGear ? W.heroGear().atk : null }; },
    cycleGuide(){ return W.cycleGuide(); }, guideInfo(){ return W.guideInfo(); }, fastTravel(id){ return W.fastTravel ? W.fastTravel(id) : null; },
    camInfo(){ return W.camInfo(); }, setCam(o){ return W.setCam(o); },
    hudLayoutInfo(){ return { ori: UI.ori(), layout: JSON.parse(JSON.stringify(D.game.hudLayout || {})), transforms: $$('.hud-drag').map(e => ({ hud: e.getAttribute('data-hud'), t: e.style.transform })), edit: UI.hudEdit.active }; },
    toastInfo(){ return $$('#toastLayer .v9-toast').map(e => e.textContent); },
    pokeInfo(){ const p = $('#poke'); return { on: !!(p && p.classList.contains('on')), title: ($('#pokeTitle') || {}).textContent || '', text: ($('#pokeText') || {}).textContent || '', img: (($('#pokeImg') || {}).src || '').slice(0, 22), name: ($('#pokeName') || {}).textContent || '' }; },
    audioProbe(){ try { return Sfx ? Object.assign({ status: Sfx.status ? Sfx.status() : null }, Sfx.audioProbe ? Sfx.audioProbe() : {}) : {}; } catch (e) { return {}; } },
    audioTest(name){ try { if (name === 'clash') return Sfx.clash({ heavy: true }); if (name === 'coin') return Sfx.coin(); if (name === 'win') return Sfx.victory(); if (name === 'fight') return Sfx.annFight(); if (name === 'cheer') return Sfx.grito && Sfx.grito(1); if (name === 'gem') return Sfx.gemChime && Sfx.gemChime(3); if (name === 'jingle') return Sfx.jingleWin && Sfx.jingleWin(); if (name === 'casino') return Sfx.casinoWin && Sfx.casinoWin(3); return false; } catch (e) { return false; } },
    uiOverlapAudit(){
      const sels = ['#hudTL', '#hudTR', '#hudBottom', '#btnArcade', '#btnArena', '#btnCafe', '#btnBag', '#btnMenu', '#petRing', '#codexChip', '#mapBtn', '#chatBtn', '#zoneChip', '#btnContext', '#btnJump', '#toastLayer'];
      const rs = sels.map(s => ({ s, r: rect(s) })).filter(x => x.r); const hits = [];
      for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
        const a = rs[i], b = rs[j];
        if (a.s.indexOf('hud') >= 0 || b.s.indexOf('hud') >= 0 || a.s === '#toastLayer' || b.s === '#toastLayer') continue;
        if (!(a.r.r <= b.r.x || a.r.x >= b.r.r || a.r.b <= b.r.y || a.r.y >= b.r.b)) hits.push(a.s + ' x ' + b.s);
      }
      return { hits, rects: rs };
    },
    /* ---- v9.1 오락실 · 던전 · 시장 · AI · 모험가 ---- */
    arcadeStart(game, stage, opts){ return enterArcade(game, stage || 1, opts || {}); },
    arcadeQuit(toHub){ return exitArcade(!!toHub); },
    arcadeState(){ return W.arcadeState ? W.arcadeState() : null; },
    sakugaState(){ const S = window.CPL && window.CPL.Sakuga; return S ? { active: S.effect.length, plays: S.plays, loadedSheets: S.loadedSheets, total: S.total, ids: S.effect.map(function(e){ return e.id; }) } : null; },
    arcadeHud(){ return W.arcadeHud ? W.arcadeHud() : null; },
    arcadeDraftPick(i){ return W.arcadeDraftPick(i); },
    arcadeChestSpin(){ return W.arcadeChestSpin(); }, arcadeChestClose(){ if (UI.arcade && UI.arcade.svChestClose) UI.arcade.svChestClose(); return true; },
    arcadeSurvivalContinue(choice){ return W.arcadeSurvivalContinue(choice); },
    arcadePointerDrag(dx, dy){ return W.arcadePointerDrag(dx, dy); },
    arcadeInput(x, z){ return W.arcadeInput(x, z); },
    pdTap(r, c, action){ return W.arcadePetdokuTap(r, c, action || 'x'); }, pdHint(){ return W.arcadePetdokuHint(); }, pdReset(){ return W.arcadePetdokuReset(); },
    pdSolution(stage){ return D.petdokuPuzzle(stage); },
    arcadeHotForce(v){ D.game.arcade.hotForce = v; D.save(); return D.arcadeHotInfo(); },
    arcadeBuyUpgrade(id){ const r = W.arcadeBuyUpgrade && W.arcadeBuyUpgrade(id); if (UI.arcade && UI.arcade.renderHub) UI.arcade.renderHub(); UI.refreshHud(); return r; },
    arcadeRefundUpgrades(){ const r = W.arcadeRefundUpgrades && W.arcadeRefundUpgrades(); if (UI.arcade && UI.arcade.renderHub) UI.arcade.renderHub(); UI.refreshHud(); return r; },
    addSurvivalGold(n){ D.game.arcade.survivalGold = (D.game.arcade.survivalGold || 0) + (n || 0); D.save(); UI.refreshHud(); return D.game.arcade.survivalGold; },
    svUpgrades(){ return Object.assign({}, D.game.arcade.svUpgrades || {}); },
    arcadeHot(){ return D.arcadeHotInfo(); },
    dungeonState(){ return W.dungeonState ? W.dungeonState() : null; },
    dungeonTeleport(i){ return W.dungeonTeleport ? W.dungeonTeleport(i) : null; },
    dungeonHitBoss(n){ return W.dungeonHitBoss ? W.dungeonHitBoss(n) : null; },
    heroGear(){ return W.heroGear ? W.heroGear() : null; },
    setHeroClass(cls){ const ok = W.setHeroClass && W.setHeroClass(cls); UI.refreshHud(); return ok; },
    heroGearUp(n){ return W.heroGearUp ? W.heroGearUp(n) : null; },
    heroThumbs(){ return Object.keys(W._thumbs || {}); },
    openShop(tab, sort){ if (W.openShop) W.openShop(tab, sort); return true; }, closeShop(){ if (W.closeShop) W.closeShop(); return true; },
    shopState(){ const t = W._thumbs || {}; return { open: $('#shopModal').classList.contains('open'), furnThumbs: Object.keys(t).filter(k => k.indexOf('furn:') === 0).length, dishThumbs: Object.keys(t).filter(k => k.indexOf('dish:') === 0).length, gearThumbs: Object.keys(t).filter(k => k.indexOf('gear:') === 0).length, cards: $$('#shopBody .shop-card').length, tabs: $$('#shopBody .shop-tab').map(e => e.textContent) }; },
    marketPrice(kind, id){ return W.market.info(kind, id); },
    sellNPC(kind, id){ const r = W.market.sellNPC(kind, id); if (W.renderShop) W.renderShop(); UI.refreshHud(); return r; },
    listFlea(kind, id, price){ const r = W.market.list(kind, id, price); if (W.renderShop) W.renderShop(); return r; },
    cancelFlea(lid){ return W.market.cancel(lid); }, npcBuyTick(){ return W.market.npcTick(); },
    marketState(){ const g = D.game.market; return { resaleRack: g.resaleRack.length, listings: g.listings.length, fluctDay: g.fluctDay, npcBought: g.npcBought }; },
    forceVip(){ const v = UI.maybeStartVip && UI.maybeStartVip(true); if (UI.updateVipPanel) UI.updateVipPanel(); return v; },
    vipServe(){ return UI.vipServeClick ? UI.vipServeClick() : null; },
    dayReceiptShow(){ const s = D.game.daily.pendingSummary || D.dailySummary(); if (UI.arcade && UI.arcade.showDayReceipt) UI.arcade.showDayReceipt(s); return s; },
    newDay(){ return D.onNewDay(); },
    questGuideState(){ return { guide: W.guideInfo && W.guideInfo(), zone: UI.arcade && UI.arcade.zoneInfo ? UI.arcade.zoneInfo() : null, zoneChip: ($('#zoneChip') || {}).textContent || '', questText: ($('#questText') || {}).textContent || '', questLines: (() => { const el = $('#questText'); if (!el) return 0; const cs = getComputedStyle(el); return Math.round(el.getBoundingClientRect().height / (parseFloat(cs.lineHeight) || 18)); })() }; },
    worldMapOpen(){ UI.arcade && UI.arcade.openWorldMap && UI.arcade.openWorldMap(); return true; }, worldMapClose(){ UI.arcade && UI.arcade.closeWorldMap && UI.arcade.closeWorldMap(); return true; },
    chatOpen(){ UI.arcade && UI.arcade.openChat && UI.arcade.openChat(); return true; }, chatClose(){ UI.arcade && UI.arcade.closeChat && UI.arcade.closeChat(); return true; }, chatSend(text){ return UI.arcade && UI.arcade.sendChat(text); },
    chatState(){ const log = $('#chatLog'); return { open: $('#chatDrawer').classList.contains('open'), messages: log ? log.children.length : 0, focused: document.activeElement === $('#chatInput') }; },
    mpState(){ const m = W.multiplayer || {}; return { available: !!m.available, status: m.status, code: m.code, conns: m.conns ? m.conns.length : 0, peers: m.peers ? Object.keys(m.peers).length : 0, err: m.err || null }; },
    mpHost(){ return W.multiplayer && W.multiplayer.host ? W.multiplayer.host() : null; }, mpJoin(code){ return W.multiplayer && W.multiplayer.join ? W.multiplayer.join(code) : null; }, mpLeave(){ if (W.multiplayer) W.multiplayer.reset(); return true; },
    openHeroPicker(){ UI.arcade && UI.arcade.openHeroPicker && UI.arcade.openHeroPicker(); return true; }, closeHeroPicker(){ UI.arcade && UI.arcade.closeHeroPicker && UI.arcade.closeHeroPicker(); return true; },
    heroPickerState(){ return { open: $('#heroModal').classList.contains('open'), cards: $$('#heroModalBody .hero-card').map(e => ({ cls: e.getAttribute('data-hero-pick'), on: e.classList.contains('on'), text: e.textContent.replace(/\s+/g, ' ').trim().slice(0, 90) })) }; },
    setGraphics(q){ D.game.settings.gfxMode = q; if (W.setQuality) W.setQuality(q); D.game.settings.graphics = W.quality || 'mid'; D.save(); return { mode: W.qualityMode, tier: W.quality, pr: W.renderer.getPixelRatio(), shadow: W.renderer.shadowMap.enabled }; },
    menuState(){ const mb = $('#menuBody'); return { open: $('#menuModal').classList.contains('open'), text: mb ? mb.textContent.replace(/\s+/g, ' ').trim().slice(0, 600) : '', sliders: mb ? $$('input[type=range]').length : 0, toggles: mb ? $$('.mbtn.toggle').map(e => ({ id: e.id, on: e.classList.contains('on'), text: e.textContent })) : [] }; },
    emoteTest(kind){ if (W.field && W.field.cam && UI.emoteAt) { const p = W.field.player; UI.emoteAt(kind || 'exclamation', p.x, 2.0, p.z, W.field.cam, 1.5); } return (UI._emotes || []).length; },
    emoteCount(){ return (UI._emotes || []).length; },
    memoryInfo(){ return { geometries: W.renderer.info.memory.geometries, textures: W.renderer.info.memory.textures, calls: W.renderer.info.render.calls, tris: W.renderer.info.render.triangles }; },
    sceneSwitchCycle(){ // 10× 씬 전환 메모리 누수 테스트용: 필드→카페→결투장→필드 반복
      const out = []; for (let i = 0; i < 3; i++) { enterCafe(); exitCafe(); enterArena('bronze'); W.arenaClear(); UI.closeArenaUI(); setMode('field'); W.spawnPartyPets(); W.spawnWildPets(); out.push(W.renderer.info.memory.geometries); } return { geometries: W.renderer.info.memory.geometries, textures: W.renderer.info.memory.textures }; },
    memSample(){ return { geometries: W.renderer.info.memory.geometries, textures: W.renderer.info.memory.textures }; }
  }
};
if (window.__CPL_V92_API) Object.assign(window.FANTASY.api, window.__CPL_V92_API);
window.FANTASY.api.startCup = enterArena;
window.FANTASY.api.creator = window.FANTASY.api.creator || {};
window.FANTASY.api.startNewFlow = function(){ startGame(); return app.started; };
function rect(s){ const e = document.querySelector(s); if (!e) return null; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return null; const b = e.getBoundingClientRect(); if (b.width < 1 || b.height < 1) return null; return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; }
function bootReady(){ window.FANTASY.ready = app.ready; setTimeout(bootReady, 50); }

window.addEventListener('DOMContentLoaded', () => { boot(); setTimeout(bootReady, 300); });
if (document.readyState === 'interactive' || document.readyState === 'complete') setTimeout(() => { if (app.mode === 'boot') boot(); }, 0);
setInterval(() => { try { window.FANTASY.ready = app.ready; } catch (e) {} }, 200);

})(window.CPL);

;

/* ─── [9/9] petland-v151-dungeon-ui.js ─── */
/* 🐾 큐브 펫 랜드 ?v=174 — 병렬 5: 던전 몹 말풍선 비겹침 레이아웃 (44106 · 44110)
   ────────────────────────────────────────────────────────────────────────────────
   ① 동시 말풍선 상한 = 2 (던전 모드) — 세 번째가 들어오면 가장 오래된 것 제거
   ② 말풍선끼리 AABB 비겹침 — 최소 간격 gap ≥ 6px (가장 새로운 말풍선이 우선 자리 유지, 오래된 것이 위로 비켜남)
   ③ 우하단 버튼 다이얼(#actionCluster 7버튼 실제 rect 합집합) 영역 진입 금지 — 좌측 또는 위로 회피
   ④ 상단 HUD 레인(토스트·배너·미니맵) 아래로 클램프 (topSafe = 200)
   ────────────────────────────────────────────────────────────────────────────────
   이 파일은 petland.js 뒤 · v96-core 앞에서 로드된다 (UI.bubbleAt / UI.updateEmotes 가 이미 정의된 뒤). */
window.CPL = window.CPL || {};
(function (D) {
  'use strict';
  const W = D.W || (D.W = {});
  const UI = D.UI || (D.UI = {});

  function isDungeon() { return !!(D.app && D.app.mode === 'dungeon'); }

  /* 순수 레이아웃 — items: [{ sx, sy, w, h }] (오래된 것 → 최신 순) · env: { W, H, topSafe, gap, m, dial } */
  function dgBubbleLayout(items, env) {
    env = env || {};
    const Wd = env.W || 390, Hd = env.H || 844;
    const gap = env.gap == null ? 6 : env.gap, m = env.m == null ? 8 : env.m;
    const topSafe = env.topSafe == null ? 200 : env.topSafe;
    const dialIn = env.dial || { x1: Wd - 240, y1: Hd - 340, x2: Wd, y2: Hd };
    const dial = { l: dialIn.x1, t: dialIn.y1, r: dialIn.x2, b: dialIn.y2, x1: dialIn.x1, y1: dialIn.y1, x2: dialIn.x2, y2: dialIn.y2 };
    const out = (items || []).map(it => ({ sx: +it.sx || 0, sy: +it.sy || 0, w: Math.max(1, +it.w || 1), h: Math.max(1, +it.h || 1) }));
    const rect = (o) => ({ l: o.sx - o.w / 2, r: o.sx + o.w / 2, t: o.sy - o.h, b: o.sy });
    const tooClose = (a, b, g) => !(a.r + g <= b.l || b.r + g <= a.l || a.b + g <= b.t || b.b + g <= a.t);
    const clampOne = (o) => {
      o.sx = Math.min(Wd - m - o.w / 2, Math.max(m + o.w / 2, o.sx));
      o.sy = Math.min(Hd - m, Math.max(topSafe + o.h, o.sy));
    };
    const avoidDial = (o) => {
      let r = rect(o);
      if (!tooClose(r, dial, 0)) return;
      const nx = dial.x1 - gap - o.w / 2;
      if (nx >= m + o.w / 2) { o.sx = nx; r = rect(o); if (!tooClose(r, dial, 0)) return; }
      const ny = dial.y1 - gap;
      if (ny >= topSafe + o.h) { o.sy = ny; r = rect(o); if (!tooClose(r, dial, 0)) return; }
      o.sx = Math.max(m + o.w / 2, Math.min(o.sx, dial.x1 - gap - o.w / 2));
      o.sy = Math.max(topSafe + o.h, Math.min(o.sy, dial.y1 - gap));
    };
    /* 최신 우선 배치 */
    for (let i = out.length - 1; i >= 0; i--) { clampOne(out[i]); avoidDial(out[i]); }
    /* 서로 겹치면(간격 < gap) 오래된 쪽을 위로 → 안 되면 좌/우로 비켜 */
    for (let i = 0; i < out.length; i++) {
      for (let j = out.length - 1; j > i; j--) {
        const a = out[i], b = out[j];
        let ra = rect(a), rb = rect(b);
        if (!tooClose(ra, rb, gap)) continue;
        const ny = rb.t - gap;
        if (ny >= topSafe + a.h) a.sy = ny;
        else {
          const nx = rb.l - gap - a.w / 2;
          if (nx >= m + a.w / 2) a.sx = nx;
          else {
            const nx2 = rb.r + gap + a.w / 2;
            if (nx2 <= Wd - m - a.w / 2) a.sx = nx2;
            else a.sy = Math.max(topSafe + a.h, rb.b + gap);
          }
        }
        clampOne(a); avoidDial(a);
      }
    }
    return out.map(o => ({ sx: Math.round(o.sx), sy: Math.round(o.sy) }));
  }
  W.dgBubbleLayout = dgBubbleLayout;
  W.DG_BUBBLE_MAX = 2;
  W.DG_BUBBLE_GAP = 6;

  /* 우하단 버튼 다이얼 실제 rect 합집합 (없으면 고정 추정) */
  function dgDialRect(Wd, Hd) {
    try {
      const ids = ['btnAttack', 'btnSkill', 'btnSkill2', 'btnSkill3', 'btnUlt', 'btnDodge', 'btnJump'];
      let x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9, any = false;
      for (const id of ids) {
        const el = document.getElementById(id); if (!el || !el.getBoundingClientRect) continue;
        const r = el.getBoundingClientRect(); if (!(r.width > 1) || !(r.height > 1)) continue;
        any = true; x1 = Math.min(x1, r.left); y1 = Math.min(y1, r.top); x2 = Math.max(x2, r.right); y2 = Math.max(y2, r.bottom);
      }
      if (any) return { x1: x1 - 6, y1: y1 - 6, x2: Math.min(Wd, x2 + 6), y2: Math.min(Hd, y2 + 6) };
    } catch (e) {}
    return { x1: Wd - 240, y1: Hd - 340, x2: Wd, y2: Hd };
  }

  function dgLayoutBubbles() {
    try {
      if (!isDungeon()) return;
      const B = UI._bubbles || []; if (!B.length) return;
      const Wd = window.innerWidth || 390, Hd = window.innerHeight || 844;
      const V3 = window.THREE && window.THREE.Vector3;
      const v = UI._v3 || (V3 ? (UI._v3 = new V3()) : null); if (!v) return;
      /* 안전망 — 다른 경로로 3개 이상 쌓였으면 가장 오래된 것부터 제거 */
      while (B.length > (W.DG_BUBBLE_MAX || 2)) { const old = B.shift(); try { old.el.remove(); } catch (e) {} }
      const items = [];
      for (const b of B) {
        try {
          v.set(b.x, b.y, b.z).project(b.cam);
          if (v.z > 1) { b.el.style.opacity = '0'; continue; }
        } catch (e) { continue; }
        const sx = (v.x * 0.5 + 0.5) * Wd, sy = (-v.y * 0.5 + 0.5) * Hd;
        const w = b.el.offsetWidth || 110, h = b.el.offsetHeight || 30;
        items.push({ b: b, w: w, h: h, sx: sx, sy: sy });
      }
      if (!items.length) return;
      const env = { W: Wd, H: Hd, topSafe: 200, gap: W.DG_BUBBLE_GAP || 6, m: 8, dial: dgDialRect(Wd, Hd) };
      const pos = dgBubbleLayout(items.map(it => ({ sx: it.sx, sy: it.sy, w: it.w, h: it.h })), env);
      for (let i = 0; i < items.length; i++) {
        const it = items[i], p = pos[i], b = it.b;
        const pop = 1 + 0.18 * Math.sin(Math.min(1, b.t / 0.2) * Math.PI);
        const out = b.t > b.dur - 0.25 ? Math.max(0, (b.dur - b.t) / 0.25) : 1;
        b.el.style.transform = 'translate(-50%,-100%) translate(' + p.sx + 'px,' + p.sy + 'px) scale(' + (pop * out).toFixed(2) + ')';
      }
    } catch (e) {}
  }

  /* ① 던전 말풍선 상한 2개 — UI.bubbleAt 래핑 */
  try {
    const _bubbleAt = UI.bubbleAt;
    if (typeof _bubbleAt === 'function') {
      UI.bubbleAt = function (text, x, y, z, cam, dur) {
        if (isDungeon()) {
          const B = UI._bubbles || (UI._bubbles = []);
          while (B.length >= (W.DG_BUBBLE_MAX || 2)) { const old = B.shift(); try { old.el.remove(); } catch (e) {} }
        }
        return _bubbleAt.apply(this, arguments);
      };
    }
  } catch (e) {}

  /* ② 프레임 레이아웃 후처리 — UI.updateEmotes 래핑 */
  try {
    const _ue = UI.updateEmotes;
    if (typeof _ue === 'function') {
      UI.updateEmotes = function (dt) {
        const r = _ue.apply(this, arguments);
        try { if (isDungeon()) dgLayoutBubbles(); } catch (e) {}
        return r;
      };
    }
  } catch (e) {}

  D.V151UI = { version: 151, layout: dgBubbleLayout, layoutNow: dgLayoutBubbles, maxBubbles: 2, gap: 6 };
})(window.CPL);

;
