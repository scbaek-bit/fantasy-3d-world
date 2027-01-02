/* ══════════════════════════════════════════════════════════════════════════════
   js/bundle-v114-125-hud.js — v175 병렬 3 런타임 JS 번들 (연속 Concat · index.html 로드 순서 100% 동일)
   원본 6개: petland-v114-wire.js → petland-v118-hud.js → petland-v119-hud.js → petland-v121-ui.js → petland-v124-chibi.js → petland-v125-hud.js
   각 청크 앞 ─── [i/n] 원본파일명 ─── 마커 · 청크 경계 \n;\n 안전 구분자(세미콜론 누락 대비)
   원본 텍스트 무수정(1바이트도 변경 없음) — 생성 2027-01-02 v175
   ══════════════════════════════════════════════════════════════════════════════ */

/* ─── [1/6] petland-v114-wire.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v114 — 신규 모듈 런타임 연결 (window.CPL.V114WIRE)
   · 오락실 허브 상단에 '주사위 파크' · '랭킹' 진입 버튼 주입 (CPL_PARK · CPL_RANKING)
   · 본게임 우상단 랭킹 버튼(#btnArena 자리 · ?v=117 중복 통합) → 통합 랭킹 시트 (petland.js 클릭이 이 모듈의 openRank 호출)
   · 아쿠아 랭킹 칩([data-v59rank])은 petland-arcade-ui.js 에서 CPL_RANKING.open('aqua') 우선으로 연결
   · 어떤 모듈이 없어도 예외 0 (전부 옵셔널 가드) */
(function (root) {
'use strict';
if (!root || root.CPL_V114WIRE) return;
root.CPL_V114WIRE = { version: '114', ready: true };

function AUI() { try { return root.CPL && root.CPL.UI && root.CPL.UI.arcade; } catch (e) { return null; } }

function hubLinksHtml() {
  return '<div class="v114-hub-links">' +
    '<button type="button" class="v114-hub-link" id="v114ParkBtn" aria-label="주사위 파크 열기">' +
      '<img src="assets/artpack/mechanics/candy.webp?v=174" alt="" draggable="false"><span>주사위 파크</span></button>' +
    '<button type="button" class="v114-hub-link" id="v114RankBtn" aria-label="통합 랭킹 열기">' +
      '<img src="assets/icons/chibi/128/crown_rank.png?v=174" alt="" draggable="false"><span>랭킹</span></button>' +
  '</div>';
}
function injectHubLinks() {
  try {
    var body = document.getElementById('arcadeBody'); if (!body) return;
    if (body.querySelector('.v114-hub-links')) return;
    var anchor = body.querySelector('.v98-mode-row') || body.querySelector('.arc-mode-row') || body.querySelector('.arc-top');
    if (!anchor) return;
    anchor.insertAdjacentHTML('afterend', hubLinksHtml());
  } catch (e) {}
}
function wrapHub() {
  try {
    var a = AUI(); if (!a || typeof a.renderHub !== 'function' || a.renderHub.__v114w) return;
    var orig = a.renderHub;
    var wrapped = function () {
      var r = orig.apply(this, arguments);
      try { injectHubLinks(); } catch (e) {}
      return r;
    };
    wrapped.__v114w = true;
    a.renderHub = wrapped;
  } catch (e) {}
}
function openRank(tab) {
  try {
    if (root.CPL_RANKING && typeof root.CPL_RANKING.open === 'function') { root.CPL_RANKING.open(tab || 'codex'); return true; }
  } catch (e) {}
  return false;
}
function openPark(tab) {
  try {
    if (root.CPL_PARK && typeof root.CPL_PARK.open === 'function') { root.CPL_PARK.open(tab || 'dice'); return true; }
  } catch (e) {}
  return false;
}
function onDocClick(e) {
  try {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#v114RankBtn')) { e.preventDefault(); openRank('codex'); return; }
    if (t.closest('#v114ParkBtn')) { e.preventDefault(); openPark('dice'); return; }
  } catch (er) {}
}

function boot() {
  wrapHub();
  try { document.addEventListener('click', onDocClick, false); } catch (e) {}
  /* 허브가 이미 열려 있으면 버튼 바로 주입 */
  try { if (document.getElementById('arcadeBody')) injectHubLinks(); } catch (e) {}
}
/* 다른 스크립트가 모두 로드된 뒤(이 스크립트는 </body> 직전) + DOMContentLoaded 재시도 */
try { boot(); } catch (e) {}
try { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true }); } catch (e) {}
try { setTimeout(boot, 800); } catch (e) {}

