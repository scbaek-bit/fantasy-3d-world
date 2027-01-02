/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.1 — 생활: 유틸리티 AI 카페 · 자유 카메라 · 상점/플리마켓 · 3D 썸네일 · 설정 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const THREE = window.THREE; const W = D.W; const UI = D.UI;
const $ = (s) => document.querySelector(s); const $$ = (s) => Array.from(document.querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = D.clamp, TAU = Math.PI * 2;
const Sfx = () => window.GameAudio || {};

/* ================================================================ 1) 3D GLB 썸네일 베이킹 */
W._thumbs = {};
W._dishGLB = {};
let _tr = null, _ts = null, _tc = null;
function thumbRig(){
  if (_tr) return;
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  /* v144: preserveDrawingBuffer:false — readPixels/toDataURL 은 _tr.render 직후 같은 태스크에서 동기 수행 */
  /* v172 병렬 5 (#71271): 모바일 antialias OFF(MSAA 백버퍼 절감) — 데스크톱만 antialias */
  _tr = new THREE.WebGLRenderer({ canvas: c, antialias: !(W && W.isMobile), alpha: true, preserveDrawingBuffer: false });
  _tr.setPixelRatio(1); _tr.setSize(128, 128, false); _tr.outputEncoding = THREE.sRGBEncoding; _tr.toneMapping = THREE.ACESFilmicToneMapping; _tr.toneMappingExposure = 1.15;
  _ts = new THREE.Scene(); if (W.envTex) _ts.environment = W.envTex;
  _ts.add(new THREE.HemisphereLight(0xffffff, 0x9fb8a8, 1.0));
  const dl = new THREE.DirectionalLight(0xfff2d8, 1.3); dl.position.set(2.5, 4, 3.5); _ts.add(dl);
  _tc = new THREE.PerspectiveCamera(30, 1, 0.05, 30);
}
function _thumbBlank(){
  /* v76(#50174): 실기기 WebGL 지연/실패 시 투명·백지 PNG를 캐시하지 않는다 (빈 흰 칸 방지) */
  try {
    const gl = _tr && _tr.getContext ? _tr.getContext() : null; if (!gl) return false;
    const w = _tr.domElement.width, h = _tr.domElement.height; if (!(w > 0 && h > 0)) return false;
    const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    let solid = 0, colored = 0;
    for (let i = 0; i < px.length; i += 4) { const a = px[i + 3]; if (a > 24) { solid++; if (a > 40 && (px[i] < 236 || px[i + 1] < 236 || px[i + 2] < 236)) colored++; } }
    return solid < 6 || colored < 6;
  } catch (e) { return false; }
}
function bakeThumb(key, obj, opt){
  opt = opt || {};
  try {
    thumbRig();
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj); const sz = new THREE.Vector3(); box.getSize(sz);
    const ctr = new THREE.Vector3(); box.getCenter(ctr);
    const maxD = Math.max(sz.x, sz.y, sz.z) || 1; const dist = maxD * 1.75 + 0.4;
    const wrap = new THREE.Group(); obj.position.sub(ctr); wrap.add(obj); wrap.rotation.y = opt.ry != null ? opt.ry : 0.55; _ts.add(wrap);
    _tc.position.set(dist * 0.42, maxD * 0.55, dist * 0.9); _tc.lookAt(0, 0, 0);
    _tr.render(_ts, _tc);
    if (_thumbBlank()) { _ts.remove(wrap); return ''; }
    const url = _tr.domElement.toDataURL('image/png');
    _ts.remove(wrap); W._thumbs[key] = url; return url;
  } catch (e) { return ''; }
}
W.assetThumb = function(key){ return W._thumbs[key] || ''; };
/* v172 병렬 5 (#71271): 썸네일 베이킹 종료 시 보조 WebGL 컨텍스트 즉시 해제(dispose+forceContextLoss) — 필요하면 thumbRig() 가 다시 만든다 */
W.releaseThumbRig = function(){
  try { if (_tr) { _tr.dispose(); try { _tr.forceContextLoss(); } catch (e) {} } } catch (e) {}
  _tr = null; _ts = null; _tc = null;
  return true;
};
W.bakeThumbs = function(){ try {
  // 가구
  Object.keys(D.FURN_BY_ID).forEach(id => {
    const gltf = W.ASSETS.furn[id]; if (!gltf || W._thumbs['furn:' + id]) return;
    try { const m = THREE.SkeletonUtils.clone(gltf.scene); m.traverse(o => { if (o.isMesh) { o.castShadow = false; o.frustumCulled = false; } }); const b = new THREE.Box3().setFromObject(m); const s = 1 / Math.max(0.01, b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z); m.scale.setScalar(s); bakeThumb('furn:' + id, m); } catch (e) {}
  });
  // 음식 (dishGLB + food_dinner)
  // v9.2: 매운 구이(빨간 스튜) · 달빛 수프(푸른 수프볼) — 서로 다른 GLB + 색조/각도로 썸네일 확실히 구분
  D.DISH_ORDER.forEach(id => { const g = W._dishGLB[id]; if (!g) return; try { const m = THREE.SkeletonUtils.clone(g.scene); const tint = D.DISHES[id].thumbTint;
    m.traverse(o => { if (o.isMesh) { o.frustumCulled = false; if (tint != null && o.material && o.material.color) { try { o.material = o.material.clone(); o.material.color.lerp(new THREE.Color(tint), 0.62); if (o.material.emissive) { o.material.emissive = new THREE.Color(tint); o.material.emissiveIntensity = 0.22; } } catch (er) {} } } });
    const b = new THREE.Box3().setFromObject(m); m.scale.setScalar(1 / Math.max(0.01, b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z)); bakeThumb('dish:' + id, m, { ry: id === 'moon' ? 2.35 : id === 'spicy' ? 1.15 : 0.55 }); } catch (e) {} });
  // 장비 (클래스별 무기 소품)
  if (D.HERO_ORDER) D.HERO_ORDER.forEach(cls => { if (W._thumbs['gear:' + cls]) return; if (W.makeClassHero) { try { const h = W.makeClassHero(cls, { height: 1.42 }); if (h) { h.group.rotation.y = 0; bakeThumb('gear:' + cls, h.group, { ry: 0.4 }); } } catch (e) {} } });
  } finally { try { W.releaseThumbRig(); } catch (e) {} }
};
W.loadLifeAssets = function(){
  return new Promise((res) => {
    try {
      const loader = new THREE.GLTFLoader(); const files = { golden: 'assets/cook/food_burger.glb', spicy: 'assets/cook/food_stew.glb', moon: 'assets/cook/stew_bowl.glb' };
      let left = Object.keys(files).length;
      Object.keys(files).forEach(id => loader.load(files[id], g => { W._dishGLB[id] = g; if (--left <= 0) res(true); }, undefined, () => { if (--left <= 0) res(true); }));
      if (!left) res(true);
    } catch (e) { res(false); }
  });
};
W.initLife = function(){ try { W.bakeThumbs(); } catch (e) {} };

/* ================================================================ 2) 시장 경제 & 상점 · 플리마켓 */
const MARKET = W.market = {
  RARITY_PRICE: { common: 1, uncommon: 1, rare: 1, legendary: 1, mythic: 1 },
  fluct(day, key){ let h = 2166136261; const s = (day || 1) + '|' + key; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } const u = ((h >>> 0) % 1000) / 999; return +(0.82 + u * 0.46).toFixed(2); },
  day(){ return D.game.daily.day || 1; },
  basePrice(kind, id){
    if (kind === 'furn') return (D.FURN_BY_ID[id] && D.FURN_BY_ID[id].cost) || 60;
    if (kind === 'dish') return ({ golden: 120, spicy: 80, moon: 95 }[id] || 80);
    if (kind === 'gear') { const c = D.HERO_CLASSES[id]; return c ? 40 + c.atk * 4 : 60; }
    if (kind === 'pet') return 200;
    return 50;
  },
  info(kind, id){
    const base = MARKET.basePrice(kind, id); const f = MARKET.fluct(MARKET.day(), kind + ':' + id); const price = Math.max(1, Math.round(base * f));
    return { base, fluct: f, price, dir: f > 1.02 ? '▲' : f < 0.98 ? '▼' : '=', pct: Math.round((f - 1) * 100) };
  },
  owned(kind, id){
    const g = D.game;
    if (kind === 'furn') { const o = g.furniture[id]; return o ? o.n : 0; }
    if (kind === 'dish') return g.dishes[id] || 0;
    if (kind === 'gear') return 1; // 장비 강화 재료 대용
    return 0;
  },
  valid(kind, id){
    const defs = kind === 'furn' ? D.FURN_BY_ID : kind === 'dish' ? D.DISHES : kind === 'gear' ? D.HERO_CLASSES : null;
    return !!(defs && Object.prototype.hasOwnProperty.call(defs,id) && defs[id]);
  },
  tradeable(kind, id){ return (kind === 'furn' || kind === 'dish') && MARKET.valid(kind,id); },
  takeStock(kind,id){
    if (!MARKET.tradeable(kind,id)) return {ok:false,reason:'invalid'};
    const g=D.game;
    if (kind === 'furn') {
      const o=g.furniture[id], placed=Object.values(g.furnSlots).filter(x=>x===id).length;
      if (!o || !Number.isSafeInteger(o.n) || o.n<=0) return {ok:false,reason:'none'};
      if (placed>=o.n) return {ok:false,reason:'placed'};
      o.n--;
    } else {
      if (!Number.isSafeInteger(g.dishes[id]) || g.dishes[id]<=0) return {ok:false,reason:'none'};
      g.dishes[id]--;
    }
    return {ok:true};
  },
  sellNPC(kind, id){
    const g = D.game;
    const stock=MARKET.takeStock(kind,id); if(!stock.ok)return stock;
    const inf = MARKET.info(kind, id);
    const rate = 0.65 + Math.random() * 0.1; const gain = Math.round(inf.price * rate);
    g.coins += gain; D.trackDaily('coinsEarned', gain);
    g.market.resaleRack.push({ kind, id, price: inf.price, ts: Date.now() });
    if (g.market.resaleRack.length > 12) g.market.resaleRack.shift();
    D.save(); return { ok: true, gain, market: inf.price };
  },
  buyResale(idx){
    const g = D.game; const it = g.market.resaleRack[idx];
    if (!it || !MARKET.tradeable(it.kind,it.id) || !Number.isSafeInteger(it.price) || it.price<=0) return { ok:false,reason:'invalid' };
    if (g.coins < it.price) return { ok: false, reason: 'coins' };
    if (!MARKET.grant(it.kind, it.id)) return {ok:false,reason:'invalid'};
    g.coins -= it.price; g.market.resaleRack.splice(idx, 1); D.save(); return { ok: true, item: it };
  },
  buyShop(kind, id){
    const g = D.game;
    if (!MARKET.valid(kind,id)) return {ok:false,reason:'invalid'};
    if (kind === 'furn') {
      if (D.furnLocked(id)) return {ok:false,reason:'locked'};
      if (MARKET.owned(kind,id)>=D.FURN_BY_ID[id].max) return {ok:false,reason:'max'};
    }
    if (kind === 'gear' && (!W.heroGearUp || (g.hero && g.hero.gearLv>=10))) return {ok:false,reason:'max'};
    const inf = MARKET.info(kind, id); if (g.coins < inf.price) return { ok: false, reason: 'coins', price: inf.price };
    g.coins -= inf.price;
    if (kind === 'furn') { MARKET.grant(kind,id); const sl = D.freeSlot(id); if (sl) g.furnSlots[sl] = id; }
    else if (kind === 'dish') MARKET.grant(kind,id);
    else if (kind === 'gear') W.heroGearUp(1);
    D.save(); return { ok: true, price: inf.price };
  },
  grant(kind, id){
    if (!MARKET.tradeable(kind,id)) return false;
    const g = D.game;
    if (kind === 'furn') { if (!g.furniture[id]) g.furniture[id] = { n: 0, lv: 1 }; g.furniture[id].n += 1; }
    else g.dishes[id] = (g.dishes[id] || 0) + 1;
    return true;
  },
  list(kind, id, price){
    const g = D.game; price = Math.round(Number(price));
    if (!Number.isSafeInteger(price) || price<=0) return { ok: false, reason: 'price' };
    const stock=MARKET.takeStock(kind,id); if(!stock.ok)return stock;
    const stem='L'+Date.now().toString(36)+'-'+Math.floor(Math.random()*0x100000000).toString(36);
    let lid=stem, suffix=0;
    while(g.market.listings.some(l=>l.lid===lid)) lid=stem+'-'+(++suffix);
    const it = { lid, kind, id, price, ts: Date.now(), mine: true };
    g.market.listings.push(it); g.market.listedCount++;
    if (W.multiplayer && W.multiplayer.send) { try { W.multiplayer.broadcast && W.multiplayer.broadcast({ t: 'list', item: it }); } catch (e) {} }
    D.save(); return { ok: true, listing: it };
  },
  cancel(lid){ const g = D.game; const i = g.market.listings.findIndex(l => l.lid === lid && l.mine !== false); if (i < 0) return false; const it = g.market.listings[i]; if (it.npc === false) { g.market.listings.splice(i, 1); D.save(); return true; } if (!MARKET.grant(it.kind, it.id)) return false; g.market.listings.splice(i, 1); D.save(); return true; },
  npcTick(){ // 마을 구매자 NPC가 적정가(≤115%) 매물을 주기적으로 구매
    const g = D.game; if (!g.market.listings.length) return null;
    const cands = g.market.listings.filter(l => l.mine && MARKET.tradeable(l.kind,l.id) && Number.isSafeInteger(l.price) && l.price>0 && l.price <= MARKET.info(l.kind, l.id).price * 1.15);
    if (!cands.length || Math.random() > 0.35) return null;
    const it = cands[(Math.random() * cands.length) | 0]; g.coins += it.price; D.trackDaily('coinsEarned', it.price); g.market.listings = g.market.listings.filter(l => l !== it); g.market.npcBought++; D.save();
    UI.toast('플리마켓 · 마을 손님이 「' + MARKET.name(it.kind, it.id) + '」을(를) ' + it.price + '코인에 구매했어요!', 'good');
    return it;
  },
  name(kind, id){ if (kind === 'furn') return (D.FURN_BY_ID[id] || {}).ko || id; if (kind === 'dish') return (D.DISHES[id] || {}).ko || id; if (kind === 'gear') return (D.HERO_CLASSES[id] || {}).ko + ' 장비'; return id; }
};
setInterval(() => { try { if (D.game && D.game.market) MARKET.npcTick(); } catch (e) {} }, 14000);

