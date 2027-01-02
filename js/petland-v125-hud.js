/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) ?v=169 — HUD 아이콘 매칭 · 오락실 허브 스크롤 보정
   1) #btnSkill — 실제 장착 스킬(V105.equipped)의 아이콘을 그대로 반영 (나무 방패/엉뚱한 아이콘 0)
   2) 결투장 — 공격=펫 발바닥(paw), 기술=현재 펫 속성 기술(불꽃·물결·나뭇잎·번개·바위), 돌진=javelin, 회피=armored_boots
   3) 오락실 허브 — 카드를 펼쳤을 때 설명·천장 문구가 잘리지 않게 스크롤을 맞춘다 (상단 sticky 행은 유지) */
window.CPL = window.CPL || {};
(function () {
  'use strict';
  var D = window.CPL.D || {};
  var BASE = 'assets/icons/chibi/128/';
  var V = '?v=169';
  function url(id) { return 'url("' + BASE + id + '.png' + V + '")'; }
  function src(id) { return BASE + id + '.png' + V; }

  /* ---------------- 1) 본게임 스킬 버튼 = 장착 스킬 아이콘 ---------------- */
  var lastKey = '';
  /* v142(#63539): D.SKILL_ICON.knight = 'barrier_shield' 는 이름과 달리 파란 구슬 PNG — 옆 퀵슬롯 수호 부적(같은 파일)과 똑같이 보여
     기사 스킬 '방패 강타' 가 MP 구슬로 오인됐다. 기사 스킬은 실제 기사 방패 아이콘 kite_shield 로 1:1 매칭.
     v134-weapons3d.js 는 다른 병렬 작업과 충돌을 피해 무접촉 — 로드 후 런타임으로 맵을 고정한다. */
  function patchSkillIconMap() {
    try {
      var d = window.CPL.D; if (!d || !d.SKILL_ICON) return false;
      if (d.SKILL_ICON.knight !== 'kite_shield') { d.SKILL_ICON.knight = 'kite_shield'; lastKey = ''; return true; }
    } catch (e) {}
    return false;
  }
  function syncSkillBtn(force) {
    try {
      patchSkillIconMap();
      var btn = document.getElementById('btnSkill'); if (!btn) return;
      var g = (window.CPL.D && window.CPL.D.game) || {}; var h = g.hero || {};
      var cls = h.cls || 'knight';
      var art = (window.CPL.D.COMBAT_ART && window.CPL.D.COMBAT_ART[cls]) || {};
      var iconId = '';
      var V5 = window.CPL.V105;
      try { if (V5 && V5.equipped) { var sk = V5.equipped(cls); if (sk && sk.icon) iconId = String(sk.icon).replace(/^.*\/([a-z0-9_]+)\.png.*$/i, '$1'); } } catch (e) {}
      if (!iconId && art.skill) iconId = String(art.skill).replace(/^.*\/([a-z0-9_]+)\.png.*$/i, '$1');
      if (!iconId) iconId = 'fire_staff';
      var key = cls + '|' + iconId;
      if (!force && key === lastKey) return;
      lastKey = key;
      if (btn.dataset.art !== cls) btn.dataset.art = cls;
      btn.style.setProperty('--v125-skill-icon', url(iconId));
      var img = document.getElementById('hudSkillArt');
      if (img) img.src = src(iconId);
    } catch (e) {}
  }
  try {
    var V5o = window.CPL.V105;
    if (V5o && typeof V5o.equipSkill === 'function' && !V5o._v125e) {
      var _eq = V5o.equipSkill;
      V5o.equipSkill = function () { var r = _eq.apply(this, arguments); lastKey = ''; try { syncSkillBtn(true); } catch (e) {} return r; };
      V5o._v125e = 1;
    }
  } catch (e) {}

  /* ---------------- 2) 결투장 버튼 = 액션 의미 그대로 ---------------- */
  var ARCH_SKILL = { fire: 'fire_staff', water: 'ice_wand', leaf: 'boomerang', electric: 'lightning_rod', rock: 'warhammer' };
  function leadArch() {
    try {
      var d = window.CPL.D; var pet = d.leader && d.leader();
      if (!pet || !pet.key) return 'rock';
      if (window.CPL.W && window.CPL.W.petArchetype) return window.CPL.W.petArchetype(pet.key) || 'rock';
      var el = d.PETS && d.PETS[pet.key] && d.PETS[pet.key].elem;
      return el === 'fire' ? 'fire' : el === 'moon' ? 'water' : el === 'gold' ? 'electric' : 'leaf';
    } catch (e) { return 'rock'; }
  }
  var lastArch = '';
  function syncArenaIcons(force) {
    try {
      var aUI = document.getElementById('arenaUI'); if (!aUI) return;
      if (!force && aUI.getAttribute('aria-hidden') === 'true' && !aUI.classList.contains('open')) return;
      var atk = document.querySelector('#arenaAttack img.i3d');
      if (atk && !/paw\.png/.test(atk.getAttribute('src') || '')) atk.src = src('paw');
      var arch = leadArch();
      if (!force && arch === lastArch) return;
      lastArch = arch;
      var sk = document.querySelector('#arenaSkill img.i3d');
      if (sk) sk.src = src(ARCH_SKILL[arch] || 'warhammer');
      var sw = document.querySelector('#arenaSwap img.i3d');
      if (sw && !/egg\.png/.test(sw.getAttribute('src') || '')) sw.src = src('egg');
    } catch (e) {}
  }
  try {
    var Wo = window.CPL.W;
    if (Wo && typeof Wo.arenaAttack === 'function' && !Wo._v125a) {
      var _aa = Wo.arenaAttack; Wo.arenaAttack = function () { try { syncArenaIcons(true); } catch (e) {} return _aa.apply(this, arguments); };
      Wo._v125a = 1;
    }
  } catch (e) {}

  /* ---------------- 3) 오락실 허브 — 펼친 카드가 잘리지 않게 스크롤 ---------------- */
  function revealCard() {
    try {
      var body = document.getElementById('arcadeBody'); if (!body) return;
      var card = body.querySelector('.arc-card.v98-row.open'); if (!card) return;
      var br = body.getBoundingClientRect(); var cr = card.getBoundingClientRect();
      var gap = 10;
      if (cr.bottom > br.bottom - gap) {
        var row = body.querySelector('.v98-toprow');
        var stickBottom = row ? row.getBoundingClientRect().bottom : br.top;
        /* v160(#67981): 펼친 카드가 남은 화면보다 길면 헤드를 고정 탭 바 바로 아래(2px 겹침)에 맞춘다 —
           직전 카드 꼬리가 고정 바 밑으로 살짝 비치는 23px 틈 0 */
        var maxUp = Math.max(0, cr.top - stickBottom);
        var need = cr.bottom - br.bottom + gap;
        var up = Math.min(need, maxUp);
        if (need >= maxUp && maxUp > 0) up = maxUp + 2;
        body.scrollTop = Math.round(body.scrollTop + up);
      }
    } catch (e) {}
  }
  try {
    document.addEventListener('click', function (ev) {
      var t = ev.target && ev.target.closest ? ev.target.closest('#arcadeBody .v98-row') : null;
      if (!t) return;
      /* v160: 펼침 transition(.24s)이 느린 기기에서도 끝난 뒤 한 번 더 맞춤(멱등 · 이미 맞으면 0 이동) */
      setTimeout(function () { revealCard(); setTimeout(revealCard, 420); }, 320);
    }, false);
  } catch (e) {}

  /* ---------------- 4) v142 통합 보정 — HUD 열 아래로 필드 토스트 밀기 ----------------
     펼친 카드(.v9-tl-col) 높이는 뷰포트마다 달라(360×640 261.5px · 390×844 241px) 실측으로 --v142-toast-top 을 정한다.
     레이드 배너(#fieldRaidBanner.on)가 보이면 그 아래로도 내린다.
     v149(#44059): chips-collapsed(기본값)일 때는 이 계산을 건너뛰어 CSS 고정값 162px 에 머물렀고,
       돌발 레이드 배너(top 196px · 높이 33px)가 토스트 위에 정면으로 겹쳤다.
       → 접힘 상태도 hudTL/hudTR bottom + 12px(= 162px) 로 계산하고, 배너가 보이면 배너 아래(팝 scale 1.06 여유 포함 ≥8px)로 내린다. */
  var lastToastTop = '';
  function placeFieldToast() {
    try {
      var body = document.body;
      if (!body || !body.classList.contains('mode-field')) return;
      var collapsed = body.classList.contains('chips-collapsed');
      var top = 0;
      if (!collapsed) {
        var col = document.querySelector('#hudTL .v9-tl-col'); if (!col) return;
        var cb = col.getBoundingClientRect(); if (!(cb.height > 1)) return;
        top = Math.round(cb.bottom) + 8;
      } else {
        var hb = 0;
        ['hudTL', 'hudTR'].forEach(function (id) {
          var n = document.getElementById(id); if (!n) return;
          var cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') return;
          var b = n.getBoundingClientRect(); if (b && b.height > 1) hb = Math.max(hb, Math.round(b.bottom));
        });
        if (!(hb > 0)) return;
        top = hb + 12;
      }
      var bn = document.getElementById('fieldRaidBanner');
      if (bn && bn.classList && bn.classList.contains('on')) {
        var rb = bn.getBoundingClientRect();
        /* .on.spawn 팝(frbPop: scale 1→1.06)로 아래쪽이 ~1px 더 내려온다 — 10px 여유로 실간격 ≥ 8px */
        var bBot = Math.max(rb.bottom, (parseFloat(getComputedStyle(bn).top) || 0) + (bn.offsetHeight || 0));
        if (bBot > 1 && bBot + 10 > top) top = Math.round(bBot) + 10;
      }
      /* v150(#44069): FTUE 알약(#cplFtueBadge.on)이 배너 아래 자리에 있으면 토스트는 그 아래로 — 배지·토스트·배너 3단 비겹침 */
      var fb = document.getElementById('cplFtueBadge');
      if (fb && fb.classList && fb.classList.contains('on')) {
        var fr = fb.getBoundingClientRect();
        if (fr && fr.width > 1 && fr.height > 1 && top < fr.bottom + 8 && top + 44 > fr.top - 8) top = Math.round(fr.bottom) + 8;
      }
      var val = top + 'px';
      if (val === lastToastTop) return;
      lastToastTop = val;
      document.documentElement.style.setProperty('--v142-toast-top', val);
    } catch (e) {}
  }

  function tick() {
    syncSkillBtn(false);
    placeFieldToast();
    try { if (window.CPL.D && window.CPL.D.app && window.CPL.D.app.mode === 'arena') syncArenaIcons(false); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { syncSkillBtn(true); });
  else { syncSkillBtn(true); }
  setInterval(tick, 350);
  setTimeout(function () { syncSkillBtn(true); syncArenaIcons(true); }, 1200);
  setTimeout(function () { syncSkillBtn(true); syncArenaIcons(true); }, 2600);
  window.CPL.V125 = { syncSkillBtn: syncSkillBtn, syncArenaIcons: syncArenaIcons, revealCard: revealCard, ARCH_SKILL: ARCH_SKILL, patchSkillIconMap: patchSkillIconMap, placeFieldToast: placeFieldToast };
})();
