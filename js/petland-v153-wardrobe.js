/* 🧥 큐브 펫 랜드 v153 병렬 9 — KayKit Adventurers 모험가 꾸미기 옷장 (독립 모듈 · 기존 파일 무접촉)
   ────────────────────────────────────────────────────────────────────────────────────────────
   사용자 비전 #67390: "혹시 캐릭터 더 꾸기 좋은 3d 캐릭터 풍경 있나? 로블록스 처럼?"
   사용자 지시 #67422: "다 활용할 방법도 생각하도"
   데이터: KayKit Character Pack: Adventurers (CC0 1.0) — 무기 12 · 방패 9 · 액세서리 6 = 27종
     · window.KayKitCatalog 가 있으면 adventurers 팩(listModels('adventurers', {category}))을 실제로 읽어
       id·file·path·tags 를 보강하고, 없거나 미로드/예외여도 아래 정적 목록(27종)으로 100% 폴백한다.
     · 이 모듈은 에셋을 복제하지 않는다 — 표시용 메타(이름·이모지)만 두고 file/path 는 카탈로그에서 읽는다.

   ■ 1) 3슬롯 장착 — window.Wardrobe
        무기(weapon 12) · 방패(shield 9) · 액세서리(accessory 6) + 「장착 해제」 버튼
        · 선택 즉시 D.game.wardrobe = { weapon, shield, accessory } 에 저장 (SAVE_KEY/SAVE_VERSION 불변)
        · window 로 'cpl:wardrobe' CustomEvent 발송 (detail: action·slot·id·item·prev·equipped·at·source)
        · SfxJuice.uiTab(탭 전환) / SfxJuice.upgrade(장착) / SfxJuice.uiClick(해제) 안전 호출 — 없거나 던져도 예외 0
        · 모든 선택·해제·탭 전환·열기/닫기에서 stats 로 추적

   ■ 2) 옷장 미니 모달 — open() / close() / toggle()
        · #v153WardrobeModal.v9-modal (기존 .v9-modal.open → worldBlocked() 가 뒤쪽 3D rAF 를 자동 스킵)
        · 100% 불투명 웜크림(#FFF9EF) / 딥틸(#0F766E) 카드 · 상단 고정(sticky) 헤더 + ✕ 인라인 SVG 닫기
        · 탭 3개(무기·방패·액세서리) + 현재 장착 요약 바 + 「장착 해제」 버튼
        · 장착 그리드 3열(세로) · 4열(가로 orientation:landscape + max-height:560px) · 현재 장착 카드 골드 림(.equipped)
        · 가로(max-height 560px) 안전 스크롤: 시트 max-height calc(100dvh - 16px) · 그리드 flex:1 min-height:0 overflow-y:auto
        · 평면 링/라인원 0개 — border-radius:50% · 999px · <circle> · RingGeometry 0
        · 배경(백드롭) 클릭 · ✕ 버튼 · Escape 로 닫기

   ■ 3) WorldHub / MyHomeVisit 연동 준비
        · getEquipped() → { weapon, shield, accessory } (복사본 — 변조해도 상태 불변)
        · equippedItem(slot) → 장착 아이템 전체 메타 { slot,id,name,en,emoji,file,path,tags }
        · document.body 데이터 속성 data-v153-weapon / data-v153-shield / data-v153-accessory 동기화
          (미장착 슬롯은 'none' · 로드/리셋/장착/해제 즉시 반영)
        · subscribe(fn) → 장착 변경 구독(해제 함수 반환) · detail 은 cpl:wardrobe 와 같은 형태
        · 카탈로그 path/file 로 KayKitCatalog.loadModel(item) → 3D 모험가에 부착하는 후속 모듈 지원

     공개 API — window.Wardrobe (별칭 CPL.Wardrobe · CPL.V153Wardrobe)
       version · name · STYLE_ID · CSS_HREF · MODAL_ID · SUBKEY · SLOTS · SLOT_KO · TABS
       stats · tabIds() · counts() · source() · catalogInfo() · primeKaykit()
       itemsFor(slot) (별칭 items) · getItem(slot, id) · hasItem(slot, id)
       defaultState() (별칭 defaultWardrobeState) · ensureState()
       getEquipped() · equippedItem(slot) · equip(slot, id) · unequip(slot) · unequipAll() · toggleEquip(slot, id)
       getTab() (별칭 activeTab) · setTab(tab)
       open(opts?) · close() · toggle() · isOpen() · render() · renderTabs() · renderSummary() · renderGrid()
       syncBodyAttrs(doc?) · installCss(doc?) · ensureDom(doc?) · bindEvents() · hookDataApi() · wrapSaveModel() · boot()
       subscribe(fn) (별칭 onChange)
   ──────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var D = root.CPL = root.CPL || {};
var VERSION = 153;
var NAME = 'Wardrobe';
var STYLE_ID = 'v153-wardrobe-css';
var CSS_HREF = 'style-v153-wardrobe.css?v=155';
var MODAL_ID = 'v153WardrobeModal';
var SUBKEY = 'wardrobe';
var PACK_ID = 'adventurers';
var CATALOG_ROOT = 'assets/models/kaykit/';

var SLOTS = ['weapon', 'shield', 'accessory'];
var SLOT_KO = { weapon: '무기', shield: '방패', accessory: '액세서리' };

var TABS = [
  { id: 'weapon', label: '무기', emoji: '⚔️' },
  { id: 'shield', label: '방패', emoji: '🛡️' },
  /* v155: 탭 버튼 라벨은 「장식」(360·390 폭 모두 … 없이 한 줄) — 슬롯 이름(SLOT_KO)은 「액세서리」 그대로 */
  { id: 'accessory', label: '장식', full: '액세서리', emoji: '🎒' }
];
var TAB_BY_ID = {};
for (var ti = 0; ti < TABS.length; ti++) TAB_BY_ID[TABS[ti].id] = TABS[ti];

