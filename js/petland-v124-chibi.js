/* 🐾 큐브 펫 랜드 (CUBE PET LAND) ?v=132 — 치비 아이콘 121종 UI 연결
   · assets/icons/chibi/128/<id>.png (128×128 RGBA 투명, 48 팩 + 73 커스텀)
   · UI.icon(name) 이 단색 선 SVG 대신 치비 PNG 로 바뀌는 이름을 매핑한다.
   · index.html 마지막에 로드(다른 스크립트가 UI.icon 을 정의한 뒤)되어야 한다. */
window.CPL = window.CPL || {};
(function (D) {
  'use strict';
  var UI = D.UI || {};
  var V = '?v=132';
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
    gachaTicket: 'gacha_ticket', gacha: 'gacha_ticket', ticket: 'gacha_ticket', wave: 'gacha_ticket',
    barrier: 'barrier_shield', charm: 'barrier_shield', shield: 'round_shield', armor: 'leather_armor',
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
    aura: 'crystal_orb', star: 'star_gold', starO: 'star_gold', mallet: 'gold_hammer', hint: 'help_q',
    chevron_up: 'chevron_up', back_arrow: 'back_arrow', close_x: 'close_x', refresh_retry: 'refresh_retry',
    burger_gold: 'burger_gold', soup_bowl: 'soup_bowl', gold_hammer: 'gold_hammer', arrow_updown: 'arrow_updown', arrow_lr: 'arrow_lr', sparkle_pop: 'sparkle_pop'
  };
  var orig = UI.icon;
  UI.icon = function (name, cls) {
    var id = MAP[name];
    if (id) return '<span class="ico chibi-ico' + (cls ? ' ' + cls : '') + '" aria-hidden="true">' + img(id) + '</span>';
    return orig ? orig.call(UI, name, cls) : '';
  };
})(window.CPL);