root.CPL_V114WIRE.wire = function () { wrapHub(); injectHubLinks(); return true; };
root.CPL_V114WIRE.openRank = openRank;
root.CPL_V114WIRE.openPark = openPark;
})(typeof window !== 'undefined' ? window : globalThis);

;

/* ─── [2/6] petland-v118-hud.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) ?v=174 — HUD 하단 가림(주소창) 보정 보조
   #59170 · 43749: 삼성 인터넷 등 하단 주소창이 있는 브라우저에서 visualViewport 가 실제로 줄어드는 만큼
   --v118-vvbot 을 올려 하단 버튼(결투장 교체·기술!·공격!, 본게임 액션·퀵슬롯)이 주소창 위로 편안히 뜨게 한다. */
(function () {
  'use strict';
  var root = document.documentElement;
  var last = -1;
  function syncVV() {
    var vv = window.visualViewport;
    var occl = 0;
    if (vv) {
      occl = Math.round(window.innerHeight - vv.height - (vv.offsetTop || 0));
      if (occl < 0) occl = 0;
      if (occl > 220) occl = 220;
    }
    if (occl !== last) { last = occl; root.style.setProperty('--v118-vvbot', occl + 'px'); }
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncVV);
    window.visualViewport.addEventListener('scroll', syncVV);
  }
  window.addEventListener('resize', syncVV);
  window.addEventListener('orientationchange', syncVV);
  syncVV();
  setInterval(syncVV, 1500);
})();

;

/* ─── [3/6] petland-v119-hud.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) ?v=174 — HUD 접기/펼치기 보조
   #59440: 우상단 도구 그리드 끝(메뉴 옆)에 슬림 26px 원형 토글(#trToggle)을 추가.
   · 접힘(기본): 핵심(오락실 · 전체 메뉴 · 토글) + 대표 펫 링만 — 랭킹·카페·가방·전체화면·설정 숨김
   · 펼침: 7개 도구 전부 + 토글
   상태는 D.game.hudPrefs.trCollapsed 에 저장한다. */