/* ================================================================ 0) 정적 폴백 목록 (KayKit Adventurers 27종)
   카탈로그(assets/models/kaykit/catalog.json · schema kaykit-catalog/1)와 1:1 —
   무기 12 · 방패 9 · 액세서리 6. 카탈로그가 없거나 미로드여도 이 목록으로 완전 동작한다. */
var STATIC_BY_SLOT = {
  weapon: [
    { id: 'sword_1handed',       name: '한손 검',        en: 'Sword 1handed',       emoji: '🗡️', file: 'adventurers/sword_1handed.gltf' },
    { id: 'sword_2handed',       name: '양손 검',        en: 'Sword 2handed',       emoji: '⚔️', file: 'adventurers/sword_2handed.gltf' },
    { id: 'sword_2handed_color', name: '양손 검 · 컬러', en: 'Sword 2handed Color', emoji: '🌈', file: 'adventurers/sword_2handed_color.gltf' },
    { id: 'axe_1handed',         name: '한손 도끼',      en: 'Axe 1handed',         emoji: '🪓', file: 'adventurers/axe_1handed.gltf' },
    { id: 'axe_2handed',         name: '양손 도끼',      en: 'Axe 2handed',         emoji: '🪓', file: 'adventurers/axe_2handed.gltf' },
    { id: 'dagger',              name: '단검',           en: 'Dagger',              emoji: '🔪', file: 'adventurers/dagger.gltf' },
    { id: 'crossbow_1handed',    name: '한손 석궁',      en: 'Crossbow 1handed',    emoji: '🏹', file: 'adventurers/crossbow_1handed.gltf' },
    { id: 'crossbow_2handed',    name: '양손 석궁',      en: 'Crossbow 2handed',    emoji: '🎯', file: 'adventurers/crossbow_2handed.gltf' },
    { id: 'staff',               name: '마법 지팡이',    en: 'Staff',               emoji: '🪄', file: 'adventurers/staff.gltf' },
    { id: 'wand',                name: '완드',           en: 'Wand',                emoji: '✨', file: 'adventurers/wand.gltf' },
    { id: 'arrow',               name: '화살',           en: 'Arrow',               emoji: '🪶', file: 'adventurers/arrow.gltf' },
    { id: 'arrow_bundle',        name: '화살 묶음',      en: 'Arrow Bundle',        emoji: '📦', file: 'adventurers/arrow_bundle.gltf' }
  ],
  shield: [
    { id: 'shield_badge',           name: '배지 방패',        en: 'Shield Badge',           emoji: '🛡️', file: 'adventurers/shield_badge.gltf' },
    { id: 'shield_badge_color',     name: '배지 방패 · 컬러', en: 'Shield Badge Color',     emoji: '🎨', file: 'adventurers/shield_badge_color.gltf' },
    { id: 'shield_round',           name: '원형 방패',        en: 'Shield Round',           emoji: '🛞', file: 'adventurers/shield_round.gltf' },
    { id: 'shield_round_barbarian', name: '야만 원형 방패',   en: 'Shield Round Barbarian', emoji: '🪖', file: 'adventurers/shield_round_barbarian.gltf' },
    { id: 'shield_round_color',     name: '원형 방패 · 컬러', en: 'Shield Round Color',     emoji: '🌈', file: 'adventurers/shield_round_color.gltf' },
    { id: 'shield_spikes',          name: '가시 방패',        en: 'Shield Spikes',          emoji: '🌵', file: 'adventurers/shield_spikes.gltf' },
    { id: 'shield_spikes_color',    name: '가시 방패 · 컬러', en: 'Shield Spikes Color',    emoji: '✨', file: 'adventurers/shield_spikes_color.gltf' },
    { id: 'shield_square',          name: '사각 방패',        en: 'Shield Square',          emoji: '🟦', file: 'adventurers/shield_square.gltf' },
    { id: 'shield_square_color',    name: '사각 방패 · 컬러', en: 'Shield Square Color',    emoji: '🔷', file: 'adventurers/shield_square_color.gltf' }
  ],
  accessory: [
    { id: 'quiver',           name: '화살통',        en: 'Quiver',           emoji: '🎒', file: 'adventurers/quiver.gltf' },
    { id: 'spellbook_closed', name: '마법서 · 닫힘', en: 'Spellbook Closed', emoji: '📕', file: 'adventurers/spellbook_closed.gltf' },
    { id: 'spellbook_open',   name: '마법서 · 펼침', en: 'Spellbook Open',   emoji: '📖', file: 'adventurers/spellbook_open.gltf' },
    { id: 'smokebomb',        name: '연막탄',        en: 'Smokebomb',        emoji: '💣', file: 'adventurers/smokebomb.gltf' },
    { id: 'mug_empty',        name: '빈 머그컵',     en: 'Mug Empty',        emoji: '🥛', file: 'adventurers/mug_empty.gltf' },
    { id: 'mug_full',         name: '가득 찬 머그컵', en: 'Mug Full',        emoji: '🍺', file: 'adventurers/mug_full.gltf' }
  ]
};