/* ---------------- 상점 UI ---------------- */
const SHOP = W.shopUI = { open: false, tab: 'all', sort: 'pop' };
/* v77: 상점 · 플리마켓 3D 아이콘 — 무기(클래스)별 선명한 정적 3D 아이콘 + 가구·음식·변경권 정적 3D 폴백 (v76 도감 매핑과 동일 톤) */
const SHOP_ART = 'assets/artpack/';
/* v132: 상점 '장비 강화' 12클래스 = 각 클래스 전설(상위) 장비 아이콘 1:1 (D.equipIcon(id+'_w2')) */
const SHOP_GEAR_ART = {
  knight: 'assets/icons/chibi/128/dragon_blade.png?v=173', barbarian: 'assets/icons/chibi/128/halberd.png?v=173', mage: 'assets/icons/chibi/128/phoenix_staff.png?v=173', rogue: 'assets/icons/chibi/128/wind_dagger.png?v=173',
  ranger: 'assets/icons/chibi/128/thunder_bow.png?v=173', paladin: 'assets/icons/chibi/128/holy_hammer.png?v=173', ninja: 'assets/icons/chibi/128/blowgun.png?v=173', witch: 'assets/icons/chibi/128/star_wand.png?v=173',
  blackknight: 'assets/icons/chibi/128/frost_spear.png?v=173', vampire: 'assets/icons/chibi/128/dagger.png?v=173', druid: 'assets/icons/chibi/128/crystal_orb.png?v=173', cleric: 'assets/icons/chibi/128/spell_tome.png?v=173'
};
const SHOP_TICKET_ART = { clsChange: 'assets/icons/chibi/128/ticket_class.png?v=173', nameChange: 'assets/icons/chibi/128/ticket_name.png?v=173' };
const SHOP_FURN_FB = {
  rug: SHOP_ART + 'extras/pillow.webp', chair: SHOP_ART + 'map-props/forest_stall.webp', table: SHOP_ART + 'extras/tea.webp', plant: SHOP_ART + 'map-props/desert_cactus.webp',
  lamp: SHOP_ART + 'map-props/swamp_lantern.webp', burger: SHOP_ART + 'extras/sandwich.webp', shelf: SHOP_ART + 'map-props/forest_stall.webp', counter: SHOP_ART + 'map-props/volcano_smith.webp',
  sofa: SHOP_ART + 'suika/slipper.webp', bed: SHOP_ART + 'map-props/snow_cabin.webp', books: SHOP_ART + 'suika/book.webp', ptable: SHOP_ART + 'extras/latte.webp',
  cushion: SHOP_ART + 'extras/pillow.webp', stove: SHOP_ART + 'extras/croissant.webp', armchair: SHOP_ART + 'map-props/forest_cottage.webp', gtable: SHOP_ART + 'suika/cake.webp',
  sweet: SHOP_ART + 'suika/teacup.webp', treatstand: SHOP_ART + 'mechanics/cupcake.webp', melonpot: SHOP_ART + 'suika/watermelon_king.webp', molehill: SHOP_ART + 'map-props/swamp_hut.webp'
};
const SHOP_DISH_FB = { golden: 'assets/icons/chibi/128/burger_gold.png?v=173', spicy: 'assets/icons/chibi/128/spicy_grill.png?v=173', moon: 'assets/icons/chibi/128/soup_bowl.png?v=173' };
const SHOP_FB = { furn: SHOP_ART + 'extras/pillow.webp', dish: 'assets/icons/chibi/128/spicy_grill.png?v=173', gear: 'assets/icons/chibi/128/sword.png', ticket: 'assets/icons/chibi/128/ticket_class.png?v=173' };
function shopFb(kind, id){ return kind === 'gear' ? (D.equipIconSrc ? D.equipIconSrc(id + '_w2') : (D.equipIcon ? ('assets/icons/chibi/128/' + D.equipIcon(id + '_w2') + '.png?v=173') : (SHOP_GEAR_ART[id] || SHOP_FB.gear))) : kind === 'ticket' ? (SHOP_TICKET_ART[id] || SHOP_FB.ticket) : kind === 'furn' ? (SHOP_FURN_FB[id] || SHOP_FB.furn) : kind === 'dish' ? (SHOP_DISH_FB[id] || SHOP_FB.dish) : SHOP_FB.gear; }
function thumbHtml(kind, id){
  const fb = shopFb(kind, id);
  /* 무기·변경권은 정적 아이콘 고정(런타임 bake 의존 0) — v133: 음식 3종도 치비 PNG 고정(카페·가방과 같은 화풍), 가구만 실제 3D 썸네일 우선 + 정적 3D 폴백 */
  if (kind === 'gear' || kind === 'ticket' || kind === 'dish') return '<img class="shop-thumb shop-3d" src="' + fb + '" alt="" data-shop-fb="' + fb + '" draggable="false">';
  const u = (W.assetThumb && W.assetThumb(kind + ':' + id)) || '';
  return '<img class="shop-thumb shop-3d" src="' + (u || fb) + '" alt="" data-shop-fb="' + fb + '" data-shop-k="' + kind + '" data-shop-id="' + id + '"' + (u ? ' data-shop-bake="1"' : '') + ' draggable="false">';
}
let _shopProbeCv = null, _shopRaf = 0, _shopLate1 = 0, _shopLate2 = 0;
function shopBadBake(im){
  try {
    if (!im || !im.complete || !(im.naturalWidth > 0)) return false;
    if ((im.getAttribute('src') || '').indexOf('data:') !== 0) return false;
    if (!_shopProbeCv) { _shopProbeCv = document.createElement('canvas'); _shopProbeCv.width = _shopProbeCv.height = 20; }
    const x = _shopProbeCv.getContext('2d', { willReadFrequently: true }); if (!x) return false;
    x.clearRect(0, 0, 20, 20); x.drawImage(im, 0, 0, 20, 20);
    const d = x.getImageData(0, 0, 20, 20).data; let solid = 0, colored = 0;
    for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; if (a > 24) { solid++; if (a > 40 && (d[i] < 236 || d[i + 1] < 236 || d[i + 2] < 236)) colored++; } }
    return solid < 6 || colored < 6;
  } catch (e) { return false; }
}
function shopSwapFb(im){
  try { const fb = im && im.getAttribute ? im.getAttribute('data-shop-fb') : ''; if (fb && im.getAttribute('src') !== fb) { im.setAttribute('src', fb); im.classList.add('shop-fb'); im.setAttribute('data-shop-nobake', '1'); im.removeAttribute('data-shop-bake'); return true; } } catch (e) {}
  return false;
}
function shopSweep(){
  try {
    const ims = document.querySelectorAll('#shopBody img.shop-3d[data-shop-fb]');
    for (let i = 0; i < ims.length; i++) {
      const im = ims[i];
      if (!im._shWatch) {
        im._shWatch = true;
        im.addEventListener('error', function () { shopSwapFb(this); });
        im.addEventListener('load', function () { try { if (this.getAttribute('data-shop-bake') && shopBadBake(this)) shopSwapFb(this); } catch (e) {} });
      }
      if (im.complete && im.naturalWidth > 0 && im.getAttribute('data-shop-bake') && shopBadBake(im)) shopSwapFb(im);
    }
  } catch (e) {}
}
/* 늦게 구워진 3D 썸네일이 준비되면 정적 폴백 → 실제 3D 썸네일로 교체 (렌더/스크롤 유지) */
function shopUpgradeThumbs(){
  try {
    const ims = document.querySelectorAll('#shopBody img.shop-3d[data-shop-k]');
    for (let i = 0; i < ims.length; i++) {
      const im = ims[i]; if (im.getAttribute('data-shop-bake') || im.getAttribute('data-shop-nobake')) continue;
      const k = im.getAttribute('data-shop-k'), id = im.getAttribute('data-shop-id'); if (!k || !id) continue;
      const u = W.assetThumb ? W.assetThumb(k + ':' + id) : '';
      if (u && u.indexOf('data:') === 0 && u !== im.getAttribute('src')) { im.setAttribute('src', u); im.setAttribute('data-shop-bake', '1'); im.classList.remove('shop-fb'); }
    }
    shopSweep();
  } catch (e) {}
}
function shopSchedule(){
  try { cancelAnimationFrame(_shopRaf); } catch (e) {}
  try { clearTimeout(_shopLate1); clearTimeout(_shopLate2); } catch (e) {}
  _shopRaf = requestAnimationFrame(function () { shopUpgradeThumbs(); _shopLate1 = setTimeout(function () { shopUpgradeThumbs(); _shopLate2 = setTimeout(shopUpgradeThumbs, 1100); }, 360); });
}
document.addEventListener('error', function (e) { const t = e && e.target; if (!t || t.tagName !== 'IMG' || !t.closest || !t.closest('#shopBody')) return; shopSwapFb(t); }, true);
W.openShop = function(tab, sort){ SHOP.open = true; if (tab) SHOP.tab = tab; if (sort) SHOP.sort = sort; W.renderShop(); const m = $('#shopModal'); if (m) { m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); } try { Sfx().open && Sfx().open(); } catch (e) {} };
W.closeShop = function(){ SHOP.open = false; const m = $('#shopModal'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); } };
function shopItems(){
  const g = D.game; const out = [];
  if (SHOP.tab === 'all' || SHOP.tab === 'furn') Object.keys(D.FURN_BY_ID).forEach(id => { const f = D.FURN_BY_ID[id]; if (f.limited === 'petdoku' && !(g.arcade.blueprints > 0)) return; const inf = MARKET.info('furn', id); out.push({ kind: 'furn', id, ko: f.ko, desc: f.desc || '', img: thumbHtml('furn', id), price: inf.price, inf, charm: f.charm, need: f.needIcon, locked: D.furnLocked(id), owned: MARKET.owned('furn', id) }); });
  if (SHOP.tab === 'all' || SHOP.tab === 'dish') D.DISH_ORDER.forEach(id => { const d = D.DISHES[id]; const inf = MARKET.info('dish', id); out.push({ kind: 'dish', id, ko: d.ko, desc: '펫 진화 · XP ' + d.xp, img: thumbHtml('dish', id), price: inf.price, inf, charm: 0, need: 'hunger', owned: MARKET.owned('dish', id) }); });
  if (SHOP.tab === 'all' || SHOP.tab === 'gear') D.HERO_ORDER.forEach(id => { const c = D.HERO_CLASSES[id]; const inf = MARKET.info('gear', id); out.push({ kind: 'gear', id, ko: c.ko + ' 장비 강화', desc: c.weapon + ' → ATK·속도 강화', img: thumbHtml('gear', id), price: inf.price, inf, charm: 0, need: 'gear', grade: c.atk, owned: 0 }); });
  /* v9.8-C Rule #17: 클래스 변경권 · 닉네임 변경권 (상점에서 코인으로 구매 → 캐릭터 선택/이름 변경 시 1장 소모) */
  if (SHOP.tab === 'all' || SHOP.tab === 'ticket') {
    const tk = g.shop || {};
    out.push({ kind: 'ticket', id: 'clsChange', ko: '클래스 변경권', desc: '캐릭터(클래스·의상 색)를 한 번 바꿀 수 있어요', img: thumbHtml('ticket', 'clsChange'), price: 400, inf: { base: 400, dir: '·', pct: 0 }, charm: 0, need: 'gear', owned: tk.clsChange || 0 });
    out.push({ kind: 'ticket', id: 'nameChange', ko: '닉네임 변경권', desc: '모험가 이름을 한 번 바꿀 수 있어요', img: thumbHtml('ticket', 'nameChange'), price: 250, inf: { base: 250, dir: '·', pct: 0 }, charm: 0, need: 'gear', owned: tk.nameChange || 0 });
  }
  // NPC 재판매 랙
  if (SHOP.tab === 'all' || SHOP.tab === 'furn' || SHOP.tab === 'dish') g.market.resaleRack.forEach((r, i) => { out.push({ kind: r.kind, id: r.id, ko: MARKET.name(r.kind, r.id), desc: 'NPC 재판매 · 100% 시세', img: thumbHtml(r.kind, r.id), price: r.price, inf: MARKET.info(r.kind, r.id), resaleIdx: i, need: 'resale', owned: 0 }); });
  const s = SHOP.sort;
  if (s === 'priceAsc') out.sort((a, b) => a.price - b.price); else if (s === 'priceDesc') out.sort((a, b) => b.price - a.price); else if (s === 'charm') out.sort((a, b) => (b.charm + (b.grade || 0)) - (a.charm + (a.grade || 0))); else out.sort((a, b) => (b.owned > 0 ? 1 : 0) - (a.owned > 0 ? 1 : 0) || (b.charm || 0) - (a.charm || 0));
  return out;
}
W.renderShop = function(){
  const body = $('#shopBody'); if (!body) return; const g = D.game;
  const sc = $('#shopCoin'); if (sc) sc.textContent = '코인 ' + g.coins;
  const tabs = [['all', '전체'], ['furn', '가구'], ['dish', '음식'], ['gear', '장비'], ['ticket', '변경권'], ['flea', '플리마켓']];
  const sorts = [['pop', '인기순'], ['priceAsc', '낮은 가격순'], ['priceDesc', '높은 가격순'], ['charm', '매력도/등급순']];
  let html = '<div class="shop-tabs">' + tabs.map(([k, v]) => '<button type="button" class="shop-tab ' + (SHOP.tab === k ? 'on' : '') + '" data-shop-tab="' + k + '">' + v + '</button>').join('') + '</div>';
  if (SHOP.tab !== 'flea') {
    html += '<div class="shop-sorts"><span>정렬</span>' + sorts.map(([k, v]) => '<button type="button" class="sort-pill ' + (SHOP.sort === k ? 'on' : '') + '" data-shop-sort="' + k + '">' + v + '</button>').join('') + '</div>';
    html += '<div class="shop-grid">' + shopItems().map((it, i) => {
      const fl = it.inf; const needIc = { hunger: 'cup', fun: 'spark', social: 'users', energy: 'moon', gear: 'sword', resale: 'shop' }[it.need] || 'spark';
      return '<div class="shop-card' + (it.resaleIdx != null ? ' resale' : '') + '">' + it.img +
        '<div class="sc-main"><b>' + esc(it.ko) + (it.owned ? ' <em class="own">보유 ' + it.owned + '</em>' : '') + (it.locked ? ' <em class="lock">도감 ' + ((D.FURN_BY_ID[it.id] && D.FURN_BY_ID[it.id].lockedCodex) || 6) + '/' + D.PET_KEYS.length + '</em>' : '') + '</b>' +
        '<span class="sc-desc">' + UI.icon(needIc) + esc(it.desc) + '</span>' +
        '<span class="sc-price">' + UI.icon('coin') + '<b>' + it.price + '</b><em class="fluct ' + (fl.dir === '▲' ? 'up' : fl.dir === '▼' ? 'down' : '') + '">시세 ' + fl.base + ' ' + (fl.dir === '=' ? '' : UI.icon('arrow_updown')) + (fl.pct > 0 ? '+' : '') + fl.pct + '%</em>' + (it.charm ? '<i>매력 +' + it.charm + '</i>' : '') + '</span></div>' +
        '<div class="sc-btns">' + (it.resaleIdx != null ? '<button type="button" class="cp-btn small" data-shop-buyresale="' + it.resaleIdx + '">' + UI.icon('coin') + '구매</button>' : '<button type="button" class="cp-btn small" data-shop-buy="' + it.kind + ':' + it.id + '"' + (it.locked ? ' disabled' : '') + '>' + UI.icon('coin') + '구매</button>') +
        (it.kind !== 'gear' && it.kind !== 'ticket' && it.resaleIdx == null && it.owned > 0 ? '<button type="button" class="cp-btn small ghost" data-shop-sellnpc="' + it.kind + ':' + it.id + '">NPC 판매 ' + Math.round(it.price * 0.7) + '</button>' : '') + '</div></div>';
    }).join('') + '</div>';
  } else {
    const mine = g.market.listings;
    html += '<div class="flea-note glass">' + UI.icon('users') + '플리마켓 — 적정가(시세 115% 이하) 매물은 마을 손님이 주기적으로 사 가요! 멀티 방에 있으면 친구와 실시간 공유돼요.</div>';
    html += '<div class="flea-list">' + (mine.length ? mine.map(l => { const inf = MARKET.info(l.kind, l.id); return '<div class="flea-item">' + thumbHtml(l.kind, l.id) + '<div class="fi-main"><b>' + esc(MARKET.name(l.kind, l.id)) + '</b><span>등록가 <b>' + l.price + '</b> 코인 · 평균 시세 ' + inf.price + ' (' + (l.price <= inf.price * 1.15 ? '적정가' : '고가') + ')</span></div><button type="button" class="cp-btn small ghost" data-flea-cancel="' + l.lid + '">취소</button></div>'; }).join('') : '<div class="flea-empty">등록한 매물이 없어요. 아래에서 여분 아이템을 골라 등록해 보세요!</div>') + '</div>';
    html += '<div class="flea-sell"><b>내 물건 등록하기 (보유 아이템)</b><div class="flea-sell-row">';
    const opts = [];
    Object.keys(g.furniture).forEach(id => { if (g.furniture[id].n > 0) opts.push({ kind: 'furn', id, label: D.FURN_BY_ID[id].ko + ' ×' + g.furniture[id].n }); });
    D.DISH_ORDER.forEach(id => { if ((g.dishes[id] || 0) > 0) opts.push({ kind: 'dish', id, label: D.DISHES[id].ko + ' ×' + g.dishes[id] }); });
    html += '<select id="fleaItemSel">' + opts.map(o => { const inf = MARKET.info(o.kind, o.id); return '<option value="' + o.kind + ':' + o.id + '" data-price="' + inf.price + '">' + esc(o.label) + ' · 시세 ' + inf.price + '</option>'; }).join('') + '</select>';
    html += '<input id="fleaPrice" type="number" min="1" placeholder="등록가"><button type="button" class="cp-btn small" id="fleaListBtn">등록</button></div></div>';
  }
  body.innerHTML = html; try { shopSweep(); shopSchedule(); } catch (e) {} try { Sfx().click && Sfx().click(); } catch (e) {}
};
W.bindShop = function(){
  const m = $('#shopModal'); if (!m) return;
  m.addEventListener('click', (e) => {
    if (e.target === m || e.target.closest('#shopClose')) { W.closeShop(); return; }
    const tab = e.target.closest('[data-shop-tab]'); if (tab) { SHOP.tab = tab.getAttribute('data-shop-tab'); W.renderShop(); return; }
    const so = e.target.closest('[data-shop-sort]'); if (so) { SHOP.sort = so.getAttribute('data-shop-sort'); W.renderShop(); return; }
    const buy = e.target.closest('[data-shop-buy]'); if (buy) { const [k, id] = buy.getAttribute('data-shop-buy').split(':');
      if (k === 'ticket') { const gg = D.game; const price = id === 'clsChange' ? 400 : 250; const ko = id === 'clsChange' ? '클래스 변경권' : '닉네임 변경권'; gg.shop = gg.shop || {}; if ((gg.coins || 0) < price) { UI.toast('코인이 부족해요!', 'warn'); return; } gg.coins -= price; gg.shop[id] = (gg.shop[id] || 0) + 1; D.save(); UI.toast('「' + ko + '」 구매 완료! (-' + price + ' 코인)', 'good'); try { Sfx().coin && Sfx().coin(); } catch (er) {} W.renderShop(); UI.refreshHud(); return; }
      const r = MARKET.buyShop(k, id); if (!r.ok) UI.toast(r.reason === 'coins' ? '코인이 부족해요!' : r.reason === 'locked' ? '아직 해금되지 않은 아이템이에요.' : r.reason === 'max' ? '이미 보유 또는 강화 한도에 도달했어요.' : '구매할 수 없어요.', 'warn'); else { UI.toast('「' + MARKET.name(k, id) + '」 구매 완료! (-' + r.price + ' 코인)', 'good'); try { Sfx().coin && Sfx().coin(); } catch (er) {} W.renderShop(); UI.refreshHud(); if (W.rebuildCafeFurniture) W.rebuildCafeFurniture(k === 'furn' ? id : null); } return; }
    const br = e.target.closest('[data-shop-buyresale]'); if (br) { const r = MARKET.buyResale(+br.getAttribute('data-shop-buyresale')); if (!r.ok) UI.toast('코인이 부족해요!', 'warn'); else { UI.toast('NPC 재판매 상품 구매 완료!', 'good'); try { Sfx().coin && Sfx().coin(); } catch (er) {} W.renderShop(); UI.refreshHud(); } return; }
    const sn = e.target.closest('[data-shop-sellnpc]'); if (sn) { const [k, id] = sn.getAttribute('data-shop-sellnpc').split(':'); const r = MARKET.sellNPC(k, id); if (!r.ok) UI.toast(r.reason === 'placed' ? '배치된 마지막 가구는 먼저 보관해 주세요.' : '보유 아이템이 없어요.', 'warn'); else { UI.toast('NPC 즉시 판매! +' + r.gain + ' 코인 (NPC 재판매 등록가 ' + r.market + ')', 'good'); W.renderShop(); UI.refreshHud(); if (W.rebuildCafeFurniture) W.rebuildCafeFurniture(); } return; }
    const fc = e.target.closest('[data-flea-cancel]'); if (fc) { MARKET.cancel(fc.getAttribute('data-flea-cancel')); W.renderShop(); UI.refreshHud(); return; }
    if (e.target.closest('#fleaListBtn')) { const sel = $('#fleaItemSel'); const price = $('#fleaPrice'); if (!sel || !sel.value) { UI.toast('등록할 아이템이 없어요.', 'warn'); return; } const [k, id] = sel.value.split(':'); const r = MARKET.list(k, id, price && price.value ? price.value : Math.round(MARKET.info(k, id).price * 1.1)); if (!r.ok) UI.toast(r.reason === 'placed' ? '배치된 가구는 먼저 보관해 주세요.' : r.reason === 'price' ? '올바른 가격을 입력해 주세요.' : '등록 가능한 아이템이 없어요.', 'warn'); else { UI.toast('「' + MARKET.name(k, id) + '」 ' + r.listing.price + '코인으로 등록했어요!', 'good'); W.renderShop(); UI.refreshHud(); } return; }
  });
  const sel = document; sel.addEventListener('change', (e) => { if (e.target && e.target.id === 'fleaItemSel') { const p = $('#fleaPrice'); const o = e.target.selectedOptions[0]; if (p && o) p.value = Math.round((+o.getAttribute('data-price') || 60) * 1.1); } });
};

