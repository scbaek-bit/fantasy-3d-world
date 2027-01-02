/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) ?v=169 — 치비 아이콘 156종 UI 연결
   · assets/icons/chibi/128/<id>.png (128×128 RGBA 투명, 48 팩 + 108 커스텀)
   · UI.icon(name) 이 단색 선 SVG 대신 치비 PNG 로 바뀌는 이름을 매핑한다.
   · index.html 마지막에 로드(다른 스크립트가 UI.icon 을 정의한 뒤)되어야 한다. */
window.CPL = window.CPL || {};
(function (D) {
  'use strict';
  var UI = D.UI || {};
  var V = '?v=169';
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