/* 빠른 유효성 검사 — 정적 id 집합 (slot 별) */
var STATIC_ID = { weapon: {}, shield: {}, accessory: {} };
var STATIC_BY_ID = {};
for (var si = 0; si < SLOTS.length; si++) {
  var sK = SLOTS[si], arr = STATIC_BY_SLOT[sK];
  for (var ai = 0; ai < arr.length; ai++) {
    STATIC_ID[sK][arr[ai].id] = 1;
    STATIC_BY_ID[arr[ai].id] = { slot: sK, base: arr[ai] };
  }
}

var stats = {
  opens: 0, closes: 0, equips: 0, unequips: 0, tabChanges: 0, broadcasts: 0,
  saves: 0, saveFails: 0, juice: 0, juiceErrors: 0, kaykitErrors: 0, catalogHits: 0,
  listenerErrors: 0, errors: 0, boots: 0, renders: 0, syncs: 0
};
var activeTab = 'weapon';
var _bound = false;
var _booted = false;
var _listeners = [];

function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
  });
}
function normSlot(slot) {
  var s = slot == null ? '' : String(slot);
  return own(SLOT_KO, s) ? s : null;
}
function tabIds() { var a = []; for (var i = 0; i < TABS.length; i++) a.push(TABS[i].id); return a; }

/* ================================================================ 1) KayKitCatalog 연동 (유/무 폴백) */
function _kcReady(KC) {
  if (!KC) return false;
  try {
    if (typeof KC.isReady === 'function') return !!KC.isReady();
    return typeof KC.listModels === 'function' || typeof KC.getPack === 'function';
  } catch (e) { stats.kaykitErrors++; return false; }
}
function _catalogModels(slot) {
  var KC = root.KayKitCatalog;
  if (!KC || !_kcReady(KC)) return null;
  try {
    var list = null;
    if (typeof KC.listModels === 'function') list = KC.listModels(PACK_ID, { category: slot });
    if (!list || !list.length) {
      /* listModels 가 필터를 무시하는 구현이면 getPack 에서 직접 거른다 */
      var pk = (typeof KC.getPack === 'function') ? KC.getPack(PACK_ID) : null;
      if (pk && pk.models && pk.models.length) {
        list = [];
        for (var i = 0; i < pk.models.length; i++) {
          if (pk.models[i] && pk.models[i].category === slot) list.push(pk.models[i]);
        }
      }
    }
    return (list && list.length) ? list : null;
  } catch (e) { stats.kaykitErrors++; return null; }
}
function copyItem(base, model, slot) {
  var s = slot || base.slot;
  var file = (model && model.file) || base.file || (PACK_ID + '/' + base.id + '.gltf');
  var path = (model && model.path) ? model.path : (CATALOG_ROOT + file);
  var tags = (model && model.tags && model.tags.length) ? model.tags.slice() : [];
  return {
    slot: s, id: base.id,
    name: base.name || (model && model.name) || base.id,
    en: base.en || (model && model.name) || base.id,
    emoji: base.emoji || TAB_BY_ID[s].emoji,
    file: file, path: path, tags: tags,
    nameEn: (model && model.name) || base.en || base.id
  };
}
function itemsFor(slot) {
  var s = normSlot(slot);
  if (!s) return [];
  var base = STATIC_BY_SLOT[s];
  var models = _catalogModels(s);
  var out = [], seen = {}, i;
  if (models) {
    var byId = {};
    for (i = 0; i < models.length; i++) {
      var m = models[i];
      if (m && m.id != null) byId[String(m.id)] = m;
    }
    for (i = 0; i < base.length; i++) {
      var sb = base[i];
      out.push(copyItem(sb, byId[sb.id] || null, s));
      seen[sb.id] = 1;
    }
    for (i = 0; i < models.length; i++) {
      var mo = models[i];
      var mid = mo && mo.id != null ? String(mo.id) : '';
      if (!mid || seen[mid]) continue;
      seen[mid] = 1;
      out.push(copyItem({ id: mid, name: mo.name || mid, en: mo.name || mid, emoji: TAB_BY_ID[s].emoji, file: null }, mo, s));
    }
    stats.catalogHits++;
    return out;
  }
  for (i = 0; i < base.length; i++) out.push(copyItem(base[i], null, s));
  return out;
}
function getItem(slot, id) {
  var s = normSlot(slot);
  if (!s || id == null) return null;
  var key = String(id);
  var list = itemsFor(s);
  for (var i = 0; i < list.length; i++) if (list[i].id === key) return list[i];
  return null;
}
function hasItem(slot, id) { return !!getItem(slot, id); }

