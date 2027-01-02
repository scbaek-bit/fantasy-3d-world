/* ══════════════════════════════════════════════════════════════════════════════
   js/bundle-v105-168-systems.js — v175 병렬 3 런타임 JS 번들 (연속 Concat · index.html 로드 순서 100% 동일)
   원본 10개: petland-v168-aqua-roblox.js → petland-v105.js → petland-wss-mp.js → petland-v107.js → petland-v110.js → petland-haptics.js → petland-onboarding.js → petland-retention.js → petland-ranking.js → petland-arcade-park.js
   각 청크 앞 ─── [i/n] 원본파일명 ─── 마커 · 청크 경계 \n;\n 안전 구분자(세미콜론 누락 대비)
   원본 텍스트 무수정(1바이트도 변경 없음) — 생성 2027-01-02 v175
   ══════════════════════════════════════════════════════════════════════════════ */

/* ─── [1/10] petland-v168-aqua-roblox.js ─── */
/* 🐾 팡팡 펫 월드 — v168 병렬 1: 『오션 먹방!』 로블록스 Fish Eat Fish(Fish Eat Fish 44391·44393) 원작 감성 HUD (js/petland-v168-aqua-roblox.js)
   -----------------------------------------------------------------------------
   · petland-v106-games.js · petland-v108-aqua3d.js · index.html 무접촉 원칙을 지키기 위해, 이 모듈은 공개 API
     (CPL.W.aquaState · CPL.V106.aquaV168 · CPL.V106.aquaRankToggle)만 읽어서 HUD 만 얹는다.
   · 원작 5가지 중 HUD 담당:
       [1] 좌측 소형 사각 아이콘 칩 3개 — 물고기 로그 · 상점 · 퀘스트
       [2] 하단 중앙 보물 상자 스폰 카운트다운 — "(00:33) 후에 생성됩니다" → 0 이 되면 3D 보물상자가 떨어진다(엔진)
       [3] 황금알 배지(×N) + 원터치 「알 부화하기」 버튼 (엔진 aqHatchFromBank 재활용)
       [4] 우상단 반투명 1~5위 순위표 · 상단 중앙 먹이 폭주 타이머 · 우하단 큼직한 부스트 · 하단 행운/XP 바 → CSS 재스타일(style-v168-aqua-roblox.css)
   · DOM 은 #aquaHud 안에 넣는다 — 게임이 끝나면 루트째 사라져 잔여 DOM 0. 로딩 커튼·알까기 모달·물고기 선택창에서는 CSS 로 숨김.
   · 저사양: 10Hz 폴링 1개 · 텍스트는 값이 바뀔 때만 DOM 쓰기 · 새 타이머/루프 0 (기존 rAF 밖).
   ----------------------------------------------------------------------------- */
window.CPL = window.CPL || {};
(function (D) {
  'use strict';
  if (D.AquaRoblox168 && D.AquaRoblox168.__v168) return;

  var CSS_ID = 'aqV168Css';
  var CSS_HREF = 'style-v168-aqua-roblox.css?v=174';
  var CHIBI = 'assets/icons/chibi/128/';
  var POLL_MS = 100;
  var CHIPS = [
    { key: 'log', label: '물고기 로그', icon: 'chest_treasure', aria: '물고기 로그 — 먹은 물고기 기록과 실시간 순위' },
    { key: 'shop', label: '상점', icon: 'shop_bag', aria: '상점 — 코인으로 성장·속도·XP 강화' },
    { key: 'quest', label: '퀘스트', icon: 'book_dex', aria: '퀘스트 — 이번 판 목표 진행' }
  ];

  function api() { return D.V106 || {}; }
  function state() { try { return (D.W && typeof D.W.aquaState === 'function') ? D.W.aquaState() : null; } catch (e) { return null; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function fmtMMSS(sec) { var t = Math.max(0, Math.ceil((+sec || 0) - 1e-6)); var m = Math.floor(t / 60), s = t % 60; return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; }
  function fmtCnt(n) { var v = Math.max(0, Math.floor(+n || 0)); if (v < 1000) return String(v); if (v < 1000000) return (Math.round(v / 100) / 10) + 'k'; return (Math.round(v / 100000) / 10) + 'M'; }

  var RUN = { el: {}, text: {}, root: null, hud: null, lastKey: '', bound: false, pollN: 0, lastChest: -1 };

  function ensureCss() {
    try {
      if (typeof document === 'undefined' || !document || !document.getElementById) return false;
      if (document.getElementById(CSS_ID)) return true;
      if (typeof document.querySelector === 'function' && document.querySelector('link[data-aqv168]')) return true;
      var host = document.head || document.documentElement || document.body; if (!host || !host.appendChild) return false;
      var lk = document.createElement('link'); lk.id = CSS_ID; lk.rel = 'stylesheet'; lk.href = CSS_HREF; lk.setAttribute('data-aqv168', '1');
      host.appendChild(lk); return true;
    } catch (e) { return false; }
  }

  function mk(tag, id, cls, parent) {
    try {
      var el = document.getElementById(id);
      if (!el) { el = document.createElement(tag); el.id = id; if (cls) el.className = cls; if (parent && parent.appendChild) parent.appendChild(el); }
      return el;
    } catch (e) { return null; }
  }

  /* ---- DOM — #aquaHud 안에 1회 구축 ---- */
  function ensureDom() {
    try {
      if (typeof document === 'undefined' || !document || !document.getElementById) return null;
      var hud = document.getElementById('aquaHud');
      if (!hud) { RUN.root = null; RUN.hud = null; return null; }
      if (RUN.root && RUN.root.parentNode === hud && RUN.el.chips) return RUN.root;
      ensureCss();
      var root = mk('div', 'aqV168', 'aqv168', hud);
      if (!root) return null;
      try { root.setAttribute('aria-hidden', 'false'); } catch (e) {}
      /* ① 좌측 소형 사각 아이콘 칩 3개 */
      var chips = mk('div', 'aqV168Chips', 'aqv168-chips', root);
      if (chips && !chips._v168built) {
        chips._v168built = true;
        var html = '';
        for (var i = 0; i < CHIPS.length; i++) {
          var c = CHIPS[i];
          html += '<button type="button" class="aqv168-chip" data-aq168="' + c.key + '" aria-label="' + esc(c.aria) + '">' +
            '<span class="aqv168-chip-ic"><img src="' + CHIPS_ICON(c.icon) + '" alt="" draggable="false"></span>' +
            '<b class="aqv168-chip-lb">' + esc(c.label) + '</b>' +
            '<em class="aqv168-chip-n" data-aq168n="' + c.key + '">0</em></button>';
        }
        chips.innerHTML = html;
      }
      /* v171(#71082·#71087): 칩 클릭 리스너는 전역 RUN.bound 가 아니라 '그 요소 자신'에 묶는다.
         HUD 가 다시 만들어질 때 RUN.bound=true 가 남아 새 칩에 리스너가 안 붙던 무반응의 원인. */
      if (chips && !chips._v168click) {
        chips._v168click = true;
        RUN.bound = true;
        chips.addEventListener('click', function (ev) {
          var t = ev.target; if (!t || typeof t.closest !== 'function') return;
          var b = t.closest('[data-aq168]'); if (!b) return;
          try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {}
          chipTap(b.getAttribute('data-aq168'));
        });
      }
      /* ② 보물 상자 스폰 카운트다운 */
      var chest = mk('div', 'aqChestTimer', 'aqchest168', root);
      if (chest && !chest._v168built) {
        chest._v168built = true;
        chest.setAttribute('role', 'status');
        chest.innerHTML = '<img class="aqchest168-ic" src="' + CHIPS_ICON('chest_treasure') + '" alt="" draggable="false">' +
          '<b id="aqChestT">(00:33)</b><span id="aqChestTx">후에 생성됩니다</span>';
      }
      /* ③ 황금알 배지 + 원터치 알 부화하기 */
      var egg = mk('div', 'aqGoldEggBar', 'aqegg168', root);
      if (egg && !egg._v168built) {
        egg._v168built = true;
        egg.innerHTML = '<span class="aqegg168-badge" id="aqGoldEggBadge"><img src="' + CHIPS_ICON('egg') + '" alt="" draggable="false"><b id="aqGoldEggN">×0</b></span>' +
          '<button type="button" id="aqHatchBtn" class="aqegg168-btn" aria-label="알 부화하기 — 모은 황금알로 바로 부화">알 부화하기</button>';
        var hb = document.getElementById('aqHatchBtn');
        if (hb && !hb._v168b) {
          hb._v168b = true;
          hb.addEventListener('click', function (ev) {
            try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {}
            var r = null; try { r = api().aquaV168 && api().aquaV168.hatch && api().aquaV168.hatch(); } catch (e) {}
            if (r && r.ok) { try { hb.classList.add('pop'); setTimeout(function () { try { hb.classList.remove('pop'); } catch (e) {} }, 320); } catch (e) {} }
          });
        }
      }
      RUN.root = root; RUN.hud = hud;
      RUN.el = { chips: chips, chest: chest, chestT: document.getElementById('aqChestT'), chestTx: document.getElementById('aqChestTx'), egg: egg, eggN: document.getElementById('aqGoldEggN'), hatch: document.getElementById('aqHatchBtn') };
      RUN.text = {};
      return root;
    } catch (e) { return null; }
  }
  function CHIPS_ICON(n) { return CHIBI + n + '.png?v=174'; }

  /* v170(#44563): 좌측 칩 3개 — 진짜 패널이 열린다. (v59 API 객체를 arcade-ui 가 D.V59 로 공유하게 고침)
     v171(#71082·#71087): '눌러도 아무것도 안 된다' 재발 0 — 열림을 실제로 확인하고,
       열리지 않으면 다음 경로(openMenu → 상세/일시정지 대화상자)로 반드시 열거나 DOM 토스트로 알린다.
     로그 → 실시간 순위 펼침 · 상점 → v59 상세/강화 패널(openInfo → openMenu) · 퀘스트 → 상세 패널(열리면 통과) 또는 questToast */
  function chipTap(key) {
    try {
      var V59 = D.V59 || {};
      var infoOn = function () { try { return !!(V59.info && V59.info.classList && V59.info.classList.contains('on')); } catch (e) { return false; } };
      if (key === 'log') { if (api().aquaRankToggle) { api().aquaRankToggle(); return 'log'; } }
      if (key === 'shop' || key === 'quest') {
        if (V59 && typeof V59.openInfo === 'function') { try { V59.openInfo(); } catch (e0) {} }
        if (infoOn()) return key;   /* 상세 패널이 열렸다 — 패널 안에 목표·강화·팁이 한 화면에 보인다 */
        if (V59 && typeof V59.openMenu === 'function') {
          try { V59.openMenu(); } catch (e1) {}
          var dlg = null; try { dlg = document.getElementById('arcadePause'); } catch (e2) {}
          if (dlg && (dlg.open || dlg.getAttribute('open') != null)) return key;
        }
        if (key === 'quest') {
          var v = api().aquaV168;
          if (v && v.questToast) { v.questToast(); return 'toast'; }
          if (v && v.toast) { v.toast('퀘스트 — 이번 판 목표를 향해 계속 먹어요!'); return 'toast'; }
        }
      }
      /* 열 수 없는 상태(결과 화면 등)에만 — DOM 토스트(#toastLayer z 1100)로 확실히 보여 준다 */
      var v2 = api().aquaV168; var msg = key === 'shop' ? '상점 — 지금은 열 수 없어요 (결과 화면)' : '퀘스트 — 지금은 열 수 없어요';
      if (v2 && v2.toast) v2.toast(msg);
      try { if (D.UI && typeof D.UI.toast === 'function') D.UI.toast(msg, 'warn'); } catch (e) {}
      return 'none';
    } catch (e) { return 'err'; }
  }

  function setText(el, key, v) {
    try { if (!el) return; if (RUN.text[key] === v) return; RUN.text[key] = v; el.textContent = v; } catch (e) {}
  }

  /* ---- 10Hz 폴링 본체 (순수 로직 · 테스트에서 직접 호출) ---- */
  function tick(st) {
    st = st || state();
    var root = ensureDom();
    if (!root || !st) { return { on: false }; }
    var loading = !!(st.curtain && st.curtain.el && !st.curtain.off);
    var overlay = !!((st.eggUi && st.eggUi.modalOpen) || (st.eggUi && st.eggUi.bodyAegOpen));
    try { if (document.getElementById('aquaFishPick') && document.getElementById('aquaFishPick').classList.contains('open')) overlay = true; } catch (e) {}
    var hidden = loading || overlay;
    try { if (root.classList) { if (root.classList.contains('off') !== hidden) root.classList.toggle('off', hidden); } } catch (e) {}
    /* v168(44432): 순위표 접힘 상태를 body 클래스로 — :has() 없이 카운트다운 캡슐 중앙 고정 (글자 잘림 0) */
    try {
      var _rm = document.getElementById('aqRankMini');
      var _off = !!(_rm && _rm.classList && _rm.classList.contains('collapsed'));
      if (document.body && document.body.classList && (RUN.rankOff !== _off)) {
        RUN.rankOff = _off; document.body.classList.toggle('aq168-rank-off', _off);
      }
    } catch (e) {}

    /* ① 칩 배지 — 로그: 먹은 수 · 상점: 코인 · 퀘스트: 목표까지 남은 레벨 */
    var nLog = document.querySelector ? document.querySelector('[data-aq168n="log"]') : null;
    var nShop = document.querySelector ? document.querySelector('[data-aq168n="shop"]') : null;
    var nQuest = document.querySelector ? document.querySelector('[data-aq168n="quest"]') : null;
    setText(nLog, 'nLog', fmtCnt(st.eats || 0));
    setText(nShop, 'nShop', fmtCnt(st.coins || 0));
    var goalLv = st.goalLv || 30, left = Math.max(0, goalLv - (st.lv || 1));
    setText(nQuest, 'nQuest', left > 0 ? ('Lv+' + left) : '완료');

    /* ② 보물 상자 스폰 카운트다운 */
    var cd = +st.chestNextIn || 0;
    var drop = st.chestDrop || null;
    var tTxt, xTxt;
    if (drop && drop.fall) { tTxt = ''; xTxt = '보물상자 낙하!'; }
    else if (drop && drop.landed) { tTxt = ''; xTxt = '보물상자 착륙 — 먹어 치우세요!'; }
    else { tTxt = '(' + fmtMMSS(cd) + ')'; xTxt = cd > 0 ? '후에 생성됩니다' : '보물상자 생성!'; }
    setText(RUN.el.chestT, 'chestT', tTxt);
    setText(RUN.el.chestTx, 'chestTx', xTxt);
    try { if (RUN.el.chest) RUN.el.chest.classList.toggle('hot', !!(drop && (drop.fall || drop.landed))); } catch (e) {}

    /* ③ 황금알 배지 · 알 부화하기 활성 */
    var ge = +st.goldEggs || 0;
    setText(RUN.el.eggN, 'eggN', '×' + fmtCnt(ge));
    try { if (RUN.el.hatch) { var can = ge > 0 || (st.coins || 0) >= 8; if (RUN.el.hatch.classList.contains('dim') === can) RUN.el.hatch.classList.toggle('dim', !can); } } catch (e) {}

    RUN.pollN++;
    return { on: true, hidden: hidden, goldEggs: ge, chestTxt: tTxt + ' ' + xTxt, chips: { log: fmtCnt(st.eats || 0), shop: fmtCnt(st.coins || 0), quest: left > 0 ? ('Lv+' + left) : '완료' } };
  }

  function resetRun() { RUN.text = {}; RUN.lastChest = -1; }

  var _timer = 0;
  function startPoll() {
    if (_timer) return _timer;
    try { _timer = setInterval(function () { try { tick(); } catch (e) {} }, POLL_MS); } catch (e) { _timer = 0; }
    return _timer;
  }
  function stopPoll() { try { if (_timer) clearInterval(_timer); } catch (e) {} _timer = 0; }

  /* v170(#44563): 칩 탭의 실제 연결 상태 — 열 수 있는 패널 핸들러가 있는지 · 왜 안 열렸는지 진단 */
  function chipDiag(key) {
    var V59 = D.V59 || {};
    return { key: key, openInfo: typeof V59.openInfo === 'function', openMenu: typeof V59.openMenu === 'function', rankToggle: typeof api().aquaRankToggle === 'function', questToast: !!(api().aquaV168 && api().aquaV168.questToast), slim: !!V59.slim };
  }
  D.AquaRoblox168 = {
    __v168: true, CSS_HREF: CSS_HREF, CHIPS: CHIPS.slice(), POLL_MS: POLL_MS, fmtMMSS: fmtMMSS, fmtCnt: fmtCnt,
    ensureCss: ensureCss, ensureDom: ensureDom, tick: tick, resetRun: resetRun, startPoll: startPoll, stopPoll: stopPoll,
    chipTap: chipTap, chipDiag: chipDiag,
    state: function () { return { built: !!RUN.root, hud: !!RUN.hud, bound: RUN.bound, pollN: RUN.pollN, text: Object.assign({}, RUN.text) }; }
  };
  /* 자동 시작 — 아쿠아 HUD 가 생기면 스스로 얹힌다(다른 모듈 무접촉) */
  try { startPoll(); } catch (e) {}
})(window.CPL);

;

/* ─── [2/10] petland-v105.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v10.5 — ?v=106
   ① 전투 퀵슬롯 (회복 물약 HP+50 · 펫 간식 · 수호 부적) — 1탭 즉시 사용
   ② 액티브 스킬 자유 교체 (직업별 액티브 3종 풀 → HUD 버튼/쿨타임 즉시 연동)
   ③ RPG 정석 드랍 — 발밑 원형 분산 → 2회 바운스 포물선 → 등급별 빛기둥 → 자석 흡입 → 합산 팝 + 반음 SFX
   ④ 채팅 3D 머리 위 말풍선 + 좌측 미니 채팅 피드 + 같은 Wi-Fi TURN 릴레이/restartIce */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI, THREE = window.THREE;
const V = D.V105 = D.V105 || {};
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const Sfx = () => window.GameAudio || {};

/* ================================================================ 0) 재고 (세이브 호환: 없으면 기본값 보충) */
V.potions = function(){ const g = D.game; if (!g) return 0; if (typeof g.potions !== 'number') g.potions = 5; return g.potions; };
V.charms = function(){ const g = D.game; if (!g) return 0; if (typeof g.charms !== 'number') g.charms = 2; return g.charms; };
V.snacks = function(){ const g = D.game; return g && g.snacks ? g.snacks : 0; };
/* v142: MP(마력) — 저장 스키마를 건드리지 않는다.
   hero.mp / hero.maxMp 가 실제 세이브에 있으면 그 값을 쓰고, 없으면 런타임 기본값(V._mp, 세션 한정)을 쓴다.
   스킬 사용 시 SKILL_MP_COST 만큼 소모 · 시간 경과로 자연 회복(MP_REGEN/s) · 파란 물약(useMpPotion)으로 즉시 회복 */
V.MP_MAX = 60; V.SKILL_MP_COST = 20; V.MP_REGEN = 6; V.MP_POTION_HEAL = 30; V.MP_POTION_DEFAULT = 2;
V.maxMp = function(){ try { const h = D.game && D.game.hero; if (h && typeof h.maxMp === 'number' && h.maxMp > 0 && isFinite(h.maxMp)) return Math.round(h.maxMp); } catch (e) {} return V.MP_MAX; };
V.mp = function(){ try { const h = D.game && D.game.hero; if (h && typeof h.mp === 'number' && isFinite(h.mp)) return Math.max(0, Math.min(V.maxMp(), h.mp)); } catch (e) {} if (V._mp == null) V._mp = V.maxMp(); return Math.max(0, Math.min(V.maxMp(), V._mp)); };
V.setMp = function(v){ const n = Math.max(0, Math.min(V.maxMp(), +v || 0)); try { const h = D.game && D.game.hero; if (h && typeof h.mp === 'number') { h.mp = n; return n; } } catch (e) {} V._mp = n; return n; };
V.addMp = function(n){ return V.setMp(V.mp() + (+n || 0)); };
V.mpPotions = function(){ try { const g = D.game; if (g && typeof g.mpPotions === 'number' && isFinite(g.mpPotions)) return Math.max(0, g.mpPotions); } catch (e) {} if (V._mpPot == null) V._mpPot = V.MP_POTION_DEFAULT; return V._mpPot; };
V.setMpPotions = function(n){ n = Math.max(0, Math.round(+n || 0)); try { const g = D.game; if (g && typeof g.mpPotions === 'number') { g.mpPotions = n; return n; } } catch (e) {} V._mpPot = n; return n; };

function combatState(){
  const mode = D.app && D.app.mode;
  if (mode === 'field' && W.field && W.field.player) return { mode, holder: W.field, p: W.field.player, cam: W.field.cam, fx: W.field.fx };
  if (mode === 'dungeon' && W.dungeon && W.dungeon.player) return { mode, holder: W.dungeon, p: W.dungeon.player, cam: W.dungeon.cam, fx: W.dungeon.fx };
  return null;
}
let _saveTimer = 0;
function saveSoon(){ if (_saveTimer) return; _saveTimer = setTimeout(() => { _saveTimer = 0; try { D.save && D.save(); } catch (e) {} }, 700); }
function toast(msg, kind){ try { UI.toast && UI.toast(msg, kind || 'good'); } catch (e) {} }

/* ================================================================ 1) 전투 퀵슬롯 */
V._potCd = 0; V._potCdMax = 1.0; V._snackCd = 0; V._snackCdMax = 0.8; V._mpCd = 0; V._mpCdMax = 0.6; V.charmT = 0;
/* v122(#59878): 접기/펼치기 — 접힘(기본)=슬림 [물약 아이콘 + ⌃] 컴팩트 토글 1개 · 펼침=하단 HP 바 바로 위 가로 3칸 · 마지막 상태 localStorage 저장 */
const QS_OPEN_KEY = 'cpl-v122-qslot-open';
V.quickOpen = function(){ try { return localStorage.getItem(QS_OPEN_KEY) === '1'; } catch (e) { return false; } };
V.applyQuickOpen = function(){
  const el = document.getElementById('v105Quick'); if (!el) return;
  const o = V.quickOpen(); el.classList.toggle('open', o);
  const t = el.querySelector('#v105QToggle');
  if (t) { t.setAttribute('aria-expanded', o ? 'true' : 'false'); t.setAttribute('aria-label', o ? '전투 퀵슬롯 접기' : '전투 퀵슬롯 펼치기'); }
};
V.setQuickOpen = function(v){ try { localStorage.setItem(QS_OPEN_KEY, v ? '1' : '0'); } catch (e) {} V.applyQuickOpen(); if (v) V.refreshQuickBar(); };
V.toggleQuick = function(){ V.setQuickOpen(!V.quickOpen()); try { Sfx().click && Sfx().click(); } catch (e) {} };
function buildQuickBar(){
  if (document.getElementById('v105Quick')) return;
  const el = document.createElement('div'); el.id = 'v105Quick'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', '전투 퀵슬롯');
  el.innerHTML =
    '<div class="v105-qlist" id="v105QList">' +
      '<button type="button" class="v105-qslot" id="v105Qpotion" aria-label="회복 물약 즉시 사용 (HP +50)"><i class="v105-qcd"></i><img src="assets/icons/chibi/128/potion.png?v=174" alt="" draggable="false"><b class="v105-qn" id="v105QpN">×5</b><span class="v105-ql">물약</span></button>' +
      '<button type="button" class="v105-qslot" id="v105Qsnack" aria-label="펫 간식 주기"><i class="v105-qcd"></i><img src="assets/icons/chibi/128/snack.png?v=174" alt="" draggable="false"><b class="v105-qn" id="v105QsN">×0</b><span class="v105-ql">간식</span></button>' +
      '<button type="button" class="v105-qslot" id="v105Qmp" aria-label="마력 물약 즉시 사용 (MP +30)"><i class="v105-qcd"></i><img src="assets/icons/chibi/128/mp_potion.png?v=174" alt="" draggable="false"><b class="v105-qn" id="v105QmN">×0</b><span class="v105-ql">마력</span><span class="v105-qbuff" id="v105QmBuff"></span></button>' +
    '</div>' +
    '<button type="button" class="v105-qtoggle" id="v105QToggle" aria-label="전투 퀵슬롯 펼치기" aria-expanded="false" aria-controls="v105QList">' +
      '<img src="assets/icons/chibi/128/potion.png?v=174" alt="" draggable="false">' +
      '<svg class="v105-qchev" viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 6 8 10.8 12.8 6"/></svg>' +
    '</button>';
  document.body.appendChild(el);
  const bind = (id, fn) => { const b = el.querySelector(id); if (b) b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); try { Sfx().unlock && Sfx().unlock(); } catch (er) {} fn(); }); };
  bind('#v105Qpotion', () => V.usePotion());
  bind('#v105Qsnack', () => V.useSnack());
  bind('#v105Qmp', () => V.useMpPotion());
  bind('#v105QToggle', () => V.toggleQuick());
  V.applyQuickOpen();
  V.refreshQuickBar(true);
}
V.refreshQuickBar = function(force){
  const g = D.game; if (!g) return;
  const qp = $('#v105QpN'), qs = $('#v105QsN'), qm = $('#v105QmN');
  const pot = V.potions(), sn = V.snacks()
  if (qp) qp.textContent = '×' + pot;
  if (qs) qs.textContent = '×' + sn;
  if (qm) qm.textContent = '×' + V.mpPotions();
  const bp = $('#v105Qpotion'), bs = $('#v105Qsnack'), bm = $('#v105Qmp');
  if (bp) { bp.classList.toggle('empty', pot <= 0); bp.classList.toggle('cool', V._potCd > 0); bp.style.setProperty('--p', String(Math.round((V._potCd / V._potCdMax) * 100))); }
  if (bs) { bs.classList.toggle('empty', sn <= 0); bs.classList.toggle('cool', V._snackCd > 0); bs.style.setProperty('--p', String(Math.round((V._snackCd / V._snackCdMax) * 100))); }
  if (bm) { bm.classList.toggle('empty', V.mpPotions() <= 0); bm.classList.toggle('cool', V._mpCd > 0); bm.style.setProperty('--p', String(Math.round((V._mpCd / V._mpCdMax) * 100))); const mb = $('#v105QmBuff'); if (mb) mb.textContent = ''; }
};

V.usePotion = function(){
  const cs = combatState(); if (!cs) return { ok: false, reason: 'mode' };
  const g = D.game; const have = V.potions();
  if (have <= 0) { toast('회복 물약이 없어요 — 몬스터·바위를 쓰러뜨려 드롭을 주워 보세요!', 'warn'); try { Sfx().error && Sfx().error(); } catch (e) {} return { ok: false, reason: 'empty' }; }
  if (V._potCd > 0) return { ok: false, reason: 'cd' };
  const p = cs.p; if (p.hp == null || p.hp >= p.maxHp - 0.5) { toast('이미 체력이 가득해요', 'warn'); return { ok: false, reason: 'full' }; }
  const before = p.hp; p.hp = Math.min(p.maxHp, p.hp + 50); const got = Math.round(p.hp - before);
  g.potions = have - 1; V._potCd = V._potCdMax = 1.0;
  try { cs.fx && cs.fx.ring(p.x, p.z, { color: 0x6BE86A, r0: 0.3, r1: 1.8, life: 0.45, opacity: 0.92 }); cs.fx && cs.fx.burst(p.x, 1.15, p.z, { color: 0x9CF59A, count: 14, speed: 1.8, up: 2.6, size: 0.22, life: 0.55, tex: 'star_08' }); } catch (e) {}
  try { UI.floatTextWorld && UI.floatTextWorld('+' + got, p.x, 2.35, p.z, '#7CE86A', cs.cam, { big: true, dur: 0.95 }); } catch (e) {}
  try { window.CPL_POP && window.CPL_POP.show('+' + got + ' HP', '회복 물약', 'dodge', window.innerWidth * 0.5, window.innerHeight * 0.44); } catch (e) {}
  try { Sfx().rest && Sfx().rest(); } catch (e) {}
  try { Sfx().potionDrink && Sfx().potionDrink(); } catch (e) {} /* v111: 물약 회복 보글·상승음 */
  try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {}
  const bp = $('#v105Qpotion'); if (bp) { bp.classList.remove('pop'); void bp.offsetWidth; bp.classList.add('pop'); }
  V.refreshQuickBar(); saveSoon();
  return { ok: true, heal: got, left: g.potions };
};

V.useSnack = function(){
  const cs = combatState(); if (!cs) return { ok: false, reason: 'mode' };
  if (V._snackCd > 0) return { ok: false, reason: 'cd' };
  const g = D.game; if ((g.snacks || 0) <= 0) { toast('간식이 없어요!', 'warn'); try { Sfx().error && Sfx().error(); } catch (e) {} return { ok: false, reason: 'empty' }; }
  g.snacks -= 1; V._snackCd = V._snackCdMax = 0.8;
  const p = cs.p; let heal = 0;
  if (p.hp != null && p.hp < p.maxHp) { const b = p.hp; p.hp = Math.min(p.maxHp, p.hp + 12); heal = Math.round(p.hp - b); }
  try { UI.emoteAt && UI.emoteAt('heart', p.x, 1.95, p.z, cs.cam, 1.3); } catch (e) {}
  try { if (cs.fx) cs.fx.burst(p.x, 1.3, p.z, { color: 0xFFB6C8, count: 10, speed: 1.6, up: 2.0, size: 0.2, life: 0.5, tex: 'star_08' }); } catch (e) {}
  if (heal) { try { UI.floatTextWorld && UI.floatTextWorld('+' + heal, p.x, 2.25, p.z, '#7CE86A', cs.cam, { dur: 0.8 }); } catch (e) {} }
  toast(heal ? ('펫 간식 냠냠! HP +' + heal) : '펫 간식 냠냠! 기분 좋아졌어요', 'good');
  try { Sfx().capturePop && Sfx().capturePop(); } catch (e) {}
  try { UI.updateHeroStatus && UI.updateHeroStatus(); UI.refreshHud && UI.refreshHud(); } catch (e) {}
  const bs = $('#v105Qsnack'); if (bs) { bs.classList.remove('pop'); void bs.offsetWidth; bs.classList.add('pop'); }
  V.refreshQuickBar(); saveSoon();
  return { ok: true, heal };
};

V.useCharm = function(){
  const cs = combatState(); if (!cs) return { ok: false, reason: 'mode' };
  if (V.charmT > 0) { toast('수호 부적이 이미 빛나고 있어요 (' + Math.ceil(V.charmT) + '초)', 'warn'); return { ok: false, reason: 'active' }; }
  if (V.charms() <= 0) { toast('수호 부적이 없어요 — 희귀 드롭으로 얻을 수 있어요', 'warn'); return { ok: false, reason: 'empty' }; }
  D.game.charms = V.charms() - 1; V.charmT = 15;
  toast('수호 부적! 15초 동안 받는 피해 -50%', 'good');
  try { Sfx().uiConfirm && Sfx().uiConfirm(); Sfx().spell && Sfx().spell(); } catch (e) {}
  try { Sfx().charmBuff && Sfx().charmBuff(); } catch (e) {} /* v111: 부적 보호막 공명 스웰 */
  try { cs.fx && cs.fx.ring(cs.p.x, cs.p.z, { color: 0xFFE066, r0: 0.4, r1: 2.2, life: 0.5, opacity: 0.95 }); } catch (e) {}
  const bc = $('#v105Qcharm'); if (bc) { bc.classList.remove('pop'); void bc.offsetWidth; bc.classList.add('pop'); }
  V.refreshQuickBar(); saveSoon();
  return { ok: true, t: 15 };
};

/* v142: 마력 물약(파란 물약) — MP 를 즉시 회복 */
V.useMpPotion = function(){
  const cs = combatState(); if (!cs) return { ok: false, reason: 'mode' };
  const have = V.mpPotions();
  if (have <= 0) { toast('마력 물약이 없어요 — 몬스터·바위를 쓰러뜨려 드롭을 주워 보세요!', 'warn'); try { Sfx().error && Sfx().error(); } catch (e) {} return { ok: false, reason: 'empty' }; }
  if (V._mpCd > 0) return { ok: false, reason: 'cd' };
  const p = cs.p; const before = V.mp(), max = V.maxMp();
  if (before >= max - 0.5) { toast('이미 마력이 가득해요', 'warn'); return { ok: false, reason: 'full' }; }
  V.setMp(before + V.MP_POTION_HEAL); const got = Math.round(V.mp() - before);
  V.setMpPotions(have - 1); V._mpCd = V._mpCdMax = 0.6;
  try { cs.fx && cs.fx.ring(p.x, p.z, { color: 0x4FC3FF, r0: 0.3, r1: 1.8, life: 0.45, opacity: 0.92 }); cs.fx && cs.fx.burst(p.x, 1.15, p.z, { color: 0x9BE3FF, count: 14, speed: 1.8, up: 2.6, size: 0.22, life: 0.55, tex: 'star_08' }); } catch (e) {}
  try { UI.floatTextWorld && UI.floatTextWorld('+' + got + ' MP', p.x, 2.35, p.z, '#7FD8FF', cs.cam, { dur: 0.9 }); } catch (e) {}
  try { window.CPL_POP && window.CPL_POP.show('+' + got + ' MP', '마력 물약', 'combo', window.innerWidth * 0.5, window.innerHeight * 0.44); } catch (e) {}
  try { Sfx().potionDrink && Sfx().potionDrink(); } catch (e) {}
  try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {}
  const bm = $('#v105Qmp'); if (bm) { bm.classList.remove('pop'); void bm.offsetWidth; bm.classList.add('pop'); }
  V.refreshQuickBar(); saveSoon();
  return { ok: true, heal: got, mp: Math.round(V.mp()), left: V.mpPotions() };
};

/* 수호 부적 — 받는 피해 -50% */
try {
  const _hdt = W.heroDamageTaken;
  if (_hdt) W.heroDamageTaken = function(player, raw, boss){ const d = _hdt.apply(this, arguments); return (V.charmT > 0 && d > 0) ? Math.max(1, Math.round(d * 0.5)) : d; };
} catch (e) {}

/* ================================================================ 2) 액티브 스킬 자유 교체 */
const SKILL_EXTRA = {
  knight:     [{ id: 'dash', ko: '질풍 돌진', desc: '전방으로 돌진해 지나가는 적을 넓게 베어 넘깁니다.' }, { id: 'nova', ko: '수호의 함성', desc: '주변 360° 적을 밀쳐내는 강한 충격파를 퍼뜨립니다.' }],
  barbarian:  [{ id: 'nova', ko: '대지 강타', desc: '도약 후 내리쳐 주변 360° 적을 한 번에 날려버립니다.' }, { id: 'dash', ko: '광폭 돌진', desc: '앞으로 내달리며 지나가는 길의 모든 적을 밀어냅니다.' }],
  rogue:      [{ id: 'dash', ko: '그림자 연격', desc: '그림자처럼 파고들어 지나가는 적을 빠르게 베어 넘깁니다.' }, { id: 'nova', ko: '칼날 폭풍', desc: '주변 360°에 칼날을 휘둘러 적을 모두 베어냅니다.' }],
  ranger:     [{ id: 'volley', ko: '화살 폭풍', desc: '전방 먼 곳까지 화살을 쏟아내 3연속으로 꿰뚫습니다.' }, { id: 'heal', ko: '바람의 가호', desc: '체력을 20% 회복하고 주변 적을 바람으로 밀쳐냅니다.' }],
  mage:       [{ id: 'volley', ko: '불꽃 세례', desc: '전방 먼 곳까지 3연속 폭발을 일으켜 적을 휩쓸어요.' }, { id: 'nova', ko: '마력 폭발', desc: '주변 360°에 마력을 폭발시켜 적을 밀쳐냅니다.' }],
  paladin:    [{ id: 'dash', ko: '성스러운 돌진', desc: '성광과 함께 돌진해 지나가는 적을 정화합니다.' }, { id: 'nova', ko: '심판의 빛', desc: '주변 360°에 심판의 빛을 터뜨려 적을 물리칩니다.' }],
  ninja:      [{ id: 'dash', ko: '순간 참격', desc: '잔상을 남기며 돌진해 지나가는 적을 베어 넘깁니다.' }, { id: 'nova', ko: '수리검 폭풍', desc: '주변 360°로 수리검을 뿌려 적을 한 번에 베어냅니다.' }],
  witch:      [{ id: 'volley', ko: '별빛 세례', desc: '전방 먼 곳까지 별빛이 쏟아져 3연속 폭발합니다.' }, { id: 'nova', ko: '저주 폭발', desc: '주변 360°에 저주의 충격파를 터뜨립니다.' }],
  blackknight:[{ id: 'dash', ko: '심연 돌격', desc: '어둠을 두르고 돌진해 지나가는 적을 짓밟습니다.' }, { id: 'nova', ko: '공포의 파동', desc: '주변 360°에 공포의 충격파를 퍼뜨립니다.' }],
  vampire:    [{ id: 'dash', ko: '박쥐 돌진', desc: '박쥐 떼로 흩어져 돌진하며 지나가는 적의 기력을 빼앗습니다.' }, { id: 'nova', ko: '피의 폭발', desc: '주변 360°에 붉은 충격파를 터뜨립니다.' }],
  druid:      [{ id: 'volley', ko: '가시 세례', desc: '전방 먼 곳까지 가시가 솟아나 3연속으로 적을 꿰뚫습니다.' }, { id: 'heal', ko: '자연의 치유', desc: '체력을 20% 회복하고 주변 적을 가시로 밀쳐냅니다.' }],
  cleric:     [{ id: 'volley', ko: '축복의 빛', desc: '전방 먼 곳까지 빛이 쏟아져 3연속 폭발합니다.' }, { id: 'heal', ko: '치유의 기도', desc: '체력을 20% 회복하고 주변 적을 빛으로 정화합니다.' }]
};
const KIND_ICON = { dash: 'assets/icons/chibi/128/armored_boots.png', nova: 'assets/icons/chibi/128/crystal_orb.png', volley: 'assets/icons/chibi/128/quiver_of_arrows.png', heal: 'assets/icons/chibi/128/potion.png' };
V.poolFor = function(cls){
  const cd = (D.HERO_CLASSES && D.HERO_CLASSES[cls]) || D.HERO_CLASSES.knight;
  const art = (D.COMBAT_ART && D.COMBAT_ART[cls]) || {};
  /* v134(#62395): 고유 스킬 아이콘 = 직업 스킬명·동작에서 유추 가능한 치비 아이콘 1:1 (D.SKILL_ICON, 칼 금지) */
  const _sigIcon = (D.SKILL_ICON && D.SKILL_ICON[cls]) ? ('assets/icons/chibi/128/' + D.SKILL_ICON[cls] + '.png?v=174') : (art.skill || KIND_ICON.nova);
  const list = [{ id: 'sig', kind: 'sig', ko: cd.skill, desc: cd.skillDesc || '클래스 고유 스킬', icon: _sigIcon, cd: 6.0 }];
  (SKILL_EXTRA[cls] || SKILL_EXTRA.knight).forEach(s => list.push({ id: s.id, kind: s.id, ko: s.ko, desc: s.desc, icon: KIND_ICON[s.id] || KIND_ICON.nova, cd: 6.0 }));
  return list;
};
V.equipped = function(cls){
  const pool = V.poolFor(cls); const id = (D.game && D.game.hero && D.game.hero.skillId) || 'sig';
  return pool.find(s => s.id === id) || pool[0];
};
V.equipSkill = function(id){
  const cls = (D.game.hero && D.game.hero.cls) || 'knight';
  const sk = V.poolFor(cls).find(s => s.id === id); if (!sk) return false;
  D.game.hero.skillId = id; try { D.save && D.save(); } catch (e) {}
  try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {}
  try { const btn = $('#btnSkill'); if (btn) { btn.setAttribute('aria-label', sk.ko + ' · 길게 눌러 스킬 교체'); btn.title = sk.ko; } } catch (e) {}
  toast('액티브 스킬 장착 · ' + sk.ko, 'good');
  try { Sfx().uiConfirm && Sfx().uiConfirm(); } catch (e) {}
  try { renderSkillSheet(); } catch (e) {}
  return true;
};
/* W.heroGear — 장착 스킬 이름/설명을 실시간 반영 (HUD·플로팅·던전 라벨) */
try {
  const _hg = W.heroGear;
  if (_hg) W.heroGear = function(){
    const g = _hg.apply(this, arguments);
    try { if (g && g.cls) { const sk = V.equipped(g.cls); if (sk) { g.skill = sk.ko; g.skillDesc = sk.desc; g.skillCd = sk.cd; g.skillId = sk.id; g.skillKind = sk.kind; } } } catch (e) {}
    return g;
  };
} catch (e) {}
function clsColor(cls){ try { const c = (D.HERO_CLASSES[cls] || {}).color || '#bfe0ff'; return parseInt(String(c).replace('#', ''), 16) || 0xbfe0ff; } catch (e) { return 0xbfe0ff; } }
function castPoolSkill(Fd, h, g, sk){
  if ((Fd.skillCd || 0) > 0) return { ok: false, reason: 'cd', cd: +Fd.skillCd.toFixed(2) };
  if (h._atkT > 0) return { ok: false, reason: 'attack_busy' };
  const p = Fd.player, fx = Fd.fx, cls = g.cls, col = clsColor(cls);
  Fd.skillCd = 6.0; Fd.skillName = sk.ko; Fd.skillShotT = 0.35;
  try { W.faceNearestEnemy && W.faceNearestEnemy(5.5); } catch (e) {}
  try { const action = h.attack && h.attack({ dur: 0.62, skill: true }); h._atkT = (action && (action.duration || action.release)) || 0.55; } catch (e) { h._atkT = 0.5; }
  /* v142: 스킬 스윙 소리 — 무기 키 전달 */
  try { Sfx().whoosh && Sfx().whoosh(2, W.audioWeaponKey ? W.audioWeaponKey(h) : ''); } catch (e) {}
  const fwdx = Math.sin(p.facing), fwdz = Math.cos(p.facing);
  const scope = { g, skill: true, seen: new Set(), dmg: Math.round(g.atk * 3.1) };
  let hits = 0;
  const impact = (shape) => { try { const r = W.resolveStarterImpact && W.resolveStarterImpact(scope, shape); if (r && r.count) hits += r.count; } catch (e) {} };
  const pal = (D.Sakuga && D.Sakuga.palForClass && D.Sakuga.palForClass(cls)) || 'azure_steel';
  if (sk.kind === 'nova') {
    impact({ kind: 'area', x: p.x, z: p.z, range: 4.4 });
    if (fx) { fx.ring(p.x, p.z, { color: col, r0: 0.5, r1: 4.6, life: 0.5, opacity: 0.95 }); fx.ring(p.x, p.z, { color: 0xffffff, r0: 0.3, r1: 3.0, life: 0.36, opacity: 0.7 }); fx.burst(p.x, 1.0, p.z, { color: col, count: 26, speed: 4.2, up: 2.2, size: 0.34, life: 0.55, tex: 'star_01' }); }
    try { if (Fd.scene && W._heroSak3D) W._heroSak3D(Fd.scene, 'ground_slam', { x: p.x, y: 1.0, z: p.z, pal: pal, size: 5.4, dir: p.facing }); } catch (e) {}
    Fd.hitstop = Math.max(Fd.hitstop || 0, 0.06); Fd.heroSquash = 0.6; Fd.heroSquashDir = -1;
  } else if (sk.kind === 'dash') {
    const dist = 4.2, nx = p.x + fwdx * dist, nz = p.z + fwdz * dist;
    impact({ kind: 'area', x: p.x, z: p.z, range: 2.6 });
    p.vx += fwdx * 16; p.vz += fwdz * 16; Fd.dodgeT = 0.22; Fd.dodgeVX = fwdx * 16; Fd.dodgeVZ = fwdz * 16;
    impact({ kind: 'area', x: nx, z: nz, range: 3.4 });
    if (fx) { fx.ring(p.x + fwdx * 1.5, p.z + fwdz * 1.5, { color: col, r0: 0.4, r1: 3.6, life: 0.4 }); fx.burst(nx, 1.0, nz, { color: col, count: 22, speed: 3.4, up: 2.0, size: 0.3, life: 0.5, tex: 'star_08' }); }
    try { if (Fd.scene && W._heroSak3D) { W._heroSak3D(Fd.scene, 'dash_burst', { x: p.x, y: 0.4, z: p.z, pal: 'stone_dust', size: 2.6 }); W._heroSak3D(Fd.scene, 'slash_cross', { x: nx, y: 1.2, z: nz, pal: pal, size: 4.2, dir: p.facing }); } } catch (e) {}
    Fd.hitstop = Math.max(Fd.hitstop || 0, 0.05);
  } else if (sk.kind === 'volley') {
    [2.4, 4.6, 6.8].forEach((d) => {
      const tx = p.x + fwdx * d, tz = p.z + fwdz * d;
      impact({ kind: 'area', x: tx, z: tz, range: 2.6 });
      if (fx) { fx.ring(tx, tz, { color: col, r0: 0.3, r1: 2.6, life: 0.42 }); fx.burst(tx, 1.1, tz, { color: col, count: 14, speed: 2.8, up: 2.4, size: 0.3, life: 0.5, tex: 'star_06' }); }
      try { if (Fd.scene && W._heroSak3D) W._heroSak3D(Fd.scene, cls === 'ranger' ? 'thrust_pierce' : 'slash_rising', { x: tx, y: 1.2, z: tz, pal: pal, size: 3.0, dir: p.facing }); } catch (e) {}
    });
  } else if (sk.kind === 'heal') {
    const heal = Math.ceil((p.maxHp || 100) * 0.2); p.hp = Math.min(p.maxHp, p.hp + heal);
    impact({ kind: 'area', x: p.x, z: p.z, range: 3.6 });
    if (fx) { fx.ring(p.x, p.z, { color: 0x8CE690, r0: 0.4, r1: 3.4, life: 0.5 }); fx.burst(p.x, 1.2, p.z, { color: 0xA8F2A0, count: 20, speed: 2.2, up: 2.8, size: 0.3, life: 0.7, tex: 'star_08' }); }
    try { UI.floatTextWorld && UI.floatTextWorld('+' + heal, p.x, 2.4, p.z, '#7CE86A', Fd.cam, { big: true, dur: 0.9 }); } catch (e) {}
    try { Sfx().rest && Sfx().rest(); } catch (e) {}
  }
  Fd.kick = 0.45; Fd.flashI = Math.max(Fd.flashI || 0, 0.28);
  /* v142: 적중한 스킬은 히트스톱·스케일 펀치·타격음(hit)까지 한 벌로 */
  if (hits > 0) {
    Fd.hitstop = Math.max(Fd.hitstop || 0, 0.05);
    try { h._hitPunch = Math.max(h._hitPunch || 0, 0.16); h._hitPunchT = 0.12; } catch (e) {}
    try { Sfx().hit && Sfx().hit(true, 2, 'flesh', 3, W.audioWeaponKey ? W.audioWeaponKey(h) : ''); } catch (e) {}
  }
  try { UI.floatTextWorld && UI.floatTextWorld(sk.ko + '!', p.x, 2.2, p.z, '#ffe033', Fd.cam, { big: true, dur: 1.0 }); } catch (e) {} /* v183 (#44722): 별표 제거 */
  try { const xp = D.addHeroXp(6); if (xp && xp.ups > 0) toast('모험가 레벨 업! Lv.' + xp.lvl, 'good'); } catch (e) {}
  try { Sfx().ult && Sfx().ult(); Sfx().spell && Sfx().spell(); } catch (e) {}
  try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {}
  return { ok: true, skill: sk.ko, cls, cd: 6, kind: sk.kind, hits };
}
/* W.heroFieldSkill — 장착 스킬이 'sig'(클래스 고유)면 기존 구현, 아니면 풀 스킬 발동
   v142: 쓸 때마다 MP(SKILL_MP_COST) 소모 — 부족하면 캐스팅 없이 거부(버튼은 dim 상태로 유지) */
try {
  const _hfs = W.heroFieldSkill;
  if (_hfs) W.heroFieldSkill = function(){
    try {
      const Fd = W.field; const h = Fd && Fd.hero; if (!h || !D.app || D.app.mode !== 'field') return { ok: false };
      const g = W.heroGear(); const sk = V.equipped(g.cls);
      const cost = V.SKILL_MP_COST;
      if (V.mp() < cost) {
        try { toast('마력(MP)이 부족해요! (' + Math.round(V.mp()) + '/' + cost + ')', 'warn'); Sfx().error && Sfx().error(); UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {}
        return { ok: false, reason: 'mp', cost: cost, mp: Math.round(V.mp()) };
      }
      let r;
      if (!sk || sk.kind === 'sig') r = _hfs.apply(this, arguments);
      else r = castPoolSkill(Fd, h, g, sk);
      if (r && r.ok) { V.setMp(V.mp() - cost); try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {} }
      return r;
    } catch (e) { console.warn('[v105 skill]', e); return { ok: false }; }
  };
} catch (e) {}

/* 스킬 교체 시트 */
function renderSkillSheet(){
  const el = document.getElementById('v105SkillSheet'); if (!el) return;
  const cls = (D.game.hero && D.game.hero.cls) || 'knight'; const cd = D.HERO_CLASSES[cls] || {}; const cur = V.equipped(cls);
  el.innerHTML = '<div class="v105-ss-card"><div class="v105-ss-head"><b>' + esc(cd.ko || '모험가') + ' 액티브 스킬 교체</b><button type="button" data-ss-close aria-label="닫기">✕</button></div>' +
    '<p class="v105-ss-sub">직업 스킬 3종 중 원하는 액티브 기술 1개를 골라 전투 스킬 버튼에 장착하세요. (쿨타임 6초)</p>' +
    V.poolFor(cls).map(s => '<button type="button" class="v105-ss-item' + (s.id === cur.id ? ' on' : '') + '" data-ss-id="' + s.id + '">' +
      '<span class="v105-ss-ico"><img src="' + s.icon + '" alt="" draggable="false"></span>' +
      '<span class="v105-ss-info"><b>' + esc(s.ko) + '</b><small>' + esc(s.desc) + '</small></span>' +
      '<span class="v105-ss-tag">' + (s.id === cur.id ? '장착 중' : '장착') + '</span></button>').join('') +
    '</div>';
}
function openSkillSheet(){
  let el = document.getElementById('v105SkillSheet');
  if (!el) {
    el = document.createElement('div'); el.id = 'v105SkillSheet'; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el);
    el.addEventListener('pointerdown', (e) => {
      if (e.target === el || e.target.closest('[data-ss-close]')) { e.preventDefault(); closeSkillSheet(); return; }
      const b = e.target.closest('[data-ss-id]'); if (b) { e.preventDefault(); e.stopPropagation(); V.equipSkill(b.getAttribute('data-ss-id')); }
    });
  }
  renderSkillSheet(); el.classList.add('open'); el.setAttribute('aria-hidden', 'false');
}
function closeSkillSheet(){ const el = document.getElementById('v105SkillSheet'); if (el) { el.classList.remove('open'); el.setAttribute('aria-hidden', 'true'); } }
V.openSkillSheet = openSkillSheet; V.closeSkillSheet = closeSkillSheet;

/* 레이디얼(스킬 버튼 길게 누르기)에 '스킬 교체' 3번째 항목 주입 */
(function patchRadial(){
  const wrap = () => document.getElementById('v101Radial');
  function inject(){
    const w = wrap(); if (!w || !w.classList.contains('on') || w.querySelector('#v105RadialSwap')) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = 'v105RadialSwap'; b.className = 'v101-rad-item swap';
    b.innerHTML = '<i class="v101-rad-ico"><span class="ico">' + ((UI.ICON && (UI.ICON.swap || UI.ICON.spark)) || '') + '</span></i><b>스킬 교체</b><small>' + esc((V.equipped(((D.game.hero || {}).cls) || 'knight') || {}).ko || '액티브 3종') + '</small>';
    w.appendChild(b);
    const items = Array.from(w.querySelectorAll('.v101-rad-item'));
    const angs = items.length === 3 ? [-148, -90, -32] : [-125, -55];
    items.forEach((it, i) => it.style.setProperty('--ang', (angs[i] != null ? angs[i] : -90) + 'deg'));
    b.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      try { w.classList.remove('on', 'fan'); w.setAttribute('aria-hidden', 'true'); } catch (er) {}
      openSkillSheet();
    });
  }
  try {
    const obs = new MutationObserver(() => { try { inject(); } catch (e) {} });
    let attached = null;
    /* #v101Radial 은 스킬 버튼을 길게 누를 때 처음 생성된다 — 0.3초마다 새로 생겼는지만 가볍게 확인 */
    setInterval(() => {
      /* v181 병렬 3 (#72473): 레이디얼 스킬 휠은 필드·던전 전용 — 오락실(미니게임)·카페·타이틀에서는 300ms 조회 0 */
      try { const _md = D.app && D.app.mode; if (_md !== 'field' && _md !== 'dungeon') return; } catch (e0) { return; }
      const w = document.getElementById('v101Radial');
      if (w && w !== attached) { attached = w; try { obs.observe(w, { attributes: true, attributeFilter: ['class'] }); inject(); } catch (e) {} }
    }, 300);
  } catch (e) {}
})();

/* ================================================================ 3) RPG 정석 드랍 */
const LOOT_DEF = {
  coin:      { icon: 'assets/icons/chibi/128/coin.png',                          rarity: 'common', col: 0xFFD23A, popCol: '#FFD43B', nm: '' },
  treat:     { icon: 'assets/icons/chibi/128/evo_candy.png',          rarity: 'rare',   col: 0x6FD3FF, popCol: '#8FE6FF', nm: '사탕' },
  potion:    { icon: 'assets/icons/chibi/128/potion.png',           rarity: 'rare',   col: 0x59E08A, popCol: '#7CE86A', nm: '물약' },
  scroll:    { icon: 'assets/icons/chibi/128/upgrade_stone.png?v=174',      rarity: 'rare',   col: 0x8FD3FF, popCol: '#A8DEFF', nm: '주문서' },
  charm:     { icon: 'assets/icons/chibi/128/amulet.png',            rarity: 'epic',   col: 0xC08CFF, popCol: '#D6B0FF', nm: '부적' },
  goldcandy: { icon: 'assets/icons/chibi/128/gold_candy.png?v=174',     rarity: 'legend', col: 0xFFC83D, popCol: '#FFD43B', nm: '황금 사탕' },
  dinoegg:   { icon: 'assets/icons/chibi/128/egg.png',            rarity: 'legend', col: 0xFFC83D, popCol: '#FFD43B', nm: '공룡 알' }, /* v110: 설원 수호자 전설 황금 빛기둥 드랍 */
  gear:      { icon: 'assets/icons/chibi/128/longsword.png',              rarity: 'legend', col: 0xFFC83D, popCol: '#FFE27A', nm: '장비' }
};
const RARITY = {
  common: { beam: 0,    glow: 0.85, shadow: 0.26 },
  rare:   { beam: 1.0,  glow: 1.10, shadow: 0.26 },
  epic:   { beam: 3.4,  glow: 1.55, shadow: 0.28 },
  legend: { beam: 7.0,  glow: 2.0,  shadow: 0.30 }
};
/* v168: 2D 아이콘·글로우 스프라이트 텍스처(iconTex·glowTex) 폐지 — 드랍은 전부 3D 로우폴리 메시(dropGlow3D·dropMesh3D) */

const LOOT = { scene: null, holder: null, mode: null, root: null, items: [], spent: 0 };
V._loot = LOOT;
function ensureLootRoot(mode){
  const holder = mode === 'dungeon' ? W.dungeon : W.field;
  if (!holder || !holder.scene || !THREE) return null;
  if (LOOT.root && LOOT.scene === holder.scene && LOOT.root.parent === holder.scene) return LOOT.root;
  /* 씬이 바뀌면 기존 아이템/루트 정리 */
  if (LOOT.root && LOOT.root.parent) { try { LOOT.root.parent.remove(LOOT.root); } catch (e) {} }
  LOOT.items.length = 0; LOOT.root = null;
  LOOT.scene = holder.scene; LOOT.holder = holder; LOOT.mode = mode;
  const root = new THREE.Group(); root.name = 'v105Loot'; root.renderOrder = 4;
  holder.scene.add(root); LOOT.root = root;
  return root;
}

/* v167: 던전 드랍 3D 로우폴리 — 2D 스프라이트(글로우 · 아이콘) 대신 각진 3D 메시(NormalBlending · 소형 · 저투명).
   ?v=174 던전 스샷 검수에서 몹 처치 드랍이 던전 씬에 Sprite 를 만들던 잔여분을 3D 로 교체(필드 드랍은 기존 유지). */
function dropGlow3D(col, coin){
  const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: (coin ? 0.34 : 0.55) * 0.5, depthWrite: false, blending: THREE.NormalBlending, toneMapped: false });
  return new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), mat);
}
function dropMesh3D(kind, col){
  let geo;
  if (kind === 'coin') geo = new THREE.CylinderGeometry(0.40, 0.40, 0.11, 10);
  else if (kind === 'goldcandy') geo = new THREE.OctahedronGeometry(0.38, 0);
  else if (kind === 'treat') geo = new THREE.OctahedronGeometry(0.34, 0);
  else if (kind === 'potion') geo = new THREE.SphereGeometry(0.30, 8, 6);
  else if (kind === 'scroll') geo = new THREE.BoxGeometry(0.42, 0.54, 0.09);
  else if (kind === 'charm') geo = new THREE.ConeGeometry(0.30, 0.52, 6);
  else if (kind === 'dinoegg') geo = new THREE.SphereGeometry(0.29, 8, 6);
  else if (kind === 'gear') geo = new THREE.BoxGeometry(0.14, 0.62, 0.14);
  else geo = new THREE.OctahedronGeometry(0.30, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 1, toneMapped: false }));
  if (kind === 'coin') m.rotation.x = Math.PI / 2;   /* 동전 앞면이 카메라를 향하도록 */
  return m;
}
function makeDrop(d, x, z, i, n, opt){
  const def = LOOT_DEF[d.kind] || LOOT_DEF.coin; const rar = RARITY[d.rarity || def.rarity] || RARITY.common;
  const col = d.col != null ? d.col : def.col;
  const bigBeam = d.kind === 'dinoegg'; /* v110: 공룡 알 전설 황금 빛기둥 — 흰 설원에서도 또렷한 NormalBlending 굵은 기둥 */
  const dg3d = true; /* v168: 필드·던전 전부 3D 메시 드랍 — 2D Sprite 0 (v167 던전 전용 → 전체 확대) */
  const grp = new THREE.Group(); grp.position.set(x, 0, z);
  const shMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: rar.shadow, depthWrite: false });
  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.2, 14), shMat); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; sh.renderOrder = 3; grp.add(sh);
  /* v168: 글로우 = 소형 3D 팔면체(NormalBlending 저투명) · 아이콘 = 각진 3D 메시 — 2D Sprite 0 */
  const glow = dropGlow3D(col, d.kind === 'coin'); glow.scale.setScalar(rar.glow * (d.kind === 'coin' ? 0.62 : 1.0) * 0.22); glow.position.y = 0.18; glow.renderOrder = 4; grp.add(glow);
  const spr = dropMesh3D(d.kind, d.kind === 'coin' ? 0xFFD23A : col); spr.position.y = bigBeam ? 0.62 : 0.48; spr.renderOrder = 5; grp.add(spr);
  /* 등급별 빛기둥 — 일반 0 · 희귀 파랑 글린트(1m) · 영웅 보라 빔(3.4m) · 전설 황금 기둥(7m) */
  let beam = null, beamIn = null;
  if (rar.beam > 0) {
    const bm = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthWrite: false, blending: THREE.NormalBlending, side: THREE.DoubleSide, toneMapped: false });
    /* v168: 등급 빛기둥도 NormalBlending(화이트아웃 0) — Additive 흰 코어 금지 */
    beam = new THREE.Mesh(new THREE.CylinderGeometry(bigBeam ? 0.22 : 0.11, bigBeam ? 0.40 : 0.2, rar.beam, bigBeam ? 14 : 10, 1, true), bm); beam.position.y = rar.beam / 2; beam.renderOrder = 4; grp.add(beam);
    const im = new THREE.MeshBasicMaterial({ color: 0xfff4d0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.NormalBlending });
    beamIn = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, rar.beam * 0.92, 8, 1, true), im); beamIn.position.y = rar.beam / 2; beamIn.renderOrder = 4; grp.add(beamIn);
  }
  const a = (i / Math.max(1, n)) * Math.PI * 2 + Math.random() * 0.5;
  const sp = 1.5 + Math.random() * 0.9;
  const item = {
    grp, sh, shMat, glow, spr, beam, beamIn, kind: d.kind, d, def, rar, col, beamK: bigBeam ? 0.66 : 0.34, glowK: 0.5,
    x, z, y: 0.05, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 3.0 + Math.random() * 0.6,
    bounces: 0, state: 'fly', t: 0, spd: 0, life: 9, ph: Math.random() * 6.28, fade: 1
  };
  return item;
}

function grant(d){
  const g = D.game; const n = d.n || 1; const k = d.kind;
  if (k === 'coin') { g.coins = (g.coins || 0) + n; try { D.trackDaily && D.trackDaily('coinsEarned', n); } catch (e) {} }
  else if (k === 'treat') { g.treats = (g.treats || 0) + n; }
  else if (k === 'potion') { g.potions = V.potions() + n; }
  else if (k === 'charm') { g.charms = V.charms() + n; }
  else if (k === 'scroll') { try { const xp = D.addHeroXp(6 * n); if (xp && xp.ups > 0) toast('모험가 레벨 업! Lv.' + xp.lvl, 'good'); } catch (e) {} }
  else if (k === 'goldcandy') { g.evoGold = (g.evoGold || 0) + n; }
  if (typeof d.fn === 'function') { try { d.fn(n); } catch (e) {} }
  if (typeof d.on === 'function') { try { d.on(n); } catch (e) {} }
  try { UI.refreshHud && UI.refreshHud(); } catch (e) {}
  V.refreshQuickBar();
}

W.Loot = W.Loot || {};
W.Loot.defs = LOOT_DEF;
/* 드랍 목록을 실제 아이템으로 떨어뜨린다. list: [{kind, n, rarity?, label?, text?, fn?, on?}] */
W.Loot.drop = function(mode, list, x, z, opt){
  opt = opt || {};
  if (!THREE || !list || !list.length) return 0;
  const root = ensureLootRoot(mode); if (!root) return 0;
  /* 코인은 여러 닢으로 쪼개 원형으로 퍼지게 */
  const flat = [];
  list.forEach(d => {
    if (!d || !d.n) return;
    if (d.kind === 'coin' && d.n > 1) {
      const total = d.n; const k = opt.boss ? clamp(Math.round(total / 24), 3, 7) : clamp(Math.round(total / 4), 2, 4);
      let rem = total; for (let i = 0; i < k; i++) { const n2 = i === k - 1 ? rem : Math.max(1, Math.round(total / k)); rem -= n2; if (n2 > 0) flat.push({ kind: 'coin', n: n2, on: d.on, fn: d.fn }); }
    } else flat.push(d);
  });
  const n = Math.min(flat.length, 18), bossBoost = opt.boss ? 1.25 : 1; /* v110: 보스 격파 시 공룡 알까지 전부 드랍되게 14→18 */
  for (let i = 0; i < n; i++) {
    const d = flat[i];
    const item = makeDrop(d, x, z, i, n, opt);
    if (bossBoost !== 1) { item.vy *= bossBoost; item.vx *= bossBoost; item.vz *= bossBoost; }
    root.add(item.grp); LOOT.items.push(item);
  }
  /* 오래된 드랍 정리 (최대 36개) */
  while (LOOT.items.length > 36) { const old = LOOT.items.shift(); try { root.remove(old.grp); disposeItem(old); } catch (e) {} }
  return n;
};
/* 지연 없이 바로 지급 (구버전 폴백/보상용) */
W.Loot.grantDirect = function(list){
  let coin = 0;
  (list || []).forEach(d => { if (d && d.n) { grant(d); if (d.kind === 'coin') coin += d.n; } });
  if (coin) { try { D.trackDaily && D.trackDaily('coinsEarned', coin); } catch (e) {} }
  saveSoon();
  return coin;
};

function disposeItem(it){
  try { it.grp.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map && false) {} o.material.dispose(); } }); } catch (e) {}
}
function canHome(it){
  if (V._holdHome) return false;
  const cs = combatState(); if (!cs) return false;
  const p = cs.p;
  /* 풀피일 때는 못 담는 회복 물약은 끌려오지 않는다 */
  if (it.kind === 'potion' && p.hp != null && p.hp >= p.maxHp - 0.5) return false;
  return true;
}
function collectItem(it, cs){
  grant(it.d);
  /* 반음씩 상승하는 획득음 */
  try {
    const now = performance.now(); if (now - (V._lastPick || 0) > 1100) V._pitch = -1; V._lastPick = now;
    V._pitch = ((V._pitch == null ? -1 : V._pitch) + 1) % 9;
    const S = Sfx(); if (S.combo) S.combo(V._pitch); else if (S.coin && it.kind === 'coin') S.coin();
  } catch (e) {}
  lootPop(it.d);
  try { if (cs.fx) cs.fx.burst(cs.p.x, 1.05, cs.p.z, { color: it.col, count: 3, speed: 1.4, up: 1.2, size: 0.16, life: 0.24 }); } catch (e) {}
  saveSoon();
}

/* 합산 팝 — 같은 종류가 0.5초 안에 연속으로 들어오면 1개 팝으로 합쳐 '15' 로 커진다 */
V._pops = {};
function ensurePopLayer(){ let l = document.getElementById('v105LootPopLayer'); if (!l) { l = document.createElement('div'); l.id = 'v105LootPopLayer'; l.setAttribute('aria-hidden', 'true'); document.body.appendChild(l); } return l; }
function popText(d, val){
  const n = val != null ? val : (d.n || 1);
  if (d.text) return d.text;
  if (d.kind === 'coin') return '+' + n;
  const nm = d.nm || (LOOT_DEF[d.kind] || {}).nm || '아이템';
  return nm + ' +' + n;
}
function lootPop(d){
  try {
    const layer = ensurePopLayer(); const now = performance.now();
    let p = V._pops[d.kind];
    if (p && p.el && p.el.isConnected && now - p.lastAt < 520) {
      p.val += (d.n || 1); p.lastAt = now; p.ttl = now + 720; p.bump = 0.07;
      p.el.querySelector('b').textContent = popText(d, p.val);
      if (d.text) p.el.querySelector('b').textContent = d.text;
      p.el.classList.remove('bump'); void p.el.offsetWidth; p.el.classList.add('bump');
    } else {
      if (p && p.el) { try { p.el.remove(); } catch (e) {} }
      const def = LOOT_DEF[d.kind] || LOOT_DEF.coin;
      const el = document.createElement('div'); el.className = 'v105-lootpop'; el.style.setProperty('--lc', d.popCol || def.popCol || '#FFD43B');
      el.innerHTML = '<b></b>';
      el.querySelector('b').textContent = popText(d);
      layer.appendChild(el);
      p = V._pops[d.kind] = { el, val: d.n || 1, lastAt: now, ttl: now + 720, bump: 0.07 };
    }
  } catch (e) {}
}

function updateLoot(dt){
  const cs = combatState(); if (!cs) return;
  if (!LOOT.root || LOOT.holder !== cs.holder || LOOT.scene !== cs.holder.scene) return;
  const p = cs.p; const t = performance.now() / 1000;
  for (let i = LOOT.items.length - 1; i >= 0; i--) {
    const it = LOOT.items[i]; it.t += dt;
    if (it.state === 'fly') {
      it.vy -= 20 * dt; it.x += it.vx * dt; it.z += it.vz * dt; it.y += it.vy * dt;
      if (it.y <= 0) {
        it.y = 0;
        if (it.bounces < 2 && it.vy < -0.9) { it.vy = -it.vy * 0.42; it.vx *= 0.42; it.vz *= 0.42; it.bounces++; }
        else { it.state = 'settle'; it.t = 0; it.vx = it.vz = it.vy = 0; }
      }
    } else if (it.state === 'settle') {
      /* v110: d.hold(공룡 알 1.5s) — 전설 빛기둥을 한눈에 볼 수 있게 바닥에 머문 뒤 자석 흡입 */
      if (it.t > ((it.d && it.d.hold) || 0.14)) { if (canHome(it)) { it.state = 'home'; it.spd = 1.5; it.t = 0; } else { it.state = 'idle'; it.t = 0; it.life = 9; } }
    } else if (it.state === 'home') {
      const dx = p.x - it.x, dz = p.z - it.z; const d = Math.hypot(dx, dz) || 0.001;
      if (d < 0.72) { collectItem(it, cs); try { LOOT.root.remove(it.grp); disposeItem(it); } catch (e) {} LOOT.items.splice(i, 1); continue; }
      if (!canHome(it)) { it.state = 'idle'; it.t = 0; continue; }
      it.spd = Math.min(22, it.spd + 34 * dt);
      it.x += dx / d * Math.min(d, it.spd * dt); it.z += dz / d * Math.min(d, it.spd * dt);
      it.y += (0.42 - it.y) * Math.min(1, dt * 9);
    } else { /* idle */
      it.life -= dt;
      if (it.life <= 0) { it.fade = Math.max(0, it.fade - dt * 2.5); if (it.fade <= 0) { try { LOOT.root.remove(it.grp); disposeItem(it); } catch (e) {} LOOT.items.splice(i, 1); continue; } }
      else if (canHome(it)) { it.state = 'home'; it.spd = 1.5; }
      it.y = 0.10 + Math.sin(t * 2.6 + it.ph) * 0.045;
    }
    /* 반영 */
    it.grp.position.set(it.x, 0, it.z);
    const sy = it.state === 'fly' ? it.y : it.y;
    if (it.spr) { it.spr.position.y = (it.kind === 'dinoegg' ? 0.62 : 0.48) + sy; const sc = (it.kind === 'coin' ? 0.42 : (it.kind === 'dinoegg' ? 0.82 : 0.52)) * (1 + 0.05 * Math.sin(t * 4 + it.ph)); it.spr.scale.setScalar(sc); }
    if (it.glow) { it.glow.position.y = 0.2 + sy; }
    if (it.sh) { const k = clamp(1 - sy * 0.42, 0.4, 1); it.sh.scale.setScalar(k); it.shMat.opacity = it.rar.shadow * it.fade * (it.state === 'home' ? 1 : 1); }
    if (it.beam) {
      const on = it.state === 'settle' || it.state === 'idle' || (it.state === 'home' && it.t < 0.25);
      const a = on ? Math.min(1, it.t / (it.state === 'settle' ? 0.14 : 1)) * it.fade : Math.max(0, (it.beam.material.opacity / 0.34) - dt * 4) * it.fade;
      it.beam.material.opacity = (it.beamK || 0.34) * clamp(a, 0, 1) * (0.86 + 0.14 * Math.sin(t * 5 + it.ph));
      if (it.beamIn) it.beamIn.material.opacity = 0.30 * clamp(a, 0, 1);
    }
    if (it.state === 'idle' || it.state === 'settle') { if (it.glow) it.glow.material.opacity = (it.kind === 'coin' ? 0.34 : 0.55) * (it.glowK || 1) * it.fade; }
    if (it.fade < 1) { if (it.spr) it.spr.material.opacity = it.fade; if (it.glow) it.glow.material.opacity *= it.fade; }
  }
}

function updateLootPops(){
  const cs = combatState(); const now = performance.now();
  const layer = document.getElementById('v105LootPopLayer');
  const keys = Object.keys(V._pops);
  if (!keys.length) return;
  let idx = 0;
  for (const k of keys) {
    const p = V._pops[k]; if (!p || !p.el) continue;
    if (now > p.ttl) { try { p.el.remove(); } catch (e) {} delete V._pops[k]; continue; }
    let sx = window.innerWidth / 2, sy = window.innerHeight * 0.5;
    try {
      if (cs && cs.cam && THREE) {
        const v = V._v3 || (V._v3 = new THREE.Vector3());
        v.set(cs.p.x, 2.05, cs.p.z).project(cs.cam);
        sx = (v.x * 0.5 + 0.5) * window.innerWidth; sy = (-v.y * 0.5 + 0.5) * window.innerHeight;
      }
    } catch (e) {}
    sx = clamp(sx, 48, window.innerWidth - 48); sy = clamp(sy - 14 - idx * 26, 70, window.innerHeight * 0.62);
    if (p.bump > 0) p.bump -= 0.016;
    p.el.style.transform = 'translate(-50%,-50%) translate(' + sx.toFixed(0) + 'px,' + sy.toFixed(0) + 'px)';
    p.el.style.opacity = clamp((p.ttl - now) / 260, 0, 1).toFixed(2);
    p.el.classList.toggle('bump', p.bump > 0);
    idx++;
  }
}

/* ================================================================ 4) 채팅 3D 말풍선 + 미니 채팅 피드 */
const CHAT = { bubbles: [] };
V.chatActive = function(){ return CHAT.bubbles.length > 0; }; /* v106: 채팅 말풍선 활성 여부 — 요정 말풍선(✦ 강아지가 기다려!) 숨김 판정 */
function chatLayer(){ let l = document.getElementById('v105ChatLayer'); if (!l) { l = document.createElement('div'); l.id = 'v105ChatLayer'; l.setAttribute('aria-hidden', 'true'); document.body.appendChild(l); } return l; }
V.chatBubble = function(who, text, opt){
  opt = opt || {}; text = String(text == null ? '' : text).replace(/\s+/g, ' ').trim(); if (!text) return;
  try {
    if (D.app && D.app.mode !== 'field') return;            /* 3D 말풍선은 필드에서만 */
    if (worldBlocked()) return;                              /* v150(#44069): 모달·시트·미니게임 위로 말풍선이 뚫고 나오지 않는다 */
    const layer = chatLayer(); const id = opt.id || 'me';
    for (let i = CHAT.bubbles.length - 1; i >= 0; i--) if (CHAT.bubbles[i].id === id) { try { CHAT.bubbles[i].el.remove(); } catch (e) {} CHAT.bubbles.splice(i, 1); }
    const el = document.createElement('div'); el.className = 'v105-chatb';
    el.innerHTML = '<span class="v105-cb-name">' + esc(who || '') + '</span><span class="v105-cb-text">' + esc(text.slice(0, 120)) + '</span>';
    layer.appendChild(el);
    CHAT.bubbles.push({ id, el, x: opt.x, z: opt.z, y: opt.y || 2.3, t: 0, dur: opt.dur || 4.5, trackMe: !!opt.trackMe, peerId: opt.peerId || null });
    while (CHAT.bubbles.length > 4) { const old = CHAT.bubbles.shift(); try { old.el.remove(); } catch (e) {} }
    try { if (W.fairyHide) W.fairyHide(); } catch (e) {} /* v106: 채팅 말풍선이 뜨면 ✦ 강아지가 기다려! 즉시 숨김 */
  } catch (e) {}
};
/* v150(#44069): 모달·시트·미니게임·드로어가 열려 있으면 월드 말풍선을 그리지 않는다(JS 안전망 — CSS :has 규칙과 이중) */
function worldBlocked(){
  try {
    if (UI && UI.worldBubblesBlocked) return !!UI.worldBubblesBlocked();
    return !!document.querySelector('#arcadePlay.show, .v9-modal.open, .v9-modal[aria-hidden="false"], .sheet.open, .modal.open, #arenaUI.show, #creatorScr.open, #hudMenu.open, #chatDrawer.open');
  } catch (e) { return false; }
}
V.updateChatBubbles = function(dt){
  const list = CHAT.bubbles; if (!list.length) return;
  const Fd = W.field; const cam = Fd && Fd.cam; if (!cam) return;
  const MP = W.multiplayer; const Wd = window.innerWidth || 390, Hd = window.innerHeight || 844;
  const v = V._v3 || (V._v3 = new THREE.Vector3());
  const blocked = worldBlocked();
  const placed = []; /* v150: 프레임 내 배치된 말풍선 사각형 — AABB 로 겹침 0px²(간격 ≥ 6px) 분리 */
  const hideB = function(b){ try { b.el.style.opacity = '0'; b.el.style.visibility = 'hidden'; } catch (e) {} };
  for (let i = list.length - 1; i >= 0; i--) {
    const b = list[i]; b.t += dt;
    if (b.t >= b.dur) { try { b.el.remove(); } catch (e) {} list.splice(i, 1); continue; }
    if (blocked) { hideB(b); continue; }
    let x = b.x, z = b.z;
    if (b.trackMe && Fd && Fd.player) { x = Fd.player.x; z = Fd.player.z; }
    else if (b.peerId) {
      const pe = MP && MP.peers && MP.peers[b.peerId];
      if (!pe || pe.x == null) { hideB(b); continue; } /* 대상 이탈/제거 → 유령 말풍선 금지 */
      x = pe.x; z = pe.z;
    }
    if (x == null) { hideB(b); continue; }
    v.set(x, b.y, z).project(cam);
    const rx = (v.x * 0.5 + 0.5) * Wd, ry = (-v.y * 0.5 + 0.5) * Hd;
    /* v150: 카메라 뒤(z ≥ 1 또는 z ≤ -1) · 화면 밖(빈 공간) → 말풍선을 끄고 끌어오지 않는다 */
    if (!(v.z < 1 && v.z > -1) || !isFinite(rx) || !isFinite(ry) || rx < 2 || rx > Wd - 2 || ry < 2 || ry > Hd - 2) { hideB(b); continue; }
    let sx = clamp(rx, 86, Wd - 86), sy = clamp(ry, 74, Hd * 0.7);
    const bw = (b.el.offsetWidth || 110), bh = (b.el.offsetHeight || 40);
    const hw = bw / 2, hh = bh;
    /* v150: 말풍선끼리 겹치지 않게 위로 밀기(부족하면 아래로) — 6px 간격, 자리 없으면 숨김 */
    let ok = false;
    for (let pass = 0; pass < 6 && !ok; pass++) {
      let hit = null;
      for (let k = 0; k < placed.length; k++) {
        const o = placed[k];
        if (sx + hw > o.left - 6 && sx - hw < o.right + 6 && sy > o.top - 6 && sy - hh < o.bottom + 6) { hit = o; break; }
      }
      if (!hit) { ok = true; break; }
      sy = hit.top - 6;
      if (sy - hh < 26) sy = hit.bottom + 6 + hh;
      if (sy > Hd * 0.7 || sy - hh < 20) { ok = false; break; }
    }
    if (!ok) { hideB(b); continue; }
    placed.push({ left: sx - hw, right: sx + hw, top: sy - hh, bottom: sy });
    const pop = 1 + 0.14 * Math.sin(Math.min(1, b.t / 0.2) * Math.PI);
    const out = b.t > b.dur - 0.5 ? (b.dur - b.t) / 0.5 : 1;
    b.el.style.visibility = 'visible';
    b.el.style.transform = 'translate(-50%,-100%) translate(' + sx.toFixed(0) + 'px,' + sy.toFixed(0) + 'px) scale(' + (pop * out).toFixed(3) + ')';
    b.el.style.opacity = (Math.min(1, b.t / 0.12) * out).toFixed(2);
  }
};

function ensureFeed(){ let f = document.getElementById('v105MiniFeed'); if (!f) { f = document.createElement('div'); f.id = 'v105MiniFeed'; f.setAttribute('aria-hidden', 'true'); document.body.appendChild(f); } return f; }
/* v149 — 미니 피드(실시간 알림 토스트) 자동 배치.
   기본 위치는 좌측 버튼(#codexChip 아래 = anchor.bottom + 8px).
   상단 카드(#hudTL .v9-tl-col)가 펼쳐져 내려와 있으면 그 아래(카드 bottom + 8px)로 내려서
   '알림 …님이 공용 방에 들어왔어요!' 가 펼친 카드 5행(광장 N · M/8명 ↔ 코인·간식) 위를 덮지 않게 한다 (겹침 0px²).
   접힘(.chips-collapsed)일 때는 카드가 위에 있어 기존 위치 그대로.
   v150(#44069·v149-live-return-from-aqua.png): 아쿠아에서 광장으로 돌아오는 순간(#hudTL 이 display:none 이던 프레임)에는
   #codexChip/#chatBtn 사각형이 0×0 이라 anchor.bottom(0)+8 = 8px → 맨 위 좌측 모서리에 알림이 떠서 미니맵·칩을 덮었다.
   → 0크기 anchor 는 버리고, 보이는 HUD(#hudTL/#hudTR) 아래로 폴백. 아무것도 못 재면 숨겨 두고 다시 배치한다.
   → 그리고 #hudTL·#hudTR·#heroHud·토스트(#toastLayer .v9-toast/#fieldToast)·#fieldRaidBanner·FTUE 알약(#cplFtueBadge 등)과
     교차하면 그 아래로 내려(min-gap 8px) 접힘/펼침 × 레이드 on/off × FTUE on/off 전 조합 겹침 0px². */
V.feedPlace = function(box){
  try {
    box = box || document.getElementById('v105MiniFeed');
    if (!box || !box.children || !box.children.length) { V._feedPending = false; return null; }
    const btn = document.getElementById('chatBtn'); const cx = document.getElementById('codexChip');
    const rr = function(n){ try { return n && n.getBoundingClientRect ? n.getBoundingClientRect() : null; } catch (e) { return null; } };
    const vis = function(r){ return !!(r && r.width > 1 && r.height > 1 && isFinite(r.top) && isFinite(r.bottom)); };
    const cxr = rr(cx), btr = rr(btn);
    const anchor = vis(cxr) ? cxr : (vis(btr) ? btr : null);
    const left = 10;
    const anchorTop = function(anchor){ let top = Math.round(anchor.bottom + 8); return top; };
    let top = anchor ? anchorTop(anchor) : -1;
    const bc = document.body;
    const collapsed = !!(bc && bc.classList && bc.classList.contains('chips-collapsed'));
    const card = document.querySelector('#hudTL .v9-tl-col');
    const cr = rr(card);
    if (!collapsed && vis(cr) && cr.bottom + 8 > top) top = Math.ceil(cr.bottom) + 8;
    const tl = document.getElementById('hudTL'), tr = document.getElementById('hudTR');
    if (top < 0) {
      /* anchor 를 못 잴 때(숨김·전환 프레임)는 보이는 상단 HUD 아래로 — 0+8=8px 맨 위 좌측 금지 */
      let hb = 0;
      [tl, tr].forEach(function(n){ const r = rr(n); if (vis(r)) hb = Math.max(hb, Math.round(r.bottom)); });
      if (hb > 0) top = hb + 8;
    }
    if (top < 0) { box.style.left = '-999px'; V._feedPending = true; return null; }
    const vw = window.innerWidth || 390, hd = window.innerHeight || 844;
    const n = box.children.length || 1;
    /* 말줄임 CSS 한 줄 = 12px×1.2 + 패딩 8 = 22.4 · gap 4 · 최대 폭 58vw */
    const fw = Math.round(vw * 0.58);
    const fh = Math.round(n * 22.4 + Math.max(0, n - 1) * 4);
    const obs = [];
    [tl, tr, document.getElementById('heroHud'), document.getElementById('fieldRaidBanner'), document.getElementById('fieldToast')].forEach(function(el){
      if (!el) return;
      if (el.id === 'fieldRaidBanner' && el.classList && !el.classList.contains('on')) return;
      const r = rr(el); if (vis(r)) obs.push(r);
    });
    try {
      const toasts = document.querySelectorAll('#toastLayer .v9-toast');
      for (let i = 0; i < toasts.length; i++) { const r = rr(toasts[i]); if (vis(r) && !(toasts[i].classList && toasts[i].classList.contains('off'))) obs.push(r); }
      const ftue = document.querySelectorAll('#cplFtueBadge.on, #cplFtueToast.on, #cplFtueTip.on');
      for (let i = 0; i < ftue.length; i++) { const r = rr(ftue[i]); if (vis(r)) obs.push(r); }
    } catch (e) {}
    /* 겹치면 장애물 bottom + 8 로 내린다(최대 8회). 화면 밖으로 밀리면 이번엔 숨김 */
    for (let pass = 0; pass < 8; pass++) {
      const fb = { left: left, right: left + fw, top: top, bottom: top + fh };
      let push = 0;
      for (let i = 0; i < obs.length; i++) {
        const o = obs[i];
        if (fb.left < o.right + 8 && fb.right + 8 > o.left && fb.top < o.bottom + 8 && fb.bottom + 8 > o.top) {
          const p = Math.round(o.bottom) + 8; if (p > push) push = p;
        }
      }
      if (!push) break;
      top = push;
      if (top + fh > hd - 8) { top = -1; break; }
    }
    if (top < 0) { box.style.left = '-999px'; V._feedPending = true; return null; }
    box.style.left = left + 'px'; box.style.top = top + 'px';
    V._feedPending = false;
    return { left: left, top: top };
  } catch (e) { return null; }
};
V.chatFeed = function(who, text, me){
  try {
    /* v109: 미니게임 플레이 중(#arcadePlay.show — 매치-3·타일킹·아쿠아·서바이벌·러시)에는 상단 HUD(타이머·이동 수)와 겹치지 않도록
       떠 있는 피드를 띄우지 않고 채팅 기록에만 남긴다 (타이머·이동 수와 0px 겹침) */
    if (document.querySelector('#arcadePlay.show') || document.querySelector('.v9-modal.open, .v9-modal[aria-hidden="false"]')) { /* v114(#57835): 모달(도감 등) 열림 중에도 떠 있는 피드 숨김 — 채팅 기록에만 남긴다(공용 방 입장 알림이 도감 눈금을 가리던 문제 완치) */
      try {
        if (Array.isArray(UI._chat)) {
          UI._chat.push({ who: who || '알림', text: String(text || '').slice(0, 120), sys: !who || who === '알림' });
          if (UI._chat.length > 60) UI._chat.shift();
        }
      } catch (e2) {}
      const oldBox = document.getElementById('v105MiniFeed'); if (oldBox) { try { oldBox.innerHTML = ''; oldBox.style.left = '-999px'; } catch (e3) {} }
      return;
    }
    const box = ensureFeed();
    const row = document.createElement('div'); row.className = 'v105-feed-row' + (me ? ' me' : '');
    row.innerHTML = '<b>' + esc(who || '') + '</b><span>' + esc(String(text || '').slice(0, 60)) + '</span>';
    box.appendChild(row);
    while (box.children.length > 3) { try { box.firstElementChild.remove(); } catch (e) {} }
    V.feedPlace(box); /* v149: 펼친 상단 카드가 있으면 카드 아래로 — 카드 5행 덮음 0px² */
    setTimeout(() => { try { row.classList.add('out'); } catch (e) {} }, 4500);
    setTimeout(() => { try { row.remove(); if (!box.children.length) box.style.left = '-999px'; } catch (e) {} }, 5050);
  } catch (e) {}
};
/* v149: 카드 접기/펼치기 · 화면 회전/리사이즈로 카드 높이가 바뀌면 떠 있는 알림 토스트도 즉시 재배치 */
try {
  document.addEventListener('click', function (e) {
    try {
      const t = e.target && e.target.closest ? e.target.closest('#chipsToggle, #infoRail .v9-railbtn') : null;
      if (t) setTimeout(function () { try { V.feedPlace(); } catch (e2) {} }, 90);
    } catch (e2) {}
  }, true);
  window.addEventListener('resize', function () { try { V.feedPlace(); } catch (e2) {} });
  window.addEventListener('orientationchange', function () { setTimeout(function () { try { V.feedPlace(); } catch (e2) {} }, 160); });
  /* v150: HUD 가 늦게 보이거나(미니게임 복귀) 배너·토스트·FTUE가 바뀌면 떠 있는 알림을 0.35s 안에 재배치 */
  setInterval(function () {
    try {
      const f = document.getElementById('v105MiniFeed');
      if (!f) return;
      if (V._feedPending || (f.children && f.children.length)) V.feedPlace(f);
    } catch (e2) {}
  }, 350);
} catch (e) {}

/* 내가 보낸 채팅 — 즉시 에코 */
try {
  if (UI.arcade && UI.arcade.sendChat) {
    const _send = UI.arcade.sendChat;
    UI.arcade.sendChat = function(text){
      const r = _send.apply(this, arguments);
      try { if (r) { const nm = (D.playerName && D.playerName()) || '나'; V.chatBubble(nm, text, { id: 'me', trackMe: true }); V.chatFeed(nm, text, true); } } catch (e) {}
      return r;
    };
  }
} catch (e) {}
/* 친구 채팅 수신 — 친구 머리 위 말풍선 + 피드 */
try {
  const MP = W.multiplayer;
  if (MP && MP._onData) {
    const _od = MP._onData;
    MP._onData = function(id, d){
      const r = _od.apply(this, arguments);
      try {
        if (d && d.t === 'c') {
          const p = (MP.peers && MP.peers[id]) || {};
          const nm = p.disp || p.name || '친구';
          V.chatBubble(nm, d.text, { id: 'peer:' + id, peerId: id, x: p.x, z: p.z, y: 2.3 });
          V.chatFeed(nm, d.text, false);
        }
      } catch (e) {}
      return r;
    };
  }
} catch (e) {}

/* ---------------- 같은 Wi-Fi NAT 헤어피닝/AP 격리 해결 — 무료 공개 TURN 릴레이 + restartIce() ---------------- */
try {
  const MP = W.multiplayer;
  if (MP) {
    MP._ice = function(){
      return {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:stun2.l.google.com:19302' },
          { urls: 'stun:stun3.l.google.com:19302' }, { urls: 'stun:stun.twilio.com:3478' }, { urls: 'stun:freestun.net:3478' },
          /* PeerJS 공식 공개 TURN (PeerJS 클라우드 시그널링과 같은 인프라) */
          { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
          /* freestun.net 공개 TURN (UDP/TCP/TLS) */
          { urls: 'turn:freestun.net:3478', username: 'free', credential: 'free' },
          { urls: 'turn:freestun.net:3479', username: 'free', credential: 'free' },
          { urls: 'turns:freestun.net:5350', username: 'free', credential: 'free' }
        ],
        iceCandidatePoolSize: 4
      };
    };
    function watchIce(conn){
      if (!conn || conn.__v105ice) return; conn.__v105ice = true;
      let tries = 0;
      const onState = (pc) => () => {
        const st = pc.iceConnectionState; try { conn.__v105iceState = st; } catch (e) {}
        if ((st === 'failed' || st === 'disconnected') && tries < 3) {
          tries++;
          try { if (pc.restartIce) pc.restartIce(); else if (pc.createOffer) pc.createOffer({ iceRestart: true }).then(o => pc.setLocalDescription(o)).catch(() => {}); } catch (e) {}
        }
      };
      const bind = () => {
        const pc = conn.peerConnection; if (!pc || pc.__v105bound) return !!(pc && pc.__v105bound);
        pc.__v105bound = true;
        try { pc.addEventListener('iceconnectionstatechange', onState(pc)); } catch (e) {}
        try { onState(pc)(); } catch (e) {}
        return true;
      };
      if (!bind()) { let n = 0; const iv = setInterval(() => { n++; if (bind() || n > 60) clearInterval(iv); }, 500); }
    }
    if (MP._attach) {
      const _attach = MP._attach;
      MP._attach = function(conn, isHost){ const r = _attach.apply(this, arguments); try { watchIce(conn); } catch (e) {} return r; };
    }
    V.iceInfo = function(){ try { return (MP.conns || []).map(c => ({ open: !!c.open, state: c.__v105iceState || (c.peerConnection && c.peerConnection.iceConnectionState) || null })); } catch (e) { return []; } };
  }
} catch (e) {}

/* ================================================================ 5) 프레임 틱 (UI.updateEmotes 뒤에 붙는다) */
let _hudT = 0, _charmFxT = 0;
V.tick = function(dt){
  dt = Math.min(0.06, dt || 0.016);
  if (V._potCd > 0) V._potCd = Math.max(0, V._potCd - dt);
  if (V._snackCd > 0) V._snackCd = Math.max(0, V._snackCd - dt);
  if (V._mpCd > 0) V._mpCd = Math.max(0, V._mpCd - dt);
  /* v142: MP 자연 회복 — 필드·던전에서 초당 MP_REGEN */
  try { if (D.app && (D.app.mode === 'field' || D.app.mode === 'dungeon')) { const m = V.mp(); if (m < V.maxMp()) V.setMp(m + V.MP_REGEN * dt); } } catch (e) {}
  if (V.charmT > 0) {
    V.charmT = Math.max(0, V.charmT - dt);
    _charmFxT -= dt;
    if (_charmFxT <= 0) {
      _charmFxT = 0.55;
      const cs = combatState();
      if (cs && cs.fx) { try { cs.fx.ring(cs.p.x, cs.p.z, { color: 0xFFE066, r0: 0.55, r1: 1.15, life: 0.42, opacity: 0.75 }); } catch (e) {} }
    }
    if (V.charmT <= 0) toast('수호 부적 효과가 끝났어요', 'info');
  }
  updateLoot(dt);
  updateLootPops();
  try { V.updateChatBubbles(dt); } catch (e) {}
  _hudT -= dt;
  if (_hudT <= 0) { _hudT = 0.12; V.refreshQuickBar(); try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {} }
};
try {
  const _ue = UI.updateEmotes;
  if (_ue) UI.updateEmotes = function(dt){
    const r = _ue.apply(this, arguments);
    try { V.tick(dt || 0.016); } catch (e) { if (!V._tickWarn) { V._tickWarn = 1; try { console.warn('[v105 tick]', e); } catch (er) {} } }
    return r;
  };
} catch (e) {}

/* ================================================================ 6) 부팅/모드 진입 훅 */
function init(){
  try { buildQuickBar(); } catch (e) {}
  try {
    const h = D.game.hero || (D.game.hero = {});
    const btn = $('#btnSkill'); if (btn) { const sk = V.equipped(h.cls || 'knight'); btn.setAttribute('aria-label', sk.ko + ' · 길게 눌러 스킬 교체'); btn.title = sk.ko; }
  } catch (e) {}
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
setTimeout(init, 1500);

/* 모드 전환 시: 퀵바/말풍선/드랍 정리 */
try {
  const _setModeLog = setInterval(() => {
    const mode = D.app && D.app.mode;
    if (V._mode !== mode) {
      const prev = V._mode; V._mode = mode;
      if (prev && prev !== mode) {
        for (const b of CHAT.bubbles) { try { b.el.remove(); } catch (e) {} } CHAT.bubbles.length = 0;
      }
      if (mode === 'field' || mode === 'dungeon') { try { V.refreshQuickBar(); } catch (e) {} }
    }
  }, 250);
  V._modeIv = _setModeLog;
} catch (e) {}

/* 상태 노출 (검증/QA) */
V.state = function(){
  const cs = combatState();
  return {
    mode: D.app && D.app.mode,
    potions: V.potions(), charms: V.charms(), snacks: V.snacks(), potCd: +V._potCd.toFixed(2), charmT: +V.charmT.toFixed(1),
    skill: (() => { try { const h = D.game.hero || {}; return V.equipped(h.cls || 'knight'); } catch (e) { return null; } })(),
    loot: LOOT.items.map(it => ({ kind: it.kind, n: it.d.n, state: it.state, x: +it.x.toFixed(2), y: +it.y.toFixed(2), z: +it.z.toFixed(2), beam: it.beam ? it.beam.material.opacity : 0, home: it.state === 'home' })),
    bubbles: CHAT.bubbles.map(b => ({ id: b.id, text: (b.el.querySelector('.v105-cb-text') || {}).textContent, t: +b.t.toFixed(2), op: b.el.style.opacity })),
    feed: Array.from(document.querySelectorAll('#v105MiniFeed .v105-feed-row')).map(e => e.textContent),
    feedPlace: (() => { const f = document.getElementById('v105MiniFeed'); return f ? { left: f.style.left, top: f.style.top } : null; })(),
    hero: cs ? { hp: Math.round(cs.p.hp), maxHp: Math.round(cs.p.maxHp), x: +cs.p.x.toFixed(2), z: +cs.p.z.toFixed(2) } : null
  };
};
try { window.FANTASY = window.FANTASY || {}; window.FANTASY.api = window.FANTASY.api || {}; window.FANTASY.api.v105 = V.state; } catch (e) {}
setTimeout(() => { try { if (window.FANTASY && window.FANTASY.api) window.FANTASY.api.v105 = V.state; } catch (e) {} }, 0);
window.addEventListener('DOMContentLoaded', () => { try { if (window.FANTASY && window.FANTASY.api) window.FANTASY.api.v105 = V.state; } catch (e) {} });

})(window.CPL);

;

/* ─── [3/10] petland-wss-mp.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v10.6 — ?v=117
   petland-wss-mp.js — 전 기기(PC · 안드로이드 · 아이폰 Safari · 같은 Wi-Fi · 5G/LTE) 8인 실시간 멀티 중계 어댑터
   · 공개 WSS(MQTT 3.1.1 over WebSocket) 브로커로 바로 연결 — NAT/헤어피닝/TURN/호스트 폰 절전 끊김 0
   · 외부 CDN·라이브러리 0 : 브라우저 내장 WebSocket + 자체 MQTT 3.1.1 바이너리 코덱(CONNECT/SUBSCRIBE/PUBLISH/PING/DISCONNECT)
   · 기존 W.multiplayer 객체를 그 자리에서(in-place) 업그레이드 → petland-v105.js 의 _onData/chatBubble 래퍼,
     petland-v106-games.js 의 아쿠아 친구 대전(AQR), petland-v92.js 이름 검사, petland-life.js broadcast 모두 그대로 호환
   · 공용 방 cpl-v1/pub/1 (최대 8명) 자동 입장 → 8명 초과 감지 시 pub/2 · pub/3 … 자동 분산(최대 id 1명만 이동 = 결정적)
   · 수동 방 코드 cpl-v1/room/<code> (방 만들기 · 코드 참가) 유지
   · 상태 10Hz(이동 중) / 1Hz(하트비트) : {t:'s', id, name, cls, lead, x, z, f, wt, dc, ts, mid}
   · 하루 낮/밤(wt=D.game.time · dc=일차) 공유 — 활성 피어 중 가장 낮은 peerId 가 기준(결정적)
   · 채팅 {t:'c', id, name, text} → 기존 chatAdd + v105 3D 머리 위 말풍선 + 미니 피드
   · 12초 무응답 고스트 자동 정리 · 끊기면 즉시 재연결 · visibilitychange/online(아이폰 Safari 탭 복귀) 즉시 복구
   · v112: 원격 아바타·물고기 위치를 속도 보간으로 부드럽게 따라감(대폭 이탈 시만 스냅) · 끊김 재연결 1s→2s→4s→8s→max 10s 지수 백오프 + 배지 '재연결 중…' · 복구 즉시 '공용 N번 · M/8명' 갱신
   · v112: 정지 시 상태 송신 1Hz→0.5Hz(이동 10Hz 유지, 아쿠아 물고기도 정지 시 0.5Hz) · 방 이동(pub/1→aqua/1, aqua/1→aqua/2 등) 시 이전 방 피어 0ms 즉시 정리
   · 브로커 순서(?v=117): Coreflux 443(primary) → Shiftr 443 → EMQX 8084 → HiveMQ 8884 — 전 기기가 같은 1순위 브로커에서 만난다
   · 레인(LANES) 여러 개를 동시에 구독하는 확장도 지원 — 받은 메시지는 mid 로 중복 제거(de-dupe)
   · v129: 절전 복귀 재연결 보강(performance.now 가 잠든 시간을 건너뛰는 기기에서도 Date.now 벽시계로 stale 판정 → 즉시 재연결) ·
           악성 패킷 방어(JSON reviver 로 __proto__/constructor/prototype 키 제거 · 배열/과대 문자열 · 과대 MQTT 패킷·버퍼 상한 ·
           NaN/Infinity/±초과 좌표 클램프 · 미션/클래스 문자열 화이트리스트 · seen 맵 상한)
   · window.CPL_WSS_MP.status() 로 실시간 상태 노출, #mpStatus · #v103PubPill 배지 "광장 N · M/8명" (v148: 라이브 점 + 1줄 정렬)
   ※ index.html 한 줄 추가로 활성화 : <script src="js/petland-wss-mp.js?v=174"></script> (petland-v105.js 뒤)
*/
(function(){
'use strict';
var D = window.CPL; if (!D) return;
var W = D.W, UI = D.UI;
var MP = W && W.multiplayer; if (!MP) return;
if (MP._wssUpgraded) return; MP._wssUpgraded = true;

/* ================================================================ 설정 */
var CFG = {
  PREFIX: 'cpl-v1',
  MAX_ROOM: 8,
  GHOST_MS: 12000,          /* 12초 무응답 → 고스트 정리 */
  STATE_EVERY_MS: 100,      /* 이동 중 10Hz */
  HEARTBEAT_MS: 2000,       /* 정지 중 0.5Hz (v112: 1Hz → 0.5Hz 페이로드 다이어트) */
  TICK_MS: 100,
  /* v112: 원격 위치 보간·텔레포트 방지 */
  SNAP_DIST: 8,             /* 광장 아바타: 현재 보간 위치에서 이 거리(m) 넘게 이탈하면 그때만 스냅 */
  INTERP_RATE: 14,          /* 광장 아바타 위치 추종 계수(1/s) */
  INTERP_LEAD_MS: 250,      /* 마지막 수신 속도로 앞을 내다보는 최대 시간(ms) */
  PEER_MAX_SPEED: 24,       /* 광장 아바타 속도 추정 상한(m/s) — 이상치 차단 */
  AQUA_SNAP_DIST: 900,      /* 아쿠아 물고기(8400×4800): 이 px 넘게 이탈하면 그때만 스냅 */
  AQUA_INTERP_RATE: 16,     /* 아쿠아 물고기 위치 추종 계수(1/s) */
  AQUA_LEAD_MS: 300,        /* 아쿠아 속도 외삽 상한(ms) */
  AQUA_MAX_SPEED: 1200,     /* 아쿠아 물고기 속도 상한(px/s) — 이상치 차단 */
  /* v112: 브로커 끊김 지수 백오프 재연결 — 1s → 2s → 4s → 8s → max 10s */
  RECONNECT_BASE_MS: 1000,
  RECONNECT_MAX_MS: 10000,
  /* v129: 비정상/악성 패킷 상한 */
  MAX_MSG_CHARS: 4096,      /* 수신 JSON 문자열 상한 */
  MAX_PACKET: 32768,        /* MQTT 패킷 본문 상한 */
  MAX_BUF: 262144,          /* 링크 수신 버퍼 상한 */
  COORD_LIMIT: 2000,        /* 광장 좌표 허용 범위(±m) — 초과 시 클램프 */
  AQUA_MAX_X: 20000,        /* 아쿠아 좌표 상한(18000×10000 + 여유) */
  AQUA_MAX_Y: 12000,
  KEEPALIVE_S: 30,          /* MQTT keepalive(초) */
  PING_EVERY_MS: 20000,     /* keepalive ping 주기 */
  DEAD_MS: 55000,           /* 이 시간 동안 아무 패킷도 없으면 죽은 링크로 판정 */
  CONNECT_TIMEOUT_MS: 6000, /* 후보 브로커 1개당 연결 제한(느린 5G 첫 TLS 대비) */
  RTT_EVERY_MS: 4000,       /* 왕복 지연 측정 주기 */
  MAX_PUB: 24,              /* 공용 방 최대 번호 */
  /* v106: 모든 기기(PC·안드로이드·아이폰·와이파이·회사망)가 서로 다른 브로커로 갈라지지 않도록
     443 포트 실검증 브로커 iot.coreflux.cloud 를 1순위로 올리고, 실패 시에만 다음 후보로 내려간다.
     순서: Coreflux 443(primary) → Shiftr 443 → EMQX 8084 → HiveMQ 8884.
     ※ 레인(LANES)은 배열이라 여러 레인을 동시에 구독할 수도 있다(받은 메시지는 mid 로 중복 제거). */
  LANES: [
    { id: 'main', label: 'Coreflux 443 → Shiftr 443 → EMQX 8084 → HiveMQ 8884', list: [
      { url: 'wss://iot.coreflux.cloud:443/mqtt' },
      { url: 'wss://public.cloud.shiftr.io/mqtt', user: 'public', pass: 'public' },
      { url: 'wss://broker.emqx.io:8084/mqtt' },
      { url: 'wss://broker.hivemq.com:8884/mqtt' }
    ]}
  ]
};
/* 테스트/운영 오버라이드 : window.CPL_WSS_MP_CFG = { LANES:[...] } 를 스크립트 앞에 두면 반영 */
try { var OV = window.CPL_WSS_MP_CFG; if (OV && typeof OV === 'object') { Object.keys(OV).forEach(function(k){ CFG[k] = OV[k]; }); } } catch (e) {}

var TE = new TextEncoder(), TD = new TextDecoder();
var TAU = Math.PI * 2;
var nowMs = function(){ return (window.performance && performance.now) ? performance.now() : Date.now(); };
var $ = function(s){ try { return document.querySelector(s); } catch (e) { return null; } };
var esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
/* v129: 수신 JSON 안전 파싱 — 프로토타입 오염 키 제거 · 과대 문자열/배열 거부 */
function safeReviver(k, v){ if (k === '__proto__' || k === 'constructor' || k === 'prototype') return undefined; return v; }
function parseMsg(text){
  if (typeof text !== 'string' || !text || text.length > CFG.MAX_MSG_CHARS) return null;
  try { var o = JSON.parse(text, safeReviver); return (o && typeof o === 'object' && !Array.isArray(o)) ? o : null; } catch (e) { return null; }
}
function clamp(v, lo, hi){ return v < lo ? lo : (v > hi ? hi : v); }

/* ================================================================ 0) 내 정체성 · 방 상태 */
var myId = 'p' + Math.random().toString(36).slice(2, 9);
/* v116(감사 3 A4): 피어 id 형식 검증 + null-proto 피어 맵으로 __proto__ 오염 차단 */
var PEER_ID_RE = /^[a-z0-9_-]{1,32}$/i;
function validPeerId(id){ return typeof id === 'string' && PEER_ID_RE.test(id) && id !== '__proto__' && id !== 'prototype' && id !== 'constructor'; }
var seq = 0;
var started = false;
var room = { mode: 'none', idx: 0, code: '' };   /* none | pub | room */
var seenMid = new Map();                          /* 레인 간 중복 메시지 제거 */
var lastX = 0, lastZ = 6, lastF = 0;              /* 마지막으로 알려진 필드 위치(비필드 모드에서도 유지) */
var sentX = NaN, sentZ = NaN, sentF = NaN, sentSig = '';
var lastStateAt = 0, lastSyncAt = 0, lastOverflowAt = 0, lastUiAt = 0, lastRttAt = 0;
var autoTimer = null;
var timeLeader = myId;
var timeSnaps = 0;
var noticeQueue = [];

function myName(){
  try { var n = D.playerName ? D.playerName() : ''; return String(n || '친구').slice(0, 10); } catch (e) { return '친구'; }
}
function cleanName(raw){
  var s = String(raw == null ? '' : raw);
  try { if (D.cleanPlayerName) s = D.cleanPlayerName(s, false); } catch (e) {}
  s = s.replace(/[<>"'`\\\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 10);
  return s || '친구';
}
function dayOf(g){
  try {
    if (g && g.daily && typeof g.daily.day === 'number') return g.daily.day | 0;
    if (g && typeof g.dayCount === 'number') return g.dayCount | 0;
  } catch (e) {}
  return 1;
}
function currentTopic(){
  if (room.mode === 'pub') return CFG.PREFIX + '/pub/' + room.idx;
  if (room.mode === 'room') return CFG.PREFIX + '/room/' + room.code;
  return null;
}

/* ================================================================ 1) MQTT 3.1.1 over WebSocket — 미니 바이너리 코덱 */
function merge(a, b){
  if (!a || !a.length) return b;
  if (!b || !b.length) return a;
  var o = new Uint8Array(a.length + b.length); o.set(a, 0); o.set(b, a.length); return o;
}
function encVar(n){ var o = []; do { var d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; o.push(d); } while (n > 0); return o; }
function encStr(s){ var b = TE.encode(String(s)); return merge(new Uint8Array([(b.length >> 8) & 255, b.length & 255]), b); }
function pkt(first, parts){
  var len = 0, i; for (i = 0; i < parts.length; i++) len += parts[i].length;
  var rl = encVar(len); var o = new Uint8Array(1 + rl.length + len); o[0] = first;
  var off = 1; for (i = 0; i < rl.length; i++) o[off++] = rl[i];
  for (i = 0; i < parts.length; i++) { o.set(parts[i], off); off += parts[i].length; }
  return o;
}
function buildConnect(clientId, broker, keepalive){
  var flags = 0x02; /* clean session */
  var parts = [encStr('MQTT'), new Uint8Array([4, 0, (keepalive >> 8) & 255, keepalive & 255]), encStr(clientId)];
  if (broker && broker.user) { flags |= 0x80; parts.push(encStr(broker.user)); }
  if (broker && broker.pass) { flags |= 0x40; parts.push(encStr(broker.pass)); }
  parts[1][1] = flags;
  return pkt(0x10, parts);
}

function Link(broker, clientId, laneId){
  this.broker = broker; this.clientId = clientId; this.laneId = laneId;
  this.ws = null; this.ready = false; this.buf = new Uint8Array(0); this.pid = 1;
  this.subs = Object.create(null); this.onMsg = null; this.onDown = null; this.onUp = null;
  this.t0 = 0; this.connMs = 0; this.lastRx = 0; this.lastRxWall = 0; this.rtt = null; this.rxCount = 0;
  this.closedByUs = false; this.pingTimer = null; this.rxBytes = 0; this.txCount = 0;
  this.lastErr = '';
}
Link.prototype._send = function(bytes){
  if (!this.ws || this.ws.readyState !== 1) return false;
  try { this.ws.send(bytes); this.txCount++; return true; } catch (e) { return false; }
};
Link.prototype.connect = function(timeoutMs){
  var self = this;
  return new Promise(function(resolve, reject){
    var settled = false;
    var to = setTimeout(function(){ if (settled) return; settled = true; self.lastErr = 'timeout'; self._kill(); reject(new Error('timeout')); }, timeoutMs || CFG.CONNECT_TIMEOUT_MS);
    function ok(){ if (settled) return; settled = true; clearTimeout(to); resolve(); }
    function bad(err){ if (settled) return; settled = true; clearTimeout(to); self.lastErr = String((err && err.message) || err || 'error').slice(0, 48); self._kill(); reject(err instanceof Error ? err : new Error('connect')); }
    self._fail = bad;
    try {
      if (!window.WebSocket) return bad(new Error('no-websocket'));
      var ws = new WebSocket(self.broker.url, 'mqtt');
      self.ws = ws; self.t0 = nowMs(); self.closedByUs = false;
      try { ws.binaryType = 'arraybuffer'; } catch (e) {}
      ws.onopen = function(){
        if (self.ws !== ws) return;
        self._send(buildConnect(self.clientId, self.broker, CFG.KEEPALIVE_S));
      };
      ws.onmessage = function(ev){ if (self.ws !== ws) return; try { self._feed(ev.data); } catch (e) { self.lastErr = 'feed:' + String(e).slice(0, 40); } };
      ws.onerror = function(){ if (self.ws !== ws) return; self.lastErr = self.lastErr || 'ws-error'; if (!self.ready) bad(new Error('ws-error')); else self._down('ws-error'); };
      ws.onclose = function(ev){ if (self.ws !== ws) return; if (!self.ready) bad(new Error('ws-close' + (ev && ev.code ? ':' + ev.code : ''))); else self._down('ws-close'); };
      self._ok = ok;
    } catch (e) { bad(e); }
  });
};
Link.prototype._kill = function(){
  this.ready = false;
  if (this.pingTimer) { clearInterval(this.pingTimer); this.pingTimer = null; }
  var ws = this.ws; this.ws = null;
  if (ws) { try { ws.onopen = ws.onmessage = ws.onerror = ws.onclose = null; } catch (e) {} try { ws.close(); } catch (e) {} }
};
Link.prototype._down = function(why){
  if (this.closedByUs) return;
  this._kill();
  try { if (this.onDown) this.onDown(why || 'down'); } catch (e) {}
};
Link.prototype.close = function(){
  this.closedByUs = true;
  try { if (this.ready) this._send(new Uint8Array([0xE0, 0x00])); } catch (e) {}
  this._kill();
};
Link.prototype._startPing = function(){
  var self = this;
  if (this.pingTimer) clearInterval(this.pingTimer);
  this.pingTimer = setInterval(function(){
    if (!self.ready || !self.ws) return;
    self.pingSentAt = nowMs();
    self._send(new Uint8Array([0xC0, 0x00]));
  }, CFG.PING_EVERY_MS);
};
Link.prototype.pingNow = function(){ if (this.ready) { this.pingSentAt = nowMs(); this._send(new Uint8Array([0xC0, 0x00])); } };
Link.prototype._feed = function(data){
  var chunk;
  if (data instanceof ArrayBuffer) chunk = new Uint8Array(data);
  else if (data && data.buffer instanceof ArrayBuffer) chunk = new Uint8Array(data.buffer, data.byteOffset || 0, data.byteLength || data.length);
  else if (typeof data === 'string') chunk = TE.encode(data);
  else return;
  this.buf = merge(this.buf, chunk);
  if (this.buf.length > CFG.MAX_BUF) { this.buf = new Uint8Array(0); return; } /* v129: 비정상 대용량 스트림 폐기 */
  while (this.buf.length >= 2) {
    var first = this.buf[0], type = first >> 4;
    var mult = 1, len = 0, i = 1, okLen = false;
    while (i < this.buf.length && i <= 5) {
      var b = this.buf[i++]; len += (b & 127) * mult; mult *= 128;
      if ((b & 128) === 0) { okLen = true; break; }
    }
    if (!okLen) { if (i > 5) { this.buf = new Uint8Array(0); } return; }
    if (len > CFG.MAX_PACKET) { this.buf = new Uint8Array(0); return; } /* v129: 과대 선언 길이 패킷 폐기 */
    var total = i + len;
    if (this.buf.length < total) return;
    var body = this.buf.slice(i, total);
    this.buf = this.buf.slice(total);
    this._dispatch(type, first, body);
  }
};
Link.prototype._dispatch = function(type, first, body){
  var now = nowMs();
  if (type === 2) { /* CONNACK */
    var rc = body.length > 1 ? body[1] : 1;
    if (rc === 0) {
      this.ready = true; this.lastRx = now; this.lastRxWall = Date.now(); this.connMs = Math.round(now - this.t0);
      for (var t in this.subs) this._sendSub(t);
      this._startPing();
      try { if (this._ok) this._ok(); } catch (e) {}
    } else {
      this.lastErr = 'connack-' + rc;
      try { if (this._fail) this._fail(new Error('connack-' + rc)); } catch (e) {}
    }
    return;
  }
  if (type === 3) { /* PUBLISH */
    this.lastRx = now; this.lastRxWall = Date.now(); this.rxCount++; this.rxBytes += body.length;
    if (body.length < 2) return;
    var qos = (first >> 1) & 3;
    var tlen = (body[0] << 8) | body[1];
    if (body.length < 2 + tlen) return; /* v129: 잘린 PUBLISH 무시 */
    var topic = TD.decode(body.subarray(2, 2 + tlen));
    var off = 2 + tlen;
    if (qos > 0) { if (body.length < off + 2) return; var pid = (body[off] << 8) | body[off + 1]; off += 2; if (qos === 1) this._send(new Uint8Array([0x40, 0x02, (pid >> 8) & 255, pid & 255])); }
    var payload = TD.decode(body.subarray(off));
    if (payload.length > CFG.MAX_MSG_CHARS) return; /* v129: 과대 문자열 무시 */
    try { if (this.onMsg) this.onMsg(topic, payload); } catch (e) {}
    return;
  }
  if (type === 13) { /* PINGRESP */
    this.lastRx = now; this.lastRxWall = Date.now();
    if (this.pingSentAt) { this.rtt = Math.max(0, Math.round(now - this.pingSentAt)); this.pingSentAt = 0; }
    return;
  }
  /* SUBACK(9)·UNSUBACK(11)·PUBACK(4) 등은 조용히 무시 */
};
Link.prototype.subscribe = function(topic){
  if (!topic) return; this.subs[topic] = 1;
  if (this.ready) this._sendSub(topic);
};
Link.prototype._sendSub = function(topic){
  var pid = this.pid = (this.pid % 60000) + 1;
  this._send(pkt(0x82, [new Uint8Array([(pid >> 8) & 255, pid & 255]), encStr(topic), new Uint8Array([0])]));
};
Link.prototype.unsubscribe = function(topic){
  if (!topic) return; delete this.subs[topic];
  if (!this.ready) return;
  var pid = this.pid = (this.pid % 60000) + 1;
  this._send(pkt(0xA2, [new Uint8Array([(pid >> 8) & 255, pid & 255]), encStr(topic)]));
};
Link.prototype.publish = function(topic, text){
  if (!this.ready) return false;
  return this._send(pkt(0x30, [encStr(topic), TE.encode(String(text))]));
};

/* ================================================================ 2) 레인(브로커 묶음) 관리 — 장애 시 자동 후보 전환·재연결 */
var lanes = [];
function initLanes(){
  if (lanes.length) return;
  cfglanes(CFG.LANES);
}
function cfglanes(defs){
  (defs || []).forEach(function(def){
    lanes.push({ id: def.id, def: def, label: def.label || def.id, link: null, state: 'idle', url: null, fails: 0, retryT: null, retryAt: 0, retryInMs: 0, rtt: null, msgs: 0, reconnects: 0, everUp: false, lastErr: '', gen: 0, lastUpAt: 0, goodIdx: -1 });
  });
}
function laneClientId(lane){ return ('cpl' + myId + '-' + lane.id).slice(0, 23); }
function backoffDelay(fails){
  var n = Math.max(0, (fails | 0) - 1);
  return Math.min(CFG.RECONNECT_MAX_MS, Math.round(CFG.RECONNECT_BASE_MS * Math.pow(2, Math.min(n, 10))));
}

function laneConnect(lane, immediate){
  if (MP.available === false) { lane.state = 'idle'; return; } /* v116(감사 3 A4-3): WebSocket 미지원이면 영구 재시도 루프 차단 */
  if (lane.state === 'connecting' || lane.state === 'online') return;
  if (lane.retryT) { clearTimeout(lane.retryT); lane.retryT = null; }
  if (immediate) lane.fails = 0;
  var g = ++lane.gen;
  lane.state = 'connecting'; lane.lastErr = ''; lane.retryAt = 0; lane.retryInMs = 0;
  var order = (lane.def.list || []).slice().map(function(c, i){ return { c: c, i: i }; });
  if (lane.goodIdx > 0 && order[lane.goodIdx]) { var gg = order.splice(lane.goodIdx, 1)[0]; order.unshift(gg); } /* 지난번 성공한 후보를 먼저 */
  var k = 0;
  refreshUI();
  (function next(){
    if (lane.gen !== g) return;
    if (k >= order.length) {
      lane.state = 'waiting'; lane.fails++;
      var delay = backoffDelay(lane.fails);          /* v112: 1s → 2s → 4s → 8s → max 10s */
      lane.retryInMs = delay; lane.retryAt = nowMs() + delay;
      lane.retryT = setTimeout(function(){ lane.retryT = null; lane.retryAt = 0; laneConnect(lane); }, delay);
      refreshUI();
      return;
    }
    var it = order[k++];
    var cand = it.c;
    var link = new Link(cand, laneClientId(lane), lane.id);
    link.onMsg = function(topic, text){ onInbound(lane, topic, text); };
    link.onDown = function(why){ onLaneDown(lane, link, why); };
    link.onUp = function(){};
    var t0 = nowMs();
    link.connect(CFG.CONNECT_TIMEOUT_MS).then(function(){
      if (lane.gen !== g) { try { link.close(); } catch (e) {} return; }
      lane.link = link; lane.url = cand.url; lane.goodIdx = it.i; lane.state = 'online'; lane.fails = 0; lane.lastErr = ''; lane.retryAt = 0; lane.retryInMs = 0;
      lane.rtt = link.connMs; lane.lastUpAt = nowMs();
      if (lane.everUp) lane.reconnects++; lane.everUp = true;
      var topic = currentTopic();
      if (topic) link.subscribe(topic);
      if (AQUA.on && AQUA.topic) link.subscribe(AQUA.topic);      /* v107: 아쿠아 전용 방 */
      if (SCORE.topic) link.subscribe(SCORE.topic);               /* v107: 오락실 점수 피드 */
      link.pingNow();
      onLaneUp(lane, link, Math.round(nowMs() - t0));
    }).catch(function(err){
      lane.lastErr = link.lastErr || String((err && err.message) || err || 'error').slice(0, 40);
      try { link.close(); } catch (e) {}
      if (lane.gen === g) next();
    });
  })();
}
function onLaneUp(lane, link, ms){
  if (room.mode !== 'none') {
    try { _pub({ t: 'hi', id: myId, name: myName(), ts: Date.now() }, lane.id); } catch (e) {}
    try { publishState(true); } catch (e) {}
    try { _pub({ t: 'p', id: myId, a: Date.now() }, lane.id); } catch (e) {}
  }
  /* v107: 다시 연결되면 아쿠아 방·점수 피드에도 즉시 hello */
  if (AQUA.on && AQUA.topic) {
    try { _pubTopic(AQUA.topic, { t: 'ah', id: myId, name: myName(), ts: Date.now() }); } catch (e) {}
    try { aquaPublish(); } catch (e) {}
  }
  if (SCORE.topic) { try { scorePublish(SCORE.myScore, SCORE.myBest, true); } catch (e) {} }
  refreshUI();
}
function onLaneDown(lane, link, why){
  if (lane.link !== link) return;
  lane.link = null;
  if (lane.state === 'online') { lane.state = 'waiting'; lane.fails = 1; }
  if (lane.gen > 0) lane.gen++;   /* 진행 중 connect 무효화 */
  if (lane.retryT) clearTimeout(lane.retryT);
  /* v112: 끊김 재시도도 1s → 2s → 4s → 8s → max 10s 지수 백오프 */
  var delay = backoffDelay(lane.fails || 1);
  lane.retryInMs = delay; lane.retryAt = nowMs() + delay;
  lane.retryT = setTimeout(function(){ lane.retryT = null; lane.retryAt = 0; laneConnect(lane); }, delay);
  refreshUI();                    /* 끊긴 즉시 배지 '재연결 중…' (복구 시 onLaneUp → refreshUI 로 원복) */
}
function lanesOnline(){ var n = 0; for (var i = 0; i < lanes.length; i++) if (lanes[i].state === 'online') n++; return n; }
function pingLanes(force){
  var now = nowMs();
  for (var i = 0; i < lanes.length; i++) {
    var l = lanes[i];
    if (l.state === 'online' && l.link) {
      if (l.link.ready) {
        /* v116(감사 3 A3): tick 에서 매 틱 불러도 실제 ping/에코 발행은 RTT_EVERY_MS 주기로 스로틀(트래픽 폭주 방지).
           죽은 링크 판정은 매 호출마다 즉시 수행한다. */
        if (force || !l.lastPingAt || now - l.lastPingAt >= CFG.RTT_EVERY_MS) { l.lastPingAt = now; l.link.pingNow(); _pub({ t: 'p', id: myId, a: Date.now() }, l.id); }
      }
      else if (now - (l.link.lastRx || 0) > CFG.DEAD_MS || (Date.now() - (l.link.lastRxWall || 0) > CFG.DEAD_MS)) { try { l.link._down('stale'); } catch (e) {} }
    }
  }
}

/* ================================================================ 3) 피어(다른 모험가) 관리 */
function uniqueDisp(p){
  try {
    var others = [myName()];
    for (var k in MP.peers) { var q = MP.peers[k]; if (q && q !== p) others.push(q.disp || q.name); }
    if (D.ensureUniqueName) return D.ensureUniqueName(p.name, others);
  } catch (e) {}
  return p.name;
}
function makeConn(id){
  return {
    peer: id, open: true,
    send: function(obj){ try { if (obj && typeof obj === 'object') { var o = {}; for (var k in obj) o[k] = obj[k]; if (!o.id) o.id = myId; if (!o.name) o.name = myName(); _pub(o); } } catch (e) {} },
    close: function(){}
  };
}
function syncConns(){
  var ids = Object.keys(MP.peers), arr = [];
  for (var i = 0; i < ids.length; i++) { var p = MP.peers[ids[i]]; if (!p) continue; if (!p._conn) p._conn = makeConn(ids[i]); arr.push(p._conn); }
  MP.conns = arr;
}
function ensurePeer(id, name){
  if (!validPeerId(id)) return null; /* v116(감사 3 A4): 잘못된 id 는 피어 생성 자체를 거부 */
  var p = MP.peers[id];
  if (p) {
    if (name) { var nm = cleanName(name); if (nm !== p.name) { p.name = nm; p.disp = uniqueDisp(p); } }
    return p;
  }
  p = MP.peers[id] = {
    id: id, name: cleanName(name), disp: '', cls: 'knight', lead: 'dog',
    x: undefined, z: undefined, tx: null, tz: null, vx: 0, vz: 0, vAt: 0, stepAt: 0, snaps: 0,
    f: 0, wt: undefined, wtAt: 0, dc: undefined,
    last: nowMs(), joinedAt: nowMs(), model: null, _conn: null, via: {}
  };
  p.disp = uniqueDisp(p);
  p._conn = makeConn(id);
  syncConns();
  return p;
}
function removePeer(id){
  var p = MP.peers[id]; if (!p) return;
  if (p.model) { try { if (W.field && W.field.scene) W.field.scene.remove(p.model.group); } catch (e) {} p.model = null; }
  delete MP.peers[id];
  syncConns();
}
function clearPeers(){
  for (var id in MP.peers) { try { removePeer(id); } catch (e) {} }
  MP.peers = Object.create(null); MP.conns = [];
}
function pruneGhosts(now){
  var removed = 0;
  for (var id in MP.peers) {
    var p = MP.peers[id]; if (!p) continue;
    if (now - (p.last || 0) > CFG.GHOST_MS) { removePeer(id); removed++; }
  }
  if (removed) refreshUI();
}
function activeIds(now){
  var out = [];
  for (var id in MP.peers) { var p = MP.peers[id]; if (p && now - (p.last || 0) <= CFG.GHOST_MS) out.push(id); }
  return out;
}
function updatePeerFromState(id, d){
  var isNew = !MP.peers[id];
  var p = ensurePeer(id, d.name); if (!p) return;
  if (typeof d.name === 'string' && d.name) { var nm = cleanName(d.name); if (nm !== p.name) { p.name = nm; p.disp = uniqueDisp(p); } }
  if (typeof d.cls === 'string' && /^[a-z0-9_-]{1,20}$/i.test(d.cls)) p.cls = d.cls;
  if (typeof d.lead === 'string' && /^[a-z0-9_-]{1,20}$/i.test(d.lead)) p.lead = d.lead;
  var now = nowMs();
  if (typeof d.x === 'number' && isFinite(d.x) && typeof d.z === 'number' && isFinite(d.z)) {
    /* v112: 위치는 목표(p.tx/p.tz)로만 저장하고, 실제 표시 위치(p.x/p.z)는 MP.update 가 속도 보간으로 따라간다 */
    var nx = Math.round(clamp(d.x, -CFG.COORD_LIMIT, CFG.COORD_LIMIT) * 100) / 100, nz = Math.round(clamp(d.z, -CFG.COORD_LIMIT, CFG.COORD_LIMIT) * 100) / 100;
    if (p.tx == null) {                       /* 첫 샘플: 바로 그 자리에 세운다 */
      p.x = p.tx = nx; p.z = p.tz = nz; p.vx = 0; p.vz = 0; p.vAt = now; p.stepAt = now;
    } else {
      var jump = Math.sqrt((nx - p.x) * (nx - p.x) + (nz - p.z) * (nz - p.z));
      if (jump > CFG.SNAP_DIST) {             /* 대폭 이탈(리스폰·순간이동·긴 단절)만 즉시 스냅 */
        p.x = p.tx = nx; p.z = p.tz = nz; p.vx = 0; p.vz = 0; p.snaps = (p.snaps || 0) + 1;
      } else {
        var gap = now - (p.vAt || now);
        if (gap > 8) {                        /* 수신 간격으로 속도 추정(이상치 상한) */
          var ivx = (nx - p.tx) * 1000 / gap, ivz = (nz - p.tz) * 1000 / gap;
          var sp = Math.sqrt(ivx * ivx + ivz * ivz);
          if (sp > CFG.PEER_MAX_SPEED && sp > 0) { var kk = CFG.PEER_MAX_SPEED / sp; ivx *= kk; ivz *= kk; }
          p.vx = (p.vx || 0) + (ivx - (p.vx || 0)) * 0.55;
          p.vz = (p.vz || 0) + (ivz - (p.vz || 0)) * 0.55;
        }
        p.tx = nx; p.tz = nz;
      }
      p.vAt = now;
    }
  } else {
    if (typeof d.x === 'number' && isFinite(d.x)) { p.x = Math.round(clamp(d.x, -CFG.COORD_LIMIT, CFG.COORD_LIMIT) * 100) / 100; p.tx = p.x; }
    if (typeof d.z === 'number' && isFinite(d.z)) { p.z = Math.round(clamp(d.z, -CFG.COORD_LIMIT, CFG.COORD_LIMIT) * 100) / 100; p.tz = p.z; }
  }
  if (typeof d.f === 'number' && isFinite(d.f)) p.f = clamp(d.f, -100000, 100000);
  if (typeof d.wt === 'number' && isFinite(d.wt)) { p.wt = clamp(d.wt, 0, 1); p.wtAt = now; }
  if (typeof d.dc === 'number' && isFinite(d.dc)) p.dc = clamp(Math.floor(d.dc), 1, 100000);
  p.last = now;
  if (isNew) { notice(p.disp + '님이 공용 방에 들어왔어요!'); refreshUI(); }
}
function stepPeer(p, dt, now){
  if (!p || p.tx == null || p.x == null) return;
  var age = Math.max(0, (now - (p.vAt || now)) / 1000);
  var lead = Math.min(age, CFG.INTERP_LEAD_MS / 1000);
  var gx = p.tx + (p.vx || 0) * lead, gz = p.tz + (p.vz || 0) * lead;
  var dx = gx - p.x, dz = gz - p.z;
  var dist = Math.sqrt(dx * dx + dz * dz);
  if (dist > CFG.SNAP_DIST) {                 /* 목표가 현재 위치에서 너무 멀면 그때만 스냅 */
    p.x = gx; p.z = gz; p.snaps = (p.snaps || 0) + 1;
  } else {
    var k = 1 - Math.exp(-CFG.INTERP_RATE * dt);
    p.x += dx * k; p.z += dz * k;
    if (dist < 0.01) { p.x = gx; p.z = gz; }
    if (age > 0.35) {                         /* 수신이 끊기면 속도 외삽을 서서히 감속 */
      var dk = Math.exp(-8 * dt); p.vx = (p.vx || 0) * dk; p.vz = (p.vz || 0) * dk;
    }
  }
  p.stepAt = now;
}

/* ================================================================ 4) 송신 : 상태·채팅·이모트·기타 */
function _pub(obj, laneIdOnly){
  var topic = currentTopic(); if (!topic) return false;
  if (!obj.mid) obj.mid = myId + '-' + (++seq);
  var text;
  try { text = JSON.stringify(obj); } catch (e) { return false; }
  var ok = false;
  for (var i = 0; i < lanes.length; i++) {
    var l = lanes[i]; if (laneIdOnly && l.id !== laneIdOnly) continue;
    if (l.state === 'online' && l.link) { try { if (l.link.publish(topic, text)) ok = true; } catch (e) {} }
  }
  return ok;
}
function _pubTo(topic, obj){
  if (!topic) return false;
  if (!obj.mid) obj.mid = myId + '-' + (++seq);
  var text; try { text = JSON.stringify(obj); } catch (e) { return false; }
  for (var i = 0; i < lanes.length; i++) { var l = lanes[i]; if (l.state === 'online' && l.link) { try { l.link.publish(topic, text); } catch (e) {} } }
  return true;
}
function publishState(force){
  var topic = currentTopic(); if (!topic) return false;
  var now = nowMs();
  var g = D.game || {};
  var ax = lastX, az = lastZ, af = lastF, inField = false;
  try { if (D.app && D.app.mode === 'field' && W.field && W.field.player) { var pl = W.field.player; ax = +pl.x || 0; az = +pl.z || 0; af = +pl.facing || 0; inField = true; } } catch (e) {}
  if (inField) { lastX = ax; lastZ = az; lastF = af; }
  var wt = (typeof g.time === 'number') ? g.time : 0.3;
  var dc = dayOf(g);
  var nm = myName();
  var cls = (g.hero && g.hero.cls) || 'knight';
  var lead = 'dog'; try { var ld = D.leader && D.leader(); if (ld && ld.key) lead = ld.key; } catch (e) {}
  var sig = nm + '|' + cls + '|' + lead + '|' + dc;
  var moved = Math.abs(ax - sentX) > 0.04 || Math.abs(az - sentZ) > 0.04 || Math.abs(af - sentF) > 0.04;
  var sigCh = sig !== sentSig;
  var heartDue = now - lastStateAt >= CFG.HEARTBEAT_MS;
  if (!force && !inField && !sigCh && !heartDue) return false;
  if (!force && inField && !moved && !sigCh && !heartDue) return false;
  if (!force && inField && now - lastStateAt < CFG.STATE_EVERY_MS) return false;
  sentX = ax; sentZ = az; sentF = af; sentSig = sig; lastStateAt = now;
  if (typeof g.dayCount !== 'number') { try { g.dayCount = dc; } catch (e) {} }
  return _pub({ t: 's', id: myId, name: nm, cls: cls, lead: lead, x: Math.round(ax * 100) / 100, z: Math.round(az * 100) / 100, f: Math.round(af * 100) / 100, wt: Math.round(wt * 10000) / 10000, dc: dc, ts: Date.now() });
}

/* ================================================================ 5) 수신 — 레인 중복 제거 후 라우팅 */
function onInbound(lane, topic, text){
  /* v107: 아쿠아 전용 방(cpl-v1/aqua/N) · 오락실 점수 피드(cpl-v1/score/<game>) — 광장 로비와 완전히 분리된 토픽 */
  if (topic !== currentTopic()) {
    if (AQUA.on && AQUA.topic && topic === AQUA.topic) { onAquaInbound(lane, text); return; }
    if (typeof topic === 'string' && topic.indexOf(CFG.PREFIX + '/score/') === 0) { onScoreInbound(lane, topic, text); return; }
    return;
  }
  lane.msgs++; lane.link && (lane.link.lastRx = nowMs());
  var d = parseMsg(text); if (!d) return;
  var t = d.t;
  if (t === 'p') { /* 왕복 지연 측정 에코(내가 보낸 것) */
    if (d.id === myId && typeof d.a === 'number' && isFinite(d.a)) {
      var r = Math.max(0, Date.now() - d.a);
      lane.rtt = r; if (lane.link) lane.link.rtt = r;
    }
    return;
  }
  var id = String(d.id == null ? '' : d.id);
  if (!validPeerId(id) || id === myId) return; /* v116(감사 3 A4): id 형식 검증(/^[a-z0-9_-]{1,32}$/i) */
  var midRaw = d.mid;
  var mid = (typeof midRaw === 'string' && midRaw.length > 0 && midRaw.length <= 80)
    ? midRaw
    : (String(t).slice(0, 8) + ':' + id + ':' + (typeof d.ts === 'number' && isFinite(d.ts) ? d.ts : ''));
  if (seenMid.has(mid)) return;
  seenMid.set(mid, Date.now());
  if (seenMid.size > 4000) { var n = 0; for (var k of seenMid.keys()) { seenMid.delete(k); if (++n > 2000) break; } }

  if (t === 's') { updatePeerFromState(id, d); return; }
  if (t === 'c') {
    var pc = ensurePeer(id, d.name); if (!pc) return; pc.last = nowMs();
    var txt = typeof d.text === 'string' ? d.text.slice(0, 120) : '';
    if (!txt) return;
    try { if (typeof MP._onData === 'function') MP._onData(id, { t: 'c', id: id, name: pc.name, text: txt }); } catch (e) {}
    return;
  }
  if (t === 'e') {
    var pe = ensurePeer(id, d.name); if (!pe) return; pe.last = nowMs();
    try { if (typeof MP._onData === 'function') MP._onData(id, { t: 'e', id: id, kind: String(d.kind || '').slice(0, 24) }); } catch (e) {}
    return;
  }
  if (t === 'aq') {
    var pa = ensurePeer(id, d.name); if (!pa) return; pa.last = nowMs();
    try { if (typeof MP._onData === 'function') MP._onData(id, d); } catch (e) {}
    return;
  }
  if (t === 'hi') {
    var isNew = !MP.peers[id];
    var ph = ensurePeer(id, d.name); if (!ph) return; ph.last = nowMs();
    if (isNew) { notice(ph.disp + '님이 공용 방에 들어왔어요!'); refreshUI(); }
    publishState(true); /* 새 친구에게 내 위치 즉시 */
    return;
  }
  if (t === 'bye') { removePeer(id); refreshUI(); return; }
  if (t === 'pubq' || t === 'puba' || t === 'full') return; /* 옛 PeerJS 신호는 무시 */
  /* 그 밖의 커스텀 메시지(예: 생활 {t:'list'})는 기존 체인으로 넘긴다 */
  try { if (typeof MP._onData === 'function') MP._onData(id, d); } catch (e) {}
}

/* ================================================================ 6) 방 입장/이동/분산 */
function notice(text){
  try { var V = D.V105; if (V && V.chatFeed) { V.chatFeed('알림', text, false); return; } } catch (e) {}
  try { if (UI.toast) UI.toast(text, 'good'); } catch (e) {}
}
function clearAutoTimer(){ if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; } }

function setRoom(next){
  if (AQUA.on) { try { aquaLeave(); } catch (e) {} }   /* v112: pub ↔ aqua 방 전환 시 이전 방 피어 0ms 즉시 정리 */
  var old = currentTopic();
  var nextMode = next.mode, nextIdx = next.idx || 0, nextCode = next.code || '';
  room.mode = nextMode; room.idx = nextIdx; room.code = nextCode;
  var t = currentTopic();
  if (old && old !== t) { try { _pubTo(old, { t: 'bye', id: myId, name: myName(), ts: Date.now() }); } catch (e) {} }
  for (var i = 0; i < lanes.length; i++) {
    var l = lanes[i], lk = l.link;
    if (lk && lk.ready) { if (old && old !== t) lk.unsubscribe(old); if (t && t !== old) lk.subscribe(t); }
  }
  clearPeers();
  seenMid.clear();
  MP.code = room.mode === 'pub' ? ('PUB' + room.idx) : (room.mode === 'room' ? room.code : null);
  MP.status = room.mode === 'none' ? 'solo' : 'joined';
  MP.hosting = false;
  MP.err = null;
  if (MP.auto) { MP.auto.busy = false; if (room.mode === 'pub') MP.auto.idx = room.idx; MP.auto.errType = ''; }
  sentX = NaN; sentZ = NaN; sentF = NaN; sentSig = ''; lastStateAt = 0; lastOverflowAt = 0;
  timeLeader = myId;
  if (t) {
    try { _pub({ t: 'hi', id: myId, name: myName(), ts: Date.now() }); } catch (e) {}
    try { publishState(true); } catch (e) {}
    try { for (var j = 0; j < lanes.length; j++) { var L = lanes[j]; if (L.state === 'online' && L.link) _pub({ t: 'p', id: myId, a: Date.now() }, L.id); } } catch (e) {}
  }
  refreshUI();
}
function joinPub(idx){
  idx = Math.max(1, Math.min(CFG.MAX_PUB, idx | 0 || 1));
  var changed = room.mode !== 'pub' || room.idx !== idx;
  setRoom({ mode: 'pub', idx: idx });
  if (changed) notice('공용 ' + idx + '번 방에 자동 입장했어요! (최대 ' + CFG.MAX_ROOM + '명)');
  return { ok: true, room: idx };
}
function checkOverflow(now){
  if (room.mode !== 'pub') return;
  var ids = activeIds(now);
  if (ids.length < CFG.MAX_ROOM) return;          /* 다른 모험가가 8명 이상 = 정원 8명 초과 */
  ids.push(myId); ids.sort();
  if (ids[ids.length - 1] !== myId) return;        /* 결정적 분산: 9명 중 가장 큰 peerId 1명만 다음 방으로 */
  if (room.idx >= CFG.MAX_PUB) return;
  joinPub(room.idx + 1);  /* joinPub 알림이 '공용 N번 방에 자동 입장했어요!' 로 한 번만 표시된다 */
}

/* ================================================================ 7) 하루 낮/밤(wt) · 일차(dc) 동기화 — 가장 낮은 peerId 가 기준 */
function pickLeader(now){
  /* 활성 피어 중 wt(하루 시각)를 가진 가장 낮은 peerId — 결정적 기준(나 포함). wt 없는 피어는 기준에서 제외 */
  var min = myId;
  for (var id in MP.peers) { var p = MP.peers[id]; if (!p) continue; if (now - (p.last || 0) > CFG.GHOST_MS) continue; if (typeof p.wt !== 'number') continue; if (id < min) min = id; }
  return min;
}
function syncTime(now){
  var g = D.game; if (!g) return;
  var leader = pickLeader(now); timeLeader = leader;
  if (leader === myId) { try { if (typeof g.dayCount !== 'number') g.dayCount = dayOf(g); } catch (e) {} return; }
  var p = MP.peers[leader]; if (!p || typeof p.wt !== 'number') return;
  var target = ((p.wt + ((now - (p.wtAt || now)) / 1000) / 720) % 1 + 1) % 1;
  if (typeof g.time === 'number') {
    var d = target - g.time; if (d > 0.5) d -= 1; if (d < -0.5) d += 1;
    if (Math.abs(d) > 0.04) { g.time = target; timeSnaps++; }
    else if (Math.abs(d) > 0.0003) g.time = (((g.time + d * 0.3) % 1) + 1) % 1;
  }
  if (typeof p.dc === 'number') {
    try { if (g.daily && g.daily.day !== p.dc) g.daily.day = p.dc; g.dayCount = dayOf(g); } catch (e) {}
  }
}

/* ================================================================ 8) 메인 틱(100ms) · 프레임 보간(MP.update) */
function tick(){
  var now = nowMs();
  if (!started) return;
  /* v116(감사 3 A3): iOS bfcache 복귀 후 레인이 살아 있는지 매 틱 점검(누락 ping·죽은 링크 정리) */
  try { pingLanes(); } catch (e) {}
  try { tickChannels(now); } catch (e) {}   /* v107: 아쿠아 방·점수 피드 (광장 로비와 독립) */
  pruneGhosts(now);
  if (room.mode === 'none') { if (now - lastUiAt > 900) { lastUiAt = now; refreshUI(); } return; }
  publishState(false);
  if (now - lastSyncAt >= 150) { lastSyncAt = now; syncTime(now); }
  if (now - lastOverflowAt >= 1000) { lastOverflowAt = now; try { checkOverflow(now); } catch (e) {} }
  if (now - lastRttAt >= CFG.RTT_EVERY_MS) {
    lastRttAt = now;
    for (var i = 0; i < lanes.length; i++) { var l = lanes[i]; if (l.state === 'online' && l.link && l.link.ready) _pub({ t: 'p', id: myId, a: Date.now() }, l.id); }
  }
  if (now - lastUiAt >= 450) { lastUiAt = now; refreshUI(); }
}
function modelCleanupGuard(){
  /* 필드 씬이 다시 만들어졌을 때 사라진 모델 참조 정리 */
  try { if (W.field && W.field.scene) { for (var id in MP.peers) { var p = MP.peers[id]; if (p && p.model && p.model.group && !p.model.group.parent) p.model = null; } } } catch (e) {}
}
MP.update = function(dt){
  if (!MP.conns || !MP.conns.length) return;
  dt = (dt > 0 && dt < 0.2) ? dt : 0.016;
  var inField = false; try { inField = !!(D.app && D.app.mode === 'field' && W.field); } catch (e) {}
  var now = nowMs();
  modelCleanupGuard();
  for (var id in MP.peers) {
    var p = MP.peers[id]; if (!p) continue;
    stepPeer(p, dt, now);                    /* v112: 원격 아바타 속도 보간(순간이동 대신 부드럽게) */
    if (!p.model && inField && W.makeClassHero) {
      try {
        p.model = W.makeClassHero(p.cls || 'knight', {});
        if (p.model && p.model.group && W.field.scene) { W.field.scene.add(p.model.group); if (p.x != null && p.z != null) p.model.group.position.set(p.x, 0, p.z); }
      } catch (e) { p.model = null; }
    }
    if (p.model && p.model.group && p.x != null && p.z != null) {
      var grp = p.model.group;
      /* v112: 원격이 대폭 이탈(스냅)한 경우 씬 모델도 그 자리로 바로 — 일반 이동만 부드럽게 추종 */
      if (Math.abs(p.x - grp.position.x) > CFG.SNAP_DIST || Math.abs(p.z - grp.position.z) > CFG.SNAP_DIST) {
        grp.position.x = p.x; grp.position.z = p.z;
      } else {
        grp.position.x += (p.x - grp.position.x) * Math.min(1, dt * 16);
        grp.position.z += (p.z - grp.position.z) * Math.min(1, dt * 16);
      }
      grp.position.y = 0;
      var d = (p.f || 0) - grp.rotation.y; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
      grp.rotation.y += d * Math.min(1, dt * 10);
      try { if (p.model.play) p.model.play('Running_A', 1); if (p.model.update) p.model.update(dt); } catch (e) {}
    }
  }
};

/* ================================================================ 9) 배지 · UI 갱신 */
var pillEl = null;
function ensurePill(){
  if (pillEl && pillEl.isConnected) return pillEl;
  var el = document.getElementById('v103PubPill');
  if (!el) {
    /* v103PubPill 이 마크업에 없으면 직접 만든다 — 좌상단 zone 칩 줄을 밀어내지 않도록 tl-col 의 자체 한 줄로 */
    var col = $('#hudTL .v9-tl-col') || $('#hudTL');
    if (!col) return null;
    el = document.createElement('span');
    el.id = 'v103PubPill'; el.className = 'v9-zone glass v103-pub-pill';
    el.setAttribute('role', 'status');
    el.style.cssText = 'font-family:Jua,"여기어때 잘난체",sans-serif;align-self:flex-start;line-height:1.15;white-space:nowrap;display:none;cursor:pointer;';
    el.addEventListener('click', function(){ try { if (UI.arcade && UI.arcade.openMP) UI.arcade.openMP(); } catch (e) {} });
    var row = col.querySelector('.v9-chiprow');
    if (row && row.parentNode === col) col.insertBefore(el, row.nextSibling); else col.appendChild(el);
  }
  pillEl = el; return el;
}
var _subtitleFixed = false;
function refreshUI(){
  try {
    var now = nowMs();
    var ids = activeIds(now);
    var inRoom = room.mode !== 'none';
    var total = inRoom ? (ids.length + 1) : 0;
    var online = lanesOnline();
    var offline = inRoom && started && online === 0;
    var txt;
    /* v112: 브로커가 끊긴 동안 배지를 '재연결 중…'으로 명확히 — 복구되면 onLaneUp → refreshUI 로 즉시 '광장 N · M/8명' 원복 */
    /* v118(#59170): 펼침 카드 1행(코인·간식과 같은 행)에 말줄임 없이 들어가는 짧은 표기 */
    /* v148(#65750): '공용 1번 · 2/8' → 누구나 바로 읽히게 '광장 1 · 2/8명' (초록 라이브 점 + 좌우 1줄 수평 중앙 정렬) */
    if (offline) txt = room.mode === 'pub' ? ('광장 ' + room.idx + ' · 재연결…') : ('방 ' + room.code + ' · 재연결…');
    else if (room.mode === 'pub') txt = '광장 ' + room.idx + ' · ' + total + '/' + CFG.MAX_ROOM + '명';
    else if (room.mode === 'room') txt = '방 ' + room.code + ' · ' + total + '/' + CFG.MAX_ROOM + '명';
    else if (online === 0 && started) txt = '재연결 중… — 혼자 가능';
    else txt = '혼자 플레이 중';

    var st = $('#mpStatus');
    if (st && st.textContent !== txt) st.textContent = txt;
    var rc = $('#mpRoomCode'); if (rc) { var rct = (inRoom && MP.code) ? MP.code : '—'; if (rc.textContent !== rct) rc.textContent = rct; }
    var cnt = $('#mpPeerCount'); if (cnt) { var ct = total + ' / ' + CFG.MAX_ROOM; if (cnt.textContent !== ct) cnt.textContent = ct; }

    var pill = ensurePill();
    if (pill) {
      if (inRoom) {
        if (pill.textContent !== txt) pill.textContent = txt;
        var pl = txt + ' 접속 중 · 누르면 멀티 메뉴';
        if (pill.getAttribute('aria-label') !== pl) { pill.setAttribute('aria-label', pl); pill.title = '같은 광장에 접속 중인 모험가 (최대 ' + CFG.MAX_ROOM + '명) — 누르면 멀티 메뉴'; }
        if (pill.style.display === 'none') pill.style.display = '';
      } else if (pill.style.display !== 'none') { pill.style.display = 'none'; }
    }
    if (!_subtitleFixed) {
      var sub = $('#mpModal .sheet-title span'); if (sub) { sub.textContent = 'WSS 실시간 중계 · 최대 ' + CFG.MAX_ROOM + '명'; _subtitleFixed = true; }
      var tip = $('#mpModal .mp-tip'); if (tip) tip.textContent = 'WSS(443/8084) 중계라 같은 Wi-Fi·5G·아이폰에서도 바로 연결돼요! 공용 방은 자동 입장되고, 방 코드로 친구끼리 따로 모일 수도 있어요.';
    }
    var hd = document.getElementById('mpModal');
    if (hd && hd.classList.contains('open')) { /* modal 열릴 때만 추가 비용 없음 */ }
  } catch (e) {}
}

/* ================================================================ 10) 공개 API — 기존 W.multiplayer 메서드를 그 자리에서 교체 */
MP.MAX = CFG.MAX_ROOM;
MP.auto = MP.auto || { on: false, idx: 1, busy: false, timer: null, gen: 0, errType: '' };
MP.init = function(){ MP.available = !!(window.WebSocket && TE); return MP.available; };
MP._autoClear = function(){ clearAutoTimer(); if (MP.auto && MP.auto.timer) { try { clearTimeout(MP.auto.timer); } catch (e) {} MP.auto.timer = null; } };
MP._autoRetry = function(delay, idx){
  if (MP.available === false) return; /* v116(감사 3 A4-3): 미지원 환경에서는 자동 재시도 예약 안 함 */
  if (!MP.auto || !MP.auto.on || MP._autoHold) return;
  MP._autoClear();
  var g = MP.auto.gen;
  autoTimer = setTimeout(function(){ autoTimer = null; if (MP.auto && MP.auto.on && !MP._autoHold && g === MP.auto.gen) joinPub(idx == null ? 1 : idx); }, Math.max(60, delay || 600));
};
MP._autoReset = function(){ /* WSS 어댑터에서는 PeerJS 정리 불필요 */ };
MP._autoOnConnClose = function(){};
MP._autoProbe = function(idx){ joinPub(idx == null ? 1 : idx); };
MP._autoHost = function(idx){ joinPub(idx == null ? 1 : idx); };
MP.autoStart = function(){
  MP.init();
  if (!MP.available) { MP.status = 'unavailable'; MP.err = 'WebSocket 미지원 브라우저'; refreshUI(); return; }
  MP.auto.on = true; MP._autoHold = false;
  ensureStarted();
  if (room.mode === 'none') joinPub(MP.auto.idx || 1);
};
MP.autoStop = function(){
  if (MP.auto) { MP.auto.on = false; MP.auto.gen++; MP.auto.busy = false; }
  MP._autoClear();
  if (AQUA.on) { try { aquaLeave(); } catch (e) {} }   /* v112: 방 전환 시 아쿠아 피어 0ms 정리 */
  if (room.mode !== 'none') setRoom({ mode: 'none' });
  refreshUI();
};
MP.host = function(){
  MP.init();
  if (!MP.available) { MP.status = 'unavailable'; MP.err = 'WebSocket 미지원 브라우저'; refreshUI(); return { ok: false, reason: 'unavailable' }; }
  MP._autoHold = true; if (MP.auto) { MP.auto.gen++; MP.auto.busy = false; } MP._autoClear();
  ensureStarted();
  var code = MP._mkCode();
  setRoom({ mode: 'room', code: code });
  MP.hosting = true; refreshUI();
  notice(code + ' 방을 열었어요! (최대 ' + CFG.MAX_ROOM + '명)');
  return { ok: true, code: code };
};
MP.join = function(code){
  code = String(code || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{4,6}$/.test(code)) return { ok: false, reason: 'code' };
  MP.init();
  if (!MP.available) { MP.status = 'unavailable'; refreshUI(); return { ok: false, reason: 'unavailable' }; }
  MP._autoHold = true; if (MP.auto) { MP.auto.gen++; MP.auto.busy = false; } MP._autoClear();
  ensureStarted();
  setRoom({ mode: 'room', code: code });
  notice(code + ' 방에 입장했어요!');
  return { ok: true, code: code };
};
MP.reset = function(){
  MP._autoClear();
  if (AQUA.on) { try { aquaLeave(); } catch (e) {} }   /* v112: 광장 solo 상태여도 아쿠아 방에 있으면 피어 0ms 정리 */
  if (room.mode !== 'none') setRoom({ mode: 'none' });
  MP.code = null; MP.status = 'solo'; MP.hosting = false; MP.err = null;
  refreshUI();
};
MP.send = function(text){
  text = String(text == null ? '' : text).trim().slice(0, 120); if (!text) return false;
  return _pub({ t: 'c', id: myId, name: myName(), text: text });
};
MP.emote = function(kind){
  kind = String(kind || '').slice(0, 24);
  _pub({ t: 'e', id: myId, name: myName(), kind: kind });
  try { if (D.app && D.app.mode === 'field' && W.field && UI.emoteAt) { var p = W.field.player; UI.emoteAt(kind, p.x, 2.0, p.z, W.field.cam, 1.5); } } catch (e) {}
  return true;
};
MP.remoteEmote = function(id, kind){
  var p = MP.peers[id]; if (!p) return;
  try { if (UI.emoteAt && W.field) UI.emoteAt(kind, p.x, 2.0, p.z, W.field.cam, 1.5); } catch (e) {}
};
MP.broadcast = function(obj){
  if (!obj || typeof obj !== 'object') return false;
  var o = {}; for (var k in obj) o[k] = obj[k];
  if (o.id == null) o.id = myId; if (o.name == null) o.name = myName();
  return _pub(o);
};
MP._sendTo = function(conn, data){
  if (!data || typeof data !== 'object') return;
  try { if (conn && typeof conn.send === 'function') { conn.send(data); return; } } catch (e) {}
  MP.broadcast(data);
};
MP._attach = function(){ /* WSS 어댑터: 실제 PeerJS 연결 객체 없음 */ };

/* ================================================================ 11) 시작 · 절전/복귀 · 페이지 숨김 대응 */
function wake(reason){
  if (!started) return;
  var now = nowMs();
  var wall = Date.now();
  for (var i = 0; i < lanes.length; i++) {
    var l = lanes[i];
    if (l.state === 'online' && l.link) {
      /* v129: performance.now 가 기기 절전 시간을 건너뛰는 환경도 벽시계(lastRxWall)로 stale 판정 */
      if (!l.link.ready || now - (l.link.lastRx || 0) > CFG.DEAD_MS || wall - (l.link.lastRxWall || 0) > CFG.DEAD_MS) {
        try { l.link._down('wake-stale'); } catch (e) {}
        if (l.state === 'waiting' || l.state === 'idle') laneConnect(l, true);   /* v112: 탭 복귀·온라인 복구는 백오프 기다리지 않고 즉시 */
      }
      else { l.link.pingNow(); if (room.mode !== 'none') _pub({ t: 'p', id: myId, a: Date.now() }, l.id); }
    } else if (l.state === 'waiting' || l.state === 'idle') {
      laneConnect(l, true);
    }
  }
  if (room.mode !== 'none') { try { publishState(true); } catch (e) {} }
  refreshUI();
}
function ensureStarted(){
  initLanes();
  if (started) return;
  started = true;
  try { MP.available = !!(window.WebSocket && TE); } catch (e) {}
  setInterval(tick, CFG.TICK_MS);
  try {
    document.addEventListener('visibilitychange', function(){ if (!document.hidden) wake('visible'); });
    window.addEventListener('pageshow', function(){ wake('pageshow'); });
    window.addEventListener('focus', function(){ if (!document.hidden) wake('focus'); });
    window.addEventListener('online', function(){ wake('online'); });
    window.addEventListener('offline', function(){ refreshUI(); });
    window.addEventListener('pagehide', function(){
      try { if (room.mode !== 'none') _pub({ t: 'bye', id: myId, name: myName(), ts: Date.now() }); } catch (e) {}
      for (var i = 0; i < lanes.length; i++) {
        try { if (lanes[i].retryT) { clearTimeout(lanes[i].retryT); lanes[i].retryT = null; } } catch (e) {}
        var oldLk = lanes[i].link;
        /* v116(감사 3 A3): bfcache 복귀(pageshow) 후 'online 인데 link 는 닫힘' 영구 먹통 방지 — 상태 초기화 */
        lanes[i].link = null; lanes[i].state = 'idle'; lanes[i].gen++;
        try { if (oldLk) oldLk.close(); } catch (e) {}
      }
    });
  } catch (e) {}
  for (var i = 0; i < lanes.length; i++) laneConnect(lanes[i], true);
}
function forceReconnect(lane){
  var old = lane.link; lane.link = null; lane.gen++;
  if (lane.retryT) { clearTimeout(lane.retryT); lane.retryT = null; }
  lane.state = 'idle'; lane.fails = 0; lane.retryAt = 0; lane.retryInMs = 0;
  if (old) { try { old.close(); } catch (e) {} }
  laneConnect(lane, true);
}

/* ================================================================ 12) 업그레이드 직전 잔재(옛 PeerJS 자동 공용방) 정리 */
(function cleanupLegacy(){
  try { if (MP.auto && MP.auto.timer) { clearTimeout(MP.auto.timer); MP.auto.timer = null; } } catch (e) {}
  try { if (MP.auto) { MP.auto.gen = (MP.auto.gen || 0) + 1; MP.auto.busy = false; } } catch (e) {}
  try { if (MP.peer && MP.peer.destroy) MP.peer.destroy(); } catch (e) {}
  try { (MP.conns || []).forEach(function(c){ try { if (c && c.close) c.close(); } catch (e) {} }); } catch (e) {}
  MP.peer = null; MP.conns = []; MP.peers = Object.create(null);
  try { if (MP._ice) { /* v105 TURN 래퍼는 그대로 둠(참조만 남음) */ } } catch (e) {}
})();

/* ================================================================ 12-b) v107: 전용 채널 — ① 3D 아쿠아 8인 방(cpl-v1/aqua/N) ② 오락실 점수 피드(cpl-v1/score/<game>) */
var AQUA_MAX = 8;                       /* 한 방 최대 8명 — 9명째부터 aqua/2 · aqua/3 … 자동 생성 */
var AQUA = { on: false, idx: 1, topic: null, peers: Object.create(null), seen: new Map(), profile: null, onEaten: null, onMoved: null, lastSendAt: 0, lastSig: '', lastOverflowAt: 0 };
var SCORE = { game: null, topic: null, peers: Object.create(null), seen: new Map(), lastSentAt: 0, myScore: 0, myBest: 0, events: [], seq: 0 };

function _pubTopic(topic, obj){
  if (!topic) return false;
  if (!obj.mid) obj.mid = myId + '-c' + (++seq);
  var text; try { text = JSON.stringify(obj); } catch (e) { return false; }
  var ok = false;
  for (var i = 0; i < lanes.length; i++) { var l = lanes[i]; if (l.state === 'online' && l.link) { try { if (l.link.publish(topic, text)) ok = true; } catch (e) {} } }
  return ok;
}

/* ---- 아쿠아 전용 방 ---- */
function aquaTopicOf(idx){ return CFG.PREFIX + '/aqua/' + idx; }
function aquaPublish(extra){
  if (!AQUA.on || !AQUA.topic) return false;
  var p = null; try { p = AQUA.profile ? AQUA.profile() : null; } catch (e) {}
  if (!p) return false;
  var obj = { t: 'a', id: myId, name: p.name || myName(), lv: p.lv | 0, sz: Math.round((+p.sz || 26) * 10) / 10, cm: (p.cm | 0) || 0, art: String(p.art || 'clown').slice(0, 24), x: Math.round(+p.x || 0), y: Math.round(+p.y || 0), vx: Math.round(+p.vx || 0), vy: Math.round(+p.vy || 0), dead: p.dead ? 1 : 0, ts: Date.now() };
  if (extra) for (var k in extra) obj[k] = extra[k];
  AQUA.lastSig = aquaSig(obj);       /* v112: 정지(위치·속도·dead 불변) 시 0.5Hz 판정용 서명 */
  AQUA.lastSendAt = nowMs();
  return _pubTopic(AQUA.topic, obj);
}
function aquaSig(o){ return (o.x | 0) + '|' + (o.y | 0) + '|' + (o.vx | 0) + '|' + (o.vy | 0) + '|' + (o.dead ? 1 : 0); }
function aquaProfileSig(p){ return Math.round(+p.x || 0) + '|' + Math.round(+p.y || 0) + '|' + Math.round(+p.vx || 0) + '|' + Math.round(+p.vy || 0) + '|' + (p.dead ? 1 : 0); }
function aquaJoin(idx){
  idx = Math.max(1, Math.min(CFG.MAX_PUB, (idx | 0) || 1));
  if (room.mode !== 'none') { try { setRoom({ mode: 'none' }); } catch (e) {} }   /* v112: 광장 방(pub/1 등) 피어 0ms 즉시 정리 */
  var old = AQUA.on ? AQUA.topic : null;
  var next = aquaTopicOf(idx);
  if (old && old !== next) { try { _pubTopic(old, { t: 'abye', id: myId, name: myName(), ts: Date.now() }); } catch (e) {} }
  AQUA.peers = Object.create(null); AQUA.seen.clear();            /* 이전 방 피어 잔상 0ms 제거 */
  AQUA.idx = idx; AQUA.topic = next; AQUA.on = true; AQUA.lastSendAt = 0; AQUA.lastSig = ''; AQUA.lastOverflowAt = nowMs();
  for (var i = 0; i < lanes.length; i++) { var l = lanes[i], lk = l.link; if (lk && lk.ready) { if (old && old !== next) lk.unsubscribe(old); lk.subscribe(next); } }
  _pubTopic(next, { t: 'ah', id: myId, name: myName(), ts: Date.now() });
  aquaPublish();
  return { ok: true, idx: idx, topic: next };
}
function aquaLeave(){
  if (!AQUA.on) return false;
  try { _pubTopic(AQUA.topic, { t: 'abye', id: myId, name: myName(), ts: Date.now() }); } catch (e) {}
  for (var i = 0; i < lanes.length; i++) { var l = lanes[i], lk = l.link; if (lk && lk.ready && AQUA.topic) { try { lk.unsubscribe(AQUA.topic); } catch (e) {} } }
  AQUA.on = false; AQUA.peers = Object.create(null); AQUA.seen.clear(); AQUA.profile = null; AQUA.topic = null; AQUA.lastSig = ''; AQUA.lastSendAt = 0;
  return true;
}
function aquaList(){
  var now = nowMs(), out = [];
  for (var id in AQUA.peers) {
    var p = AQUA.peers[id]; if (!p) continue;
    if (now - (p.last || 0) > CFG.GHOST_MS) continue;
    aquaStepPeer(p, now);        /* v112: list() 가 프레임마다 불릴 때 표시 좌표를 속도 보간으로 전진 */
    out.push(p);
  }
  return out;
}
function aquaStepPeer(p, now){
  if (!p || !p._init || p.tx == null) return;
  var dt = (now - (p.stepAt || now)) / 1000;
  if (dt <= 0) { p.stepAt = now; return; }
  if (dt > 0.25) dt = 0.25;
  p.stepAt = now;
  var age = Math.max(0, (now - (p.vAt || now)) / 1000);
  var lead = Math.min(age, CFG.AQUA_LEAD_MS / 1000);
  var gx = p.tx + (p.vx || 0) * lead, gy = p.ty + (p.vy || 0) * lead;
  var dx = gx - p.x, dy = gy - p.y;
  var dist = Math.sqrt(dx * dx + dy * dy);
  if (dist > CFG.AQUA_SNAP_DIST) {          /* 대폭 이탈(리스폰·순간이동·긴 단절)만 스냅 */
    p.x = gx; p.y = gy; p.snaps = (p.snaps || 0) + 1;
  } else {
    var k = 1 - Math.exp(-CFG.AQUA_INTERP_RATE * dt);
    p.x += dx * k; p.y += dy * k;
    if (dist < 0.05) { p.x = gx; p.y = gy; }
    if (age > 0.35) {                       /* 수신이 끊기면 속도 외삽을 서서히 감속 */
      var dk = Math.exp(-8 * dt); p.vx = (p.vx || 0) * dk; p.vy = (p.vy || 0) * dk;
    }
  }
}
function aquaPrune(now){ for (var id in AQUA.peers) { var p = AQUA.peers[id]; if (p && now - (p.last || 0) > CFG.GHOST_MS) delete AQUA.peers[id]; } }
function aquaOverflow(now){
  if (!AQUA.on || AQUA.idx >= CFG.MAX_PUB) return;
  var ids = aquaList().map(function(p){ return p.id; });
  if (ids.length < AQUA_MAX) return;               /* 다른 사람이 8명 이상 = 나 포함 9명 → 정원 초과 */
  ids.push(myId); ids.sort();
  if (ids[ids.length - 1] !== myId) return;          /* 결정적 이동: 9명 중 가장 큰 peerId 1명만 다음 방으로 */
  var next = AQUA.idx + 1; aquaJoin(next);
  try { if (AQUA.onMoved) AQUA.onMoved(next); } catch (e) {}
}
function aquaSendEat(targetId, name, cm){
  if (!AQUA.on || !AQUA.topic || !targetId) return false;
  var ok = _pubTopic(AQUA.topic, { t: 'aet', id: myId, name: myName(), target: String(targetId), cm: cm | 0, ts: Date.now() });
  var p = AQUA.peers[targetId]; if (p) p.dead = 1;  /* 내 화면에서 즉시 사라짐 — 상대가 살아 있으면 다음 상태로 복귀 */
  return ok;
}
function onAquaInbound(lane, text){
  if (lane) lane.msgs = (lane.msgs || 0) + 1;
  var d = parseMsg(text); if (!d) return;
  var t = d.t; if (t !== 'a' && t !== 'ah' && t !== 'abye' && t !== 'aet') return;
  var id = String(d.id == null ? '' : d.id);
  if (!validPeerId(id) || id === myId) return; /* v116(감사 3 A4): 아쿠아 피어 id 형식 검증 */
  var midRaw = d.mid;
  var mid = (typeof midRaw === 'string' && midRaw.length > 0 && midRaw.length <= 80)
    ? midRaw
    : (String(t).slice(0, 8) + ':' + id + ':' + (typeof d.ts === 'number' && isFinite(d.ts) ? d.ts : ''));
  if (AQUA.seen.has(mid)) return;
  AQUA.seen.set(mid, Date.now());
  if (AQUA.seen.size > 2000) { var n = 0; for (var k of AQUA.seen.keys()) { AQUA.seen.delete(k); if (++n > 1000) break; } }
  var now = nowMs();
  if (t === 'abye') { delete AQUA.peers[id]; return; }
  if (t === 'aet') {
    if (String(d.target || '') === myId) { try { if (AQUA.onEaten) AQUA.onEaten(id, cleanName(d.name), d.cm | 0, d); } catch (e) {} }
    return;
  }
  var p = AQUA.peers[id];
  if (!p) p = AQUA.peers[id] = { id: id, name: cleanName(d.name), lv: 1, sz: 26, cm: 0, art: 'clown', x: 0, y: 0, tx: null, ty: null, vx: 0, vy: 0, dead: 0, last: now, born: now, vAt: now, stepAt: now, _init: false, snaps: 0 };
  if (typeof d.name === 'string' && d.name) p.name = cleanName(d.name);
  if (typeof d.lv === 'number' && isFinite(d.lv)) p.lv = Math.max(1, Math.min(30, d.lv | 0));
  if (typeof d.sz === 'number' && isFinite(d.sz)) p.sz = Math.round(Math.max(8, Math.min(900, d.sz)) * 10) / 10;
  if (typeof d.cm === 'number' && isFinite(d.cm)) p.cm = Math.max(0, d.cm | 0);
  if (typeof d.art === 'string' && d.art) p.art = d.art.replace(/[^a-z0-9_-]/gi, '').slice(0, 24) || 'clown';
  /* v112: 물고기 좌표도 목표(p.tx/p.ty)로만 저장, 표시 좌표(p.x/p.y)는 aquaList() 가 부드럽게 보간 */
  var rvx = (typeof d.vx === 'number' && isFinite(d.vx)) ? Math.max(-CFG.AQUA_MAX_SPEED, Math.min(CFG.AQUA_MAX_SPEED, d.vx)) : null;
  var rvy = (typeof d.vy === 'number' && isFinite(d.vy)) ? Math.max(-CFG.AQUA_MAX_SPEED, Math.min(CFG.AQUA_MAX_SPEED, d.vy)) : null;
  if (typeof d.x === 'number' && isFinite(d.x) && typeof d.y === 'number' && isFinite(d.y)) {
    var nx = Math.round(clamp(d.x, -CFG.AQUA_MAX_X, CFG.AQUA_MAX_X)), ny = Math.round(clamp(d.y, -CFG.AQUA_MAX_Y, CFG.AQUA_MAX_Y));
    if (!p._init || p.tx == null) {
      p.x = p.tx = nx; p.y = p.ty = ny; p.vx = rvx != null ? rvx : 0; p.vy = rvy != null ? rvy : 0;
      p._init = true; p.vAt = now; p.stepAt = now;
    } else {
      var gap = now - (p.vAt || now);
      var jump = Math.sqrt((nx - p.x) * (nx - p.x) + (ny - p.y) * (ny - p.y));
      if (jump > CFG.AQUA_SNAP_DIST || gap > 1500) {   /* 대폭 이탈·긴 단절만 스냅 */
        p.x = p.tx = nx; p.y = p.ty = ny; p.snaps = (p.snaps || 0) + 1;
        p.vx = rvx != null ? rvx : 0; p.vy = rvy != null ? rvy : 0;
      } else {
        if (gap > 8) {
          var ivx = (nx - p.tx) * 1000 / gap, ivy = (ny - p.ty) * 1000 / gap;
          var sp = Math.sqrt(ivx * ivx + ivy * ivy);
          if (sp > CFG.AQUA_MAX_SPEED && sp > 0) { var kk = CFG.AQUA_MAX_SPEED / sp; ivx *= kk; ivy *= kk; }
          var mvx = rvx != null ? rvx : ivx, mvy = rvy != null ? rvy : ivy;   /* 패킷의 속도 우선, 없으면 수신 간격으로 측정 */
          p.vx = (p.vx || 0) + (mvx - (p.vx || 0)) * 0.45;
          p.vy = (p.vy || 0) + (mvy - (p.vy || 0)) * 0.45;
        }
        p.tx = nx; p.ty = ny;
      }
      p.vAt = now;
    }
  } else {
    if (typeof d.x === 'number' && isFinite(d.x)) { p.x = Math.round(clamp(d.x, -CFG.AQUA_MAX_X, CFG.AQUA_MAX_X)); p.tx = p.x; }
    if (typeof d.y === 'number' && isFinite(d.y)) { p.y = Math.round(clamp(d.y, -CFG.AQUA_MAX_Y, CFG.AQUA_MAX_Y)); p.ty = p.y; }
    if (rvx != null) p.vx = rvx;
    if (rvy != null) p.vy = rvy;
  }
  p.dead = d.dead ? 1 : 0; p.last = now;
  if (t === 'ah') { try { aquaPublish(); } catch (e) {} }  /* 새 친구 hello → 내 위치 즉시 */
}

/* ---- 오락실 점수 피드 (cpl-v1/score/<game>) ---- */
function scoreJoin(game){
  game = String(game || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 16);
  if (!game) return { ok: false };
  var next = CFG.PREFIX + '/score/' + game;
  if (SCORE.topic === next) { SCORE.game = game; return { ok: true, game: game, topic: next }; }
  scoreLeave();
  SCORE.game = game; SCORE.topic = next; SCORE.peers = Object.create(null); SCORE.seen.clear(); SCORE.lastSentAt = 0; SCORE.myScore = 0;
  for (var i = 0; i < lanes.length; i++) { var l = lanes[i], lk = l.link; if (lk && lk.ready) lk.subscribe(next); }
  scorePublish(SCORE.myScore, SCORE.myBest, true);
  return { ok: true, game: game, topic: next };
}
function scoreLeave(){
  if (SCORE.topic) { for (var i = 0; i < lanes.length; i++) { var l = lanes[i], lk = l.link; if (lk && lk.ready) { try { lk.unsubscribe(SCORE.topic); } catch (e) {} } } }
  SCORE.game = null; SCORE.topic = null; SCORE.peers = Object.create(null); SCORE.seen.clear();
}
function scorePublish(score, best, force){
  if (!SCORE.topic) return false;
  var now = nowMs(); if (!force && now - SCORE.lastSentAt < 900) return false;
  SCORE.lastSentAt = now;
  return _pubTopic(SCORE.topic, { t: 'sc', id: myId, name: myName(), g: SCORE.game, s: Math.max(0, score | 0), b: Math.max(0, best | 0), ts: Date.now() });
}
function onScoreInbound(lane, topic, text){
  if (lane) lane.msgs = (lane.msgs || 0) + 1;
  var d = parseMsg(text); if (!d) return;
  if (d.t !== 'sc') return;
  var id = String(d.id == null ? '' : d.id); if (!validPeerId(id) || id === myId) return; /* v116(감사 3 A4): 점수 피드 id 형식 검증 */
  var midRaw = d.mid;
  var mid = (typeof midRaw === 'string' && midRaw.length > 0 && midRaw.length <= 80)
    ? midRaw
    : ('sc:' + id + ':' + (typeof d.ts === 'number' && isFinite(d.ts) ? d.ts : ''));
  if (SCORE.seen.has(mid)) return; SCORE.seen.set(mid, Date.now());
  if (SCORE.seen.size > 2000) { var sn = 0; for (var sk of SCORE.seen.keys()) { SCORE.seen.delete(sk); if (++sn > 1000) break; } }
  var now = nowMs();
  var p = SCORE.peers[id]; if (!p) p = SCORE.peers[id] = { id: id, name: cleanName(d.name), g: '', s: 0, b: 0, last: now, _bestSeen: 0 };
  p.name = cleanName(d.name);
  p.g = typeof d.g === 'string' ? d.g.replace(/[^a-z0-9_-]/gi, '').slice(0, 24) : '';
  p.s = clamp(Math.floor(Number(d.s) || 0), 0, 99999999); p.b = clamp(Math.floor(Number(d.b) || 0), 0, 99999999); p.last = now;
  if (p.b > (p._bestSeen || 0) && p.b > 0) { p._bestSeen = p.b; SCORE.seq++; if (SCORE.events.length > 12) SCORE.events.shift(); SCORE.events.push({ seq: SCORE.seq, id: id, name: p.name, s: p.s, b: p.b, at: now }); }
  else p._bestSeen = Math.max(p._bestSeen || 0, p.b);
}
function scorePrune(now){ for (var id in SCORE.peers) { if (now - ((SCORE.peers[id] || {}).last || 0) > CFG.GHOST_MS * 2.5) delete SCORE.peers[id]; } }
function tickChannels(now){
  if (AQUA.on) {
    aquaPrune(now);
    if (AQUA.profile) {
      var ap = null; try { ap = AQUA.profile(); } catch (e) {}
      if (ap && now - AQUA.lastSendAt >= CFG.STATE_EVERY_MS) {
        /* v112: 이동 중 10Hz 유지, 정지(위치·속도·dead 불변) 시 0.5Hz 하트비트만 */
        var moving = aquaProfileSig(ap) !== AQUA.lastSig;
        if (moving || now - AQUA.lastSendAt >= CFG.HEARTBEAT_MS) aquaPublish();
      }
    }
    if (now - AQUA.lastOverflowAt >= 1000) { AQUA.lastOverflowAt = now; aquaOverflow(now); }
  }
  if (SCORE.topic) scorePrune(now);
}

/* ================================================================ 13) 상태 노출 — window.CPL_WSS_MP.status() */
window.CPL_WSS_MP = {
  version: '112.0',
  policy: CFG.PREFIX,
  /* v107: 3D 아쿠아 전용 실시간 8인 방 (cpl-v1/aqua/N) — 광장 로비(cpl-v1/pub/N)와 완전히 분리 */
  aqua: {
    join: function(idx){ return aquaJoin(idx); },
    leave: function(){ return aquaLeave(); },
    push: function(){ return aquaPublish(); },
    setProfile: function(fn){ AQUA.profile = (typeof fn === 'function') ? fn : null; },
    onEaten: function(fn){ if (fn) AQUA.onEaten = fn; },
    onMoved: function(fn){ if (fn) AQUA.onMoved = fn; },
    eat: function(targetId, name, cm){ return aquaSendEat(targetId, name, cm); },
    list: function(){ return aquaList().map(function(p){ return { id: p.id, name: p.name, lv: p.lv, sz: p.sz, cm: p.cm, art: p.art, x: p.x, y: p.y, vx: p.vx, vy: p.vy, dead: p.dead, snaps: p.snaps || 0, ageMs: Math.round(nowMs() - p.last) }; }); },
    status: function(){ var l = aquaList(); return { on: !!AQUA.on, idx: AQUA.idx, topic: AQUA.topic, max: AQUA_MAX, others: l.length, count: AQUA.on ? Math.min(AQUA_MAX, l.length + 1) : 0, rawCount: AQUA.on ? (l.length + 1) : 0, peers: l.map(function(p){ return { id: p.id, name: p.name, lv: p.lv, cm: p.cm, dead: p.dead }; }) }; },
    _inject: function(text){ onAquaInbound({ msgs: 0, link: null }, String(text)); return Object.keys(AQUA.peers).length; },
    _state: AQUA
  },
  /* v107: 오락실 4종(서바이벌·러시·매치-3·타일 트리오!) 실시간 점수 피드 (cpl-v1/score/<game>) */
  score: {
    join: function(game){ return scoreJoin(game); },
    leave: function(){ scoreLeave(); return true; },
    push: function(game, score, best, force){
      if (game && SCORE.game !== game) scoreJoin(game);
      SCORE.myScore = Math.max(0, score | 0); SCORE.myBest = Math.max(SCORE.myBest || 0, best | 0);
      if (!SCORE.game || (game && SCORE.game !== game)) return false;
      return scorePublish(SCORE.myScore, SCORE.myBest, !!force);
    },
    status: function(){ var out = []; for (var id in SCORE.peers) { var p = SCORE.peers[id]; if (p) out.push({ id: id, name: p.name, s: p.s, b: p.b, ageMs: Math.round(nowMs() - p.last) }); } return { game: SCORE.game, topic: SCORE.topic, count: out.length, peers: out }; },
    events: function(since){ return (SCORE.events || []).filter(function(e){ return e.seq > (since || 0); }); },
    seq: function(){ return SCORE.seq || 0; },
    _inject: function(topic, text){ onScoreInbound({ msgs: 0, link: null }, String(topic), String(text)); return 1; }
  },
  status: function(){
    var now = nowMs();
    var ids = activeIds(now);
    var g = D.game || {};
    var ls = lanes.map(function(l){
      return { id: l.id, state: l.state, url: l.url || null, rtt: (l.link && l.link.rtt != null) ? l.link.rtt : (l.rtt != null ? l.rtt : null), connMs: l.link ? l.link.connMs : null, msgs: l.msgs, reconnects: l.reconnects, err: l.lastErr || null, cand: l.fails, fails: l.fails, retryAt: l.retryAt || 0, retryInMs: l.retryInMs || 0 };
    });
    var bestRtt = null;
    for (var i = 0; i < ls.length; i++) { if (ls[i].state === 'online' && ls[i].rtt != null && (bestRtt == null || ls[i].rtt < bestRtt)) bestRtt = ls[i].rtt; }
    var onlineN = lanesOnline();
    var nextRetry = null;
    for (var li = 0; li < lanes.length; li++) { var lx = lanes[li]; if (lx.state !== 'online' && lx.retryAt) { var left = Math.max(0, Math.round(lx.retryAt - now)); if (nextRetry == null || left < nextRetry) nextRetry = left; } }
    return {
      ok: onlineN > 0,
      online: onlineN > 0,
      reconnecting: started && (room.mode !== 'none' || AQUA.on) && onlineN === 0,
      retryInMs: nextRetry,
      upgraded: true,
      status: MP.status || 'solo',
      kind: room.mode, idx: room.idx, code: MP.code || null,
      topic: currentTopic(),
      max: CFG.MAX_ROOM,
      count: room.mode !== 'none' ? ids.length + 1 : 0,
      others: ids.length,
      myId: myId, myName: myName(),
      leader: timeLeader, wt: (typeof g.time === 'number') ? Math.round(g.time * 10000) / 10000 : null, dc: dayOf(g), timeSnaps: timeSnaps,
      rtt: bestRtt,
      lanes: ls,
      peers: ids.map(function(id){ var p = MP.peers[id]; return { id: id, name: p.name, disp: p.disp, cls: p.cls, x: p.x, z: p.z, tx: p.tx, tz: p.tz, vx: p.vx || 0, vz: p.vz || 0, f: p.f, wt: p.wt, dc: p.dc, snaps: p.snaps || 0, ageMs: Math.round(now - (p.last || 0)) }; }),
      seq: seq, seen: seenMid.size, hidden: !!document.hidden, started: started
    };
  },
  reconnect: function(){ for (var i = 0; i < lanes.length; i++) forceReconnect(lanes[i]); return true; },
  ping: function(){ pingLanes(true); return true; },
  join: function(code){ return MP.join(code); },
  host: function(){ return MP.host(); },
  leave: function(){ MP.reset(); MP._autoHold = false; if (MP.auto && MP.auto.on) MP._autoRetry(400, 1); return true; },
  joinPub: function(i){ return joinPub(i || 1); },
  wake: function(){ wake('manual'); return true; },
  setTime: function(t, dc){ try { if (typeof t === 'number') D.game.time = ((t % 1) + 1) % 1; if (typeof dc === 'number' && D.game.daily) D.game.daily.day = dc; } catch (e) {} return true; },
  _mp: MP, _lanes: lanes, _room: room, _cfg: CFG, _backoff: backoffDelay,
  _codec: { buildConnect: buildConnect, pkt: pkt, encStr: encStr, encVar: encVar, Link: Link },
  _inject: function(laneId, text){ /* 테스트용: 특정 레인으로 수신된 것처럼 주입(레인 간 dedupe 검증) */
    var l = null; for (var i = 0; i < lanes.length; i++) if (lanes[i].id === laneId) l = lanes[i];
    if (!l) l = { id: laneId, msgs: 0, link: null };
    onInbound(l, currentTopic(), String(text)); return l.msgs;
  },
  _boot: function(){ ensureStarted(); }
};

/* ================================================================ 14) 부팅 — 기존 자동 공용방처럼 버튼 없이 백그라운드 접속 */
MP.init();
if (MP.auto) MP.auto.on = true;
if (!MP.available) { MP.status = 'unavailable'; MP.err = 'WebSocket 미지원 브라우저'; refreshUI(); }
else { ensureStarted(); if (room.mode === 'none') joinPub((MP.auto && MP.auto.idx) || 1); refreshUI(); }

})();

;

/* ─── [4/10] petland-v107.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v10.7 — ?v=117
   petland-v107.js
   ① 본게임 희귀·전설 공룡 펫 6종 도감·획득 연계 — assets/pets/dinos/*.glb (Quaternius Animated Dinosaur Pack · CC0 1.0, ?v=104 로드분 그대로 재사용 · 용량 추가 0!)
      · 도감 D.PETS / D.PET_KEYS 에 추가 (기존 petland-data.js 무접촉)
      · 신비한 펫 알 부화(D.PET_KEYS 자동 포함) · 설원 수호자(서리 골렘) 보상 · 던전 보스 보상 · 희귀 스폰(D.DUNGEON_WILDS) 연결
   ② 오락실 4종(몬스터 웨이브! · 팡팡 러시! · 스위트 팡팡! · 타일 트리오!) 실시간 친구 점수 피드 — cpl-v1/score/<game>
      · 60fps 솔로 플레이는 그대로, 0.4초 폴링으로 현재 점수만 가볍게 발신하고 친구 최고 기록을 1줄 토스트로 알림
*/
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI || {};

/* ================================================================ 1) 공룡 펫 6종 등록 (도감 24 → 30) */
const DINO_DEFS = {
  /* v121: 공룡 펫 6종도 Quaternius Ultimate Monsters (flying 비행 몬스터 lite GLB) 로 교체 — ID·이름·도감 유지 */
  velociraptor:    { ko: '벨로시랩터',      rarity: 'rare',      elem: 'fire', role: '원거리', hint: '설원 주변 희귀 스폰 · 신비한 펫 알',         mon: 'flying/glub' },
  triceratops:     { ko: '트리케라톱스',    rarity: 'rare',      elem: 'leaf', role: '탱커',   hint: '설원 주변 희귀 스폰 · 신비한 펫 알',         mon: 'flying/goleling_evolved' },
  stegosaurus:     { ko: '스테고사우루스',  rarity: 'rare',      elem: 'leaf', role: '탱커',   hint: '설원 주변 희귀 스폰 · 신비한 펫 알',         mon: 'flying/tribal' },
  parasaurolophus: { ko: '파라사우롤로푸스', rarity: 'rare',     elem: 'gold', role: '서포터', hint: '설원 주변 희귀 스폰 · 신비한 펫 알',         mon: 'flying/squidle' },
  trex:            { ko: '티라노사우루스',  rarity: 'legendary', elem: 'fire', role: '탱커',   hint: '설원 수호자 · 던전 보스 보상 · 신비한 펫 알', mon: 'flying/alpaking_evolved' },
  apatosaurus:     { ko: '아파토사우루스',  rarity: 'legendary', elem: 'moon', role: '서포터', hint: '설원·던전 보스 보상 · 신비한 펫 알',          mon: 'flying/glub_evolved' }
};
D.DINO_KEYS = Object.keys(DINO_DEFS);
D.DINO_RARE = ['velociraptor', 'triceratops', 'stegosaurus', 'parasaurolophus'];
D.DINO_LEGEND = ['trex', 'apatosaurus'];
if (D.PETS && D.PET_KEYS) {
  D.DINO_KEYS.forEach(k => {
    if (D.PETS[k]) return;
    const d = DINO_DEFS[k];
    D.PETS[k] = { ko: d.ko, rarity: d.rarity, elem: d.elem, role: d.role, hint: d.hint, acquire: { type: 'dino' }, dino: true, mon: d.mon };
    D.PET_KEYS.push(k);
  });
  D.PET_KEYS.forEach((k, i) => { const p = D.PETS[k]; if (!p) return; p.key = k; p.no = i + 1; if (p.mon) p.file = 'assets/models/monsters/' + p.mon + '_lite.glb'; });
  D.PET_TOTAL = D.PET_KEYS.length;
  try { D.PET_VARIANT_TOTAL = D.PET_KEYS.length * ((D.PET_COLORS && D.PET_COLORS.length) || 6); } catch (e) {}
  if (Array.isArray(D.MILESTONES) && !D.MILESTONES.some(m => m.at === 30)) D.MILESTONES.push({ at: 30, text: '공룡 도감 마스터리 완성!', icon: 'crown' });
  /* 희귀 스폰 — 첫 던전 보스 격파(rareUnlocked) 후 서리 설원 주변에 공룡 4종이 야생으로 등장 */
  if (Array.isArray(D.DUNGEON_WILDS)) {
    const spots = [
      { key: 'velociraptor', x: 52, z: -68 }, { key: 'triceratops', x: 40, z: -80 },
      { key: 'stegosaurus', x: 53, z: -80 }, { key: 'parasaurolophus', x: 37, z: -70 }
    ];
    spots.forEach(s => { if (!D.DUNGEON_WILDS.some(w => w.key === s.key)) D.DUNGEON_WILDS.push(s); });
  }
}
D.dinoCount = function(){ return D.DINO_KEYS.filter(k => D.hasPet(k)).length; };
/* 미보유 공룡 우선(등급 순서대로) — 다 모았으면 null */
D.dinoPick = function(rarOrder){
  const order = rarOrder || ['rare', 'legendary'];
  for (let i = 0; i < order.length; i++) {
    const pool = D.DINO_KEYS.filter(k => D.PETS[k] && D.PETS[k].rarity === order[i] && !D.hasPet(k));
    if (pool.length) return pool[(Math.random() * pool.length) | 0];
  }
  return null;
};
D.dinoGrant = function(rarOrder){
  const k = D.dinoPick(rarOrder); if (!k) return null;
  const e = D.grantPet(k, { allowDup: true });
  try { D.save && D.save(); } catch (err) {}
  return { key: k, ent: e, dup: !!(e && e.dup), ko: D.PETS[k].ko };
};

/* ---- 던전 보스 보상: 첫 격파 = 공룡 1종 확정 / 이후 층 = 35% 확률로 공룡 알 (petland-data.js 무접촉 래퍼) ---- */
if (typeof D.dungeonBossReward === 'function' && !D._v107DgPatched) {
  D._v107DgPatched = true;
  const _dbr = D.dungeonBossReward;
  D.dungeonBossReward = function(floor){
    const res = _dbr.apply(this, arguments);
    try {
      if (!res) return res;
      /* 이미 받은 res.pet 이 공룡이면 그대로 연결 */
      if (res.pet && D.PETS[res.pet] && D.PETS[res.pet].dino) { res.dino = res.pet; res.dinoKo = D.PETS[res.pet].ko; return res; }
      const roll = res.first ? true : (Math.random() < 0.35);
      if (!roll) return res;
      const got = D.dinoGrant(['rare', 'legendary']);
      if (got && got.key) {
        res.dino = got.key; res.dinoKo = got.ko; res.dinoNew = !got.dup;
        if (!res.pet) res.pet = got.key; else res.dinoPet = got.key;
      }
    } catch (e) {}
    return res;
  };
}

/* ================================================================ 2) 오락실 4종 실시간 점수 피드 (cpl-v1/score/<game>) */
const SCORE_GAMES = {
  survival: { ko: '몬스터 웨이브!', short: '몬스터 웨이브!', unit: '처치' },
  rush:     { ko: '팡팡 러시!',  short: '팡팡 러시!', unit: '점' },
  match3:   { ko: '스위트 팡팡!', short: '스위트 팡팡!', unit: '점' },
  tileking: { ko: '타일 트리오!', short: '타일 트리오!', unit: '점' }
};
const BEST_KEY = 'cpl-v107-score-best';
let bestMap = {};
try { bestMap = JSON.parse(localStorage.getItem(BEST_KEY) || '{}') || {}; } catch (e) { bestMap = {}; }
let bestSaveAt = 0;
function saveBestSoon(){ const now = Date.now(); if (now - bestSaveAt < 2500) return; bestSaveAt = now; try { localStorage.setItem(BEST_KEY, JSON.stringify(bestMap)); } catch (e) {} }
function scoreApi(){ try { return (window.CPL_WSS_MP && window.CPL_WSS_MP.score) ? window.CPL_WSS_MP.score : null; } catch (e) { return null; } }
function curScoreOf(gid){
  const AR = W.arcade || {};
  try {
    if (gid === 'survival') { const S = AR.sv; return (S && S.cfg) ? Math.max(0, Math.round(S.kills || 0)) : 0; } /* 결과 score = kills */
    if (gid === 'rush') { const R = AR.rush; return (R && R.cfg) ? Math.max(0, Math.round(R.score || 0)) : 0; }
    if (gid === 'match3') { const m = W.match3State ? W.match3State() : null; return m ? Math.max(0, Math.round(m.score || 0)) : 0; }
    if (gid === 'tileking') { const m = W.tileState ? W.tileState() : null; return m ? Math.max(0, Math.round(m.score || 0)) : 0; }
  } catch (e) {}
  return 0;
}
function fmtNum(n){ n = Math.max(0, Math.round(n || 0)); return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

/* 1줄 점수 토스트 — 화면 상단 중앙(큰 점수 표시 바로 아래)에 3.4초만 떠오른다 · pointer-events none */
let chipEl = null, chipHideT = null;
function ensureChip(){
  if (chipEl && chipEl.isConnected) return chipEl;
  let el = document.getElementById('v107ScoreChip');
  if (!el) {
    el = document.createElement('div'); el.id = 'v107ScoreChip'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    el.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 74px);transform:translateX(-50%) translateY(-4px);max-width:92vw;padding:5px 12px;border-radius:999px;background:rgba(8,22,36,.86);color:#FFF6D8;font:800 11.5px/1.25 Jua,"여기어때 잘난체",sans-serif;letter-spacing:.1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none;z-index:9400;opacity:0;transition:opacity .22s ease,transform .22s ease;box-shadow:0 2px 10px rgba(0,0,0,.3);border:1px solid rgba(255,226,122,.45);display:none';
    document.body.appendChild(el);
  }
  chipEl = el; return el;
}
function showScoreToast(text, col, dur){
  try {
    const el = ensureChip(); if (!el || !text) return;
    el.textContent = String(text);
    el.style.color = col || '#FFF6D8';
    el.style.display = 'block';
    requestAnimationFrame(() => { el.style.opacity = '1'; el.style.transform = 'translateX(-50%) translateY(0)'; });
    if (chipHideT) clearTimeout(chipHideT);
    chipHideT = setTimeout(() => { try { el.style.opacity = '0'; el.style.transform = 'translateX(-50%) translateY(-4px)'; chipHideT = setTimeout(() => { try { el.style.display = 'none'; } catch (e) {} }, 260); } catch (e) {} }, dur || 3400);
  } catch (e) {}
}
function hideChip(){ try { if (chipEl) { chipEl.style.opacity = '0'; chipEl.style.display = 'none'; } } catch (e) {} }

let lastGid = null, lastPushAt = 0, shownSeq = 0, lastPeersToastAt = 0;
function scorePeersLine(gid){
  try {
    const A = scoreApi(); if (!A || !A.status) return '';
    const st = A.status(); const peers = (st.peers || []).filter(p => p && p.b > 0);
    if (!peers.length) return '';
    peers.sort((a, b) => (b.b - a.b) || (b.s - a.s));
    const top = peers[0];
    return top.name + ' 님 최고 ' + fmtNum(top.b) + SCORE_GAMES[gid].unit + (peers.length > 1 ? ' 외 ' + (peers.length - 1) + '명' : '');
  } catch (e) { return ''; }
}
function pollScore(){
  try {
    const A = scoreApi(); if (!A) return;
    const raw = (W.arcade && W.arcade.active) || null;
    const g = (raw && SCORE_GAMES[raw]) ? raw : null;
    if (g !== lastGid) {
      lastGid = g;
      if (g) {
        A.join(g);
        shownSeq = (A.seq ? A.seq() : 0);
        lastPushAt = 0; lastPeersToastAt = 0;
      } else { try { A.leave(); } catch (e) {} hideChip(); }
    }
    if (!g) return;
    const sc = curScoreOf(g);
    if (sc > (bestMap[g] || 0)) { bestMap[g] = sc; saveBestSoon(); }
    const best = Math.max(bestMap[g] || 0, sc);
    const now = performance.now();
    if (now - lastPushAt >= 950) { lastPushAt = now; try { A.push(g, sc, best); } catch (e) {} }
    /* 친구 새 최고 기록 → 1줄 토스트 (현재 점수 + 최고 기록) */
    const ev = A.events ? A.events(shownSeq) : [];
    if (ev && ev.length) {
      shownSeq = ev[ev.length - 1].seq;
      let last = ev[ev.length - 1]; for (let i = 0; i < ev.length; i++) if (ev[i].at >= (last.at || 0) - 1) last = ev[i];
      const info = SCORE_GAMES[g]; const mine = Math.max(bestMap[g] || 0, sc);
      let line = last.name + ' 님 ' + info.short + ' 최고 ' + fmtNum(last.b) + info.unit + ' (현재 ' + fmtNum(last.s) + info.unit + ')';
      if (mine > 0) line += (last.b > mine ? ' · 내 최고보다 높아요!' : ' · 내 최고 ' + fmtNum(mine) + info.unit);
      showScoreToast(line, last.b > mine ? '#FFD45E' : '#BFE8FF', 3600);
    } else if (now - lastPeersToastAt > 12000) {
      /* 같은 게임 친구가 있는데 아직 알림이 없으면 1줄 요약 (12초에 한 번만) */
      const line = scorePeersLine(g);
      if (line) { lastPeersToastAt = now; showScoreToast(SCORE_GAMES[g].short + ' 친구 순위 · ' + line + ' · 내 ' + fmtNum(sc) + SCORE_GAMES[g].unit, '#BFE8FF', 3000); }
    }
  } catch (e) {}
}
let pollTimer = null;
function ensurePoll(){ if (pollTimer) return; pollTimer = setInterval(pollScore, 400); }

/* ================================================================ 3) 공개 디버그/테스트 훅 */
window.CPL_V107 = {
  dino: {
    keys: D.DINO_KEYS, count(){ return D.dinoCount(); },
    grant(key){ if (!D.PETS[key]) return null; const e = D.grantPet(key, { allowDup: true }); return e ? { uid: e.uid, key: key, dup: !!e.dup } : null; },
    pick: D.dinoPick, grantOne(rar){ return D.dinoGrant(rar); },
    codexList(){ return D.PET_KEYS.map(k => ({ key: k, ko: D.PETS[k].ko, rarity: D.PETS[k].rarity, dino: !!D.PETS[k].dino })); }
  },
  score: {
    games: SCORE_GAMES, cur: curScoreOf, poll: pollScore, toast: showScoreToast,
    best(gid){ return bestMap[gid] || 0; }
  }
};

/* 부팅 후 0.4초 폴링 시작 (60fps 게임 루프와 무관) */
ensurePoll();
}) (window.CPL);

;

/* ─── [5/10] petland-v110.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v11.0 — ?v=117
   petland-v110.js — 본게임 도감 공룡 6종 마감
   ① 도감 30/30 펫 탭에서 공룡 6종 탭 → 실제 GLB 를 도는 3D 회전 미리보기(드래그 회전 · idle 모션) + 설명 + 획득처(던전·설원·알) 카드 깔끔 표시
   ② 공룡 카드 탭 시 상세 카드로 자동 스크롤(긴 10행 그리드 아래에 묻히지 않게)
   ③ 도감을 닫으면 미리보기 WebGL 컨텍스트·지오메트리·재질을 즉시 정리(누수 0)
   ※ petland-data.js · petland-v96-codex.js 무접촉 — UI.renderCodex / UI.openCodex / UI.codexClick 래퍼만 사용
*/
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI, THREE = window.THREE;
const $ = (s) => document.querySelector(s);

/* 공룡 6종 설명 + 획득처 (던전 · 설원 · 알) */
const DINO_INFO = {
  velociraptor:    { desc: '눈보라 속을 가르며 달려드는 사냥꾼! 빠른 발로 적의 빈틈을 노려요.',
                     acq: { dungeon: '첫 보스 격파 후 주변 야생', snow: '서리 설원 야생 스폰', egg: '신비한 펫 알' } },
  triceratops:     { desc: '세 뿔로 정면을 밀어붙이는 든든한 탱커! 느리지만 아주 단단해요.',
                     acq: { dungeon: '첫 보스 격파 후 주변 야생', snow: '서리 설원 야생 스폰', egg: '신비한 펫 알' } },
  stegosaurus:     { desc: '등판 골판으로 공격을 견디는 수호자! 팀의 앞줄을 묵묵히 지켜요.',
                     acq: { dungeon: '첫 보스 격파 후 주변 야생', snow: '서리 설원 야생 스폰', egg: '신비한 펫 알' } },
  parasaurolophus: { desc: '긴 볏에서 울려 퍼지는 노랫소리로 친구를 돕는 서포터!',
                     acq: { dungeon: '첫 보스 격파 후 주변 야생', snow: '서리 설원 야생 스폰', egg: '신비한 펫 알' } },
  trex:            { desc: '설원 수호자를 이기면 만나는 공룡의 왕! 압도적인 화력의 전설 탱커.',
                     acq: { dungeon: '던전 보스 보상', snow: '설원 수호자 격파', egg: '신비한 펫 알' } },
  apatosaurus:     { desc: '하늘처럼 거대한 목을 가진 온순한 전설! 오래 버티며 팀을 지켜요.',
                     acq: { dungeon: '던전 보스 보상', snow: '설원 수호자 격파', egg: '신비한 펫 알' } }
};
function infoHtml(k){
  const inf = DINO_INFO[k]; if (!inf) return '';
  const a = inf.acq;
  return '<div class="cd-dino" data-dino="' + k + '">' +
    '<div class="cd-dino-desc">' + inf.desc + '</div>' +
    '<div class="cd-dino-acq">' +
      '<span class="cd-aq"><b>던전</b><em>' + a.dungeon + '</em></span>' +
      '<span class="cd-aq"><b>설원</b><em>' + a.snow + '</em></span>' +
      '<span class="cd-aq"><b>알</b><em>' + a.egg + '</em></span>' +
    '</div>' +
  '</div>';
}

/* ================================================================ 3D 회전 미리보기 리그 (도감 열림 동안만) */
const PREV_SIZE = 104;
let rig = null;

function disposePet(){
  if (!rig || !rig.pet) return;
  const pet = rig.pet;
  try { rig.scene.remove(pet.group); } catch (e) {}
  try { if (pet.mats) pet.mats.forEach(mm => { try { mm.dispose(); } catch (e) {} }); } catch (e) {}
  try { if (typeof pet.dispose === 'function') pet.dispose(); } catch (e) {}
  rig.pet = null; rig.key = null;
}

function ensureRig(){
  if (rig) return rig;
  if (!THREE || !W || typeof W.makePet !== 'function') return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.className = 'cd-pet3d-canvas';
    /* v172 병렬 5 (#71271): 모바일 antialias OFF(MSAA 백버퍼 절감) */
    const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !(W && W.isMobile), alpha: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(PREV_SIZE, PREV_SIZE, false);
    try { renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08; } catch (e) {}
    const scene = new THREE.Scene();
    try { if (W.envTex) scene.environment = W.envTex; } catch (e) {}
    scene.add(new THREE.HemisphereLight(0xffffff, 0x9fd0a8, 0.95));
    const dir = new THREE.DirectionalLight(0xfff2d8, 1.25); dir.position.set(2.5, 4, 3.5); scene.add(dir);
    const rim = new THREE.DirectionalLight(0x9fd8ff, 0.5); rim.position.set(-3, 2, -3); scene.add(rim);
    const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 40);
    rig = { canvas: canvas, renderer: renderer, scene: scene, cam: cam, pet: null, key: null, raf: 0, last: 0, rot: -0.55, dragging: false, lastX: 0, holdUntil: 0, visible: false, frames: 0 };

    canvas.addEventListener('pointerdown', function (e) {
      if (!rig) return; rig.dragging = true; rig.lastX = e.clientX; try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!rig || !rig.dragging) return; const dx = e.clientX - rig.lastX; rig.lastX = e.clientX;
      rig.rot += dx * 0.016; rig.holdUntil = performance.now() + 1100;
    });
    const endDrag = function () { if (rig) { rig.dragging = false; rig.holdUntil = performance.now() + 700; } };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    return rig;
  } catch (e) { rig = null; return null; }
}

function swapPet(key){
  const r = rig; if (!r) return false;
  if (r.pet && r.key === key) return true;
  disposePet();
  const pet = W.makePet(key, { height: 1.0, rarityScale: 1, shadow: false });
  if (!pet) return false;
  pet.group.rotation.set(0, 0, 0);
  r.scene.add(pet.group);
  /* 몸통 중심을 원점으로 옮겨 제자리 회전(긴 공룡도 화면 밖으로 안 나감) + 꼬리·머리까지 프레임에 꽉 차게
     v110: W.makePet 이 실측한 실제 본 포즈 경계(pet.bounds) 사용(bind Box3 는 공룡에게 2~20× 틀림) */
  const b = pet.bounds || { w: 1, h: 1, d: 1, cx: 0, cz: 0, minY: 0 };
  const cx = b.cx, cz = b.cz, cy = b.minY + b.h * 0.55;
  pet.group.position.x -= cx; pet.group.position.z -= cz;
  /* idle 모션에 목을 들거나 한번 튀는 동작(+30~40%)이 있어 넉넉히 — 어떤 프레임에도 안 잘리게 */
  const radius = Math.max(b.w, b.d, b.h * 1.2) * 0.5 * 1.06;
  const dist = radius / Math.sin((30 * Math.PI / 180) / 2);
  r.cam.position.set(0, cy + b.h * 0.06, dist); r.cam.lookAt(0, cy, 0);
  r.cam.near = Math.max(0.05, dist - radius * 3); r.cam.far = dist + radius * 4; r.cam.updateProjectionMatrix();
  r.pet = pet; r.key = key; r.frames = 0;
  return true;
}

function loop(now){
  if (!rig) return;
  rig.raf = requestAnimationFrame(loop);
  if (typeof document !== 'undefined' && document.hidden) return;   /* v172 병렬 5: 백그라운드 탭 렌더 0 */
  const dt = Math.min(0.05, (now - (rig.last || now)) / 1000); rig.last = now;
  if (!rig.visible || !rig.pet) return;
  if (!rig.dragging && now > rig.holdUntil) rig.rot += dt * 0.85;
  rig.pet.group.rotation.y = rig.rot;
  try { rig.pet.mixer && rig.pet.mixer.update(dt); } catch (e) {}
  try { rig.renderer.render(rig.scene, rig.cam); rig.frames++; } catch (e) {}
}

function hideRig(){
  if (!rig) return;
  rig.visible = false;
  try { if (rig.canvas.parentNode) rig.canvas.parentNode.removeChild(rig.canvas); } catch (e) {}
}

function teardownRig(){
  if (!rig) return;
  hideRig();
  try { cancelAnimationFrame(rig.raf); } catch (e) {}
  rig.raf = 0;
  disposePet();
  try { rig.renderer.dispose(); } catch (e) {}
  try { rig.renderer.forceContextLoss(); } catch (e) {}
  rig = null;
}

/* ================================================================ 도감 렌더 후처리 */
function codexOpen(){
  const m = $('#codexModal'); return !!(m && m.classList.contains('open'));
}
function scrollDetailIntoView(){
  try {
    const det = $('#codexDetail'); if (!det) return;
    const body = $('#codexModal .codex-body');
    if (body && det.scrollIntoView) { det.scrollIntoView({ block: 'start' }); }
    else if (body) body.scrollTop = det.offsetTop;
  } catch (e) {}
}

function setupDinoDetail(){
  if (!codexOpen() || (UI.codexTab || 'pets') !== 'pets') { hideRig(); return; }
  const key = UI.codexSel; const inf = DINO_INFO[key];
  if (!inf) { hideRig(); return; }
  const det = $('#codexDetail'); if (!det) { hideRig(); return; }
  const hero = det.querySelector('.cd-hero'); if (!hero) { hideRig(); return; }
  try { det.querySelectorAll('.cd-dino').forEach(n => { if (n.parentNode) n.parentNode.removeChild(n); }); } catch (e) {}
  const locked = hero.classList.contains('locked');
  if (!locked) {
    const r = ensureRig();
    if (r && swapPet(key)) {
      const host = document.createElement('div'); host.className = 'cd-pet3d';
      host.appendChild(r.canvas);
      const img = hero.querySelector('img');
      if (img && img.parentNode === hero) hero.replaceChild(host, img); else hero.insertBefore(host, hero.firstChild);
      try { r.renderer.setSize(PREV_SIZE, PREV_SIZE, false); } catch (e) {}
      r.visible = true;
      if (!r.raf) { r.last = 0; r.raf = requestAnimationFrame(loop); }
    }
  } else { hideRig(); }
  try { hero.insertAdjacentHTML('afterend', infoHtml(key)); } catch (e) {}
}

const _renderCodex = UI.renderCodex;
UI.renderCodex = function(){
  const ret = _renderCodex.apply(this, arguments);
  try { setupDinoDetail(); } catch (e) {}
  return ret;
};
const _closeCodex = UI.closeCodex;
UI.closeCodex = function(){
  try { teardownRig(); } catch (e) {}
  return _closeCodex.apply(this, arguments);
};
const _openCodex = UI.openCodex;
UI.openCodex = function(sel){
  const ret = _openCodex.apply(this, arguments);
  try { setupDinoDetail(); } catch (e) {}
  if (sel && DINO_INFO[sel]) { setTimeout(scrollDetailIntoView, 60); }
  return ret;
};
const _codexClick = UI.codexClick;
UI.codexClick = function(key){
  const ret = _codexClick.apply(this, arguments);
  if (DINO_INFO[key]) { setTimeout(scrollDetailIntoView, 0); }
  return ret;
};

/* 도감이 다른 경로(뒤로가기·모달 닫기)로 닫혀도 미리보기 리그를 즉시 정리 */
try {
  const m = $('#codexModal');
  if (m && window.MutationObserver) {
    const mo = new MutationObserver(function(){ try { if (!m.classList.contains('open')) teardownRig(); } catch (e) {} });
    mo.observe(m, { attributes: true, attributeFilter: ['class'] });
  }
} catch (e) {}
window.addEventListener('pagehide', function(){ try { teardownRig(); } catch (e) {} });

/* ================================================================ 공개 디버그/테스트 훅 */
window.CPL_V110 = {
  dino: DINO_INFO,
  preview(){
    try {
      return { active: !!(rig && rig.visible && rig.pet), key: rig ? rig.key : null, mounted: !!(rig && rig.canvas && rig.canvas.parentNode),
        frames: rig ? rig.frames : 0, tris: rig ? (rig.renderer.info.render.triangles || 0) : 0, rot: rig ? +(rig.rot || 0).toFixed(2) : 0,
        camPos: rig && rig.cam ? rig.cam.position.toArray().map(function(n){ return +n.toFixed(2); }) : null, camNear: rig && rig.cam ? +rig.cam.near.toFixed(2) : null, camFar: rig && rig.cam ? +rig.cam.far.toFixed(2) : null, camAspect: rig && rig.cam ? +rig.cam.aspect.toFixed(2) : null,
        drawBuf: rig && rig.renderer ? [rig.renderer.domElement.width, rig.renderer.domElement.height] : null,
        viewport: (function(){ try { if (!rig) return null; var v4 = new THREE.Vector4(); rig.renderer.getViewport(v4); return [v4.x, v4.y, v4.z, v4.w]; } catch (e) { return String(e); } })(), pr: rig ? rig.renderer.getPixelRatio() : null,
        canvas: rig && rig.canvas ? { w: rig.canvas.width, h: rig.canvas.height, cls: rig.canvas.className } : null };
    } catch (e) { return { err: String(e) }; }
  },
  dinoDetail(){ const det = $('#codexDetail'); return det ? { text: det.textContent.replace(/\s+/g, ' ').trim().slice(0, 400), aq: Array.from(det.querySelectorAll('.cd-aq')).map(n => n.textContent.replace(/\s+/g, ' ').trim()), hasPreview: !!det.querySelector('.cd-pet3d canvas'), desc: (det.querySelector('.cd-dino-desc') || {}).textContent || '' } : null; },
  teardown(){ teardownRig(); },
  snap(){ try { if (!rig || !rig.pet) return null; rig.renderer.render(rig.scene, rig.cam); return rig.canvas.toDataURL('image/png'); } catch (e) { return 'err:' + e; } },
  ndc(){ try { if (!rig || !rig.pet) return null; const out = {}; [[0, 0, 0], [0, 0.5, 0], [0, 1, 0], [1, 0.5, 0], [-1, 0.5, 0], [0, 0.5, 1], [0, 0.5, -1]].forEach(function (p) { const v = new THREE.Vector3(p[0], p[1], p[2]).project(rig.cam); out[p.join(',')] = [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)]; }); return out; } catch (e) { return String(e); } },
  scrollDetail(){ scrollDetailIntoView(); }
};
setTimeout(function(){ try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, window.CPL_V110); } catch (e) {} }, 0);

})(window.CPL);

;

/* ─── [6/10] petland-haptics.js ─── */
/* 📳 팡팡 펫 월드 (PANGPANG PET WORLD) v112 — 상용 햅틱·마이크로 쥬스 엔진 (window.CPL_HAPTICS)
   ---------------------------------------------------------------------------------------
   · Android Chrome/WebView : navigator.vibrate(pattern) 정밀 패턴 11종
   · iOS Safari · 데스크톱 · 헤드리스 : 조용한 no-op 폴백 — 어떤 환경에서도 예외 0
   · 과진동 절대 방지 : 전역 60ms + 액션별 최소 간격 (hit 90 · loot 80 · combo 140)
   · 설정 / 접근성 : localStorage 'cpl-haptics-v1'(기본 ON) · prefers-reduced-motion: reduce → 무음
                     · document.hidden → 차단(+ 진행 중인 진동 즉시 취소)
   · 자동 바인딩(가벼운 훅)
       1) navigator.vibrate 저수준 게이트 — 기존 코드의 직접 vibrate() 호출까지 전역 쿨다운·설정·접근성 적용
       2) [data-haptic="kind"] 위임 pointerdown → 해당 패턴 / 일반 버튼 → 8ms tap
          ([data-haptic="none"] · [data-no-haptic] → 무시)
       3) [data-haptic-toggle] → ON/OFF 토글 + 기존 #optVibration 스위치 ↔ CPL.game.settings.vibration 동기화
       4) visibilitychange(숨김 → 취소) · prefers-reduced-motion 변경 감지

   공개 API (window.CPL_HAPTICS)
     play(kind)          → boolean  11종 액션 패턴 재생 (쿨다운·설정·접근성 자동 검사)
     setEnabled(bool)    → boolean  진동 효과 ON/OFF 저장 + 기존 게임 설정 미러링
     isEnabled()         → boolean  사용자 설정값 (기본 true)
     status()            → object   현재 상태·패턴·쿨다운·통계 스냅샷(사본)
     cancel()            → boolean  진행 중인 진동 즉시 취소 (navigator.vibrate(0))
     isSupported()       → boolean  이 환경이 진동 API를 제공하는지
     patterns            → 11종 패턴 동결 사본
     cooldowns           → { global: 60, hit: 90, loot: 80, combo: 140 }

   패턴: tap 8 · hit 14 · crit [22,18,12] · dodge [10,22,18] · loot 12 · combo [8,14,8]
         eggHatch [30,30,40,30,65] · dinoRoar [45,25,45] · levelUp [20,20,20,20,50]
         bossPhase [50,30,80] · victory [25,30,25,30,60]
*/
(function(root){
'use strict';
if (!root) return;
if (root.CPL_HAPTICS) return; /* 중복 로드 멱등 */

var VERSION = '112';
var STORE_KEY = 'cpl-haptics-v1';
var GLOBAL_CD = 60;
var CD = { hit: 90, loot: 80, combo: 140 };

var PATTERNS = {
  tap: 8,
  hit: 14,
  crit: [22, 18, 12],
  dodge: [10, 22, 18],
  loot: 12,
  combo: [8, 14, 8],
  eggHatch: [30, 30, 40, 30, 65],
  dinoRoar: [45, 25, 45],
  levelUp: [20, 20, 20, 20, 50],
  bossPhase: [50, 30, 80],
  victory: [25, 30, 25, 30, 60]
};
var KINDS = Object.keys(PATTERNS);
var ALIAS = {};
(function(){
  for (var i = 0; i < KINDS.length; i++) {
    var kn = KINDS[i];
    ALIAS[kn] = kn;
    ALIAS[kn.toLowerCase()] = kn;
  }
  ALIAS.egg_hatch = 'eggHatch';
  ALIAS.dino_roar = 'dinoRoar';
  ALIAS.level_up = 'levelUp';
  ALIAS.boss_phase = 'bossPhase';
})();

/* ---------------- 환경 접근 (전부 예외 0 가드) ---------------- */
function doc(){ try { return root.document || (typeof document !== 'undefined' ? document : null); } catch (e) { return null; } }
function nav(){ try { return root.navigator || (typeof navigator !== 'undefined' ? navigator : null); } catch (e) { return null; } }
function store(){ try { return root.localStorage || (typeof localStorage !== 'undefined' ? localStorage : null); } catch (e) { return null; } }
function match(q){
  try { if (typeof root.matchMedia === 'function') return root.matchMedia(q); } catch (e) {}
  try { if (typeof matchMedia === 'function') return matchMedia(q); } catch (e) {}
  return null;
}
function nowMs(){ try { return Date.now(); } catch (e) { return 0; } }
function has(o, k){ try { return Object.prototype.hasOwnProperty.call(o, k); } catch (e) { return false; } }

/* ---------------- 상태 ---------------- */
var enabled = true;
var mqlRef = null;
var nativeInfo = null; /* { n: navigator, fn: 원본 navigator.vibrate } */
var nativeProbed = false; /* 미지원 환경 재탐색 방지(매 입력마다 프로퍼티 접근 0) */
var patched = false;   /* 저수준 게이트 장착 여부 */
var autoBound = false;
var lastAnyAt = null;
var lastKindAt = {};
var last = { kind: null, pattern: null, at: null, blocked: null };
var stats = {
  played: 0, blocked: 0, cooldown: 0, disabled: 0, reducedMotion: 0, hidden: 0,
  unsupported: 0, unknown: 0, rejected: 0, error: 0, legacyPlayed: 0, legacyBlocked: 0
};

/* ---------------- 설정 영속 (localStorage 'cpl-haptics-v1') ---------------- */
function readRaw(){
  var s = store(); if (!s) return null;
  try { var raw = s.getItem(STORE_KEY); return raw == null ? null : String(raw); } catch (e) { return null; }
}
function parseEnabled(raw){
  if (raw == null) return null;
  var v = raw;
  try { v = JSON.parse(raw); } catch (e) { /* 평문 값 폴백 */ }
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  if (typeof v === 'string') {
    var t = v.replace(/^\s+|\s+$/g, '').toLowerCase();
    if (t === 'true' || t === '1' || t === 'on') return true;
    if (t === 'false' || t === '0' || t === 'off') return false;
    return null;
  }
  if (v && typeof v === 'object' && typeof v.enabled === 'boolean') return v.enabled;
  return null;
}
function persist(){
  var s = store(); if (!s) return false;
  try { s.setItem(STORE_KEY, JSON.stringify({ enabled: enabled })); return true; } catch (e) { return false; }
}
function legacySetting(){
  /* 기존 게임 설정 CPL.game.settings.vibration (v96+ 코드·#optVibration 스위치) — 있으면 읽기만 한다 */
  try {
    var C = root.CPL;
    if (C && C.game && C.game.settings && typeof C.game.settings.vibration === 'boolean') {
      return C.game.settings.vibration !== false;
    }
  } catch (e) {}
  return null;
}
function mirrorLegacy(){
  /* 우리 설정을 바꿨을 때 기존 게임 스위치도 같은 값으로 맞춰 둔다(시각·이중 관문 불일치 방지) */
  try {
    var C = root.CPL;
    if (C && C.game && C.game.settings && typeof C.game.settings === 'object') {
      if (C.game.settings.vibration !== enabled) {
        C.game.settings.vibration = enabled;
        if (typeof C.save === 'function') C.save();
      }
    }
  } catch (e) {}
}

/* ---------------- 접근성 · 표시 상태 ---------------- */
function setupMotionWatch(){
  try {
    mqlRef = match('(prefers-reduced-motion: reduce)') || null;
    if (!mqlRef) return;
    var h = function(){ try { if (isReducedMotion()) cancel(); } catch (e) {} };
    if (typeof mqlRef.addEventListener === 'function') mqlRef.addEventListener('change', h);
    else if (typeof mqlRef.addListener === 'function') mqlRef.addListener(h);
  } catch (e) { mqlRef = null; }
}
function isReducedMotion(){
  try {
    if (mqlRef && typeof mqlRef.matches === 'boolean') return mqlRef.matches;
    var m = match('(prefers-reduced-motion: reduce)');
    return !!(m && m.matches);
  } catch (e) { return false; }
}
function isHidden(){
  var d = doc(); if (!d) return false;
  try { return d.hidden === true || d.visibilityState === 'hidden'; } catch (e) { return false; }
}

/* ---------------- 저수준 vibrate 게이트 ---------------- */
function ensureNative(){
  if (nativeInfo) return nativeInfo;
  if (nativeProbed) return null; /* 미지원 확정 — 이후 호출은 즉시 no-op */
  nativeProbed = true;
  var n = nav(); if (!n) return null;
  var fn = null;
  try { fn = n.vibrate; } catch (e) { fn = null; }
  if (typeof fn !== 'function') return null;
  if (fn.__cplHapticGate) { /* 이미 다른 인스턴스가 감쌈 — 이중 래핑 없이 그 게이트를 그대로 사용 */
    nativeInfo = { n: n, fn: fn };
    return nativeInfo;
  }
  nativeInfo = { n: n, fn: fn };
  var gate = function(pattern){
    try {
      if (pattern === 0 || pattern == null) return callNative(0); /* 취소는 항상 허용 */
      var now = nowMs();
      var reason = gateReason();
      if (reason) { last.blocked = reason; stats.legacyBlocked++; return false; }
      var cd = cooldownReason(null, now);
      if (cd) { last.blocked = cd; stats.legacyBlocked++; return false; }
      var ok = callNative(pattern);
      if (ok) { lastAnyAt = now; stats.legacyPlayed++; }
      return ok;
    } catch (e) { return false; }
  };
  gate.__cplHapticGate = true;
  try {
    n.vibrate = gate;
    patched = (n.vibrate === gate);
  } catch (e) { patched = false; }
  return nativeInfo;
}
function callNative(pattern){
  try {
    var info = nativeInfo || ensureNative();
    if (!info || typeof info.fn !== 'function') return false;
    var r = info.fn.call(info.n, pattern);
    return r !== false;
  } catch (e) { return false; }
}
function supported(){
  try { return !!(ensureNative() && nativeInfo && typeof nativeInfo.fn === 'function'); } catch (e) { return false; }
}

/* ---------------- 관문 · 쿨다운 ---------------- */
function gateReason(){
  if (!enabled) return 'disabled';
  if (isReducedMotion()) return 'reduced-motion';
  if (isHidden()) return 'hidden';
  if (!supported()) return 'unsupported';
  return null;
}
function cooldownReason(kind, now){
  if (lastAnyAt != null) {
    var g = now - lastAnyAt;
    if (g >= 0 && g < GLOBAL_CD) return 'cooldown:global';
  }
  if (kind) {
    var cd = CD[kind];
    if (cd) {
      var prev = lastKindAt[kind];
      if (prev != null) {
        var e = now - prev;
        if (e >= 0 && e < cd) return 'cooldown:' + kind;
      }
    }
  }
  return null;
}
function resolveKind(kind){
  if (typeof kind !== 'string') return null;
  if (has(ALIAS, kind)) return ALIAS[kind];
  var k = kind.replace(/^\s+|\s+$/g, '').toLowerCase();
  if (has(ALIAS, k)) return ALIAS[k];
  return null;
}
function block(reason){
  try {
    last.blocked = reason;
    stats.blocked++;
    if (reason === 'disabled') stats.disabled++;
    else if (reason === 'reduced-motion') stats.reducedMotion++;
    else if (reason === 'hidden') stats.hidden++;
    else if (reason === 'unsupported') stats.unsupported++;
    else if (reason === 'unknown') stats.unknown++;
    else if (reason === 'rejected') stats.rejected++;
    else if (reason === 'cooldown:global' || reason.indexOf('cooldown:') === 0) stats.cooldown++;
    else stats.error++;
  } catch (e) {}
}

/* ---------------- 공개 동작 ---------------- */
function play(kind){
  try {
    var k = resolveKind(kind);
    if (!k) { block('unknown'); return false; }
    var reason = gateReason();
    if (reason) { block(reason); return false; }
    var now = nowMs();
    var cd = cooldownReason(k, now);
    if (cd) { block(cd); return false; }
    var pat = PATTERNS[k];
    var arg = Array.isArray(pat) ? pat.slice() : pat;
    var ok = callNative(arg);
    if (!ok) { block('rejected'); return false; }
    lastAnyAt = now;
    lastKindAt[k] = now;
    last.kind = k;
    last.pattern = arg;
    last.at = now;
    last.blocked = null;
    stats.played++;
    return true;
  } catch (e) {
    block('error');
    return false;
  }
}

function cancel(){
  try {
    var info = ensureNative();
    if (!info) return false;
    var r = info.fn.call(info.n, 0);
    return r !== false;
  } catch (e) { return false; }
}

function setEnabled(v){
  var next = !!v;
  var changed = enabled !== next;
  enabled = next;
  persist();
  if (!enabled) cancel();
  mirrorLegacy();
  if (changed) {
    syncToggles();
    emitChange();
  }
  return enabled;
}

function isEnabled(){ return enabled; }

function copyPattern(p){ return Array.isArray(p) ? p.slice() : p; }
function copyPatterns(){
  var out = {};
  for (var i = 0; i < KINDS.length; i++) {
    var k = KINDS[i];
    out[k] = copyPattern(PATTERNS[k]);
  }
  return out;
}
function freezePatterns(){
  var out = {};
  for (var i = 0; i < KINDS.length; i++) {
    var k = KINDS[i];
    var p = PATTERNS[k];
    out[k] = Array.isArray(p) ? Object.freeze(p.slice()) : p;
  }
  return Object.freeze(out);
}

function status(){
  var sup = supported();
  var rm = isReducedMotion();
  var hid = isHidden();
  return {
    version: VERSION,
    storageKey: STORE_KEY,
    enabled: enabled,
    supported: sup,
    patched: patched,
    reducedMotion: rm,
    hidden: hid,
    effective: !!(enabled && !rm && !hid && sup),
    autoBound: autoBound,
    kinds: KINDS.slice(),
    patterns: copyPatterns(),
    cooldowns: { global: GLOBAL_CD, hit: CD.hit, loot: CD.loot, combo: CD.combo },
    lastKind: last.kind,
    lastPattern: copyPattern(last.pattern),
    lastAt: last.at,
    lastBlocked: last.blocked,
    stats: {
      played: stats.played, blocked: stats.blocked, cooldown: stats.cooldown,
      disabled: stats.disabled, reducedMotion: stats.reducedMotion, hidden: stats.hidden,
      unsupported: stats.unsupported, unknown: stats.unknown, rejected: stats.rejected,
      error: stats.error, legacyPlayed: stats.legacyPlayed, legacyBlocked: stats.legacyBlocked
    }
  };
}

/* ---------------- 자동 바인딩(가벼운 훅) ---------------- */
function closestOf(t, sel){
  try { return t && typeof t.closest === 'function' ? t.closest(sel) : null; } catch (e) { return null; }
}
function isDisabledEl(el){
  try { return el.disabled === true || (el.getAttribute && el.getAttribute('aria-disabled') === 'true'); } catch (e) { return false; }
}
function onPointerDown(ev){
  try {
    if (!ev) return;
    if (ev.isPrimary === false) return;
    var t = ev.target; if (!t) return;
    if (ev.pointerType === 'mouse' && typeof ev.button === 'number' && ev.button > 0) return;
    if (closestOf(t, '[data-no-haptic],[data-haptic="none"]')) return;
    var h = closestOf(t, '[data-haptic]');
    if (h) {
      if (isDisabledEl(h)) return;
      var kind = null;
      try { kind = h.getAttribute('data-haptic'); } catch (e) {}
      if (!kind) kind = 'tap';
      if (kind === 'none') return;
      play(kind);
      return;
    }
    var btn = closestOf(t, 'button,[role="button"],input[type="button"],input[type="submit"],.btn');
    if (btn) {
      if (isDisabledEl(btn)) return;
      play('tap');
    }
  } catch (e) {}
}
function onClick(ev){
  try {
    var t = ev && ev.target; if (!t) return;
    var tog = closestOf(t, '[data-haptic-toggle]');
    if (tog) {
      var tag = '', typ = '';
      try { tag = String(tog.tagName || '').toUpperCase(); } catch (e) {}
      try { typ = String(tog.type || '').toLowerCase(); } catch (e) {}
      var next = (tag === 'INPUT' && typ === 'checkbox') ? !!tog.checked : !enabled;
      setEnabled(next);
      if (next) play('tap');
      return;
    }
    var opt = closestOf(t, '#optVibration');
    if (opt) {
      /* 기존 게임 스위치(petland-arcade-ui) 클릭은 요소 핸들러 뒤 버블에서 도착하므로 토글된 값을 읽는다 */
      var legacy = legacySetting();
      if (legacy === true || legacy === false) {
        if (enabled !== legacy) {
          setEnabled(legacy);
          if (legacy) play('tap');
        }
      }
    }
  } catch (e) {}
}
function onVisibility(){
  try { if (isHidden()) cancel(); } catch (e) {}
}
function syncToggles(){
  var d = doc(); if (!d || typeof d.querySelectorAll !== 'function') return;
  try {
    var els = d.querySelectorAll('[data-haptic-toggle]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i]; if (!el) continue;
      var tag = '', typ = '';
      try { tag = String(el.tagName || '').toUpperCase(); } catch (e) {}
      try { typ = String(el.type || '').toLowerCase(); } catch (e) {}
      if (tag === 'INPUT' && typ === 'checkbox') el.checked = enabled;
      else if (typeof el.setAttribute === 'function') el.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    }
  } catch (e) {}
}
function emitChange(){
  try {
    var detail = { enabled: enabled, effective: !!(enabled && !isReducedMotion() && !isHidden() && supported()) };
    var ev = null;
    if (typeof root.CustomEvent === 'function') {
      ev = new root.CustomEvent('cpl-haptics-change', { detail: detail });
    } else {
      var d = doc();
      if (d && typeof d.createEvent === 'function') {
        ev = d.createEvent('CustomEvent');
        if (ev && typeof ev.initCustomEvent === 'function') ev.initCustomEvent('cpl-haptics-change', false, false, detail);
      }
    }
    if (ev && typeof root.dispatchEvent === 'function') root.dispatchEvent(ev);
  } catch (e) {}
}
function autoBind(){
  if (autoBound) return true;
  var d = doc();
  if (!d || typeof d.addEventListener !== 'function') return false;
  try {
    try { d.addEventListener('pointerdown', onPointerDown, { passive: true, capture: true }); }
    catch (e) { d.addEventListener('pointerdown', onPointerDown, true); }
    d.addEventListener('click', onClick, false);
    d.addEventListener('visibilitychange', onVisibility, false);
    autoBound = true;
  } catch (e) { autoBound = false; }
  return autoBound;
}

/* ---------------- 초기화 ---------------- */
(function init(){
  try {
    var parsed = parseEnabled(readRaw());
    if (parsed === true || parsed === false) enabled = parsed;
    else {
      var seed = legacySetting();
      if (seed === true || seed === false) enabled = seed;
    }
  } catch (e) {}
  try { setupMotionWatch(); } catch (e) {}
  try { ensureNative(); } catch (e) {}
  try { autoBind(); } catch (e) {}
  try { syncToggles(); } catch (e) {}
})();

root.CPL_HAPTICS = {
  version: VERSION,
  storageKey: STORE_KEY,
  patterns: freezePatterns(),
  cooldowns: Object.freeze({ global: GLOBAL_CD, hit: CD.hit, loot: CD.loot, combo: CD.combo }),
  play: play,
  cancel: cancel,
  setEnabled: setEnabled,
  isEnabled: isEnabled,
  isSupported: supported,
  status: status
};
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));

;

/* ─── [7/10] petland-onboarding.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v113 — 상용 FTUE 첫 30초 온보딩 + 미니게임 5종 1줄 팁 (window.CPL_FTUE)
   ------------------------------------------------------------------------------------------------
   · 3단계 초슬림 비차단 가이드 (거대 모달 없음 · 화면 가운데 안 가림 · pointer-events: none)
        1) 이동        — 조이스틱/화면 드래그를 '실제로' 움직이면 자동 완료
        2) 전투/교감   — 공격 버튼 또는 펫(#petRing) 터치 시 자동 완료
        3) 오락실/탐험 — 오락실(#btnArcade) 또는 월드맵(#mapBtn/#zoneChip) 터치 시 자동 완료
     매 단계 상단 1줄 콤팩트 배지(#FAF8F4 바탕 · #1E5B52 글자 · border 0 · text-shadow none)
     + 대상 컨트롤 위 비차단 펄스 링 + 완료 시 짧은 축하 토스트/팝(CPL_POP)/햅틱(CPL_HAPTICS)
     + 1탭 '건너뛰기' → 완료·건너뛰기 모두 localStorage 'cpl-ftue-v1'에 영구 저장(복귀 유저 방해 0)
   · 미니게임 5종 최초 방문 1줄 팁 — showTip(gameId) 또는 #arcadePlay[data-game] 자동 감지
        aqua · rush · survival · match3 · tileking — 각 게임 평생 1회만, 3.5초 자동 사라짐 + 1탭 닫기
   · 완전 안전/독립 — DOM · localStorage · CPL_HAPTICS · CPL_POP 부재/차단 시에도 예외 0
   공개 API (window.CPL_FTUE)
     start()            → status    안내 시작/재개 (완료·건너뛰기 유저에겐 아무것도 안 함)
     skip()             → status    1탭 건너뛰기 (완료와 동일하게 영구 저장)
     reset(opts)        → status    초기화 ({ keepTips:true } 면 게임 팁 기록은 유지)
     showTip(gameId, o) → boolean   최초 1회 1줄 팁 표시 (o.duration·o.force 선택)
     hideTip()          → void      현재 팁 닫기
     status()           → object    { done, skipped, active, step, stepIndex, stepId, total, tips, tip, ... }
     isDone()           → boolean
   · 자동 부팅: 필드 진입(+오프닝 시네마틱 종료) 후 1.2초 뒤 자동 start(). window.CPL_FTUE_NO_AUTO=true 면 끔.
   · 저장 형식: { v:1, done, skipped, step, completedAt, tips:{ aqua:ts, ... } } (단일 키 cpl-ftue-v1)
*/
(function (root) {
'use strict';
if (!root || root.CPL_FTUE) return;

var VERSION = '113';
var KEY = 'cpl-ftue-v1';
var TIP_MS = 3500;
var TICK_MS = 600;
var doc = root.document || null;
var hasDOM = !!(doc && typeof doc.createElement === 'function');

var STEPS = [
  { id: 'move',    msg: '조이스틱을 움직여 이동해요',        toast: '이동 완료!',     pop: '좋아요!',         sub: '이동 완료',       kind: 'combo',   haptic: 'tap' },
  { id: 'battle',  msg: '공격 버튼으로 펫과 교감해요',        toast: '교감 완료!',     pop: '좋아요!',         sub: '교감 완료',       kind: 'combo',   haptic: 'tap' },
  { id: 'explore', msg: '오락실 버튼으로 모험을 떠나요',      toast: '모험 준비 완료!', pop: '모험 준비 완료!', sub: '즐겁게 플레이해요', kind: 'levelup', haptic: 'levelUp' }
];

var TIPS = {
  aqua:     '초록=먹이 · 빨강=위험 · 부스트 홀드',
  rush:     '좌우 스와이프 · 통/게이트 쏘기',
  survival: '자동 공격 · 보석 모아 진화',
  match3:   '3개 연결 · 특수 블록 합체',
  tileking: '같은 3개 모으기 · 황금=보너스'
};

var TIP_ALIAS = {
  aqua3d: 'aqua', aqua3: 'aqua', aquarena: 'aqua', aqua3dgame: 'aqua',
  petrush: 'rush', rushgate: 'rush', petrushgate: 'rush',
  sv: 'survival', survivor: 'survival', petsurvival: 'survival',
  matchthree: 'match3', match3game: 'match3',
  tile: 'tileking', tilekingdom: 'tileking', tileking3: 'tileking'
};

var MOVE_CODES = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1 };
var STEP1_TARGETS = ['joyZone', 'joyBase', 'joyKnob'];
var STEP2_TARGETS = ['btnAttack', 'btnContext', 'petRing', 'petRingImg', 'petHpArc', 'poke'];
var STEP3_TARGETS = ['btnArcade', 'mapBtn', 'zoneChip', 'hmMap'];

/* ------------------------------------------------------------------ 상태 */
function freshState() {
  return { v: 1, done: false, skipped: false, step: 0, completedAt: 0, tips: {} };
}

function sanitize(o) {
  var s = freshState();
  if (!o || typeof o !== 'object') return s;
  s.done = !!(o.done === true || o.completed === true);
  s.skipped = !!o.skipped;
  var st = Number(o.step);
  if (!isFinite(st)) st = 0;
  st = Math.floor(st);
  if (st < 0) st = 0;
  if (st > 3) st = 3;
  if (st >= 3) s.done = true;
  s.step = s.done ? 3 : st;
  s.completedAt = (+o.completedAt) || 0;
  if (o.tips && typeof o.tips === 'object') {
    for (var k in TIPS) {
      if (Object.prototype.hasOwnProperty.call(TIPS, k) && o.tips[k]) s.tips[k] = (+o.tips[k]) || 1;
    }
  }
  return s;
}

function storeGet() {
  try { var s = root.localStorage; return s ? s.getItem(KEY) : null; } catch (e) { return null; }
}
function storeSet(v) {
  try { var s = root.localStorage; if (s) s.setItem(KEY, v); } catch (e) {}
}
function storeRemove() {
  try { var s = root.localStorage; if (s) s.removeItem(KEY); } catch (e) {}
}
function storageWorks() {
  try {
    var s = root.localStorage; if (!s) return false;
    var probe = 'cpl-ftue-probe';
    s.setItem(probe, '1'); s.removeItem(probe);
    return true;
  } catch (e) { return false; }
}

function loadState() {
  var raw = storeGet();
  if (!raw) return freshState();
  try { return sanitize(JSON.parse(raw)); } catch (e) { return freshState(); }
}
function persist() {
  try { storeSet(JSON.stringify(state)); } catch (e) {}
}

var STORAGE_OK = storageWorks();
var AUTO = (root.CPL_FTUE_NO_AUTO ? false : STORAGE_OK);
var state = loadState();

/* 이미 온보딩을 마친 유저(게임 세이브 creatorDone/onboardingDone) 판별 —
   페이지 로드·app.ready 시점의 게임 상태를 한 번만 스냅샷한다(신규 유저가 캐릭터를 고른 직후와 구분). */
var veteranChecked = false;
var veteranAtBoot = false;
function gameRef() { try { return (root.CPL && root.CPL.game) || null; } catch (e) { return null; } }
function gameDoneFlag(g) {
  if (!g || typeof g !== 'object') return false;
  return g.onboardingDone === true || g.onboarding_done === true || g.ftueDone === true || g.creatorDone === true;
}
function hasDoneFlagOnly(g) {
  if (!g || typeof g !== 'object') return false;
  return g.onboardingDone === true || g.onboarding_done === true || g.ftueDone === true;
}
function captureVeteran() {
  if (veteranChecked) return veteranAtBoot;
  var app = null;
  try { app = (root.CPL && root.CPL.app) || null; } catch (e) { app = null; }
  if (app && app.ready === true) {
    veteranChecked = true;
    veteranAtBoot = gameDoneFlag(gameRef());
  }
  return veteranAtBoot;
}
function isVeteranDone() {
  var g = gameRef();
  if (hasDoneFlagOnly(g)) return true; /* 진행 중 onboardingDone 플래그는 항상 우선 */
  captureVeteran();
  return veteranAtBoot;
}
function markVeteranDone() {
  state.done = true; state.skipped = false; state.step = 3;
  if (!state.completedAt) state.completedAt = Date.now();
  persist();
  rt.active = false; rt.pid = null; rt.fieldDwell = 0;
  hideBadge(); hideToast(); hideTip();
  return true;
}

var rt = {
  active: false,
  startedAt: 0,
  pid: null,
  sx: 0, sy: 0,
  els: null,
  ringTarget: null,
  badgeAbs: 0,
  toastTimer: 0,
  badgeTimer: 0,
  tipTimer: 0,
  tip: null,
  tickCount: 0,
  fieldDwell: 0,
  bound: false,
  timer: 0,
  styleTried: false
};

/* ------------------------------------------------------------------ 유틸 */
function byId(id) {
  if (!doc || !id) return null;
  try { return doc.getElementById ? doc.getElementById(id) : null; } catch (e) { return null; }
}
function hasClass(el, cls) {
  try { return !!(el && el.classList && el.classList.contains(cls)); } catch (e) { return false; }
}
function addClass(el, cls) { try { if (el && el.classList) el.classList.add(cls); } catch (e) {} }
function rmClass(el, cls) { try { if (el && el.classList) el.classList.remove(cls); } catch (e) {} }
function setAttr(el, k, v) { try { if (el && el.setAttribute) el.setAttribute(k, v); } catch (e) {} }
function getAttr(el, k) { try { return el && el.getAttribute ? el.getAttribute(k) : null; } catch (e) { return null; } }

function rectOf(el) {
  try {
    if (!el || typeof el.getBoundingClientRect !== 'function') return null;
    var r = el.getBoundingClientRect();
    if (!r || !(r.width > 0) || !(r.height > 0)) return null;
    return r;
  } catch (e) { return null; }
}

function later(fn, ms) {
  try { return setTimeout(fn, ms); } catch (e) { return 0; }
}
function cancelTimer(t) {
  try { if (t) clearTimeout(t); } catch (e) {}
}
function every(fn, ms) {
  try { return setInterval(fn, ms); } catch (e) { return 0; }
}

function prefersReduced() {
  try { return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
}

function closestIds(t, ids) {
  if (!t) return false;
  try {
    if (typeof t.closest === 'function') {
      for (var i = 0; i < ids.length; i++) { if (t.closest('#' + ids[i])) return true; }
      return false;
    }
  } catch (e) {}
  try {
    var cur = t;
    while (cur) {
      if (cur.id && ids.indexOf(cur.id) >= 0) return true;
      cur = cur.parentNode || null;
    }
  } catch (e) {}
  return false;
}

function normalizeTipId(v) {
  if (v == null) return '';
  var s = String(v).toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!s) return '';
  if (Object.prototype.hasOwnProperty.call(TIPS, s)) return s;
  if (Object.prototype.hasOwnProperty.call(TIP_ALIAS, s)) return TIP_ALIAS[s];
  return '';
}

/* ------------------------------------------------------------------ 스타일 (Clean UI · 플랫 원색 · border 0 · text-shadow none) */
var CSS = [
  '#cplFtueBadge{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 12px);z-index:2147481100;display:flex;align-items:center;gap:8px;max-width:calc(100vw - 16px);height:44px;padding:0 6px 0 7px;margin:0;border:0;border-radius:999px;background:#FAF8F4;background-image:none;color:#1E5B52;box-shadow:0 4px 14px rgba(18,44,42,.18);font-family:\'Noto Sans KR\',\'Pretendard\',\'Apple SD Gothic Neo\',\'Malgun Gothic\',sans-serif;font-size:13px;line-height:1;text-shadow:none;transform:translate(-50%,-8px);opacity:0;visibility:hidden;pointer-events:none;transition:opacity .18s ease,transform .18s ease,visibility 0s linear .18s;box-sizing:border-box;-webkit-tap-highlight-color:transparent;}',
  '#cplFtueBadge *{box-sizing:border-box;border:0;text-shadow:none;background-image:none;font-family:inherit;}',
  '#cplFtueBadge.on{opacity:1;visibility:visible;transform:translate(-50%,0);transition:opacity .18s ease,transform .18s ease,visibility 0s;}',
  '#cplFtueBadge .cplftue-no{flex:none;display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:#1E5B52;color:#FAF8F4;font-size:12px;font-weight:900;letter-spacing:0;line-height:1;}',
  '#cplFtueBadge .cplftue-msg{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:800;letter-spacing:-.2px;line-height:1.1;color:#1E5B52;text-shadow:none;}',
  '#cplFtueBadge .cplftue-skip{flex:none;display:inline-flex;align-items:center;justify-content:center;height:32px;min-height:32px;padding:0 11px;margin:0;border:0;border-radius:999px;background:#1E5B52;color:#FAF8F4;font:inherit;font-size:12px;font-weight:800;letter-spacing:-.1px;line-height:1;cursor:pointer;pointer-events:auto;text-shadow:none;appearance:none;-webkit-appearance:none;background-image:none;}',
  '#cplFtueBadge .cplftue-skip:active{transform:scale(.96);opacity:.9;}',
  '#cplFtueToast{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 64px);z-index:2147481100;max-width:calc(100vw - 24px);padding:9px 16px;margin:0;border:0;border-radius:999px;background:#1E5B52;color:#FAF8F4;box-shadow:0 4px 14px rgba(18,44,42,.2);font-family:\'Noto Sans KR\',\'Pretendard\',\'Apple SD Gothic Neo\',\'Malgun Gothic\',sans-serif;font-size:13px;font-weight:900;line-height:1.1;letter-spacing:-.2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:none;pointer-events:none;opacity:0;transform:translate(-50%,-6px);transition:opacity .16s ease,transform .16s ease;box-sizing:border-box;}',
  '#cplFtueToast.on{opacity:1;transform:translate(-50%,0);}',
  '#cplFtueRing{position:fixed;left:0;top:0;z-index:2147481000;border:0;border-radius:999px;pointer-events:none;box-shadow:inset 0 0 0 3px #1E5B52,0 0 0 4px rgba(30,91,82,.22);opacity:0;transform:translate(-50%,-50%) scale(.92);transition:opacity .15s ease;will-change:transform,opacity;box-sizing:border-box;}',
  '#cplFtueRing.on{opacity:1;animation:cplftuePulse 1.25s ease-in-out infinite;}',
  '@keyframes cplftuePulse{0%,100%{transform:translate(-50%,-50%) scale(.92)}50%{transform:translate(-50%,-50%) scale(1.08)}}',
  '#cplFtueTip{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 56px);z-index:2147481200;display:inline-flex;align-items:center;gap:7px;max-width:calc(100vw - 12px);padding:5px 12px 5px 6px;margin:0;border:0;border-radius:999px;background:#FAF8F4;background-image:none;color:#1E5B52;box-shadow:0 4px 14px rgba(18,44,42,.18);font-family:\'Noto Sans KR\',\'Pretendard\',\'Apple SD Gothic Neo\',\'Malgun Gothic\',sans-serif;font-size:12px;line-height:1;text-shadow:none;pointer-events:none;cursor:pointer;opacity:0;visibility:hidden;transform:translate(-50%,-6px);transition:opacity .16s ease,transform .16s ease,visibility 0s linear .16s;-webkit-tap-highlight-color:transparent;user-select:none;box-sizing:border-box;}',
  '#cplFtueTip *{box-sizing:border-box;border:0;text-shadow:none;background-image:none;font-family:inherit;}',
  '#cplFtueTip.on{opacity:1;visibility:visible;transform:translate(-50%,0);transition:opacity .16s ease,transform .16s ease,visibility 0s;}',
  '#cplFtueTip .cplftue-tip-tag{flex:none;display:inline-flex;align-items:center;height:22px;padding:0 7px;border-radius:999px;background:#1E5B52;color:#FAF8F4;font-size:12px;font-weight:900;letter-spacing:.2px;line-height:1;}',
  '#cplFtueTip .cplftue-tip-txt{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;font-weight:800;letter-spacing:-.2px;line-height:1.1;color:#1E5B52;}',
  '@media (prefers-reduced-motion: reduce){#cplFtueBadge,#cplFtueToast,#cplFtueTip{transition:none!important;}#cplFtueRing{animation:none!important;}}',
  /* 닫힘·비활성 잔류 0 — 꺼진 층은 어떤 경우에도 포인터를 가로채지 않는다 */
  '#cplFtueBadge:not(.on),#cplFtueToast:not(.on),#cplFtueTip:not(.on),#cplFtueRing:not(.on){pointer-events:none!important;}',
  '#cplFtueBadge:not(.on) .cplftue-skip{pointer-events:none!important;visibility:hidden;}'
].join('\n');

function ensureStyle() {
  if (!hasDOM || byId('cplFtueStyle')) return;
  try {
    var st = doc.createElement('style');
    st.id = 'cplFtueStyle';
    st.textContent = CSS;
    var host = doc.head || doc.body || doc.documentElement;
    if (host && host.appendChild) host.appendChild(st);
  } catch (e) {}
}

function elAlive(el) { try { return !!el && el.isConnected !== false; } catch (e) { return !!el; } }
function setHidden(el, hidden) {
  try { if (el && el.setAttribute) el.setAttribute('aria-hidden', hidden ? 'true' : 'false'); } catch (e) {}
}
function setTabIndex(el, on) {
  try { if (el && el.setAttribute) el.setAttribute('tabindex', on ? '0' : '-1'); } catch (e) {}
}

/* ------------------------------------------------------------------ DOM 생성 (지연 · 1회) */
function ensureDom() {
  if (!hasDOM) return false;
  try {
    ensureStyle();
    var host = doc.body || doc.documentElement;
    if (!host || !host.appendChild) return false;

    /* 외부에서 DOM이 치워졌으면 캐시를 버리고 다시 만든다(스테일 참조 방지) */
    if (rt.els && ((rt.els.badge && !elAlive(rt.els.badge)) || (rt.els.ring && !elAlive(rt.els.ring)) ||
        (rt.els.toast && !elAlive(rt.els.toast)) || (rt.els.tip && !elAlive(rt.els.tip)))) {
      rt.els = null;
    }
    if (!rt.els) rt.els = {};

    if (!rt.els.badge && !byId('cplFtueBadge')) {
      var b = doc.createElement('div');
      b.id = 'cplFtueBadge'; b.className = 'cplftue-badge';
      setAttr(b, 'role', 'status'); setAttr(b, 'aria-live', 'polite'); setAttr(b, 'data-cpl', 'ftue-badge');
      setHidden(b, true);

      var no = doc.createElement('span');
      no.id = 'cplFtueNo'; no.className = 'cplftue-no'; no.textContent = '1';
      setAttr(no, 'aria-hidden', 'true');

      var msg = doc.createElement('span');
      msg.id = 'cplFtueMsg'; msg.className = 'cplftue-msg'; msg.textContent = STEPS[0].msg;

      var sk = doc.createElement('button');
      sk.id = 'cplFtueSkip'; sk.className = 'cplftue-skip'; sk.type = 'button'; sk.textContent = '건너뛰기';
      setAttr(sk, 'aria-label', '첫 안내 건너뛰기');
      setTabIndex(sk, false);
      if (sk.addEventListener) sk.addEventListener('click', onSkipClick, false);

      b.appendChild(no); b.appendChild(msg); b.appendChild(sk);
      host.appendChild(b);
      rt.els.badge = b; rt.els.no = no; rt.els.msg = msg; rt.els.skip = sk;
    } else if (!rt.els.badge) {
      rt.els.badge = byId('cplFtueBadge'); rt.els.no = byId('cplFtueNo'); rt.els.msg = byId('cplFtueMsg'); rt.els.skip = byId('cplFtueSkip');
    }

    if (!rt.els.ring && !byId('cplFtueRing')) {
      var rg = doc.createElement('div');
      rg.id = 'cplFtueRing'; rg.className = 'cplftue-ring';
      setAttr(rg, 'aria-hidden', 'true');
      host.appendChild(rg);
      rt.els.ring = rg;
    } else if (!rt.els.ring) rt.els.ring = byId('cplFtueRing');

    if (!rt.els.toast && !byId('cplFtueToast')) {
      var ts = doc.createElement('div');
      ts.id = 'cplFtueToast'; ts.className = 'cplftue-toast';
      setAttr(ts, 'role', 'status'); setAttr(ts, 'aria-live', 'polite');
      setHidden(ts, true);
      host.appendChild(ts);
      rt.els.toast = ts;
    } else if (!rt.els.toast) rt.els.toast = byId('cplFtueToast');

    if (!rt.els.tip && !byId('cplFtueTip')) {
      var tp = doc.createElement('div');
      tp.id = 'cplFtueTip'; tp.className = 'cplftue-tip';
      setAttr(tp, 'role', 'button'); setAttr(tp, 'aria-live', 'polite');
      setTabIndex(tp, false);
      setHidden(tp, true);
      tp.addEventListener('click', onTipClick, false);
      tp.addEventListener('keydown', onTipKey, false);

      var tag = doc.createElement('span');
      tag.className = 'cplftue-tip-tag'; tag.textContent = 'TIP';
      var txt = doc.createElement('span');
      txt.className = 'cplftue-tip-txt'; txt.textContent = '';
      tp.appendChild(tag); tp.appendChild(txt);
      host.appendChild(tp);
      rt.els.tip = tp; rt.els.tipTag = tag; rt.els.tipTxt = txt;
    } else if (!rt.els.tip) {
      rt.els.tip = byId('cplFtueTip');
      rt.els.tipTag = rt.els.tip && rt.els.tip.children ? rt.els.tip.children[0] : null;
      rt.els.tipTxt = rt.els.tip && rt.els.tip.children ? rt.els.tip.children[1] : null;
    }
    return true;
  } catch (e) { return false; }
}

/* ------------------------------------------------------------------ 위치 (HUD 겹침 0) */
var PROTECT_IDS = ['btnAttack', 'btnContext', 'btnSkill', 'btnDodge', 'btnJump', 'btnArcade', 'mapBtn', 'zoneChip', 'petRing', 'btnArena', 'btnCafe', 'btnBag', 'btnMenu', 'btnHudMenu', 'chatBtn', 'codexChip', 'joyBase'];
function rectsHit(a, b) {
  return !!(a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top);
}
/* 본게임 핵심 버튼·HUD 박스와 겹치면 그 아래로 밀어 낸다(가림 0)
   v150(#44069): 돌발 레이드 배너·필드 토스트도 장애물에 포함 — 신규 세이브 첫 판에서
   '① 조이스틱을 움직여 이동해요' 알약(top 194..238)이 배너(top 196..230)와 6px 겹치던 문제 완치. */
function overlayBlocks(top, w, h, left) {
  var out = [], box = { left: left, right: left + w, top: top, bottom: top + h };
  try {
    var bn = byId('fieldRaidBanner');
    if (bn && hasClass(bn, 'on')) { var br = rectOf(bn); if (br && rectsHit(box, br)) out.push(Math.ceil(br.bottom) + 10); } /* frbPop scale 1.06 여유 */
    var ts = doc.querySelectorAll ? doc.querySelectorAll('#toastLayer .v9-toast.on, #fieldToast') : null;
    if (ts) for (var i = 0; i < ts.length; i++) { var tr = rectOf(ts[i]); if (tr && rectsHit(box, tr)) out.push(Math.ceil(tr.bottom) + 8); }
  } catch (e) {}
  var m = 0; for (var k = 0; k < out.length; k++) if (out[k] > m) m = out[k];
  return m;
}
function avoidCore(top, estW, estH) {
  try {
    var vw = root.innerWidth || 360, vh = root.innerHeight || 640;
    var w = Math.min(estW || 320, vw - 16), h = estH || 44;
    var left = Math.round((vw - w) / 2);
    var y = Math.max(0, Math.round(top));
    for (var pass = 0; pass < 6; pass++) {
      var box = { left: left, right: left + w, top: y, bottom: y + h };
      var push = overlayBlocks(y, w, h, left);
      for (var i = 0; i < PROTECT_IDS.length; i++) {
        var el = byId(PROTECT_IDS[i]);
        if (!el) continue;
        var r = rectOf(el);
        if (!r) continue;
        if (rectsHit(box, r) && r.bottom + 8 > push) push = r.bottom + 8;
      }
      if (!push) break;
      y = Math.round(push);
    }
    if (y + h > vh - 8) y = Math.max(0, vh - 8 - h);
    return y;
  } catch (e) { return top; }
}
function notifyToast() {
  try { if (root.CPL && root.CPL.V125 && root.CPL.V125.placeFieldToast) root.CPL.V125.placeFieldToast(); } catch (e) {}
}
function placeBadge() {
  if (!rt.els || !rt.els.badge) return;
  try {
    var abs = 0;
    var tl = byId('hudTL'), tr = byId('hudTR');
    var r1 = rectOf(tl), r2 = rectOf(tr);
    var maxBottom = 0;
    if (r1) maxBottom = Math.max(maxBottom, r1.bottom);
    if (r2) maxBottom = Math.max(maxBottom, r2.bottom);
    if (hasClass(doc.body, 'mode-field')) {
      abs = maxBottom > 0 ? Math.round(maxBottom + 8) : 12;
      abs = avoidCore(abs, 320, 44);
    }
    if (abs > 0) { rt.els.badge.style.top = abs + 'px'; rt.badgeAbs = abs; }
    else { rt.els.badge.style.top = ''; rt.badgeAbs = 0; }
    placeToast();
    notifyToast(); /* v150: 배지가 내려가면 필드 토스트도 같은 프레임에 그 아래로 */
  } catch (e) {}
}

function placeToast() {
  if (!rt.els || !rt.els.toast) return;
  try {
    if (rt.badgeAbs > 0) {
      var y = avoidCore(rt.badgeAbs + 52, 240, 32);
      rt.els.toast.style.top = y + 'px';
    } else rt.els.toast.style.top = '';
  } catch (e) {}
}

function pickRingTarget(idx) {
  try {
    if (idx === 0) {
      var jb = byId('joyBase');
      if (rectOf(jb)) return jb;
      var jz = byId('joyZone'); if (rectOf(jz)) return jz;
      return jb || jz;
    }
    if (idx === 1) {
      var a = byId('btnAttack'); if (rectOf(a)) return a;
      var p = byId('petRing'); return p || a;
    }
    var ar = byId('btnArcade'); if (rectOf(ar)) return ar;
    var mp = byId('mapBtn'); if (rectOf(mp)) return mp;
    return ar || mp || byId('zoneChip');
  } catch (e) { return null; }
}

function placeRing() {
  if (!rt.els || !rt.els.ring) return;
  var ring = rt.els.ring;
  try {
    var r = rectOf(rt.ringTarget);
    if (!r) { rmClass(ring, 'on'); return; }
    var pad = 8;
    var w = Math.min(Math.round(r.width + pad * 2), 148);
    var h = Math.min(Math.round(r.height + pad * 2), 148);
    ring.style.width = w + 'px';
    ring.style.height = h + 'px';
    ring.style.left = Math.round(r.left + r.width / 2) + 'px';
    ring.style.top = Math.round(r.top + r.height / 2) + 'px';
    ring.style.borderRadius = (Math.abs(w - h) < 12) ? '50%' : '20px';
    addClass(ring, 'on');
  } catch (e) {}
}

function hideRing() {
  rt.ringTarget = null;
  try { if (rt.els && rt.els.ring) { rmClass(rt.els.ring, 'on'); setHidden(rt.els.ring, true); } } catch (e) {}
}

/* ------------------------------------------------------------------ 표시/숨김 */
function hideBadge() {
  cancelTimer(rt.badgeTimer); rt.badgeTimer = 0;
  try {
    if (rt.els && rt.els.badge) {
      rmClass(rt.els.badge, 'on');
      setHidden(rt.els.badge, true);
      if (rt.els.skip) setTabIndex(rt.els.skip, false);
    }
  } catch (e) {}
  hideRing();
  notifyToast(); /* v150: 배지가 사라지면 토스트가 제자리로 */
}
/* v150: 레이드 배너·토스트·카드 접기/펼치기로 HUD 가 바뀌는 같은 프레임에 배지를 다시 계산 */
function reposition() {
  try { if (rt.active) { placeBadge(); placeRing(); } } catch (e) {}
}

function showToast(text, ms) {
  if (!hasDOM) return;
  if (!ensureDom()) return;
  try {
    var el = rt.els.toast; if (!el) return;
    el.textContent = String(text == null ? '' : text);
    addClass(el, 'on');
    setHidden(el, false);
    placeToast();
    cancelTimer(rt.toastTimer);
    rt.toastTimer = later(hideToast, ms || 1200);
  } catch (e) {}
}

function hideToast() {
  cancelTimer(rt.toastTimer); rt.toastTimer = 0;
  try {
    if (rt.els && rt.els.toast) {
      rmClass(rt.els.toast, 'on');
      setHidden(rt.els.toast, true);
    }
  } catch (e) {}
}

/* ------------------------------------------------------------------ 사운드/쥬스 (옵셔널) */
function playHaptic(kind) {
  var played = false;
  try {
    var H = root.CPL_HAPTICS;
    if (H && typeof H.play === 'function') { H.play(kind || 'tap'); played = true; }
  } catch (e) {}
  if (played) return;
  try {
    if (prefersReduced()) return;
    if (doc && doc.hidden) return;
    var st = root.CPL && root.CPL.game && root.CPL.game.settings;
    if (st && st.vibration === false) return;
    var nav = root.navigator;
    if (nav && typeof nav.vibrate === 'function') {
      if (kind === 'levelUp' || kind === 'victory') nav.vibrate([18, 22, 18, 22, 36]);
      else nav.vibrate(10);
    }
  } catch (e) {}
}

function showPop(def) {
  try {
    var P = root.CPL_POP;
    if (P && typeof P.show === 'function') P.show(def.pop, def.sub, def.kind);
  } catch (e) {}
}

function celebrate(idx, final) {
  var def = STEPS[idx] || STEPS[2];
  showToast(final ? '모험 준비 완료!' : def.toast, final ? 1700 : 1200);
  showPop(def);
  playHaptic(def.haptic);
}

/* ------------------------------------------------------------------ 단계 렌더/완료 */
function renderStep() {
  if (!rt.active) return;
  if (!ensureDom()) return;
  var idx = Math.max(0, Math.min(2, state.step));
  var def = STEPS[idx];
  try {
    if (rt.els.no) rt.els.no.textContent = String(idx + 1);
    if (rt.els.msg) rt.els.msg.textContent = def.msg;
    if (rt.els.badge) {
      setAttr(rt.els.badge, 'data-step', def.id);
      addClass(rt.els.badge, 'on');
      setHidden(rt.els.badge, false);
      if (rt.els.skip) setTabIndex(rt.els.skip, true);
    }
    rt.ringTarget = pickRingTarget(idx);
    placeBadge(); placeRing();
    later(function () { if (rt.active && state.step === idx) { placeBadge(); placeRing(); } }, 60);
    later(function () { if (rt.active && state.step === idx) { placeBadge(); placeRing(); } }, 260);
  } catch (e) {}
}

function completeStep(reason) {
  if (!rt.active) return false;
  var idx = state.step;
  if (idx < 0 || idx > 2) return false;
  rt.pid = null;
  if (idx >= 2) { finishAll(reason); return true; }
  state.step = idx + 1;
  persist();
  celebrate(idx, false);
  renderStep();
  return true;
}

function finishAll(reason) {
  state.done = true; state.skipped = false; state.step = 3; state.completedAt = Date.now();
  persist();
  rt.active = false; rt.pid = null;
  hideRing();
  try {
    if (rt.els && rt.els.badge) {
      if (rt.els.no) rt.els.no.textContent = '3';
      if (rt.els.msg) rt.els.msg.textContent = '모험 준비 완료!';
      setAttr(rt.els.badge, 'data-step', 'done');
      addClass(rt.els.badge, 'on');
      setHidden(rt.els.badge, false);
      if (rt.els.skip) setTabIndex(rt.els.skip, false);
    }
  } catch (e) {}
  celebrate(2, true);
  cancelTimer(rt.badgeTimer);
  rt.badgeTimer = later(function () { if (!rt.active) hideBadge(); }, 1400);
  return true;
}

/* ------------------------------------------------------------------ 공개 API */
function status() {
  var si = state.done ? 3 : Math.max(0, Math.min(2, state.step));
  var def = state.done ? null : STEPS[si];
  var tips = {};
  try {
    for (var k in state.tips) if (Object.prototype.hasOwnProperty.call(state.tips, k)) tips[k] = state.tips[k];
  } catch (e) {}
  return {
    version: VERSION,
    key: KEY,
    done: !!state.done,
    skipped: !!state.skipped,
    active: !!rt.active,
    step: state.done ? 3 : si + 1,
    stepIndex: si,
    stepId: state.done ? 'done' : def.id,
    total: STEPS.length,
    completedAt: state.completedAt || 0,
    tips: tips,
    tip: rt.tip ? rt.tip.id : null,
    auto: !!AUTO,
    veteran: !!veteranAtBoot
  };
}

function isDone() { return !!state.done; }

function start(opts) {
  if (state.done) return status();
  try { if (root.CPL && root.CPL.app && root.CPL.app.ready !== true) return status(); } catch (e) {}
  captureVeteran();
  if (!veteranChecked && !(root.CPL && root.CPL.app)) { veteranChecked = true; veteranAtBoot = gameDoneFlag(gameRef()); }
  if (isVeteranDone()) { markVeteranDone(); return status(); }
  if (rt.active) { renderStep(); return status(); }
  if (!hasDOM) return status();
  if (!doc.body && !doc.documentElement) return status();
  if (!ensureDom()) return status();
  rt.active = true;
  rt.pid = null;
  rt.startedAt = Date.now();
  rt.fieldDwell = 0;
  renderStep();
  return status();
}

function onSkipClick(e) {
  try { if (e && e.stopPropagation) e.stopPropagation(); } catch (er) {}
  skip();
}

function skip() {
  if (state.done) { rt.active = false; rt.pid = null; hideBadge(); hideTip(); return status(); }
  state.done = true; state.skipped = true; state.step = 3;
  if (!state.completedAt) state.completedAt = Date.now();
  persist();
  rt.active = false; rt.pid = null; rt.fieldDwell = 0;
  hideBadge();
  hideTip();
  try { showToast('첫 안내를 건너뛰었어요', 1200); } catch (e) {}
  playHaptic('tap');
  return status();
}

function reset(opts) {
  var keepTips = !!(opts && opts.keepTips);
  var oldTips = state.tips;
  state = freshState();
  if (keepTips && oldTips) state.tips = oldTips;
  if (opts && opts.force) { veteranChecked = true; veteranAtBoot = false; } /* QA·강제 재노출 */
  else if (opts && opts.recheckVeteran) { veteranChecked = false; veteranAtBoot = false; }
  try {
    if (keepTips) persist(); else storeRemove();
  } catch (e) {}
  rt.active = false; rt.pid = null; rt.fieldDwell = 0; rt.tickCount = 0; rt.startedAt = 0; rt.badgeAbs = 0;
  hideBadge();
  hideToast();
  hideTip();
  return status();
}

/* ------------------------------------------------------------------ 미니게임 1줄 팁 */
function onTipClick(e) {
  try { if (e && e.stopPropagation) e.stopPropagation(); } catch (er) {}
  hideTip();
}
function onTipKey(e) {
  try {
    var k = (e && (e.key || e.code)) || '';
    if (k === 'Enter' || k === ' ' || k === 'Space' || k === 'Spacebar') {
      if (e.preventDefault) e.preventDefault();
      hideTip();
    }
  } catch (er) {}
}

function showTip(gameId, opts) {
  opts = opts || {};
  var id = normalizeTipId(gameId);
  if (!id) return false;
  if (!hasDOM) return false;
  var force = !!opts.force;
  if (!force && state.tips[id]) return false;
  if (!ensureDom()) return false;
  if (!force) { state.tips[id] = Date.now(); persist(); }
  try {
    var el = rt.els.tip;
    if (!el) return false;
    if (rt.els.tipTag) rt.els.tipTag.textContent = 'TIP';
    if (rt.els.tipTxt) rt.els.tipTxt.textContent = TIPS[id];
    setAttr(el, 'data-game', id);
    setAttr(el, 'aria-label', TIPS[id] + ' — 탭하여 닫기');
    addClass(el, 'on');
    setHidden(el, false);
    setTabIndex(el, true);
    rt.tip = { id: id, startedAt: Date.now() };
    cancelTimer(rt.tipTimer);
    var dur = (opts.duration > 0) ? opts.duration : TIP_MS;
    rt.tipTimer = later(function () { hideTip(); }, dur);
    return true;
  } catch (e) { return false; }
}

function hideTip() {
  cancelTimer(rt.tipTimer); rt.tipTimer = 0;
  rt.tip = null;
  try {
    if (rt.els && rt.els.tip) {
      rmClass(rt.els.tip, 'on');
      setHidden(rt.els.tip, true);
      setTabIndex(rt.els.tip, false);
    }
  } catch (e) {}
}

/* ------------------------------------------------------------------ 입력 감지 (비차단 · capture) */
function onPointerDown(e) {
  try {
    if (rt.tip) hideTip(); /* 1줄 팁은 어디를 탭해도 닫힌다(팁 자체는 pointer-events:none → 게임 조작 통과) */
    if (!rt.active) return;
    var t = e && e.target;
    if (closestIds(t, ['cplFtueSkip', 'cplFtueTip'])) return;
    var idx = state.step;
    if (idx === 0) {
      if (closestIds(t, STEP1_TARGETS)) {
        rt.pid = (e.pointerId !== undefined) ? e.pointerId : 1;
        rt.sx = (+e.clientX) || 0;
        rt.sy = (+e.clientY) || 0;
      }
    } else if (idx === 1) {
      if (closestIds(t, STEP2_TARGETS)) completeStep('pointer');
    } else if (idx === 2) {
      if (closestIds(t, STEP3_TARGETS)) completeStep('pointer');
    }
  } catch (err) {}
}

function onPointerMove(e) {
  try {
    if (!rt.active || state.step !== 0 || rt.pid === null) return;
    var pid = (e.pointerId !== undefined) ? e.pointerId : 1;
    if (pid !== rt.pid) return;
    var dx = ((+e.clientX) || 0) - rt.sx;
    var dy = ((+e.clientY) || 0) - rt.sy;
    if (dx * dx + dy * dy >= 400) completeStep('drag'); /* 20px 이상 실제로 밀었을 때 */
  } catch (err) {}
}

function onPointerUp(e) {
  try {
    if (rt.pid === null) return;
    var pid = (e && e.pointerId !== undefined) ? e.pointerId : 1;
    if (pid === rt.pid) rt.pid = null;
  } catch (err) {}
}

function onKeyDown(e) {
  try {
    if (!rt.active || !e) return;
    var tag = (e.target && e.target.tagName) ? String(e.target.tagName).toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    var code = e.code || e.key || '';
    if (state.step === 0 && MOVE_CODES[code]) completeStep('key');
    else if (state.step === 1 && (code === 'KeyF' || code === 'KeyE')) completeStep('key');
  } catch (err) {}
}

function onClickCapture(e) {
  try {
    if (!rt.active) return;
    var t = e && e.target;
    if (state.step === 1 && closestIds(t, STEP2_TARGETS)) completeStep('click');
    else if (state.step === 2 && closestIds(t, STEP3_TARGETS)) completeStep('click');
  } catch (err) {}
}

function onResize() {
  try {
    if (rt.active) { placeBadge(); placeRing(); }
  } catch (e) {}
}

function onVisibility() {
  try { if (doc && doc.hidden) { rt.pid = null; } } catch (e) {}
}

function onStorage(e) {
  try {
    if (e && e.key && e.key !== KEY) return;
    var s = loadState();
    if (s.done) {
      state.done = true; state.skipped = s.skipped; state.step = 3; state.completedAt = s.completedAt;
      rt.active = false; rt.pid = null;
      hideBadge();
    }
  } catch (err) {}
}

function bind() {
  if (!hasDOM || rt.bound) return;
  rt.bound = true;
  try {
    doc.addEventListener('pointerdown', onPointerDown, true);
    doc.addEventListener('pointermove', onPointerMove, true);
    doc.addEventListener('pointerup', onPointerUp, true);
    doc.addEventListener('pointercancel', onPointerUp, true);
    doc.addEventListener('keydown', onKeyDown, true);
    doc.addEventListener('click', onClickCapture, true);
    doc.addEventListener('visibilitychange', onVisibility, false);
    if (root.addEventListener) {
      root.addEventListener('resize', onResize, true);
      root.addEventListener('orientationchange', onResize, true);
      root.addEventListener('storage', onStorage, false);
    }
  } catch (e) {}
}

/* ------------------------------------------------------------------ 자동 부팅 · 감지 */
function fieldReady() {
  try {
    if (!doc || doc.hidden) return false;
    var app = root.CPL && root.CPL.app;
    var field = false;
    if (app && app.mode) field = (app.mode === 'field');
    else if (doc.body && doc.body.classList) field = hasClass(doc.body, 'mode-field');
    if (!field) return false;
    var cut = root.CPL && root.CPL.D && root.CPL.D.V96 && root.CPL.D.V96.cut;
    if (cut && cut.active) return false; /* 15초 오프닝 시네마틱 중엔 띄우지 않는다 */
    return true;
  } catch (e) { return false; }
}

function detectArcadeGame() {
  try {
    var p = byId('arcadePlay');
    if (p) {
      var shown = hasClass(p, 'show') || getAttr(p, 'aria-hidden') === 'false';
      if (shown) {
        var g = getAttr(p, 'data-game');
        if (g) return g;
      }
    }
    var app = root.CPL && root.CPL.app;
    if (app && app.mode === 'arcade') {
      var W = root.CPL && root.CPL.W;
      var AR = (W && W.arcade) || (root.CPL && root.CPL.arcade);
      if (AR && AR.active) return AR.active;
    }
  } catch (e) {}
  return null;
}

function tick() {
  try {
    if (!hasDOM || !doc) return;
    if (doc.hidden) return;

    /* 0) 이미 온보딩을 마친 유저에겐 다시 띄우지 않는다 */
    captureVeteran();
    if (!state.done && isVeteranDone()) markVeteranDone();

    /* 1) 자동 부팅: 필드 진입 + 시네마틱 종료 후 2틱(≈1.2초) 대기 */
    if (!state.done && AUTO && !rt.active) {
      if (fieldReady()) {
        rt.fieldDwell++;
        if (rt.fieldDwell >= 2) start();
      } else {
        rt.fieldDwell = 0;
      }
    } else if (rt.active) {
      var app = root.CPL && root.CPL.app;
      if (state.step === 0 && app) {
        var jx = 0, jz = 0;
        try { jx = (+(app.joy && app.joy.x)) || 0; jz = (+(app.joy && app.joy.z)) || 0; } catch (e) {}
        if (jx * jx + jz * jz >= 0.16) completeStep('joy');
        var keys = app.keys;
        if (rt.active && state.step === 0 && keys) {
          for (var k in MOVE_CODES) { if (keys[k]) { completeStep('key'); break; } }
        }
      }
      if (rt.active && state.step === 2) {
        if (app && app.mode === 'arcade') completeStep('mode');
        if (rt.active) {
          var hub = byId('arcadeHubModal'); if (hub && hasClass(hub, 'open')) completeStep('hub');
        }
        if (rt.active) {
          var wm = byId('worldMapModal'); if (wm && hasClass(wm, 'open')) completeStep('map');
        }
      }
      if (rt.active) {
        rt.tickCount++;
        placeRing();
        if ((rt.tickCount % 4) === 0) placeBadge();
      }
    }

    /* 2) 미니게임 최초 방문 1줄 팁 자동 감지 */
    if (AUTO) {
      var gid = detectArcadeGame();
      if (gid) showTip(gid);
    }
  } catch (e) {}
}

function boot() {
  if (!hasDOM) return;
  try { bind(); } catch (e) {}
  if (AUTO) {
    try { rt.timer = every(tick, TICK_MS); } catch (e) {}
  }
}

try { boot(); } catch (e) {}

root.CPL_FTUE = {
  version: VERSION,
  storageKey: KEY,
  steps: STEPS.map(function (s) { return { id: s.id, msg: s.msg }; }),
  tips: (function () { var o = {}; for (var k in TIPS) if (Object.prototype.hasOwnProperty.call(TIPS, k)) o[k] = TIPS[k]; return o; })(),
  start: start,
  skip: skip,
  reset: reset,
  showTip: showTip,
  hideTip: hideTip,
  reposition: reposition,
  status: status,
  isDone: isDone
};
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));

;

/* ─── [8/10] petland-retention.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v11.3 — 상용 리텐션 엔진 (window.CPL_RETENTION)
   ---------------------------------------------------------------------------------------
   펫랜드 리텐션 루프를 한 파일로 독립 구현 — 기존 파일(index.html · CSS · JS) 무접촉.
   · 저장: localStorage 'cpl-retention-v1' 전용 키 (게임 세이브 cube-pet-land-v37-save 와 무관 · 깨진 데이터 자동 복구 · 예외 0)
   · v129: 깨진/구버전 JSON 은 원문을 'cpl-retention-v1-corrupt' 에 백업한 뒤 복구(다음 저장으로 원문 유실 0) ·
           __proto__/toString 같은 상속 키 미션 id 거부(Object.create(null) 맵) · 과대 배열 순회 상한 · 시계 되돌림 시 lastSeenAt 유지
   · 날짜 기준: Asia/Seoul(UTC+9) YYYY-MM-DD · 자정마다 일일 미션 자동 리롤

   ① 7일 연속 출석 달력 — 하루 1칸 · 연속 접속 시 다음 칸(1→7) · 끊기면 1일차부터 · 7일차 대보상
        DAY1 코인 200 / DAY2 간식 3 / DAY3 부적 2 / DAY4 코인 350+간식 2 / DAY5 펫 알 1
        DAY6 부적 2+진화 사탕 2 / DAY7 대보상(코인 1000+보석 100+황금 진화 사탕 1+희귀+ 확정 알 1)
   ② 복귀 보너스 — 마지막 접속 후 24시간 이상 미접속 → 복귀 선물 / 72시간(3일) 이상 → 장기 복귀 대선물
        같은 미접속 회차는 중복 수령 불가(claimedEpisodes 로 차단). begin() · open() · visibilitychange 시 자동 감지.
   ③ 일일 미션 3종 — 날짜 키 시드(FNV-1a + mulberry32)로 결정적 로테이션
        슬롯 A(전투: 처치·던전 층·보스·포획) / 슬롯 B(오락실: 1판·1승·2판) / 슬롯 C(양육: 교감·알 부화·코인 모으기)
        track(eventKey, amount) 로 진행도 누적 → claim(id) / claimAll() → 안전 보상 지급
        CPL 준비 시 즉시 지급(코인·간식·부적·사탕·보석·티켓·알 부화) · 없으면 queue 에 보관 → CPL 생기면 flushQueue 자동 지급
        pendingCount() / pendingParts() → 메뉴 레드닷 배지 수
   ④ 상용 1톤 UI 시트 open() / close() — DESIGN-RULES 준수
        표면 #FAF8F4 완전 불투명 웜 크림 · 포인트 #1E5B52 딥틸 · border:0 · backdrop-filter:none · text-shadow:none
        터치 44px+ · tabular-nums · 플랫 × · 기존 3D/아트팩 비트맵 아이콘만 사용(단색 선 SVG 0)
        CPL_HAPTICS?.play('loot' | 'victory') · CPL_POP?.show(...) · CPL.UI.toast 안전 옵셔널 연동

   【index.html 1줄 통합】 (petland-v110.js 다음 줄)
     <script src="js/petland-retention.js?v=174"></script>

   【이벤트 연결 예시 — 호출만 하면 진행도·레드닷이 자동】
     몬스터 처치      → CPL_RETENTION.track('monsterKill', 1)
     오락실 시작/클리어 → CPL_RETENTION.track('minigamePlay', 1) · 승리 → track('minigameWin', 1)
     펫 간식·쓰다듬기 → CPL_RETENTION.track('petBond', 1)
     알 부화          → CPL_RETENTION.track('eggHatch', 1)
     던전 층 돌파     → CPL_RETENTION.track('dungeonFloor', 1) · 보스 → track('dungeonBoss', 1)
     야생 펫 포획     → CPL_RETENTION.track('petCatch', 1)
     코인 획득 n      → CPL_RETENTION.track('coinsEarned', n)
     메뉴 버튼        → onclick="CPL_RETENTION.open()" + 배지: CPL_RETENTION.pendingCount()
   --------------------------------------------------------------------------------------- */
(function (root) {
'use strict';
if (!root) return;
if (root.CPL_RETENTION && root.CPL_RETENTION.__installed) return; /* 중복 로드 멱등 */

var VERSION = '113';
var SCHEMA = 1;
var STORE_KEY = 'cpl-retention-v1';
var TZ_MS = 9 * 3600 * 1000;      /* Asia/Seoul — DST 없음 */
var DAY_MS = 86400000;
var HOUR_MS = 3600000;
var COMEBACK_T1_MS = 24 * HOUR_MS;
var COMEBACK_T2_MS = 72 * HOUR_MS;
var QUEUE_MAX = 60;
var HISTORY_MAX = 40;

/* ================================================================ 0) 날짜 · 시드 유틸 (Asia/Seoul) */
function pad2(n) { return (n < 10 ? '0' : '') + n; }
function clock() {
  if (clockFn) { try { var v = +clockFn(); if (isFinite(v)) return v; } catch (e) {} }
  return Date.now();
}
var clockFn = null;
function toMs(t) {
  if (t == null) return clock();
  if (t instanceof Date) return t.getTime();
  var n = +t;
  return isFinite(n) ? n : clock();
}
function dateKey(t) {
  var ms = toMs(t);
  var d = new Date(ms + TZ_MS);
  return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
}
function validDate(k) {
  if (typeof k !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(k)) return false;
  var p = k.split('-'); var y = +p[0], m = +p[1], d = +p[2];
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  var dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}
function dayIndex(k) {
  var p = String(k).split('-');
  return Math.floor(Date.UTC(+p[0], +p[1] - 1, +p[2]) / DAY_MS);
}
function diffDays(a, b) { return dayIndex(b) - dayIndex(a); }
function hashStr(s) {
  var h = 2166136261 >>> 0;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
function mulberry32(a) {
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function num(v, d, min, max) {
  var n = +v;
  if (!isFinite(n)) n = d;
  if (min != null && n < min) n = min;
  if (max != null && n > max) n = max;
  return n;
}
function intv(v, d, min, max) { return Math.floor(num(v, d, min, max)); }
function str(v, d) { return typeof v === 'string' ? v : d; }
function copyRewards(list) {
  var out = [];
  for (var i = 0; i < (list || []).length; i++) {
    var r = list[i]; if (!r) continue;
    var c = { type: r.type, amount: r.amount };
    if (r.rare) c.rare = true;
    out.push(c);
  }
  return out;
}

/* ================================================================ 1) 보상 카탈로그 · 출석 · 복귀 · 미션 정의 */
var REWARD_META = {
  coins:         { short: '코인',     label: '코인',          unit: '개', icon: 'assets/icons/chibi/128/coin.png?v=174' },
  snacks:        { short: '간식',     label: '펫 간식',       unit: '개', icon: 'assets/icons/chibi/128/snack.png?v=174' },
  charms:        { short: '부적',     label: '수호 부적',     unit: '개', icon: 'assets/icons/chibi/128/amulet.png?v=174' },
  egg:           { short: '펫 알',    label: '신비한 펫 알',  unit: '개', icon: 'assets/icons/chibi/128/egg.png?v=174' },
  treats:        { short: '진화 사탕', label: '진화 사탕',    unit: '개', icon: 'assets/icons/chibi/128/evo_candy.png?v=174' },
  gems:          { short: '보석',     label: '보석',          unit: '개', icon: 'assets/icons/chibi/128/gem.png?v=174' },
  evoGold:       { short: '황금 사탕', label: '황금 진화 사탕', unit: '개', icon: 'assets/icons/chibi/128/gold_candy.png?v=174' },
  arcadeTickets: { short: '오락실권', label: '오락실 티켓',   unit: '장', icon: 'assets/icons/chibi/128/arcade_ticket.png?v=174' },
  gachaTickets:  { short: '뽑기권',   label: '뽑기권',        unit: '장', icon: 'assets/icons/chibi/128/gacha_ticket.png?v=174' },
  potions:       { short: '물약',     label: '회복 물약',     unit: '개', icon: 'assets/icons/chibi/128/potion.png?v=174' }
};
var REWARD_TYPES = Object.keys(REWARD_META);

var ATTENDANCE_REWARDS = [
  { day: 1, rewards: [{ type: 'coins', amount: 200 }] },
  { day: 2, rewards: [{ type: 'snacks', amount: 3 }] },
  { day: 3, rewards: [{ type: 'charms', amount: 2 }] },
  { day: 4, rewards: [{ type: 'coins', amount: 350 }, { type: 'snacks', amount: 2 }] },
  { day: 5, rewards: [{ type: 'egg', amount: 1 }] },
  { day: 6, rewards: [{ type: 'charms', amount: 2 }, { type: 'treats', amount: 2 }] },
  { day: 7, grand: true, rewards: [{ type: 'coins', amount: 1000 }, { type: 'gems', amount: 100 }, { type: 'evoGold', amount: 1 }, { type: 'egg', amount: 1, rare: true }] }
];

var COMEBACK = {
  t1: { tier: 1, hours: 24, title: '복귀 선물', sub: '24시간 만에 다시 만났어요!', icon: 'assets/artpack/extras/crown.webp', rewards: [{ type: 'coins', amount: 300 }, { type: 'snacks', amount: 2 }] },
  t2: { tier: 2, hours: 72, title: '장기 복귀 대선물', sub: '3일 만에 돌아왔어요!', icon: 'assets/ui/unified/u-aqua-egg-rainbow.webp', rewards: [{ type: 'coins', amount: 800 }, { type: 'gems', amount: 60 }, { type: 'evoGold', amount: 1 }, { type: 'charms', amount: 2 }] }
};

/* 미션 풀 — 슬롯마다 하루 1종 결정적 선택(슬롯 0=전투 · 1=오락실 · 2=양육) */
var MISSION_DEFS = [
  { id: 'kill_5',    slot: 0, eventKey: 'monsterKill',  title: '몬스터 5마리 처치',   desc: '야생 몬스터를 처치해요', target: 5,   rewards: [{ type: 'coins', amount: 120 }] },
  { id: 'kill_12',   slot: 0, eventKey: 'monsterKill',  title: '몬스터 12마리 처치',  desc: '오늘은 사냥의 날!',     target: 12,  rewards: [{ type: 'coins', amount: 240 }, { type: 'snacks', amount: 1 }] },
  { id: 'floor_1',   slot: 0, eventKey: 'dungeonFloor', title: '던전 1층 돌파',       desc: '던전의 층을 하나 깨요', target: 1,   rewards: [{ type: 'coins', amount: 200 }, { type: 'charms', amount: 1 }] },
  { id: 'catch_3',   slot: 0, eventKey: 'petCatch',     title: '야생 펫 3마리 포획',  desc: '새 친구를 맞아요',      target: 3,   rewards: [{ type: 'coins', amount: 160 }, { type: 'treats', amount: 1 }] },
  { id: 'boss_1',    slot: 0, eventKey: 'dungeonBoss',  title: '던전 보스 격파',      desc: '보스를 무찌르면 큰 보상', target: 1,  rewards: [{ type: 'coins', amount: 300 }, { type: 'gems', amount: 20 }] },

  { id: 'play_1',    slot: 1, eventKey: 'minigamePlay', title: '오락실 미니게임 1판', desc: '한 판만 즐겨봐요',      target: 1,   rewards: [{ type: 'coins', amount: 100 }, { type: 'arcadeTickets', amount: 1 }] },
  { id: 'win_1',     slot: 1, eventKey: 'minigameWin',  title: '오락실 미니게임 1승', desc: '오늘의 첫 승리를 챙겨요', target: 1,  rewards: [{ type: 'coins', amount: 180 }, { type: 'gachaTickets', amount: 1 }] },
  { id: 'play_2',    slot: 1, eventKey: 'minigamePlay', title: '오락실 미니게임 2판', desc: '두 판이면 더 신나요',   target: 2,   rewards: [{ type: 'coins', amount: 200 }, { type: 'arcadeTickets', amount: 2 }] },

  { id: 'bond_3',    slot: 2, eventKey: 'petBond',      title: '펫과 교감 3번',       desc: '간식 주기·쓰다듬기',    target: 3,   rewards: [{ type: 'snacks', amount: 2 }, { type: 'coins', amount: 80 }] },
  { id: 'bond_5',    slot: 2, eventKey: 'petBond',      title: '펫과 교감 5번',       desc: '오늘은 더 다정하게',    target: 5,   rewards: [{ type: 'snacks', amount: 3 }, { type: 'treats', amount: 1 }] },
  { id: 'hatch_1',   slot: 2, eventKey: 'eggHatch',     title: '펫 알 1개 부화',      desc: '새 식구를 만나요',      target: 1,   rewards: [{ type: 'treats', amount: 2 }, { type: 'coins', amount: 150 }] },
  { id: 'coins_200', slot: 2, eventKey: 'coinsEarned',  title: '코인 200개 모으기',   desc: '열심히 모아봐요',       target: 200, rewards: [{ type: 'snacks', amount: 2 }, { type: 'charms', amount: 1 }] }
];
var MISSION_BY_ID = Object.create(null); /* v129: 상속 키(toString·constructor·__proto__) 차단 */
var MISSION_SLOTS = [[], [], []];
(function () {
  for (var i = 0; i < MISSION_DEFS.length; i++) {
    var d = MISSION_DEFS[i];
    MISSION_BY_ID[d.id] = d;
    MISSION_SLOTS[d.slot].push(d.id);
  }
})();
function missionById(id) {
  if (typeof id !== 'string') return null;
  return Object.prototype.hasOwnProperty.call(MISSION_BY_ID, id) ? MISSION_BY_ID[id] : null;
}
var EVENT_KEYS = ['monsterKill', 'minigamePlay', 'minigameWin', 'petBond', 'eggHatch', 'dungeonFloor', 'dungeonBoss', 'petCatch', 'coinsEarned'];

function rollMissions(key) {
  var seed = hashStr('cpl-ret-v113|' + key);
  var out = [];
  for (var si = 0; si < MISSION_SLOTS.length; si++) {
    var rnd = mulberry32((seed ^ Math.imul(0x9e3779b1, si + 1)) >>> 0);
    var pool = MISSION_SLOTS[si];
    var id = pool[Math.floor(rnd() * pool.length) % pool.length];
    out.push(MISSION_BY_ID[id]);
  }
  return out;
}

/* ================================================================ 2) 상태 · 저장소 (깨진 데이터 복구 · 예외 0) */
function defaultState() {
  return {
    v: SCHEMA,
    createdAt: 0,
    lastSeenAt: 0,
    lastActiveDate: '',
    attendance: { streak: 0, lastClaimDate: '', totalClaims: 0, cycle: 0 },
    comeback: { pendingTier: 0, episode: '', gapMs: 0, detectedAt: 0, claimedEpisodes: [] },
    missions: { date: '', ids: [], progress: {}, claimed: {}, claimedCount: 0 },
    queue: [],
    queueApplied: 0,
    lastClaimAt: 0,
    history: [],
    updatedAt: 0
  };
}
function sanitizeReward(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.type !== 'string' || REWARD_TYPES.indexOf(raw.type) < 0) return null;
  var amount = Math.max(1, Math.floor(num(raw.amount, 1, 1, 100000)));
  var r = { type: raw.type, amount: amount };
  if (raw.rare === true) r.rare = true;
  return r;
}
function sanitizeQueueEntry(e) {
  if (!e || typeof e !== 'object') return null;
  var r = sanitizeReward(e.reward);
  if (!r) return null;
  return { reward: r, source: str(e.source, '').slice(0, 60), at: num(e.at, 0, 0) };
}
function sanitize(raw) {
  try { return sanitizeInner(raw); } catch (e) { return defaultState(); }
}
function sanitizeInner(raw) {
  var s = defaultState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return s;
  s.createdAt = num(raw.createdAt, 0, 0);
  s.lastSeenAt = num(raw.lastSeenAt, 0, 0);
  s.lastActiveDate = validDate(raw.lastActiveDate) ? raw.lastActiveDate : '';

  var a = raw.attendance && typeof raw.attendance === 'object' && !Array.isArray(raw.attendance) ? raw.attendance : {};
  s.attendance = {
    streak: intv(a.streak, 0, 0, 100000),
    lastClaimDate: validDate(a.lastClaimDate) ? a.lastClaimDate : '',
    totalClaims: intv(a.totalClaims, 0, 0, 10000000),
    cycle: intv(a.cycle, 0, 0, 100000)
  };
  if (!s.attendance.lastClaimDate) { s.attendance.streak = 0; s.attendance.cycle = 0; }

  var c = raw.comeback && typeof raw.comeback === 'object' && !Array.isArray(raw.comeback) ? raw.comeback : {};
  var eps = [];
  if (Array.isArray(c.claimedEpisodes)) {
    var epLimit = Math.min(c.claimedEpisodes.length, 200); /* v129: 과대 배열 순회 상한 */
    for (var i = 0; i < epLimit && eps.length < 20; i++) {
      if (typeof c.claimedEpisodes[i] === 'string' && c.claimedEpisodes[i]) eps.push(c.claimedEpisodes[i].slice(0, 80));
    }
  }
  s.comeback = {
    pendingTier: (c.pendingTier === 1 || c.pendingTier === 2) ? c.pendingTier : 0,
    episode: str(c.episode, '').slice(0, 80),
    gapMs: num(c.gapMs, 0, 0),
    detectedAt: num(c.detectedAt, 0, 0),
    claimedEpisodes: eps
  };
  if (!s.comeback.pendingTier) { s.comeback.gapMs = 0; s.comeback.detectedAt = 0; }

  var m = raw.missions && typeof raw.missions === 'object' && !Array.isArray(raw.missions) ? raw.missions : {};
  var mdate = validDate(m.date) ? m.date : '';
  var ids = [];
  if (Array.isArray(m.ids)) {
    var idLimit = Math.min(m.ids.length, 16); /* v129: 과대 배열 순회 상한 */
    for (var j = 0; j < idLimit && ids.length < 3; j++) {
      var id = m.ids[j];
      var midDef = missionById(id);
      if (midDef && ids.indexOf(id) < 0) ids.push(id);
    }
  }
  var progress = {}; var claimed = {};
  if (ids.length === 3 && mdate) {
    var mp = (m.progress && typeof m.progress === 'object' && !Array.isArray(m.progress)) ? m.progress : {};
    var mc = (m.claimed && typeof m.claimed === 'object' && !Array.isArray(m.claimed)) ? m.claimed : {};
    for (var k = 0; k < ids.length; k++) {
      var def = missionById(ids[k]);
      if (!def) continue;
      progress[ids[k]] = intv(mp[ids[k]], 0, 0, def.target);
      if (mc[ids[k]] === true) claimed[ids[k]] = true;
    }
  } else { ids = []; mdate = ''; }
  s.missions = { date: mdate, ids: ids, progress: progress, claimed: claimed, claimedCount: intv(m.claimedCount, 0, 0, 10000000) };

  if (Array.isArray(raw.queue)) {
    var qLimit = Math.min(raw.queue.length, QUEUE_MAX * 4); /* v129: 과대 배열 순회 상한 */
    for (var q = 0; q < qLimit && s.queue.length < QUEUE_MAX; q++) {
      var e = sanitizeQueueEntry(raw.queue[q]);
      if (e) s.queue.push(e);
    }
  }
  s.queueApplied = intv(raw.queueApplied, 0, 0, 100000000);
  s.lastClaimAt = num(raw.lastClaimAt, 0, 0);
  if (Array.isArray(raw.history)) {
    /* v129: 끝 HISTORY_MAX 개만 순회(과대 history 배열 O(1) 상한) */
    var hStart = Math.max(0, raw.history.length - HISTORY_MAX);
    var hEnd = Math.min(raw.history.length, hStart + HISTORY_MAX);
    for (var h = hStart; h < hEnd; h++) {
      var item = raw.history[h];
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      var rs = [];
      if (Array.isArray(item.rewards)) { var rLimit = Math.min(item.rewards.length, 32); for (var x = 0; x < rLimit && rs.length < 8; x++) { var sr = sanitizeReward(item.rewards[x]); if (sr) rs.push(sr); } }
      s.history.push({ at: num(item.at, 0, 0), date: validDate(item.date) ? item.date : '', source: str(item.source, '').slice(0, 20), title: str(item.title, '').slice(0, 80), rewards: rs });
    }
    if (s.history.length > HISTORY_MAX) s.history = s.history.slice(-HISTORY_MAX);
  }
  s.updatedAt = num(raw.updatedAt, 0, 0);
  s.v = SCHEMA;
  return s;
}
function getStore() {
  try { return root.localStorage || null; } catch (e) { return null; }
}
var CORRUPT_KEY = 'cpl-retention-v1-corrupt'; /* v129: 깨진 원문 백업 키(전용 · 게임 세이브와 무관) */
var BACKUP_MAX = 120000;
var lastLoad = { state: 'empty', backedUp: false };
function backupCorrupt(st, raw, reason) {
  /* 다음 saveState 가 원문을 덮어쓰기 전에 원문을 보존 — 복구/문의 근거 유실 방지 */
  try {
    if (!st || typeof raw !== 'string' || !raw) return false;
    var prev = null; try { prev = st.getItem(CORRUPT_KEY); } catch (e) { prev = null; }
    if (prev && prev.indexOf(raw) >= 0) return true; /* 같은 원문은 한 번만 */
    var rec = JSON.stringify({ at: clock(), reason: reason || 'corrupt', len: raw.length, raw: raw.slice(0, BACKUP_MAX) });
    st.setItem(CORRUPT_KEY, rec);
    return true;
  } catch (e) { return false; }
}
function rawLooksLikeState(o) {
  return !!(o && typeof o === 'object' && !Array.isArray(o) &&
    ['v', 'createdAt', 'lastSeenAt', 'lastActiveDate', 'attendance', 'comeback', 'missions', 'queue', 'history', 'updatedAt', 'lastClaimAt', 'queueApplied']
      .some(function (k) { return Object.prototype.hasOwnProperty.call(o, k); }));
}
function loadState() {
  lastLoad = { state: 'empty', backedUp: false };
  var st = getStore();
  if (!st) return defaultState();
  try {
    var raw = st.getItem(STORE_KEY);
    if (!raw) return defaultState();
    var parsed = null, parseFailed = false;
    try { parsed = JSON.parse(raw); } catch (e) { parsed = null; parseFailed = true; }
    if (parseFailed || !rawLooksLikeState(parsed)) {
      /* 손상 JSON · 배열 · 인식 불가 객체 → 원문 백업 후 기본 상태로 복구 (예외 0) */
      var backed = backupCorrupt(st, raw, parseFailed ? 'json' : 'shape');
      lastLoad = { state: parseFailed ? 'corrupt-json' : 'corrupt-shape', backedUp: !!backed };
      return defaultState();
    }
    var s = sanitize(parsed);
    lastLoad = { state: 'ok', backedUp: false };
    return s;
  } catch (e) {
    lastLoad = { state: 'error', backedUp: false };
    return defaultState();
  }
}
function saveState(s) {
  if (!s || typeof s !== 'object') return false;
  try { s.updatedAt = clock(); } catch (e) {}
  var st = getStore();
  if (!st) return false;
  var text;
  try { text = JSON.stringify(s); } catch (e) { return false; } /* 직렬화 실패 시 저장본 무접촉 */
  if (typeof text !== 'string' || text.length < 2) return false;
  try { st.setItem(STORE_KEY, text); return true; } catch (e) { return false; }
}

var cur = null;
function syncMissions(s, key) {
  if (!validDate(key)) return s.missions;
  var m = s.missions;
  if (m.date === key && m.ids.length === 3) return m;
  if (m.date && key < m.date) return m; /* 기기 시계 되돌림 방어 — 진행 중 미션 유지 */
  var rolled = rollMissions(key);
  s.missions = { date: key, ids: rolled.map(function (d) { return d.id; }), progress: {}, claimed: {}, claimedCount: m.claimedCount || 0 };
  saveState(s);
  return s.missions;
}
function ensureState(now) {
  if (!cur) cur = loadState();
  syncMissions(cur, dateKey(now == null ? clock() : now));
  return cur;
}

/* ================================================================ 3) 안전 보상 지급 · 큐 · 이펙트 안전 옵셔널 */
function haptic(kind) {
  try { var H = root.CPL_HAPTICS; if (H && typeof H.play === 'function') H.play(kind || 'loot'); } catch (e) {}
}
function pop(text, sub, kind) {
  try {
    var P = root.CPL_POP; if (!P || typeof P.show !== 'function') return;
    var w = (root.innerWidth || 390) * 0.5, h = (root.innerHeight || 700) * 0.42;
    P.show(text, sub, kind || 'crit', w, h);
  } catch (e) {}
}
function toast(msg, cls) {
  try { var U = root.CPL && root.CPL.UI; if (U && typeof U.toast === 'function') U.toast(msg, cls || 'good'); } catch (e) {}
}
function rewardText(r) {
  var meta = r && REWARD_META[r.type]; if (!meta) return r ? String(r.type) : '';
  var suffix = r.type === 'egg' && r.rare ? ' (희귀+ 확정)' : '';
  return meta.label + suffix + ' ' + r.amount + meta.unit;
}
function compactReward(r) {
  var meta = r && REWARD_META[r.type]; if (!meta) return '';
  if (r.type === 'egg' && r.rare) return '희귀 알 ' + r.amount;
  return meta.short + ' ' + r.amount;
}
function summaryRewards(list) {
  var parts = [];
  for (var i = 0; i < (list || []).length; i++) parts.push(rewardText(list[i]));
  return parts.join(' + ');
}
function summaryCompact(list) {
  var parts = [];
  for (var i = 0; i < (list || []).length; i++) parts.push(compactReward(list[i]));
  return parts.join(' · ');
}
function pickEggPet(C, rarOrder) {
  var keys = [];
  var all = (C.PET_KEYS && C.PET_KEYS.length) ? C.PET_KEYS : ((C.PETS && Object.keys(C.PETS)) || []);
  for (var i = 0; i < all.length; i++) { if (!C.PETS || C.PETS[all[i]]) keys.push(all[i]); }
  if (!keys.length) return null;
  function matchRar(k) { var p = C.PETS && C.PETS[k]; return !rarOrder || (p && rarOrder.indexOf(p.rarity) >= 0); }
  function owned(k) {
    try { if (typeof C.hasPet === 'function') return !!C.hasPet(k); } catch (e) {}
    var cap = (C.game && C.game.captured) || [];
    for (var j = 0; j < cap.length; j++) if (cap[j] && cap[j].key === k) return true;
    return false;
  }
  var pool = [], i2;
  for (i2 = 0; i2 < keys.length; i2++) if (matchRar(keys[i2]) && !owned(keys[i2])) pool.push(keys[i2]);
  if (!pool.length) for (i2 = 0; i2 < keys.length; i2++) if (matchRar(keys[i2])) pool.push(keys[i2]);
  if (!pool.length) pool = keys;
  return pool[Math.floor(Math.random() * pool.length) % pool.length];
}
function applyReward(reward) {
  var C = root.CPL;
  if (!C || !C.game) return { applied: false, reason: 'no-cpl' };
  var r = sanitizeReward(reward);
  if (!r) return { applied: false, reason: 'invalid' };
  var g = C.game;
  var n = r.amount;
  var detail = '';
  try {
    switch (r.type) {
      case 'coins':
        g.coins = (+g.coins || 0) + n;
        try { if (typeof C.trackDaily === 'function') C.trackDaily('coinsEarned', n); else if (C.D && typeof C.D.trackDaily === 'function') C.D.trackDaily('coinsEarned', n); } catch (e) {}
        detail = '코인 +' + n; break;
      case 'snacks': g.snacks = (+g.snacks || 0) + n; detail = '펫 간식 +' + n; break;
      case 'charms': g.charms = (+g.charms || 0) + n; detail = '수호 부적 +' + n; break;
      case 'treats': g.treats = (+g.treats || 0) + n; detail = '진화 사탕 +' + n; break;
      case 'gems':
        g.shop = g.shop || {};
        g.shop.gems = (+g.shop.gems || 0) + n; detail = '보석 +' + n; break;
      case 'arcadeTickets':
        g.shop = g.shop || {};
        g.shop.tickets = (+g.shop.tickets || 0) + n; detail = '오락실 티켓 +' + n; break;
      case 'gachaTickets':
        g.arcade = g.arcade || {};
        g.arcade.tickets = (+g.arcade.tickets || 0) + n; detail = '뽑기권 +' + n; break;
      case 'evoGold': g.evoGold = (+g.evoGold || 0) + n; detail = '황금 진화 사탕 +' + n; break;
      case 'potions': g.potions = (+g.potions || 0) + n; detail = '회복 물약 +' + n; break;
      case 'egg': {
        if (typeof C.grantPet !== 'function') return { applied: false, reason: 'no-grantPet' };
        var keys = (C.PET_KEYS && C.PET_KEYS.length) ? C.PET_KEYS : ((C.PETS && Object.keys(C.PETS)) || []);
        if (!keys.length) return { applied: false, reason: 'no-pets' };
        var names = [];
        for (var i = 0; i < n; i++) {
          var key = pickEggPet(C, r.rare ? ['rare', 'legendary'] : null);
          if (!key) { g.treats = (+g.treats || 0) + 1; names.push('진화 사탕 +1'); continue; }
          var opt = { allowDup: true };
          try { if (typeof C.nextVariantColor === 'function') opt.color = C.nextVariantColor(key); } catch (e) {}
          var ent = C.grantPet(key, opt);
          var nm = (C.PETS && C.PETS[key] && C.PETS[key].ko) || key;
          var col = (opt.color && C.PET_COLOR_BY_ID && C.PET_COLOR_BY_ID[opt.color]) ? ' · ' + C.PET_COLOR_BY_ID[opt.color].ko : '';
          names.push(nm + col);
        }
        detail = '알 부화 → ' + names.join(', ');
        break;
      }
      default: return { applied: false, reason: 'unknown-type' };
    }
  } catch (e) { return { applied: false, reason: 'error' }; }
  try { if (typeof C.save === 'function') C.save(); } catch (e) {}
  try { if (C.UI && typeof C.UI.refreshHud === 'function') C.UI.refreshHud(); } catch (e) {}
  return { applied: true, detail: detail };
}

/* ================================================================ 4) 복귀 감지 · 접속 하트비트 */
/* v116(감사 3 B1): 자동 begin() 은 부트 D.load() 완료(D.app.started) 전에 flushQueue 를 돌리지 않는다 —
   기본 세이브에 보상을 적용했다가 실제 세이브로 덮이거나 기존 세이브를 덮어쓰는 위험 차단 */
var deferredFlushT = null;
function appStarted(){
  try { var C = root.CPL; return !!(C && C.app && C.app.started); } catch (e) { return false; }
}
function scheduleDeferredFlush(){
  if (appStarted()) { try { flushQueue(clock(), true); } catch (e) {} return; }
  if (deferredFlushT) return;
  (function wait(){
    deferredFlushT = setTimeout(function(){
      deferredFlushT = null;
      if (appStarted()) { try { flushQueue(clock(), true); } catch (e) {} return; }
      wait();
    }, 700);
  })();
}
function begin(t, fromAuto) {
  var now = toMs(t);
  var s = ensureState(now);
  var out = { tier: 0, pending: false, detected: false, first: (s.attendance.totalClaims || 0) === 0 };
  if (s.lastSeenAt > 0) {
    var gap = now - s.lastSeenAt;
    if (gap >= COMEBACK_T1_MS) {
      var prevDate = dateKey(s.lastSeenAt), today = dateKey(now);
      var episode = prevDate + '>' + today;
      var tier = gap >= COMEBACK_T2_MS ? 2 : 1;
      if (s.comeback.claimedEpisodes.indexOf(episode) < 0) {
        if (s.comeback.pendingTier > 0 && s.comeback.episode && s.comeback.episode !== episode) {
          /* 이전에 못 받은 복귀 선물이 있으면 더 높은 등급으로만 올려 두고, 회차는 하나만 유지 */
          if (tier > s.comeback.pendingTier) { s.comeback.pendingTier = tier; s.comeback.gapMs = gap; s.comeback.detectedAt = now; out.detected = true; }
        } else if (s.comeback.pendingTier === 0 || s.comeback.episode !== episode) {
          s.comeback.pendingTier = tier; s.comeback.episode = episode; s.comeback.gapMs = gap; s.comeback.detectedAt = now;
          out.detected = true;
        }
      }
    }
  }
  if (!s.createdAt) s.createdAt = now;
  /* v129: 기기 시계 되돌림 시 lastSeenAt 을 뒤로 당기지 않는다(복귀 보상 오판·기록 유실 방지) */
  if (!s.lastSeenAt || now > s.lastSeenAt) s.lastSeenAt = now;
  var bToday = dateKey(now);
  if (!s.lastActiveDate || bToday > s.lastActiveDate) s.lastActiveDate = bToday;
  saveState(s);
  try { if (fromAuto && !appStarted()) scheduleDeferredFlush(); else flushQueue(now, true); } catch (e) {}
  out.pending = s.comeback.pendingTier > 0;
  out.tier = s.comeback.pendingTier || 0;
  return out;
}
function touch(t) {
  var now = toMs(t);
  var s = ensureState(now);
  if (now > (s.lastSeenAt || 0)) s.lastSeenAt = now;
  var key = dateKey(now);
  if (!s.lastActiveDate || key > s.lastActiveDate) s.lastActiveDate = key;
  saveState(s);
  return { lastSeenAt: s.lastSeenAt };
}

/* ================================================================ 5) 보상 콜백 (CPL 즉시 지급 or 큐 보관) */
function grantReward(reward, opts) {
  var r = sanitizeReward(reward);
  if (!r) return { ok: false, reason: 'invalid' };
  opts = opts || {};
  var now = toMs(opts.now);
  var s = ensureState(now);
  if (typeof api.onGrant === 'function') {
    try {
      var hr = api.onGrant(r);
      if (hr === true || (hr && (hr.applied || hr.ok))) return { ok: true, applied: true, queued: false, detail: (hr && hr.detail) || '' };
    } catch (e) {}
  }
  var res = applyReward(r);
  if (res.applied) return { ok: true, applied: true, queued: false, detail: res.detail };
  s.queue.push({ reward: r, source: String(opts.source || '').slice(0, 60), at: clock() });
  if (s.queue.length > QUEUE_MAX) s.queue = s.queue.slice(-QUEUE_MAX);
  saveState(s);
  return { ok: true, applied: false, queued: true, reason: res.reason || 'no-cpl', detail: '' };
}
function grantList(rewards, source, now) {
  var applied = 0, queued = 0, details = [];
  for (var i = 0; i < (rewards || []).length; i++) {
    var g = grantReward(rewards[i], { source: source, now: now });
    if (g.applied) { applied++; if (g.detail) details.push(g.detail); }
    else if (g.queued) queued++;
  }
  return { applied: applied, queued: queued, details: details };
}
function flushQueue(t, silent) {
  var now = toMs(t);
  var s = ensureState(now);
  if (!s.queue.length) return { applied: 0, remaining: 0, details: [] };
  var rest = [], applied = 0, details = [];
  for (var i = 0; i < s.queue.length; i++) {
    var e = s.queue[i];
    var r = sanitizeReward(e && e.reward);
    if (!r) continue; /* 손상된 큐 항목은 버림 */
    var res = applyReward(r);
    if (res.applied) { applied++; if (res.detail) details.push(res.detail); }
    else rest.push(e);
  }
  if (applied || rest.length !== s.queue.length) {
    s.queue = rest;
    if (applied) s.queueApplied = (s.queueApplied || 0) + applied;
    saveState(s);
  }
  if (applied && !silent) {
    haptic('loot');
    pop('+' + applied + ' 보상', '보관함에서 지급', 'levelup');
    toast('밀린 보상 ' + applied + '개를 지급했어요!', 'good');
  }
  return { applied: applied, remaining: s.queue.length, details: details };
}
function pushHistory(s, now, source, title, rewards) {
  s.history.push({ at: now, date: dateKey(now), source: source, title: String(title || '').slice(0, 80), rewards: copyRewards(rewards) });
  if (s.history.length > HISTORY_MAX) s.history = s.history.slice(-HISTORY_MAX);
}

/* ================================================================ 6) 7일 출석 · 복귀 · 일일 미션 */
function attClaimable(s, today) {
  var last = s.attendance.lastClaimDate;
  return last !== today && !(last && today < last);
}
function claimAttendance(t, opts) {
  opts = opts || {};
  var now = toMs(t);
  var s = ensureState(now);
  var today = dateKey(now);
  var a = s.attendance;
  if (a.lastClaimDate === today) return { ok: false, reason: 'already', id: 'attendance', pending: pendingCount(now) };
  if (a.lastClaimDate && today < a.lastClaimDate) return { ok: false, reason: 'clock', id: 'attendance', pending: pendingCount(now) };
  var streak;
  if (a.lastClaimDate && diffDays(a.lastClaimDate, today) === 1) streak = (a.streak || 0) + 1;
  else streak = 1;
  if (streak < 1) streak = 1;
  var day = ((streak - 1) % 7) + 1;
  var cycle = Math.floor((streak - 1) / 7) + 1;
  var def = ATTENDANCE_REWARDS[day - 1];
  a.streak = streak; a.lastClaimDate = today; a.cycle = cycle; a.totalClaims = (a.totalClaims || 0) + 1;
  var grants = grantList(def.rewards, 'attendance-d' + day, now);
  pushHistory(s, now, 'attendance', 'DAY ' + day + ' 출석', def.rewards);
  s.lastClaimAt = now;
  saveState(s);
  if (!opts.silent) {
    haptic(def.grand ? 'victory' : 'loot');
    if (def.grand) pop('7일 대보상!', '연속 7일 출석', 'levelup');
    else pop('+' + compactReward(def.rewards[0]), 'DAY ' + day + ' 출석', 'crit');
    toast('DAY ' + day + ' 출석 보상: ' + summaryRewards(def.rewards), 'good');
  }
  return { ok: true, id: 'attendance', day: day, cycle: cycle, streak: streak, grand: !!def.grand, title: 'DAY ' + day + (def.grand ? ' 대보상' : ' 출석'), rewards: copyRewards(def.rewards), grant: grants, pending: pendingCount(now) };
}
function claimComeback(t, opts) {
  opts = opts || {};
  var now = toMs(t);
  var s = ensureState(now);
  var c = s.comeback;
  if (!c.pendingTier) return { ok: false, reason: 'none', id: 'comeback', pending: pendingCount(now) };
  var tier = c.pendingTier >= 2 ? 2 : 1;
  var def = tier === 2 ? COMEBACK.t2 : COMEBACK.t1;
  var ep = c.episode || (dateKey(s.lastSeenAt || now) + '>' + dateKey(now));
  if (c.claimedEpisodes.indexOf(ep) >= 0) {
    c.pendingTier = 0; c.gapMs = 0; c.detectedAt = 0; saveState(s);
    return { ok: false, reason: 'dup', id: 'comeback', pending: pendingCount(now) };
  }
  c.pendingTier = 0; c.gapMs = 0; c.detectedAt = 0; c.episode = ep;
  c.claimedEpisodes.push(ep);
  if (c.claimedEpisodes.length > 20) c.claimedEpisodes = c.claimedEpisodes.slice(-20);
  var grants = grantList(def.rewards, 'comeback-t' + tier, now);
  pushHistory(s, now, 'comeback', def.title, def.rewards);
  s.lastClaimAt = now;
  saveState(s);
  if (!opts.silent) {
    haptic('victory');
    pop(tier === 2 ? '복귀 대선물!' : '복귀 선물!', tier === 2 ? '3일 만의 귀환' : '다시 만났어요', 'levelup');
    toast(def.title + ': ' + summaryRewards(def.rewards), 'good');
  }
  return { ok: true, id: 'comeback', tier: tier, episode: ep, title: def.title, rewards: copyRewards(def.rewards), grant: grants, pending: pendingCount(now) };
}
function claimMission(id, t, opts) {
  opts = opts || {};
  var now = toMs(t);
  var s = ensureState(now);
  var today = dateKey(now);
  if (s.missions.date && today < s.missions.date) return { ok: false, reason: 'clock', id: id, pending: pendingCount(now) };
  syncMissions(s, today);
  var def = missionById(id);
  if (!def || s.missions.ids.indexOf(id) < 0) return { ok: false, reason: 'unknown', id: id, pending: pendingCount(now) };
  if (s.missions.claimed[id]) return { ok: false, reason: 'claimed', id: id, pending: pendingCount(now) };
  var prog = Math.max(0, Math.min(def.target, s.missions.progress[id] || 0));
  if (prog < def.target) return { ok: false, reason: 'progress', id: id, progress: prog, target: def.target, pending: pendingCount(now) };
  s.missions.claimed[id] = true;
  s.missions.claimedCount = (s.missions.claimedCount || 0) + 1;
  var grants = grantList(def.rewards, 'mission-' + id, now);
  pushHistory(s, now, 'mission', def.title, def.rewards);
  s.lastClaimAt = now;
  saveState(s);
  if (!opts.silent) {
    haptic('loot');
    pop('+' + compactReward(def.rewards[0]), '일일 미션 완료', 'crit');
    toast('미션 완료: ' + def.title + ' → ' + summaryRewards(def.rewards), 'good');
  }
  return { ok: true, id: id, title: def.title, rewards: copyRewards(def.rewards), grant: grants, pending: pendingCount(now) };
}
function claim(id, t) {
  var now = toMs(t);
  if (id === 'attendance' || id === 'att' || id === 'attendance-today') return claimAttendance(now);
  if (id === 'comeback') return claimComeback(now);
  return claimMission(id, now);
}
function claimAll(t) {
  var now = toMs(t);
  var s = ensureState(now);
  var today = dateKey(now);
  if (s.missions.date && today < s.missions.date) return { ok: false, reason: 'clock', count: 0, did: [], items: [], rewards: [], grant: { applied: 0, queued: 0, details: [] }, pending: pendingCount(now) };
  syncMissions(s, today);
  var did = [], items = [], allRewards = [], totals = { applied: 0, queued: 0, details: [] };
  function add(res) {
    if (!res || !res.ok) return;
    did.push(res.id);
    items.push({ id: res.id, title: res.title || '', day: res.day, tier: res.tier, rewards: res.rewards });
    for (var i = 0; i < (res.rewards || []).length; i++) allRewards.push(res.rewards[i]);
    if (res.grant) {
      totals.applied += res.grant.applied || 0; totals.queued += res.grant.queued || 0;
      for (var j = 0; j < (res.grant.details || []).length; j++) totals.details.push(res.grant.details[j]);
    }
  }
  add(claimAttendance(now, { silent: true }));
  add(claimComeback(now, { silent: true }));
  var ids = s.missions.ids.slice();
  for (var i = 0; i < ids.length; i++) add(claimMission(ids[i], now, { silent: true }));
  if (did.length) {
    haptic('victory');
    pop('+' + did.length + ' 보상', '모두 받기', 'levelup');
    toast('보상 ' + did.length + '개를 한 번에 받았어요!', 'good');
    saveState(s);
  }
  return { ok: did.length > 0, reason: did.length ? null : 'none', count: did.length, did: did, items: items, rewards: allRewards, grant: totals, pending: pendingCount(now) };
}
function pendingParts(t) {
  var now = toMs(t);
  var s = ensureState(now);
  var today = dateKey(now);
  var att = attClaimable(s, today) ? 1 : 0;
  var cb = s.comeback.pendingTier > 0 ? 1 : 0;
  var mis = 0;
  if (!(s.missions.date && today < s.missions.date)) {
    syncMissions(s, today);
    for (var i = 0; i < s.missions.ids.length; i++) {
      var id = s.missions.ids[i]; var d = missionById(id);
      if (d && !s.missions.claimed[id] && (s.missions.progress[id] || 0) >= d.target) mis++;
    }
  }
  return { attendance: att, comeback: cb, missions: mis, total: att + cb + mis };
}
function pendingCount(t) { return pendingParts(t).total; }

function attendanceState(t) {
  var now = toMs(t);
  var s = ensureState(now);
  var today = dateKey(now);
  var a = s.attendance;
  var claimedToday = a.lastClaimDate === today;
  var rollback = !!(a.lastClaimDate && today < a.lastClaimDate);
  var claimable = !claimedToday && !rollback;
  var nextStreak;
  if (claimedToday) nextStreak = a.streak || 1;
  else if (a.lastClaimDate && !rollback && diffDays(a.lastClaimDate, today) === 1) nextStreak = (a.streak || 0) + 1;
  else nextStreak = 1;
  if (nextStreak < 1) nextStreak = 1;
  var slotDay = ((nextStreak - 1) % 7) + 1;
  var cycle = Math.floor((nextStreak - 1) / 7) + 1;
  var days = [];
  for (var i = 0; i < ATTENDANCE_REWARDS.length; i++) {
    var r = ATTENDANCE_REWARDS[i];
    var st;
    if (rollback) st = 'locked';
    else if (claimedToday) st = r.day <= slotDay ? 'claimed' : 'locked';
    else st = r.day < slotDay ? 'claimed' : (r.day === slotDay ? 'today' : 'locked');
    days.push({ day: r.day, grand: !!r.grand, state: st, rewards: copyRewards(r.rewards) });
  }
  return {
    today: today, claimedToday: claimedToday, claimable: claimable, rollback: rollback,
    streak: a.streak || 0, nextStreak: nextStreak, day: slotDay, cycle: cycle,
    lastClaimDate: a.lastClaimDate || '', totalClaims: a.totalClaims || 0, days: days
  };
}
function comebackState(t) {
  var now = toMs(t);
  var s = ensureState(now);
  var c = s.comeback;
  var tier = c.pendingTier >= 2 ? 2 : 1;
  var def = c.pendingTier ? (tier === 2 ? COMEBACK.t2 : COMEBACK.t1) : null;
  return {
    pending: c.pendingTier > 0, tier: c.pendingTier || 0,
    title: def ? def.title : '', sub: def ? def.sub : '', icon: def ? def.icon : '',
    rewards: def ? copyRewards(def.rewards) : [],
    gapMs: c.gapMs || 0, gapHours: Math.floor((c.gapMs || 0) / HOUR_MS),
    episode: c.episode || '', claimedEpisodes: c.claimedEpisodes.slice(),
    tiers: { t1Hours: 24, t2Hours: 72 }
  };
}
function missions(t) {
  var now = toMs(t);
  var s = ensureState(now);
  var today = dateKey(now);
  var rollback = !!(s.missions.date && today < s.missions.date);
  syncMissions(s, today);
  var out = [];
  for (var i = 0; i < s.missions.ids.length; i++) {
    var id = s.missions.ids[i]; var def = missionById(id); if (!def) continue;
    var prog = Math.max(0, Math.min(def.target, s.missions.progress[id] || 0));
    var claimed = !!s.missions.claimed[id];
    out.push({
      id: id, slot: def.slot, eventKey: def.eventKey, title: def.title, desc: def.desc,
      target: def.target, progress: prog, claimed: claimed,
      claimable: !claimed && !rollback && prog >= def.target,
      progressPct: Math.min(100, Math.round((prog / def.target) * 100)),
      rewards: copyRewards(def.rewards)
    });
  }
  return out;
}
function track(eventKey, amount, t) {
  if (typeof eventKey !== 'string' || !eventKey) return { ok: false, changed: 0, ready: [], readyMissions: [] };
  var n = amount == null ? 1 : Math.floor(+amount);
  if (!isFinite(n) || n <= 0) return { ok: true, changed: 0, ready: [], readyMissions: [], pending: pendingCount(t) };
  var now = toMs(t);
  var s = ensureState(now);
  var today = dateKey(now);
  if (s.missions.date && today < s.missions.date) return { ok: true, changed: 0, ready: [], readyMissions: [], clock: true, pending: pendingCount(now) };
  syncMissions(s, today);
  var changed = 0, ready = [];
  for (var i = 0; i < s.missions.ids.length; i++) {
    var id = s.missions.ids[i]; var def = missionById(id); if (!def) continue;
    if (def.eventKey !== eventKey) continue;
    if (s.missions.claimed[id]) continue;
    var curv = Math.min(def.target, Math.max(0, s.missions.progress[id] || 0));
    if (curv >= def.target) continue;
    var nv = Math.min(def.target, curv + n);
    s.missions.progress[id] = nv; changed += (nv - curv);
    if (nv >= def.target) ready.push({ id: id, title: def.title, rewards: copyRewards(def.rewards) });
  }
  if (now > (s.lastSeenAt || 0)) s.lastSeenAt = now;
  if (!s.lastActiveDate || today > s.lastActiveDate) s.lastActiveDate = today;
  if (changed) saveState(s);
  if (ready.length) { haptic('loot'); toast('일일 미션 완료! 보상을 받아가세요', 'good'); }
  return { ok: true, changed: changed, ready: ready.map(function (r) { return r.id; }), readyMissions: ready, pending: pendingCount(now) };
}
function snapshot(t) {
  var now = toMs(t);
  var s = ensureState(now);
  return {
    today: dateKey(now), pending: pendingCount(now), pendingParts: pendingParts(now),
    attendance: attendanceState(now), comeback: comebackState(now), missions: missions(now),
    queue: s.queue.length, queueApplied: s.queueApplied || 0,
    lastSeenAt: s.lastSeenAt, lastActiveDate: s.lastActiveDate, createdAt: s.createdAt,
    totalClaims: s.attendance.totalClaims || 0, missionClaimedTotal: s.missions.claimedCount || 0
  };
}
function rotationFor(key) {
  if (!validDate(key)) return [];
  return rollMissions(key).map(function (d) { return { id: d.id, slot: d.slot, eventKey: d.eventKey, title: d.title, target: d.target, rewards: copyRewards(d.rewards) }; });
}

/* ================================================================ 7) 상용 1톤 UI 시트 (DESIGN-RULES) */
var doc = null;
try { doc = root.document || null; } catch (e) { doc = null; }
var overlay = null;

var CSS = [
  '#cplRetOverlay.cpl-ret-overlay{position:fixed;inset:0;z-index:400;margin:0;padding:0;background:rgba(18,26,24,.58);display:flex;align-items:flex-end;justify-content:center;border:0;backdrop-filter:none;-webkit-backdrop-filter:none;text-shadow:none;}',
  '#cplRetOverlay .cpl-ret-sheet{width:100%;max-width:460px;max-height:92vh;margin:0;background:#FAF8F4;color:#1F2933;border:0;border-radius:20px 20px 0 0;display:flex;flex-direction:column;overflow:hidden;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;text-shadow:none;font-family:inherit;font-size:14px;line-height:1.35;text-align:left;}',
  '#cplRetOverlay .cpl-ret-sheet *,#cplRetOverlay .cpl-ret-sheet *::before,#cplRetOverlay .cpl-ret-sheet *::after{box-sizing:border-box;border:0;text-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;box-shadow:none;}',
  '#cplRetOverlay button{font-family:inherit;font-size:13px;font-weight:800;cursor:pointer;appearance:none;-webkit-appearance:none;background:transparent;color:inherit;margin:0;padding:0;border:0;text-shadow:none;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;-webkit-tap-highlight-color:transparent;}',
  '#cplRetOverlay button:focus-visible{outline:2px solid #1E5B52;outline-offset:2px;}',
  '#cplRetOverlay .cpl-ret-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:18px 16px 10px;background:#FAF8F4;flex-shrink:0;}',
  '#cplRetOverlay .cpl-ret-titlewrap{min-width:0;display:flex;flex-direction:column;}',
  '#cplRetOverlay .cpl-ret-title{margin:0;font-size:19px;line-height:1.2;font-weight:800;color:#1F2933;letter-spacing:-.01em;}',
  '#cplRetOverlay .cpl-ret-sub{margin:4px 0 0;font-size:12px;line-height:1.3;color:#6E787C;}',
  '#cplRetOverlay .cpl-ret-close{min-width:44px;min-height:44px;width:44px;height:44px;padding:0;border:0;border-radius:12px;background:transparent;color:#1F2933;font-size:26px;line-height:1;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0;}',
  '#cplRetOverlay .cpl-ret-close:active{background:#F3EFE8;}',
  '#cplRetOverlay .cpl-ret-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:2px 16px 10px;display:flex;flex-direction:column;gap:12px;}',
  '#cplRetOverlay .cpl-ret-card{margin:0;background:#F3EFE8;border:0;border-radius:16px;padding:14px;}',
  '#cplRetOverlay .cpl-ret-sec-title{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:0 0 10px;}',
  '#cplRetOverlay .cpl-ret-sec-title b{font-size:15px;font-weight:800;color:#1F2933;}',
  '#cplRetOverlay .cpl-ret-sec-title span{font-size:12px;color:#6E787C;text-align:right;}',
  '#cplRetOverlay .cpl-ret-num{font-variant-numeric:tabular-nums;font-feature-settings:"tnum" 1;}',
  '#cplRetOverlay .cpl-ret-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;}',
  '#cplRetOverlay .cpl-ret-tile{background:#FAF8F4;border:0;border-radius:14px;padding:10px 6px 8px;display:flex;flex-direction:column;align-items:center;gap:4px;min-height:112px;text-align:center;}',
  '#cplRetOverlay .cpl-ret-tile.is-today,#cplRetOverlay .cpl-ret-tile.is-done{background:#E6F5F3;}',
  '#cplRetOverlay .cpl-ret-day{font-size:12px;font-weight:800;color:#6E787C;line-height:1.2;}',
  '#cplRetOverlay .cpl-ret-tile.is-today .cpl-ret-day,#cplRetOverlay .cpl-ret-tile.is-done .cpl-ret-day{color:#1E5B52;}',
  '#cplRetOverlay .cpl-ret-tile img{width:28px;height:28px;object-fit:contain;display:block;flex-shrink:0;}',
  '#cplRetOverlay .cpl-ret-rw{font-size:12px;font-weight:700;color:#1F2933;line-height:1.2;word-break:keep-all;}',
  '#cplRetOverlay .cpl-ret-tile.is-locked .cpl-ret-rw{color:#6E787C;font-weight:700;}',
  '#cplRetOverlay .cpl-ret-state{margin-top:auto;font-size:12px;font-weight:800;color:#1E5B52;line-height:1.2;min-height:16px;}',
  '#cplRetOverlay .cpl-ret-state.is-lock{color:#6E787C;font-weight:700;}',
  '#cplRetOverlay .cpl-ret-mini-btn{min-height:44px;width:100%;margin-top:auto;padding:0 6px;border-radius:12px;background:#1E5B52;color:#FAF8F4;font-size:13px;font-weight:800;display:flex;align-items:center;justify-content:center;}',
  '#cplRetOverlay .cpl-ret-mini-btn:active{background:#16453F;}',
  '#cplRetOverlay .cpl-ret-tile.day7{grid-column:1/-1;flex-direction:row;align-items:center;text-align:left;gap:10px;min-height:80px;padding:12px;}',
  '#cplRetOverlay .cpl-ret-tile.day7 img{width:38px;height:38px;}',
  '#cplRetOverlay .cpl-ret-d7txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;}',
  '#cplRetOverlay .cpl-ret-d7txt .cpl-ret-state{margin-top:0;}',
  '#cplRetOverlay .cpl-ret-tile.day7 .cpl-ret-mini-btn,#cplRetOverlay .cpl-ret-tile.day7 .cpl-ret-state{width:auto;flex-shrink:0;margin-top:0;}',
  '#cplRetOverlay .cpl-ret-tile.day7 .cpl-ret-mini-btn{padding:0 16px;}',
  '#cplRetOverlay .cpl-ret-d7txt .cpl-ret-mini-btn{align-self:flex-start;width:auto;margin-top:4px;}',
  '#cplRetOverlay .cpl-ret-mlist{display:flex;flex-direction:column;gap:8px;}',
  '#cplRetOverlay .cpl-ret-mission{display:flex;align-items:center;gap:10px;background:#FAF8F4;border:0;border-radius:14px;padding:10px 10px 10px 12px;}',
  '#cplRetOverlay .cpl-ret-mmain{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px;}',
  '#cplRetOverlay .cpl-ret-mtitle{display:flex;align-items:center;justify-content:space-between;gap:8px;}',
  '#cplRetOverlay .cpl-ret-mtitle b{font-size:14px;font-weight:800;color:#1F2933;line-height:1.25;}',
  '#cplRetOverlay .cpl-ret-mprog{font-size:12px;font-weight:800;color:#1E5B52;white-space:nowrap;}',
  '#cplRetOverlay .cpl-ret-bar{height:6px;border-radius:999px;background:#E4DFD5;overflow:hidden;}',
  '#cplRetOverlay .cpl-ret-bar i{display:block;height:100%;border-radius:999px;background:#1E5B52;}',
  '#cplRetOverlay .cpl-ret-mreward{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}',
  '#cplRetOverlay .cpl-ret-chip{display:inline-flex;align-items:center;gap:4px;min-height:24px;padding:2px 7px 2px 4px;border-radius:999px;background:#F3EFE8;font-size:12px;font-weight:700;color:#1F2933;line-height:1.1;white-space:nowrap;}',
  '#cplRetOverlay .cpl-ret-chip img{width:18px;height:18px;object-fit:contain;display:block;flex-shrink:0;}',
  '#cplRetOverlay .cpl-ret-btn{min-height:44px;min-width:84px;padding:0 12px;border-radius:14px;background:#1E5B52;color:#FAF8F4;font-size:13px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;white-space:nowrap;}',
  '#cplRetOverlay .cpl-ret-btn:active{background:#16453F;}',
  '#cplRetOverlay .cpl-ret-btn.is-off{background:#E4DFD5;color:#6E787C;cursor:default;}',
  '#cplRetOverlay .cpl-ret-btn.is-done{background:#E6F5F3;color:#1E5B52;cursor:default;}',
  '#cplRetOverlay .cpl-ret-comeback{display:flex;align-items:center;gap:12px;background:#1E5B52;border:0;border-radius:16px;padding:14px;color:#FAF8F4;}',
  '#cplRetOverlay .cpl-ret-comeback img{width:44px;height:44px;object-fit:contain;display:block;flex-shrink:0;}',
  '#cplRetOverlay .cpl-ret-cbtxt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;}',
  '#cplRetOverlay .cpl-ret-cbtxt b{font-size:15px;font-weight:800;color:#FAF8F4;line-height:1.25;}',
  '#cplRetOverlay .cpl-ret-cbtxt p{margin:0;font-size:12px;line-height:1.3;color:rgba(250,248,244,.8);}',
  '#cplRetOverlay .cpl-ret-cbrew{font-size:12px;font-weight:800;line-height:1.3;color:#FAF8F4;}',
  '#cplRetOverlay .cpl-ret-comeback .cpl-ret-btn{background:#FAF8F4;color:#1E5B52;}',
  '#cplRetOverlay .cpl-ret-comeback .cpl-ret-btn:active{background:#E6F5F3;}',
  '#cplRetOverlay .cpl-ret-foot{flex-shrink:0;display:flex;flex-direction:column;gap:6px;padding:10px 16px calc(12px + env(safe-area-inset-bottom,0px));background:#FAF8F4;}',
  '#cplRetOverlay .cpl-ret-all{width:100%;min-height:50px;border-radius:14px;background:#1E5B52;color:#FAF8F4;font-size:15px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:6px;}',
  '#cplRetOverlay .cpl-ret-all:active{background:#16453F;}',
  '#cplRetOverlay .cpl-ret-all.is-off{background:#E4DFD5;color:#6E787C;cursor:default;}',
  '#cplRetOverlay .cpl-ret-footnote{margin:0;font-size:12px;line-height:1.3;color:#6E787C;text-align:center;}'
].join('\n');

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; });
}
function iconImg(type) {
  var meta = REWARD_META[type]; if (!meta || !meta.icon) return '';
  return '<img src="' + esc(meta.icon) + '" alt="" draggable="false" loading="lazy">';
}
function injectStyle() {
  try {
    if (!doc) return;
    if (doc.getElementById('cpl-ret-style')) return;
    var head = doc.head || doc.getElementsByTagName('head')[0];
    if (!head) return;
    var st = doc.createElement('style');
    st.id = 'cpl-ret-style';
    st.type = 'text/css';
    st.appendChild(doc.createTextNode(CSS));
    head.appendChild(st);
  } catch (e) {}
}
function attTileHTML(d) {
  var def = ATTENDANCE_REWARDS[d.day - 1];
  var cls = 'cpl-ret-tile' + (d.grand ? ' day7' : '') + (d.state === 'today' ? ' is-today' : d.state === 'claimed' ? ' is-done' : ' is-locked');
  var icon = iconImg(def.rewards[0].type);
  var title = d.grand ? 'DAY 7 대보상' : 'DAY ' + d.day;
  var rw = summaryCompact(def.rewards);
  var state = '';
  if (d.state === 'today') state = '<button type="button" class="cpl-ret-mini-btn" data-ret-claim="attendance" aria-label="' + esc(title + ' 보상 받기') + '">받기</button>';
  else if (d.state === 'claimed') state = '<span class="cpl-ret-state">✓ 받음</span>';
  else state = '<span class="cpl-ret-state is-lock">잠김</span>';
  if (d.grand) {
    return '<div class="' + cls + '" data-day="' + d.day + '">' + icon +
      '<div class="cpl-ret-d7txt"><span class="cpl-ret-day">' + title + '</span><span class="cpl-ret-rw cpl-ret-num">' + esc(rw) + '</span>' + state + '</div>' +
      (d.state === 'today' ? '' : '') + '</div>';
  }
  return '<div class="' + cls + '" data-day="' + d.day + '">' + icon +
    '<span class="cpl-ret-day">' + title + '</span>' +
    '<span class="cpl-ret-rw cpl-ret-num">' + esc(rw) + '</span>' + state + '</div>';
}
function missionCardHTML(m) {
  var prog = Math.min(m.target, m.progress);
  var pct = Math.min(100, Math.round((prog / m.target) * 100));
  var btn;
  if (m.claimed) btn = '<span class="cpl-ret-btn is-done">✓ 받음</span>';
  else if (m.claimable) btn = '<button type="button" class="cpl-ret-btn" data-ret-claim="' + esc(m.id) + '" aria-label="' + esc(m.title + ' 보상 받기') + '">받기</button>';
  else btn = '<span class="cpl-ret-btn is-off">' + (prog > 0 ? '진행 중' : '도전') + '</span>';
  var chips = '';
  for (var i = 0; i < m.rewards.length; i++) {
    chips += '<span class="cpl-ret-chip">' + iconImg(m.rewards[i].type) + '<span class="cpl-ret-num">' + esc(compactReward(m.rewards[i])) + '</span></span>';
  }
  return '<div class="cpl-ret-mission' + (m.claimed ? ' is-done' : m.claimable ? ' is-ready' : '') + '" data-mid="' + esc(m.id) + '">' +
    '<div class="cpl-ret-mmain">' +
      '<div class="cpl-ret-mtitle"><b>' + esc(m.title) + '</b><span class="cpl-ret-mprog cpl-ret-num">' + prog + '/' + m.target + '</span></div>' +
      '<div class="cpl-ret-bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="cpl-ret-mreward">' + chips + '</div>' +
    '</div>' + btn + '</div>';
}
function comebackHTML(cb) {
  var rw = summaryCompact(cb.rewards);
  return '<div class="cpl-ret-comeback" data-tier="' + cb.tier + '">' +
    (cb.icon ? '<img src="' + esc(cb.icon) + '" alt="" draggable="false">' : '') +
    '<div class="cpl-ret-cbtxt"><b>' + esc(cb.title) + '</b><p>' + esc(cb.sub) + '</p><span class="cpl-ret-cbrew cpl-ret-num">' + esc(rw) + '</span></div>' +
    '<button type="button" class="cpl-ret-btn" data-ret-claim="comeback" aria-label="' + esc(cb.title + ' 받기') + '">받기</button>' +
  '</div>';
}
function bodyHTML() {
  var now = clock();
  var cb = comebackState(now);
  var att = attendanceState(now);
  var ms = missions(now);
  var html = '';
  if (cb.pending) html += comebackHTML(cb);
  var streakNow = att.claimedToday ? att.streak : Math.max(0, att.nextStreak - 1);
  html += '<section class="cpl-ret-card" aria-label="7일 연속 출석">' +
    '<div class="cpl-ret-sec-title"><b>7일 연속 출석</b><span class="cpl-ret-num">' + (att.claimedToday ? '오늘 DAY ' + att.day + ' 완료' : '오늘 DAY ' + att.day + ' 차례') + ' · 연속 ' + streakNow + '일</span></div>' +
    '<div class="cpl-ret-grid">' + att.days.map(attTileHTML).join('') + '</div>' +
  '</section>';
  html += '<section class="cpl-ret-card" aria-label="오늘의 미션">' +
    '<div class="cpl-ret-sec-title"><b>오늘의 미션 3</b><span>매일 자정 새로 열려요</span></div>' +
    '<div class="cpl-ret-mlist">' + ms.map(missionCardHTML).join('') + '</div>' +
  '</section>';
  return html;
}
function render() {
  if (!isOpen()) return false;
  try {
    var body = doc.getElementById('cplRetBody');
    if (!body) return false;
    var sc = body.scrollTop || 0;
    body.innerHTML = bodyHTML();
    try { body.scrollTop = sc; } catch (e) {}
    var parts = pendingParts(clock());
    var allBtn = doc.getElementById('cplRetAll');
    var nEl = doc.getElementById('cplRetAllN');
    var note = doc.getElementById('cplRetNote');
    if (nEl) nEl.textContent = parts.total > 0 ? '(' + parts.total + ')' : '';
    if (allBtn) {
      allBtn.classList.toggle('is-off', parts.total === 0);
      allBtn.setAttribute('aria-disabled', parts.total === 0 ? 'true' : 'false');
    }
    if (note) note.textContent = parts.total > 0 ? '출석 · 복귀 · 미션 보상을 한 번에 받아요' : '오늘 받을 보상이 없어요 · 내일 다시 만나요!';
    return true;
  } catch (e) { return false; }
}
function upTo(node, test) {
  var n = node, guard = 0;
  while (n && n !== doc && guard++ < 40) {
    if (n.nodeType === 1 && test(n)) return n;
    n = n.parentNode;
  }
  return null;
}
function onOverlayClick(e) {
  try {
    var t = e && e.target;
    if (!t) return;
    if (t === overlay || (t.id === 'cplRetOverlay')) { close(); return; }
    var claimEl = upTo(t, function (n) { return n.hasAttribute && n.hasAttribute('data-ret-claim'); });
    if (claimEl) {
      var id = claimEl.getAttribute('data-ret-claim');
      var now = clock();
      if (id === 'attendance') claimAttendance(now);
      else if (id === 'comeback') claimComeback(now);
      else claim(id, now);
      render();
      return;
    }
    var allEl = upTo(t, function (n) { return n.id === 'cplRetAll'; });
    if (allEl) {
      var parts = pendingParts(clock());
      if (parts.total > 0) { claimAll(clock()); render(); }
      return;
    }
    var closeEl = upTo(t, function (n) { return n.id === 'cplRetClose'; });
    if (closeEl) { close(); return; }
  } catch (err) {}
}
function onKeyDown(e) {
  try { if (e && (e.key === 'Escape' || e.keyCode === 27)) close(); } catch (err) {}
}
function isOpen() {
  try { return !!(doc && doc.getElementById('cplRetOverlay')); } catch (e) { return false; }
}
function open(tab, t) {
  if (!doc || !doc.body) return false;
  try {
    begin(t);
    injectStyle();
    var existing = doc.getElementById('cplRetOverlay');
    if (existing) { overlay = existing; render(); return true; }
    var ov = doc.createElement('div');
    ov.id = 'cplRetOverlay';
    ov.className = 'cpl-ret-overlay';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', '출석 · 일일 미션');
    ov.innerHTML =
      '<div class="cpl-ret-sheet" id="cplRetSheet" role="document">' +
        '<div class="cpl-ret-head">' +
          '<div class="cpl-ret-titlewrap"><h2 class="cpl-ret-title">출석 · 일일 미션</h2><p class="cpl-ret-sub" id="cplRetSub">매일 출석하고 미션을 깨면 보상이 쏟아져요!</p></div>' +
          '<button type="button" class="cpl-ret-close" id="cplRetClose" aria-label="닫기">×</button>' +
        '</div>' +
        '<div class="cpl-ret-body" id="cplRetBody"></div>' +
        '<div class="cpl-ret-foot">' +
          '<button type="button" class="cpl-ret-all" id="cplRetAll"><span>모두 받기</span> <span id="cplRetAllN" class="cpl-ret-num"></span></button>' +
          '<p class="cpl-ret-footnote" id="cplRetNote"></p>' +
        '</div>' +
      '</div>';
    doc.body.appendChild(ov);
    overlay = ov;
    ov.addEventListener('click', onOverlayClick);
    if (doc.addEventListener) doc.addEventListener('keydown', onKeyDown);
    render();
    return true;
  } catch (e) {
    try { close(); } catch (er) {}
    return false;
  }
}
function close() {
  try { if (doc && doc.removeEventListener) doc.removeEventListener('keydown', onKeyDown); } catch (e) {}
  try {
    var el = overlay;
    if (!el || !el.parentNode) el = doc && doc.getElementById('cplRetOverlay');
    if (el && el.parentNode) el.parentNode.removeChild(el);
  } catch (e) {}
  overlay = null;
  return true;
}

/* ================================================================ 8) 공개 API (window.CPL_RETENTION) */
var api = {
  __installed: true,
  VERSION: VERSION,
  SCHEMA: SCHEMA,
  STORE_KEY: STORE_KEY,
  REWARD_META: REWARD_META,
  DAY_REWARDS: ATTENDANCE_REWARDS,
  COMEBACK_REWARDS: COMEBACK,
  MISSION_DEFS: MISSION_DEFS,
  EVENT_KEYS: EVENT_KEYS,

  /* 접속 · 복귀 감지 */
  begin: begin, init: begin, touch: touch,
  /* 일일 미션 */
  track: track, claim: claim, claimAll: claimAll,
  claimAttendance: claimAttendance, claimComeback: claimComeback,
  missions: missions, getMissions: missions, rotationFor: rotationFor,
  pendingCount: pendingCount, pendingParts: pendingParts,
  /* 상태 */
  attendanceState: attendanceState, comebackState: comebackState, snapshot: snapshot, state: snapshot,
  /* 보상 */
  grantReward: grantReward, applyReward: applyReward, flushQueue: flushQueue,
  rewardLabel: rewardText,
  /* UI */
  open: open, close: close, isOpen: isOpen, refresh: render,
  /* 유틸 · 테스트 훅 */
  dateKey: dateKey,
  _now: clock,
  _setClock: function (fn) { clockFn = (typeof fn === 'function') ? fn : null; return true; },
  _reset: function (t) {
    try { close(); } catch (e) {}
    try { var st = getStore(); if (st) st.removeItem(STORE_KEY); } catch (e) {}
    cur = defaultState();
    return begin(t == null ? clock() : t);
  },
  _inspect: function () { return cur; },
  _loadInfo: function () { return { state: lastLoad.state, backedUp: lastLoad.backedUp, corruptKey: CORRUPT_KEY }; }
};

root.CPL_RETENTION = api;

/* 자동 시작 — 접속 시각 기록 + 복귀 감지 + 밀린 보상 지급 */
try { begin(clock(), true); } catch (e) {}
try {
  if (doc && doc.addEventListener) {
    doc.addEventListener('visibilitychange', function () { try { if (!doc.hidden) begin(clock(), true); } catch (e) {} });
  }
  if (root.addEventListener) {
    root.addEventListener('pagehide', function () { try { touch(clock()); } catch (e) {} });
  }
} catch (e) {}
try {
  if (typeof setTimeout === 'function') {
    setTimeout(function () { try { if (root.FANTASY && root.FANTASY.api) root.FANTASY.api.retention = api; } catch (e) {} }, 0);
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : globalThis);

;

/* ─── [9/10] petland-ranking.js ─── */
/* 🏆 팡팡 펫 월드 (PANGPANG PET WORLD) v114 — 통합 랭킹 TOP 10 리더보드 (window.CPL_RANKING)
   -----------------------------------------------------------------------------------------------
   #57709 · #57712 — 경쟁심 폭발 상용 TOP 10 리더보드 (독립 모듈 · 다른 파일 무접촉 · 브라우저 API 없어도 예외 0)

   · 탭 6종 : 종합/도감(codex) · 오션 먹방!(aqua) · 몬스터 웨이브!(survival) · 팡팡 러시!(rush) · 스위트 팡팡!(match3) · 타일 트리오!(tileking)
   · 탭별 TOP 10 : 1·2·3위 금/은/동 원형 배지 · 닉네임(한국/영문 캐주얼 시드) · Lv/기록 · 점수(tabular-nums)
                  · 주간 시즌(KST 월요일 시작, ISO 주차) 시드 → 주마다 자연스러운 순위 변동 + ▲/▼ 주간 변동폭
   · 내 실제 기록 자동 반영 : 게임 저장 데이터(CPL.game 또는 localStorage 'cube-pet-land-v37-save') + submitScore()
   · 하단 고정 '내 순위 N위 · 내 기록' + '다음 순위까지 -N점!' + 다음 순위까지 진행 바 (10위 밖이어도 항상 표시)
   · 순위 상승! → CPL_POP?.show('순위 상승!', …, 'levelup') / CPL_HAPTICS?.play('victory') 옵셔널 연동
   · 상용 1톤 UI 시트 : 완전 불투명 #FAF8F4 웜 크림 · #1E5B52 딥틸 · border:0 · backdrop-filter:none
                        · text-shadow:none · box-shadow:none · 터치 44px+ · tabular-nums · 플랫 ×
                        (CSS 는 JS 가 <style id="cplRankStyle"> 로 주입 — 외부 CSS 파일 무접촉)
   · 저장 : localStorage 'cpl-ranking-v1' (깨진 데이터/잘못된 타입 자동 복구 · 저장소 없음·쿼터 초과에도 예외 0)

   공개 API (window.CPL_RANKING)
     open(tabId?)                     → boolean  랭킹 시트 열기 (탭 생략 시 마지막 탭/종합·도감)
     close()                          → boolean  시트 닫기
     setTab(tabId)                    → boolean  탭 전환 ('종합/도감'·'아쿠아'·'매치3' 같은 한글 별칭 허용)
     submitScore(tabId, score, meta?) → object   내 기록 제출 { ok, tab, score, best, prevBest, improved, rank, prevRank, rankUp, gap, … }
     refresh()                        → boolean  열려 있으면 현재 기록·게임 데이터로 다시 그리기
     isOpen()                         → boolean
     getTab()                         → string   현재 선택된 탭 id
     getState()                       → { version, tab, open, repairs, store, hasDom }
     getTabs()                        → [{ id, ko, unit, crit }] × 6
     getSeason(now?)                  → { key:'2026-W53', serial, year, week, daysLeft, label }
     getMyRecord(tabId)               → { tab, score, meta, has }
     getBoard(tabId, now?)            → [{ rank, name, lv, score, rec, delta }] × 48 (상위 경쟁자 풀 · 결정적)
     getStanding(tabId, now?)         → { rank, total, myScore, gap, pct, top[10], next, inTop10, … }
     reset()                          → boolean  내 제출 기록·랭킹 저장 초기화 (게임 세이브는 무접촉)
     VERSION · STORE_KEY · TABS

   index.html 통합 (1줄, </body> 직전 · petland-haptics.js 뒤):
     <script src="js/petland-ranking.js?v=174"></script>

   게임 코드 연결 예시(선택):
     CPL_RANKING.submitScore('rush', result.score, { stage: result.stage });
     CPL_RANKING.open('survival');
   ----------------------------------------------------------------------------------------------- */
(function(root){
'use strict';
if (!root) return;
if (root.CPL_RANKING) return; /* 중복 로드 멱등 */
/* v162(#68762·#68772): 기능성 폰트 기호(▲·▼) 금지 — 균일 2.4px 선 인라인 SVG */
var V162_ARROW_UP = '<svg class="v162-gl v162-gl-aup" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
var V162_ARROW_DOWN = '<svg class="v162-gl v162-gl-adown" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>';

var VERSION = '114';
var STORE_KEY = 'cpl-ranking-v1';
var SAVE_KEY = 'cube-pet-land-v37-save';
var SHEET_ID = 'cplRankSheet';
var STYLE_ID = 'cplRankStyle';
var POOL_N = 48;           /* 경쟁자 풀 (TOP 10 표시 + 11~48위 숨김 추적 → 내 순위/다음 순위 계산) */
var SCORE_CAP = 999999999;

/* ---------------- 탭 6종 (표시 순서 고정) ---------------- */
var TABS = [
  { id: 'codex',    ko: '종합/도감',   unit: '점', crit: '도감 등록 + 영웅 Lv + 오락실 Lv', top: 4380, floor: 480,  decay: 0.855, step: 5,  lvMax: 30 },
  { id: 'aqua',     ko: '오션 먹방!',  unit: '점', crit: '오션 먹방! 최고 점수',          top: 7860, floor: 980,  decay: 0.860, step: 10, lvMax: 30 },
  { id: 'survival', ko: '몬스터 웨이브!', unit: '킬', crit: '몬스터 웨이브! 최다 처치',   top: 1180, floor: 44,   decay: 0.870, step: 1,  lvMax: 30 },
  { id: 'rush',     ko: '팡팡 러시!',  unit: '점', crit: '팡팡 러시! 한 판 최고 점수',    top: 5980, floor: 480,  decay: 0.860, step: 10, lvMax: 30 },
  { id: 'match3',   ko: '스위트 팡팡!', unit: '점', crit: '스위트 팡팡! 한 판 최고 점수', top: 9840, floor: 1120, decay: 0.865, step: 10, lvMax: 30 },
  { id: 'tileking', ko: '타일 트리오!', unit: '점', crit: '타일 트리오! 한 판 최고 점수', top: 7420, floor: 760,  decay: 0.865, step: 10, lvMax: 30 }
];
var TAB_BY_ID = {};
(function(){ for (var i = 0; i < TABS.length; i++) TAB_BY_ID[TABS[i].id] = TABS[i]; })();

var TAB_ALIAS = {
  'codex': 'codex', '종합': 'codex', '도감': 'codex', '종합/도감': 'codex', '종합·도감': 'codex', '종합 도감': 'codex',
  'overall': 'codex', 'all': 'codex', 'total': 'codex', 'collection': 'codex',
  'aqua': 'aqua', '아쿠아': 'aqua', '3d아쿠아': 'aqua', '3d 아쿠아': 'aqua', 'aqua3d': 'aqua', '3d-aqua': 'aqua',
  'survival': 'survival', '서바이벌': 'survival', '펫서바이벌': 'survival', '펫 서바이벌': 'survival', 'sv': 'survival',
  'rush': 'rush', '러시': 'rush', '펫러시': 'rush', '펫 러시': 'rush',
  'match3': 'match3', '매치3': 'match3', '매치-3': 'match3', '매치 3': 'match3', 'm3': 'match3',
  'tileking': 'tileking', '타일킹': 'tileking', '타일 킹': 'tileking', '타일 트리오': 'tileking', '타일 트리오!': 'tileking', 'tile': 'tileking', 'tk': 'tileking',
  '오션 먹방': 'aqua', '오션 먹방!': 'aqua', '몬스터 웨이브': 'survival', '몬스터 웨이브!': 'survival', '팡팡 러시': 'rush', '팡팡 러시!': 'rush', '스위트 팡팡': 'match3', '스위트 팡팡!': 'match3'
};

/* ---------------- 실감 나는 한국/영문 캐주얼 닉네임 시드 (중복 0) ---------------- */
var NICKNAMES = [
  '큐비러버', '펫수집왕', '달빛여우', '복숭아젤리', '구름빵', '젤리곰', '수박화채', '초코칩', '민트초코', '별사탕',
  '도토리', '호두과자', '복실이', '몽글몽글', '콩콩이', '딸기우유', '바나나킥', '감귤왕', '고구마', '호떡',
  '붕어빵', '솜사탕', '옥수수', '메론빵', '참외킹', '냥냥펀치', '토끼풀', '해바라기', '반딧불', '무지개물고기',
  '용감한펫', '큐브대장', '슈크림', '달고나', '요구르트', '초코우유',
  'Mochi', 'Luna', 'Biscuit', 'PixelPet', 'Nova', 'Kiwi', 'Tofu', 'Coco', 'Milo', 'Jelly',
  'BaoBao', 'Yuzu', 'Mango', 'Taro', 'Pudding', 'Bubbles', 'Bean', 'Clover', 'Pebble', 'Ziggy',
  'Sprout', 'Noodle', 'Dumpling', 'Cinnamon', 'Cupcake', 'Peachy', 'Kiko', 'Roro', 'Moko', 'Bibi'
];

/* ---------------- 환경 접근 (전부 예외 0 가드) ---------------- */
function doc(){ try { return root.document || (typeof document !== 'undefined' ? document : null); } catch (e) { return null; } }
function ls(){ try { if (root.localStorage) return root.localStorage; } catch (e) {} try { if (typeof localStorage !== 'undefined') return localStorage; } catch (e) {} return null; }
function nowMs(){ try { var n = Date.now(); return (typeof n === 'number' && isFinite(n)) ? n : 0; } catch (e) { return 0; } }
function has(o, k){ try { return Object.prototype.hasOwnProperty.call(o, k); } catch (e) { return false; } }

/* ---------------- 결정적 난수 (해시 + mulberry32) ---------------- */
function hashStr(s){
  s = String(s);
  var h = 2166136261 >>> 0;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function mulberry32(a){
  a = a >>> 0;
  return function(){
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(arr, rng){
  for (var i = arr.length - 1; i > 0; i--) {
    var j = Math.floor(rng() * (i + 1));
    var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
  }
  return arr;
}

/* ---------------- 숫자·문자 정리 유틸 ---------------- */
function num(v){ var n = (typeof v === 'string' && v.trim() !== '') ? Number(v) : v; return (typeof n === 'number' && isFinite(n) && n > 0) ? n : 0; }
function intIn(v, a, b, def){ var n = (typeof v === 'string' && v.trim() !== '') ? Number(v) : v; if (typeof n !== 'number' || !isFinite(n)) return def; n = Math.floor(n); if (n < a) return a; if (n > b) return b; return n; }
function toScore(v){
  var n = (typeof v === 'string' && v.trim() !== '') ? Number(v) : v;
  if (typeof n !== 'number' || !isFinite(n)) return null;
  if (n < 0) return null;
  n = Math.round(n);
  if (n > SCORE_CAP) n = SCORE_CAP;
  return n;
}
function fmtNum(n){
  n = Math.max(0, Math.round(num(n)));
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
function esc(s){
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function normTab(v){
  if (typeof v !== 'string') return null;
  var k = v.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!k) return null;
  if (has(TAB_BY_ID, k)) return k;
  if (has(TAB_ALIAS, k)) return TAB_ALIAS[k];
  return null;
}
function metaText(meta){
  if (meta == null) return '';
  if (typeof meta === 'string') return meta.replace(/\s+/g, ' ').trim().slice(0, 48);
  if (typeof meta === 'object') {
    var out = [];
    for (var k in meta) {
      if (!has(meta, k)) continue;
      var v = meta[k];
      if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
        out.push(String(k).slice(0, 12) + ' ' + String(v).slice(0, 14));
        if (out.length >= 3) break;
      }
    }
    return out.join(' · ').slice(0, 48);
  }
  return String(meta).slice(0, 48);
}

/* ---------------- 주간 시즌 (KST · ISO 주차 · 월요일 시작) ---------------- */
function seasonInfo(at){
  var t = (typeof at === 'number' && isFinite(at)) ? at : nowMs();
  var d = new Date(t + 9 * 3600000); /* KST = UTC+9 */
  var ud = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  var dow = (ud.getUTCDay() + 6) % 7; /* 월=0 … 일=6 */
  var thu = new Date(ud.getTime());
  thu.setUTCDate(ud.getUTCDate() + (3 - dow)); /* 이 주의 목요일 → ISO 주 귀속 연/주 */
  var isoYear = thu.getUTCFullYear();
  var doy = Math.floor((Date.UTC(isoYear, thu.getUTCMonth(), thu.getUTCDate()) - Date.UTC(isoYear, 0, 1)) / 86400000) + 1;
  var week = Math.floor((doy - 1) / 7) + 1;
  if (week < 1) week = 1; if (week > 53) week = 53;
  var serial = isoYear * 54 + week;
  var daysLeft = 6 - dow; /* 월요일 D-6 … 일요일 D-0 */
  return {
    key: isoYear + '-W' + (week < 10 ? '0' + week : String(week)),
    serial: serial,
    year: isoYear,
    week: week,
    daysLeft: daysLeft,
    label: isoYear + '년 ' + week + '주차'
  };
}

/* ---------------- 결정적 경쟁자 보드 (탭 × 주차) ---------------- */
var rawCache = {};
var boardCache = {};
function rawBoard(tabId, serial){
  var ck = tabId + '@' + serial;
  if (rawCache[ck]) return rawCache[ck];
  var tab = TAB_BY_ID[tabId];
  /* 1) 탭 고정 멤버 48명 (모든 주차 동일 인물 풀 · 앞일수록 실력 상위) */
  var deck = shuffle(NICKNAMES.slice(), mulberry32(hashStr('cplrk:pool:' + tabId))).slice(0, Math.min(POOL_N, NICKNAMES.length));
  /* 2) 주차별 컨디션(±11% + 가끔 대박/부진) → 순위가 주마다 자연스럽게 ±몇 계단씩 움직임 */
  var rng = mulberry32(hashStr('cplrk:season:' + tabId + ':' + serial));
  var rows = [];
  var ceil = Math.round((tab.top * 1.05) / tab.step) * tab.step;
  for (var i = 0; i < deck.length; i++) {
    var name = deck[i];
    var base = tab.floor + (tab.top - tab.floor) * Math.pow(tab.decay, i);
    var jit = 0.89 + rng() * 0.22;
    var form = rng();
    if (form < 0.10) jit *= 1.06; else if (form > 0.90) jit *= 0.94;
    var sc = Math.round((base * jit) / tab.step) * tab.step;
    if (sc > ceil) sc = ceil;
    if (sc < tab.floor) sc = tab.floor;
    rows.push({ name: name, score: sc, tie: hashStr(tabId + ':' + serial + ':' + name) });
  }
  rows.sort(function(a, b){ return (b.score - a.score) || (a.tie - b.tie); });
  for (i = 0; i < rows.length; i++) {
    var r = rows[i];
    var rel = Math.max(0, Math.min(1, r.score / tab.top));
    var lv = 1 + Math.round((tab.lvMax - 1) * Math.pow(rel, 0.72));
    var lj = (hashStr('lv:' + tabId + ':' + serial + ':' + r.name) % 3) - 1;
    r.lv = Math.max(1, Math.min(tab.lvMax, lv + lj));
    var recTxt;
    if (tabId === 'codex') {
      var cx = Math.max(1, Math.min(30, Math.round(r.lv * 0.86 + ((r.tie % 3) - 1))));
      recTxt = '도감 ' + cx + '/30';
    } else {
      var stg = Math.max(1, Math.min(30, Math.round(1 + 22 * Math.pow(rel, 0.8))));
      recTxt = stg + '스테이지';
    }
    r.rec = 'Lv.' + r.lv + ' · ' + recTxt;
    r.rank = i + 1;
    r.delta = 0;
  }
  rawCache[ck] = rows;
  if (countKeys(rawCache) > 180) rawCache = {};
  return rows;
}
function countKeys(o){ var n = 0; for (var k in o) if (has(o, k)) n++; return n; }
function boardFor(tabId, serial){
  var ck = tabId + '@' + serial;
  if (boardCache[ck]) return boardCache[ck];
  var cur = rawBoard(tabId, serial);
  var prev = rawBoard(tabId, serial - 1);
  var prevMap = {};
  for (var i = 0; i < prev.length; i++) prevMap[prev[i].name] = i + 1;
  var rows = [];
  for (i = 0; i < cur.length; i++) {
    var r = cur[i];
    var pr = prevMap[r.name] || (i + 1);
    rows.push({ rank: i + 1, name: r.name, lv: r.lv, score: r.score, rec: r.rec, delta: pr - (i + 1) });
  }
  boardCache[ck] = { tabId: tabId, serial: serial, rows: rows };
  if (countKeys(boardCache) > 120) boardCache = {};
  return boardCache[ck];
}

/* ---------------- 게임 저장 데이터 읽기 (CPL.game 우선 → localStorage 폴백) ---------------- */
function readGame(){
  try {
    var C = root.CPL;
    if (C && C.game && typeof C.game === 'object') return C.game;
  } catch (e) {}
  try {
    var L = ls(); if (!L) return null;
    var raw = L.getItem(SAVE_KEY); if (!raw) return null;
    var g = JSON.parse(raw);
    if (g && typeof g === 'object' && !Array.isArray(g)) return g;
  } catch (e) {}
  return null;
}
function playerName(){
  try {
    var C = root.CPL;
    if (C) {
      if (typeof C.playerName === 'function') { var n = C.playerName(); if (n) return String(n).trim().slice(0, 16) || '큐비'; }
      if (C.game && C.game.playerName) { var s = String(C.game.playerName).trim(); if (s) return s.slice(0, 16); }
    }
  } catch (e) {}
  var g = readGame();
  if (g && g.playerName) { var s2 = String(g.playerName).trim(); if (s2) return s2.slice(0, 16); }
  return '큐비';
}

/* 게임 저장 데이터 → 탭별 내 실제 기록 */
function recordFromGame(tabId, g){
  var out = { score: 0, meta: '' };
  if (!g || typeof g !== 'object') return out;
  if (tabId === 'codex') {
    var cap = Array.isArray(g.captured) ? g.captured : [];
    var seen = {}, n = 0;
    for (var i = 0; i < cap.length; i++) { var c = cap[i]; if (c && c.key && !seen[c.key]) { seen[c.key] = 1; n++; } }
    try { if (root.CPL && typeof root.CPL.codexCount === 'function') { var cc = root.CPL.codexCount(); if (typeof cc === 'number' && isFinite(cc) && cc > n) n = Math.min(999, Math.floor(cc)); } } catch (e) {}
    var heroLvl = intIn(g.hero && g.hero.lvl, 1, 99, 1);
    var masterLvl = intIn(g.arcade && g.arcade.master && g.arcade.master.lv, 1, 99, 1);
    out.score = n * 100 + heroLvl * 40 + masterLvl * 30;
    out.meta = '도감 ' + n + '/30 · Lv.' + heroLvl;
    return out;
  }
  var arc = (g.arcade && typeof g.arcade === 'object') ? g.arcade : {};
  var games = (arc.games && typeof arc.games === 'object') ? arc.games : {};
  if (tabId === 'aqua') {
    var ab = (arc.aquaBest && typeof arc.aquaBest === 'object') ? arc.aquaBest : {};
    var ag = games.aqua || {};
    var sc = Math.round(Math.max(num(ab.score), num(ag.bestScore)));
    out.score = sc;
    if (sc > 0) { var lv = intIn(ab.lv, 1, 99, 0); out.meta = lv ? ('최고 Lv.' + lv) : '아쿠아 최고 기록'; }
    return out;
  }
  var ag2 = games[tabId];
  if (ag2 && typeof ag2 === 'object') {
    var sc2 = Math.round(num(ag2.bestScore));
    out.score = sc2;
    if (sc2 > 0) { var stg = intIn(ag2.best, 1, 9999, 0); out.meta = stg ? ('최고 ' + stg + '스테이지') : ''; }
  }
  return out;
}

/* ---------------- 저장소 'cpl-ranking-v1' ---------------- */
var repairs = 0;
function freshStore(){ return { v: 1, best: {}, lastRank: {}, updatedAt: 0, repairs: repairs }; }
function cleanMetaIn(v){ return metaText(v); }
function loadStore(){
  var L = ls(); if (!L) return freshStore();
  var raw = null; try { raw = L.getItem(STORE_KEY); } catch (e) { return freshStore(); }
  if (raw == null || raw === '') return freshStore();
  var o = null; try { o = JSON.parse(raw); } catch (e) { o = null; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) {   /* 깨진 JSON·타입 → 자동 복구 */
    repairs++;
    var f = freshStore();
    try { L.setItem(STORE_KEY, JSON.stringify(f)); } catch (e2) {}
    return f;
  }
  var out = freshStore();
  out.repairs = intIn(o.repairs, 0, 1000000, repairs);
  if (out.repairs > repairs) repairs = out.repairs;
  out.updatedAt = num(o.updatedAt);
  if (o.best && typeof o.best === 'object' && !Array.isArray(o.best)) {
    for (var i = 0; i < TABS.length; i++) {
      var id = TABS[i].id, e = o.best[id];
      if (!e || typeof e !== 'object' || Array.isArray(e)) continue;
      var sc = toScore(e.score);
      if (sc === null || sc <= 0) continue;
      out.best[id] = { score: sc, at: num(e.at), meta: cleanMetaIn(e.meta) };
    }
  }
  if (o.lastRank && typeof o.lastRank === 'object' && !Array.isArray(o.lastRank)) {
    for (i = 0; i < TABS.length; i++) {
      id = TABS[i].id; e = o.lastRank[id];
      if (!e || typeof e !== 'object' || Array.isArray(e)) continue;
      var rk = intIn(e.rank, 1, 999, 0);
      if (!rk) continue;
      out.lastRank[id] = { rank: rk, season: typeof e.season === 'string' ? e.season.slice(0, 12) : '', at: num(e.at) };
    }
  }
  return out;
}
function saveStore(st){
  try {
    var L = ls(); if (!L) return false;
    st.v = 1; st.updatedAt = nowMs(); st.repairs = repairs;
    L.setItem(STORE_KEY, JSON.stringify(st));
    return true;
  } catch (e) { return false; }
}

/* 내 기록 = max(게임 세이브에서 읽은 실제 기록, submitScore 제출 기록) */
function myRecord(tabId){
  var st = loadStore();
  var game = readGame();
  var r = recordFromGame(tabId, game);
  var sb = st.best[tabId];
  if (sb && sb.score > r.score) { r.score = sb.score; if (sb.meta) r.meta = sb.meta; }
  else if (sb && sb.score === r.score && sb.meta && !r.meta) { r.meta = sb.meta; }
  if (r.score > 0 && !r.meta) r.meta = '내 최고 기록';
  if (r.score <= 0) r.meta = '아직 기록 없음';
  r.has = r.score > 0;
  return r;
}

/* ---------------- 내 순위·다음 순위 계산 ---------------- */
function standingFor(tabId, score, at, meta){
  var tab = TAB_BY_ID[tabId]; if (!tab) return null;
  var sn = seasonInfo(at);
  var comps = boardFor(tabId, sn.serial).rows;
  var mine = toScore(score); if (mine === null) mine = 0;
  var myName = playerName();

  /* 닉네임 충돌 시 경쟁자 1명을 안 쓰는 스페어 닉네임으로 치환 */
  var collide = false, i, q;
  for (i = 0; i < comps.length; i++) if (comps[i].name === myName) { collide = true; break; }
  var spare = null;
  if (collide) {
    for (q = 0; q < NICKNAMES.length; q++) {
      var used = false;
      for (i = 0; i < comps.length; i++) if (comps[i].name === NICKNAMES[q]) { used = true; break; }
      if (!used) { spare = NICKNAMES[q]; break; }
    }
    if (!spare) spare = '도전자';
  }
  function cname(n){ return (collide && n === myName) ? spare : n; }

  var above = 0;
  while (above < comps.length && comps[above].score > mine) above++;
  var rank = above + 1;
  var total = comps.length + 1;
  var next = above > 0 ? comps[above - 1] : null;
  var below = above < comps.length ? comps[above] : null;
  var gap = next ? Math.max(1, next.score - mine) : 0;

  var meEntry = { me: true, name: myName, score: mine, lv: 0, delta: 0, meta: meta || '' };
  var merged = [];
  if (above === 0) merged.push(meEntry);
  for (i = 0; i < comps.length; i++) {
    var cr = comps[i];
    merged.push({ me: false, name: cname(cr.name), score: cr.score, lv: cr.lv, delta: cr.delta, meta: cr.rec || ('Lv.' + cr.lv) });
    if (i === above - 1) merged.push(meEntry);
  }
  var top = [];
  for (i = 0; i < merged.length && top.length < 10; i++) {
    var e = merged[i];
    top.push({ me: !!e.me, name: e.name, score: e.score, lv: e.lv, delta: e.delta, meta: e.meta, rank: i + 1 });
  }

  var pct;
  if (rank <= 1) pct = 100;
  else {
    var start = below ? below.score : 0;
    var target = next ? next.score : mine;
    var span = Math.max(1, target - start);
    pct = Math.max(4, Math.min(100, Math.round(((mine - start) / span) * 100)));
  }

  return {
    tab: tabId,
    season: sn,
    rank: rank,
    total: total,
    myScore: mine,
    gap: gap,
    pct: pct,
    inTop10: rank <= 10,
    top: top,
    next: next ? { rank: above, name: cname(next.name), score: next.score } : null
  };
}

/* ---------------- 순위 상승 연출 (옵셔널 연동 · 어떤 환경에서도 예외 0) ---------------- */
function celebrate(newRank, prevRank){
  var stepped = Math.max(1, (prevRank || newRank) - newRank);
  try {
    var P = root.CPL_POP;
    if (P && typeof P.show === 'function') P.show('순위 상승!', '전체 ' + newRank + '위 · ' + stepped + '계단 ▲', 'levelup');
  } catch (e) {}
  try {
    var H = root.CPL_HAPTICS;
    if (H && typeof H.play === 'function') H.play('victory');
  } catch (e) {}
}
function tapHaptic(){
  try { var H = root.CPL_HAPTICS; if (H && typeof H.play === 'function') H.play('tap'); } catch (e) {}
}

/* ---------------- 점수 제출 ---------------- */
function submitScore(rawTab, rawScore, meta){
  var id = normTab(rawTab);
  if (!id) return { ok: false, error: 'unknown-tab' };
  var s = toScore(rawScore);
  if (s === null) return { ok: false, error: 'bad-score' };
  var now = nowMs();
  var sn = seasonInfo(now);
  var st = loadStore();
  var prevStored = st.best[id] ? st.best[id].score : 0;
  var recBefore = myRecord(id);
  var before = standingFor(id, recBefore.score, now, recBefore.meta);
  var improved = s > prevStored;
  var mtext = metaText(meta);
  if (improved) st.best[id] = { score: s, at: now, meta: mtext };
  var recAfter = { score: Math.max(recBefore.score, s), meta: (improved && mtext) ? mtext : recBefore.meta };
  var after = standingFor(id, recAfter.score, now, recAfter.meta);
  var prevRank = before ? before.rank : null;
  var rankUp = !!(improved && prevRank !== null && after.rank < prevRank);
  st.lastRank[id] = { rank: after.rank, season: sn.key, at: now };
  saveStore(st);
  if (rankUp) celebrate(after.rank, prevRank);
  if (visible && curTab === id) { try { renderSheet(); } catch (e) {} }
  return {
    ok: true, tab: id, season: sn.key,
    score: s, best: recAfter.score, prevBest: prevStored, improved: improved,
    rank: after.rank, prevRank: prevRank, rankUp: rankUp,
    gap: after.gap, nextRank: after.next ? after.next.rank : null, nextScore: after.next ? after.next.score : null,
    total: after.total
  };
}

/* ---------------- 인라인 CSS (상용 1톤 · DESIGN-RULES 준수) ---------------- */
var CSS = [
  '#cplRankSheet{position:fixed;inset:0;z-index:2147482000;display:none;background:#FAF8F4;background-color:#FAF8F4;color:#1F2933;font-family:\'Jalnan\',\'YGJalnan\',\'여기어때 잘난체\',\'Jua\',\'Noto Sans KR\',sans-serif;font-size:14px;line-height:1.25;letter-spacing:0;text-align:left;text-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;box-shadow:none;overflow:hidden;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;touch-action:pan-y;}',
  '#cplRankSheet.on{display:block;}',
  '#cplRankSheet *{box-sizing:border-box;margin:0;padding:0;border:0;border-radius:0;outline:none;background:none;text-shadow:none;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;font-family:inherit;font-size:inherit;font-weight:inherit;color:inherit;line-height:inherit;letter-spacing:inherit;font-variant-numeric:tabular-nums;-webkit-appearance:none;appearance:none;}',
  '#cplRankSheet .cplrk-shell{position:relative;display:flex;flex-direction:column;width:100%;max-width:480px;height:100%;margin:0 auto;background:#FAF8F4;background-color:#FAF8F4;padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 0 12px;}',
  '#cplRankSheet .cplrk-head{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:48px;}',
  '#cplRankSheet .cplrk-headtxt{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px;}',
  '#cplRankSheet .cplrk-kicker{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:#6E787C;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
  '#cplRankSheet .cplrk-dot{flex:0 0 auto;width:6px;height:6px;border-radius:50%;background:#F4B63F;display:inline-block;}',
  '#cplRankSheet .cplrk-title{font-size:20px;font-weight:900;color:#1A2B29;line-height:1.15;white-space:nowrap;}',
  '#cplRankSheet .cplrk-x{flex:0 0 auto;width:44px;height:44px;min-width:44px;display:flex;align-items:center;justify-content:center;background:#F1EDE6;color:#1A2B29;font-size:26px;font-weight:900;line-height:1;border-radius:14px;cursor:pointer;padding:0 0 3px 0;}',
  '#cplRankSheet .cplrk-x:active{background:#E6F5F3;}',
  '#cplRankSheet .cplrk-x:focus-visible{outline:2px solid #1E5B52;outline-offset:2px;}',
  '#cplRankSheet .cplrk-tabs{flex:0 0 auto;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:10px;}',
  '#cplRankSheet .cplrk-tab{height:44px;min-height:44px;display:flex;align-items:center;justify-content:center;border-radius:14px;background:#F1EDE6;color:#3B4548;font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 4px;cursor:pointer;letter-spacing:-.01em;transition:background-color .12s ease,color .12s ease,transform .08s ease;}',
  '#cplRankSheet .cplrk-tab[aria-selected="true"]{background:#1E5B52;color:#FCFAF7;}',
  '#cplRankSheet .cplrk-tab:active{transform:scale(.97);}',
  '#cplRankSheet .cplrk-tab:focus-visible{outline:2px solid #1E5B52;outline-offset:2px;}',
  '#cplRankSheet .cplrk-info{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;min-height:30px;}',
  '#cplRankSheet .cplrk-crit{min-width:0;font-size:12px;font-weight:800;color:#1E5B52;background:#E6F5F3;border-radius:999px;padding:6px 10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
  '#cplRankSheet .cplrk-count{flex:0 0 auto;font-size:12px;font-weight:700;color:#6E787C;white-space:nowrap;}',
  '#cplRankSheet .cplrk-list{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;margin-top:8px;padding:2px 0 10px 0;display:flex;flex-direction:column;gap:6px;}',
  '#cplRankSheet .cplrk-row{flex:0 0 auto;display:flex;align-items:center;gap:8px;min-height:54px;padding:6px 12px;border-radius:14px;background:#FFFFFF;}',
  '#cplRankSheet .cplrk-row.is-me{background:#E6F5F3;}',
  '#cplRankSheet .cplrk-pos{flex:0 0 auto;width:34px;min-width:34px;height:34px;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:900;color:#6E787C;font-variant-numeric:tabular-nums;}',
  '#cplRankSheet .cplrk-medal{width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:900;line-height:1;color:#1A2B29;font-variant-numeric:tabular-nums;}',
  '#cplRankSheet .cplrk-medal.m1{background:#F4B63F;}',
  '#cplRankSheet .cplrk-medal.m2{background:#C9D3D8;}',
  '#cplRankSheet .cplrk-medal.m3{background:#D9915A;}',
  '#cplRankSheet .cplrk-who{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px;}',
  '#cplRankSheet .cplrk-name{display:flex;align-items:center;gap:6px;min-width:0;font-size:15px;font-weight:800;color:#1F2933;line-height:1.2;}',
  '#cplRankSheet .cplrk-name b{min-width:0;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
  '#cplRankSheet .cplrk-me-chip{flex:0 0 auto;font-style:normal;font-size:12px;font-weight:900;color:#FCFAF7;background:#1E5B52;border-radius:999px;padding:2px 7px;line-height:1.2;}',
  '#cplRankSheet .cplrk-meta{font-size:12px;font-weight:700;color:#6E787C;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.2;}',
  '#cplRankSheet .cplrk-delta{flex:0 0 auto;width:32px;min-width:32px;text-align:right;font-size:12px;font-weight:900;white-space:nowrap;font-variant-numeric:tabular-nums;}',
  '#cplRankSheet .cplrk-delta.up{color:#1E5B52;}',
  '#cplRankSheet .cplrk-delta.down{color:#6E787C;}',
  '#cplRankSheet .cplrk-delta.flat{color:#A7B0B2;}',
  '#cplRankSheet .cplrk-score{flex:0 0 auto;display:flex;align-items:baseline;justify-content:flex-end;gap:2px;min-width:84px;font-size:17px;font-weight:900;color:#1A2B29;white-space:nowrap;font-variant-numeric:tabular-nums;line-height:1.15;}',
  '#cplRankSheet .cplrk-score em{font-style:normal;font-size:12px;font-weight:700;color:#6E787C;}',
  '#cplRankSheet .cplrk-foot{flex:0 0 auto;padding:8px 0 calc(env(safe-area-inset-bottom,0px) + 10px) 0;background:#FAF8F4;background-color:#FAF8F4;}',
  '#cplRankSheet .cplrk-me{display:flex;flex-direction:column;gap:8px;background:#1E5B52;border-radius:16px;padding:12px 14px 12px 14px;color:#FCFAF7;}',
  '#cplRankSheet .cplrk-me-top{display:flex;align-items:baseline;justify-content:space-between;gap:8px;}',
  '#cplRankSheet .cplrk-me-stat{display:flex;align-items:baseline;gap:5px;white-space:nowrap;}',
  '#cplRankSheet .cplrk-me-stat span{font-size:12px;font-weight:700;color:rgba(252,250,247,.78);}',
  '#cplRankSheet .cplrk-me-stat b{font-size:16px;font-weight:900;color:#FCFAF7;font-variant-numeric:tabular-nums;}',
  '#cplRankSheet .cplrk-gap{display:flex;align-items:center;justify-content:center;min-height:34px;border-radius:999px;background:#FCFAF7;color:#1E5B52;font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 12px;font-variant-numeric:tabular-nums;}',
  '#cplRankSheet .cplrk-bar{height:6px;border-radius:999px;background:rgba(252,250,247,.22);overflow:hidden;}',
  '#cplRankSheet .cplrk-bar i{display:block;height:100%;border-radius:999px;background:#F4B63F;transition:width .28s ease;}',
  '#cplRankSheet .cplrk-empty{flex:0 0 auto;padding:24px 12px;text-align:center;font-size:13px;font-weight:700;color:#6E787C;background:#FFFFFF;border-radius:14px;}',
  '@media (prefers-reduced-motion: reduce){#cplRankSheet .cplrk-tab,#cplRankSheet .cplrk-bar i{transition:none;}}',
  '@media (max-width: 340px){#cplRankSheet .cplrk-tab{font-size:12px;}#cplRankSheet .cplrk-score{min-width:74px;font-size:16px;}}'
].join('\n');

function injectStyle(){
  try {
    var d = doc(); if (!d || !d.createElement) return false;
    if (d.getElementById && d.getElementById(STYLE_ID)) return true;
    var head = d.head || (d.getElementsByTagName ? d.getElementsByTagName('head')[0] : null);
    if (!head) return false;
    var st = d.createElement('style');
    st.id = STYLE_ID;
    st.textContent = CSS;
    head.appendChild(st);
    return true;
  } catch (e) { return false; }
}

/* ---------------- DOM 시트 (지연 생성 · 모든 DOM 부재 시 예외 0) ---------------- */
var domSheet = null;
var bound = false;
var keyBound = false;
var visible = false;
var curTab = 'codex';

function onSheetClick(e){
  try {
    var t = e && e.target;
    var closeBtn = (t && t.closest) ? t.closest('[data-cplrk-close]') : null;
    if (closeBtn) { closeHaptic(); API.close(); return; }
    var tabBtn = (t && t.closest) ? t.closest('[data-cplrk-tab]') : null;
    if (tabBtn) {
      var id = tabBtn.getAttribute('data-cplrk-tab');
      if (id && normTab(id)) { tapHaptic(); API.setTab(id); }
    }
  } catch (err) {}
}
function closeHaptic(){ try { var H = root.CPL_HAPTICS; if (H && typeof H.play === 'function') H.play('tap'); } catch (e) {} }
function onKeyDown(e){
  try {
    if (!visible) return;
    if (e && (e.key === 'Escape' || e.key === 'Esc' || e.keyCode === 27)) API.close();
  } catch (err) {}
}
function ensureSheet(){
  var d = doc(); if (!d || !d.body || !d.createElement) return null;
  if (domSheet && domSheet.parentNode) return domSheet;
  var el = (d.getElementById) ? d.getElementById(SHEET_ID) : null;
  if (!el) {
    el = d.createElement('div');
    el.id = SHEET_ID;
    el.className = '';
    if (el.setAttribute) {
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-label', '통합 랭킹');
    }
    d.body.appendChild(el);
  }
  domSheet = el;
  if (!bound && el.addEventListener) { el.addEventListener('click', onSheetClick); bound = true; }
  if (!keyBound && d.addEventListener) { d.addEventListener('keydown', onKeyDown); keyBound = true; }
  return el;
}

/* ---------------- 렌더 ---------------- */
function renderSheet(){
  var el = domSheet; if (!el) return false;
  var tab = TAB_BY_ID[curTab] || TABS[0];
  var now = nowMs();
  var sn = seasonInfo(now);
  var rec = myRecord(tab.id);
  var st = standingFor(tab.id, rec.score, now, rec.meta);
  if (!st) return false;

  var tabsHtml = '';
  for (var i = 0; i < TABS.length; i++) {
    var tb = TABS[i];
    tabsHtml += '<button type="button" class="cplrk-tab" role="tab" data-cplrk-tab="' + tb.id + '" aria-selected="' + (tb.id === tab.id ? 'true' : 'false') + '">' + esc(tb.ko) + '</button>';
  }

  var rowsHtml = '';
  for (i = 0; i < st.top.length; i++) {
    var r = st.top[i];
    var pos = r.rank;
    var posHtml;
    if (pos === 1) posHtml = '<span class="cplrk-medal m1">1</span>';
    else if (pos === 2) posHtml = '<span class="cplrk-medal m2">2</span>';
    else if (pos === 3) posHtml = '<span class="cplrk-medal m3">3</span>';
    else posHtml = String(pos);

    var deltaHtml = '<span class="cplrk-delta flat"></span>';
    if (!r.me) {
      if (r.delta > 0) deltaHtml = '<span class="cplrk-delta up">' + V162_ARROW_UP + r.delta + '</span>';
      else if (r.delta < 0) deltaHtml = '<span class="cplrk-delta down">' + V162_ARROW_DOWN + Math.abs(r.delta) + '</span>';
      else deltaHtml = '<span class="cplrk-delta flat">—</span>';
    }
    var meta = r.me ? esc(r.meta || '내 최고 기록') : esc(r.meta || ('Lv.' + r.lv));
    rowsHtml += '<div class="cplrk-row' + (r.me ? ' is-me' : '') + '">' +
      '<span class="cplrk-pos">' + posHtml + '</span>' +
      '<span class="cplrk-who"><span class="cplrk-name"><b>' + esc(r.name) + '</b>' + (r.me ? '<i class="cplrk-me-chip">나</i>' : '') + '</span>' +
      '<span class="cplrk-meta">' + meta + '</span></span>' +
      deltaHtml +
      '<span class="cplrk-score">' + fmtNum(r.score) + '<em>' + esc(tab.unit) + '</em></span>' +
      '</div>';
  }
  if (!rowsHtml) rowsHtml = '<div class="cplrk-empty">이번 주 첫 도전자를 기다리는 중!</div>';

  var gapText = st.rank === 1
    ? '현재 1위! 자리 지키는 중'
    : ('다음 순위까지 -' + fmtNum(st.gap) + esc(tab.unit) + '!');

  var html =
    '<div class="cplrk-shell">' +
      '<div class="cplrk-head">' +
        '<div class="cplrk-headtxt">' +
          '<div class="cplrk-kicker"><i class="cplrk-dot"></i><span>' + esc(sn.label) + ' 주간 시즌 · D-' + sn.daysLeft + '</span></div>' +
          '<h2 class="cplrk-title">통합 랭킹</h2>' +
        '</div>' +
        '<button type="button" class="cplrk-x" data-cplrk-close="1" aria-label="닫기">×</button>' +
      '</div>' +
      '<div class="cplrk-tabs" role="tablist" aria-label="랭킹 탭">' + tabsHtml + '</div>' +
      '<div class="cplrk-info"><span class="cplrk-crit">' + esc(tab.crit) + '</span><span class="cplrk-count">' + st.total + '명 경쟁</span></div>' +
      '<div class="cplrk-list" id="cplrkList" role="tabpanel" aria-label="' + esc(tab.ko) + ' TOP 10">' + rowsHtml + '</div>' +
      '<div class="cplrk-foot">' +
        '<div class="cplrk-me" role="status" aria-live="polite">' +
          '<div class="cplrk-me-top">' +
            '<span class="cplrk-me-stat"><span>내 순위</span><b>' + st.rank + '위</b></span>' +
            '<span class="cplrk-me-stat"><span>내 기록</span><b>' + fmtNum(st.myScore) + esc(tab.unit) + '</b></span>' +
          '</div>' +
          '<div class="cplrk-gap">' + gapText + '</div>' +
          '<div class="cplrk-bar"><i style="width:' + st.pct + '%"></i></div>' +
        '</div>' +
      '</div>' +
    '</div>';

  try { el.innerHTML = html; } catch (e) { return false; }
  return true;
}

/* ---------------- 공개 API ---------------- */
var API = {
  VERSION: VERSION,
  STORE_KEY: STORE_KEY,
  TABS: TABS.map(function(t){ return { id: t.id, ko: t.ko, unit: t.unit, crit: t.crit }; }),

  open: function(tabId){
    var id = normTab(tabId); if (id) curTab = id;
    var el = ensureSheet(); if (!el) return false;
    injectStyle();
    try { el.className = 'on'; } catch (e) { return false; }
    visible = true;
    if (!renderSheet()) return false;
    return true;
  },

  close: function(){
    var was = visible;
    visible = false;
    try { if (domSheet) { domSheet.className = ''; domSheet.innerHTML = ''; } } catch (e) {}
    return was;
  },

  setTab: function(tabId){
    var id = normTab(tabId); if (!id) return false;
    curTab = id;
    if (visible) return renderSheet();
    return true;
  },

  refresh: function(){
    if (!visible) return false;
    return renderSheet();
  },

  isOpen: function(){ return !!(visible && domSheet); },
  getTab: function(){ return curTab; },

  submitScore: submitScore,

  getTabs: function(){
    return TABS.map(function(t){ return { id: t.id, ko: t.ko, unit: t.unit, crit: t.crit }; });
  },

  getSeason: function(at){ return seasonInfo(at); },

  getMyRecord: function(tabId){
    var id = normTab(tabId); if (!id) return null;
    var r = myRecord(id);
    return { tab: id, score: r.score, meta: r.meta, has: r.has };
  },

  getBoard: function(tabId, at){
    var id = normTab(tabId); if (!id) return null;
    var sn = seasonInfo(at);
    var rows = boardFor(id, sn.serial).rows;
    var out = [];
    for (var i = 0; i < rows.length; i++) out.push({ rank: rows[i].rank, name: rows[i].name, lv: rows[i].lv, score: rows[i].score, rec: rows[i].rec, delta: rows[i].delta });
    return out;
  },

  getStanding: function(tabId, at){
    var id = normTab(tabId); if (!id) return null;
    var rec = myRecord(id);
    var s = standingFor(id, rec.score, at, rec.meta);
    if (!s) return null;
    return {
      tab: s.tab, season: s.season, rank: s.rank, total: s.total, myScore: s.myScore, gap: s.gap, pct: s.pct, inTop10: s.inTop10,
      meta: rec.meta, top: s.top.map(function(e){ return { me: e.me, name: e.name, score: e.score, lv: e.lv, delta: e.delta, meta: e.meta, rank: e.rank }; }),
      next: s.next ? { rank: s.next.rank, name: s.next.name, score: s.next.score } : null
    };
  },

  reset: function(){
    repairs = 0;
    rawCache = {}; boardCache = {};
    try { var L = ls(); if (L) L.removeItem(STORE_KEY); } catch (e) {}
    if (visible) { try { renderSheet(); } catch (e2) {} }
    return true;
  },

  getState: function(){
    var st = loadStore();
    return { version: VERSION, tab: curTab, open: !!(visible && domSheet), repairs: repairs, store: st, hasDom: !!doc() };
  },

  /* 테스트·진단용 (내부 함수 노출) */
  _debug: {
    TABS: TABS,
    seasonInfo: seasonInfo,
    boardFor: boardFor,
    standingFor: standingFor,
    hashStr: hashStr,
    NICKNAMES: NICKNAMES.slice(),
    POOL_N: POOL_N
  }
};

root.CPL_RANKING = API;
try { if (root.CPL && typeof root.CPL === 'object' && !root.CPL.RANKING) root.CPL.RANKING = API; } catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));

;

/* ─── [10/10] petland-arcade-park.js ─── */
/* 🎪 팡팡 펫 월드 (PANGPANG PET WORLD) v14.4 — 오락실 파크 (window.CPL_PARK)
   · v172 (44605): 캡슐 머신 = 럭셔리 딥 사파이어 & 브러시드 골드 SVG — 투명 유리 돔 + 하이라이트 반사 + 등급별 보석 캡슐 10개(실버·블루·퍼플·골드) + 골드 코인 투입구 + 회전 다이얼·핸들
     · 캡슐 오픈 등급별 빛 폭발 컬러(일반 실버 #D0D8E8 · 희귀 블루 #5BB4FF · 영웅 퍼플 #C07EFF · 전설 골드 무지개 #FFE27A) + "짜잔!" 리빌 + 실제 획득 보상 치비 아이콘 1:1 (GACHA_ICON)
     · 비활성 뽑기 버튼 글씨 밝은 실버/크림(#D4DEEC · #A8B7CC) + 얇은 골드 림 — 다크 슬레이트 위 WCAG AA ≥ 4.5:1 (style-v170-genshin-modals.css 8-B)
   · v144: 5×3 슬림 보드(1화면 고정 수납) + CSS 3D 정육면체 주사위 던지기 + 입체 캡슐 머신 3단계 개봉
   · 스타일은 style-v144-park.css (index.html 링크) — JS 인라인 CSS 주입 없음
   ---------------------------------------------------------------------------------------
   주사위 12칸 순환 보드 + 오락실 캡슐 뽑기(가챠) 미니 허브 — 기존 파일(index.html · CSS · JS) 무접촉.
   · 저장: localStorage 'cpl-arcade-park-v1' 전용 키 (깨진 데이터 자동 복구 · 모든 DOM/API 부재 시 예외 0)
   · 날짜 기준: Asia/Seoul(UTC+9) YYYY-MM-DD · 자정마다 무료 주사위 5개 충전(최대 30 보유)

   ① 동화풍 주사위 보드 — 12칸 순환 코스 (43685 '미니게임 단계' 챕터 카드 톤 100% 일치)
        곡선 점선 길 + 원형 노드 12개 + 3D map-props 소품 + 펫 토큰의 통통 바운스 이동
        1  코인 주머니      코인 +80
        2  간식 · 물약      간식 +2 · 물약 +1
        3  뒤로 2칸! (함정)  방패 보유 시 자동 방어
        4  미니게임 보너스   주사위 +1 · 코인 +50
        5  수호 부적        부적 +1
        6  미끄럼틀 -3칸! (함정) 방패 보유 시 자동 방어
        7  황금 뽑기 티켓    뽑기 티켓 +1 (arcade.tickets)
        8  황금 주사위       황금 주사위 +1 — 원하는 1~6 눈을 직접 지정!
        9  찬스!            무작위 보상 (코인·2배 카드·주사위·티켓·간식·부적·황금 주사위·사탕·황금 사탕)
        10 코인 떨구기!      절반 확률 동전 줍기 +25 / 절반 확률 떨구기 -40 (방패 자동 방어 · 코인 0 미만 없음)
        11 함정 방패        함정 방패 +1 — 다음 함정 1회 자동 방어
        12 대박 잭팟!       코인 +500 · 뽑기 티켓 +1 · 진화 사탕 +2
        · 한 바퀴 완주(1번 칸 통과)마다 코인 +120
        · '다음 칸 2배 카드': 다음 보상 칸(함정 제외)의 보상을 2배로 (함정 칸에서는 소모되지 않고 유지)
        · 매일 무료 주사위 5개 · 미니게임 1판 클리어마다 주사위 +1 (하루 최대 10개, onMinigameClear())
        · 주사위가 없으면 코인 120으로 1개 충전 (하루 최대 5회)
   ② 오락실 캡슐 뽑기(가챠) 머신 — 티켓 1장 또는 코인 150
        투명 돔 + 6색 캡슐 + 레버 → 캡슐이 굴러나와 빵! 열리는 탄성 연출 + 건너뛰기(스킵) 가능
        정직 확률표 공개: 일반 55% · 희귀 30% · 영웅 12% · 전설 3%
        보상: 코인 · 간식 · 물약 · 부적 · 진화 사탕 · 황금 진화 사탕 · 황금 주사위 · 2배 카드 · 희귀 펫 알
   ③ 상용 동화풍 1톤 UI 시트 open(tab) / close() — tab: 'dice' | 'gacha'
        표면 #FAF8F4 웜 크림 · 포인트 #1E5B52 딥틸 · border:0 · backdrop-filter:none · text-shadow:none
        플랫 × · 터치 44px+ · tabular-nums · 세로 선/갈색 네모 박스 0 · 3D 컬러 아이콘만 사용

   【index.html 1줄 통합】 (petland-haptics.js 다음 줄)
     <script src="js/petland-arcade-park.js?v=174"></script>

   【호출 예시】
     오락실 파크 열기      → CPL_PARK.open('dice')  ·  CPL_PARK.open('gacha')  ·  CPL_PARK.close()
     미니게임 1판 클리어   → W.onArcadeEnd 자동 래핑으로 자동 지급(승리 res.win) · 직접 호출도 가능: CPL_PARK.onMinigameClear()
   --------------------------------------------------------------------------------------- */
(function (root) {
'use strict';
if (!root) return;
if (root.CPL_PARK && root.CPL_PARK.__installed) return; /* 중복 로드 멱등 */

var VERSION = '144';
var SCHEMA = 1;
var STORE_KEY = 'cpl-arcade-park-v1';
var TZ_MS = 9 * 3600 * 1000;

/* ---- 밸런스 상수 (감으로 조정 금지) ---- */
var BOARD_SIZE = 12;
var DAILY_DICE = 5;                 /* 매일 무료 주사위 5개 */
var DICE_STOCK_CAP = 30;            /* 최대 보유 주사위 */
var MINIGAME_DICE_PER_CLEAR = 1;    /* 미니게임 1판 클리어 보너스 */
var MINIGAME_DICE_DAILY_CAP = 10;   /* 하루 보너스 주사위 상한 */
var DICE_BUY_COST = 120;            /* 코인으로 주사위 1개 충전 */
var DICE_BUY_DAILY_CAP = 5;         /* 하루 충전 횟수 상한 */
var ITEM_CAP = 9;                   /* 황금 주사위 · 함정 방패 · 2배 카드 최대 보유 */
var ITEM_OVERFLOW_COINS = 60;       /* 아이템 가득 시 1개당 코인 환산 */
var LAP_BONUS_COINS = 120;          /* 한 바퀴 완주 보너스 */
var GACHA_TICKET_COST = 1;
var GACHA_COIN_COST = 150;
var HISTORY_MAX = 8;
var LOG_MAX = 10;

/* ---- 3D 컬러 아이콘 (단색 선 SVG 0 · 전부 기존 게임 에셋) ---- */
var ASSET = {
  coin:        'assets/icons/chibi/128/coin.png?v=174',
  snack:       'assets/icons/chibi/128/snack.png?v=174',
  potion:      'assets/icons/chibi/128/potion.png?v=174',
  arrowLeft:   'assets/artpack/mechanics/arrow_left.webp',
  arcade:      'assets/ui/unified/u-arcade-cabinet.webp',
  clover:      'assets/artpack/extras/clover.webp',
  reverse:     'assets/artpack/boosters-b/reverse.webp',
  ticket:      'assets/icons/chibi/128/gacha_ticket.png?v=174',
  amulet:      'assets/icons/chibi/128/amulet.png?v=174',
  chance:      'assets/artpack/boosters-a/wild_cube.webp',
  bomb:        'assets/artpack/mechanics/bomb_skull.webp',
  shield:      'assets/icons/chibi/128/barrier_shield.png?v=174',
  crown:       'assets/artpack/extras/crown.webp',
  candy:       'assets/icons/chibi/128/evo_candy.png?v=174',
  evoGold:     'assets/icons/chibi/128/gold_candy.png?v=174',
  double:      'assets/artpack/boosters-a/double_point.webp',
  dice:        'assets/icons/chibi/128/dice_park.png?v=174',
  egg:         'assets/icons/chibi/128/egg.png?v=174',
  arcadeTicket:'assets/icons/chibi/128/arcade_ticket.png?v=174',
  propCottage: 'assets/artpack/map-props/forest_cottage.webp',
  propStall:   'assets/artpack/map-props/forest_stall.webp',
  propShrine:  'assets/artpack/map-props/forest_shrine.webp',
  propBridge:  'assets/artpack/map-props/forest_bridge.webp',
  propTree:    'assets/artpack/map-props/forest_tree.webp',
  propMushroom:'assets/artpack/map-props/forest_mushroom.webp'
};

/* ---- 보상 키 라벨 ---- */
var LABEL = {
  coins: '코인', snacks: '간식', charms: '부적', potions: '물약', treats: '진화 사탕',
  evoGold: '황금 진화 사탕', tickets: '뽑기 티켓', dice: '주사위',
  goldenDice: '황금 주사위', shields: '함정 방패', doubleCards: '2배 카드'
};
var WALLET_KEYS = ['coins', 'snacks', 'charms', 'potions', 'treats', 'evoGold', 'tickets'];
var GRANT_ORDER = ['coins', 'tickets', 'dice', 'snacks', 'potions', 'charms', 'treats', 'evoGold', 'goldenDice', 'shields', 'doubleCards'];

/* ---- 12칸 보드 (index 0 = 1번 칸) ---- */
var TILES = [
  { no: 1,  id: 'coin',      kind: 'reward',  name: '코인 주머니',    sub: '코인 +80',                    icon: ASSET.coin,     grant: { coins: 80 } },
  { no: 2,  id: 'snack',     kind: 'reward',  name: '간식 · 물약',    sub: '간식 +2 · 물약 +1',           icon: ASSET.snack,    grant: { snacks: 2, potions: 1 } },
  { no: 3,  id: 'trapBack',  kind: 'trap',    name: '뒤로 2칸!',      sub: '함정 · 방패로 막아요',         icon: ASSET.arrowLeft, trap: { back: 2 } },
  { no: 4,  id: 'minigame',  kind: 'reward',  name: '미니게임 보너스', sub: '주사위 +1 · 코인 +50',         icon: ASSET.arcade,   grant: { coins: 50, dice: 1 } },
  { no: 5,  id: 'charm',     kind: 'reward',  name: '수호 부적',      sub: '부적 +1',                     icon: ASSET.clover,   grant: { charms: 1 } },
  { no: 6,  id: 'trapSlide', kind: 'trap',    name: '미끄럼틀 -3칸!', sub: '함정 · 방패로 막아요',         icon: ASSET.reverse,  trap: { back: 3 } },
  { no: 7,  id: 'ticket',    kind: 'reward',  name: '황금 뽑기 티켓', sub: '뽑기 티켓 +1',                 icon: ASSET.ticket,   grant: { tickets: 1 } },
  { no: 8,  id: 'goldDice',  kind: 'item',    name: '황금 주사위',    sub: '원하는 1~6 눈 지정!',          icon: ASSET.dice, gold: true, grant: { goldenDice: 1 } },
  { no: 9,  id: 'chance',    kind: 'chance',  name: '찬스!',          sub: '무슨 보상이 나올까?',          icon: ASSET.chance },
  { no: 10, id: 'trapCoin',  kind: 'trap',    name: '코인 떨구기!',    sub: '동전 줍기 / 떨구기 · 방패로 방어', icon: ASSET.bomb,   trap: { coins: 40, lucky: 25 } },
  { no: 11, id: 'shield',    kind: 'item',    name: '함정 방패',      sub: '함정 1회 자동 방어',           icon: ASSET.shield,   grant: { shields: 1 } },
  { no: 12, id: 'jackpot',   kind: 'jackpot', name: '대박 잭팟!',     sub: '코인 +500 · 티켓 +1 · 사탕 +2', icon: ASSET.crown,   grant: { coins: 500, tickets: 1, treats: 2 } }
];

/* ---- 12개 노드 좌표 (viewBox 340 × 250) — 5×3 슬림 링 순환 (1화면 고정 수납 · 43933) ----
   1~5 바닥 줄(왼→오) · 6 오른쪽 가운데 · 7~11 위 줄(오→왼) · 12 왼쪽 가운데 · 코너 4칸 = 랜드마크 타일 */
var NODE_POS = [
  { x: 44,  y: 191 }, { x: 107, y: 191 }, { x: 170, y: 191 }, { x: 233, y: 191 }, { x: 296, y: 191 },
  { x: 296, y: 125 },
  { x: 296, y: 59  }, { x: 233, y: 59  }, { x: 170, y: 59  }, { x: 107, y: 59  }, { x: 44,  y: 59  },
  { x: 44,  y: 125 }
];
var CORNERS = { 0: 1, 4: 1, 6: 1, 10: 1 };   /* 1·5·7·11 코너 랜드마크 */
var VB_W = 340, VB_H = 250;
/* 3D 정육면체 (f1 앞·f6 뒤·f3 오른쪽·f4 왼쪽·f5 위·f2 아래) — 결과 눈을 앞으로 보여 주는 최종 회전각(deg) */
var CUBE_FINAL = { 1: [0, 0], 2: [90, 0], 3: [0, -90], 4: [0, 90], 5: [-90, 0], 6: [0, 180] };
var CUBE_TILT = [-12, 16];   /* 정지·안착 시 살짝 기울여 입체감 (앞면은 그대로 읽힘) */
function cubeRestTransform(v) {
  var f = CUBE_FINAL[v] || CUBE_FINAL[1];
  return 'rotateX(' + (f[0] + CUBE_TILT[0]) + 'deg) rotateY(' + (f[1] + CUBE_TILT[1]) + 'deg)';
}

/* ---- 찬스! 확률 테이블 (가중치 · 합 102) ---- */
var CHANCE_TABLE = [
  { id: 'coin',     w: 20, label: '황금 코인 자루!',     icon: ASSET.coin,   grant: { coins: 150 } },
  { id: 'double',   w: 14, label: '다음 칸 2배 카드!',   icon: ASSET.double, grant: { doubleCards: 1 } },
  { id: 'snack',    w: 14, label: '간식 보따리!',        icon: ASSET.snack,  grant: { snacks: 3, potions: 1 } },
  { id: 'dice',     w: 12, label: '주사위 선물!',        icon: ASSET.dice, grant: { dice: 2 } },
  { id: 'ticket',   w: 12, label: '뽑기 티켓 발견!',     icon: ASSET.ticket, grant: { tickets: 1 } },
  { id: 'charm',    w: 10, label: '행운의 부적!',        icon: ASSET.clover, grant: { charms: 1 } },
  { id: 'goldDice', w: 8,  label: '황금 주사위 획득!',   icon: ASSET.dice, gold: true, grant: { goldenDice: 1 } },
  { id: 'treats',   w: 8,  label: '진화 사탕 주머니!',   icon: ASSET.candy,  grant: { treats: 2 } },
  { id: 'evoGold',  w: 4,  label: '대박! 황금 진화 사탕!', icon: ASSET.evoGold, grant: { evoGold: 1 } }
];

/* ---- 캡슐 뽑기(가챠) 등급 · 정직 확률표 ---- */
/* v172 (44605): glow = 캡슐 오픈 등급별 빛 폭발 컬러 (일반 실버 · 희귀 블루 · 영웅 퍼플 · 전설 골드 무지개) */
var GACHA_RATES = [
  { tier: 'common', ko: '일반', pct: 55, color: '#7B8890', ink: '#4A5559', light: '#E9E4DA', glow: '#D0D8E8', glowRgba: 'rgba(208,216,232,.52)', short: '코인 · 간식 · 물약' },
  { tier: 'rare',   ko: '희귀', pct: 30, color: '#3B82E6', ink: '#1F5FBF', light: '#DCEBFB', glow: '#5BB4FF', glowRgba: 'rgba(91,180,255,.58)', short: '코인 · 진화 사탕 · 부적 · 2배 카드 · 간식' },
  { tier: 'epic',   ko: '영웅', pct: 12, color: '#8A5CE0', ink: '#5B34B8', light: '#EAE0FB', glow: '#C07EFF', glowRgba: 'rgba(192,126,255,.58)', short: '진화 사탕 · 황금 주사위 · 황금 사탕 · 희귀 펫 알' },
  { tier: 'legend', ko: '전설', pct: 3,  color: '#E3A008', ink: '#8A5A00', light: '#FBEFCF', glow: '#FFE27A', glowRgba: 'rgba(255,226,122,.62)', short: '희귀 펫 알 · 황금 진화 사탕 +3 · 진화 사탕 +5' }
];
var TIER_RANK = { common: 1, rare: 2, epic: 3, legend: 4 };
var TIER_BY_NAME = {};
(function () { for (var i = 0; i < GACHA_RATES.length; i++) TIER_BY_NAME[GACHA_RATES[i].tier] = GACHA_RATES[i]; })();
function tierGlow(tier) { var m = TIER_BY_NAME[tier] || GACHA_RATES[0]; return m.glow; }
function tierGlowRgba(tier) { var m = TIER_BY_NAME[tier] || GACHA_RATES[0]; return m.glowRgba; }

/* 등급별 보상 풀 — 확률(가중치)과 수량 범위를 고정한다 (표기 확률 55/30/12/3 과 1:1) */
var GACHA_POOLS = {
  common: [
    { id: 'coins',   w: 50, key: 'coins',   min: 40,  max: 90 },
    { id: 'snacks',  w: 25, key: 'snacks',  min: 1,   max: 2 },
    { id: 'potions', w: 25, key: 'potions', min: 1,   max: 1 }
  ],
  rare: [
    { id: 'coins',       w: 28, key: 'coins',       min: 150, max: 250 },
    { id: 'treats',      w: 24, key: 'treats',      min: 1,   max: 2 },
    { id: 'snacks',      w: 20, key: 'snacks',      min: 2,   max: 3 },
    { id: 'charms',      w: 18, key: 'charms',      min: 1,   max: 1 },
    { id: 'doubleCards', w: 10, key: 'doubleCards', min: 1,   max: 1 }
  ],
  epic: [
    { id: 'egg',        w: 30, key: 'egg' },
    { id: 'treats',     w: 24, key: 'treats',     min: 3, max: 3 },
    { id: 'evoGold',    w: 18, key: 'evoGold',    min: 1, max: 1 },
    { id: 'charms',     w: 14, key: 'charms',     min: 3, max: 3 },
    { id: 'goldenDice', w: 14, key: 'goldenDice', min: 1, max: 1 }
  ],
  legend: [
    { id: 'egg',     w: 55, key: 'egg' },
    { id: 'evoGold', w: 25, key: 'evoGold', min: 3, max: 3 },
    { id: 'treats',  w: 20, key: 'treats',  min: 5, max: 5 }
  ]
};

/* ---- 주사위 눈 위치 (%) ---- */
var PIPS = {
  1: [[50, 50]],
  2: [[29, 29], [71, 71]],
  3: [[29, 29], [50, 50], [71, 71]],
  4: [[29, 29], [71, 29], [29, 71], [71, 71]],
  5: [[29, 29], [71, 29], [50, 50], [29, 71], [71, 71]],
  6: [[29, 26], [71, 26], [29, 50], [71, 50], [29, 74], [71, 74]]
};
var CAP_COLORS = [
  ['#FF6B6B', '#FFB8B8'], ['#FFB703', '#FFE08A'], ['#4CC9F0', '#B8ECFB'],
  ['#52B788', '#B7E7CE'], ['#B388EB', '#DCCBFA'], ['#FF8FAB', '#FFC6D5']
];
/* v172 (44605): 등급별 보석 캡슐 — 일반 실버 · 희귀 블루 · 영웅 퍼플 · 전설 골드 (돔 안 캡슐·굴러 나오는 캡슐 동일) */
var CAP_BY_TIER = {
  common: ['#C9D4E6', '#EEF3FB'],
  rare:   ['#4FA8FF', '#BFE3FF'],
  epic:   ['#B477FF', '#E6D1FF'],
  legend: ['#FFD75E', '#FFF2B8']
};
/* v172 (44605): 뽑기 보상 → 실제 획득 아이템의 정확한 치비 아이콘 1:1 매칭 (기존 ASSET[pick.id] 조회는 coins/snacks/potions 가 없어 전부 코인으로 떨어지던 버그) */
var GACHA_ICON = {
  coins:       ASSET.coin,
  snacks:      ASSET.snack,
  potions:     ASSET.potion,
  treats:      ASSET.candy,
  evoGold:     ASSET.evoGold,
  charms:      ASSET.amulet,
  doubleCards: ASSET.double,
  egg:         ASSET.egg
};

/* ================================================================ 0) 유틸 */
function pad2(n) { return (n < 10 ? '0' : '') + n; }
var clockFn = null;
function clock() {
  if (clockFn) { try { var v = +clockFn(); if (isFinite(v)) return v; } catch (e) {} }
  return Date.now();
}
function toMs(t) {
  if (t == null) return clock();
  if (t instanceof Date) return t.getTime();
  var n = +t;
  return isFinite(n) ? n : clock();
}
function dateKey(t) {
  var d = new Date(toMs(t) + TZ_MS);
  return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
}
function validDate(k) {
  if (typeof k !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(k)) return false;
  var p = k.split('-'); var y = +p[0], m = +p[1], d = +p[2];
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  var dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}
function num(v, d, min, max) {
  var n = +v;
  if (!isFinite(n)) n = d;
  if (min != null && n < min) n = min;
  if (max != null && n > max) n = max;
  return n;
}
function intv(v, d, min, max) { return Math.floor(num(v, d, min, max)); }
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; });
}
function fmt(n) { return String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function fmtCompact(n) {
  n = Math.round(+n || 0);
  if (n < 100000) return fmt(n);
  var w = n / 10000;
  if (w >= 100) return Math.round(w) + '만';
  return (Math.floor(w * 10) / 10) + '만';
}
function trimStr(s, max) { s = String(s == null ? '' : s); return s.length > max ? s.slice(0, max) : s; }

/* ---- 난수 (테스트 주입 가능) ---- */
var rngFn = null;
function rand() {
  if (rngFn) { try { var v = +rngFn(); if (isFinite(v) && v >= 0 && v < 1) return v; } catch (e) {} }
  return Math.random();
}
function randInt(min, max) { return min + Math.floor(rand() * (max - min + 1)); }
function weightedPick(list, wKey) {
  var tot = 0, i;
  for (i = 0; i < list.length; i++) tot += (+list[i][wKey] || 0);
  var r = rand() * tot;
  for (i = 0; i < list.length; i++) { r -= (+list[i][wKey] || 0); if (r < 0) return list[i]; }
  return list[list.length - 1];
}

/* ================================================================ 1) 저장 · 상태 */
function defaultState(now) {
  return {
    v: SCHEMA,
    createdAt: now,
    day: dateKey(now),
    lastSeenAt: now,
    dice: DAILY_DICE,
    pos: 0,
    laps: 0,
    rolls: 0,
    goldenDice: 0,
    shields: 0,
    doubleCards: 0,
    bonusToday: 0,
    boughtToday: 0,
    trapsHit: 0,
    trapsBlocked: 0,
    pulls: 0,
    gacha: { pulls: 0, best: '', history: [] },
    log: [],
    wallet: { coins: 0, snacks: 0, charms: 0, potions: 0, treats: 0, evoGold: 0, tickets: 0 }
  };
}
function sanitizeState(raw, now) {
  var s = defaultState(now);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return s;
  try {
    if (validDate(raw.day)) s.day = raw.day;
    s.createdAt = (isFinite(+raw.createdAt) && +raw.createdAt > 0) ? +raw.createdAt : now;
    s.lastSeenAt = (isFinite(+raw.lastSeenAt) && +raw.lastSeenAt > 0) ? +raw.lastSeenAt : now;
    s.dice = intv(raw.dice, DAILY_DICE, 0, DICE_STOCK_CAP);
    s.pos = intv(raw.pos, 0, 0, BOARD_SIZE - 1);
    s.laps = intv(raw.laps, 0, 0, 999999);
    s.rolls = intv(raw.rolls, 0, 0, 9999999);
    s.goldenDice = intv(raw.goldenDice, 0, 0, ITEM_CAP);
    s.shields = intv(raw.shields, 0, 0, ITEM_CAP);
    s.doubleCards = intv(raw.doubleCards, 0, 0, ITEM_CAP);
    s.bonusToday = intv(raw.bonusToday, 0, 0, MINIGAME_DICE_DAILY_CAP);
    s.boughtToday = intv(raw.boughtToday, 0, 0, DICE_BUY_DAILY_CAP);
    s.trapsHit = intv(raw.trapsHit, 0, 0, 9999999);
    s.trapsBlocked = intv(raw.trapsBlocked, 0, 0, 9999999);
    s.pulls = intv(raw.pulls, 0, 0, 9999999);
    var g = raw.gacha;
    if (g && typeof g === 'object' && !Array.isArray(g)) {
      s.gacha.pulls = intv(g.pulls, 0, 0, 9999999);
      s.gacha.best = (typeof g.best === 'string' && TIER_BY_NAME[g.best]) ? g.best : '';
      var hist = Array.isArray(g.history) ? g.history : [];
      for (var i = 0; i < hist.length && s.gacha.history.length < HISTORY_MAX; i++) {
        var h = hist[i];
        if (!h || typeof h !== 'object' || !TIER_BY_NAME[h.tier]) continue;
        s.gacha.history.push({ tier: h.tier, ko: TIER_BY_NAME[h.tier].ko, label: trimStr(h.label, 80), icon: trimStr(h.icon, 120), at: (+h.at || 0) });
      }
    }
    if (Array.isArray(raw.log)) {
      for (var j = 0; j < raw.log.length && s.log.length < LOG_MAX; j++) {
        if (typeof raw.log[j] === 'string' && raw.log[j]) s.log.push(trimStr(raw.log[j], 90));
      }
    }
    if (raw.wallet && typeof raw.wallet === 'object' && !Array.isArray(raw.wallet)) {
      for (var k = 0; k < WALLET_KEYS.length; k++) {
        var key = WALLET_KEYS[k];
        s.wallet[key] = intv(raw.wallet[key], 0, 0, 999999999);
      }
    }
  } catch (e) { /* 어떤 손상이어도 기본값으로 복구 */ }
  return s;
}
var memStore = null;
function storageRead() {
  try { if (root.localStorage) return root.localStorage.getItem(STORE_KEY); } catch (e) {}
  return memStore;
}
function storageWrite(v) {
  try { if (root.localStorage) { root.localStorage.setItem(STORE_KEY, v); return true; } } catch (e) {}
  memStore = v;
  return false;
}
function save() {
  try { storageWrite(JSON.stringify(state)); } catch (e) {}
}
var state = defaultState(clock());
var restoreInfo = { fresh: true, recovered: false };
function restore() {
  var now = clock();
  restoreInfo = { fresh: true, recovered: false };
  var raw = null;
  try { raw = storageRead(); } catch (e) { raw = null; }
  if (raw == null || raw === '') { state = defaultState(now); save(); return restoreInfo; }
  try {
    var parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('bad');
    state = sanitizeState(parsed, now);
    restoreInfo = { fresh: false, recovered: false };
  } catch (e) {
    state = defaultState(now);
    restoreInfo = { fresh: true, recovered: true };
    save();
  }
  return restoreInfo;
}
restore();

/* 일일 충전 (Asia/Seoul 자정 기준) — 날짜가 바뀌면 주사위 +5 (보유 상한 30) + 일일 카운터 리셋 */
function ensureDay(t) {
  var now = toMs(t);
  var key = dateKey(now);
  var changed = false;
  if (state.day !== key) {
    state.day = key;
    state.bonusToday = 0;
    state.boughtToday = 0;
    state.dice = Math.min(DICE_STOCK_CAP, state.dice + DAILY_DICE);
    changed = true;
  }
  if (now > (state.lastSeenAt || 0)) state.lastSeenAt = now;
  if (changed) save();
  return changed;
}

/* ================================================================ 2) 지갑 (CPL.game 직접 연동 · 없으면 로컬 미러) */
function gameRef() {
  try { return (root.CPL && root.CPL.game) ? root.CPL.game : null; } catch (e) { return null; }
}
function walletGet(k) {
  var g = gameRef();
  if (g) {
    try {
      if (k === 'tickets') { return Math.max(0, +((g.arcade || {}).tickets) || 0); }
      if (k === 'charms') return (typeof g.charms === 'number' && isFinite(g.charms)) ? g.charms : 2;   /* v105 기본값과 동일 */
      if (k === 'potions') return (typeof g.potions === 'number' && isFinite(g.potions)) ? g.potions : 5;
      return Math.max(0, +g[k] || 0);
    } catch (e) {}
  }
  return Math.max(0, +state.wallet[k] || 0);
}
function walletAdd(k, n) {
  n = Math.round(+n || 0); if (!n) return 0;
  var g = gameRef();
  if (g) {
    try {
      if (k === 'tickets') { g.arcade = g.arcade || {}; g.arcade.tickets = Math.max(0, (+g.arcade.tickets || 0) + n); }
      else if (k === 'charms') { g.charms = Math.max(0, ((typeof g.charms === 'number' && isFinite(g.charms)) ? g.charms : 2) + n); }
      else if (k === 'potions') { g.potions = Math.max(0, ((typeof g.potions === 'number' && isFinite(g.potions)) ? g.potions : 5) + n); }
      else g[k] = Math.max(0, (+g[k] || 0) + n);
      if (k === 'coins' && n > 0) { try { if (root.CPL && typeof root.CPL.trackDaily === 'function') root.CPL.trackDaily('coinsEarned', n); } catch (e) {} }
      return n;
    } catch (e) {}
  }
  state.wallet[k] = Math.max(0, (+state.wallet[k] || 0) + n);
  return n;
}
function commit() {
  try {
    var C = root.CPL;
    if (C) {
      if (typeof C.save === 'function') C.save();
      if (C.UI && typeof C.UI.refreshHud === 'function') C.UI.refreshHud();
    }
  } catch (e) {}
  try { save(); } catch (e) {}
}
function walletSnapshot() {
  return {
    coins: walletGet('coins'), snacks: walletGet('snacks'), charms: walletGet('charms'), potions: walletGet('potions'),
    treats: walletGet('treats'), evoGold: walletGet('evoGold'), tickets: walletGet('tickets'),
    dice: state.dice, goldenDice: state.goldenDice, shields: state.shields, doubleCards: state.doubleCards
  };
}

/* ---- 안전 옵셔널 연동 (전부 예외 0) ---- */
function haptic(kind) { try { var H = root.CPL_HAPTICS; if (H && typeof H.play === 'function') H.play(kind); } catch (e) {} }
function popText(text, sub, kind) {
  try {
    var P = root.CPL_POP;
    if (P && typeof P.show === 'function' && text) {
      var w = (root.innerWidth || 390) * 0.5, h = (root.innerHeight || 700) * 0.42;
      P.show(text, sub || '', kind || 'crit', w, h);
    }
  } catch (e) {}
}
function toast(msg, cls) { try { var U = root.CPL && root.CPL.UI; if (U && typeof U.toast === 'function') U.toast(msg, cls || 'good'); } catch (e) {} }
function trackRetention(key, n) { try { var R = root.CPL_RETENTION; if (R && typeof R.track === 'function') R.track(key, n || 1); } catch (e) {} }
function sfx(name, a, b) {
  try {
    var C = root.CPL;
    if (C && C.V96 && typeof C.V96.sfx === 'function') { C.V96.sfx(name, a, b); return; }
    var G = root.GameAudio;
    if (!G) return;
    var map = { win: 'jingleWin', select: 'uiSelect', err: 'error', pop: 'uiDrop', cancel: 'uiClose' };
    var n = map[name] || name;
    if (typeof G[n] === 'function') { G[n](a, b); return; }
    if (typeof G.click === 'function') G.click();
  } catch (e) {}
}
function addLog(text) {
  try {
    state.log.unshift(trimStr(text, 90));
    if (state.log.length > LOG_MAX) state.log.length = LOG_MAX;
  } catch (e) {}
}
function tierMeta(tier) { return TIER_BY_NAME[tier] || GACHA_RATES[0]; }
function shortLabel(res) {
  var s = String((res && res.label) || '');
  return s.length > 16 ? s.slice(0, 15) + '…' : s;
}

/* ================================================================ 3) 보상 지급 (공통) */
function addDice(n) {
  var before = state.dice;
  state.dice = Math.max(0, Math.min(DICE_STOCK_CAP, before + Math.round(+n || 0)));
  return state.dice - before;
}
function applyGrant(grant, mult) {
  var lines = [];
  if (!grant) return lines;
  mult = mult === 2 ? 2 : 1;
  for (var i = 0; i < GRANT_ORDER.length; i++) {
    var key = GRANT_ORDER[i];
    if (!grant[key]) continue;
    var n = grant[key] * mult;
    if (key === 'dice') {
      var got = addDice(n);
      if (got > 0) lines.push(LABEL.dice + ' +' + got);
      if (got < n) lines.push('주사위 가득! (최대 ' + DICE_STOCK_CAP + ')');
    } else if (key === 'goldenDice' || key === 'shields' || key === 'doubleCards') {
      var cur = state[key] || 0;
      var add = Math.max(0, Math.min(n, ITEM_CAP - cur));
      state[key] = cur + add;
      var over = n - add;
      if (add > 0) lines.push(LABEL[key] + ' +' + add);
      if (over > 0) {
        walletAdd('coins', over * ITEM_OVERFLOW_COINS);
        lines.push('가득! 코인 +' + (over * ITEM_OVERFLOW_COINS));
      }
    } else if (LABEL[key]) {
      walletAdd(key, n);
      lines.push(LABEL[key] + ' +' + n);
    }
  }
  return lines;
}

/* ---- 희귀 펫 알 부화 (CPL.grantPet 안전 연동 · 없으면 진화 사탕 +3 대체) ---- */
function hasPetKey(C, key) {
  try { if (typeof C.hasPet === 'function') return !!C.hasPet(key); } catch (e) {}
  var cap = (C.game && C.game.captured) || [];
  for (var i = 0; i < cap.length; i++) if (cap[i] && cap[i].key === key) return true;
  return false;
}
function grantRareEgg() {
  var out = { ok: false, label: '희귀 펫 알', pet: '', fallback: false };
  var C = root.CPL;
  try {
    if (C && typeof C.grantPet === 'function' && C.PETS) {
      var keys = (C.PET_KEYS && C.PET_KEYS.length) ? C.PET_KEYS : Object.keys(C.PETS);
      var rare = [], all = [];
      for (var i = 0; i < keys.length; i++) {
        var p = C.PETS[keys[i]]; if (!p) continue;
        all.push(keys[i]);
        if (p.rarity === 'rare' || p.rarity === 'legendary' || p.rarity === 'mythic') rare.push(keys[i]);
      }
      var pool = rare.length ? rare : all;
      if (pool.length) {
        var unowned = [];
        for (var j = 0; j < pool.length; j++) if (!hasPetKey(C, pool[j])) unowned.push(pool[j]);
        var src = unowned.length ? unowned : pool;
        var pick = src[Math.floor(rand() * src.length) % src.length];
        var opt = { allowDup: true };
        try { if (typeof C.nextVariantColor === 'function') opt.color = C.nextVariantColor(pick); } catch (e) {}
        var ent = C.grantPet(pick, opt);
        var nm = (C.PETS[pick] && C.PETS[pick].ko) || pick;
        var colKo = '';
        try { if (opt.color && C.PET_COLOR_BY_ID && C.PET_COLOR_BY_ID[opt.color]) colKo = ' · ' + C.PET_COLOR_BY_ID[opt.color].ko; } catch (e) {}
        out.ok = true; out.pet = pick; out.name = nm + colKo;
        out.label = '희귀 펫 알 → ' + nm + colKo;
        try { trackRetention('eggHatch', 1); } catch (e) {}
        return out;
      }
    }
  } catch (e) {}
  /* CPL 이 없는 환경(단독 테스트 등)에서는 진화 사탕 +3 으로 안전 대체 */
  applyGrant({ treats: 3 }, 1);
  out.fallback = true;
  out.label = '희귀 펫 알 → 진화 사탕 +3';
  return out;
}

/* ================================================================ 4) 주사위 보드 코어 */
var lastRoll = null;

function resolveLanding(idx) {
  var tile = TILES[idx];
  var ld = {
    tile: tile, tileNo: tile.no, tileId: tile.id, kind: tile.kind, title: tile.name,
    icon: tile.icon || '', cssDie: !!tile.cssDie, gold: tile.id === 'goldDice',
    lines: [], tone: 'good', blocked: false, doubled: false, movedBack: 0, finalPos: idx,
    outcome: null, popText: '', popSub: '', popKind: 'crit'
  };
  /* ---- 함정 칸 ---- */
  if (tile.kind === 'trap') {
    if (state.shields > 0) {
      state.shields -= 1;
      state.trapsBlocked += 1;
      ld.blocked = true; ld.tone = 'blocked';
      ld.title = tile.name + ' — 방패가 막았어요!';
      ld.lines = ['함정 방패가 막았어요! (방패 -1)'];
      ld.popText = '방패!'; ld.popSub = '함정 방어'; ld.popKind = 'dodge';
      return ld;
    }
    if (tile.trap && tile.trap.back) {
      state.trapsHit += 1; ld.tone = 'bad';
      var back = tile.trap.back;
      var np = ((idx - back) % BOARD_SIZE + BOARD_SIZE) % BOARD_SIZE;
      state.pos = np; ld.finalPos = np; ld.movedBack = back;
      ld.lines = ['뒤로 ' + back + '칸! → ' + (np + 1) + '번 칸으로'];
      ld.popText = '뒤로 ' + back + '칸!'; ld.popSub = '함정'; ld.popKind = 'boom';
    } else if (tile.trap && tile.trap.coins) {
      /* 유쾌한 코인 함정: 절반 확률로 동전 줍기(+25) / 절반 확률로 떨구기(-40) */
      if (rand() < 0.5) {
        var pickN = tile.trap.lucky || 25;
        walletAdd('coins', pickN);
        ld.tone = 'good';
        ld.title = tile.name + ' — 동전을 주웠어요!';
        ld.lines = ['동전을 주워서 코인 +' + pickN];
        ld.popText = '코인 +' + pickN; ld.popSub = '횡재!'; ld.popKind = 'crit';
      } else {
        state.trapsHit += 1; ld.tone = 'bad';
        var lose = Math.min(walletGet('coins'), tile.trap.coins);
        if (lose > 0) walletAdd('coins', -lose);
        ld.lines = [lose > 0 ? ('코인 -' + lose) : '코인이 없어서 다행이에요!'];
        ld.popText = lose > 0 ? ('코인 -' + lose) : '텅장!'; ld.popSub = '함정'; ld.popKind = 'boom';
      }
    }
    return ld;
  }
  /* ---- 보상 · 아이템 · 찬스 · 잭팟 칸 ---- */
  var mult = 1;
  if (state.doubleCards > 0) { state.doubleCards -= 1; mult = 2; ld.doubled = true; }
  if (tile.kind === 'chance') {
    var oc = weightedPick(CHANCE_TABLE, 'w');
    ld.outcome = oc; ld.title = '찬스! ' + oc.label; ld.icon = oc.icon || ''; ld.cssDie = !!oc.cssDie; ld.gold = !!oc.gold;
    ld.lines = applyGrant(oc.grant, mult);
    ld.popText = mult === 2 ? '찬스 ×2!' : '찬스!'; ld.popSub = oc.label; ld.popKind = mult === 2 ? 'crit' : 'combo';
  } else if (tile.grant) {
    ld.lines = applyGrant(tile.grant, mult);
    if (tile.kind === 'jackpot') { ld.popText = '잭팟!!'; ld.popSub = mult === 2 ? '×2 대박!' : '대박 보상!'; ld.popKind = 'crit'; }
    else if (tile.kind === 'item') { ld.popText = ld.lines[0] || tile.name; ld.popSub = mult === 2 ? '×2!' : tile.sub; ld.popKind = 'levelup'; }
    else if (tile.id === 'charm' || tile.id === 'snack') { ld.popText = ld.lines[0] || tile.name; ld.popSub = mult === 2 ? '×2!' : ''; ld.popKind = 'dodge'; }
    else if (tile.id === 'minigame') { ld.popText = ld.lines[ld.lines.length - 1] || tile.name; ld.popSub = mult === 2 ? '×2!' : '미니게임 보너스'; ld.popKind = 'levelup'; }
    else { ld.popText = ld.lines[0] || tile.name; ld.popSub = mult === 2 ? '×2!' : ''; ld.popKind = 'crit'; }
  }
  return ld;
}

function walk(steps) {
  var from = state.pos;
  var path = [];
  var lapsGained = 0;
  var cur = from;
  for (var i = 0; i < steps; i++) {
    cur = (cur + 1) % BOARD_SIZE;
    if (cur === 0) lapsGained++;
    path.push(cur);
  }
  state.pos = cur;
  var lapLines = [];
  if (lapsGained > 0) {
    state.laps += lapsGained;
    var bonus = LAP_BONUS_COINS * lapsGained;
    walletAdd('coins', bonus);
    lapLines.push('한 바퀴 완주! 코인 +' + bonus);
  }
  var ld = resolveLanding(cur);
  ld.lines = lapLines.concat(ld.lines);
  return { from: from, path: path, dest: cur, lapsGained: lapsGained, landing: ld };
}

function finishRoll(res) {
  var ld = res.landing;
  var msg = '주사위 ' + res.value + ' → ' + ld.tileNo + '번 ' + ld.title;
  if (ld.lines.length) msg += ' · ' + ld.lines.join(' · ');
  addLog(msg);
  trackRetention('minigamePlay', 1);
  commit();
  res.wallet = walletSnapshot();
  res.summary = msg;
  lastRoll = res;
  return res;
}

function rollDice(value) {
  if (animLock) return { ok: false, reason: 'busy' };
  ensureDay();
  if (state.dice <= 0) return { ok: false, reason: 'no-dice', dice: state.dice };
  state.dice -= 1;
  var v = (value >= 1 && value <= 6 && Math.floor(value) === value) ? value : (1 + Math.floor(rand() * 6));
  if (v < 1) v = 1; if (v > 6) v = 6;
  state.rolls += 1;
  var mv = walk(v);
  var res = { ok: true, golden: false, value: v, dice: state.dice, from: mv.from, path: mv.path, dest: mv.dest, lapsGained: mv.lapsGained, landing: mv.landing, finalPos: state.pos };
  return finishRoll(res);
}

function rollGolden(value) {
  if (animLock) return { ok: false, reason: 'busy' };
  ensureDay();
  var v = Math.floor(+value);
  if (!(v >= 1 && v <= 6)) return { ok: false, reason: 'bad-value' };
  if (state.goldenDice <= 0) return { ok: false, reason: 'no-golden', goldenDice: 0 };
  state.goldenDice -= 1;
  state.rolls += 1;
  var mv = walk(v);
  var res = { ok: true, golden: true, value: v, dice: state.dice, from: mv.from, path: mv.path, dest: mv.dest, lapsGained: mv.lapsGained, landing: mv.landing, finalPos: state.pos };
  return finishRoll(res);
}

function onMinigameClear(n) {
  ensureDay();
  n = Math.max(1, Math.min(5, Math.floor(+n) || 1));
  var left = Math.max(0, MINIGAME_DICE_DAILY_CAP - state.bonusToday);
  if (left <= 0) return { ok: false, reason: 'daily-cap', dice: state.dice, todayBonus: state.bonusToday, cap: MINIGAME_DICE_DAILY_CAP };
  if (state.dice >= DICE_STOCK_CAP) return { ok: false, reason: 'dice-full', dice: state.dice, todayBonus: state.bonusToday, cap: MINIGAME_DICE_DAILY_CAP };
  var want = Math.min(n * MINIGAME_DICE_PER_CLEAR, left);
  var got = addDice(want);
  if (got <= 0) return { ok: false, reason: 'dice-full', dice: state.dice, todayBonus: state.bonusToday, cap: MINIGAME_DICE_DAILY_CAP };
  state.bonusToday += got;
  addLog('미니게임 클리어 보너스! 주사위 +' + got + ' (' + state.bonusToday + '/' + MINIGAME_DICE_DAILY_CAP + ')');
  haptic('loot');
  toast('오락실 파크 보너스! 주사위 +' + got, 'good');
  commit();
  return { ok: true, granted: got, dice: state.dice, todayBonus: state.bonusToday, cap: MINIGAME_DICE_DAILY_CAP };
}

function buyDice() {
  ensureDay();
  if (state.boughtToday >= DICE_BUY_DAILY_CAP) return { ok: false, reason: 'daily-cap', boughtToday: state.boughtToday, cap: DICE_BUY_DAILY_CAP };
  if (state.dice >= DICE_STOCK_CAP) return { ok: false, reason: 'dice-full', dice: state.dice };
  var coins = walletGet('coins');
  if (coins < DICE_BUY_COST) return { ok: false, reason: 'coins', coins: coins, cost: DICE_BUY_COST };
  walletAdd('coins', -DICE_BUY_COST);
  addDice(1);
  state.boughtToday += 1;
  addLog('코인 ' + DICE_BUY_COST + '으로 주사위 +1 충전');
  commit();
  return { ok: true, dice: state.dice, coins: walletGet('coins'), boughtToday: state.boughtToday, cap: DICE_BUY_DAILY_CAP };
}

/* ================================================================ 5) 캡슐 뽑기(가챠) 코어 */
function rollGachaTier(tier) {
  var pool = GACHA_POOLS[tier] || GACHA_POOLS.common;
  var pick = weightedPick(pool, 'w');
  var meta = tierMeta(tier);
  var out = { tier: tier, tierKo: meta.ko, tierColor: meta.color, tierInk: meta.ink, tierLight: meta.light, tierGlow: meta.glow, id: pick.id, reward: pick.id, amount: 0, label: '', lines: [], icon: '', cssDie: false, gold: false, egg: false, pet: '' };
  if (pick.id === 'egg') {
    var eg = grantRareEgg();
    out.egg = true; out.label = eg.label; out.lines = [eg.label]; out.icon = GACHA_ICON.egg; out.pet = eg.pet || ''; out.fallback = !!eg.fallback;
  } else {
    var n = randInt(pick.min, pick.max);
    var grant = {}; grant[pick.key] = n;
    out.amount = n;
    out.lines = applyGrant(grant, 1);
    out.label = out.lines.length ? out.lines[0] : (LABEL[pick.key] + ' +' + n);
    if (pick.id === 'goldenDice') { out.cssDie = true; out.gold = true; out.icon = ''; }
    else out.icon = GACHA_ICON[pick.id] || ASSET.coin;   /* v172: 실제 획득 보상 아이콘 1:1 (coins·snacks·potions·treats·charms·doubleCards) */
  }
  return out;
}

function pullGacha(pay) {
  if (animLock) return { ok: false, reason: 'busy' };
  ensureDay();
  pay = pay === 'coin' ? 'coin' : 'ticket';
  if (pay === 'ticket') {
    if (walletGet('tickets') < GACHA_TICKET_COST) return { ok: false, reason: 'tickets', tickets: walletGet('tickets'), cost: GACHA_TICKET_COST };
    walletAdd('tickets', -GACHA_TICKET_COST);
  } else {
    var coins = walletGet('coins');
    if (coins < GACHA_COIN_COST) return { ok: false, reason: 'coins', coins: coins, cost: GACHA_COIN_COST };
    walletAdd('coins', -GACHA_COIN_COST);
  }
  /* 정직 확률: 일반 55% · 희귀 30% · 영웅 12% · 전설 3% */
  var r = rand();
  var tier = r < 0.55 ? 'common' : r < 0.85 ? 'rare' : r < 0.97 ? 'epic' : 'legend';
  var res = rollGachaTier(tier);
  res.ok = true; res.pay = pay;
  res.tickets = walletGet('tickets'); res.coins = walletGet('coins');
  state.pulls += 1;
  state.gacha.pulls += 1;
  if ((TIER_RANK[tier] || 1) > (TIER_RANK[state.gacha.best] || 0)) state.gacha.best = tier;
  state.gacha.history.unshift({ tier: tier, ko: res.tierKo, label: res.label, icon: res.cssDie ? 'die' : res.icon, at: clock() });
  if (state.gacha.history.length > HISTORY_MAX) state.gacha.history.length = HISTORY_MAX;
  addLog('캡슐 뽑기 · ' + res.tierKo + ' · ' + res.label);
  trackRetention('minigamePlay', 1);
  commit();
  res.wallet = walletSnapshot();
  lastGacha = res;
  return res;
}

/* ================================================================ 6) UI 상태 */
var doc = null;
try { doc = root.document || null; } catch (e) { doc = null; }
var overlay = null;
var uiTab = 'dice';
var uiBusy = false;          /* 애니메이션 중 (버튼 잠금) */
var uiMode = null;           /* 'dice' | 'gacha' */
var animLock = false;        /* 코어 잠금 (애니메이션 중 중복 굴리기 방지) */
var timers = [];
var intervals = [];
var rafId = 0;
var goldenOpen = false;
var shownResult = null;
var lastReveal = null;
var lastGacha = null;
var gachaAnimRes = null;
var gachaAnimColor = CAP_COLORS[0];
var gachaOpenState = false;
var gachaAnnounced = false;
var lastDieFace = 5;
var lastDieGold = false;
var gachaPhase = null;   /* 'shuffle' | 'out' | 'open' */

function addTimer(fn, ms) {
  var id = root.setTimeout(function () { try { fn(); } catch (e) {} }, ms);
  timers.push(id);
  return id;
}
function clearTimers() {
  for (var i = 0; i < timers.length; i++) { try { root.clearTimeout(timers[i]); } catch (e) {} }
  timers = [];
  for (var j = 0; j < intervals.length; j++) { try { root.clearInterval(intervals[j]); } catch (e) {} }
  intervals = [];
  if (rafId) { try { if (root.cancelAnimationFrame) root.cancelAnimationFrame(rafId); } catch (e) {} rafId = 0; }
}
function prefersReduced() {
  try { if (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) return true; } catch (e) {}
  return false;
}
function canAnimate() { return !!(doc && root.requestAnimationFrame && !prefersReduced()); }

/* ================================================================ 7) 스타일 — 신규 style-v144-park.css (index.html 링크 · 중복 주입 0) */
function injectStyle() { /* v144: CSS 는 style-v144-park.css 로 이동 — JS 인라인 <style> 주입 없음 */ }

/* ================================================================ 8) HTML 빌더 */
function pctPx(v, total) { return (v / total * 100).toFixed(3); }
function diePips(value) {
  var pts = PIPS[value] || PIPS[1];
  var s = '';
  for (var i = 0; i < pts.length; i++) s += '<i style="left:' + pts[i][0] + '%;top:' + pts[i][1] + '%"></i>';
  return s;
}
function dieHTML(value, size, gold, id) {
  return '<span class="pk-die pk-die-' + (size || 'md') + (gold ? ' is-gold' : '') + '"' + (id ? ' id="' + id + '"' : '') + ' aria-hidden="true">' + diePips(value) + '</span>';
}
function imgTag(src, cls) {
  return '<img' + (cls ? ' class="' + cls + '"' : '') + ' src="' + esc(src) + '" alt="" draggable="false">';
}
function portraitUrl() {
  try {
    var C = root.CPL;
    if (C && typeof C.leader === 'function' && C.W && typeof C.W.portrait === 'function') {
      var lk = C.leader();
      if (lk && lk.key) return C.W.portrait(lk.key) || '';
    }
  } catch (e) {}
  return '';
}
function trackPathD() {
  var p = NODE_POS;
  var d = 'M' + p[0].x + ' ' + p[0].y;
  for (var i = 1; i < BOARD_SIZE; i++) d += ' L' + p[i].x + ' ' + p[i].y;
  return d + ' Z';
}
/* 보드 바닥 — 중앙 공원 무대 + 입체 3겹 트랙 길 + 소품 4종 (43933) */
function boardSVG() {
  var d = trackPathD();
  var s = '<svg class="pk-board-svg" viewBox="0 0 ' + VB_W + ' ' + VB_H + '" aria-hidden="true" focusable="false">';
  s += '<circle cx="318" cy="34" r="34" fill="#FFFFFF" opacity=".10"/>';
  s += '<circle cx="20" cy="224" r="30" fill="#FFFFFF" opacity=".08"/>';
  s += '<circle cx="170" cy="14" r="16" fill="#FFFFFF" opacity=".07"/>';
  /* 중앙 공원 무대 바닥 (3D 주사위가 안착하는 무대) */
  s += '<ellipse cx="170" cy="128" rx="92" ry="40" fill="#0B3E28" opacity=".30"/>';
  s += '<ellipse cx="170" cy="124" rx="90" ry="37" fill="#1E5B52"/>';
  s += '<ellipse cx="170" cy="121" rx="82" ry="31" fill="#2B7A6E"/>';
  s += '<ellipse cx="170" cy="119" rx="70" ry="24" fill="#35907F" opacity=".85"/>';
  s += '<ellipse cx="170" cy="124" rx="90" ry="37" fill="none" stroke="#FFD46A" stroke-width="2.4" opacity=".9"/>';
  /* 트랙 길 — 그림자 + 옆면 + 크림 상판 + 중앙 점선 */
  s += '<path d="' + d + '" transform="translate(0,3.6)" fill="none" stroke="rgba(8,34,22,.32)" stroke-width="27" stroke-linejoin="round" stroke-linecap="round"/>';
  s += '<path d="' + d + '" fill="none" stroke="#B9772A" stroke-width="25" stroke-linejoin="round" stroke-linecap="round"/>';
  s += '<path d="' + d + '" fill="none" stroke="#FFE7B0" stroke-width="20" stroke-linejoin="round" stroke-linecap="round"/>';
  s += '<path d="' + d + '" fill="none" stroke="#FFF9E6" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"/>';
  s += '<path d="' + d + '" fill="none" stroke="#C9852E" stroke-width="3" stroke-dasharray="1 10" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>';
  var props = [
    [ASSET.propTree, 97, 97, 30], [ASSET.propMushroom, 243, 97, 30],
    [ASSET.propStall, 100, 151, 31], [ASSET.propShrine, 240, 151, 31]
  ];
  for (var i = 0; i < props.length; i++) {
    var p = props[i], sz = p[3];
    s += '<image class="pk-prop" href="' + p[0] + '" x="' + (p[1] - sz / 2) + '" y="' + (p[2] - sz / 2) + '" width="' + sz + '" height="' + sz + '" preserveAspectRatio="xMidYMid meet"/>';
  }
  s += '</svg>';
  return s;
}
function nodeIconHTML(t) {
  if (t.icon) return imgTag(t.icon);
  if (t.cssDie) return dieHTML(5, 'node', !!t.gold);
  return '';
}
function cubeHTML(gold) {
  var faces = '';
  for (var f = 1; f <= 6; f++) faces += '<span class="pk-face pk-f' + f + '">' + diePips(f) + '</span>';
  return '<div class="pk-die-stage" id="pkDieStage" aria-hidden="true">' +
    '<span class="pk-die-shadow" id="pkDieShadow"></span>' +
    '<div class="pk-die3d" id="pkDie3d"><div class="pk-cube' + (gold ? ' is-gold' : '') + '" id="pkCube" style="transform:' + cubeRestTransform(lastDieFace) + '">' + faces + '</div></div>' +
    '<span class="pk-sparks" id="pkSparks"></span>' +
  '</div>';
}
function boardHTML() {
  var s = '<div class="pk-board" id="pkBoard" role="img" aria-label="오락실 파크 주사위 보드 12칸">';
  s += boardSVG();
  s += '<div class="pk-board-laps">완주 ' + state.laps + '바퀴</div>';
  s += '<div class="pk-board-step" id="pkStep" hidden></div>';
  s += '<div class="pk-board-foot">한 바퀴 완주 보너스 코인 +' + LAP_BONUS_COINS + '</div>';
  for (var i = 0; i < BOARD_SIZE; i++) {
    var t = TILES[i], p = NODE_POS[i];
    var cls = 'pk-node' + (t.kind === 'trap' ? ' is-trap' : t.kind === 'jackpot' ? ' is-jackpot' : t.kind === 'chance' ? ' is-chance' : '') + (t.gold ? ' is-gold' : '') + (CORNERS[i] ? ' is-corner' : '') + (i === state.pos ? ' is-cur' : '');
    s += '<div class="' + cls + '" data-node="' + i + '" style="left:' + pctPx(p.x, VB_W) + '%;top:' + pctPx(p.y, VB_H) + '%;" aria-label="' + t.no + '번 ' + esc(t.name) + '">' +
      nodeIconHTML(t) + '<span class="pk-no">' + t.no + '</span></div>';
  }
  var pp = portraitUrl();
  var tp = NODE_POS[state.pos];
  s += '<div class="pk-token is-idle" id="pkToken" style="left:' + pctPx(tp.x, VB_W) + '%;top:' + pctPx(tp.y, VB_H) + '%;">' +
    imgTag(ASSET.crown, 'pk-token-crown') +
    (pp ? imgTag(pp, 'pk-token-face') : '<span class="pk-token-dot"></span>') +
    '</div>';
  s += cubeHTML(!!lastDieGold);
  s += '</div>';
  return s;
}
function itemRowHTML() {
  var list = [
    { key: 'goldenDice', name: '황금 주사위', ico: dieHTML(5, 'sm', true), desc: '1~6 지정' },
    { key: 'shields', name: '함정 방패', ico: imgTag(ASSET.shield), desc: '자동 방어' },
    { key: 'doubleCards', name: '2배 카드', ico: imgTag(ASSET.double), desc: '보상 2배' }
  ];
  var s = '<div class="pk-items" aria-label="내 아이템">';
  for (var i = 0; i < list.length; i++) {
    var it = list[i], n = state[it.key] || 0;
    s += '<div class="pk-item' + (n > 0 ? ' is-has' : '') + '">' +
      '<span class="pk-item-ico">' + it.ico + '</span>' +
      '<b>' + it.name + '</b>' +
      '<span>×' + n + ' · ' + it.desc + '</span></div>';
  }
  return s + '</div>';
}
function goldGridHTML() {
  var s = '<div class="pk-goldgrid" role="group" aria-label="황금 주사위 눈 선택">';
  for (var n = 1; n <= 6; n++) {
    s += '<button type="button" class="pk-goldnum" data-pk="gold-pick" data-val="' + n + '" aria-label="황금 주사위 ' + n + '칸 이동"><b>' + n + '</b><small>' + n + '칸</small></button>';
  }
  return s + '</div>';
}
function resultToneClass(res) {
  var ld = res && res.landing;
  if (!ld) return '';
  if (ld.tone === 'bad') return ' is-bad';
  if (ld.tone === 'blocked') return ' is-blocked';
  if (ld.tile && ld.tile.kind === 'jackpot') return ' is-jackpot';
  return '';
}
function landingIconHTML(ld) {
  if (ld.cssDie) return dieHTML(ld.gold ? 5 : 4, 'md', !!ld.gold);
  if (ld.icon) return imgTag(ld.icon);
  return imgTag(ASSET.coin);
}
function resultHTML(res) {
  var ld = res.landing;
  var kicker;
  if (ld.tone === 'bad') kicker = '함정!';
  else if (ld.tone === 'blocked') kicker = '방패가 막았어요!';
  else if (ld.tile.kind === 'trap') kicker = '횡재!';
  else if (ld.tile.kind === 'jackpot') kicker = '대박 잭팟!!';
  else if (ld.tile.kind === 'chance') kicker = '찬스!';
  else if (ld.tile.kind === 'item') kicker = '아이템 획득!';
  else if (ld.tile.kind === 'reward') kicker = '도착! ' + ld.tileNo + '번 칸';
  else kicker = '도착! ' + ld.tileNo + '번 칸';
  var lines = '';
  for (var i = 0; i < ld.lines.length; i++) lines += '<span>' + esc(ld.lines[i]) + '</span>';
  var dbl = ld.doubled ? '<span class="pk-result-double">다음 칸 2배 카드 적용!</span>' : '';
  /* v170: "짜잔!" — 보상 도착 카드 첫머리에 반짝이는 감탄사 (함정은 앗!, 방어는 방패!) */
  var tadaWord = ld.tone === 'bad' ? '앗!' : ld.tone === 'blocked' ? '방패!' : '짜잔!';
  return '<span class="pk-result-ico">' + landingIconHTML(ld) + '</span>' +
    '<span class="pk-result-kicker"><b class="pk-result-tada">' + tadaWord + '</b>' + esc(kicker) + '</span>' +
    '<p class="pk-result-title">' + esc(ld.title) + '</p>' +
    dbl + '<div class="pk-result-lines">' + lines + '</div>' +
    '<button type="button" class="pk-result-ok" data-pk="result-ok">계속</button>';
}
function walletStripDice() {
  var diceFace = state.dice > 6 ? 6 : (state.dice > 0 ? state.dice : 1);
  return '<div class="pk-wallet">' +
    '<span class="pk-wchip" title="보유 주사위">' + dieHTML(diceFace, 'sm') + '<b>' + state.dice + '</b></span>' +
    '<span class="pk-wchip" title="뽑기권 (캡슐 뽑기 전용)">' + imgTag(ASSET.ticket) + '<b>' + fmtCompact(walletGet('tickets')) + '</b></span>' +
    '<span class="pk-wchip" title="코인">' + imgTag(ASSET.coin) + '<b>' + fmtCompact(walletGet('coins')) + '</b></span>' +
    '<span class="pk-wchip" title="함정 방패">' + imgTag(ASSET.shield) + '<b>' + state.shields + '</b></span>' +
    '</div>';
}
function dicePanelHTML() {
  var canRoll = state.dice > 0 && !uiBusy;
  var canGold = state.goldenDice > 0 && !uiBusy;
  var buying = canBuyDice();
  var hint;
  if (state.dice <= 0) hint = '오늘의 주사위를 다 썼어요! 미니게임 1판을 클리어하면 주사위 +1 (오늘 ' + state.bonusToday + '/' + MINIGAME_DICE_DAILY_CAP + ') · 코인 ' + DICE_BUY_COST + '으로도 충전할 수 있어요.';
  else hint = '매일 자정 주사위 ' + DAILY_DICE + '개 충전 · 미니게임 1판 클리어마다 +1 (오늘 ' + state.bonusToday + '/' + MINIGAME_DICE_DAILY_CAP + ') · 황금 주사위는 원하는 1~6 눈을 직접 지정!';
  var s = '';
  s += walletStripDice();
  s += '<div class="pk-board-wrap">' + boardHTML() + '<div class="pk-result" id="pkResult" hidden></div></div>';
  s += '<div class="pk-actions">';
  s += '<button type="button" class="pk-roll' + (canRoll ? '' : ' is-off') + (uiBusy && uiMode === 'dice' ? ' is-busy' : '') + '" data-pk="roll" aria-label="주사위 굴리기">' +
    dieHTML(lastDieFace, 'md', false, 'pkRollDie') + '<span>주사위 굴리기!</span><small>보유 ' + state.dice + '개</small></button>';
  s += '<div class="pk-subrow">' +
    '<button type="button" class="pk-ghost' + (canGold ? '' : ' is-off') + '" data-pk="golden" aria-label="황금 주사위로 눈 지정하기">' + dieHTML(6, 'sm', true) + '<span>황금 주사위</span><small>×' + state.goldenDice + '</small></button>' +
    '<button type="button" class="pk-ghost' + (buying.ok ? '' : ' is-off') + '" data-pk="buy-dice" aria-label="코인 ' + DICE_BUY_COST + '으로 주사위 1개 충전">' + imgTag(ASSET.coin) + '<span>주사위 +1</span><small>' + DICE_BUY_COST + ' 코인</small></button>' +
    '</div>';
  if (goldenOpen) s += goldGridHTML();
  s += itemRowHTML();
  s += '<p class="pk-hint">' + esc(hint) + '</p>';
  if (state.log.length) s += '<p class="pk-last">최근: ' + esc(state.log[0]) + '</p>';
  s += '</div>';
  return s;
}
function canBuyDice() {
  if (state.boughtToday >= DICE_BUY_DAILY_CAP) return { ok: false, reason: 'daily-cap' };
  if (state.dice >= DICE_STOCK_CAP) return { ok: false, reason: 'dice-full' };
  if (walletGet('coins') < DICE_BUY_COST) return { ok: false, reason: 'coins' };
  return { ok: true };
}
/* ---- v172 (44605): 럭셔리 딥 사파이어 & 브러시드 골드 캡슐 머신 SVG ----
   투명 유리 돔 + 하이라이트 반사 + 등급별 보석 캡슐 10개(실버·블루·퍼플·골드) + 골드 코인 투입구 + 회전 핸들.
   기존 초록-크림 CSS 머신(돔 span + 캡슐 span + teal base)을 대체 — 원신 다크 슬레이트 + 골드 톤 1:1. */
var MACH_CAPS = [
  { cx: 84,  cy: 58,  r: 15, tier: 'rare' },
  { cx: 118, cy: 50,  r: 14, tier: 'epic' },
  { cx: 140, cy: 70,  r: 13, tier: 'legend' },
  { cx: 70,  cy: 84,  r: 14, tier: 'common' },
  { cx: 96,  cy: 83,  r: 16, tier: 'rare' },
  { cx: 128, cy: 90,  r: 15, tier: 'epic' },
  { cx: 86,  cy: 106, r: 13, tier: 'epic' },
  { cx: 111, cy: 110, r: 15, tier: 'rare' },
  { cx: 142, cy: 103, r: 12, tier: 'common' },
  { cx: 64,  cy: 104, r: 11, tier: 'common' }
];
var MACH_GRAD = { common: 'v172pkCapCommon', rare: 'v172pkCapRare', epic: 'v172pkCapEpic', legend: 'v172pkCapLegend' };
var MACH_DEFS = '<defs>' +
  '<linearGradient id="v172pkSap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2E5596"/><stop offset=".42" stop-color="#152B54"/><stop offset="1" stop-color="#070F22"/></linearGradient>' +
  '<linearGradient id="v172pkSapHi" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5B8EDC" stop-opacity=".42"/><stop offset=".46" stop-color="#1B325C" stop-opacity="0"/><stop offset="1" stop-color="#040A16" stop-opacity=".35"/></linearGradient>' +
  '<linearGradient id="v172pkGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6D2"/><stop offset=".34" stop-color="#F0CC72"/><stop offset=".68" stop-color="#C79235"/><stop offset="1" stop-color="#845816"/></linearGradient>' +
  '<linearGradient id="v172pkGoldHi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFCEC"/><stop offset=".45" stop-color="#F4D789"/><stop offset="1" stop-color="#B8862C"/></linearGradient>' +
  '<radialGradient id="v172pkGoldRad" cx=".34" cy=".28" r=".86"><stop offset="0" stop-color="#FFFAE0"/><stop offset=".3" stop-color="#F7D986"/><stop offset=".64" stop-color="#C8953A"/><stop offset="1" stop-color="#7A5010"/></radialGradient>' +
  '<radialGradient id="v172pkGlass" cx=".34" cy=".24" r=".84"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".40"/><stop offset=".26" stop-color="#BFE0FF" stop-opacity=".16"/><stop offset=".62" stop-color="#2E4C82" stop-opacity=".20"/><stop offset="1" stop-color="#040B1B" stop-opacity=".66"/></radialGradient>' +
  '<radialGradient id="v172pkShine" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".88"/><stop offset=".58" stop-color="#FFFFFF" stop-opacity=".30"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>' +
  '<radialGradient id="v172pkDomeFloor" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#040A18" stop-opacity=".55"/><stop offset="1" stop-color="#040A18" stop-opacity="0"/></radialGradient>' +
  '<radialGradient id="v172pkFloorGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFE27A" stop-opacity=".22"/><stop offset="1" stop-color="#FFE27A" stop-opacity="0"/></radialGradient>' +
  '<linearGradient id="v172pkChuteGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".46"/><stop offset=".36" stop-color="#9CD6FF" stop-opacity=".14"/><stop offset=".55" stop-color="#FFFFFF" stop-opacity=".34"/><stop offset="1" stop-color="#0B1A34" stop-opacity=".30"/></linearGradient>' +
  '<radialGradient id="v172pkCapCommon" cx=".34" cy=".26" r=".86"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".28" stop-color="#E2E9F5"/><stop offset=".68" stop-color="#9EADC8"/><stop offset="1" stop-color="#5E6E8E"/></radialGradient>' +
  '<radialGradient id="v172pkCapRare" cx=".34" cy=".26" r=".86"><stop offset="0" stop-color="#F4FBFF"/><stop offset=".28" stop-color="#93D2FF"/><stop offset=".68" stop-color="#3A8FEF"/><stop offset="1" stop-color="#13459C"/></radialGradient>' +
  '<radialGradient id="v172pkCapEpic" cx=".34" cy=".26" r=".86"><stop offset="0" stop-color="#FCF4FF"/><stop offset=".28" stop-color="#D6AEFF"/><stop offset=".68" stop-color="#9A5BEC"/><stop offset="1" stop-color="#4F22A4"/></radialGradient>' +
  '<radialGradient id="v172pkCapLegend" cx=".34" cy=".26" r=".86"><stop offset="0" stop-color="#FFFDE6"/><stop offset=".28" stop-color="#FFE680"/><stop offset=".68" stop-color="#F2AE28"/><stop offset="1" stop-color="#A26406"/></radialGradient>' +
  '<linearGradient id="v172pkPrism" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF6B9A"/><stop offset=".25" stop-color="#FFE27A"/><stop offset=".5" stop-color="#7CF2C2"/><stop offset=".75" stop-color="#7AC8FF"/><stop offset="1" stop-color="#C07EFF"/></linearGradient>' +
  '<clipPath id="v172pkDomeClip"><circle cx="110" cy="78" r="55.2"/></clipPath>' +
  '</defs>';
function machStarPath(cx, cy, r) {
  var k = +(r * 0.26).toFixed(2);
  return 'M' + cx + ' ' + (cy - r) + 'L' + (cx + k) + ' ' + (cy - k) + 'L' + (cx + r) + ' ' + cy + 'L' + (cx + k) + ' ' + (cy + k) + 'L' + cx + ' ' + (cy + r) + 'L' + (cx - k) + ' ' + (cy + k) + 'L' + (cx - r) + ' ' + cy + 'L' + (cx - k) + ' ' + (cy - k) + 'Z';
}
function machCapSVG(c, i) {
  var gid = MACH_GRAD[c.tier] || MACH_GRAD.common;
  var x = c.cx, y = c.cy, r = c.r;
  var hx = +(x - r * 0.38).toFixed(1), hy = +(y - r * 0.42).toFixed(1);
  var s = '<g class="pk-vcap pk-vcap-' + c.tier + '" style="--jx:' + (i % 2 ? 3.5 : -3.5) + 'px;--jy:' + (i % 3 ? -4 : -2.5) + 'px;animation-delay:' + (i * 0.045).toFixed(2) + 's">';
  s += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="url(#' + gid + ')"/>';
  /* 아래 반구 그늘 */
  s += '<path d="M' + (x - r) + ' ' + y + 'a' + r + ' ' + r + ' 0 0 0 ' + (r * 2) + ' 0z" fill="#050C1A" opacity=".22"/>';
  /* 캡슐 접합선 */
  s += '<path d="M' + (x - r) + ' ' + y + 'q' + r + ' ' + +(r * 0.34).toFixed(1) + ' ' + (r * 2) + ' 0" fill="none" stroke="#FFFFFF" stroke-opacity=".55" stroke-width="1.2"/>';
  /* 유리 하이라이트 반사 */
  s += '<ellipse cx="' + hx + '" cy="' + hy + '" rx="' + +(r * 0.36).toFixed(1) + '" ry="' + +(r * 0.2).toFixed(1) + '" fill="#FFFFFF" opacity=".84" transform="rotate(-30 ' + hx + ' ' + hy + ')"/>';
  if (c.tier === 'legend') s += '<circle cx="' + x + '" cy="' + y + '" r="' + (r - 0.5) + '" fill="url(#v172pkPrism)" opacity=".32"/>';
  if (c.tier === 'epic') s += '<circle cx="' + +(x + r * 0.34).toFixed(1) + '" cy="' + +(y - r * 0.12).toFixed(1) + '" r="1.5" fill="#FFFFFF" opacity=".7"/>';
  s += '</g>';
  return s;
}
function machineSVG(busyNow) {
  var s = '<svg class="pk-mach-svg" viewBox="0 0 220 224" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">';
  s += MACH_DEFS;
  s += '<ellipse cx="110" cy="214" rx="96" ry="9" fill="url(#v172pkFloorGlow)"/>';
  /* ① 투명 유리 돔 + 등급별 보석 캡슐 10 */
  s += '<g id="pkDome" class="pk-vdome' + (busyNow ? ' is-shuffle' : '') + '">';
  s += '<circle cx="110" cy="78" r="58" fill="url(#v172pkGlass)"/>';
  s += '<g clip-path="url(#v172pkDomeClip)">';
  for (var i = 0; i < MACH_CAPS.length; i++) s += machCapSVG(MACH_CAPS[i], i);
  s += '<ellipse cx="110" cy="130" rx="58" ry="20" fill="url(#v172pkDomeFloor)"/>';
  s += '</g>';
  /* 유리 테두리 + 하이라이트 반사 */
  s += '<circle cx="110" cy="78" r="58" fill="none" stroke="url(#v172pkGold)" stroke-width="2.4"/>';
  s += '<circle cx="110" cy="78" r="55.2" fill="none" stroke="#FFE9B0" stroke-opacity=".34" stroke-width=".9"/>';
  s += '<ellipse cx="86" cy="52" rx="22" ry="10" fill="url(#v172pkShine)" transform="rotate(-34 86 52)"/>';
  s += '<ellipse cx="75" cy="68" rx="6" ry="3.6" fill="#FFFFFF" opacity=".55" transform="rotate(-34 75 68)"/>';
  s += '<path d="M151 50A58 58 0 0 1 163 84" fill="none" stroke="#FFFFFF" stroke-opacity=".42" stroke-width="3" stroke-linecap="round"/>';
  s += '<path d="M60 102A58 58 0 0 0 84 131" fill="none" stroke="#7DD3FC" stroke-opacity=".30" stroke-width="2.4" stroke-linecap="round"/>';
  /* 돔 꼭지 (브러시드 골드 캡) */
  s += '<ellipse cx="110" cy="19" rx="14" ry="5.5" fill="url(#v172pkGold)"/>';
  s += '<circle cx="110" cy="13" r="6" fill="url(#v172pkGoldRad)"/>';
  s += '<ellipse cx="108" cy="11" rx="2.2" ry="1.3" fill="#FFFFFF" opacity=".85"/>';
  s += '</g>';
  /* ② 딥 사파이어 본체 + 골드 패널 라인 */
  s += '<rect x="12" y="132" width="196" height="84" rx="20" fill="url(#v172pkSap)"/>';
  s += '<rect x="12" y="132" width="196" height="84" rx="20" fill="url(#v172pkSapHi)"/>';
  s += '<rect x="20" y="148" width="180" height="60" rx="14" fill="none" stroke="#E8C77A" stroke-opacity=".34" stroke-width="1"/>';
  /* 돔 받침 브러시드 골드 칼라 (돔 아래·본체 위) */
  s += '<ellipse cx="110" cy="134" rx="74" ry="12.5" fill="#6E480E"/>';
  s += '<ellipse cx="110" cy="131.5" rx="74" ry="12.5" fill="url(#v172pkGold)"/>';
  s += '<ellipse cx="110" cy="129.6" rx="67" ry="9" fill="url(#v172pkGoldHi)"/>';
  s += '<ellipse cx="110" cy="131" rx="58" ry="7.2" fill="#0A1730"/>';
  /* PLAY! 골드 리본 뱃지 */
  s += '<g transform="rotate(-6 51 158)"><rect x="27" y="149" width="48" height="18" rx="7" fill="url(#v172pkGold)"/><rect x="27" y="149" width="48" height="18" rx="7" fill="none" stroke="#FFF7DC" stroke-opacity=".55" stroke-width="1"/><text class="pk-vbadge" x="51" y="162.2" text-anchor="middle" font-size="11" font-weight="900" letter-spacing=".6" fill="#2A1D04">PLAY!</text></g>';
  /* 골드 코인 투입구 */
  s += '<g class="pk-vslot">';
  s += '<circle cx="119" cy="157" r="6.6" fill="url(#v172pkGoldRad)" stroke="#6E480E" stroke-width="1.2"/><circle cx="119" cy="157" r="3.4" fill="none" stroke="#5A3708" stroke-opacity=".7" stroke-width="1.2"/><circle cx="117.2" cy="155.2" r="1.2" fill="#FFFFFF" opacity=".85"/>';
  s += '<rect x="108" y="169" width="22" height="34" rx="8" fill="url(#v172pkGold)"/><rect x="108" y="169" width="22" height="34" rx="8" fill="none" stroke="#6E480E" stroke-opacity=".7" stroke-width="1"/><rect x="114" y="175" width="10" height="22" rx="5" fill="#050C18"/><rect x="116.6" y="177.5" width="2" height="11" rx="1" fill="#FFFFFF" opacity=".22"/>';
  s += '</g>';
  /* 투명 유리 출구 슈트 */
  s += '<g class="pk-vchute">';
  s += '<rect x="28" y="176" width="70" height="28" rx="10" fill="#050D1C" stroke="url(#v172pkGold)" stroke-width="2.4"/>';
  s += '<rect class="pk-vchute-glass" x="31.5" y="179.5" width="63" height="21" rx="7.5" fill="url(#v172pkChuteGlass)"/>';
  s += '</g>';
  /* 회전 다이얼 — 골드 판 + 6스포크 + 허브 */
  s += '<circle cx="171" cy="184" r="27" fill="#08152C" stroke="url(#v172pkGold)" stroke-width="2.6"/>';
  s += '<g id="pkDial" class="pk-vdial' + (busyNow ? ' is-spin' : '') + '">';
  s += '<circle cx="171" cy="184" r="22" fill="url(#v172pkGoldRad)"/>';
  s += '<circle cx="171" cy="184" r="22" fill="none" stroke="#5A3708" stroke-opacity=".55" stroke-width="1.4"/>';
  var spokes = '';
  for (var k = 0; k < 6; k++) {
    var a = Math.PI * k / 3 + Math.PI / 6;
    spokes += 'M' + +(171 + Math.cos(a) * 9.5).toFixed(1) + ' ' + +(184 + Math.sin(a) * 9.5).toFixed(1) + 'L' + +(171 + Math.cos(a) * 18.5).toFixed(1) + ' ' + +(184 + Math.sin(a) * 18.5).toFixed(1);
  }
  s += '<path d="' + spokes + '" stroke="#5A3708" stroke-opacity=".55" stroke-width="2.6" stroke-linecap="round" fill="none"/>';
  s += '<circle class="pk-vdial-hub" cx="171" cy="184" r="8" fill="url(#v172pkGoldHi)" stroke="#5A3708" stroke-opacity=".6" stroke-width="1.2"/>';
  s += '<circle cx="168.8" cy="181.8" r="2.2" fill="#FFFFFF" opacity=".8"/>';
  s += '</g>';
  /* 당기는 골드 핸들 (회전 다이얼 중심에서 위-오른쪽으로 뻗은 손잡이) */
  s += '<g id="pkLever" class="pk-vlever' + (busyNow ? ' is-pull' : '') + '">';
  s += '<line x1="171" y1="184" x2="187" y2="161" stroke="#6E480E" stroke-width="6.6" stroke-linecap="round"/>';
  s += '<line x1="171" y1="184" x2="187" y2="161" stroke="url(#v172pkGold)" stroke-width="4" stroke-linecap="round"/>';
  s += '<circle cx="188" cy="158.5" r="9.6" fill="url(#v172pkGoldRad)" stroke="#6E480E" stroke-width="1.2"/>';
  s += '<ellipse cx="185" cy="155" rx="3.1" ry="2" fill="#FFFFFF" opacity=".82" transform="rotate(-30 185 155)"/>';
  s += '</g>';
  /* 반짝임 스파클 */
  s += '<path class="pk-vspark" d="' + machStarPath(34, 34, 7) + '" fill="#FFE27A" opacity=".85"/>';
  s += '<path class="pk-vspark pk-vspark-b" d="' + machStarPath(192, 46, 6) + '" fill="#FFE27A" opacity=".8"/>';
  s += '<path class="pk-vspark pk-vspark-c" d="' + machStarPath(198, 108, 4.5) + '" fill="#BFE3FF" opacity=".8"/>';
  s += '<path class="pk-vspark pk-vspark-b" d="' + machStarPath(20, 98, 4) + '" fill="#BFE3FF" opacity=".7"/>';
  s += '</svg>';
  return s;
}
function machineHTML() {
  var busyNow = (uiBusy && uiMode === 'gacha');
  return '<div class="pk-machine' + (busyNow ? ' is-shake' : '') + '" id="pkMachine" aria-hidden="true">' + machineSVG(busyNow) + '</div>';
}
function revealIconHTML(res) {
  if (res.cssDie) return dieHTML(5, 'lg', true);
  if (res.icon) return imgTag(res.icon, 'pk-reward-ico');
  return imgTag(ASSET.coin, 'pk-reward-ico');
}
function revealHTML(res) {
  var meta = tierMeta(res.tier);
  return '<div class="pk-reveal is-tier-' + res.tier + '" data-tier="' + esc(res.tier) + '" data-reward="' + esc(res.reward || res.id || '') + '" style="--rg:' + tierGlowRgba(res.tier) + ';--rglow:' + tierGlow(res.tier) + '">' +
    '<span class="pk-tada" aria-hidden="true">짜잔!</span>' +
    '<span class="pk-reveal-ico" style="--rl:' + meta.light + '">' + revealIconHTML(res) + '</span>' +
    '<span class="pk-reveal-txt">' +
      '<span class="pk-reveal-tier" style="--rc:' + meta.ink + '"><i style="background:' + meta.color + '"></i>' + meta.ko + ' · ' + meta.pct + '%</span>' +
      '<p class="pk-reveal-label">' + esc(res.label) + '</p>' +
    '</span></div>';
}
function stageHTML() {
  if (uiBusy && uiMode === 'gacha') {
    var cc = gachaAnimColor || CAP_COLORS[0];
    var cls = 'pk-cap' + (gachaOpenState ? ' is-open' : (gachaPhase === 'out' ? ' pk-cap-roll' : ' pk-cap-wait'));
    return '<div class="pk-capsule-stage" id="pkStage">' +
      '<div class="' + cls + '" id="pkCap" style="--cc:' + cc[0] + ';--cc2:' + cc[1] + ';">' +
      '<span class="pk-cap-top"><i class="pk-cap-shine"></i></span><span class="pk-cap-bot"></span></div>' +
      '</div>';
  }
  if (lastReveal) return '<div class="pk-capsule-stage" id="pkStage">' + revealHTML(lastReveal) + '</div>';
  return '<div class="pk-capsule-stage" id="pkStage"><p class="pk-stage-hint">손잡이를 돌려 캡슐을 뽑아요!<br>유리 돔 안 캡슐 중 어떤 보상이 나올까요?</p></div>';
}
function gachaPanelHTML() {
  var tickets = walletGet('tickets'), coins = walletGet('coins');
  var canTicket = tickets >= GACHA_TICKET_COST && !uiBusy;
  var canCoin = coins >= GACHA_COIN_COST && !uiBusy;
  var s = '';
  s += '<div class="pk-wallet pk-wallet-gacha">' +
    '<span class="pk-wchip"><img src="' + esc(ASSET.ticket) + '" alt="" draggable="false"><span class="pk-wlbl">뽑기권</span><b>' + fmtCompact(tickets) + '</b></span>' +
    '<span class="pk-wchip"><img src="' + esc(ASSET.coin) + '" alt="" draggable="false"><span class="pk-wlbl">코인</span><b>' + fmtCompact(coins) + '</b></span>' +
    '<span class="pk-wchip">' + imgTag(ASSET.egg) + '<b>' + fmt(state.gacha.pulls) + '회</b></span>' +
    '</div>';
  s += '<section class="pk-machine-card" aria-label="오락실 캡슐 뽑기 머신">';
  s += '<span class="pk-mchip">캡슐 뽑기 머신</span>';
  s += '<button type="button" class="pk-skip" data-pk="skip"' + ((uiBusy && uiMode === 'gacha') ? '' : ' hidden') + '>건너뛰기</button>';
  s += machineHTML();
  s += stageHTML();
  /* 버튼 위계 — 티켓(골드 메인 CTA) 우선, 티켓이 없으면 코인 버튼이 메인으로 자동 승격 */
  var coinLead = !canTicket && canCoin;
  var flagHtml = '<em class="pk-pull-flag">추천</em>';
  s += '<button type="button" class="pk-pull-main' + (canTicket ? ' is-lead' : ' is-off') + '" data-pk="pull" data-pay="ticket" aria-label="티켓 1장으로 1회 뽑기' + (canTicket ? ' (추천)' : ' — 티켓 없음') + '">' + imgTag(ASSET.ticket) + '<span class="pk-pull-lbl"><b>1회 뽑기!</b><small>티켓 1장 · 보유 ' + fmt(tickets) + '</small></span>' + (canTicket ? flagHtml : '') + '</button>';
  s += '<button type="button" class="pk-pull-alt' + (coinLead ? ' is-lead' : (canCoin ? ' is-sub' : ' is-off')) + '" data-pk="pull" data-pay="coin" aria-label="코인 ' + GACHA_COIN_COST + '으로 1회 뽑기' + (coinLead ? ' (추천)' : '') + '">' + imgTag(ASSET.coin) + '<span class="pk-pull-lbl"><b>코인 ' + GACHA_COIN_COST + '으로 뽑기</b><small>보유 ' + fmt(coins) + '</small></span>' + (coinLead ? flagHtml : '') + '</button>';
  s += '</section>';
  /* 정직 확률표 */
  s += '<section class="pk-card" aria-label="정직 확률표"><div class="pk-sec-title"><b>정직 확률표</b><span>뽑을 때마다 같은 확률</span></div>';
  for (var i = 0; i < GACHA_RATES.length; i++) {
    var r = GACHA_RATES[i];
    s += '<div class="pk-rate"><i style="background:' + r.color + '"></i><b>' + r.ko + '</b><em>' + r.pct + '%</em><small>' + esc(r.short) + '</small></div>';
  }
  s += '</section>';
  /* 최근 뽑기 */
  s += '<section class="pk-card" aria-label="최근 뽑기"><div class="pk-sec-title"><b>최근 뽑기</b><span>' + (state.gacha.best ? ('최고 등급 ' + tierMeta(state.gacha.best).ko) : '아직 없어요') + '</span></div>';
  if (!state.gacha.history.length) {
    s += '<p class="pk-empty">아직 뽑은 캡슐이 없어요!<br>티켓 1장 또는 코인 ' + GACHA_COIN_COST + '으로 첫 캡슐을 열어 보세요.</p>';
  } else {
    s += '<div class="pk-recent-list">';
    for (var j = 0; j < state.gacha.history.length; j++) {
      var h = state.gacha.history[j], hm = tierMeta(h.tier);
      s += '<div class="pk-hrow"><i style="background:' + hm.color + '"></i><b style="color:' + hm.ink + '">' + hm.ko + '</b><span>' + esc(h.label) + '</span></div>';
    }
    s += '</div>';
  }
  s += '</section>';
  return s;
}

/* ================================================================ 9) 렌더 · 탭 · 열기/닫기 */
function isOpen() {
  try { return !!(doc && doc.getElementById('cplArcadePark')); } catch (e) { return false; }
}
function setSubText() {
  try {
    var sub = doc.getElementById('pkSub');
    if (sub) sub.textContent = uiTab === 'gacha' ? '캡슐 머신에서 보상을 뽑아요 — 확률 정직 공개!' : '주사위를 굴려 12칸 순환 코스를 달려요!';
  } catch (e) {}
}
function updateTabs() {
  try {
    var bd = doc.getElementById('pkTabDice'), bg = doc.getElementById('pkTabGacha');
    var pd = doc.getElementById('pkPanelDice'), pg = doc.getElementById('pkPanelGacha');
    var on = 'pk-tab is-on', off = 'pk-tab';
    if (bd) { bd.className = uiTab === 'dice' ? on : off; bd.setAttribute('aria-selected', uiTab === 'dice' ? 'true' : 'false'); }
    if (bg) { bg.className = uiTab === 'gacha' ? on : off; bg.setAttribute('aria-selected', uiTab === 'gacha' ? 'true' : 'false'); }
    if (pd) pd.className = 'pk-panel' + (uiTab === 'dice' ? ' is-on' : '');
    if (pg) pg.className = 'pk-panel' + (uiTab === 'gacha' ? ' is-on' : '');
    setSubText();
  } catch (e) {}
}
function renderDice() {
  if (!isOpen()) return false;
  try {
    var p = doc.getElementById('pkPanelDice');
    if (!p) return false;
    p.innerHTML = dicePanelHTML();
    if (shownResult) {
      var rEl = doc.getElementById('pkResult');
      if (rEl) {
        rEl.className = 'pk-result' + resultToneClass(shownResult);
        rEl.innerHTML = resultHTML(shownResult);
        rEl.hidden = false;
      }
    }
    return true;
  } catch (e) { return false; }
}
function renderGacha() {
  if (!isOpen()) return false;
  try {
    var p = doc.getElementById('pkPanelGacha');
    if (!p) return false;
    p.innerHTML = gachaPanelHTML();
    return true;
  } catch (e) { return false; }
}
function renderAll() { updateTabs(); renderDice(); renderGacha(); }
function hideResultEl() {
  try { var rEl = doc.getElementById('pkResult'); if (rEl) { rEl.hidden = true; rEl.innerHTML = ''; } } catch (e) {}
}
function setTab(tab) {
  if (tab !== 'dice' && tab !== 'gacha') return false;
  if (uiBusy) return false;
  uiTab = tab;
  renderAll();
  return true;
}

/* ---- 열기/닫기 ---- */
function onOverlayClick(e) { handleClick(e); }
function onKeyDown(e) { try { if (e && (e.key === 'Escape' || e.keyCode === 27)) close(); } catch (err) {} }
function open(tab, t) {
  if (!doc || !doc.body) return false;
  try {
    ensureDay(t);
    hookArcadeEnd();
    injectStyle();
    var existing = doc.getElementById('cplArcadePark');
    if (existing) {
      overlay = existing;
      if (!uiBusy && (tab === 'dice' || tab === 'gacha')) uiTab = tab;
      renderAll();
      return true;
    }
    if (tab === 'gacha') uiTab = 'gacha'; else if (tab === 'dice') uiTab = 'dice';
    var ov = doc.createElement('div');
    ov.id = 'cplArcadePark';
    ov.className = 'pk-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', '오락실 파크');
    ov.innerHTML =
      '<div class="pk-sheet" role="document">' +
        '<div class="pk-head">' +
          '<div class="pk-titlewrap"><h2 class="pk-title">오락실 파크</h2><p class="pk-sub" id="pkSub">주사위를 굴려 12칸 순환 코스를 달려요!</p></div>' +
          '<button type="button" class="pk-x" id="pkClose" data-pk="close" aria-label="닫기">×</button>' +
        '</div>' +
        '<div class="pk-tabs" role="tablist">' +
          '<button type="button" class="pk-tab is-on" role="tab" id="pkTabDice" data-pk="tab" data-tab="dice" aria-selected="true">' + imgTag(ASSET.arcade) + '<span>주사위 보드</span></button>' +
          '<button type="button" class="pk-tab" role="tab" id="pkTabGacha" data-pk="tab" data-tab="gacha" aria-selected="false">' + imgTag(ASSET.egg) + '<span>캡슐 뽑기</span></button>' +
        '</div>' +
        '<div class="pk-body" id="pkBody">' +
          '<div class="pk-panel" id="pkPanelDice" role="tabpanel"></div>' +
          '<div class="pk-panel" id="pkPanelGacha" role="tabpanel"></div>' +
        '</div>' +
      '</div>';
    doc.body.appendChild(ov);
    overlay = ov;
    ov.addEventListener('click', onOverlayClick);
    if (doc.addEventListener) doc.addEventListener('keydown', onKeyDown);
    renderAll();
    return true;
  } catch (e) {
    try { close(); } catch (er) {}
    return false;
  }
}
function close() {
  try { if (uiMode === 'gacha' && gachaAnimRes && !lastReveal) lastReveal = gachaAnimRes; } catch (e) {}
  clearTimers();
  uiBusy = false; animLock = false; uiMode = null; goldenOpen = false; shownResult = null; gachaPhase = null;
  try { if (doc && doc.removeEventListener) doc.removeEventListener('keydown', onKeyDown); } catch (e) {}
  try {
    var el = overlay;
    if (!el || !el.parentNode) el = doc && doc.getElementById('cplArcadePark');
    if (el && el.parentNode) el.parentNode.removeChild(el);
  } catch (e) {}
  overlay = null;
  return true;
}
function refresh() { if (!isOpen()) return false; return (renderDice() && renderGacha()); }

/* ================================================================ 10) 이벤트 핸들러 */
function upTo(node, test) {
  var n = node, guard = 0;
  while (n && n !== doc && guard++ < 40) {
    if (n.nodeType === 1 && test(n)) return n;
    n = n.parentNode;
  }
  return null;
}
function handleClick(e) {
  try {
    var t = e && e.target;
    if (!t) return;
    if (t === overlay || (t.id === 'cplArcadePark')) { close(); return; }
    var a = upTo(t, function (n) { return n.hasAttribute && n.hasAttribute('data-pk'); });
    if (!a) return;
    var act = a.getAttribute('data-pk');
    if (act === 'close') { close(); return; }
    if (act === 'tab') { setTab(a.getAttribute('data-tab')); return; }
    if (act === 'roll') { onRollClick(); return; }
    if (act === 'golden') { onGoldenClick(); return; }
    if (act === 'gold-pick') { onGoldPick(+a.getAttribute('data-val')); return; }
    if (act === 'buy-dice') { onBuyDiceClick(); return; }
    if (act === 'result-ok') { shownResult = null; renderDice(); return; }
    if (act === 'pull') { onPullClick(a.getAttribute('data-pay')); return; }
    if (act === 'skip') { skipGachaAnim(); return; }
  } catch (err) {}
}
function failToast(res) {
  var r = res && res.reason;
  if (r === 'no-dice') return '주사위가 없어요! 미니게임 1판을 클리어하거나 코인으로 충전해요.';
  if (r === 'no-golden') return '황금 주사위가 없어요! 보드 8번 칸이나 찬스에서 얻어요.';
  if (r === 'coins') return '코인이 부족해요!';
  if (r === 'tickets') return '뽑기 티켓이 부족해요! 보드 7번 칸(황금 뽑기 티켓)에서 모아요.';
  if (r === 'daily-cap') return '오늘 한도를 다 채웠어요! 내일 자정에 다시 열려요.';
  if (r === 'dice-full') return '주사위가 가득 찼어요! (최대 ' + DICE_STOCK_CAP + '개)';
  if (r === 'busy') return '';
  return '지금은 할 수 없어요!';
}
function handleFail(res) {
  if (!res || res.reason === 'busy') return;
  sfx('err'); haptic('dodge');
  toast(failToast(res), 'warn');
}

/* ---- 주사위 굴리기 (코어 → 애니메이션 → 결과 팝) ---- */
function onRollClick() {
  if (uiBusy) return;
  if (state.dice <= 0) { handleFail({ reason: 'no-dice' }); return; }
  shownResult = null; goldenOpen = false;
  hideResultEl();
  var res = rollDice();
  if (!res.ok) { handleFail(res); renderDice(); return; }
  lastDieFace = res.value;
  startDiceAnim(res);
}
function onGoldenClick() {
  if (uiBusy) return;
  if (state.goldenDice <= 0) { handleFail({ reason: 'no-golden' }); return; }
  goldenOpen = !goldenOpen;
  sfx('select');
  renderDice();
}
function onGoldPick(val) {
  if (uiBusy) return;
  if (!(val >= 1 && val <= 6)) return;
  shownResult = null; goldenOpen = false;
  hideResultEl();
  var res = rollGolden(val);
  if (!res.ok) { handleFail(res); renderDice(); return; }
  lastDieFace = val;
  startDiceAnim(res);
}
function onBuyDiceClick() {
  if (uiBusy) return;
  var res = buyDice();
  if (!res.ok) { handleFail(res); return; }
  sfx('coin'); haptic('loot'); toast('주사위 +1 충전 완료!', 'good');
  renderDice(); renderGacha();
}

/* ---- 주사위 애니메이션 ---- */
function announceResult(res) {
  var ld = res.landing;
  try {
    if (ld.tone === 'bad') { haptic('dodge'); sfx('err'); popText(ld.popText || '함정!', ld.popSub, 'boom'); }
    else if (ld.tone === 'blocked') { haptic('tap'); sfx('select'); popText('방패!', ld.popSub || '함정 방어', 'dodge'); }
    else if (ld.tile.kind === 'jackpot') { haptic('victory'); sfx('casinoWin', 3); popText(ld.popText || '잭팟!!', ld.popSub, 'crit'); }
    else if (ld.tile.kind === 'chance') { haptic('loot'); sfx('chime'); popText(ld.popText || '찬스!', ld.popSub, 'combo'); }
    else { haptic('loot'); sfx('coin'); popText(ld.popText || '획득!', ld.popSub, ld.popKind || 'crit'); }
  } catch (e) {}
}
function finishDiceAnim(res) {
  clearTimers();
  uiBusy = false; animLock = false; uiMode = null;
  shownResult = res;
  renderDice();
  renderGacha();
  announceResult(res);
}
function spawnSparksAt(vx, vy, n, palette) {
  try {
    if (!doc) return;
    var board = doc.getElementById('pkBoard'); if (!board) return;
    var layer = doc.createElement('span');
    layer.className = 'pk-sparks';
    layer.style.left = pctPx(vx, VB_W) + '%';
    layer.style.top = pctPx(vy, VB_H) + '%';
    var pal = palette || ['#FFE066', '#FFFFFF', '#7FE3C4', '#FFB703'];
    for (var i = 0; i < n; i++) {
      var ang = (Math.PI * 2 * i / n) + (Math.random() * 0.5);
      var dist = 17 + Math.random() * 15;
      var sp = doc.createElement('i');
      sp.className = 'pk-spark';
      sp.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'px');
      sp.style.setProperty('--dy', (Math.sin(ang) * dist - 6).toFixed(1) + 'px');
      sp.style.setProperty('--sr', Math.round(120 + Math.random() * 240) + 'deg');
      sp.style.setProperty('--sc', pal[i % pal.length]);
      layer.appendChild(sp);
    }
    board.appendChild(layer);
    addTimer(function () { try { if (layer.parentNode) layer.parentNode.removeChild(layer); } catch (e) {} }, 620);
  } catch (e) {}
}
function boardPopAt(vx, vy, text) {
  try {
    if (!doc || !text) return;
    var board = doc.getElementById('pkBoard'); if (!board) return;
    var pop = doc.createElement('span');
    pop.className = 'pk-hop-pop';
    pop.textContent = String(text);
    pop.style.left = pctPx(vx, VB_W) + '%';
    pop.style.top = (pctPx(vy, VB_H) - 4) + '%';
    board.appendChild(pop);
    addTimer(function () { try { if (pop.parentNode) pop.parentNode.removeChild(pop); } catch (e) {} }, 780);
  } catch (e) {}
}
/* v170: 보드 상단 단계 배지 — 굴리기 → N칸 이동 → 짜잔! 맥락 안내 */
function setBoardStep(text, tone) {
  try {
    var el = doc.getElementById('pkStep'); if (!el) return;
    if (!text) { el.hidden = true; el.textContent = ''; el.className = 'pk-board-step'; return; }
    el.hidden = false;
    el.textContent = String(text);
    el.className = 'pk-board-step' + (tone ? ' is-' + tone : '');
  } catch (e) {}
}
/* 진짜 3D 정육면체 주사위 던지기 — 포물선 상승 → 3축 회전 → 2회 바운스 → 결과 눈 안착 + 착지 스파크 + 보드 미세 셰이크 */
function startDiceAnim(res) {
  if (!canAnimate()) { finishDiceAnim(res); return; }
  clearTimers();
  uiBusy = true; animLock = true; uiMode = 'dice';
  lastDieGold = !!res.golden;
  renderDice();
  setBoardStep('주사위를 굴려요…', 'roll');
  sfx('roll'); haptic('tap');
  var cube = null, d3 = null, shadow = null, board = null;
  try {
    cube = doc.getElementById('pkCube');
    d3 = doc.getElementById('pkDie3d');
    shadow = doc.getElementById('pkDieShadow');
    board = doc.getElementById('pkBoard');
  } catch (e) {}
  if (!cube || !d3 || !root.requestAnimationFrame) { addTimer(function () { hopStart(res); }, 120); return; }
  var fin = CUBE_FINAL[res.value] || CUBE_FINAL[1];
  var turnX = 1 + Math.floor(Math.random() * 2), turnY = 1 + Math.floor(Math.random() * 2);
  var rxF = fin[0] + CUBE_TILT[0] + 360 * turnX, ryF = fin[1] + CUBE_TILT[1] + 360 * turnY;
  var rx = rxF - 360 * (turnX + 1), ry = ryF - 360 * (turnY + 1);
  var rz0 = (Math.random() < 0.5 ? -1 : 1) * (360 + Math.floor(Math.random() * 2) * 360);
  var FLY = 520, B1 = 150, B2 = 110, SET = 70;
  var H = 78, H1 = 24, H2 = 9;
  var t0 = null, bounced = 0, finished = false;
  var raf = root.requestAnimationFrame;
  var palette = res.golden ? ['#FFE066', '#FFF6C9', '#FFB703', '#FFFFFF'] : ['#FFE066', '#FFFFFF', '#7FE3C4', '#FFB703'];
  function ease(p) { return 1 - Math.pow(1 - p, 3); }
  function sparks(n) {
    try {
      var layer = doc.getElementById('pkSparks'); if (!layer) return;
      layer.innerHTML = '';
      for (var i = 0; i < n; i++) {
        var ang = Math.PI + (Math.PI * i / Math.max(1, n - 1));
        var dist = 20 + Math.random() * 14;
        var sp = doc.createElement('i');
        sp.className = 'pk-spark';
        sp.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'px');
        sp.style.setProperty('--dy', (Math.sin(ang) * dist * 0.7).toFixed(1) + 'px');
        sp.style.setProperty('--sr', Math.round(120 + Math.random() * 240) + 'deg');
        sp.style.setProperty('--sc', palette[i % palette.length]);
        layer.appendChild(sp);
      }
      addTimer(function () { try { layer.innerHTML = ''; } catch (e) {} }, 600);
    } catch (e) {}
  }
  function bump() {
    try { if (board) { board.classList.remove('is-shake'); void board.offsetWidth; board.classList.add('is-shake'); } } catch (e) {}
  }
  function done() {
    if (finished) return;
    finished = true;
    try {
      cube.style.transform = 'rotateX(' + (fin[0] + CUBE_TILT[0]) + 'deg) rotateY(' + (fin[1] + CUBE_TILT[1]) + 'deg)';
      d3.style.transform = 'translate(0px,0px) scale(1,1)';
      if (shadow) { shadow.style.transform = 'scale(1)'; shadow.style.opacity = '1'; }
    } catch (e) {}
    addTimer(function () { hopStart(res); }, 80);
  }
  function frame(ts) {
    if (finished) return;
    if (!t0) t0 = ts;
    var el = ts - t0, p, y, sc = 1;
    if (el < FLY) {
      p = el / FLY;
      y = -H * 4 * p * (1 - p);
      sc = 0.62 + 0.38 * Math.min(1, p * 2.4);
      var e = ease(p);
      cube.style.transform = 'rotateZ(' + (rz0 * (1 - e)).toFixed(1) + 'deg) rotateX(' + (rx + (rxF - rx) * e).toFixed(1) + 'deg) rotateY(' + (ry + (ryF - ry) * e).toFixed(1) + 'deg)';
      d3.style.transform = 'translate(0px,' + y.toFixed(1) + 'px) scale(' + sc.toFixed(3) + ')';
      if (shadow) {
        var k = Math.min(1, -y / H);
        shadow.style.transform = 'scale(' + (1 - 0.42 * k).toFixed(3) + ',1)';
        shadow.style.opacity = (1 - 0.5 * k).toFixed(2);
      }
    } else if (el < FLY + B1) {
      if (bounced === 0) { bounced = 1; bump(); sparks(6); sfx('step'); haptic('tap'); }
      p = (el - FLY) / B1;
      y = -H1 * 4 * p * (1 - p);
      cube.style.transform = 'rotateX(' + rxF + 'deg) rotateY(' + ryF + 'deg) rotateZ(' + (10 * (1 - p) * Math.sin(p * Math.PI)).toFixed(1) + 'deg)';
      d3.style.transform = 'translate(0px,' + y.toFixed(1) + 'px) scale(1)';
    } else if (el < FLY + B1 + B2) {
      if (bounced === 1) { bounced = 2; bump(); sparks(4); }
      p = (el - FLY - B1) / B2;
      y = -H2 * 4 * p * (1 - p);
      cube.style.transform = 'rotateX(' + rxF + 'deg) rotateY(' + ryF + 'deg) rotateZ(' + (5 * (1 - p) * Math.sin(p * Math.PI)).toFixed(1) + 'deg)';
      d3.style.transform = 'translate(0px,' + y.toFixed(1) + 'px) scale(1)';
    } else if (el < FLY + B1 + B2 + SET) {
      p = (el - FLY - B1 - B2) / SET;
      var sq = 1 - 0.12 * Math.sin(p * Math.PI);
      cube.style.transform = 'rotateX(' + rxF + 'deg) rotateY(' + ryF + 'deg) rotateZ(0deg)';
      d3.style.transform = 'translate(0px,0px) scale(' + (2 - sq).toFixed(3) + ',' + sq.toFixed(3) + ')';
    } else { done(); return; }
    rafId = raf(frame);
  }
  rafId = raf(frame);
}
function hopQueue(res) {
  var q = [];
  for (var i = 0; i < res.path.length; i++) q.push(res.path[i]);
  if (res.landing && res.landing.movedBack > 0) {
    var b = res.dest;
    for (var k = 1; k <= res.landing.movedBack; k++) q.push(((b - k) % BOARD_SIZE + BOARD_SIZE) % BOARD_SIZE);
  }
  return q;
}
function hopStart(res) {
  var board = null, token = null;
  try { board = doc.getElementById('pkBoard'); token = doc.getElementById('pkToken'); } catch (e) {}
  if (!board || !token || !root.requestAnimationFrame) { finishDiceAnim(res); return; }
  try { token.classList.remove('is-idle'); token.style.animation = 'none'; } catch (e) {}
  var q = hopQueue(res);
  var idx = 0;
  var prev = res.from;
  var DUR = 165;
  setBoardStep('주사위 ' + res.value + '! ' + q.length + '칸 이동', 'roll');
  var raf = root.requestAnimationFrame;
  function markCur(nodeIdx) {
    try {
      var all = board.querySelectorAll('.pk-node');
      for (var i = 0; i < all.length; i++) all[i].classList.remove('is-cur');
      var n = board.querySelector('[data-node="' + nodeIdx + '"]');
      if (n) n.classList.add('is-cur');
    } catch (e) {}
  }
  function hopTo(toIdx, done) {
    var a = NODE_POS[prev], b = NODE_POS[toIdx];
    var start = 0;
    function frame(ts) {
      if (!start) start = ts;
      var t = Math.min(1, (ts - start) / DUR);
      var x = a.x + (b.x - a.x) * t;
      var y = a.y + (b.y - a.y) * t;
      var arc = Math.sin(Math.PI * t) * 15;
      var sc = 1 + Math.sin(Math.PI * t) * 0.10;
      try {
        token.style.left = pctPx(x, VB_W) + '%';
        token.style.top = pctPx(y, VB_H) + '%';
        token.style.marginTop = (-arc).toFixed(1) + 'px';
        token.style.transform = 'translate(-50%,-50%) scale(' + sc.toFixed(3) + ')';
      } catch (e) {}
      if (t < 1) { rafId = raf(frame); }
      else {
        try { token.style.marginTop = '0px'; token.style.transform = 'translate(-50%,-50%)'; } catch (e) {}
        prev = toIdx;
        done();
      }
    }
    rafId = raf(frame);
  }
  function next() {
    if (idx >= q.length) {
      try {
        var last = board.querySelector('[data-node="' + state.pos + '"]');
        if (last) { last.classList.remove('is-land'); void last.offsetWidth; last.classList.add('is-land'); }
      } catch (e) {}
      try { token.classList.add('is-idle'); } catch (e) {}
      /* 도착 팝(+코인 등) + 스파크 — v170: 착지 칸 빛 반짝 + "짜잔!" 단계 배지 + 반짝 효과음 */
      try {
        var ld = res.landing || {};
        var goodTone = ld.tone !== 'bad' && ld.tone !== 'blocked';
        var pop = ld.popText || (ld.lines && ld.lines[0]) || (ld.tile && ld.tile.name) || '';
        setBoardStep(goodTone ? ('짜잔! ' + (ld.tileNo || (state.pos + 1)) + '번 칸') : (ld.tone === 'blocked' ? '방패로 막았어요!' : '앗! 함정!'), goodTone ? 'tada' : 'bad');
        boardPopAt(NODE_POS[state.pos].x, NODE_POS[state.pos].y, pop);
        spawnSparksAt(NODE_POS[state.pos].x, NODE_POS[state.pos].y, 8);
        if (goodTone) {
          spawnSparksAt(NODE_POS[state.pos].x, NODE_POS[state.pos].y, 6, ['#FFE27A', '#FFF6C9', '#FFC94D']);
          sfx('chime');
        }
      } catch (e) {}
      addTimer(function () { finishDiceAnim(res); }, 420);
      return;
    }
    var to = q[idx++];
    hopTo(to, function () {
      markCur(to);
      setBoardStep((idx) + ' / ' + q.length + '칸 · ' + (to + 1) + '번 칸!', 'roll');
      sfx('step'); haptic('tap');
      addTimer(next, 55);
    });
  }
  hopNextFrame();
  function hopNextFrame() { next(); }
}

/* ---- 캡슐 뽑기 (코어 → 애니메이션 → 빵! 공개) ---- */
function capColorsFor(tier) {
  var fixed = CAP_BY_TIER[tier];
  if (fixed) return fixed;
  return CAP_COLORS[Math.floor(rand() * CAP_COLORS.length) % CAP_COLORS.length];
}
function onPullClick(pay) {
  if (uiBusy) return;
  var res = pullGacha(pay === 'coin' ? 'coin' : 'ticket');
  if (!res.ok) { handleFail(res); renderGacha(); return; }
  startGachaAnim(res);
}
function announceGacha(res) {
  gachaAnnounced = true;
  try {
    sfx('chime');
    if (res.tier === 'legend') { haptic('victory'); sfx('casinoWin', 3); popText('전설!', shortLabel(res), 'crit'); }
    else if (res.tier === 'epic') { haptic('victory'); sfx('fever'); popText('영웅!', shortLabel(res), 'levelup'); }
    else if (res.tier === 'rare') { haptic('loot'); sfx('chime'); }
    else { haptic('loot'); sfx('pop'); }
  } catch (e) {}
}
function finishGachaAnim(res) {
  clearTimers();
  uiBusy = false; animLock = false; uiMode = null; gachaPhase = null;
  lastReveal = res;
  renderGacha();
  renderDice();
}
/* 캡슐 3단계 개봉 — ① 레버 회전·돔 캡슐 뒤섞임 → ② 등급색 캡슐이 슈트로 굴러 나와 확대 → ③ 반갈라짐 + 빛기둥·파편 폭죽 + 보상 팝 */
function startGachaAnim(res) {
  if (!canAnimate()) {
    lastReveal = res; uiBusy = false; animLock = false; uiMode = null; gachaPhase = null;
    renderGacha(); renderDice();
    announceGacha(res);
    return;
  }
  clearTimers();
  uiBusy = true; animLock = true; uiMode = 'gacha';
  gachaOpenState = false; gachaPhase = 'shuffle'; gachaAnnounced = false;
  gachaAnimRes = res;
  gachaAnimColor = capColorsFor(res.tier);
  lastReveal = null;
  renderGacha();
  sfx('casinoSpin'); haptic('tap');
  addTimer(function () {
    if (!uiBusy || uiMode !== 'gacha') return;
    gachaPhase = 'out';
    try {
      var cap = doc.getElementById('pkCap');
      if (cap) { cap.classList.remove('pk-cap-wait'); cap.classList.add('pk-cap-roll'); }
      var dome = doc.getElementById('pkDome'); if (dome) dome.classList.remove('is-shuffle');
      var mach = doc.getElementById('pkMachine'); if (mach) mach.classList.remove('is-shake');
    } catch (e) {}
    sfx('pop');
  }, 640);
  addTimer(function () {
    if (!uiBusy || uiMode !== 'gacha') return;
    gachaPhase = 'open'; gachaOpenState = true;
    try {
      var cap2 = doc.getElementById('pkCap'); if (cap2) cap2.classList.add('is-open');
      var stage = doc.getElementById('pkStage');
      if (stage) {
        var cc = gachaAnimColor || CAP_COLORS[0];
        var fxc = tierGlow(res.tier);
        /* v172 (44605): 등급별 빛 폭발 컬러 — 스테이지 is-fx-<tier> 클래스가 pk-flash 색을 결정 (일반 실버 · 희귀 블루 · 영웅 퍼플 · 전설 골드 무지개) */
        stage.className = 'pk-capsule-stage is-fx-' + res.tier;
        var fx = '<i class="pk-flash"></i><i class="pk-beam" style="--bc:' + fxc + ';"></i>';
        for (var i = 0; i < 10; i++) {
          var ang = (Math.PI * 2 * i / 10) + 0.2;
          var dist = 30 + (i % 3) * 10;
          fx += '<i class="pk-shard" style="--dx:' + (Math.cos(ang) * dist).toFixed(1) + 'px;--dy:' + (Math.sin(ang) * dist - 8).toFixed(1) + 'px;--sr:' + (120 + i * 40) + 'deg;--sc:' + (i % 2 ? fxc : '#FFFFFF') + ';animation-delay:' + (i * 0.012).toFixed(3) + 's;"></i>';
        }
        stage.insertAdjacentHTML('beforeend', fx + revealHTML(res));
      }
    } catch (e) {}
    try {
      sfx('chime');
      if (res.tier === 'legend') { haptic('victory'); sfx('casinoWin', 3); popText('전설!', shortLabel(res), 'crit'); }
      else if (res.tier === 'epic') { haptic('victory'); sfx('fever'); popText('영웅!', shortLabel(res), 'levelup'); }
      else if (res.tier === 'rare') { haptic('loot'); sfx('chime'); }
      else { haptic('loot'); sfx('pop'); }
    } catch (e) {}
    gachaAnnounced = true;
  }, 1210);
  addTimer(function () { if (uiBusy && uiMode === 'gacha') finishGachaAnim(res); }, 1850);
}
function skipGachaAnim() {
  if (!uiBusy || uiMode !== 'gacha' || !gachaAnimRes) return false;
  var res = gachaAnimRes;
  clearTimers();
  if (!gachaAnnounced) announceGacha(res);
  finishGachaAnim(res);
  return true;
}

/* ================================================================ 10-B) 미니게임 클리어 자동 훅 (W.onArcadeEnd 안전 래핑) */
var arcadeEndHooked = false;
function hookArcadeEnd() {
  if (arcadeEndHooked) return false;
  try {
    var C = root.CPL;
    if (!C || !C.W || typeof C.W.onArcadeEnd !== 'function') return false;
    var prev = C.W.onArcadeEnd;
    C.W.onArcadeEnd = function (game, res) {
      try { if (res && res.win) onMinigameClear(); } catch (e) {}
      return prev.apply(this, arguments);
    };
    arcadeEndHooked = true;
    return true;
  } catch (e) { return false; }
}
function tryHookArcadeEndLazy() {
  if (hookArcadeEnd()) return;
  try {
    if (doc && doc.addEventListener) doc.addEventListener('DOMContentLoaded', function () { try { hookArcadeEnd(); } catch (e) {} });
    if (root.addEventListener) {
      root.addEventListener('load', function () { try { hookArcadeEnd(); } catch (e) {} });
      root.addEventListener('cpl:ready', function () { try { hookArcadeEnd(); } catch (e) {} });
    }
  } catch (e) {}
}
tryHookArcadeEndLazy();

/* ================================================================ 11) 공개 API (window.CPL_PARK) */
function snapshot() {
  ensureDay();
  return {
    version: VERSION, schema: SCHEMA, day: state.day,
    dice: state.dice, pos: state.pos, tileNo: state.pos + 1, laps: state.laps, rolls: state.rolls,
    goldenDice: state.goldenDice, shields: state.shields, doubleCards: state.doubleCards,
    bonusToday: state.bonusToday, bonusCap: MINIGAME_DICE_DAILY_CAP,
    boughtToday: state.boughtToday, buyCap: DICE_BUY_DAILY_CAP,
    trapsHit: state.trapsHit, trapsBlocked: state.trapsBlocked, pulls: state.pulls,
    best: state.gacha.best, history: state.gacha.history.slice(), log: state.log.slice(),
    wallet: walletSnapshot(),
    open: isOpen(), tab: uiTab, busy: uiBusy
  };
}
function resetAll(t) {
  try { close(); } catch (e) {}
  try { if (root.localStorage) root.localStorage.removeItem(STORE_KEY); } catch (e) {}
  memStore = null;
  state = defaultState(t == null ? clock() : toMs(t));
  save();
  return snapshot();
}

var api = {
  __installed: true,
  VERSION: VERSION,
  SCHEMA: SCHEMA,
  STORE_KEY: STORE_KEY,
  BOARD_SIZE: BOARD_SIZE,
  TILES: TILES,
  NODE_POS: NODE_POS,
  CHANCE_TABLE: CHANCE_TABLE,
  GACHA_RATES: GACHA_RATES,
  GACHA_POOLS: GACHA_POOLS,
  GACHA_ICONS: GACHA_ICON,     /* v172 (44605): 보상 id → 실제 획득 아이콘 1:1 */
  tierGlow: tierGlow,          /* v172 (44605): 등급별 빛 폭발 컬러 */
  ITEMS: { goldenDice: '황금 주사위', shields: '함정 방패', doubleCards: '2배 카드' },
  BALANCE: {
    DAILY_DICE: DAILY_DICE, DICE_STOCK_CAP: DICE_STOCK_CAP,
    MINIGAME_DICE_PER_CLEAR: MINIGAME_DICE_PER_CLEAR, MINIGAME_DICE_DAILY_CAP: MINIGAME_DICE_DAILY_CAP,
    DICE_BUY_COST: DICE_BUY_COST, DICE_BUY_DAILY_CAP: DICE_BUY_DAILY_CAP,
    ITEM_CAP: ITEM_CAP, LAP_BONUS_COINS: LAP_BONUS_COINS,
    GACHA_TICKET_COST: GACHA_TICKET_COST, GACHA_COIN_COST: GACHA_COIN_COST
  },

  /* UI */
  open: open, close: close, isOpen: isOpen, setTab: setTab, refresh: refresh, activeTab: function () { return uiTab; },

  /* 주사위 보드 */
  rollDice: rollDice, rollGolden: rollGolden, buyDice: buyDice, onMinigameClear: onMinigameClear,

  /* 캡슐 뽑기 */
  pullGacha: pullGacha, skipGachaAnim: skipGachaAnim,

  /* 상태 · 지갑 */
  snapshot: snapshot, state: snapshot, wallet: walletSnapshot,
  tileAt: function (idx) { return TILES[((Math.floor(+idx) || 0) % BOARD_SIZE + BOARD_SIZE) % BOARD_SIZE]; },
  dateKey: dateKey,

  /* 초기화 */
  reset: resetAll,

  /* 테스트 · 복구 훅 */
  _now: clock,
  _setClock: function (fn) { clockFn = (typeof fn === 'function') ? fn : null; return true; },
  _setRng: function (fn) { rngFn = (typeof fn === 'function') ? fn : null; return true; },
  _reset: resetAll,
  _restore: function () { return restore(); },
  _restoreInfo: function () { return { fresh: restoreInfo.fresh, recovered: restoreInfo.recovered }; },
  _inspect: function () { return state; },
  _lastRoll: function () { return lastRoll; }
};

root.CPL_PARK = api;

/* 자동 일일 체크 (가벼운 훅) + 미니게임 클리어 훅 + 가시성 복귀 시 날짜 갱신 */
try { ensureDay(clock()); } catch (e) {}
try { hookArcadeEnd(); } catch (e) {}
try {
  if (doc && doc.addEventListener) {
    doc.addEventListener('visibilitychange', function () { try { if (!doc.hidden) ensureDay(clock()); } catch (e) {} });
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));

;
