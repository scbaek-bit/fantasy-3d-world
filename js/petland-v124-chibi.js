/* 🐾 큐브 펫 랜드 (CUBE PET LAND) ?v=131 — 치비 아이콘 60종 UI 연결
   · assets/icons/chibi/128/<id>.png (128×128 RGBA 투명, 48 팩 + 12 커스텀)
   · UI.icon(name) 이 단색 선 SVG 대신 치비 PNG 로 바뀌는 이름을 매핑한다.
   · index.html 마지막에 로드(다른 스크립트가 UI.icon 을 정의한 뒤)되어야 한다. */
window.CPL = window.CPL || {};
(function (D) {
  'use strict';
  var UI = D.UI || {};
  var V = '?v=131';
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
    arcadeTicket: 'arcade_ticket', arcade: 'arcade_machine', arcadeMachine: 'arcade_machine',
    gachaTicket: 'gacha_ticket', gacha: 'gacha_ticket', ticket: 'gacha_ticket',
    barrier: 'barrier_shield', charm: 'barrier_shield', shield: 'round_shield', armor: 'leather_armor',
    sword: 'sword', axe: 'battle_axe', staff: 'magic_staff', dagger: 'dagger', bow: 'bow', dash: 'armored_boots',
    lock: 'lock_gold', close: 'close_x', mapPin: 'map_pin', crown: 'crown_rank', help: 'help_q', retry: 'refresh_retry'
  };
  var orig = UI.icon;
  UI.icon = function (name, cls) {
    var id = MAP[name];
    if (id) return '<span class="ico chibi-ico' + (cls ? ' ' + cls : '') + '" aria-hidden="true">' + img(id) + '</span>';
    return orig ? orig.call(UI, name, cls) : '';
  };
})(window.CPL);