(function () {
  'use strict';
  function pref() {
    try {
      var D = window.CPL && window.CPL.D;
      if (!D || !D.game) return null;
      if (!D.game.hudPrefs || typeof D.game.hudPrefs !== 'object') D.game.hudPrefs = {};
      return D.game.hudPrefs;
    } catch (e) { return null; }
  }
  function isCollapsed() {
    var p = pref();
    if (!p) return true;
    return p.trCollapsed !== false;
  }
  function apply() {
    var c = isCollapsed();
    try { document.body.classList.toggle('tr-collapsed', c); } catch (e) {}
    var t = document.getElementById('trToggle');
    if (t) {
      t.setAttribute('aria-expanded', c ? 'false' : 'true');
      t.setAttribute('aria-label', c ? '우상단 도구 펼치기' : '우상단 도구 접기');
    }
  }
  function toggle() {
    var p = pref(); var cur = isCollapsed();
    if (p) {
      p.trCollapsed = !cur;
      try { var D = window.CPL.D; D.save && D.save(); } catch (e) {}
    }
    apply();
    try { var s = window.GameAudio; s && s.click && s.click(); } catch (e) {}
  }
  /* v144(#64398): 우상단 9아이콘 서랍이 화면 오른쪽을 너무 차지 → v144 첫 실행에 한 번 '기본 접힘'으로 되돌린다(이후 사용자 선택 유지) */
  function ensureV144Collapsed() {
    try {
      var LS = 'pp-v144-tr-collapsed';
      if (localStorage.getItem(LS) === '1') return;
      var p = pref();
      if (p) { p.trCollapsed = true; try { var D = window.CPL.D; D.save && D.save(); } catch (e) {} }
      localStorage.setItem(LS, '1');
    } catch (e) {}
  }
  function ensure() {
    ensureV144Collapsed();
    var tools = document.querySelector('#hudTR .v9-tr-tools');
    if (!tools) return;
    var b = document.getElementById('trToggle');
    if (!b) {
      b = document.createElement('button');
      b.type = 'button'; b.id = 'trToggle'; b.className = 'v9-iconbtn tr-toggle';
      b.setAttribute('aria-label', '우상단 도구 접기'); b.setAttribute('aria-expanded', 'true');
      b.innerHTML = '<svg class="v119-chev" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 5.8 8 10.6l4.8-4.8"/></svg>';
      b.addEventListener('click', function (ev) {
        try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {}
        toggle();
      });
      tools.appendChild(b);
    }
    apply();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensure);
  else ensure();
  setTimeout(ensure, 700);
  setTimeout(ensure, 2200);
  window.addEventListener('resize', function () { apply(); });
  window.addEventListener('load', ensure);
})();

;

/* ─── [4/6] petland-v121-ui.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) ?v=174 — 모달·시트·팝업 우상단 닫기 버튼 접근성 통일 (#59832)
   · 모든 닫기 버튼(✕ 아이콘 단독)에 aria-label="닫기" 부여 (CSS: style-v121-modal-x.css)
   · 동적으로 생성되는 모달(던전 지도 · 알까기 · 8인 방 · 스킬 교체 · 주사위 파크 · 랭킹 · 출석 · 매치-3 도움말)도 MutationObserver 로 즉시 적용 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
var SELS = [
  '.v9-sheet > .sheet-head > .v9-back',
  '#arenaLadder > .sheet-head > .v9-back',
  '#hudMenu .hm-head > .v9-back',
  '#aquaEggModal .aeg-x', '#aquaRoomModal .aqr-x',
  '#v105SkillSheet .v105-ss-head > button',
  '#dgMapPanel #dgMapClose',
  '#cplArcadePark .pk-x', '#cplRankSheet .cplrk-x', '#cplRetOverlay .cpl-ret-close',
  '#m3HelpSheet .m3-help-x'
];
var SEL = SELS.join(',');
function mark(el){
  try {
    if (!el || el.nodeType !== 1) return;
    if (el.getAttribute('aria-label') !== '닫기') el.setAttribute('aria-label', '닫기');
    if (el.getAttribute('title')) el.removeAttribute('title');
  } catch (e) {}
}
function scan(root){
  try {
    var r = root && root.nodeType === 1 ? root : document;
    if (r.matches && r.matches(SEL)) mark(r);
    var list = r.querySelectorAll ? r.querySelectorAll(SEL) : [];
    for (var i = 0; i < list.length; i++) mark(list[i]);
  } catch (e) {}
}
function boot(){
  scan(document);
  try {
    /* v181 병렬 3 (#72473): 요소가 붙을 때마다 즉시 13-셀렉터 matches+querySelectorAll — 80ms 배치로 묶고, 문서에 남아 있는 노드만 스캔 */
    var _q = [], _qt = 0;
    function flushScan(){
      _qt = 0; var list = _q; _q = [];
      for (var k = 0; k < list.length; k++) { var nd = list[k]; try { if (nd && nd.isConnected) scan(nd); } catch (e) {} }
    }
    var mo = new MutationObserver(function(muts){
      var added = false;
      for (var i = 0; i < muts.length; i++) {
        var ad = muts[i].addedNodes;
        for (var j = 0; j < ad.length; j++) if (ad[j].nodeType === 1) { if (_q.length < 256) _q.push(ad[j]); added = true; }
      }
      if (added && !_qt) _qt = setTimeout(flushScan, 80);
    });
    mo.observe(document.body || document.documentElement, { childList: true, subtree: true });
  } catch (e) {}
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
D.V121_UI = { sel: SELS, scan: scan };
})(window.CPL);