function source() {
  var KC = root.KayKitCatalog;
  if (!KC || !_kcReady(KC)) return 'static';
  try {
    for (var i = 0; i < SLOTS.length; i++) {
      var m = _catalogModels(SLOTS[i]);
      if (m && m.length) return 'catalog';
    }
  } catch (e) { stats.kaykitErrors++; }
  return 'static';
}
function counts() {
  var c = { weapon: 0, shield: 0, accessory: 0, total: 0 };
  for (var i = 0; i < SLOTS.length; i++) {
    c[SLOTS[i]] = itemsFor(SLOTS[i]).length;
    c.total += c[SLOTS[i]];
  }
  return c;
}
function catalogInfo() {
  var KC = root.KayKitCatalog;
  var src = source();
  return {
    source: src,
    ready: src === 'catalog',
    pack: PACK_ID,
    counts: counts(),
    hasCatalog: !!KC,
    total: counts().total
  };
}
function primeKaykit() {
  var KC = root.KayKitCatalog;
  if (!KC) return false;
  try {
    if (_kcReady(KC)) return true;
    if (typeof KC.loadCatalog === 'function') {
      var p = KC.loadCatalog();
      if (p && typeof p.then === 'function') {
        try {
          p.then(function () { try { if (isOpen()) render(); } catch (e) {} }, function () {});
        } catch (e) {}
      }
    }
  } catch (e) { stats.kaykitErrors++; }
  return false;
}

/* ================================================================ 2) 세이브 — D.game.wardrobe 하위 키만 (SAVE_KEY/SAVE_VERSION 불변) */
function defaultState() {
  return { weapon: null, shield: null, accessory: null };
}
var defaultWardrobeState = defaultState;

function _game() {
  var g = null;
  try { g = D.game; } catch (e) {}
  return (g && typeof g === 'object' && !Array.isArray(g)) ? g : null;
}

function ensureState() {
  var g = _game();
  if (!g) return defaultState();
  var w = g[SUBKEY];
  if (!w || typeof w !== 'object' || Array.isArray(w)) w = g[SUBKEY] = defaultState();
  for (var i = 0; i < SLOTS.length; i++) {
    var s = SLOTS[i];
    var v = w[s];
    if (typeof v !== 'string' || !v || !isValidForSlot(s, v)) w[s] = null;
  }
  /* 알 수 없는 키는 남겨두지 않는다 — { weapon, shield, accessory } 3키로 정규화 */
  for (var k in w) {
    if (own(w, k) && k !== 'weapon' && k !== 'shield' && k !== 'accessory') { try { delete w[k]; } catch (e) {} }
  }
  return w;
}
function isValidForSlot(slot, id) {
  if (own(STATIC_ID[slot], id)) return true;
  /* 카탈로그에만 있는 추가 모델도 허용 */
  try {
    var m = _catalogModels(slot);
    if (m) for (var i = 0; i < m.length; i++) if (m[i] && String(m[i].id) === id) return true;
  } catch (e) {}
  return false;
}

function persist() {
  try {
    if (typeof D.save === 'function') {
      var ok = D.save();
      if (ok === false) { stats.saveFails++; return false; }
      stats.saves++;
      return true;
    }
  } catch (e) { stats.errors++; stats.saveFails++; }
  return false;
}

function getEquipped() {
  var st = ensureState();
  return {
    weapon: typeof st.weapon === 'string' ? st.weapon : null,
    shield: typeof st.shield === 'string' ? st.shield : null,
    accessory: typeof st.accessory === 'string' ? st.accessory : null
  };
}
function equippedItem(slot) {
  var s = normSlot(slot);
  if (!s) return null;
  var id = getEquipped()[s];
  return id ? getItem(s, id) : null;
}