/* ================================================================ 3) 카페 유틸리티 AI (The Sims 스타일) */
const TRAITS = {
  playful: { ko: '장난꾸러기', mod: { fun: 1.35, social: 1.1, energy: 0.95, scuffle: 1.25 } },
  glutton: { ko: '먹보', mod: { hunger: 1.6, fun: 0.9, social: 0.9, energy: 1.0, scuffle: 0.8 } },
  grumpy: { ko: '까칠이', mod: { fun: 0.85, social: 0.75, hunger: 1.05, energy: 1.05, scuffle: 1.5 } },
  sweet: { ko: '다정이', mod: { social: 1.5, fun: 1.05, hunger: 1.0, energy: 1.0, scuffle: 0.5 } },
  timid: { ko: '겁쟁이', mod: { fun: 0.9, social: 0.85, hunger: 1.0, energy: 1.2, scuffle: 0.15 } },
  rival: { ko: '호승심', mod: { fun: 1.15, social: 1.0, hunger: 0.95, energy: 1.0, scuffle: 1.45 } }
};
D.PET_TRAITS = TRAITS;
const CHATTER = D.PET_CHATTER = {
  roast: ['주인님 또 간식 까먹었지?!', '이 카페 인테리어… 음… 노코멘트.', '주인님 조이스틱 쓰는 거 귀엽던데?', '사진 찍어 줄게요? 아니면 도감이나 채워요~', '우리 집 서열 1위는 나야. 아시겠어?', '주인님은 카페 구경만 하고 손이 없어~', '그 레벨에 그 실력이야? …농담이야!', '오늘도 주인님 발소리에 다들 숨었어 ㅋㅋ', '간식 줄 때만 다정한 거 다 알아!'],
  affection: ['주인님 곁이 제일 편해!', '오늘 하루도 함께해서 행복해!', '우리 주인이 세상에서 제일 멋져!', '쓰다듬어 주면 꼬리가 저절로 흔들려~', '주인님이 만든 카페 진짜 최고야!', '오늘도 좋은 냄새가 나!'],
  banter: ['야, 내 자리 좀 비켜봐!', '너 또 간식 몰래 먹었지?!', '오늘 누가 제일 귀엽나 대회 열자!', '내 꼬리가 더 폭신한 거 아냐?', '우리 팀 누가 이길까? 내가 더 빨라!', '잠깐만, 내 춤 좀 보고 가!', '너 발바닥 자랑해 봐!'],
  skeleton: ['앗! 유령 손님이 왔어! 무서워 💧', '유령이 우리 간식을 노려! 받아라!', '야! 떠도는 손님, 그건 내 의자야!', '얘네 투명하다고 만만하게 보면 안 돼!', '쿵! 쾅! 우리 탐험대가 이기겠지!', '유령도 카페 손님이면 예의를 지켜야지!'],
  trick: ['재롱 1번! 빙그르르~', '보셨나요? 지금 한 바퀴요!', '짠! 폴짝 폴짝!', '이 춤 이름은… 나도 몰라!'],
  quarrel: ['시비 걸지 마! 나 지금 기분 좋아!', '누가 먼저 건드렸어?!', '봐라, 한 판 붙어?', '흥! 이 싸움은 내 승리다!'],
  hungry: ['배고파… 버거 냄새가 어디서 나지?', '주인님! 밥 시간 지났어요!', '저기 접시에서 뭔가 좋은 냄새가…'],
  sleepy: ['하암… 조금만 침대에서…', '나른해… 꿀잠 예약!']
};
function pick(a){ return a[(Math.random() * a.length) | 0]; }

