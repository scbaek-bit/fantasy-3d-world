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
  var CSS_HREF = 'style-v168-aqua-roblox.css?v=173';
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
  function CHIPS_ICON(n) { return CHIBI + n + '.png?v=173'; }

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