/* ================================================================ 3) SfxJuice 안전 호출 · 이벤트 · 구독 */
function juice(name) {
  try {
    var sj = root.SfxJuice;
    if (!sj) return false;
    var fn = sj[name];
    if (typeof fn === 'function') {
      try { fn(); stats.juice++; return true; } catch (e1) { stats.juiceErrors++; return false; }
    }
    if (typeof sj.play === 'function') {
      try { sj.play(name); stats.juice++; return true; } catch (e2) { stats.juiceErrors++; return false; }
    }
    return false;
  } catch (e) { stats.juiceErrors++; return false; }
}

function broadcast(action, slot, id, item, prev) {
  var detail = {
    type: 'wardrobe', action: action, slot: slot, tab: slot,
    id: id == null ? null : String(id),
    item: item ? { slot: item.slot, id: item.id, name: item.name, en: item.en, emoji: item.emoji, file: item.file, path: item.path } : null,
    prev: prev == null ? null : String(prev),
    equipped: getEquipped(),
    at: Date.now(), source: 'wardrobe'
  };
  try {
    var ev = null;
    if (typeof root.CustomEvent === 'function') {
      try { ev = new root.CustomEvent('cpl:wardrobe', { detail: detail }); } catch (e) { ev = null; }
    }
    if (!ev && root.document && typeof root.document.createEvent === 'function') {
      ev = root.document.createEvent('CustomEvent');
      ev.initCustomEvent('cpl:wardrobe', false, false, detail);
    }
    if (!ev) ev = { type: 'cpl:wardrobe', detail: detail };
    if (typeof root.dispatchEvent === 'function') root.dispatchEvent(ev);
    stats.broadcasts++;
  } catch (e) { stats.errors++; }
  return detail;
}

function notifyListeners(detail) {
  for (var i = 0; i < _listeners.length; i++) {
    try { _listeners[i](detail); } catch (e) { stats.listenerErrors++; }
  }
}
function subscribe(fn) {
  if (typeof fn !== 'function') return function () {};
  _listeners.push(fn);
  return function () {
    var i = _listeners.indexOf(fn);
    if (i >= 0) _listeners.splice(i, 1);
  };
}

/* ================================================================ 4) 장착 / 해제 / 탭 */
function syncBodyAttrs(doc) {
  doc = doc || root.document;
  var body = doc && doc.body;
  if (!body || typeof body.setAttribute !== 'function') return false;
  var eq = getEquipped();
  try {
    for (var i = 0; i < SLOTS.length; i++) {
      var s = SLOTS[i];
      body.setAttribute('data-v153-' + s, eq[s] || 'none');
    }
    body.setAttribute('data-v153-wardrobe', (eq.weapon || eq.shield || eq.accessory) ? 'on' : 'off');
    stats.syncs++;
    return true;
  } catch (e) { stats.errors++; return false; }
}

function refreshUi() {
  if (isOpen()) render();
  else { try { renderSummary(); } catch (e) {} }
}

function equip(slot, id) {
  var s = normSlot(slot);
  if (!s) return { ok: false, reason: 'unknown-slot', slot: slot };
  if (id === null || id === undefined || id === '') return unequip(s);
  var key = String(id);
  var item = getItem(s, key);
  if (!item) return { ok: false, reason: 'unknown-item', slot: s, id: key };
  var st = ensureState();
  var prev = typeof st[s] === 'string' ? st[s] : null;
  var changed = prev !== key;
  st[s] = key;
  var saved = persist();
  syncBodyAttrs();
  refreshUi();
  var detail = broadcast('equip', s, key, item, prev);
  notifyListeners(detail);
  if (changed) { stats.equips++; juice('upgrade'); }
  return {
    ok: true, action: 'equip', slot: s, id: key, item: item,
    changed: changed, saved: saved, equipped: getEquipped(), detail: detail
  };
}

function unequip(slot) {
  var s = normSlot(slot);
  if (!s) return { ok: false, reason: 'unknown-slot', slot: slot };
  var st = ensureState();
  var prev = typeof st[s] === 'string' ? st[s] : null;
  if (!prev) {
    return { ok: true, action: 'unequip', slot: s, id: null, changed: false, saved: false, equipped: getEquipped() };
  }
  st[s] = null;
  var saved = persist();
  syncBodyAttrs();
  refreshUi();
  var detail = broadcast('unequip', s, null, null, prev);
  notifyListeners(detail);
  stats.unequips++;
  juice('uiClick');
  return { ok: true, action: 'unequip', slot: s, id: null, prev: prev, changed: true, saved: saved, equipped: getEquipped(), detail: detail };
}