const AI = W.cafeAI = { pets: [], skeleton: null, skeletonT: 0, selected: null, edit: false, editSel: null, preview: null, dragged: null, cam: { yaw: 0, pitch: 0.19, dist: 11.6, tx: 0, tz: 0 }, chatterT: 9 };
/* v144(#43957): 펫 터치 → 3D 클로즈업 포커스 + 배타 패널(인기 3·메뉴·주문 말풍선 자동 비움) */
W.cafeSelect = function(uid){ AI.selected = uid; try { if (W.cafe3dFocusEnter) W.cafe3dFocusEnter(uid); } catch (e) {} try { if (W.cafeDiet) W.cafeDiet.note('pet', true); } catch (e) {} W.renderCafePetCard(); return true; };
W.cafeDeselect = function(){ AI.selected = null; try { if (W.cafe3dFocusExit) W.cafe3dFocusExit(); } catch (e) {} try { if (W.cafeDiet) W.cafeDiet.note('pet', false); } catch (e) {} W.renderCafePetCard(); return true; };
/* v78(#41782): 일반 모드에서 가구를 탭하면 톡 튀며 이름·레벨 안내 (살아있는 공간 인터랙션) */
W.cafeTapFurn = function(slot){
  const Cf = W.cafe; const fm = Cf && Cf.furnMeshes && Cf.furnMeshes.find(f => f.slot === slot); if (!fm) return null;
  fm.bounce = 0.85;
  if (Cf.fx) Cf.fx.ring(fm.wrap.position.x, fm.wrap.position.z, { color: 0xffe08a, r0: 0.25, r1: 1.25, life: 0.4 });
  const def = D.FURN_BY_ID[fm.id]; if (def && UI.toast) UI.toast(def.ko + ' · Lv.' + (fm.lv || 1), 'good');
  try { Sfx().click && Sfx().click(); } catch (e) {}
  return fm.slot;
};
function needDeficit(n){ return Math.pow((100 - clamp(n, 0, 100)) / 100, 1.6); }
function cafeAdj(){ // 가구 광고(advertisement) 목록
  const out = []; const Cf = W.cafe; if (!Cf || !Cf.furnMeshes) return out;
  Cf.furnMeshes.forEach(fm => { const f = D.FURN_BY_ID[fm.id]; if (f && f.adv) out.push({ x: fm.wrap && fm.wrap.position ? fm.wrap.position.x : fm.pos.x, z: fm.wrap && fm.wrap.position ? fm.wrap.position.z : fm.pos.z, adv: f.adv, id: fm.id, lv: fm.lv || 1 }); });
  return out;
}
function scoreOption(p, opt, ads, curTarget){
  let s = 0; const mod = TRAITS[p.trait].mod;
  if (opt.kind === 'need') { s = needDeficit(p.needs[opt.need]) * opt.w * (mod[opt.need] || 1) * (1 + (opt.lv - 1) * 0.25) - Math.hypot(opt.x - p.x, opt.z - p.z) * 0.03; }
  else if (opt.kind === 'social') { s = needDeficit(p.needs.social) * 1.1 * (mod.social || 1) + 0.15 * (p.mood / 100) - Math.hypot(opt.x - p.x, opt.z - p.z) * 0.025; }
  else if (opt.kind === 'quarrel') { s = needDeficit(p.needs.fun) * 0.7 * (mod.scuffle || 1) + (p.trait === 'grumpy' || p.trait === 'rival' || p.trait === 'playful' ? 0.55 : -0.4); }
  else if (opt.kind === 'flee') { s = p.trait === 'timid' ? 1.6 : -1; }
  else if (opt.kind === 'wander') s = 0.22;
  if (curTarget && opt.key === curTarget) s += 0.2; // 히스테리시스(깜빡임 방지)
  return s;
}
W.cafeAIInit = function(){
  const Cf = W.cafe; if (!Cf) return; const rng = D._rng(Date.now() & 0xffff);
  AI.pets = Cf.pets.map((cp, i) => {
    const keys = Object.keys(TRAITS);
    return { uid: cp.uid, key: cp.ent.key, trait: keys[(i * 5 + Math.floor(rng() * 6)) % keys.length], needs: { hunger: 35 + rng() * 45, fun: 35 + rng() * 45, social: 35 + rng() * 45, energy: 35 + rng() * 45 }, mood: 60 + Math.floor(rng() * 25), target: null, cur: null, action: 'idle', actionT: 0, inside: true, line: '' };
  });
  AI.skeleton = null; AI.chatterT = 8; AI.selected = null; AI.greetT = 0.55; W.renderCafePetCard();
  if (Cf.visitors) Cf.visitors.forEach(() => {});
};
W.cafeSpawnSkeleton = function(){
  const Cf = W.cafe; if (!Cf || AI.skeleton) return null;
  let grp;
  /* v121: 카페 손님 = Quaternius Ultimate Monsters flying/ghost (유령 손님) — 사람형 해골 모델 제거 */
  let mc = null; try { mc = W.monClone ? W.monClone('flying/ghost', { h: 1.5, shadow: false, center: true }) : null; } catch (e) { mc = null; }
  if (mc) { grp = mc.group; if (mc.acts.idle) mc.acts.idle.play(); AI.skeletonMixer = mc.mixer; }
  else { grp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.2, 0.4), new THREE.MeshStandardMaterial({ color: 0xe8e4d8 })); grp.position.y = 0.6; AI.skeletonMixer = null; }
  grp.position.set(2.8, 0, 2.4); Cf.scene.add(grp);
  AI.skeleton = { group: grp, x: 2.8, z: 2.4, tx: -1.5, tz: -1.0, wait: 2.5, ph: Math.random() * 6, scuffle: 0 };
  UI.toast('유령 손님이 카페에 들어왔어요! 용감한 펫들은 시비를 걸지도 몰라요.', 'warn');
  return AI.skeleton;
};
W.cafeClearSkeleton = function(){ const Cf = W.cafe; if (AI.skeleton) { try { Cf.scene.remove(AI.skeleton.group); } catch (e) {} AI.skeleton = null; } };
W.updateCafeAI = function(dt){
  const Cf = W.cafe; if (!Cf || !Cf.pets) return;
  const t = Cf.t || 0; const ads = cafeAdj();
  /* v87: 카페 입장 인사 — 주인 펫·손님 말풍선/이모트를 1회 선명하게 띄운다 */
  if (AI.greetT > 0) {
    AI.greetT -= dt;
    if (AI.greetT <= 0) {
      const GL = ['어서 오세요, 주인님!', '오늘 카페 영업 시작!'];
      (Cf.pets || []).slice(0, 1).forEach((cp, i) => { setTimeout(() => { try { if (D.app && D.app.mode === 'cafe') { W.cafeBubble(cp, GL[0]); W.cafeEmote(cp, 'heart'); try { cp.pet.setState('cheer', { restart: true }); cp.cheerT = 0.7; } catch (e) {} } } catch (e) {} }, 0); });
      (Cf.visitors || []).slice(0, 1).forEach((v, i) => { setTimeout(() => { try { if (D.app && D.app.mode === 'cafe') { W.cafeBubble(v, '어서 와요! 좋은 냄새~'); W.cafeEmote(v, 'music'); } } catch (e) {} }, 2600); });
    }
  }
  // 스켈레톤 손님 행동
  if (AI.skeleton) {
    const sk = AI.skeleton; sk.wait -= dt;
    if (sk.wait <= 0) { sk.tx = -3.5 + Math.random() * 7; sk.tz = -2.5 + Math.random() * 5.5; sk.wait = 2.5 + Math.random() * 3; }
    const dx = sk.tx - sk.x, dz = sk.tz - sk.z, d = Math.hypot(dx, dz) || 1;
    if (d > 0.2) { sk.x += dx / d * 0.9 * dt; sk.z += dz / d * 0.9 * dt; }
    sk.group.position.set(sk.x, Math.abs(Math.sin(t * 5 + sk.ph)) * 0.12, sk.z); sk.group.rotation.y = Math.atan2(dx, dz); if (AI.skeletonMixer) AI.skeletonMixer.update(dt);
    sk.scuffle = Math.max(0, sk.scuffle - dt);
    if (Math.random() < dt * 0.05) W.cafeClearSkeleton();
  }
  if (Cf.visitors) { const sh = D.game.settings.showRemotePets !== false; Cf.visitors.forEach(v => { if (v.pet && v.pet.group.visible !== sh) v.pet.group.visible = sh; }); }
  for (let i = 0; i < AI.pets.length; i++) {
    const p = AI.pets[i]; const cp = Cf.pets.find(q => q.uid === p.uid); if (!cp) continue;
    // 욕구 감쇠
    p.needs.hunger = clamp(p.needs.hunger - dt * 0.62, 0, 100); p.needs.fun = clamp(p.needs.fun - dt * 0.5, 0, 100); p.needs.social = clamp(p.needs.social - dt * 0.42, 0, 100); p.needs.energy = clamp(p.needs.energy - dt * 0.38, 0, 100);
    p.mood = clamp(20 * 4 - (p.needs.hunger + p.needs.fun + p.needs.social + p.needs.energy) * 0.2 + 20, 0, 100); p.mood = clamp(Math.round(p.mood), 0, 100);
    // 행동 중
    if (p.action !== 'idle' && p.actionT > 0) {
      p.actionT -= dt;
      if (p.actionT <= 0) { p.action = 'idle'; cp.pet.setState('idle'); p.target = null; p.cur = null; cp._decT = 0.35; }
      continue;
    }
    p.x = cp.x; p.z = cp.z;
    if (cp._decT == null) cp._decT = 0; cp._decT -= dt;
    const arrived = !p.target || Math.hypot(cp.x - cp.tx, cp.z - cp.tz) < 0.4;
    /* v116: social 목표 완료 시 상대 펫 — 결정 블록 안 const ocp를 블록 밖에서 참조하던 ReferenceError(ocp is not defined) 수정 */
    const _socOther = AI.pets.filter(q => q.uid !== p.uid)[0]; const _socCp = _socOther && Cf.pets.find(q => q.uid === _socOther.uid);
    // 도착 → 다음 행동 재선정 (top-2 무작위 + 히스테리시스)
    if (arrived && cp._decT <= 0) {
      const opts = [];
      ads.forEach((ad, ai) => { Object.keys(ad.adv).forEach(need => { opts.push({ key: 'need:' + need + ':' + ai, kind: 'need', need, w: ad.adv[need], x: ad.x, z: ad.z, adId: ad.id, lv: ad.lv }); }); });
      const other = AI.pets.filter(q => q.uid !== p.uid)[0]; const ocp = other && Cf.pets.find(q => q.uid === other.uid);
      if (ocp) opts.push({ key: 'social', kind: 'social', x: ocp.x, z: ocp.z, ocpUid: ocp.uid });
      opts.push({ key: 'wander', kind: 'wander', x: -4.4 + Math.abs((i * 2.3 + t * 0.21) % 8.8), z: -2.4 + Math.abs((i * 1.7 + t * 0.17) % 5.6) });
      if (AI.skeleton) { opts.push({ key: 'scuffle', kind: 'quarrel', x: AI.skeleton.x, z: AI.skeleton.z }); if (p.trait === 'timid') opts.push({ key: 'flee', kind: 'flee', x: -5.2, z: 2.8 }); }
      opts.forEach(o => o.score = scoreOption(p, o, ads, p.cur));
      opts.sort((a2, b2) => b2.score - a2.score);
      const top = opts.slice(0, 3).filter(o => o.score > 0.03);
      if (top.length) {
        const pickO = top[Math.min(top.length - 1, (Math.random() * Math.min(2, top.length)) | 0)];
        p.cur = pickO.key; p.target = pickO; cp._decT = 0.3;
        /* v78(#41782): 목표 지점이 가구 안이면 블로커 밖으로 밀어내 펫이 가구 앞에 자연스럽게 선다 */
        if (pickO.kind === 'wander') { const poW = W.cafePushOut ? W.cafePushOut(clamp(pickO.x, -5.0, 5.0), clamp(pickO.z, -3.0, 3.2), 0.34) : [clamp(pickO.x, -5.0, 5.0), clamp(pickO.z, -3.0, 3.2)]; cp.tx = poW[0]; cp.tz = poW[1]; }
        else { const poN = W.cafePushOut ? W.cafePushOut(clamp(pickO.x + (Math.random() - 0.5) * 0.7, -5.0, 5.0), clamp(pickO.z + (Math.random() - 0.5) * 0.7, -3.0, 3.2), 0.34) : [clamp(pickO.x + (Math.random() - 0.5) * 0.7, -5.0, 5.0), clamp(pickO.z + (Math.random() - 0.5) * 0.7, -3.0, 3.2)]; cp.tx = poN[0]; cp.tz = poN[1]; }
      } else { p.target = null; cp.tx = cp.x; cp.tz = cp.z; cp._decT = 0.5; }
    }
    const nearT = p.target && Math.hypot(cp.x - cp.tx, cp.z - cp.tz) < 0.4;
    if (nearT && p.action === 'idle' && (cp._actT == null || cp._actT <= 0)) {
      const tg = p.target;
      const ocpThe = (tg && tg.ocpUid && Cf.pets.find(q => q.uid === tg.ocpUid)) || _socCp;
      if (tg.kind === 'wander') { p.target = null; p.cur = null; cp._decT = 0.25; }
      else {
      cp._actT = 1.6; p.action = tg.kind === 'need' ? 'need' : tg.kind; p.actionT = tg.kind === 'need' ? 1.9 : 1.5;
      if (tg.kind === 'need') {
        if (tg.need === 'hunger') { p.needs.hunger = clamp(p.needs.hunger + 34, 0, 100); cp.pet.setState('eat', { restart: true }); W.cafeEmote(cp, 'happy'); cp.flipT = 0.95; cp.flipY = 0; }
        else if (tg.need === 'fun') { p.needs.fun = clamp(p.needs.fun + 30, 0, 100); p.needs.energy = clamp(p.needs.energy + 6, 0, 100); cp.pet.setState('cheer', { restart: true }); W.cafeEmote(cp, 'star'); cp.flipT = 0.95; }
        else if (tg.need === 'energy') { p.needs.energy = clamp(p.needs.energy + 36, 0, 100); cp.pet.setState('sleep'); W.cafeEmote(cp, 'sleep'); if (Math.random() < 0.35) W.cafeBubble(cp, pick(CHATTER.sleepy)); }
        else if (tg.need === 'social') { p.needs.social = clamp(p.needs.social + 30, 0, 100); cp.pet.setState('cheer', { restart: true }); W.cafeEmote(cp, 'music'); if (Math.random() < 0.5) W.cafeBubble(cp, pick(Math.random() < 0.5 ? CHATTER.affection : CHATTER.banter)); }
      } else if (tg.kind === 'social' && ocpThe) {
        p.needs.social = clamp(p.needs.social + 26, 0, 100); p.needs.fun = clamp(p.needs.fun + 12, 0, 100); cp.pet.setState('cheer', { restart: true }); W.cafeEmote(cp, Math.random() < 0.5 ? 'heart' : 'laugh');
        W.cafeBubble(cp, pick(Math.random() < 0.55 ? CHATTER.banter : CHATTER.affection));
        if (Math.random() < 0.3) W.cafeBubble(ocpThe, pick(CHATTER.banter));
      } else if (tg.kind === 'quarrel' && AI.skeleton) {
        p.needs.fun = clamp(p.needs.fun + 24, 0, 100); cp.pet.setState('attack', { restart: true }); W.cafeEmote(cp, 'anger'); AI.skeleton.scuffle = 1.2;
        if (Cf.fx) { Cf.fx.burst((cp.x + AI.skeleton.x) / 2, 0.9, (cp.z + AI.skeleton.z) / 2, { color: 0xffd45e, count: 12, speed: 2.4, up: 2.2, size: 0.3, life: 0.6 }); }
        cp.flipT = 0.95; cp.flipY = 0; cp.knockAI = { t: 0.3, vx: (cp.x - AI.skeleton.x) * 2.5, vz: (cp.z - AI.skeleton.z) * 2.5 };
        W.cafeBubble(cp, pick(CHATTER.quarrel));
        try { Sfx().bonk && Sfx().bonk(); } catch (e) {}
      } else if (tg.kind === 'flee' && AI.skeleton) {
        p.needs.energy = clamp(p.needs.energy - 8, 0, 100); cp.pet.setState('flee'); W.cafeEmote(cp, 'drop'); W.cafeBubble(cp, pick(['힝… 유령 무서워 💧', '살려줘~!', '저리 가 유령!']));
        if (Cf.fx) Cf.fx.burst(cp.x, 0.8, cp.z, { color: 0x8fd3ff, count: 8, speed: 1.8, up: 1.8, size: 0.24, life: 0.5 });
      } else { p.target = null; p.action = 'idle'; }
      }
    }
    if (cp._actT != null) cp._actT -= dt;
    // 넉백 스커플 바운스
    if (cp.knockAI && cp.knockAI.t > 0) { cp.knockAI.t -= dt; cp.x = clamp(cp.x + cp.knockAI.vx * dt, -6.0, 6.0); cp.z = clamp(cp.z + cp.knockAI.vz * dt, -4.2, 4.4); cp.tx = cp.x; cp.tz = cp.z; }
    // AI가 목표를 계속 유지하도록 대기 시간 고정
    cp.wait = 999;
  }
  // 가끔 떠드는 방명록
  AI.chatterT -= dt;
  if (AI.chatterT <= 0 && AI.pets.length) { AI.chatterT = 9 + Math.random() * 7; const cp = Cf.pets[(Math.random() * Cf.pets.length) | 0]; if (cp) { const p = AI.pets.find(q => q.uid === cp.uid); if (p) W.cafeBubble(cp, pick([pick(CHATTER.roast), pick(CHATTER.affection), pick(CHATTER.banter), pick(CHATTER.trick)])); } }
  // 자유 카메라 업데이트 (월드 카메라 코드가 AI.cam 사용)
};
const AD_DEBUG = false;
W._aiDebug = { scoreOption, cafeAdj, needDeficit };
W.cafeEmote = function(cp, kind){ if (!cp || !W.cafe.cam) return; const hy = (cp.pet && cp.pet.height ? cp.pet.height : 0.72) + 0.35; if (UI.emoteAt) UI.emoteAt(kind, cp.x, hy, cp.z, W.cafe.cam, 1.5); };
const _bubbleT = {};
W.applyVisibilityPrefs = function(){ const sh = D.game.settings.showRemotePets !== false; const Cf = W.cafe; if (Cf && Cf.visitors) Cf.visitors.forEach(v => { if (v.pet) v.pet.group.visible = sh; }); if (W.multiplayer && W.multiplayer.peers) Object.values(W.multiplayer.peers).forEach(p => { if (p.model) p.model.group.visible = sh; }); };
/* v87: 카페 말풍선 — 존재하지 않던 #cafeBubbleLayer 대신 3D 머리 위로 따라다니는 UI.bubbleAt 으로 렌더(펫·손님 공용) */
W.cafeBubble = function(cp, text){
  if (D.game.settings.showBubbles === false) return; if (!cp || !text) return;
  const now = performance.now(); if (_bubbleT[cp.uid] && now - _bubbleT[cp.uid] < 2400) return; _bubbleT[cp.uid] = now;
  cp.bubble = { text, t: 2.4 };
  const Cf = W.cafe; const hy = ((cp.pet && cp.pet.height) ? cp.pet.height : 0.78) + 0.38;
  try {
    if (D.UI && D.UI.bubbleAt && Cf && Cf.cam) D.UI.bubbleAt(String(text), cp.x, hy, cp.z, Cf.cam, 2.4);
    else { const layer = document.getElementById('cafeBubbleLayer'); if (layer) { const el = document.createElement('div'); el.className = 'cafe-bubble'; el.textContent = text; layer.appendChild(el); setTimeout(() => { try { el.remove(); } catch (e) {} }, 2500); } }
  } catch (e) {}
  if (AI.selected === cp.uid) W.renderCafePetCard();
};