;

/* ─── [5/6] petland-v124-chibi.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) ?v=174 — 치비 아이콘 156종 UI 연결
   · assets/icons/chibi/128/<id>.png (128×128 RGBA 투명, 48 팩 + 108 커스텀)
   · UI.icon(name) 이 단색 선 SVG 대신 치비 PNG 로 바뀌는 이름을 매핑한다.
   · index.html 마지막에 로드(다른 스크립트가 UI.icon 을 정의한 뒤)되어야 한다. */
window.CPL = window.CPL || {};
(function (D) {
  'use strict';
  var UI = D.UI || {};
  var V = '?v=174';
  var BASE = 'assets/icons/chibi/128/';
  function path(id) { return BASE + id + '.png' + V; }
  function img(id, cls) {
    return '<img class="chibi-ico-img' + (cls ? ' ' + cls : '') + '" src="' + path(id) + '" alt="" draggable="false">';
  }
  D.CHIBI = { base: BASE, v: V, path: path, img: img };
  /* UI.icon(name) 매핑 — 기존 선 아이콘 키는 그대로, 결과만 치비 PNG */
  var MAP = {
    coin: 'coin', candy: 'evo_candy', evo_candy: 'evo_candy', paw: 'paw', trophy: 'trophy', gem: 'gem', egg: 'egg',
    snack: 'snack', potion: 'potion', heal: 'potion', mpPotion: 'mp_potion', mp_potion: 'mp_potion',
    arcadeTicket: 'arcade_ticket', arcade: 'arcade_machine', arcadeMachine: 'arcade_machine', gamepad: 'arcade_machine',
    gachaTicket: 'gacha_ticket', gacha: 'gacha_ticket', ticket: 'gacha_ticket', wave: 'buff_ticket',
    barrier: 'barrier_shield', charm: 'amulet', shield: 'round_shield', armor: 'leather_armor',
    sword: 'sword', axe: 'battle_axe', staff: 'magic_staff', dagger: 'dagger', bow: 'bow', dash: 'armored_boots',
    lock: 'lock_gold', close: 'close_x', mapPin: 'map_pin', crown: 'crown_rank', help: 'help_q', retry: 'refresh_retry',
    /* v132 미매핑 일괄 등록 — mini8 8종 */
    check: 'check_ok', play: 'play_btn', next: 'next_arrow', timer: 'timer_watch',
    swap: 'swap_arrows', target: 'target_aim', anger: 'anger_mark', moon: 'moon_night',
    /* v132 — mini7 7종 */
    users: 'users_party', party: 'users_party', fish: 'fish_cute', hammer: 'gold_hammer',
    arrow_updown: 'arrow_updown', arrow_lr: 'arrow_lr', home: 'home_plaza', sparkle: 'sparkle_pop',
    /* v132 — 기존 선 아이콘 키 → 새 치비 (색·의미 1:1) */
    spark: 'sparkle_pop', flame: 'flame_hot', gear: 'settings_gear', volume: 'sound_on', chat: 'chat_bubble',
    box: 'gift_box', heart: 'heart_hp', music: 'music_note', shop: 'shop_bag', map: 'map_pin', cup: 'cafe_cup',
    bolt: 'bolt_energy', spin: 'refresh_retry', replay: 'refresh_retry', dice: 'dice_park', book: 'book_dex',
    aura: 'aura_shard', star: 'star_gold', starO: 'star_gold', mallet: 'gold_hammer', hint: 'help_q',
    chevron_up: 'chevron_up', back_arrow: 'back_arrow', close_x: 'close_x', refresh_retry: 'refresh_retry',
    burger_gold: 'burger_gold', soup_bowl: 'soup_bowl',
    /* v133 — 핵심 8종(상점·교환소·가방) · 카페 12종 · 물고기 8종 · 전설 장비 8종 */
    gold_candy: 'gold_candy', goldcandy: 'gold_candy', gold: 'gold_candy',
    spicy_grill: 'spicy_grill', spicy: 'spicy_grill', buff_ticket: 'buff_ticket', aura_shard: 'aura_shard',
    upgrade_stone: 'upgrade_stone', scroll: 'upgrade_stone', furniture_gift: 'furniture_gift',
    ticket_class: 'ticket_class', ticket_name: 'ticket_name', icecream_cone: 'icecream_cone',
    cafe_latte: 'cafe_latte', cafe_cake: 'cafe_cake', cafe_waffle: 'cafe_waffle', cafe_parfait: 'cafe_parfait',
    cafe_tea: 'cafe_tea', cafe_croissant: 'cafe_croissant', cafe_macchiato: 'cafe_macchiato', cafe_muffin: 'cafe_muffin',
    cafe_bubbletea: 'cafe_bubbletea', cafe_pudding: 'cafe_pudding', cafe_sandwich: 'cafe_sandwich',
    fish_clown: 'fish_clown', fish_puffer: 'fish_puffer', sea_turtle: 'sea_turtle', whale_cute: 'whale_cute',
    seahorse_gold: 'seahorse_gold', jellyfish_pink: 'jellyfish_pink', crab_red: 'crab_red', shark_mini: 'shark_mini',
    shadow_scythe: 'shadow_scythe', holy_hammer: 'holy_hammer', wind_dagger: 'wind_dagger', star_wand: 'star_wand',
    golden_armor: 'golden_armor', wing_boots: 'wing_boots', angel_ring: 'angel_ring', phoenix_shield: 'phoenix_shield',
    /* v170(44522): 오락실 허브 초록 선 아이콘 3종 → 컬러 치비 PNG 1:1 통일
       (오락실 티켓·보석·스타터 번들과 같은 .ico.chibi-ico 이미지 — 초록 선 SVG 0) */
    gift: 'chest_treasure', pass: 'crown_rank', calendar: 'timer_watch'
  };
  var orig = UI.icon;
  UI.icon = function (name, cls) {
    var id = MAP[name];
    if (id) return '<span class="ico chibi-ico' + (cls ? ' ' + cls : '') + '" aria-hidden="true">' + img(id) + '</span>';
    return orig ? orig.call(UI, name, cls) : '';
  };
})(window.CPL);

;

/* ─── [6/6] petland-v125-hud.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) ?v=174 — HUD 아이콘 매칭 · 오락실 허브 스크롤 보정
   1) #btnSkill — 실제 장착 스킬(V105.equipped)의 아이콘을 그대로 반영 (나무 방패/엉뚱한 아이콘 0)
   2) 결투장 — 공격=펫 발바닥(paw), 기술=현재 펫 속성 기술(불꽃·물결·나뭇잎·번개·바위), 돌진=javelin, 회피=armored_boots
   3) 오락실 허브 — 카드를 펼쳤을 때 설명·천장 문구가 잘리지 않게 스크롤을 맞춘다 (상단 sticky 행은 유지) */
window.CPL = window.CPL || {};
(function () {
  'use strict';
  var D = window.CPL.D || {};
  var BASE = 'assets/icons/chibi/128/';
  var V = '?v=174';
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
    /* v181 병렬 3 (#72473): 오락실(미니게임)·타이틀에서는 필드 스킬 버튼·필드 토스트가 숨김 → 350ms DOM 동기화 0 */
    try { var _md = window.CPL.D && window.CPL.D.app && window.CPL.D.app.mode; if (_md === 'arcade' || _md === 'title') return; } catch (e) {}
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

;