function unequipAll() {
  var st = ensureState();
  var had = false;
  for (var i = 0; i < SLOTS.length; i++) if (st[SLOTS[i]]) had = true;
  if (!had) return { ok: true, changed: false, equipped: getEquipped() };
  var prev = getEquipped();
  for (var j = 0; j < SLOTS.length; j++) st[SLOTS[j]] = null;
  var saved = persist();
  syncBodyAttrs();
  refreshUi();
  var detail = broadcast('unequip', 'all', null, null, null);
  detail.prevEquipped = prev;
  notifyListeners(detail);
  stats.unequips++;
  juice('uiClick');
  return { ok: true, action: 'unequip-all', changed: true, saved: saved, equipped: getEquipped(), detail: detail };
}

function toggleEquip(slot, id) {
  var s = normSlot(slot);
  if (!s) return { ok: false, reason: 'unknown-slot', slot: slot };
  var key = id == null ? '' : String(id);
  if (key && getEquipped()[s] === key) return unequip(s);
  return equip(s, key);
}

function getTab() { return activeTab; }
function setTab(tab, opts) {
  var t = tab == null ? '' : String(tab);
  if (!own(TAB_BY_ID, t)) return false;
  var changed = t !== activeTab;
  activeTab = t;
  if (changed) stats.tabChanges++;
  if (!opts || opts.juice !== false) juice('uiTab');
  try { render(); } catch (e) { stats.errors++; }
  return true;
}

/* ================================================================ 5) DOM — CSS 자동 주입 · 모달 골격 */
function installCss(doc) {
  doc = doc || root.document;
  if (!doc || !doc.head) return null;
  var ex = doc.getElementById(STYLE_ID);
  if (ex) return ex;
  var link = doc.createElement('link');
  link.rel = 'stylesheet';
  link.id = STYLE_ID;
  link.href = CSS_HREF;
  link.setAttribute('data-v153-wd', '1');
  doc.head.appendChild(link);
  return link;
}

var SVG_X = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">' +
  '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';

function modalHTML() {
  return '' +
    '<div class="v153-wd-sheet" id="v153WdSheet" role="dialog" aria-modal="true" aria-labelledby="v153WdTitle">' +
      '<header class="v153-wd-head">' +
        '<div class="v153-wd-titlewrap">' +
          '<span class="v153-wd-kicker">ADVENTURER WARDROBE</span>' +
          '<h2 class="v153-wd-title" id="v153WdTitle">모험가 옷장</h2>' +
        '</div>' +
        '<button type="button" id="v153WdClose" class="v153-wd-close" aria-label="닫기">' + SVG_X + '</button>' +
      '</header>' +
      '<div class="v153-wd-tabs" id="v153WdTabs" role="tablist" aria-label="옷장 분류"></div>' +
      '<div class="v153-wd-eqbar" id="v153WdEqBar">' +
        '<span class="v153-wd-eqlabel">현재 장착</span>' +
        '<span class="v153-wd-eqtext" id="v153WdEqText">무기 · 비어 있음</span>' +
        '<button type="button" id="v153WdUnequip" class="v153-wd-unequip" data-slot="weapon" aria-disabled="true" disabled>장착 해제</button>' +
      '</div>' +
      '<div class="v153-wd-grid" id="v153WdGrid" role="list" aria-label="장착 목록"></div>' +
      '<p class="v153-wd-foot" id="v153WdFoot">KayKit Adventurers (CC0) · 무기 12 · 방패 9 · 액세서리 6 — 고르면 바로 저장되고 3D 모험가에 적용돼요</p>' +
    '</div>';
}

function ensureDom(doc) {
  doc = doc || root.document;
  if (!doc || !doc.body) return null;
  installCss(doc);
  var modal = doc.getElementById(MODAL_ID);
  if (!modal) {
    modal = doc.createElement('div');
    modal.id = MODAL_ID;
    modal.className = 'v9-modal v153-wd-modal';
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML = modalHTML();
    doc.body.appendChild(modal);
  }
  return { modal: modal };
}

/* ================================================================ 6) 렌더 — 탭 · 현재 장착 · 그리드 */
function renderTabs() {
  var doc = root.document;
  var wrap = doc && doc.getElementById ? doc.getElementById('v153WdTabs') : null;
  if (!wrap) return false;
  var c = counts();
  var html = '';
  for (var i = 0; i < TABS.length; i++) {
    var t = TABS[i];
    var on = t.id === activeTab;
    html += '<button type="button" class="v153-wd-tab' + (on ? ' active' : '') + '" data-tab="' + t.id + '"' +
      ' role="tab" id="v153WdTab-' + t.id + '" aria-selected="' + (on ? 'true' : 'false') + '"' +
      ' aria-controls="v153WdGrid" tabindex="' + (on ? '0' : '-1') + '">' +
      '<span class="v153-wd-tabemoji" aria-hidden="true">' + t.emoji + '</span>' +
      '<span class="v153-wd-tablabel">' + esc(t.label) + '</span>' +
      '<span class="v153-wd-count">' + (c[t.id] || 0) + '</span>' +
      '</button>';
  }
  wrap.innerHTML = html;
  return true;
}