/* ---------------- 탭한 펫 카드 & 직접 상호작용 ---------------- */
W.renderCafePetCard = function(){
  const el = $('#cafePetCard'); if (!el) return;
  const Cf = W.cafe; const p = AI.pets.find(q => q.uid === AI.selected); const cp = p && Cf && Cf.pets.find(q => q.uid === p.uid);
  if (!p || !cp) { el.classList.remove('on'); el.innerHTML = ''; return; }
  const tr = TRAITS[p.trait]; const ent = cp.ent;
  const bar = (label, v, cls) => '<div class="need ' + cls + '"><span>' + label + '</span><i><em style="width:' + Math.round(v) + '%"></em></i></div>';
  el.innerHTML = '<button type="button" class="pc-close" id="cafePetClose" aria-label="닫기">' + (UI.ICON.close || '×') + '</button>' +
    '<div class="pc-head"><img src="' + W.portrait(cp.ent.key) + '" alt=""><div class="pc-info"><b>' + esc(D.PETS[ent.key].ko) + ' <em>Lv.' + ent.lvl + '</em></b><span class="pc-trait">' + UI.icon('spark') + esc(tr.ko) + ' · 기분 ' + p.mood + '%</span></div></div>' +
    '<div class="pc-needs">' + bar('배고픔', p.needs.hunger, 'hunger') + bar('재미', p.needs.fun, 'fun') + bar('사회', p.needs.social, 'social') + bar('에너지', p.needs.energy, 'energy') + '</div>' +
    (p.line ? '<div class="pc-line">“' + esc(p.line) + '”</div>' : '') +
    '<div class="pc-acts">' +
      '<button type="button" class="pc-act" data-pet-act="tease">' + UI.icon('anger') + '시비 걸기</button>' +
      '<button type="button" class="pc-act" data-pet-act="play">' + UI.icon('spark') + '놀아주기</button>' +
      '<button type="button" class="pc-act" data-pet-act="trick">' + UI.icon('music') + '재롱</button>' +
      '<button type="button" class="pc-act" data-pet-act="snack">' + UI.icon('snack') + '간식</button>' +
      '<button type="button" class="pc-act" data-pet-act="pet">' + UI.icon('heart') + '쓰다듬기</button>' +
    '</div>';
  el.classList.add('on');
};
W.cafeInteract = function(uid, act){
  const Cf = W.cafe; const p = AI.pets.find(q => q.uid === uid); const cp = Cf && Cf.pets.find(q => q.uid === uid); if (!p || !cp) return { ok: false };
  const ent = cp.ent; const g = D.game; let line = '', emote = 'sparkle', res = { ok: true, action: act };
  if (act === 'tease') { p.needs.fun = clamp(p.needs.fun + 14, 0, 100); p.mood = clamp(p.mood - (p.trait === 'grumpy' ? 6 : 2), 0, 100); emote = 'anger'; cp.pet.setState('attack', { restart: true }); cp.flipT = 0.95; line = pick(CHATTER.quarrel); }
  else if (act === 'play') { p.needs.fun = clamp(p.needs.fun + 28, 0, 100); p.needs.energy = clamp(p.needs.energy - 8, 0, 100); p.mood = clamp(p.mood + 8, 0, 100); emote = pick(['laugh', 'music', 'star']); cp.pet.setState('cheer', { restart: true }); cp.flipT = 0.95; line = pick(CHATTER.trick); }
  else if (act === 'trick') { p.needs.fun = clamp(p.needs.fun + 18, 0, 100); p.needs.social = clamp(p.needs.social + 12, 0, 100); p.mood = clamp(p.mood + 6, 0, 100); emote = 'music'; cp.pet.setState('cheer', { restart: true }); cp.flipT = 0.95; line = pick(CHATTER.trick); }
  else if (act === 'snack') { if (g.snacks > 0) { g.snacks -= 1; p.needs.hunger = clamp(p.needs.hunger + 40, 0, 100); p.mood = clamp(p.mood + 10, 0, 100); D.save(); UI.refreshHud(); emote = 'heart'; cp.pet.setState('eat', { restart: true }); cp.flipT = 0.95; line = pick(['냠냠! 주인님 최고!!', '이 간식… 사랑해요!', '와아! 하나 더 줘요!']); if (Math.random() < 0.35) line = pick(CHATTER.roast); } else { line = '간식이 없잖아요… 주인님!'; emote = 'question'; } }
  else if (act === 'pet') { p.needs.social = clamp(p.needs.social + 20, 0, 100); p.mood = clamp(p.mood + 12, 0, 100); emote = 'heart'; cp.pet.setState('cheer', { restart: true }); line = pick(CHATTER.affection); }
  p.line = line;
  W.cafeEmote(cp, emote);
  if (Cf.fx) { Cf.fx.burst(cp.x, 0.9, cp.z, { color: act === 'tease' ? 0xff8a7a : 0xffe08a, count: 10, speed: 2.0, up: 2.2, size: 0.26, life: 0.6 }); Cf.fx.ring(cp.x, cp.z, { color: act === 'tease' ? 0xff8a7a : 0xffe08a, r0: 0.25, r1: 1.6, life: 0.45 }); }
  W.cafeBubble(cp, line);
  try { Sfx()[(act === 'tease' ? 'bonk' : act === 'snack' ? 'harvest' : 'petHappy')] && Sfx()[act === 'tease' ? 'bonk' : act === 'snack' ? 'harvest' : 'petHappy'](); } catch (e) {}
  res.line = line; res.mood = p.mood; res.needs = Object.assign({}, p.needs);
  W.renderCafePetCard();
  return res;
};
/* ---------------- 카페 미니 작업: 툴바 · 카메라 · 가구 편집 · 레이캐스트 ---------------- */
W.cafeEditEnter = function(){ try { if (W.cafeDiet) W.cafeDiet.close(); } catch (e) {} AI.edit = true; AI.editSel = null; document.body.classList.add('cafe-editing'); const bar = $('#cafeEditBar'); if (bar) bar.classList.add('on'); };
W.cafeEditExit = function(){ AI.edit = false; AI.editSel = null; document.body.classList.remove('cafe-editing'); const bar = $('#cafeEditBar'); if (bar) bar.classList.remove('on'); if (AI.preview) { AI.preview.visible = false; } };
W.cafeEditRotate = function(){
  const g = D.game; const s = AI.editSel; if (!s) { UI.toast('먼저 배치된 가구를 탭해 선택하세요.', 'warn'); return false; }
  g.furnitureRot[s.slot] = ((g.furnitureRot[s.slot] || 0) + 1) % 4;
  W.rebuildCafeFurniture(); W.cafeEditReselect(s.slot); W.cafeAIRequery(); D.save(); return true;
};
W.cafeEditStore = function(){
  const g = D.game; const s = AI.editSel; if (!s) return false;
  const id = g.furnSlots[s.slot]; if (!id) return false;
  delete g.furnSlots[s.slot]; if (g.furniture[id]) g.furniture[id].n = Math.max(0, (g.furniture[id].n || 1) - 1);
  AI.editSel = null; W.rebuildCafeFurniture(); W.cafeAIRequery(); D.save(); UI.toast('가구를 보관했어요!', 'good'); return true;
};
W.cafeEditReselect = function(slot){ AI.editSel = W.cafe.furnMeshes.find(f => f.slot === slot) || null; };
W.cafeAIRequery = function(){ AI.pets.forEach(p => { p.cur = null; const cp = W.cafe.pets.find(q => q.uid === p.uid); if (cp) cp._aiT = null; }); };
W.cafeMoveSelected = function(slotIdx){ // 선택한 가구를 새 슬롯으로 이동
  const g = D.game; if (!AI.editSel) return false; const from = AI.editSel.slot; const id = g.furnSlots[from]; if (!id) return false;
  const f = D.FURN_BY_ID[id]; const kind = f.kind; const pre = kind === 'floor' ? 'f' : 'c'; const targetSlot = pre + slotIdx;
  const arr = kind === 'floor' ? D.FLOOR_SLOTS : D.CORNER_SLOTS; if (!arr[slotIdx]) return false;
  if (g.furnSlots[targetSlot] && g.furnSlots[targetSlot] !== id) { UI.toast('그 자리엔 이미 가구가 있어요!', 'warn'); return false; }
  delete g.furnSlots[from]; g.furnSlots[targetSlot] = id; W.rebuildCafeFurniture(); W.cafeEditReselect(targetSlot); W.cafeAIRequery(); D.save(); return true;
};
const _ray = new window.THREE.Raycaster(), _ndc = new window.THREE.Vector2();
function cafePickAt(clientX, clientY, mode){
  const Cf = W.cafe; if (!Cf || !Cf.cam) return null; const r = W.canvas.getBoundingClientRect();
  _ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  _ray.setFromCamera(_ndc, Cf.cam);
  if (mode === 'pet') {
    const targets = []; Cf.pets.forEach(cp => { cp.pet.group.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.userData._petUid = cp.uid; o.userData._visIdx = null; targets.push(o); } }); });
    (Cf.visitors || []).forEach((v, vi) => { v.pet.group.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.userData._petUid = null; o.userData._visIdx = vi; targets.push(o); } }); });
    const hits = _ray.intersectObjects(targets, false);
    if (hits.length) { let o = hits[0].object; while (o && o.userData._petUid == null && o.userData._visIdx == null) o = o.parent; if (o && o.userData._petUid != null) return { uid: o.userData._petUid }; if (o && o.userData._visIdx != null) return { vis: o.userData._visIdx }; }
    return null;
  }
  if (mode === 'furn') {
    const targets = []; Cf.furnMeshes.forEach(fm => fm.wrap.traverse(o => { if (o.isMesh) { o.userData._slot = fm.slot; targets.push(o); } }));
    const hits = _ray.intersectObjects(targets, false);
    if (hits.length) { let o = hits[0].object; while (o && o.userData._slot == null) o = o.parent; return o && o.userData._slot != null ? { slot: o.userData._slot } : null; }
    // 바닥 평면 → 슬롯 스냅
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); const pt = new THREE.Vector3(); if (_ray.ray.intersectPlane(plane, pt)) return { x: pt.x, z: pt.z };
  }
  return null;
}
let _cafePtr = null;
function bindCafeInput(){
  const cv = W.canvas; if (!cv || cv._cafeBound) return; cv._cafeBound = true;
  const ptrs = new Map();
  cv.addEventListener('pointerdown', (e) => {
    if (D.app.mode !== 'cafe') return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, t0: performance.now() });
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
    _cafePtr = e.pointerId;
  });
  cv.addEventListener('pointermove', (e) => {
    if (D.app.mode !== 'cafe') return; const p = ptrs.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 8) p.moved = true;
    const size = ptrs.size;
    if (size >= 2) {
      const arr = Array.from(ptrs.values()); const d = Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y);
      if (AI._pinch) { const ratio = d / AI._pinch; AI.cam.dist = clamp(AI.cam.dist / ratio, 2.6, 16); } AI._pinch = d;
      AI.cam.tx = clamp(AI.cam.tx - dx * 0.012, -3.6, 3.6); AI.cam.tz = clamp(AI.cam.tz + dy * 0.012, -2.6, 3.6);
    } else if (size === 1) {
      if (AI.edit && AI.editSel && p.moved) { // 가구 드래그 미리보기
        const hit = cafePickAt(e.clientX, e.clientY, 'furn'); if (hit && hit.x != null) { ensurePreview(); AI.preview.visible = true; AI.preview.position.set(hit.x, 0.05, hit.z); AI._dragPos = { x: hit.x, z: hit.z }; }
        else if (p.moved) { AI.cam.yaw -= dx * 0.008; AI.cam.pitch = clamp(AI.cam.pitch + dy * 0.006, 0.08, 1.25); }
      } else if (p.moved) { AI.cam.yaw -= dx * 0.008; AI.cam.pitch = clamp(AI.cam.pitch + dy * 0.006, 0.08, 1.25); }
    }
  });
  const up = (e) => {
    if (D.app.mode !== 'cafe') return; const p = ptrs.get(e.pointerId); if (!p) return; ptrs.delete(e.pointerId); if (ptrs.size < 2) AI._pinch = null; if (ptrs.size) return;
    if (p.moved) {
      if (AI.edit && AI.editSel && AI._dragPos) { // 가장 가까운 슬롯으로 스냅
        const f = D.FURN_BY_ID[W.field && 0 || D.game.furnSlots[AI.editSel.slot]] || {}; const id = D.game.furnSlots[AI.editSel.slot]; const ff = D.FURN_BY_ID[id]; if (ff) { const arr = ff.kind === 'floor' ? D.FLOOR_SLOTS : D.CORNER_SLOTS; let bi = 0, bd = 1e9; arr.forEach((s, i) => { const d = Math.hypot(s.x - AI._dragPos.x, s.z - AI._dragPos.z); if (d < bd) { bd = d; bi = i; } }); W.cafeMoveSelected(bi); } AI._dragPos = null; if (AI.preview) AI.preview.visible = false;
      }
      return;
    }
    if (AI.edit) {
      const hit = cafePickAt(e.clientX, e.clientY, 'furn');
      if (hit && hit.slot) { AI.editSel = W.cafe.furnMeshes.find(f => f.slot === hit.slot) || null; if (AI.editSel && W.cafe.fx) W.cafe.fx.ring(AI.editSel.pos.x, AI.editSel.pos.z, { color: 0xffe033, r0: 0.3, r1: 1.4, life: 0.4 }); }
      return;
    }
    const pet = cafePickAt(e.clientX, e.clientY, 'pet');
    if (pet && pet.uid != null) { W.cafeSelect(pet.uid); return; }
    if (pet && pet.vis != null) { try { W.cafeServeVisitor(pet.vis); } catch (er) {} return; }
    if (AI.selected != null) { W.cafeDeselect(); }
    const furHit = cafePickAt(e.clientX, e.clientY, 'furn');
    if (furHit && furHit.slot) { W.cafeTapFurn(furHit.slot); return; }
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', (e) => { ptrs.delete(e.pointerId); AI._pinch = null; });
  cv.addEventListener('wheel', (e) => { if (D.app.mode !== 'cafe') return; e.preventDefault(); AI.cam.dist = clamp(AI.cam.dist * (1 + Math.sign(e.deltaY) * 0.1), 2.6, 16); }, { passive: false });
  cv.addEventListener('dblclick', () => { if (D.app.mode === 'cafe') { AI.cam.yaw = 0; AI.cam.pitch = 0.19; AI.cam.dist = 11.6; AI.cam.tx = 0; AI.cam.tz = 0; } });
}
function ensurePreview(){
  if (AI.preview) return; const Cf = W.cafe; if (!Cf || !Cf.scene) return;
  const m = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.95, 24), new THREE.MeshBasicMaterial({ color: 0xffe033, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.visible = false; Cf.scene.add(m); AI.preview = m;
}
W.cafeCameraState = function(){ return { yaw: +AI.cam.yaw.toFixed(2), pitch: +AI.cam.pitch.toFixed(2), dist: +AI.cam.dist.toFixed(2), tx: +AI.cam.tx.toFixed(2), tz: +AI.cam.tz.toFixed(2) }; };
W.cafeAIState = function(){
  const Cf = W.cafe;
  return { pets: AI.pets.map(p => { const cp = Cf && Cf.pets.find(q => q.uid === p.uid); return { uid: p.uid, key: p.key, trait: p.trait, traitKo: TRAITS[p.trait].ko, needs: { hunger: Math.round(p.needs.hunger), fun: Math.round(p.needs.fun), social: Math.round(p.needs.social), energy: Math.round(p.needs.energy) }, mood: p.mood, action: p.action, target: p.cur, x: cp ? +cp.x.toFixed(2) : 0, z: cp ? +cp.z.toFixed(2) : 0, line: p.line }; }),
    selected: AI.selected, edit: AI.edit, editSel: AI.editSel ? AI.editSel.slot : null, skeleton: !!AI.skeleton, cam: W.cafeCameraState(), chatterLines: Object.values(CHATTER).reduce((n, a) => n + a.length, 0), furnAds: cafeAdj().length, orders: W.cafeOrderState ? W.cafeOrderState() : [] };
};

/* ================================================================ 4) 설정 · 정보 패널 (오버라이드) */
UI.renderMenu = function(){
  const g = D.game; const s = g.settings; const body = $('#menuBody'); if (!body) return;
  const zi = UI.arcade && UI.arcade.zoneInfo ? UI.arcade.zoneInfo() : { zone: '광장', day: 1, phase: '낮' };
  const hg = W.heroGear ? W.heroGear() : null; const a = g.arcade || {}; const hot = D.arcadeHotInfo();
  const trophies = Object.values(g.trophies || {}).filter(Boolean).length;
  const fs = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
  const iosGuide = !!(D.Fullscreen && D.Fullscreen.needsGuide && D.Fullscreen.needsGuide());
  const gfxMode = s.gfxMode || 'auto';
  body.innerHTML =
    '<div class="opt-sec"><h4>' + (UI.icon ? UI.icon('spark') : '') + '모험가</h4>' +
      (hg ? '<div class="opt-row hero"><span><b>' + hg.ko + ' Lv.' + hg.gearLv + '</b><small>' + esc(hg.weapon) + ' · ATK ' + hg.atk + '</small></span><button type="button" id="optHero" class="mbtn">' + (UI.icon ? UI.icon('swap') : '') + '캐릭터 변경</button></div>' : '') +
    '</div>' +
    '<div class="opt-sec"><h4>' + (UI.icon ? UI.icon('gear') : '') + '화면 · 조작</h4>' +
      '<div class="opt-row"><span>그래픽</span><div class="seg-btns">' + [['auto', '자동'], ['low', '절약'], ['mid', '보통'], ['high', '높음']].map(([k, v]) => '<button type="button" class="seg ' + (gfxMode === k ? 'on' : '') + '" data-gfx="' + k + '">' + v + '</button>').join('') + '</div></div>' +
      '<div class="opt-row"><span>카메라 감도</span><label class="slider"><input id="optCamSens" type="range" min="0.4" max="1.8" step="0.1" value="' + (s.camSens || 1) + '"><output>' + (s.camSens || 1) + '</output></label></div>' +
      '<div class="opt-row"><span>자동 추적 카메라</span><button type="button" id="optAutoFollow" class="mbtn toggle ' + (s.autoFollow ? 'on' : '') + '">' + (s.autoFollow ? 'ON' : 'OFF') + '</button></div>' +
      '<div class="opt-row"><span>조이스틱 투명도</span><label class="slider"><input id="optJoyOp" type="range" min="0.15" max="0.7" step="0.02" value="' + (s.joyOpacity != null ? s.joyOpacity : 0.34) + '"><output>' + (s.joyOpacity != null ? s.joyOpacity : 0.34) + '</output></label></div>' +
      '<div class="opt-row"><span>진동</span><button type="button" id="optVibration" class="mbtn toggle ' + (s.vibration ? 'on' : '') + '">' + (s.vibration ? 'ON' : 'OFF') + '</button></div>' +
      '<div class="opt-row"><span>상대 펫 보기</span><button type="button" id="optShowRemote" class="mbtn toggle ' + (s.showRemotePets !== false ? 'on' : '') + '">' + (s.showRemotePets !== false ? 'ON' : 'OFF') + '</button></div>' +
      '<div class="opt-row"><span>말풍선 보기</span><button type="button" id="optShowBubbles" class="mbtn toggle ' + (s.showBubbles !== false ? 'on' : '') + '">' + (s.showBubbles !== false ? 'ON' : 'OFF') + '</button></div>' +
      '<div class="opt-row"><span>전체 화면</span><button type="button" id="optFullscreen" class="mbtn toggle ' + (isFs ? 'on' : '') + '">' + (iosGuide ? '홈 화면 안내' : (fs ? (isFs ? 'ON' : 'OFF') : '지원 안 됨')) + '</button></div>' +
    '</div>' +
    '<div class="opt-sec"><h4>' + (UI.icon ? UI.icon('volume') : '') + '소리</h4>' +
      '<div class="opt-row"><span>배경음악</span><label class="slider"><input id="optBgm" type="range" min="0" max="1" step="0.05" value="' + s.bgm + '"><output>' + s.bgm + '</output></label></div>' +
      '<div class="opt-row"><span>효과음</span><label class="slider"><input id="optSfx" type="range" min="0" max="1" step="0.05" value="' + s.sfx + '"><output>' + s.sfx + '</output></label></div>' +
      '<div class="opt-row"><span>보이스</span><label class="slider"><input id="optVoice" type="range" min="0" max="1" step="0.05" value="' + (s.voice != null ? s.voice : 0.95) + '"><output>' + (s.voice != null ? s.voice : 0.95) + '</output></label></div>' +
      '<div class="opt-row"><span>음소거</span><button type="button" id="optMute" class="mbtn toggle ' + (s.muted ? 'on' : '') + '">' + (s.muted ? '꺼짐' : '켜짐') + '</button></div>' +
    '</div>' +
    '<div class="opt-sec"><h4>' + (UI.icon ? UI.icon('users') : '') + '소셜 · 편의</h4>' +
      '<div class="opt-row"><span>채팅 · 멀티</span><div class="seg-btns"><button type="button" id="optChatBtn" class="mbtn">' + (UI.icon ? UI.icon('chat') : '') + '채팅</button><button type="button" id="optMpBtn" class="mbtn">' + (UI.icon ? UI.icon('users') : '') + '멀티 방</button></div></div>' +
      '<div class="opt-row"><span>HUD 배치</span><div class="seg-btns"><button type="button" id="optHudEdit" class="mbtn solid">' + (UI.icon ? UI.icon('swap') : '') + '배치 편집</button><button type="button" id="optHudReset" class="mbtn">' + (UI.icon ? UI.icon('target') : '') + '기본 정렬</button></div></div>' +
      '<div class="opt-row"><span>세이브</span><div class="seg-btns"><button type="button" id="optExport" class="mbtn">' + (UI.icon ? UI.icon('box') : '') + '내보내기</button><button type="button" id="optReset" class="mbtn danger">' + (UI.icon ? UI.icon('replay') : '') + '처음부터</button></div></div>' +
    '</div>' +
    '<div class="opt-sec info"><h4>' + (UI.icon ? UI.icon('map') : '') + '정보 · 상태</h4><div class="info-grid">' +
      '<div><small>현재 지역</small><b>' + esc(zi.zone) + ' · ' + zi.day + '일차 ' + zi.phase + '</b></div>' +
      '<div><small>도감</small><b>' + D.codexCount() + ' / ' + D.PET_TOTAL + '</b></div>' +
      '<div><small>오락실 마스터</small><b>Lv.' + (a.master ? a.master.lv : 1) + (hot.active ? ' · 핫타임 ×2' : '') + '</b></div>' +
      '<div><small>결투장 트로피</small><b>' + trophies + ' / 4</b></div>' +
      '<div><small>오늘 기록</small><b>코인 +' + (g.daily.coinsEarned || 0) + ' · 새 펫 ' + (g.daily.petsNew || 0) + '</b></div>' +
      '<div><small>세이브</small><b>' + D.SAVE_KEY + ' · v' + D.VERSION + '</b></div>' +
    '</div></div>';
};

/* ================================================================ 5.5) v117: 카페 메뉴 다이어트 — 인기 3종 → 전투 버프 · 진화 사탕 직결
   사용자 피드백(#58313) "카페도 메뉴 선택 과하고 창 ㅠㅠ 그리고 왜 팔아야하는지 그리고 그냥 음식 주는것도 의미없고"
   · 12종 메뉴 보드·설명을 접고, 최상단에 인기 3종 카드만: ①공격 +20% 요리 ②이동/쿨타임 음료 ③진화 사탕 교환
   · 먹이기/교환이 실제 전투(필드·던전·결투장·서바이벌)에 반영 — 음식이 곧 성장·버프라는 걸 배지 1줄로 즉시 이해 */
const CT3_MS = 180000;          // 버프 3분
const CT3_CANDY_COST = 40;      // 손님 팁(코인) 40 → 진화 사탕 +1
const CT3_ATK_MUL = 1.2;        // 공격 +20%
const CT3_SPD_MUL = 1.12;       // 이동 +12%
const CT3_CD_MUL = 0.9;         // 쿨타임 -10%
const TOP3 = W.cafeTop3 = { open: false, atkOn: false, spdOn: false, html: '' };
const CT3_ART = {
  atk: 'assets/icons/chibi/128/burger_gold.png?v=173',
  spd: 'assets/icons/chibi/128/soup_bowl.png?v=173',
  candy: 'assets/icons/chibi/128/evo_candy.png?v=173'
};
/* v119: 카드 아이콘 = 실제 게임 3D 음식 썸네일(bakeThumbs 'dish:*') 우선 · 황금버거는 🍔 로 일치 */
function ct3IconHtml(kind){
  /* v131: 카페 인기 3종 — 치비 90종 풀세트 PNG 로 통일 (황금버거 · 달빛 수프 · 진화 사탕) */
  const src = CT3_ART[kind] || CT3_ART.candy;
  return '<img class="ct3-ic" src="' + src + '" alt="" draggable="false">';
}
function ct3Store(){
  const g = D.game; if (!g.cafeBuff || typeof g.cafeBuff !== 'object') g.cafeBuff = { atkUntil: 0, spdUntil: 0 };
  const b = g.cafeBuff;
  if (typeof b.atkUntil !== 'number' || !isFinite(b.atkUntil)) b.atkUntil = 0;
  if (typeof b.spdUntil !== 'number' || !isFinite(b.spdUntil)) b.spdUntil = 0;
  return b;
}
W.cafeBuffLeft = function(kind){ try { const b = ct3Store(); return Math.max(0, (b[kind + 'Until'] || 0) - Date.now()); } catch (e) { return 0; } };
W.cafeBuffOn = function(kind){ return W.cafeBuffLeft(kind) > 0; };
function ct3Fmt(ms){ const s = Math.max(1, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
function ct3Grant(kind, mul){
  const b = ct3Store(); const key = kind + 'Until'; const now = Date.now();
  const dur = Math.round(CT3_MS * (typeof mul === 'number' && mul > 0 ? mul : 1)); // v119: 요리 타이밍 등급 배율(완벽 1.5 · 좋아 1 · 살짝 탐 0.5)
  b[key] = Math.min(now + Math.max(CT3_MS * 2, dur * 2), Math.max(now, b[key] || 0) + dur); // 최대 2회분(6분)까지 누적
  try { D.save && D.save(); } catch (e) {}
  ct3Tick(true);
  return b[key] - now;
}
/* 이동속도: 필드·던전 플레이어 moveSpeed 에 배율 적용(해제 시 원복) */
function ct3ApplyMove(on){
  const ps = [];
  try { if (W.field && W.field.player) ps.push(W.field.player); } catch (e) {}
  try { if (W.dungeon && W.dungeon.player) ps.push(W.dungeon.player); } catch (e) {}
  for (let i = 0; i < ps.length; i++) {
    const p = ps[i]; if (!p) continue;
    try {
      const cur = (typeof p.moveSpeed === 'number' && p.moveSpeed > 0) ? p.moveSpeed : null;
      if (on) {
        if (!(p._ct3Base > 0)) p._ct3Base = cur || 7.4;
        else if (cur && Math.abs(cur - p._ct3Base) > 1e-6 && Math.abs(cur - p._ct3Base * CT3_SPD_MUL) > 1e-6) p._ct3Base = cur; // 장비 교체 등 외부 변경 추종
        p.moveSpeed = +(p._ct3Base * CT3_SPD_MUL).toFixed(3);
      } else if (p._ct3Base > 0) { p.moveSpeed = p._ct3Base; delete p._ct3Base; }
    } catch (e) {}
  }
}
/* 공격 +20%: 최외곽 래퍼로 장착 장비·스킬 래퍼(v95·v105) 계산 뒤에 곱한다 (적재 순서 때문에 지연 설치) */
function ct3HookHeroGear(){
  const hg = W.heroGear;
  if (typeof hg !== 'function' || hg._ct3Buff) return;
  const wr = function(){
    const g = hg.apply(this, arguments);
    try { if (g && typeof g.atk === 'number' && g.atk > 0 && W.cafeBuffOn('atk')) { g.atk = Math.max(1, Math.round(g.atk * CT3_ATK_MUL)); g.ct3AtkBuff = true; } } catch (e) {}
    return g;
  };
  wr._ct3Buff = true; W.heroGear = wr;
}
/* 쿨타임 -10%: 스킬 발동 성공 직후 남은 쿨다운을 10% 줄인다 */
function ct3HookSkills(){
  try {
    const hf = W.heroFieldSkill;
    if (typeof hf === 'function' && !hf._ct3Buff) {
      const wr = function(){ const r = hf.apply(this, arguments); try { if (r && r.ok && W.cafeBuffOn('spd') && W.field && typeof W.field.skillCd === 'number' && W.field.skillCd > 0) W.field.skillCd = +(W.field.skillCd * CT3_CD_MUL).toFixed(2); } catch (e) {} return r; };
      wr._ct3Buff = true; W.heroFieldSkill = wr;
    }
  } catch (e) {}
  try {
    const df = W.dungeonForceSkill;
    if (typeof df === 'function' && !df._ct3Buff) {
      const wr = function(){ const r = df.apply(this, arguments); try { if (r && r.ok && W.cafeBuffOn('spd') && W.dungeon && typeof W.dungeon.skillCd === 'number' && W.dungeon.skillCd > 0) W.dungeon.skillCd = +(W.dungeon.skillCd * CT3_CD_MUL).toFixed(2); } catch (e) {} return r; };
      wr._ct3Buff = true; W.dungeonForceSkill = wr;
    }
  } catch (e) {}
}
/* 버프 1초 틱 — 만료·이동속도·서바이벌 클래스 배율 반영 + 카페 카드 갱신 */
function ct3Tick(force){
  let atk = false, spd = false;
  try { const b = ct3Store(); const now = Date.now(); atk = (b.atkUntil || 0) > now; spd = (b.spdUntil || 0) > now; if (!atk && b.atkUntil) b.atkUntil = 0; if (!spd && b.spdUntil) b.spdUntil = 0; } catch (e) {}
  ct3HookHeroGear(); ct3HookSkills();
  ct3ApplyMove(spd);
  try {
    const Sv = W.arcade && W.arcade.sv;
    if (Sv && Sv.classMod) {
      if (atk) { if (Sv.classMod._ct3Base == null) Sv.classMod._ct3Base = (typeof Sv.classMod.dmg === 'number' ? Sv.classMod.dmg : 1); Sv.classMod.dmg = Sv.classMod._ct3Base * CT3_ATK_MUL; }
      else if (Sv.classMod._ct3Base != null) { Sv.classMod.dmg = Sv.classMod._ct3Base; delete Sv.classMod._ct3Base; }
    }
  } catch (e) {}
  const changed = (atk !== TOP3.atkOn) || (spd !== TOP3.spdOn);
  TOP3.atkOn = atk; TOP3.spdOn = spd;
  if (force || changed || (D.app && D.app.mode === 'cafe')) ct3Render();
  return { atk: atk, spd: spd, atkLeft: W.cafeBuffLeft('atk'), spdLeft: W.cafeBuffLeft('spd') };
}
/* ---------------- 인기 3종 카드 (카페 최상단) ---------------- */
function ct3Style(){
  if (typeof document === 'undefined' || !document.createElement || document.getElementById('ct3Style')) return;
  const css = [
    '#cafeTop3{ position:absolute; left:12px; right:12px; top:calc(env(safe-area-inset-top,0px) + 146px); z-index:74; display:none; flex-direction:column; gap:6px; padding:8px 8px 9px; border-radius:18px; background:#FAF8F4; box-shadow:0 6px 18px rgba(24,44,42,.14); pointer-events:auto; }',
    'body.mode-cafe #cafeTop3{ display:flex; }',
    'body.cafe-editing #cafeTop3{ display:none !important; }',
    '#cafeTop3 .ct3-h{ display:flex; align-items:center; gap:6px; min-height:20px; }',
    '#cafeTop3 .ct3-h > b{ flex:none; font-size:12px; font-weight:800; color:#0F766E; }',
    '#cafeTop3 .ct3-h > span{ flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:12px; font-weight:600; color:#6E787C; }',
    '#cafeTop3 .ct3-more{ flex:none; display:inline-flex; align-items:center; gap:2px; font-size:12px; font-weight:800; color:#0F766E; background:#E6F5F3; border:0; border-radius:999px; padding:4px 9px; min-height:26px; }',
    '#cafeTop3 .ct3-more .ico.chibi-ico{ width:13px; height:13px; flex:0 0 13px; }',
    '#cafeTop3 .ct3-more .ico.chibi-ico.rot180 img{ transform:rotate(180deg); }',
    '#cafeTop3 .ct3-row{ display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1.28fr) minmax(0,1fr); gap:4px; }',
    '#cafeTop3 .ct3-card{ display:flex; flex-direction:column; align-items:center; gap:2px; padding:6px 4px 7px; border:0; border-radius:14px; background:#fff; box-shadow:0 2px 6px rgba(24,44,42,.10); color:#232B2E; font-family:inherit; }',
    '#cafeTop3 .ct3-card.on{ box-shadow:inset 0 0 0 1.6px #0F766E, 0 2px 6px rgba(24,44,42,.12); }',
    '#cafeTop3 .ct3-card:active{ transform:translateY(1px); }',
    '#cafeTop3 .ct3-ic{ width:30px; height:30px; object-fit:contain; display:block; }',
    '#cafeTop3 .ct3-ic.ct3-emoji{ display:flex; align-items:center; justify-content:center; font-size:25px; line-height:30px; }',
    '#cafeTop3 .ct3-name{ font-size:12px; font-weight:800; color:#232B2E; white-space:nowrap; }',
    '#cafeTop3 .ct3-badge{ width:100%; min-height:32px; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; font-size:12px; line-height:1.22; font-weight:700; color:#0F766E; background:#E6F5F3; border-radius:8px; padding:2px 2px; word-break:keep-all; letter-spacing:-.1px; }',
    '#cafeTop3 .ct3-badge em{ font-style:normal; white-space:nowrap; }',
    '#cafeTop3 .ct3-card.atk .ct3-badge{ color:#B4520A; background:#FFF1E2; }',
    '#cafeTop3 .ct3-card.candy .ct3-badge{ color:#7A5C00; background:#FFF7DE; }',
    '#cafeTop3 .ct3-act{ font-size:11.5px; font-weight:700; color:#6E787C; white-space:nowrap; letter-spacing:-.2px; }',
    '#cafeTop3 .ct3-card.off .ct3-act{ color:#9AA3A6; }',
    /* VIP 손님 카드가 떠 있을 때는 아래로 비켜 겹침 0 */
    '#cafeTop3.vip{ top:calc(env(safe-area-inset-top,0px) + 208px); }',
    '#cafeUI.cafe-vip-on.cafe-menu-open #cafeMenuBoard{ top:calc(env(safe-area-inset-top,0px) + 402px) !important; }', /* v134: 배지 안여백 보강으로 VIP 카드 실높이 182px(208+182=390) → 메뉴판 402px 비겹침 */
    /* 12종 메뉴 보드 = 하단 보조 섹션(기본 접힘) · 두꺼운 검정 테두리 제거 */
    '#cafeMenuBoard{ display:none !important; border:0 !important; background:#FAF8F4 !important; box-shadow:0 6px 18px rgba(24,44,42,.14) !important; border-radius:18px !important; top:calc(env(safe-area-inset-top,0px) + 338px) !important; padding:8px 14px !important; gap:8px !important; }',
    '#cafeUI.cafe-menu-open #cafeMenuBoard{ display:flex !important; }',
    /* v134(#62523): 크루아상 오른쪽 끝 잘림 방지 — 카드 flex-shrink 0 · 좌우 안여백 · 이름 넘침 허용 */
    '#cafeMenuBoard .cm-item{ flex:0 0 auto !important; width:auto !important; min-width:60px !important; padding:0 2px !important; }',
    '#cafeMenuBoard .cm-item img{ width:44px !important; height:44px !important; filter:none !important; }',
    '#cafeMenuBoard .cm-item b{ font-size:12px !important; color:#232B2E !important; font-weight:700 !important; white-space:nowrap !important; line-height:1.25 !important; padding:1px 2px 2px !important; }',
    /* v134(#62523): 오늘의 인기 3 기본 접힘 — 슬림 1줄 바(≈42px), 탭하면 카드+전체 메뉴 펼침 */
    '#cafeTop3.collapsed{ padding:0 !important; border-radius:999px !important; overflow:hidden; }',
    '#cafeTop3 .ct3-bar{ width:100%; min-height:42px; display:flex; align-items:center; justify-content:space-between; gap:8px; padding:0 8px 0 16px; border:0; background:transparent; color:#0F766E; font-family:inherit; font-size:13px; font-weight:800; line-height:1.25; text-align:left; }',
    '#cafeTop3 .ct3-bar b{ display:inline-flex; align-items:center; font-size:13px; font-weight:800; color:#0F766E; letter-spacing:-.1px; }',
    '#cafeTop3 .ct3-bar .ct3-chev{ flex:none; display:inline-flex; align-items:center; justify-content:center; width:30px; height:30px; border-radius:50%; background:#E6F5F3; }',
    '#cafeTop3 .ct3-bar .ct3-chev .ico.chibi-ico{ width:15px; height:15px; }',
    '#cafeTop3 .ct3-bar .ct3-chev .ico.chibi-ico.rot180 img{ transform:rotate(180deg); }',
    '@media (orientation:landscape) and (max-height:560px){ #cafeTop3{ top:calc(env(safe-area-inset-top,0px) + 104px); } #cafeTop3 .ct3-ic{ width:24px; height:24px; } #cafeMenuBoard{ top:calc(env(safe-area-inset-top,0px) + 286px) !important; } }'
  ].join('\n');
  const st = document.createElement('style'); st.id = 'ct3Style'; st.textContent = css;
  try { (document.head || document.body).appendChild(st); } catch (e) {}
}
function ct3Render(){
  let el = null; try { el = document.getElementById('cafeTop3'); } catch (e) {}
  if (!el) return;
  const g = D.game || {};
  try {
    const vip = document.getElementById('cafeVip'); const vipOn = !!(vip && vip.classList && vip.classList.contains('on'));
    if (el.classList) el.classList.toggle('vip', vipOn);
    const cf = document.getElementById('cafeUI'); if (cf && cf.classList) cf.classList.toggle('cafe-vip-on', vipOn);
  } catch (e) {}
  const atkL = W.cafeBuffLeft('atk'), spdL = W.cafeBuffLeft('spd');
  const dG = (g.dishes && g.dishes.golden) || 0, dM = (g.dishes && g.dishes.moon) || 0;
  const coins = g.coins || 0, treats = g.treats || 0;
  /* v134(#62523): 기본 접힘 = 슬림 1줄 바(오늘의 인기 3 · 메뉴 ⌄) — 탭하면 카드+전체 메뉴 펼침 */
  if (!TOP3.open) {
    const barHtml = '<button type="button" class="ct3-bar" id="cafeTop3More" aria-expanded="false" aria-label="오늘의 인기 3 메뉴 펼치기"><b>오늘의 인기 3 · 메뉴</b><span class="ct3-chev">' + UI.icon('chevron_up', 'rot180') + '</span></button>';
    if (el.classList) el.classList.add('collapsed');
    if (TOP3.html === 'bar:' + barHtml) return;
    TOP3.html = 'bar:' + barHtml; el.innerHTML = barHtml;
    return;
  }
  if (el.classList) el.classList.remove('collapsed');
  const html = '<div class="ct3-h"><b>오늘의 인기 3</b><span>손님 대접 → 전투 버프</span>' +
    '<button type="button" class="ct3-more" id="cafeTop3More" aria-expanded="' + (TOP3.open ? 'true' : 'false') + '">' + (TOP3.open ? '전체 메뉴 접기' : '전체 메뉴 보기') + UI.icon('chevron_up', TOP3.open ? '' : 'rot180') + '</button></div>' +
    '<div class="ct3-row">' +
      '<button type="button" class="ct3-card atk' + (atkL > 0 ? ' on' : '') + (dG > 0 ? '' : ' off') + '" data-top3="atk" aria-label="황금버거 요리 대접 · 전투 공격 +20% 3분">' +
        ct3IconHtml('atk') + '<b class="ct3-name">황금버거</b>' +
        '<span class="ct3-badge">' + (atkL > 0 ? '<em>공격 +20% · ' + ct3Fmt(atkL) + ' 남음</em>' : '<em>공격 +20% · 3분</em>') + '</span>' +
        '<span class="ct3-act">' + (dG > 0 ? '대접하기 · 보유 ' + dG : '상점에서 구매') + '</span></button>' +
      '<button type="button" class="ct3-card spd' + (spdL > 0 ? ' on' : '') + (dM > 0 ? '' : ' off') + '" data-top3="spd" aria-label="달빛 수프 요리 대접 · 이동 +12% 쿨타임 -10% 3분">' +
        ct3IconHtml('spd') + '<b class="ct3-name">달빛 수프</b>' +
        '<span class="ct3-badge">' + (spdL > 0 ? '<em>이동 +12% · ' + ct3Fmt(spdL) + ' 남음</em>' : '<em>이동 +12% · 쿨 −10%</em><em>3분</em>') + '</span>' +
        '<span class="ct3-act">' + (dM > 0 ? '대접하기 · 보유 ' + dM : '상점에서 구매') + '</span></button>' +
      '<button type="button" class="ct3-card candy' + (coins >= CT3_CANDY_COST ? '' : ' off') + '" data-top3="candy" aria-label="팁으로 진화 사탕 교환">' +
        ct3IconHtml('candy') + '<b class="ct3-name">진화 사탕</b>' +
        '<span class="ct3-badge"><em>진화 사탕 +1</em><em>Lv · 오라</em></span>' +
        '<span class="ct3-act">' + (coins >= CT3_CANDY_COST ? '보유 ' + treats + ' · 팁 ' + CT3_CANDY_COST + '→+1' : '팁 부족 (' + coins + '/' + CT3_CANDY_COST + ')') + '</span></button>' +
    '</div>';
  if (TOP3.html === 'open:' + html) return;
  TOP3.html = 'open:' + html; el.innerHTML = html;
}
function ct3Mount(){
  try { ct3Style(); } catch (e) {}
  let cafe = null, el = null;
  try { cafe = document.getElementById('cafeUI'); el = document.getElementById('cafeTop3'); } catch (e) {}
  if (!cafe) return null;
  if (!el) {
    el = document.createElement('div'); el.id = 'cafeTop3'; el.className = 'cafe-top3'; el.setAttribute('aria-label', '오늘의 인기 메뉴 3종');
    const top = cafe.querySelector ? cafe.querySelector('.cafe-top') : null;
    if (top && top.parentNode) top.parentNode.insertBefore(el, top.nextSibling); else cafe.appendChild(el);
  }
  TOP3.html = '';
  ct3Render();
  return el;
}
W.cafeTop3Mount = ct3Mount;
W.cafeTop3Toggle = function(open){
  const next = (open == null) ? !TOP3.open : !!open;
  /* v144(#43953): 배타 패널 — 인기 3 펼치면 펫 독·음식 트레이·주문 말풍선은 닫힘 */
  if (next) { try { if (W.cafeDiet) W.cafeDiet.set('top3'); } catch (e) {} }
  TOP3.open = next;
  try { if (!next && W.cafeDiet && W.cafeDiet.panel === 'top3') W.cafeDiet.note('top3', false); } catch (e) {}
  try { const cf = document.getElementById('cafeUI'); if (cf && cf.classList) cf.classList.toggle('cafe-menu-open', TOP3.open); } catch (e) {}
  TOP3.html = ''; ct3Render();
  return TOP3.open;
};
/* ---------------- v119: 3초 요리 타이밍 미니게임 (#59384) ----------------
   인기 3종 카드 · VIP [대접!] 을 누르면 즉시 지급 대신 3초 왕복 타이밍 바가 뜬다.
   · 골드 존(중앙 22%) → 완벽! ✨ (버프 시간 ×1.5 · 팁 ×2 · 사탕 게이지 +50% 보너스)
   · 민트 존(주변 64%) → 좋아! (기본 효과 · 팁 100%)
   · 바깥 / 시간 초과 → 살짝 탐… (기본 효과 절반 · 팁 50% 감소) — 무한 맹목 클릭 방지 */
const CT3 = { pendingMul: 0, pendingGrade: '' };
const COOK = W.cafeCook = { open: false, target: null, grade: '', resolved: false, t0: 0, pos: 0.5, raf: 0, closeTimer: 0, vipCombo: 0, lastGrade: '', comboShown: false };
const COOK_MS = 3000;      // 제한 시간 3초
const COOK_PERIOD = 1500;  // 0→1→0 왕복 주기
const COOK_GOLD = 0.11;    // 중앙 ±11% = 22% 폭
const COOK_MINT = 0.32;    // 중앙 ±32% = 64% 폭
function cookPos(t){ const u = ((t % COOK_PERIOD) + COOK_PERIOD) % COOK_PERIOD / COOK_PERIOD; return u < 0.5 ? u * 2 : (2 - u * 2); }
function cookGradeAt(p){ const d = Math.abs(p - 0.5); return d <= COOK_GOLD ? 'perfect' : (d <= COOK_MINT ? 'good' : 'miss'); }
function cookNow(){ try { return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); } catch (e) { return Date.now(); } }
function cookEnsureDom(){
  let el = null; try { el = document.getElementById('cafeCook'); } catch (e) {}
  if (el) return el;
  el = document.createElement('div'); el.id = 'cafeCook'; el.className = 'cck'; el.setAttribute('role', 'button'); el.setAttribute('aria-label', '요리 타이밍! 골드 존에서 탭');
  el.innerHTML = '<div class="cck-head"><b class="cck-title" id="cckTitle">요리!</b><span class="cck-hint">골드 존에서 탭!</span></div>' +
    '<div class="cck-bar"><i class="cck-zone mint"></i><i class="cck-zone gold"></i><i class="cck-mark" id="cckMark"></i></div>' +
    '<div class="cck-legend"><span class="g">완벽! ✨</span><span class="m">좋아!</span><span class="x">살짝 탐…</span></div>' +
    '<div class="cck-res" id="cckRes" aria-live="polite"></div>';
  try { document.body.appendChild(el); } catch (e) {}
  return el;
}
function cookTitle(target){
  if (target.kind === 'candy') return '진화 사탕 만들기!';
  const nm = target.dish === 'golden' ? '황금버거' : target.dish === 'moon' ? '달빛 수프' : '매운 구이';
  return target.kind === 'vip' ? 'VIP ' + nm + ' 대접!' : nm + ' 요리!';
}
function cookUpdate(){ const mark = document.getElementById('cckMark'); if (mark) mark.style.left = (COOK.pos * 100).toFixed(1) + '%'; }
function cookShow(target){
  const el = cookEnsureDom(); if (!el) return;
  el.classList.remove('done', 'perfect', 'good', 'miss'); el.classList.add('on');
  const ti = document.getElementById('cckTitle'); if (ti) ti.textContent = cookTitle(target);
  const res = document.getElementById('cckRes'); if (res) res.textContent = '';
  cookUpdate();
}
function cookLoop(){
  if (!COOK.open || COOK.resolved) return;
  try { if (D.app && D.app.mode && D.app.mode !== 'cafe') { cookCancel(); return; } } catch (e) {}
  const t = cookNow() - COOK.t0;
  if (t >= COOK_MS) { COOK.pos = cookPos(COOK_MS); cookUpdate(); cookResolve('miss', true); return; }
  COOK.pos = cookPos(t); cookUpdate();
  try { if (typeof requestAnimationFrame === 'function') COOK.raf = requestAnimationFrame(cookLoop); } catch (e) {}
}
function cookOpen(target){
  if (COOK.open) return { ok: false, reason: 'busy' };
  /* v144(#43953): 요리 미니게임 시작 → 인기 3·전체 메뉴·음식 트레이·펫 독 자동 접힘 (한 번에 패널 1개) */
  try { if (W.cafeDiet) W.cafeDiet.set('cook'); } catch (e) {}
  COOK.open = true; COOK.target = target; COOK.grade = ''; COOK.resolved = false;
  COOK.t0 = cookNow(); COOK.pos = 0;
  try { if (COOK.closeTimer) { clearTimeout(COOK.closeTimer); COOK.closeTimer = 0; } } catch (e) {}
  cookShow(target);
  try { Sfx().click && Sfx().click(); } catch (e) {}
  try { if (typeof requestAnimationFrame === 'function') COOK.raf = requestAnimationFrame(cookLoop); } catch (e) {}
  return { ok: true, cook: true, target: target };
}
function cookCancel(){
  COOK.open = false; COOK.resolved = true;
  try { if (COOK.raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(COOK.raf); } catch (e) {}
  try { if (COOK.closeTimer) { clearTimeout(COOK.closeTimer); COOK.closeTimer = 0; } } catch (e) {}
  let el = null; try { el = document.getElementById('cafeCook'); } catch (e) {}
  if (el) el.classList.remove('on', 'done', 'perfect', 'good', 'miss');
}
W.cafeCookTap = function(){
  if (!COOK.open || COOK.resolved) return { ok: false, reason: 'closed' };
  const t = Math.min(cookNow() - COOK.t0, COOK_MS);
  COOK.pos = cookPos(t); cookUpdate();
  return cookResolve(cookGradeAt(COOK.pos), false);
};
W.cafeCookState = function(){
  return { open: !!COOK.open, resolved: !!COOK.resolved, target: COOK.target, grade: COOK.grade, lastGrade: COOK.lastGrade, pos: +COOK.pos.toFixed(3),
    gold: [0.5 - COOK_GOLD, 0.5 + COOK_GOLD], mint: [0.5 - COOK_MINT, 0.5 + COOK_MINT], vipCombo: COOK.vipCombo, ms: COOK_MS };
};
function cookResolve(grade, timeout){
  if (!COOK.open || COOK.resolved) return { ok: false };
  COOK.resolved = true; COOK.grade = grade; COOK.lastGrade = grade;
  try { if (COOK.raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(COOK.raf); } catch (e) {}
  let el = null, res = null; try { el = document.getElementById('cafeCook'); res = document.getElementById('cckRes'); } catch (e) {}
  const label = grade === 'perfect' ? '완벽! ✨' : grade === 'good' ? '좋아!' : '살짝 탐…';
  if (el) el.classList.add('done', grade);
  if (res) res.textContent = label + (timeout ? ' (시간 초과)' : '');
  /* v144(#43953): 요리 성공(완벽!) → 황금 스파크 파티클 + 팝 스케일 */
  if (grade === 'perfect' && el) { try { cckSparks(el); } catch (e) {} }
  try { if (grade === 'perfect') { Sfx().jingleWin && Sfx().jingleWin(); try { UI.evoFlash && UI.evoFlash(); } catch (er) {} } else if (grade === 'good') { Sfx().harvest && Sfx().harvest(); } else { Sfx().fail && Sfx().fail(); } } catch (e) {}
  let out = null;
  try { out = cookApply(COOK.target, grade); } catch (e) { try { console.warn && console.warn('cookApply', e); } catch (er) {} }
  try {
    COOK.closeTimer = setTimeout(function(){
      COOK.open = false; COOK.resolved = false; COOK.closeTimer = 0;
      const e2 = document.getElementById('cafeCook'); if (e2) e2.classList.remove('on', 'done', 'perfect', 'good', 'miss');
      try { if (W.cafeDiet && W.cafeDiet.panel === 'cook') W.cafeDiet.note('cook', false); } catch (e) {}
    }, grade === 'perfect' ? 1100 : 900);
  } catch (e) {}
  return { ok: true, grade: grade, timeout: !!timeout, result: out };
}
/* v144: '완벽!' 황금 스파크 DOM 파티클 (순수 CSS 키프레임 — 이미지 0) */
function cckSparks(el){
  try {
    const box = el.querySelector('.cck-res') || el;
    for (let i = 0; i < 12; i++) {
      const s = document.createElement('i'); s.className = 'cck-spark';
      s.style.setProperty('--dx', ((Math.random() * 2 - 1) * 96).toFixed(1) + 'px');
      s.style.setProperty('--dy', (-30 - Math.random() * 52).toFixed(1) + 'px');
      s.style.setProperty('--r', (Math.random() * 360 | 0) + 'deg');
      s.style.animationDelay = (i * 16) + 'ms';
      box.appendChild(s);
      setTimeout(function () { try { s.remove(); } catch (e) {} }, 760 + i * 20);
    }
  } catch (e) {}
}
function cookApply(target, grade){
  const g = D.game || {};
  if (!target) return null;
  if (target.kind === 'atk' || target.kind === 'spd') {
    const dish = target.dish; const mult = grade === 'perfect' ? 1.5 : grade === 'good' ? 1 : 0.5;
    let r = null;
    CT3.pendingMul = mult; CT3.pendingGrade = grade;
    try { r = UI.feedClick(dish); } finally { CT3.pendingMul = 0; CT3.pendingGrade = ''; }
    if (r && r.ok) {
      const tip = grade === 'perfect' ? 10 : grade === 'good' ? 5 : 2;
      g.coins = (g.coins || 0) + tip;
      try { D.save(); } catch (e) {}
      try { UI.refreshHud && UI.refreshHud(); } catch (e) {}
      const nm = dish === 'golden' ? '황금버거' : dish === 'moon' ? '달빛 수프' : '매운 구이';
      /* v144(#43953): 카페 토스트 = 상단 1줄 칩 → 문구를 짧게 압축 */
      const eff = (target.kind === 'atk' ? '공격 +20% ' : '이동 +12% ') + ct3Fmt(W.cafeBuffLeft(target.kind));
      const res = grade === 'perfect' ? '완벽! ✨ ' : grade === 'good' ? '좋아! ' : '살짝 탐… ';
      UI.toast(res + nm + ' ' + eff + ' · 팁 +' + tip + (grade === 'miss' ? ' (절반)' : ''), grade === 'miss' ? 'warn' : 'good');
    }
    TOP3.html = ''; ct3Render();
    return r;
  }
  if (target.kind === 'candy') {
    if ((g.coins || 0) < CT3_CANDY_COST) { UI.toast('팁이 부족해요 — 손님에게 메뉴를 서빙해 팁을 모아요!', 'warn'); return { ok: false, reason: 'coins' }; }
    g.coins -= CT3_CANDY_COST;
    if (grade === 'perfect') { g.treats = (g.treats || 0) + 1; g.candyGauge = Math.min(1, (g.candyGauge || 0) + 0.5); }
    else if (grade === 'good') { g.treats = (g.treats || 0) + 1; }
    else { g.candyGauge = Math.min(1, (g.candyGauge || 0) + 0.5); }
    let bonus = 0;
    if ((g.candyGauge || 0) >= 1) { g.candyGauge = 0; g.treats = (g.treats || 0) + 1; bonus = 1; }
    try { D.save(); } catch (e) {}
    try { Sfx().coin && Sfx().coin(); } catch (e) {}
    try { UI.refreshHud && UI.refreshHud(); } catch (e) {}
    const msg = grade === 'perfect' ? '완벽! ✨ 진화 사탕 +1 · 게이지 +50%' + (bonus ? ' · 추가 +1!' : '')
      : grade === 'good' ? '좋아! 진화 사탕 +1'
      : '살짝 탐… 게이지 +50% (팁 ' + CT3_CANDY_COST + ' 소모)';
    UI.toast(msg + ' · 보유 ' + g.treats, grade === 'miss' ? 'warn' : 'good');
    TOP3.html = ''; ct3Render();
    return { ok: true, treats: g.treats, coins: g.coins, gauge: g.candyGauge || 0, grade: grade, bonus: bonus };
  }
  if (target.kind === 'vip') {
    if (typeof _vipServeOrig !== 'function') return { ok: false, reason: 'no-orig' };
    const r = _vipServeOrig.call(UI);
    if (r && r.ok) {
      const tip = grade === 'perfect' ? 24 : grade === 'good' ? 12 : 6;   // 기본 서빙 팁 12 × 등급(완벽 ×2 · 좋아 ×1 · 살짝 탐 50%)
      let delta = tip;
      let origCoins = 0, newCoins = 0;
      if (r.done) {
        origCoins = r.done.coins;
        if (grade === 'perfect') delta += origCoins;             // 완료 보상 ×2
        else if (grade === 'miss') delta -= Math.floor(origCoins * 0.5); // 완료 보상 50%
        newCoins = origCoins + (grade === 'perfect' ? origCoins : grade === 'miss' ? -Math.floor(origCoins * 0.5) : 0);
        r.done.coins = newCoins;
        try {
          const pt = document.getElementById('pokeText');
          if (pt) pt.textContent = String(pt.textContent || '').replace('코인 +' + origCoins, '코인 +' + newCoins);
        } catch (e) {}
      }
      g.coins = Math.max(0, (g.coins || 0) + delta);
      try { if (D.trackDaily && delta > 0) D.trackDaily('coinsEarned', delta); } catch (e) {}
      try { D.save(); } catch (e) {}
      try { UI.refreshHud && UI.refreshHud(); } catch (e) {}
      if (target.guest === 'panda' && grade === 'perfect') {
        COOK.vipCombo += 1;
        if (COOK.vipCombo >= 2) {
          const bonus = 40 * (COOK.vipCombo - 1);
          g.coins += bonus;
          try { if (D.trackDaily) D.trackDaily('coinsEarned', bonus); } catch (e) {}
          try { D.save(); } catch (e) {}
          try { UI.refreshHud && UI.refreshHud(); } catch (e) {}
          UI.toast('VIP 미식가 판다 콤보 ×' + COOK.vipCombo + '! 보너스 팁 +' + bonus + ' 코인', 'good');
          COOK.comboShown = true;
          try { UI.evoFlash && UI.evoFlash(); } catch (e) {}
        }
      } else if (grade !== 'perfect') { COOK.vipCombo = 0; }
      if (!COOK.comboShown) {
        const res = grade === 'perfect' ? '완벽! ✨ ' : grade === 'good' ? '좋아! ' : '살짝 탐… ';
        UI.toast(res + target.name + ' 대접' + (r.done ? ' 완료!' : ' ' + r.served + '/' + r.need) + ' · 팁 +' + delta, grade === 'miss' ? 'warn' : 'good');
      }
      COOK.comboShown = false;
    }
    return r;
  }
  return null;
}
/* 카드 탭 — ①황금버거 요리(공격 버프) ②달빛 수프 요리(이동·쿨 버프) ③팁→진화 사탕 → 모두 3초 타이밍 미니게임 */
W.cafeTop3Act = function(kind){
  const g = D.game || {};
  if (COOK.open) return { ok: false, reason: 'busy' };
  if (kind === 'atk' || kind === 'spd') {
    const dish = kind === 'atk' ? 'golden' : 'moon';
    const uid = UI.cafeTarget || (D.leader() && D.leader().uid);
    if (!uid || !D.petByUid(uid)) { UI.toast('먼저 광장에서 첫 친구를 만들어요!', 'warn'); return { ok: false, reason: 'nopet' }; }
    if (((g.dishes && g.dishes[dish]) || 0) <= 0) {
      UI.toast((dish === 'golden' ? '황금버거' : '달빛 수프') + '가 없어요 — 상점 음식 탭에서 구매!', 'warn');
      try { W.openShop('dish'); } catch (e) {}
      return { ok: false, reason: 'empty', dish: dish };
    }
    return cookOpen({ kind: kind, dish: dish });
  }
  if (kind === 'candy') {
    if ((g.coins || 0) < CT3_CANDY_COST) { UI.toast('팁이 부족해요 — 손님에게 메뉴를 서빙해 팁을 모아요!', 'warn'); return { ok: false, reason: 'coins' }; }
    return cookOpen({ kind: 'candy' });
  }
  return { ok: false, reason: 'kind' };
};
W.cafeTop3State = function(){
  return { open: !!TOP3.open, atk: W.cafeBuffOn('atk'), spd: W.cafeBuffOn('spd'), atkLeft: W.cafeBuffLeft('atk'), spdLeft: W.cafeBuffLeft('spd'),
    candyCost: CT3_CANDY_COST, treats: (D.game && D.game.treats) || 0, coins: (D.game && D.game.coins) || 0, html: TOP3.html,
    cook: W.cafeCookState() };
};
/* v119: [대접!] 클릭 → 즉시 서빙 대신 요리 타이밍 미니게임 */
let _vipServeOrig = null;
try {
  const _vs = UI.vipServeClick;
  if (typeof _vs === 'function' && !_vs._ct3Cook) {
    _vipServeOrig = _vs;
    const wr = function(){
      const g = D.game || {}; const v = g.vip && g.vip.active;
      if (!v) return _vs.apply(this, arguments);
      if (COOK.open) return { ok: false, reason: 'busy' };
      const dish = v.dish;
      if (((g.dishes && g.dishes[dish]) || 0) <= 0) { UI.toast('요리가 다 떨어졌어요! 뽑기권이나 아케이드 보상으로 모아요.', 'warn'); return { ok: false, reason: 'empty' }; }
      return cookOpen({ kind: 'vip', dish: dish, guest: v.guest, name: v.name });
    };
    wr._ct3Cook = true; UI.vipServeClick = wr;
  }
} catch (e) {}
/* 먹이기 → 실제 전투 버프 부여 (기존 경로·기존 기능 그대로 유지) */
try {
  const _cf = W.cafeFeed;
  if (typeof _cf === 'function' && !_cf._ct3Buff) {
    const wr = function(uid, dishId){
      const r = _cf.apply(this, arguments);
      try {
        if (r && r.ok) {
          const pm = CT3.pendingMul > 0 ? CT3.pendingMul : 1; CT3.pendingMul = 0;
          if (dishId === 'golden') { const left = ct3Grant('atk', pm); UI.toast('전투 공격 +20% · ' + ct3Fmt(left) + '! (황금버거)', 'good'); }
          else if (dishId === 'moon') { const left = ct3Grant('spd', pm); UI.toast('이동 +12% · 쿨타임 -10% · ' + ct3Fmt(left) + '! (달빛 수프)', 'good'); }
          TOP3.html = ''; ct3Render();
        }
      } catch (e) {}
      return r;
    };
    wr._ct3Buff = true; W.cafeFeed = wr;
  }
} catch (e) {}
/* 결투장 펫 공격력에도 적용 — D.petAtk 는 이 파일 이후 petland-v96-core.js 에서 다시 래핑되므로,
   로드 완료 후(부팅 타이밍) 최외곽에 한 번 더 설치해 v96 컬러·티어 배율 계산 뒤에 버프를 곱한다 */
try {
  const _pa = D.petAtk;
  if (typeof _pa === 'function' && !_pa._ct3Buff) {
    const wr = function(ent){ let v = _pa.apply(this, arguments); try { if (typeof v === 'number' && v > 0 && W.cafeBuffOn('atk')) v = Math.max(1, Math.round(v * CT3_ATK_MUL)); } catch (e) {} return v; };
    wr._ct3Buff = true; D.petAtk = wr;
  }
} catch (e) {}
/* v96-core 적재 후 재래핑 — 캔버스/폰트 프리로드나 부팅 흐름에서 petAtk 가 교체돼도 최외곽 유지 */
try { if (typeof document !== 'undefined' && document.createElement && document.addEventListener) { const _domReady = () => { try { const pa = D.petAtk; if (typeof pa === 'function' && !pa._ct3Buff) { const wr2 = function(ent){ let v = pa.apply(this, arguments); try { if (typeof v === 'number' && v > 0 && W.cafeBuffOn('atk')) v = Math.max(1, Math.round(v * CT3_ATK_MUL)); } catch (e) {} return v; }; wr2._ct3Buff = true; D.petAtk = wr2; } } catch (e) {} }; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _domReady, { once: true }); else setTimeout(_domReady, 0); } } catch (e) {}
/* 서바이벌 진입 직후 버프 배율 반영 */
try {
  const _as = W.arcadeStart;
  if (typeof _as === 'function' && !_as._ct3Buff) {
    const wr = function(){ const r = _as.apply(this, arguments); try { ct3Tick(true); } catch (e) {} return r; };
    wr._ct3Buff = true; W.arcadeStart = wr;
  }
} catch (e) {}
/* 카페 입장 시 카드 재장착 */
try {
  const _ai = W.cafeAIInit;
  if (typeof _ai === 'function' && !_ai._ct3Buff) {
    const wr = function(){ const r = _ai.apply(this, arguments); try { ct3Mount(); ct3Tick(true); } catch (e) {} return r; };
    wr._ct3Buff = true; W.cafeAIInit = wr;
  }
} catch (e) {}
try { ct3Mount(); } catch (e) {}
try { if (typeof setInterval === 'function') setInterval(function(){ try { ct3Tick(false); } catch (e) {} }, 1000); } catch (e) {}

/* ================================================================ 6) 이벤트 바인딩 (카페 툴바 · 편집 · 상점 · 전체화면) */
W.bindLife = function(){
  W.bindShop(); bindCafeInput();
  try { ct3Mount(); } catch (e) {}
  document.addEventListener('fullscreenchange', () => { if (D.UI.renderMenu && $('#menuModal') && $('#menuModal').classList.contains('open')) D.UI.renderMenu(); });
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('#cafeCook')) { W.cafeCookTap(); return; }
    if (t.closest('#cafeTop3More')) { W.cafeTop3Toggle(); return; }
    const ct3 = t.closest('[data-top3]'); if (ct3) { W.cafeTop3Act(ct3.getAttribute('data-top3')); return; }
    if (t.closest('#cafeShopBtn')) { try { if (W.cafeDiet) W.cafeDiet.close(); } catch (er) {} try { Sfx().click && Sfx().click(); } catch (er) {} W.openShop('all'); return; }
    if (t.closest('#cafeEditBtn')) { if (AI.edit) { W.cafeEditExit(); } else { W.cafeEditEnter(); UI.toast('꾸미기 모드 · 가구를 탭해 옮기세요!', 'good'); } return; }
    if (t.closest('#cafeFoodBtn')) { const b = $('.cafe-bottom'); if (b) { const willOpen = !b.classList.contains('open'); if (willOpen) { try { if (W.cafeDiet) W.cafeDiet.set('food'); } catch (er) {} b.classList.add('open'); } else { b.classList.remove('open'); try { if (W.cafeDiet) W.cafeDiet.note('food', false); } catch (er) {} } } return; }
    if (t.closest('#cafeRotBtn')) { W.cafeEditRotate(); return; }
    if (t.closest('#cafeStoreBtn')) { W.cafeEditStore(); return; }
    if (t.closest('#cafeEditDone')) { W.cafeEditExit(); return; }
    if (t.closest('#cafePetClose')) { W.cafeDeselect(); return; }
    const pa = t.closest('[data-pet-act]'); if (pa) { if (AI.selected != null) W.cafeInteract(AI.selected, pa.getAttribute('data-pet-act')); return; }
    if (t.closest('#bagHeroBtn')) { UI.closeBag(); UI.arcade && UI.arcade.openHeroPicker && UI.arcade.openHeroPicker(); return; }
    if (t.closest('#optShowRemote')) { D.game.settings.showRemotePets = D.game.settings.showRemotePets === false ? true : false; D.save(); W.applyVisibilityPrefs && W.applyVisibilityPrefs(); UI.renderMenu(); return; }
    if (t.closest('#optShowBubbles')) { D.game.settings.showBubbles = D.game.settings.showBubbles === false ? true : false; D.save(); UI.renderMenu(); return; }
  });
  // 기본 joyOpacity 적용
  try { document.body.style.setProperty('--joy-op', D.game.settings.joyOpacity != null ? D.game.settings.joyOpacity : 0.34); } catch (e) {}
};

})(window.CPL);