function renderSummary() {
  var doc = root.document;
  var txt = doc && doc.getElementById ? doc.getElementById('v153WdEqText') : null;
  var btn = doc && doc.getElementById ? doc.getElementById('v153WdUnequip') : null;
  if (!txt && !btn) return false;
  var eq = getEquipped();
  var cur = eq[activeTab];
  var item = cur ? getItem(activeTab, cur) : null;
  if (txt) txt.textContent = SLOT_KO[activeTab] + ' · ' + (item ? item.name : '비어 있음');
  if (btn) {
    btn.setAttribute('data-slot', activeTab);
    btn.setAttribute('aria-disabled', cur ? 'false' : 'true');
    try { btn.disabled = !cur; } catch (e) {}
    if (cur) btn.removeAttribute('disabled'); else btn.setAttribute('disabled', '');
  }
  return true;
}

function renderGrid() {
  var doc = root.document;
  var grid = doc && doc.getElementById ? doc.getElementById('v153WdGrid') : null;
  if (!grid) return false;
  var list = itemsFor(activeTab);
  var eq = getEquipped()[activeTab] || null;
  var html = '';
  for (var i = 0; i < list.length; i++) {
    var it = list[i];
    var on = it.id === eq;
    html += '<button type="button" class="v153-wd-card' + (on ? ' equipped' : '') + '"' +
      ' role="listitem" data-slot="' + esc(it.slot) + '" data-id="' + esc(it.id) + '"' +
      ' aria-pressed="' + (on ? 'true' : 'false') + '"' +
      ' aria-label="' + esc(it.name + (on ? ' — 장착 중, 다시 누르면 해제' : ' — 장착')) + '">' +
      '<span class="v153-wd-ico" aria-hidden="true">' + esc(it.emoji) + '</span>' +
      '<span class="v153-wd-name">' + esc(it.name) + '</span>' +
      '<span class="v153-wd-sub">' + esc(it.en) + '</span>' +
      (on ? '<span class="v153-wd-check" aria-hidden="true">장착중</span>' : '') +
      '</button>';
  }
  grid.innerHTML = html;
  grid.setAttribute('data-tab', activeTab);
  grid.setAttribute('data-source', source());
  return true;
}

function render() {
  ensureDom();
  renderTabs();
  renderSummary();
  renderGrid();
  stats.renders++;
  return true;
}

/* ================================================================ 7) 모달 open / close / toggle */
function isOpen() {
  var doc = root.document;
  var m = doc && doc.getElementById ? doc.getElementById(MODAL_ID) : null;
  return !!(m && m.classList && m.classList.contains('open'));
}

function open(opts) {
  opts = opts || {};
  ensureDom();
  var doc = root.document;
  var m = doc && doc.getElementById ? doc.getElementById(MODAL_ID) : null;
  if (!m) return false;
  if (opts.tab != null && own(TAB_BY_ID, String(opts.tab))) activeTab = String(opts.tab);
  render();
  m.classList.add('open');
  m.setAttribute('aria-hidden', 'false');
  stats.opens++;
  syncBodyAttrs();
  primeKaykit();
  if (opts.focus !== false) {
    try {
      var target = m.querySelector ? (m.querySelector('.v153-wd-card.equipped') || m.querySelector('.v153-wd-tab.active') || m.querySelector('.v153-wd-card')) : null;
      if (target && typeof target.focus === 'function') target.focus();
    } catch (e) {}
  }
  return true;
}

function close() {
  var doc = root.document;
  var m = doc && doc.getElementById ? doc.getElementById(MODAL_ID) : null;
  if (!m) return false;
  var was = m.classList.contains('open');
  m.classList.remove('open');
  m.setAttribute('aria-hidden', 'true');
  if (was) stats.closes++;
  return was;
}

function toggle(opts) { return isOpen() ? (close(), false) : open(opts); }

/* ================================================================ 8) 이벤트 바인딩 */
function bindEvents() {
  if (_bound) return true;
  var doc = root.document;
  if (!doc) return false;
  ensureDom(doc);
  var modal = doc.getElementById(MODAL_ID);
  if (modal) {
    modal.onclick = function (e) {
      var t = e && e.target;
      if (!t) return;
      if (t === modal) { close(); return; }
      if (t.closest) {
        if (t.closest('#v153WdClose')) { close(); return; }
        var tab = t.closest('.v153-wd-tab[data-tab]');
        if (tab) { setTab(tab.getAttribute('data-tab')); return; }
        if (t.closest('#v153WdUnequip')) { unequip(activeTab); return; }
        var card = t.closest('.v153-wd-card[data-id]');
        if (card) {
          var slot = card.getAttribute('data-slot') || activeTab;
          var id = card.getAttribute('data-id');
          toggleEquip(slot, id);
          return;
        }
      }
    };
  }
  try {
    doc.addEventListener('keydown', function (e) {
      if (!isOpen()) return;
      var k = e && (e.key || e.keyCode);
      if (k === 'Escape' || k === 'Esc' || k === 27) {
        close();
        if (e.preventDefault) e.preventDefault();
      }
    });
  } catch (e) {}
  _bound = true;
  return true;
}

/* ================================================================ 9) 데이터 훅 — defaultGame · load · reset (중복 래핑 0) */
function hookDataApi() {
  var changed = false;
  try {
    if (typeof D.defaultGame === 'function' && !D.defaultGame.__v153wd) {
      var odg = D.defaultGame;
      var wdg = function () {
        var g = odg.apply(this, arguments);
        try {
          if (g && typeof g === 'object' && (!g[SUBKEY] || typeof g[SUBKEY] !== 'object' || Array.isArray(g[SUBKEY]))) {
            g[SUBKEY] = defaultState();
          }
        } catch (e) { stats.errors++; }
        return g;
      };
      wdg.__v153wd = true; wdg.__v153wdOrig = odg;
      D.defaultGame = wdg; changed = true;
    }
    if (typeof D.load === 'function' && !D.load.__v153wd) {
      var oldLoad = D.load;
      var wload = function () {
        var ok = false;
        try { ok = oldLoad.apply(this, arguments); } catch (e) {}
        try { ensureState(); syncBodyAttrs(); if (isOpen()) render(); } catch (e2) { stats.errors++; }
        return ok;
      };
      wload.__v153wd = true; wload.__v153wdOrig = oldLoad;
      D.load = wload; changed = true;
    }
    if (typeof D.reset === 'function' && !D.reset.__v153wd) {
      var oldReset = D.reset;
      var wreset = function () {
        var r = oldReset.apply(this, arguments);
        try { ensureState(); syncBodyAttrs(); if (isOpen()) render(); } catch (e) { stats.errors++; }
        return r;
      };
      wreset.__v153wd = true; wreset.__v153wdOrig = oldReset;
      D.reset = wreset; changed = true;
    }
  } catch (e) { stats.errors++; }
  return changed;
}
var wrapSaveModel = hookDataApi;

/* ================================================================ 10) 부팅 */
function boot() {
  hookDataApi();
  installCss();
  ensureDom();
  bindEvents();
  try { ensureState(); } catch (e) { stats.errors++; }
  try { syncBodyAttrs(); } catch (e) {}
  try { if (isOpen()) render(); } catch (e) {}
  primeKaykit();
  if (!_booted) { _booted = true; stats.boots++; }
  return true;
}

/* ================================================================ 11) 공개 API */
var API = {
  version: VERSION,
  name: NAME,
  STYLE_ID: STYLE_ID,
  CSS_HREF: CSS_HREF,
  MODAL_ID: MODAL_ID,
  SUBKEY: SUBKEY,
  PACK_ID: PACK_ID,
  SLOTS: SLOTS.slice(),
  SLOT_KO: SLOT_KO,
  TABS: TABS,
  stats: stats,
  tabIds: tabIds,
  itemsFor: itemsFor,
  items: itemsFor,
  getItem: getItem,
  hasItem: hasItem,
  counts: counts,
  source: source,
  catalogInfo: catalogInfo,
  primeKaykit: primeKaykit,
  defaultState: defaultState,
  defaultWardrobeState: defaultState,
  ensureState: ensureState,
  getEquipped: getEquipped,
  equippedItem: equippedItem,
  equip: equip,
  unequip: unequip,
  unequipAll: unequipAll,
  toggleEquip: toggleEquip,
  getTab: getTab,
  activeTab: getTab,
  setTab: setTab,
  syncBodyAttrs: syncBodyAttrs,
  installCss: installCss,
  ensureDom: ensureDom,
  render: render,
  renderTabs: renderTabs,
  renderSummary: renderSummary,
  renderGrid: renderGrid,
  open: open,
  close: close,
  toggle: toggle,
  isOpen: isOpen,
  bindEvents: bindEvents,
  hookDataApi: hookDataApi,
  wrapSaveModel: wrapSaveModel,
  subscribe: subscribe,
  onChange: subscribe,
  boot: boot
};
root.Wardrobe = API;
D.Wardrobe = API;
D.V153Wardrobe = API;

/* ---- 세이브 래핑은 스크립트 실행 즉시 (petland.js 의 DOMContentLoaded 부팅 → D.load 보다 먼저!) ---- */
try { hookDataApi(); } catch (e) {}
try { if (_game()) ensureState(); } catch (e) {}

/* ---- 자동 부팅 (DOM 준비 후) ---- */
try {
  var doc0 = root.document;
  if (doc0) {
    if (doc0.readyState === 'loading') doc0.addEventListener('DOMContentLoaded', function () { try { boot(); } catch (e) {} });
    else boot();
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
