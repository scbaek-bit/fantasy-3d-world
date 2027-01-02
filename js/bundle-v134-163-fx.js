/* ══════════════════════════════════════════════════════════════════════════════
   js/bundle-v134-163-fx.js — v175 병렬 3 런타임 JS 번들 (연속 Concat · index.html 로드 순서 100% 동일)
   원본 14개: petland-v134-weapons3d.js → petland-v143-vfx.js → petland-v144-true3d-vfx.js → petland-v148-ult-cinema.js → petland-v143-skills.js → petland-v169-genshin-hud.js → petland-v143-story.js → petland-v143-opening.js → petland-v144-survival-evo.js → petland-v145-title-emblem.js → petland-v161-house-interior.js → petland-v152-safezone-bgm.js → petland-v163-chest-rush-themes.js → petland-v163-juice-pack.js
   각 청크 앞 ─── [i/n] 원본파일명 ─── 마커 · 청크 경계 \n;\n 안전 구분자(세미콜론 누락 대비)
   원본 텍스트 무수정(1바이트도 변경 없음) — 생성 2027-01-02 v175
   ══════════════════════════════════════════════════════════════════════════════ */

/* ─── [1/14] petland-v134-weapons3d.js ─── */
/* 🐾 큐브 펫 랜드 ?v=174 — 실제 3D GLB 무기·보조 장착 (12클래스 × w0/w1/w2/s0/s1 = 60슬롯 · GLB 60/60 · 프로시저럴 0)
   출처: assets/models/weapons/manifest.json (schema fantasy3d.weapons-pack/v1 · Quaternius·KayKit CC0 161종)
   · GLTFLoader 캐시 로딩 → 손뼈(handslotr/l)에 정규화(maxDim=카테고리 길이 m, 그립 피벗 원점) 부착
   · v133 legend8 8슬롯(delta) 반영: knight_s1 황금 갑옷 · barbarian_s1 불사조 방패 · rogue_w2 바람 쌍단검 · paladin_w2 성스러운 망치 · witch_w2 별 마법봉 · blackknight_w1 심연의 낫 · vampire_s0 천사 반지
   · v141 마지막 4슬롯(60/60) — 기존 161 GLB 를 조립/틴트 변형(ASM)으로 채움: ranger_s0 화살통=Pouch+Arrow×3 · ranger_s1 하늘 날개 부츠=fistweapon_a_stacked 하늘색 리컬러 · ninja_s1 월영 두건=Armor_Leather 초록 틴트+Coin 브로치 · druid_s1 고대 숲의 띠=Ring1 가죽 틴트+Coin 버클
   · v142 마지막 불일치 2슬롯 해소(60/60 불일치 0) — druid_s0 나뭇잎 관 = Crown 숲초록 틴트(#2a8440) + Crystal2 잎날×4(#46a841·#5cbc4a) ASM · cleric_w0 축복의 홀 = staff_b 금빛 텍스처 리컬러(#ffe07a) ASM
   · PotionN_Filled: Liquid_* 재질 런타임 틴트 + Glass 반투명 · 로딩 실패 시 기존 프로시저럴 폴백(무중단) */
window.CPL = window.CPL || {};
(function(D){
'use strict';
var THREE = window.THREE; var W = D.W = D.W || {};
var V = '?v=174', BASE = 'assets/models/weapons/', ICON_BASE = 'assets/icons/weapons3d/128/';
var SLOTS = {
    knight: { w0:{"g": "medieval_weapons_pack/Sword.glb", "c": "검", "n": "낡은 철검", "m": "높음"}, w1:{"g": "kaykit_weapon_bits/sword_e.glb", "c": "검", "n": "단단한 롱소드", "m": "높음"}, w2:{"g": "medieval_weapons_pack/Sword_Golden.glb", "c": "검", "n": "드래곤 블레이드", "m": "중간"}, s0:{"g": "medieval_weapons_pack/Shield_Round.glb", "c": "방패", "n": "나무 원형 방패", "m": "높음"}, s1:{"g": "rpg_items_pack/Armor_Golden.glb", "c": "방어구", "n": "영웅의 황금 갑옷", "m": "중간"} },
    barbarian: { w0:{"g": "kaykit_weapon_bits/axe_a.glb", "c": "도끼", "n": "견습생 도끼", "m": "높음"}, w1:{"g": "medieval_weapons_pack/Axe_Small.glb", "c": "도끼", "n": "전투 도끼", "m": "높음"}, w2:{"g": "kaykit_weapon_bits/halberd.glb", "c": "창", "n": "전설의 할버드", "m": "높음"}, s0:{"g": "medieval_weapons_pack/Shield_Round_2.glb", "c": "방패", "n": "가죽 목제 방패", "m": "높음"}, s1:{"g": "kaykit_weapon_bits/shield_b.glb", "c": "방패", "n": "불사조 방패", "m": "중간"} },
    mage: { w0:{"g": "kaykit_weapon_bits/staff_a.glb", "c": "지팡이", "n": "낡은 마법봉", "m": "중간"}, w1:{"g": "kaykit_weapon_bits/wand_a.glb", "c": "완드", "n": "얼음 수정 마법봉", "m": "중간"}, w2:{"g": "kaykit_weapon_bits/staff_b.glb", "c": "지팡이", "n": "불사조 지팡이", "m": "중간"}, s0:{"g": "rpg_items_pack/Crystal1.glb", "c": "수정", "n": "마력 수정", "m": "중간"}, s1:{"g": "rpg_items_pack/Mineral.glb", "c": "수정", "n": "별빛 수정", "m": "중간"} },
    rogue: { w0:{"g": "kaykit_weapon_bits/dagger_a.glb", "c": "단검", "n": "낡은 쌍단검", "m": "높음"}, w1:{"g": "kaykit_weapon_bits/dagger_b.glb", "c": "단검", "n": "곡도 단검", "m": "높음"}, w2:{"g": "kaykit_weapon_bits/dagger_a.glb", "c": "단검", "n": "바람 쌍단검", "m": "중간"}, s0:{"g": "medieval_weapons_pack/Dagger_2.glb", "c": "단검", "n": "독묻은 단검", "m": "중간"}, s1:{"g": "medieval_weapons_pack/Dagger.glb", "c": "단검", "n": "그림자 보조검", "m": "높음"} },
    ranger: { w0:{"g": "medieval_weapons_pack/Bow_Wooden.glb", "c": "활", "n": "낡은 목제 석궁", "m": "중간"}, w1:{"g": "medieval_weapons_pack/Bow_Wooden2.glb", "c": "활", "n": "긴 장궁", "m": "높음"}, w2:{"g": "medieval_weapons_pack/Bow_Golden.glb", "c": "활", "n": "천둥 활", "m": "높음"}, s0:{"g": "rpg_items_pack/Pouch.glb", "c": "화살통", "n": "화살통", "m": "높음"}, s1:{"g": "kaykit_weapon_bits/fistweapon_a_stacked.glb", "c": "신발", "n": "하늘 날개 부츠", "m": "중간"} },
    paladin: { w0:{"g": "medieval_weapons_pack/Hammer_Double.glb", "c": "망치", "n": "성스러운 망치", "m": "높음"}, w1:{"g": "kaykit_weapon_bits/hammer_b.glb", "c": "망치", "n": "성스러운 철퇴", "m": "높음"}, w2:{"g": "rpg_items_pack/Hammer_Double_Golden.glb", "c": "망치", "n": "성스러운 망치", "m": "높음"}, s0:{"g": "kaykit_weapon_bits/shield_b.glb", "c": "방패", "n": "성광 방패", "m": "중간"}, s1:{"g": "medieval_weapons_pack/Shield_Celtic_Golden.glb", "c": "방패", "n": "태양의 방패", "m": "높음"} },
    ninja: { w0:{"g": "kaykit_weapon_bits/sword_c.glb", "c": "검", "n": "그림자 약탈 단검", "m": "높음"}, w1:{"g": "kaykit_weapon_bits/dagger_a.glb", "c": "단검", "n": "그림자 수리검", "m": "중간"}, w2:{"g": "kaykit_weapon_bits/staff_a.glb", "c": "지팡이", "n": "연옥 바람총", "m": "중간"}, s0:{"g": "rpg_items_pack/Dart.glb", "c": "투척", "n": "보조 수리검", "m": "중간"}, s1:{"g": "rpg_items_pack/Armor_Leather.glb", "c": "망토", "n": "월영 두건", "m": "중간"} },
    witch: { w0:{"g": "kaykit_weapon_bits/staff_a.glb", "c": "지팡이", "n": "별빛 빗자루", "m": "중간"}, w1:{"g": "kaykit_weapon_bits/wand_a.glb", "c": "완드", "n": "번개 마법봉", "m": "중간"}, w2:{"g": "kaykit_weapon_bits/wand_a.glb", "c": "완드", "n": "별 마법봉", "m": "중간"}, s0:{"g": "rpg_items_pack/Necklace2.glb", "c": "목걸이", "n": "마법 부적", "m": "높음"}, s1:{"g": "rpg_items_pack/Book4_Closed.glb", "c": "책", "n": "별빛 마도서", "m": "중간"} },
    blackknight: { w0:{"g": "medieval_weapons_pack/Sword_Big.glb", "c": "검", "n": "심연의 대검", "m": "중간"}, w1:{"g": "medieval_weapons_pack/Scythe.glb", "c": "낫", "n": "심연의 낫", "m": "높음"}, w2:{"g": "medieval_weapons_pack/Spear.glb", "c": "창", "n": "심연의 서리창", "m": "중간"}, s0:{"g": "medieval_weapons_pack/Shield_Heater_2.glb", "c": "방패", "n": "흑철 방패", "m": "중간"}, s1:{"g": "rpg_items_pack/Armor_Black.glb", "c": "방어구", "n": "심연의 흉갑", "m": "중간"} },
    vampire: { w0:{"g": "kaykit_weapon_bits/fistweapon_b_stacked.glb", "c": "장갑", "n": "붉은 발톱", "m": "중간"}, w1:{"g": "rpg_items_pack/Glove.glb", "c": "장갑", "n": "핏빛 팔보호대", "m": "중간"}, w2:{"g": "medieval_weapons_pack/Dagger.glb", "c": "단검", "n": "혈월 단검", "m": "높음"}, s0:{"g": "rpg_items_pack/Ring4.glb", "c": "반지", "n": "천사 반지", "m": "중간"}, s1:{"g": "rpg_items_pack/Potion1_Filled.glb", "c": "포션", "n": "붉은 달 엘릭서", "m": "중간"} },
    druid: { w0:{"g": "kaykit_weapon_bits/staff_b.glb", "c": "지팡이", "n": "고대 자연 지팡이", "m": "중간"}, w1:{"g": "kaykit_weapon_bits/spear_a.glb", "c": "창", "n": "대지의 창", "m": "높음"}, w2:{"g": "rpg_items_pack/Crystal3.glb", "c": "수정", "n": "세계수 수정구", "m": "중간"}, s0:{"g": "rpg_items_pack/Crown.glb", "c": "기타", "n": "나뭇잎 관", "m": "높음"}, s1:{"g": "rpg_items_pack/Ring1.glb", "c": "허리띠", "n": "고대 숲의 띠", "m": "중간"} },
    cleric: { w0:{"g": "kaykit_weapon_bits/staff_b.glb", "c": "지팡이", "n": "축복의 홀", "m": "중간"}, w1:{"g": "kaykit_weapon_bits/wand_a.glb", "c": "완드", "n": "축복의 마법봉", "m": "중간"}, w2:{"g": "rpg_items_pack/Book2_Closed.glb", "c": "책", "n": "천상의 성서", "m": "높음"}, s0:{"g": "rpg_items_pack/Book1_Closed.glb", "c": "책", "n": "기도서", "m": "높음"}, s1:{"g": "rpg_items_pack/Book3_Closed.glb", "c": "책", "n": "축복의 성서", "m": "높음"} }
};

/* 카테고리별 정규화 — len: 월드 목표 최대변(m) · grip: 손잡이 위치(긴 축 min→max 비율) */
var CAT = {
  '검':     { len: 1.00, grip: 0.13 },
  '단검':   { len: 0.80, grip: 0.17 },
  '도끼':   { len: 1.10, grip: 0.22 },
  '망치':   { len: 1.15, grip: 0.22 },
  '창':     { len: 1.60, grip: 0.17 },
  '지팡이': { len: 1.40, grip: 0.22 },
  '완드':   { len: 0.72, grip: 0.26 },
  '낫':     { len: 1.18, grip: 0.20 },
  '활':     { len: 1.10, grip: 0.50 },
  '방패':   { len: 0.60, grip: 0.50 },
  '포션':   { len: 0.26, grip: 0.20 },
  '책':     { len: 0.34, grip: 0.50 },
  '반지':   { len: 0.17, grip: 0.50 },
  '수정':   { len: 0.28, grip: 0.50 },
  '투척':   { len: 0.42, grip: 0.45 },
  '방어구': { len: 0.64, grip: 0.50 },
  '목걸이': { len: 0.32, grip: 0.50 },
  '장갑':   { len: 0.32, grip: 0.50 },
  '화살통': { len: 0.42, grip: 0.30 },
  '신발':   { len: 0.40, grip: 0.50 },
  '망토':   { len: 0.52, grip: 0.50 },
  '허리띠': { len: 0.34, grip: 0.50 },
  '기타':   { len: 0.34, grip: 0.50 }
};
var DUAL = { rogue_w0: 1, rogue_w2: 1 };
/* v141 — GLB 없는 마지막 4슬롯 조립(ASM): 기존 161 GLB 를 위치·회전(도)·틴트(mat/rc)로 재료 조합. 아이콘 렌더 스크립트와 같은 수치를 쓴다 */
var ASM = {
  ranger_s0: { parts: [
    { g: 'rpg_items_pack/Pouch.glb', mat: { 'DarkRed': 0xd9a441 } },
    { g: 'rpg_items_pack/Arrow.glb', p: [-0.09, 0.84, 0.02], r: [183.44, 34.38, -17.19], s: 0.76, mat: { 'DarkRed': 0xe8c98a, 'LightWood': 0x8a5a34 } },
    { g: 'rpg_items_pack/Arrow.glb', p: [0.0, 0.92, 0.06], r: [183.44, 11.46, 1.15], s: 0.78, mat: { 'DarkRed': 0xe8c98a, 'LightWood': 0x8a5a34 } },
    { g: 'rpg_items_pack/Arrow.glb', p: [0.09, 0.84, 0.0], r: [183.44, -34.38, 16.04], s: 0.76, mat: { 'DarkRed': 0xe8c98a, 'LightWood': 0x8a5a34 } }
  ] },
  ranger_s1: { parts: [ { g: 'kaykit_weapon_bits/fistweapon_a_stacked.glb', rc: 0x58b6f0 } ] },
  ninja_s1: { parts: [ { g: 'rpg_items_pack/Armor_Leather.glb', mat: { 'Brown': 0x0a2e1c } }, { g: 'rpg_items_pack/Coin.glb', p: [0, 0.05, 0.30], s: 0.24 } ] },
  druid_s1: { parts: [ { g: 'rpg_items_pack/Ring1.glb', r: [-65.89, 0, 0], mat: { 'Golden': 0x3a1c0c } }, { g: 'rpg_items_pack/Coin.glb', p: [0, -0.13, 0.33], s: 0.30 } ] },
  /* v142 — 마지막 불일치 2슬롯 해소 */
  druid_s0: { parts: [ /* 나뭇잎 관: 금관을 숲초록으로 물들이고 Crystal2 잎날 4장을 관 위에 꽂은 조립 */
    { g: 'rpg_items_pack/Crown.glb', mat: { 'Gold': 0x2a8440 } },
    { g: 'rpg_items_pack/Crystal2.glb', p: [-0.30, 0.36, 0.0], r: [0, 0, 40], s: 0.34, mat: { 'Pink': 0x46a841 } },
    { g: 'rpg_items_pack/Crystal2.glb', p: [0.30, 0.36, 0.0], r: [0, 0, -40], s: 0.34, mat: { 'Pink': 0x46a841 } },
    { g: 'rpg_items_pack/Crystal2.glb', p: [-0.11, 0.46, 0.06], r: [0, 0, 14], s: 0.30, mat: { 'Pink': 0x5cbc4a } },
    { g: 'rpg_items_pack/Crystal2.glb', p: [0.11, 0.46, 0.06], r: [0, 0, -14], s: 0.30, mat: { 'Pink': 0x5cbc4a } }
  ] },
  cleric_w0: { parts: [ { g: 'kaykit_weapon_bits/staff_b.glb', rc: 0xffe07a } ] } /* 축복의 홀: 수정 지팡이를 금빛 텍스처 리컬러 */
};
var LIQ_HEX = { Red: 0xe53935, Yellow: 0xfdd835, Green: 0x43a047, Magenta: 0xd81b60, Cyan: 0x26c6da };
/* 손에 드는 보조 장비 — 나머지는 몸(chest/head)에 부착 */
var HAND_L = { '방패': 1, '책': 1, '수정': 1, '목걸이': 1, '반지': 1, '포션': 1, '투척': 1, '단검': 1, '기타_손': 1 };
var BODY_TARGET = { '방어구': 'chest' };
/* 손별 홀더 회전(라디안) — 기존 프로시저럴 wr 과 동일 기준 */
var WR_R = {
  knight: { rx: 0.05, rz: -0.12, py: 0.02 }, ranger: { rx: 0.05, rz: 0.2, ry: 0.15, py: 0.0 }, mage: { rx: 0.15, rz: 0.12, py: 0.02 },
  barbarian: { rx: -0.1, rz: -0.1, py: 0.02 }, rogue: { rx: 0.0, rz: -0.08, py: 0.01 },
  ninja: { rx: 0.0, rz: -0.08, py: 0.01 }, vampire: { rx: 0.0, rz: -0.08, py: 0.01 },
  paladin: { rx: -0.2, rz: 0.15, py: 0.02 }, blackknight: { rx: -0.2, rz: 0.15, py: 0.02 }, cleric: { rx: -0.2, rz: 0.15, py: 0.02 },
  witch: { rx: -0.2, rz: 0.15, py: 0.02 }, druid: { rx: -0.2, rz: 0.15, py: 0.02 }
};
var WR_L = { rx: 0.10, rz: 0.16, ry: 0.0, py: 0.02 };

var _cache = {}, _waiting = {}, _stat = { requested: 0, loaded: 0, failed: 0, attached: 0, failedSlots: [] };

function resolveSlot(cls, slot){ var t = SLOTS[cls]; return t ? (t[slot] || null) : null; }
function slotInfo(id){
  var m = /^([a-z]+)_([ws][0-2])$/.exec(String(id || '')); if (!m) return null;
  var d = resolveSlot(m[1], m[2]); if (!d) return null;
  return { cls: m[1], slot: m[2], glb: d.g, cat: d.c, name: d.n, match: d.m };
}
function has3D(id){ var i = slotInfo(id); return !!(i && i.glb); }
D.equipIconSrc = function(id){
  var info = slotInfo(id);
  if (info && info.glb) return ICON_BASE + id + '.png' + V;
  return 'assets/icons/chibi/128/' + (D.equipIcon ? D.equipIcon(id) : 'sword') + '.png' + V;
};

function loadGLB(rel, ok, fail){
  var url = BASE + rel + V;
  if (_cache[url]) { ok(_cache[url]); return; }
  if (_waiting[url]) { _waiting[url].push([ok, fail]); return; }
  _waiting[url] = [[ok, fail]];
  _stat.requested++;
  try {
    if (!THREE || !THREE.GLTFLoader) throw new Error('no GLTFLoader');
    new THREE.GLTFLoader().load(url, function(g){
      _cache[url] = g; _stat.loaded++;
      var q = _waiting[url]; delete _waiting[url];
      for (var i = 0; i < q.length; i++) { try { q[i][0](g); } catch (e) {} }
    }, undefined, function(err){
      _stat.failed++; _stat.failedSlots.push(rel);
      var q = _waiting[url]; delete _waiting[url];
      for (var i = 0; i < q.length; i++) { try { q[i][1] && q[i][1](err); } catch (e) {} }
    });
  } catch (e) { _stat.failed++; delete _waiting[url]; try { fail && fail(e); } catch (e2) {} }
}

/* 텍스처 리컬러 — KayKit 아틀라스(WebP) 픽셀 휘도를 유지한 채 원하는 색조로 다시 칠한다(아이콘 렌더 스크립트와 동일 공식) */
function recolorMap(map, hex){
  try {
    var img = map && map.image; if (!img) return map;
    var w = img.width || 512, h = img.height || 512;
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var ctx = cv.getContext('2d'); ctx.drawImage(img, 0, 0, w, h);
    var id = ctx.getImageData(0, 0, w, h), d = id.data;
    var r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255;
    for (var i = 0; i < d.length; i += 4) {
      var l = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
      var k = 0.38 + 0.80 * l;
      d[i] = Math.min(255, r * k); d[i + 1] = Math.min(255, g * k); d[i + 2] = Math.min(255, b * k);
    }
    ctx.putImageData(id, 0, 0);
    var nt = map.clone(); nt.image = cv; nt.needsUpdate = true; return nt;
  } catch (e) { return map; }
}

/* GLB 원본 → 인스턴스용 씬(복제·재질 클론·Liquid 틴트·Glass 반투명·부품 틴트/리컬러) */
function prepScene(gltf, spec, def, opt){
  spec = spec || {};
  var root = gltf.scene.clone(true);
  var isFilled = /_Filled\.glb$/.test(def.glb || '');
  root.traverse(function(o){
    if (!o.isMesh) return;
    o.frustumCulled = false; o.castShadow = true; o.receiveShadow = true;
    var mats = Array.isArray(o.material) ? o.material : [o.material];
    var out = mats.map(function(m){
      if (!m) return m;
      var c = m.clone(); c.userData = c.userData || {};
      var nm = c.name || '';
      if (/^Liquid_/.test(nm)) {
        var key = nm.split('_')[1]; var hx = LIQ_HEX[key];
        if (hx != null && c.color) { c.color.setHex(hx); c.roughness = 0.22; c.metalness = 0.05; if (c.emissive) { c.emissive.setHex(hx); c.emissiveIntensity = 0.12; } }
      }
      if (isFilled && nm === 'Glass') { c.transparent = true; c.opacity = 0.2; c.roughness = 0.06; c.metalness = 0.0; c.depthWrite = false; if (c.color) c.color.setHex(0xdff4ff); }
      if (spec.mat && spec.mat[nm] != null && c.color) c.color.setHex(spec.mat[nm]);
      if (spec.rc != null) { if (c.map) c.map = recolorMap(c.map, spec.rc); else if (c.color) c.color.setHex(spec.rc); }
      if (c.envMapIntensity != null) c.envMapIntensity = 0.6;
      if (opt.glow > 0 && c.emissive && !/^Liquid_/.test(nm)) { c.emissive.setHex(opt.glowHex || 0x6b4e14); c.emissiveIntensity = Math.max(c.emissiveIntensity || 0, opt.glow * 0.22); }
      return c;
    });
    o.material = Array.isArray(o.material) ? out : out[0];
  });
  return root;
}

/* GLB 인스턴스 정규화 — 단일 GLB 또는 ASM 부품 조립(def.parts) → maxDim 스케일·그립 피벗 원점 */
function buildInstance(def, opt){
  opt = opt || {};
  var cat = def.c, cfg = CAT[cat] || CAT['기타'];
  var root;
  if (def.parts && def.parts.length) {
    root = new THREE.Group();
    for (var i = 0; i < def.parts.length; i++) {
      var pt = def.parts[i], sp = pt.spec || {};
      var wrap = new THREE.Group();
      wrap.add(prepScene(pt.gltf, sp, def, opt));
      var rr = sp.r || [0, 0, 0];
      wrap.rotation.set(rr[0] * Math.PI / 180, rr[1] * Math.PI / 180, rr[2] * Math.PI / 180);
      wrap.scale.setScalar(sp.s || 1);
      var pp = sp.p || [0, 0, 0]; wrap.position.set(pp[0], pp[1], pp[2]);
      root.add(wrap);
    }
  } else {
    root = prepScene(def.gltf, null, def, opt);
  }
  root.updateMatrixWorld(true);
  var box = new THREE.Box3().setFromObject(root);
  if (box.isEmpty()) return null;
  var sz = new THREE.Vector3(); box.getSize(sz);
  var md = Math.max(sz.x, sz.y, sz.z) || 1;
  var sc = cfg.len / md;
  /* 그립/가드 피벗: X·Z 중심, Y는 grip 비율 (손에 쥐는 부근이 원점) */
  var ctr = new THREE.Vector3(); box.getCenter(ctr);
  var pivot = new THREE.Vector3(ctr.x, box.min.y + sz.y * cfg.grip, ctr.z);
  var g = new THREE.Group(); g.name = 'v134_glb_' + (opt.slotId || '');
  root.scale.setScalar(sc);
  root.position.set(-pivot.x * sc, -pivot.y * sc, -pivot.z * sc);
  /* 카테고리 회전 보정 (책: 표지 정면, 방패: 정면) */
  if (cat === '책') g.rotation.y = Math.PI / 2;
  if (cat === '활') g.rotation.z = Math.PI / 2; /* 활: 손목 +Y(전방) 대신 세로로 세워 궁수 자세처럼 */
  g.add(root);
  g.userData.isV134Weapon = true;
  g.userData.slotId = opt.slotId || null; g.userData.category = cat;
  if (DUAL[opt.slotId]) {
    var r2 = root.clone(true);
    r2.rotation.z = -0.42; root.rotation.z = 0.42;
    r2.position.x = 0.10; root.position.x = -0.10;
    g.add(r2);
  }
  return g;
}

function makeHolder(bone, wr, name){
  if (!bone) return null;
  bone.updateWorldMatrix(true, false);
  var ws = new THREE.Vector3(); bone.getWorldScale(ws);
  var inv = 1 / Math.max(0.0001, Math.abs(ws.x) || 1);
  var holder = new THREE.Group(); holder.name = name || 'held_prop_v134';
  holder.scale.setScalar(inv);
  holder.rotation.set((wr && wr.rx) || 0, (wr && wr.ry) || 0, (wr && wr.rz) || 0);
  holder.position.set((wr && wr.px) || 0, (wr && wr.py) || 0, (wr && wr.pz) || 0);
  bone.add(holder);
  return holder;
}
function hideProc(prop){
  if (!prop) return;
  if (prop.isMesh || prop.isSkinnedMesh) {
    /* 원본 재질 공유 보호: 복제 후 material.visible=false (prop.visible 는 유지 → 궁/마법 발사·검광 로직 무중단) */
    try { prop.material = Array.isArray(prop.material) ? prop.material.map(function(m){ var c = m.clone(); c.visible = false; return c; }) : (function(){ var c = prop.material.clone(); c.visible = false; return c; })(); } catch (e) {}
    return;
  }
  prop.traverse(function(o){ if (o.isMesh || o.isSkinnedMesh) o.visible = false; });
}
function normWr(wr){ return wr || {}; }

/* 히어로 빌드 직후 호출 — 장착 슬롯(equipWeapon/equipShield)의 GLB 를 손/몸에 부착. 실패 시 프로시저럴 그대로 */
function equip(o){
  try {
    if (!o || !o.cls || !o.gear) return;
    var cls = o.cls, gear = o.gear;
    if (gear.weaponOn === false) return;
    var wId = /^[a-z]+_w[0-2]$/.test(String(gear.equipWeapon || '')) ? gear.equipWeapon : (cls + '_w0');
    var sId = gear.shieldOn === false ? null : (/^[a-z]+_s[0-2]$/.test(String(gear.equipShield || '')) ? gear.equipShield : (cls + '_s0'));
    var wInfo = slotInfo(wId), sInfo = sId ? slotInfo(sId) : null;
    var glow = Math.min(1, gear.glow || 0);
    var glowHex = gear.equipStyle === 'C' ? 0x9a6a14 : 0x3a5a8a;
    var bones = o.bones || {};
    if (wInfo && wInfo.glb) attach(o, wInfo, 'R', gear, glow, glowHex);
    if (sInfo && sInfo.glb) attach(o, sInfo, 'L', gear, glow, glowHex);
  } catch (e) { try { console.warn('[v134 weapons]', e); } catch (e2) {} }
}

function loadMany(list, ok){
  var out = new Array(list.length), left = list.length;
  if (!left) { ok(out); return; }
  list.forEach(function(rel, i){
    loadGLB(rel, function(g){ out[i] = g; if (--left === 0) ok(out); }, function(){ if (--left === 0) ok(out); });
  });
}

function placeAttached(o, info, hand, cat, slotId, inst){
  if (!inst) { _stat.failed++; _stat.failedSlots.push(slotId); return; }
  var holder = null, hide = null;
  if (hand === 'R') {
    if (o.mode === 'native') {
      holder = makeHolder(o.bones.R, normWr(WR_R[info.cls]), 'held_prop_v134w'); hide = o.prop;
    } else {
      holder = o.prop && o.prop.parent; hide = o.prop;
    }
  } else {
    /* offhand */
    var tgt = BODY_TARGET[cat] ? BODY_TARGET[cat] : 'handL';
    if (tgt === 'chest' || tgt === 'head') {
      var bone = null; try { bone = o.model && o.model.getObjectByName(tgt); } catch (e) {}
      if (bone) {
        holder = makeHolder(bone, { rx: 0, ry: 0, rz: 0, py: 0 }, 'v134_body_' + cat);
        if (holder) {
          if (tgt === 'head') { holder.position.set(0, 0.24, 0.01); inst.position.set(0, 0.0, 0); }
          else { holder.position.set(0, -0.15, 0.10); }
        }
        hide = o.shieldProp || (o.mode === 'native' ? null : o.shieldProp);
      } else { tgt = 'handL'; }
    }
    if (tgt === 'handL' && !holder) {
      if (o.mode === 'native') {
        holder = makeHolder(o.bones.L, normWr(cat === '방패' ? { rx: 0, ry: 0, rz: 0, py: 0 } : WR_L), 'held_prop_v134l');
        hide = o.shieldProp;
      } else if (o.propL && o.propL.parent) {
        holder = o.propL.parent; hide = o.propL;
      } else {
        holder = makeHolder(o.bones.L, normWr(cat === '방패' ? { rx: 0, ry: 0, rz: 0, py: 0 } : WR_L), 'held_prop_v134l');
      }
    }
  }
  if (!holder) { _stat.failed++; _stat.failedSlots.push(slotId); return; }
  holder.add(inst);
  if (hide) hideProc(hide);
  if (o.api) { o.api.v134Weapons = o.api.v134Weapons || []; o.api.v134Weapons.push({ slot: slotId, hand: hand, cat: cat }); }
  _stat.attached++;
}

function attach(o, info, hand, gear, glow, glowHex){
  var slotId = info.cls + '_' + info.slot, cat = info.cat;
  var asm = ASM[slotId];
  if (asm) {
    loadMany(asm.parts.map(function(p){ return p.g; }), function(list){
      var parts = [];
      for (var i = 0; i < asm.parts.length; i++) if (list[i]) parts.push({ gltf: list[i], spec: asm.parts[i] });
      if (!parts.length) { _stat.failed++; _stat.failedSlots.push(slotId); return; }
      var instA = buildInstance({ glb: asm.parts[0].g, c: cat, parts: parts }, { slotId: slotId, glow: glow, glowHex: glowHex });
      placeAttached(o, info, hand, cat, slotId, instA);
    });
    return;
  }
  loadGLB(info.glb, function(g){
    var inst = buildInstance({ gltf: g, glb: info.glb, c: cat }, { slotId: slotId, glow: glow, glowHex: glowHex });
    placeAttached(o, info, hand, cat, slotId, inst);
  }, function(){ /* 실패 → 기존 프로시저럴 폴백 유지 */ });
}

Object.assign(W, {
  V134W: {
    SLOTS: SLOTS, CAT: CAT, DUAL: DUAL, ASM: ASM, ICON_BASE: ICON_BASE, VERSION: V,
    resolveSlot: resolveSlot, slotInfo: slotInfo, has3D: has3D,
    equip: equip, iconUrl: function(id){ return D.equipIconSrc ? D.equipIconSrc(id) : null; },
    state: function(){ return { requested: _stat.requested, loaded: _stat.loaded, failed: _stat.failed, attached: _stat.attached, failedSlots: _stat.failedSlots.slice(), cached: Object.keys(_cache).length }; },
    _buildInstance: buildInstance
  }
});
D.V134W = W.V134W;

/* v134(#62395): 고유 스킬 아이콘 12클래스 매핑 — 실제 스킬 이름·동작에서 유추 가능한 기존 치비 아이콘 (칼·검류 금지) */
var SKILL_ICON = {
  knight: 'barrier_shield',   /* 방패 강타 — 방패 돌진 강타 */
  barbarian: 'flail',         /* 회전 베기 — 360° 회전 도리깨 참격 */
  mage: 'flame_hot',          /* 유성 낙하 — 불덩이 유성 3연 폭발 */
  rogue: 'bolt_energy',       /* 그림자 돌진 — 번개 같은 순간 돌진 연격 */
  ranger: 'target_aim',       /* 연속 화살 — 조준 후 5연 화살 */
  paladin: 'sparkle_pop',     /* 성광 쇄도 — 성스러운 빛의 망치 폭발 */
  ninja: 'boomerang',         /* 연옥 수리검 — 던지는 수리검 5연타 */
  witch: 'star_gold',         /* 별빛 소나기 — 하늘에서 쏟아지는 별빛 폭탄 */
  blackknight: 'aura_shard',  /* 심연 강타 — 보랏빛 어둠의 충격파 */
  vampire: 'potion',          /* 붉은 만찬 — 붉은 피의 흡혈 회복 */
  druid: 'javelin',           /* 대지의 가시 — 뾰족한 가시 폭풍 */
  cleric: 'heart_hp'          /* 천상의 축복 — 빛기둥 정화·회복 */
};
D.SKILL_ICON = SKILL_ICON;
W.V134W.SKILL_ICON = SKILL_ICON;

/* 장비 변경 → HUD 공격·스킬 버튼 아이콘 즉시 갱신 */
try {
  var _rfH = W.refreshFieldHero;
  if (_rfH && !_rfH._v134) {
    W.refreshFieldHero = function(){ var r = _rfH.apply(this, arguments); try { D.UI && D.UI.updateHeroStatus && D.UI.updateHeroStatus(); } catch (e) {} return r; };
    W.refreshFieldHero._v134 = 1;
  }
} catch (e) {}
})(window.CPL);

;

/* ─── [2/14] petland-v143-vfx.js ─── */
/* 🐾 팡팡 펫 월드 — v143 전투 3D VFX (평면 동그란 링 0 · 진짜 3D 검기 리본 · 방향성 스파크 · 환경 임팩트 5종)
   CPL.V143VFX API
     slash(scene, { x, y, z, facing, kind:'h'|'diag'|'cross'|'spin'|'helix'|'line', color, size, width, life, owner, pal })
       → 월드 공간에 고정된 3D 리본 메시(빌보드 아님 · 평면 링 지오메트리 미사용) — ShaderMaterial 로 코어(흰색)→스킬색 그라디언트,
         머리(head)가 휩쓸고 지나가며 꼬리가 사라지는 스윕 애니메이션. 저사양(W.lowspec/gfx:'low')은 Sakuga 스프라이트 3연발 폴백.
     sparks(scene, x, y, z, { count, color, dirX, dirZ, spread, speed, up, life }) → 옥타헤드론 3D 스파크(풀 재사용).
     impact(scene, type, x, z, opts) → 'crack'(바닥 균열 데칼) · 'fire'(불기둥) · 'lightning'(번개 줄기) · 'lightpillar'(빛기둥) · 'meteor'(유성 낙하).
     marker(scene, x, z, { color, r, life }) → 4코너 브래킷 지면 마커(링 금지 규칙의 조준 표시).
     update(dt) — hero.update 안에서 매 프레임 호출. stats() → 최근 5초 리본/스파크/임팩트 수(자동 검수 훅).
   성능 예산: 동시 리본 4 · 임팩트 8 · 스파크 16 · 마커 6. ShaderMaterial 2종(리본 / 기둥). 지오메트리·캔버스 텍스처는 캐시/1회 생성. */
window.CPL = window.CPL || {};
(function (D) {
'use strict';
var W = D.W || (D.W = {});
var TAU = Math.PI * 2;

var V = D.V143VFX = {
  version: 143,
  ribbons: [],
  _sparks: [],
  impacts: [],
  markers: [],
  plays: { ribbon: 0, spark: 0, impact: 0, marker: 0 },
  _events: { ribbon: [], spark: [], impact: [], marker: [] },
  caps: { ribbon: 4, impact: 8, spark: 16, marker: 6 }
};

function _log(kind) { var a = V._events[kind]; a.push(Date.now()); if (a.length > 96) a.shift(); }
function _recent(kind) { var a = V._events[kind], now = Date.now(), n = 0; for (var i = 0; i < a.length; i++) if (now - a[i] <= 5000) n++; return n; }
function _lowSpec() {
  try {
    if (W.lowspec) return true;
    if (W.quality === 'low' || W.quality === 'ultra') return true;
    if (W.particleScale != null && W.particleScale <= 0.5) return true;
    if (W.autoFps != null && W.autoFps > 0 && W.autoFps < 42) return true;
    if (W.lowFps === true) return true;
    if (D.game && D.game.settings && D.game.settings.gfx === 'low') return true;
  } catch (e) {}
  return false;
}
/* v149: 저사양/저FPS 시 동시 VFX 상한 50% 캡 (리본 4→2 · 스파크 16→8 · 임팩트 8→4 · 마커 6→3) — 타격감은 Sakuga·스파크 최소치로 유지 */
function _cap(name) {
  var base = (V.caps && V.caps[name]) || 0;
  if (!_lowSpec() || base <= 1) return base;
  return Math.max(1, Math.ceil(base * 0.5));
}
V.effectiveCaps = function () {
  return { ribbon: _cap('ribbon'), impact: _cap('impact'), spark: _cap('spark'), marker: _cap('marker'), low: _lowSpec() };
};
function _three() { return (typeof window !== 'undefined' && window.THREE) ? window.THREE : null; }
/* v167: 저사양 검기 폴백용 LowPolyVFX 지연 조회 (미탑재·구형에서는 null → Sakuga 폴백 유지) */
function _lp3d() {
  try {
    var LP = (typeof window !== 'undefined' && window.LowPolyVFX) ? window.LowPolyVFX : ((D && D.LowPolyVFX) || null);
    if (!LP || typeof LP.attach !== 'function' || typeof LP.slashRibbon !== 'function' || typeof LP.sparks !== 'function') return null;
    return LP;
  } catch (e) { return null; }
}
function _sceneAlive(scene) { return !!(scene && scene.isScene !== false); }

/* ================================================================ stats (자동 검수 훅) */
V.stats = function () {
  var meshes = 0, i;
  for (i = 0; i < V.ribbons.length; i++) meshes += V.ribbons[i].meshes || 1;
  for (i = 0; i < V._sparks.length; i++) meshes += 1;
  for (i = 0; i < V.impacts.length; i++) meshes += V.impacts[i].meshes || 1;
  for (i = 0; i < V.markers.length; i++) meshes += 1;
  return {
    ribbons: V.ribbons.length, sparks: V._sparks.length, impacts: V.impacts.length, markers: V.markers.length, meshes: meshes,
    plays: { ribbon: V.plays.ribbon, spark: V.plays.spark, impact: V.plays.impact, marker: V.plays.marker },
    recent: { ribbon: _recent('ribbon'), spark: _recent('spark'), impact: _recent('impact'), marker: _recent('marker') }
  };
};
W.combatVfxStats = V.stats;

/* ================================================================ 1) SlashRibbon — 진짜 3D 검기 리본 */
var RIB_N = 12;
var RIB_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
var RIB_FS = [
  'uniform vec3 uColor; uniform float uHead; uniform float uOpacity; varying vec2 vUv;',
  'void main(){',
  '  float d = uHead - vUv.x;',
  '  float lead = smoothstep(0.0, 0.035, d);',
  '  float fade = 1.0 - clamp(d / 0.92, 0.0, 1.0);',
  '  float a = lead * pow(fade, 1.25);',
  '  float edge = 1.0 - vUv.y;',
  '  float core = pow(max(edge, 0.0), 4.0);',
  '  vec3 col = mix(uColor * 1.45, vec3(1.0), core);',
  '  col += uColor * (0.5 * pow(max(edge, 0.0), 2.0));   /* v151(#66734): 검기 발광↑ — 궤적 외곽까지 색광이 살아나게 */',
  '  a *= 0.12 + 0.88 * pow(max(edge, 0.0), 1.35);',
  '  a = clamp(a * 1.2 + 0.02, 0.0, 1.0);',
  '  a *= uOpacity;',
  '  if (a < 0.005) discard;',
  '  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));',
  '}'
].join('\n');

/* 리본 띠 스펙 — 로컬 좌표(전방 +z, 오른쪽 +x, 위 +y). 각 샘플 { p:[x,y,z] 중심, b:[x,y,z] 띠 폭 방향, w:폭, t:0..1 } */
function _ribbonStrip(kind, R, Wd, arc) {
  var pts = [], i, t, ang, half, x, y, z, w, bx, by, bz, p;
  if (kind === 'line') {
    for (i = 0; i <= RIB_N; i++) {
      t = i / RIB_N;
      pts.push({ p: [0, 0.28 * t * t, R * t], b: [0, 1, 0], w: Wd * Math.pow(Math.sin(Math.PI * t), 0.6), t: t });
    }
    return pts;
  }
  if (kind === 'spin' || kind === 'helix') {
    var turns = kind === 'spin' ? 1.12 : 1.5, rad = kind === 'spin' ? R : R * 0.62;
    var y0 = kind === 'spin' ? -0.42 : -0.5, y1 = kind === 'spin' ? 0.42 : 1.35;
    for (i = 0; i <= RIB_N; i++) {
      t = i / RIB_N;
      ang = -turns * Math.PI + t * turns * TAU;
      y = y0 + (y1 - y0) * t;
      w = Wd * (kind === 'spin' ? 1.15 : 0.95) * Math.pow(Math.sin(Math.PI * t), 0.55);
      pts.push({ p: [Math.sin(ang) * rad, y, Math.cos(ang) * rad], b: [0, 1, 0], w: w, t: t });
    }
    return pts;
  }
  if (kind === 'diag') {
    /* 대각 검기 — 오른쪽 아래 → 왼쪽 위로 휘어 오르는 사선 리본 */
    var a = 0.86, ca = Math.cos(a), sa = Math.sin(a);
    half = arc || 1.02;
    for (i = 0; i <= RIB_N; i++) {
      t = i / RIB_N;
      ang = half - 2 * half * t;            /* +half(아래) → -half(위) */
      var s = Math.sin(ang) * R, c = Math.cos(ang) * R;
      x = s * ca; y = s * sa; z = c;
      bx = Math.sin(ang) * ca; by = Math.sin(ang) * sa; bz = Math.cos(ang);
      w = Wd * Math.pow(Math.sin(Math.PI * t), 0.62);
      pts.push({ p: [x, y, z], b: [bx, by, bz], w: w, t: t });
    }
    return pts;
  }
  /* 'h' — 가로 베기: 수평면 호(살짝 위로 들림) */
  half = arc || 1.08;
  for (i = 0; i <= RIB_N; i++) {
    t = i / RIB_N;
    ang = -half + 2 * half * t;
    x = Math.sin(ang) * R; z = Math.cos(ang) * R; y = 0.12 * Math.sin(Math.PI * t);
    bx = Math.sin(ang); by = 0.1 * Math.cos(Math.PI * t); bz = Math.cos(ang);
    w = Wd * Math.pow(Math.sin(Math.PI * t), 0.62);
    pts.push({ p: [x, y, z], b: [bx, by, bz], w: w, t: t });
  }
  return pts;
}

function _buildRibbonGeometry(THREE, strips) {
  var pos = [], uv = [], idx = [], base = 0, s, i, q, P, B, hw, tx, ty, tz;
  for (s = 0; s < strips.length; s++) {
    var pts = strips[s];
    for (i = 0; i < pts.length; i++) {
      q = pts[i]; P = q.p; B = q.b; hw = q.w * 0.5;
      /* 삼각함수 없이 정규화 */
      var bl = Math.sqrt(B[0] * B[0] + B[1] * B[1] + B[2] * B[2]) || 1;
      tx = B[0] / bl * hw; ty = B[1] / bl * hw; tz = B[2] / bl * hw;
      pos.push(P[0] + tx, P[1] + ty, P[2] + tz); uv.push(q.t, 0);   /* v=0 절삭날(바깥) */
      pos.push(P[0] - tx, P[1] - ty, P[2] - tz); uv.push(q.t, 1);   /* v=1 안쪽 꼬리 */
    }
    for (i = 0; i < pts.length - 1; i++) {
      var a0 = base + i * 2;
      idx.push(a0, a0 + 2, a0 + 1, a0 + 1, a0 + 2, a0 + 3);
    }
    base += pts.length * 2;
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  return geo;
}

function _killRibbon(i) {
  var r = V.ribbons[i]; if (!r) return;
  try { if (r.group && r.group.removeFromParent) r.group.removeFromParent(); else if (r.group && r.group.parent) r.group.parent.remove(r.group); } catch (e) {}
  try { r.geo.dispose(); } catch (e) {}
  try { r.mat.dispose(); } catch (e) {}
  V.ribbons.splice(i, 1);
}

V.slash = function (scene, o) {
  o = o || {};
  var THREE = _three(); if (!scene || !THREE || !THREE.BufferGeometry) return null;
  var kind = o.kind || 'h';
  /* v151(#66734): 3연타 동작·검기 확대 — 아크 크기 4.4→6.4 · 두께 0.95→1.5 상한 상향 */
  var size = Math.max(1.0, Math.min(6.4, +o.size || 2.2));
  var width = Math.max(0.12, Math.min(1.5, o.width != null ? +o.width : size * 0.22));
  var life = Math.max(0.12, Math.min(0.5, +o.life || 0.2));
  var color = o.color != null ? o.color : 0x8fd0ff;
  if (_lowSpec()) {
    /* v167: 저사양 검기도 2D Sakuga 스프라이트 대신 3D LowPolyVFX(초승달 리본 + 불티) — 던전·필드 Sprite 0.
       LowPolyVFX 미탑재(단독 로드·구형)에서만 아래 Sakuga 3연발 폴백을 그대로 쓴다. */
    var LP3 = _lp3d();
    if (LP3) {
      try {
        var yaw3 = +o.facing || 0, dx3 = Math.sin(yaw3), dz3 = Math.cos(yaw3);
        var px3 = +o.x || 0, py3 = o.y != null ? +o.y : 1.05, pz3 = +o.z || 0;
        LP3.attach(scene);
        LP3.slashRibbon({ x: px3 + dx3 * size * 0.20, y: py3 - 0.12, z: pz3 + dz3 * size * 0.20 }, yaw3, {
          radius: Math.max(0.55, Math.min(4.2, size * 0.46)), width: Math.max(0.22, Math.min(0.95, width * 0.9)),
          arc: (kind === 'cross' || kind === 'spin') ? 4.4 : 2.2, life: kind === 'cross' ? 0.28 : 0.22,
          color: color, color2: 0xffffff, opacity: 0.85, spin: kind === 'spin' ? 5.5 : 0
        });
        LP3.sparks({ x: px3 + dx3 * size * 0.4, y: py3, z: pz3 + dz3 * size * 0.4 }, { count: 6, size: 0.13, power: 1.05, life: 0.3, spread: 0.2, colors: [color, 0xffffff] });
      } catch (e) {}
      V.plays.ribbon++; _log('ribbon');
      return { low: true, lp3d: true, kind: kind };
    }
    /* v168: 저사양 · LowPolyVFX 미탑재여도 2D Sakuga 폴백 없음 — 아래 3D 리본 메시 경로로 그대로 내려간다(Sprite 0) */
  }
  var strips = [];
  if (kind === 'cross') strips = [_ribbonStrip('h', size, width, 1.0), _ribbonStrip('diag', size * 1.02, width * 0.92, 1.0)];
  else strips = [_ribbonStrip(kind, size, width, 0)];
  var geo = _buildRibbonGeometry(THREE, strips);
  var mat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uHead: { value: 0 }, uOpacity: { value: 1 } },
    vertexShader: RIB_VS, fragmentShader: RIB_FS,
    transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false
  });
  var mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.name = 'CPL_SlashRibbon_' + kind;
  var group = new THREE.Group(); group.add(mesh);
  group.position.set(+o.x || 0, o.y != null ? +o.y : 1.04, +o.z || 0);
  group.rotation.y = +o.facing || 0;
  scene.add(group);
  while (V.ribbons.length >= _cap('ribbon')) _killRibbon(0);
  var rec = { kind: kind, group: group, mesh: mesh, meshes: 1, geo: geo, mat: mat, scene: scene, t: 0, life: life, sweepDur: life * 0.42, owner: o.owner || null, head: 0 };
  V.ribbons.push(rec);
  V.plays.ribbon++; _log('ribbon');
  return mesh;
};

/* ================================================================ 2) Spark3D — 방향성 타격 스파크 (옥타헤드론 풀) */
var _sparkGeo = null, _sparkMats = {}, _sparkPool = [];
function _sparkMat(THREE, color) {
  var key = String(color);
  if (!_sparkMats[key]) _sparkMats[key] = new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  return _sparkMats[key];
}
V.sparks = function (scene, x, y, z, o) {
  o = o || {};
  var THREE = _three(); if (!scene || !THREE || !THREE.OctahedronGeometry) return 0;
  if (!_sparkGeo) _sparkGeo = new THREE.OctahedronGeometry(0.085, 0);
  var _ps = (W.particleScale != null ? W.particleScale : 1);
  if (_lowSpec()) _ps = Math.min(_ps, 0.5);   /* v149: 저사양/저FPS → 스파크 생성량 최대 50% */
  var n = Math.max(1, Math.round((o.count || 12) * _ps));
  var sparkCap = _cap('spark');
  n = Math.min(n, sparkCap);
  var color = o.color != null ? o.color : 0xffe4a0;
  var dirGiven = (o.dirX != null || o.dirZ != null);
  var baseAng = dirGiven ? Math.atan2(+o.dirX || 0, +o.dirZ || 0) : 0;
  var spread = o.spread != null ? +o.spread : (dirGiven ? 1.5 : TAU);
  var spd = o.speed != null ? +o.speed : 1;
  var made = 0;
  for (var i = 0; i < n; i++) {
    var a = dirGiven ? (baseAng + (Math.random() - 0.5) * spread) : (Math.random() * TAU);
    var v = (3.2 + Math.random() * 1.8) * spd;
    var p = null, j;
    for (j = 0; j < _sparkPool.length; j++) if (!_sparkPool[j].active) { p = _sparkPool[j]; break; }
    if (!p) {
      if (_sparkPool.length >= sparkCap * 2) { p = _sparkPool[0]; _sparkRelease(p); }
      else { p = { mesh: new THREE.Mesh(_sparkGeo, _sparkMat(THREE, color)), active: false }; _sparkPool.push(p); }
    }
    p.active = true; p.scene = scene;
    if (p.mesh.parent !== scene) scene.add(p.mesh);
    p.mesh.visible = true; p.mesh.material = _sparkMat(THREE, i % 2 ? color : 0xfff3c4);
    p.mesh.position.set(+x || 0, +y || 0, +z || 0);
    p.vx = Math.sin(a) * v; p.vz = Math.cos(a) * v; p.vy = (o.up != null ? +o.up : 2.0) + Math.random() * 2.0;
    p.max = (o.life != null ? +o.life : 0.36) + Math.random() * 0.14;
    p.size = 0.72 + Math.random() * 0.7; p.grav = o.grav != null ? +o.grav : 11; p.t = 0;
    p.mesh.scale.setScalar(p.size);
    p.mesh.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    V._sparks.push(p); made++;
  }
  while (V._sparks.length > sparkCap) { var old = V._sparks.shift(); _sparkRelease(old); }
  V.plays.spark++; _log('spark');
  return made;
};
function _sparkRelease(p) { if (!p) return; p.active = false; try { if (p.mesh) { p.mesh.visible = false; if (p.mesh.parent && p.mesh.parent.remove) p.mesh.parent.remove(p.mesh); } } catch (e) {} }

/* ================================================================ 3) 환경 임팩트 5종 — ①균열 ②불기둥 ③번개 ④빛기둥 ⑤유성 */
var _crackTexCache = null;
function _crackTexture(THREE) {
  if (_crackTexCache !== null) return _crackTexCache;
  try {
    if (typeof document === 'undefined' || !document.createElement || !THREE.CanvasTexture) { _crackTexCache = null; return null; }
    var cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
    var g = cv.getContext('2d'); if (!g) { _crackTexCache = null; return null; }
    g.clearRect(0, 0, 256, 256);
    var c = 128; var grd = g.createRadialGradient(c, c, 2, c, c, 112);
    grd.addColorStop(0, 'rgba(255,255,255,0.95)'); grd.addColorStop(0.28, 'rgba(255,236,190,0.55)'); grd.addColorStop(0.7, 'rgba(255,180,80,0.12)'); grd.addColorStop(1, 'rgba(255,120,40,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(c, c, 112, 0, TAU); g.fill();
    var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return (seed & 0xffff) / 0xffff; }
    for (var k = 0; k < 6; k++) {
      var ang = (k / 6) * TAU + (rnd() - 0.5) * 0.4;
      var px = c, py = c, len = 0, w0 = 7.5;
      g.lineCap = 'round'; g.strokeStyle = 'rgba(255,250,235,0.95)'; g.shadowColor = 'rgba(255,170,60,0.9)'; g.shadowBlur = 8;
      for (var s = 0; s < 7; s++) {
        var step = 12 + rnd() * 9; len += step;
        var jitter = (rnd() - 0.5) * 0.55;
        var nx = px + Math.cos(ang + jitter) * step, ny = py + Math.sin(ang + jitter) * step;
        g.lineWidth = Math.max(1.2, w0 * (1 - s / 7.5));
        g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke();
        if (s === 3) { g.lineWidth *= 0.6; g.beginPath(); g.moveTo(nx, ny); g.lineTo(nx + Math.cos(ang + jitter + 0.9) * 18, ny + Math.sin(ang + jitter + 0.9) * 18); g.stroke(); }
        px = nx; py = ny;
      }
    }
    g.shadowBlur = 0;
    var tex = new THREE.CanvasTexture(cv); tex.needsUpdate = true;
    _crackTexCache = tex; return tex;
  } catch (e) { _crackTexCache = null; return null; }
}

var PILLAR_VS = 'varying vec2 vUv; varying vec3 vN; varying vec3 vView; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vView = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }';
var FIRE_FS = [
  'uniform vec3 uColor; uniform float uTime; uniform float uOpacity; varying vec2 vUv; varying vec3 vN; varying vec3 vView;',
  'void main(){',
  '  float y = vUv.y;',
  '  float wave = 0.62 + 0.38 * sin(y * 16.0 - uTime * 11.0 + vUv.x * 12.566);',
  '  float core = pow(clamp(1.0 - y, 0.0, 1.0), 1.3);',
  '  vec3 col = mix(uColor * 1.5, vec3(1.0, 0.95, 0.72), core * 0.55 * wave);',
  '  float a = core * wave * uOpacity;',
  '  a *= 0.55 + 0.45 * abs(dot(normalize(vN), normalize(vView)));',
  '  if (a < 0.006) discard;',
  '  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));',
  '}'
].join('\n');
var LIGHT_FS = [
  'uniform vec3 uColor; uniform float uTime; uniform float uOpacity; varying vec2 vUv; varying vec3 vN; varying vec3 vView;',
  'void main(){',
  '  float y = vUv.y;',
  '  float core = pow(clamp(1.0 - y, 0.0, 1.0), 0.9);',
  '  float shimmer = 0.82 + 0.18 * sin(y * 22.0 - uTime * 6.0 + vUv.x * 6.283);',
  '  vec3 col = mix(uColor, vec3(1.0), core * 0.7);',
  '  float a = core * shimmer * uOpacity;',
  '  a *= 0.35 + 0.65 * abs(dot(normalize(vN), normalize(vView)));',
  '  if (a < 0.006) discard;',
  '  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));',
  '}'
].join('\n');

function _evictImpact() {
  var old = V.impacts.shift();
  if (old) _disposeImpact(old);
}
function _disposeImpact(rec) {
  if (!rec) return;
  try { if (rec.group && rec.group.parent) rec.group.removeFromParent ? rec.group.removeFromParent() : rec.group.parent.remove(rec.group); else if (rec.mesh && rec.mesh.parent) rec.mesh.removeFromParent ? rec.mesh.removeFromParent() : rec.mesh.parent.remove(rec.mesh); } catch (e) {}
  try { rec.group && rec.group.traverse ? rec.group.traverse(function (o) { if (o.geometry && o.geometry.dispose) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); }) : 0; } catch (e) {}
  try { if (!rec.group) { if (rec.geo) rec.geo.dispose(); if (rec.mat) rec.mat.dispose(); } } catch (e) {}
}
function _pushImpact(rec) {
  while (V.impacts.length >= _cap('impact')) _evictImpact();
  V.impacts.push(rec); V.plays.impact++; _log('impact');
}

function _spawnCrack(scene, x, z, r, color, o) {
  var THREE = _three(); if (!THREE) return null;
  var geo = new THREE.PlaneGeometry(r * 2, r * 2);
  var tex = _crackTexture(THREE);
  var mat = new THREE.MeshBasicMaterial({ color: tex ? 0xffffff : color, map: tex || null, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  var m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.set(+x || 0, 0.03 + (o.y || 0), +z || 0); m.renderOrder = 3; m.name = 'CPL_CrackDecal';
  scene.add(m);
  var rec = { kind: 'crack', mesh: m, geo: geo, mat: mat, scene: scene, t: 0, life: o.life != null ? +o.life : 3.6, owner: o.owner || null };
  _pushImpact(rec);
  V.sparks(scene, x, 0.3, z, { count: o.debris != null ? o.debris : 8, color: color, dirX: 0, dirZ: 0, up: 2.6, grav: 11 });
  /* v168: 2D Sakuga ground_slam 제거 — 3D 균열 데칼 + 불티(V.sparks) + 3D 파편으로 충분 */
  return rec;
}

function _spawnPillar(scene, kind, x, z, o) {
  var THREE = _three(); if (!THREE) return null;
  var isFire = kind === 'fire';
  var h = o.h != null ? +o.h : (isFire ? 4.2 : 6);
  var rTop = isFire ? 0.95 : 0.4, rBot = isFire ? 0.55 : 0.4;
  var geo = new THREE.CylinderGeometry(rTop, rBot, h, 12, 1, true);
  geo.translate(0, h / 2, 0);
  var color = o.color != null ? o.color : (isFire ? 0xff8a2a : 0xfff2c0);
  var mat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uTime: { value: 0 }, uOpacity: { value: 0 } },
    vertexShader: PILLAR_VS, fragmentShader: isFire ? FIRE_FS : LIGHT_FS,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false
  });
  var m = new THREE.Mesh(geo, mat); m.position.set(+x || 0, 0.02, +z || 0); m.renderOrder = 4; m.frustumCulled = false; m.name = isFire ? 'CPL_FirePillar' : 'CPL_LightPillar';
  scene.add(m);
  var rise = 0.12, hold = isFire ? 0.42 : 0.75, fade = isFire ? 0.22 : 0.25;
  var rec = { kind: isFire ? 'fire' : 'lightpillar', mesh: m, geo: geo, mat: mat, scene: scene, t: 0, rise: rise, hold: hold, fade: fade, life: rise + hold + fade, owner: o.owner || null };
  _pushImpact(rec);
  if (isFire) V.sparks(scene, x, 0.4, z, { count: 10, color: 0xffb347, dirX: 0, dirZ: 0, up: 3.2, spread: TAU });
  return rec;
}

function _boltGeometry(THREE, x, z, topY, hw, segs) {
  var pos = [], i, ax = x, ay = topY, az = z;
  for (i = 1; i <= segs; i++) {
    var t = i / segs;
    var nx = x + (i === segs ? 0 : (Math.random() - 0.5) * 1.5 * (1 - t)), nz = z + (i === segs ? 0 : (Math.random() - 0.5) * 1.5 * (1 - t));
    var ny = i === segs ? 0.12 : topY * (1 - t);
    /* X 방향 쿼드 */
    pos.push(ax - hw, ay, az, ax + hw, ay, az, nx + hw, ny, nz, ax - hw, ay, az, nx + hw, ny, nz, nx - hw, ny, nz);
    /* Z 방향 쿼드(십자) */
    pos.push(ax, ay, az - hw, ax, ay, az + hw, nx, ny, nz + hw, ax, ay, az - hw, nx, ny, nz + hw, nx, ny, nz - hw);
    ax = nx; ay = ny; az = nz;
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeBoundingSphere();
  return geo;
}
function _spawnLightning(scene, x, z, color, o) {
  var THREE = _three(); if (!THREE) return null;
  var topY = o.top != null ? +o.top : 6.0, segs = 6;
  var geo = _boltGeometry(THREE, x, z, topY, 0.09, segs);
  var mat = new THREE.MeshBasicMaterial({ color: color != null ? color : 0xbfe6ff, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  var m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 7; m.name = 'CPL_LightningBolt';
  scene.add(m);
  var rec = { kind: 'lightning', mesh: m, geo: geo, mat: mat, scene: scene, t: 0, life: 0.28, x: x, z: z, topY: topY, hw: 0.09, segs: segs, flashed: false, owner: o.owner || null };
  _pushImpact(rec);
  /* v168: 2D Sakuga parry_clash 제거 — 3D 번개 메시 + 불티(V.sparks)만 */
  V.sparks(scene, x, 0.4, z, { count: 8, color: color != null ? color : 0xbfe6ff, up: 2.8, spread: TAU });
  return rec;
}

function _spawnMeteor(scene, x, z, color, o) {
  var THREE = _three(); if (!THREE) return null;
  var fall = o.fall != null ? +o.fall : 0.5;
  var tx = (+x || 0) + (o.jitter != null ? (Math.random() - 0.5) * +o.jitter : (Math.random() - 0.5) * 0.6);
  var tz = (+z || 0) + (o.jitter != null ? (Math.random() - 0.5) * +o.jitter : (Math.random() - 0.5) * 0.6);
  var startY = o.startY != null ? +o.startY : 8.5;
  var rad = o.rad != null ? +o.rad : 0.35;
  var grp = new THREE.Group(); grp.name = 'CPL_Meteor';
  var sphere = new THREE.Mesh(new THREE.SphereGeometry(rad, 10, 8), new THREE.MeshBasicMaterial({ color: color != null ? color : 0xff8a2a, toneMapped: false, transparent: true, opacity: 0.95 }));
  var tail = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.85, rad * 4.2, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
  tail.position.y = rad * 2.5;
  grp.add(sphere); grp.add(tail);
  grp.position.set(tx, startY, tz);
  scene.add(grp);
  V.marker(scene, tx, tz, { color: color != null ? color : 0x9b72e9, r: Math.max(0.95, (o.r || 1.7) * 0.72), life: fall, owner: o.owner || null });
  var rec = { kind: 'meteor', group: grp, meshes: 2, scene: scene, t: 0, life: fall, x: tx, z: tz, startY: startY, color: color != null ? color : 0xff8a2a, r: o.r != null ? +o.r : 1.7, pal: o.pal || 'void_violet', owner: o.owner || null, landed: false };
  _pushImpact(rec);
  return rec;
}

V.impact = function (scene, type, x, z, o) {
  o = o || {};
  if (!scene) return null;
  var color = o.color != null ? o.color : 0xffc24d;
  var r = o.r != null ? +o.r : 1.8;
  if (type === 'crack') return _spawnCrack(scene, x, z, r, color, o);
  if (type === 'fire') {
    if (_lowSpec() && V.impacts.filter(function (i) { return i.kind === 'fire' || i.kind === 'lightpillar'; }).length >= 2) return null;
    return _spawnPillar(scene, 'fire', x, z, Object.assign({ color: color }, o));
  }
  if (type === 'lightpillar') {
    if (_lowSpec() && V.impacts.filter(function (i) { return i.kind === 'fire' || i.kind === 'lightpillar'; }).length >= 2) return null;
    return _spawnPillar(scene, 'light', x, z, o);
  }
  if (type === 'lightning') return _spawnLightning(scene, x, z, color, o);
  if (type === 'meteor') return _spawnMeteor(scene, x, z, color, o);
  return null;
};

/* 4코너 브래킷 지면 마커 — 링 금지 규칙의 조준/착탄 표시 */
var _markerGeo = null;
function _markerGeometry(THREE) {
  if (_markerGeo) return _markerGeo;
  var pos = [], quads = 8, i = 0;
  /* 단위 사각(r=1, len=0.42r, th=0.09r) 을 8개 쿼드로 */
  var len = 0.42, th = 0.09;
  function quad(x0, z0, x1, z1) { pos.push(x0, 0, z0, x1, 0, z0, x1, 0, z1, x0, 0, z0, x1, 0, z1, x0, 0, z1); }
  for (var sx = -1; sx <= 1; sx += 2) for (var sz = -1; sz <= 1; sz += 2) {
    /* X 방향 바(코너에서 안쪽으로) */
    quad(sx, sz, sx - sx * len, sz + sz * th);
    /* Z 방향 바 */
    quad(sx, sz, sx - sx * th, sz - sz * len);
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeBoundingSphere();
  _markerGeo = geo; return geo;
}
V.marker = function (scene, x, z, o) {
  o = o || {};
  var THREE = _three(); if (!scene || !THREE || !THREE.BufferGeometry) return null;
  var r = o.r != null ? +o.r : 1.4;
  var mat = new THREE.MeshBasicMaterial({ color: o.color != null ? o.color : 0xffc24d, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  var m = new THREE.Mesh(_markerGeometry(THREE), mat); m.position.set(+x || 0, 0.045, +z || 0); m.scale.set(r, 1, r); m.renderOrder = 3; m.name = 'CPL_MarkBracket';
  scene.add(m);
  while (V.markers.length >= _cap('marker')) { var old = V.markers.shift(); _killMarker(old); }
  var rec = { mesh: m, mat: mat, scene: scene, t: 0, life: o.life != null ? +o.life : 0.6, owner: o.owner || null };
  V.markers.push(rec);
  V.plays.marker++; _log('marker');
  return rec;
};
function _killMarker(rec) { if (!rec) return; try { if (rec.mesh && rec.mesh.parent) rec.mesh.removeFromParent ? rec.mesh.removeFromParent() : rec.mesh.parent.remove(rec.mesh); } catch (e) {} try { rec.mat.dispose(); } catch (e) {} }

/* ================================================================ 4) update — 매 프레임 */
V.update = function (dt) {
  dt = +dt || 0; if (!(dt > 0)) return; if (dt > 0.1) dt = 0.1;
  var i;
  /* 리본: head 스윕 → 페이드 */
  for (i = V.ribbons.length - 1; i >= 0; i--) {
    var r = V.ribbons[i]; r.t += dt;
    var head = Math.min(1, r.t / r.sweepDur); r.head = head;
    try { r.mat.uniforms.uHead.value = head; } catch (e) {}
    var op = 1; var f0 = r.life * 0.45;
    if (r.t > f0) { op = Math.max(0, 1 - (r.t - f0) / (r.life - f0)); op = op * op * (3 - 2 * op); }
    try { r.mat.uniforms.uOpacity.value = op; } catch (e) {}
    if (r.t >= r.life) _killRibbon(i);
  }
  /* 스파크: 탄도 + 축소 */
  for (i = V._sparks.length - 1; i >= 0; i--) {
    var p = V._sparks[i]; p.t += dt;
    var u = p.t / p.max;
    if (u >= 1) { _sparkRelease(p); V._sparks.splice(i, 1); continue; }
    p.vy -= p.grav * dt;
    var px = p.mesh.position.x + p.vx * dt, py = p.mesh.position.y + p.vy * dt, pz = p.mesh.position.z + p.vz * dt;
    if (py < 0.05) { py = 0.05; p.vy = -p.vy * 0.35; }
    p.mesh.position.set(px, py, pz);
    p.mesh.rotation.x += dt * 9; p.mesh.rotation.y += dt * 7;
    p.mesh.scale.setScalar(Math.max(0.01, p.size * (1 - u * 0.85)));
  }
  /* 임팩트 */
  for (i = V.impacts.length - 1; i >= 0; i--) {
    var k = V.impacts[i]; k.t += dt; var done = false;
    if (k.kind === 'crack') {
      var t = k.t, life = k.life;
      if (t < 0.6) k.mat.opacity = 0.95 * (1 - t / 0.6) + 0.32 * (t / 0.6);
      else if (t < life - 0.5) k.mat.opacity = 0.32;
      else k.mat.opacity = Math.max(0, 0.32 * (1 - (t - (life - 0.5)) / 0.5));
      if (t >= life) done = true;
      /* 살짝 번져나가는 스케일(0.72 → 1) */
      if (t < 0.22) { var gs = 0.72 + 0.28 * (t / 0.22); k.mesh.scale.set(gs, gs, 1); }
    } else if (k.kind === 'fire' || k.kind === 'lightpillar') {
      var tt = k.t;
      k.mat.uniforms.uTime.value = tt;
      var sy = Math.min(1, tt / k.rise); sy = 1 - Math.pow(1 - sy, 3);
      k.mesh.scale.set(1, Math.max(0.02, sy), 1);
      var o2 = sy;
      if (tt > k.rise + k.hold) o2 = Math.max(0, 1 - (tt - k.rise - k.hold) / k.fade);
      k.mat.uniforms.uOpacity.value = o2;
      if (tt >= k.life) done = true;
    } else if (k.kind === 'lightning') {
      var lt = k.t;
      if (!k.flashed && lt >= 0.13) { k.flashed = true; var ng = _boltGeometry(_three(), k.x, k.z, k.topY, k.hw, k.segs); k.mesh.geometry.dispose(); k.mesh.geometry = ng; k.geo = ng; }
      var o3 = lt < 0.12 ? (0.35 + 0.65 * Math.sin((lt / 0.12) * Math.PI)) : lt < 0.2 ? 0.08 : lt < 0.28 ? 0.95 * (1 - (lt - 0.2) / 0.08) : 0;
      k.mat.opacity = Math.max(0, o3);
      if (lt >= k.life) done = true;
    } else if (k.kind === 'meteor') {
      var mt = k.t, mf = Math.min(1, mt / k.life);
      k.group.position.y = k.startY * (1 - mf * mf);
      if (mf >= 1 && !k.landed) {
        k.landed = true; done = true;
        try {
          _spawnCrack(k.scene, k.x, k.z, Math.max(1.2, k.r), k.color, { pal: k.pal, life: 2.6, sakuga: true, owner: k.owner });
          _spawnPillar(k.scene, 'fire', k.x, k.z, { color: k.color, h: 3.4, owner: k.owner });
          V.sparks(k.scene, k.x, 0.4, k.z, { count: 12, color: k.color, dirX: 0, dirZ: 0, up: 3.2, spread: TAU });
        } catch (e) {}
      }
    }
    if (done) { _disposeImpact(k); V.impacts.splice(i, 1); }
  }
  /* 마커 */
  for (i = V.markers.length - 1; i >= 0; i--) {
    var mk = V.markers[i]; mk.t += dt; var mu = mk.t / mk.life;
    if (mu >= 1) { _killMarker(mk); V.markers.splice(i, 1); continue; }
    mk.mat.opacity = (0.5 + 0.3 * Math.sin(mk.t * 14)) * (1 - mu * 0.7);
  }
  /* 검수 훅 — W.field.combatVfxStats() */
  try { if (W.field && !W.field.combatVfxStats) W.field.combatVfxStats = V.stats; if (W.dungeon && !W.dungeon.combatVfxStats) W.dungeon.combatVfxStats = V.stats; } catch (e) {}
};

V.clearOwner = function (owner) {
  for (var i = V.ribbons.length - 1; i >= 0; i--) if (V.ribbons[i].owner === owner) _killRibbon(i);
  for (i = V.impacts.length - 1; i >= 0; i--) if (V.impacts[i].owner === owner) { _disposeImpact(V.impacts[i]); V.impacts.splice(i, 1); }
  for (i = V.markers.length - 1; i >= 0; i--) if (V.markers[i].owner === owner) { _killMarker(V.markers[i]); V.markers.splice(i, 1); }
};
V.clear = function (scene) {
  var i;
  for (i = V.ribbons.length - 1; i >= 0; i--) if (!scene || V.ribbons[i].scene === scene) _killRibbon(i);
  for (i = V._sparks.length - 1; i >= 0; i--) if (!scene || V._sparks[i].scene === scene) { _sparkRelease(V._sparks[i]); V._sparks.splice(i, 1); }
  for (i = V.impacts.length - 1; i >= 0; i--) if (!scene || V.impacts[i].scene === scene) { _disposeImpact(V.impacts[i]); V.impacts.splice(i, 1); }
  for (i = V.markers.length - 1; i >= 0; i--) if (!scene || V.markers[i].scene === scene) { _killMarker(V.markers[i]); V.markers.splice(i, 1); }
};

/* 순수 스펙 노출(테스트용) — 리본 정점 수·테이퍼 0 확인 */
V._ribbonStrip = _ribbonStrip;
V._RIB_N = RIB_N;

})(window.CPL);

;

/* ─── [3/14] petland-v144-true3d-vfx.js ─── */
/* 🐾 팡팡 펫 월드 ?v=174 — True-3D 오픈소스 VFX 전면 적용 (평면 링 0 · 실제 3D 무기 GLB 투사체 · 볼륨 빔 · 24fps 프랙탈 번개 · 3D 아크 리본 · 사면체 파편)
   ────────────────────────────────────────────────────────────────────────────────
   참고한 MIT 오픈소스 기법을 외부 의존 0 으로 직접 구현 (CDN 추가 0 · 기존 CC0 GLB 만 사용)
     · bgbg108555/vfx3d-arsenal (MIT) — RibbonTrail3D · SlashArc3D · GpuSparkPool3D  → 평면 마법진/링 0
     · majidmanzarpour/threejs-game-skills VfxGeometry (MIT) — Tapered banking arc ribbon · 24fps stepped fractal lightning strip
     · achrefelouafi/LinearAbiltyCastingThreeJS — 3겹 볼륨 레이저(halo + sheath + axis core + helix coil)
   CPL.V144VFX API
     createArcRibbon(opts)                 → THREE.Mesh  3D 테이퍼드·뱅크드 아크 리본 (ShaderMaterial · 스윕 uHead · 페이드 uOpacity)
     createLightningStrip(a, b, opts)      → THREE.Mesh  24fps 스텝 프랙탈 지그재그 3D 번개 스트립 (userData.rebuild 로 제자리 재생성)
     createVolumetricBeam(len, radius, col)→ THREE.Group 3겹 볼륨 빔(halo·sheath·core) + 나선 코일
     createSpinningWeaponProj(glbKey,opt)  → THREE.Group 등록된 3D 무기 GLB/형태 템플릿 복제 + 고속 회전 + 가벼운 리본 꼬리
     createSparkBurst(pos, color, count)   → number      3D 사면체 파편 버스트 (평면 동그라미 아님 · 풀 재사용)
     shockwave(scene, x, z, opts)          → 3D 아크 리본 방사 + 사면체 파편 (구 평면 링 호출 대체)
     strike(scene, a, b, opts)             → 24fps 번개 낙뢰 스트립 (수명 동안 재점멸)
     ultimate(scene, {cls,x,z,facing,color})→ 12직업 궁극기 전용 True-3D 연출 (0.9~1.2s · 황금 볼륨 빔 + 입체 십자 + 낙뢰 + 파편)
     getWeaponBatch(key, cap, scene)       → 실제 GLB 메시 지오메트리를 InstancedMesh 로 인스턴싱한 투사체 배치 (begin/push/commit)
     registerWeaponTemplate(key, obj3D) / spinProj(group, t) / registerWeapons(wp, kits)
     update(dt) · clear(scene) · stats()
   성능 예산: 충격파 6 · 낙뢰 8 · 파편 72 · 궁극기 2 · 무기 배치 128/키(InstancedMesh = 드로우콜 최소)
   ──────────────────────────────────────────────────────────────────────────────── */
window.CPL = window.CPL || {};
(function (D) {
'use strict';
var W = D.W || (D.W = {});
var TAU = Math.PI * 2;

function _THREE() { return (typeof window !== 'undefined' && window.THREE) ? window.THREE : null; }
function _num(v, d) { v = +v; return isFinite(v) ? v : d; }
function _vec(p) {
  if (!p) return { x: 0, y: 0, z: 0 };
  if (Array.isArray(p)) return { x: +p[0] || 0, y: +p[1] || 0, z: +p[2] || 0 };
  return { x: +p.x || 0, y: +p.y || 0, z: +p.z || 0 };
}
function _log(kind) { var a = V._events[kind]; if (!a) return; a.push(Date.now()); if (a.length > 96) a.shift(); }
function _recent(kind) { var a = V._events[kind], now = Date.now(), n = 0; if (!a) return 0; for (var i = 0; i < a.length; i++) if (now - a[i] <= 5000) n++; return n; }

var V = D.V144VFX = {
  version: 144,
  templates: {},       /* key → THREE.Object3D (GLB/형태 템플릿) */
  templateSrc: {},     /* key → 'glb:…' | 'held:…' | 'fallback' */
  projs: [],           /* createSpinningWeaponProj 로 만든 그룹들 */
  batches: {},         /* key → 무기 투사체 InstancedMesh 배치 */
  shocks: [],          /* 3D 아크 충격파 (구 평면 링 대체) */
  strikes: [],         /* 24fps 번개 낙뢰 */
  shards: [],          /* 3D 사면체 파편 풀 활성 목록 */
  ults: [],            /* 12직업 궁극기 True-3D 연출 */
  plays: { arc: 0, lightning: 0, beam: 0, proj: 0, spark: 0, shock: 0, strike: 0, batch: 0, ult: 0, lowpoly: 0 },
  caps: { shocks: 6, strikes: 8, shards: 72, ults: 2 },
  _events: { arc: [], lightning: [], beam: [], proj: [], spark: [], shock: [], strike: [], ult: [], lowpoly: [] },
  _scene: null
};
W.V144VFX = V;
/* ================================================================ v152(#66917) LowPolyVFX 실전 연동 — 각진 로우폴리 3D 메쉬가 이펙트의 주인공
   승철님: "이펙트 들이 2d 라서 뭔가 더 조화롭지 못하나?"
   window.LowPolyVFX(공용 엔진)가 있으면 ULT 폭발을 3D 다면체 빛기둥(pillar) + 테마 폭발(burst) + 지면 가시(spikes)로 깔고,
   평면 2D 스프라이트 팩은 짧은 코어 섬광만 남긴다. 엔진이 없으면 기존 연출 그대로(예외 0). */
function _lowPoly() {
  try {
    var L = (typeof window !== 'undefined' && window.LowPolyVFX) ? window.LowPolyVFX : (D && D.LowPolyVFX);
    if (!L) return null;
    if (typeof L.burst !== 'function' || typeof L.pillar !== 'function' || typeof L.spikes !== 'function' || typeof L.update !== 'function' || typeof L.attach !== 'function') return null;
    return L;
  } catch (e) { return null; }
}
V._lowPoly = _lowPoly;
/* 12직업 → LowPolyVFX 테마 8종 매핑 (기사·성기사·사제 holy · 버서커 fire · 마법사·마녀 arcane · 도적·닌자·암흑·뱀파 shadow · 레인저·드루이드 earth · 얼음 ice) */
var ULT_LP_THEME = V.ULT_LP_THEME = {
  knight: 'holy', paladin: 'holy', cleric: 'holy',
  barbarian: 'fire',
  mage: 'arcane', witch: 'arcane',
  rogue: 'shadow', ninja: 'shadow', blackknight: 'shadow', vampire: 'shadow',
  ranger: 'earth', druid: 'earth',
  ice: 'ice'
};
function _lpThemeOf(cls) { return ULT_LP_THEME[cls] || 'holy'; }
V._lpThemeOf = _lpThemeOf;
/* v149: 저사양/저FPS 시 True-3D VFX 동시 상한 50% 캡 (충격파 6→3 · 낙뢰 8→4 · 파편 72→36 · 궁극기 2→1)
   생성량(파편·충격파 아크)도 절반으로 — 파편 최소 1개·충격파 아크 최소 1개로 타격감 유지 */
function _lowFx() {
  try {
    if (W.lowspec === true) return true;
    if (W.quality === 'low' || W.quality === 'ultra') return true;
    if (W.particleScale != null && W.particleScale <= 0.5) return true;
    if (W.autoFps != null && W.autoFps > 0 && W.autoFps < 42) return true;
    if (W.lowFps === true) return true;
  } catch (e) {}
  return false;
}
function _capOf(name) {
  var b = V.caps[name] != null ? V.caps[name] : 0;
  if (!_lowFx() || b <= 1) return b;
  return Math.max(1, Math.ceil(b * 0.5));
}
V.effectiveCaps = function () {
  return { shocks: _capOf('shocks'), strikes: _capOf('strikes'), shards: _capOf('shards'), ults: _capOf('ults'), low: _lowFx() };
};

/* ================================================================ 무기 메타 — 회전 속도·꼬리 색·모드 (키 매핑 전수) */
V.WEAPON_META = {
  dagger:     { color: 0x9fe8ff, trail: 0x59c8ff, spinZ: 26, spinY: 8,  scale: 1.25, mode: 'model', tier: 1, ko: '낡은 단검' },
  twin:       { color: 0xbfe4ff, trail: 0xdfe9ff, spinZ: 24, spinY: 9,  scale: 1.20, mode: 'model', tier: 2, ko: '쌍검' },
  flame:      { color: 0xff7a2a, trail: 0xff8a3c, spinZ: 17, spinY: 5,  scale: 1.25, arc: true, mode: 'model', tier: 3, ko: '화염 대검' },
  thunder:    { color: 0xffe84a, trail: 0xffe84a, spinZ: 0,  spinY: 0,  scale: 1.00, mode: 'lightning', tier: 4, ko: '번개 포격' },
  laserbeam:  { color: 0xc77dff, trail: 0xc77dff, beamColor: 0x8a3cff, spinZ: 0,  spinY: 0,  scale: 1.00, mode: 'beam', tier: 4, ko: '초고속 레이저' },
  rapid:      { color: 0xffd23a, trail: 0xffe066, spinZ: 22, spinY: 7,  scale: 1.05, mode: 'model', ko: '연사 블래스터' },
  shotgun:    { color: 0xff8a3c, trail: 0xffc07a, spinZ: 20, spinY: 6,  scale: 1.05, mode: 'model', ko: '산탄 샷건' },
  holy:       { color: 0xffc21a, trail: 0xfff0b0, spinZ: 16, spinY: 5,  scale: 1.15, mode: 'model', ko: '관통 성검' },
  fire:       { color: 0xff6a2a, trail: 0xff9a3c, spinZ: 18, spinY: 6,  scale: 1.08, mode: 'model', ko: '폭발 화염구' },
  ice:        { color: 0x7fe6ff, trail: 0xc8f4ff, spinZ: 24, spinY: 8,  scale: 1.10, mode: 'model', ko: '빙결 창' },
  lightning:  { color: 0xffe84a, trail: 0xfff3a0, spinZ: 20, spinY: 6,  scale: 1.08, mode: 'model', ko: '번개 사슬' },
  axe:        { color: 0x62e2ff, trail: 0x9fefff, spinZ: 30, spinY: 8,  scale: 1.15, 双: true, mode: 'model', ko: '회전 쌍도끼' },
  laser:      { color: 0xc77dff, trail: 0xe0b6ff, beamColor: 0x8a3cff, spinZ: 22, spinY: 6,  scale: 1.05, mode: 'model', ko: '초고속 레이저' },
  /* 구(레거시) 총알 kind → 같은 형태의 3D 무기 키로 1:1 매핑 */
  crescent:   { map: 'holy' },
  rocket:     { map: 'fire' },
  beam:       { map: 'laser' },
  shard:      { map: 'ice' },
  bolt:       { map: 'lightning' },
  needle:     { map: 'rapid' },
  pellet:     { map: 'shotgun' },
  arrow:      { map: 'ice' },
  star:       { map: 'holy' },
  orb:        { map: 'dagger' }
};
function _canonKey(k) {
  var m = V.WEAPON_META[k];
  if (m && m.map) return m.map;
  return V.WEAPON_META[k] ? k : 'dagger';
}
function _metaOf(key) { return V.WEAPON_META[_canonKey(key)] || V.WEAPON_META.dagger; }

/* ================================================================ 1) createArcRibbon — 3D 테이퍼드·뱅크드 아크 리본 */
var _arcVS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
var _arcFS = [
  'uniform vec3 uColor; uniform float uHead; uniform float uOpacity; uniform float uFlame; varying vec2 vUv;',
  'void main(){',
  '  float d = uHead - vUv.x;',
  '  float lead = smoothstep(0.0, 0.055, d);',
  '  float fade = 1.0 - clamp(d / 0.96, 0.0, 1.0);',
  '  float a = lead * pow(fade, 1.2);',
  '  float edge = 1.0 - vUv.y;',                                  /* v=0 절삭날(바깥) → v=1 안쪽 꼬리 */
  '  float core = pow(max(edge, 0.0), 3.6);',
  '  vec3 col = mix(uColor * 1.5, vec3(1.0), core * 0.9);',
  '  if (uFlame > 0.5) { col = mix(col, vec3(1.0, 0.62, 0.22) * (1.1 + 0.3 * sin(vUv.x * 20.0)), 0.38 * vUv.y); }',
  '  a *= 0.10 + 0.90 * pow(max(edge, 0.0), 1.3);',
  '  a *= uOpacity;',
  '  if (a < 0.004) discard;',
  '  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));',
  '}'
].join('\n');

/* 아크 리본 지오메트리 — 로컬 XZ 평면 호(+Z 정면) · 뱅크로 폭 방향을 위로 비틀어 입체 · 양끝 폭 0 테이퍼 */
function _buildArcGeo(T, o) {
  o = o || {};
  var N = Math.max(4, Math.min(32, o.segments || 14));
  var R = o.radius != null ? _num(o.radius, 1) : 1;
  var Wd = o.width != null ? _num(o.width, 0.42 * R) : 0.42 * R;
  var A = o.arc != null ? _num(o.arc, 1.9) : 1.9;
  var bank = o.bank != null ? _num(o.bank, 0.65) : 0.65;
  var rise = o.rise != null ? _num(o.rise, 0.12 * R) : 0.12 * R;
  var taper = o.taper != null ? _num(o.taper, 0.62) : 0.62;
  var twistK = o.twist != null ? _num(o.twist, 0.35) : 0.35;
  var pos = [], uv = [], idx = [], i;
  for (i = 0; i <= N; i++) {
    var t = i / N, ang = -A / 2 + A * t;
    var sa = Math.sin(ang), ca = Math.cos(ang);
    var px = sa * R, py = rise * Math.sin(Math.PI * t), pz = ca * R;
    /* 접선(호 방향) */ var tx = ca, ty = 0, tz = -sa;
    /* 폭 방향: 반지름 방향을 up 축 둘레로 bank 만큼 비틀고, t 에 따라 twist */
    var cb = Math.cos(bank), sb = Math.sin(bank);
    var bx = sa * cb, by = sb, bz = ca * cb;
    var bl = Math.sqrt(bx * bx + by * by + bz * bz) || 1; bx /= bl; by /= bl; bz /= bl;
    var tw = twistK * Math.sin(Math.PI * t);
    if (tw) {
      /* b 를 접선 T 둘레로 tw 만큼 회전 (Rodrigues) */
      var dot = tx * bx + ty * by + tz * bz;
      var cx = ty * bz - tz * by, cy = tz * bx - tx * bz, cz = tx * by - ty * bx;
      var ct = Math.cos(tw), st = Math.sin(tw);
      bx = bx * ct + cx * st + tx * dot * (1 - ct);
      by = by * ct + cy * st + ty * dot * (1 - ct);
      bz = bz * ct + cz * st + tz * dot * (1 - ct);
    }
    var w = Wd * Math.pow(Math.sin(Math.PI * t), taper);
    pos.push(px + bx * w * 0.5, py + by * w * 0.5, pz + bz * w * 0.5); uv.push(t, 0);
    pos.push(px - bx * w * 0.5, py - by * w * 0.5, pz - bz * w * 0.5); uv.push(t, 1);
  }
  for (i = 0; i < N; i++) { var a0 = i * 2; idx.push(a0, a0 + 2, a0 + 1, a0 + 1, a0 + 2, a0 + 3); }
  var geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  geo.userData = { ribbon: 'arc', radius: R, width: Wd, arc: A, bank: bank, rise: rise, segments: N, verts: pos.length / 3 };
  return geo;
}

V.createArcRibbon = function (o) {
  o = o || {};
  var T = _THREE(); if (!T || !T.BufferGeometry) return null;
  var geo = _buildArcGeo(T, o);
  var mat = new T.ShaderMaterial({
    uniforms: {
      uColor: { value: new T.Color(o.color != null ? o.color : 0xffe08a) },
      uHead: { value: o.head != null ? _num(o.head, 1) : 1 },
      uOpacity: { value: o.opacity != null ? _num(o.opacity, 1) : 1 },
      uFlame: { value: o.flame ? 1 : 0 }
    },
    vertexShader: _arcVS, fragmentShader: _arcFS,
    transparent: true, depthWrite: false, depthTest: true, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false
  });
  var m = new T.Mesh(geo, mat);
  m.frustumCulled = false; m.renderOrder = 6; m.name = 'CPL_V144_ArcRibbon';
  m.userData = { isV144ArcRibbon: true, kind: 'arc', geo: geo, mat: mat, radius: geo.userData.radius, width: geo.userData.width, segments: geo.userData.segments };
  V.plays.arc++; _log('arc');
  return m;
};

/* ================================================================ 2) createLightningStrip — 24fps 스텝 프랙탈 3D 번개 스트립 */
var _ltVS = [
  'varying vec2 vUv;',
  'void main(){',
  '  vUv = uv;',
  '  #ifdef USE_INSTANCING',
  '    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '  #else',
  '    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '  #endif',
  '}'
].join('\n');
var _ltFS = [
  'uniform vec3 uColor; uniform float uOpacity; varying vec2 vUv;',
  'void main(){',
  '  float edge = 1.0 - abs(vUv.y * 2.0 - 1.0);',
  '  float core = pow(clamp(edge, 0.0, 1.0), 2.4);',
  '  vec3 col = mix(uColor * 1.6, vec3(1.0), core * 0.95);',
  '  float a = pow(clamp(edge, 0.0, 1.0), 1.2) * uOpacity;',
  '  if (a < 0.01) discard;',
  '  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));',
  '}'
].join('\n');

function _hashRand(seed) {
  var s = ((seed | 0) || 7) & 0x7fffffff; if (s <= 0) s = 7;
  return function () { s = (s * 16807) % 2147483647; if (s <= 0) s += 2147483646; return (s & 0xffff) / 0xffff; };
}
/* 지그재그 번개 중심선·폭을 outPos(정점 3×2×(segs+1)) 에 직접 기록 — 할당 0 */
function _lightningPoints(a, b, opts, seed, outPos, outUv) {
  var segs = opts.segs || 9, width = opts.width != null ? +opts.width : 0.26, ampK = opts.amp != null ? +opts.amp : 0.16;
  var dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  var len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.001;
  var tx = dx / len, ty = dy / len, tz = dz / len;
  /* 폭 방향 = 접선 × 시선(+Z) → 카메라를 향해 선 폭. 접선과 시선이 평행하면 X 축 */
  var sx = ty * 1 - tz * 0, sy = tz * 0 - tx * 1, sz = tx * 0 - ty * 0;
  var sl = Math.sqrt(sx * sx + sy * sy + sz * sz);
  if (sl < 0.22) { sx = 1; sy = 0; sz = 0; sl = 1; }
  sx /= sl; sy /= sl; sz /= sl;
  /* 지그재그 축 = 접선 × 폭방향 */
  var ux = ty * sz - tz * sy, uy = tz * sx - tx * sz, uz = tx * sy - ty * sx;
  var amp = Math.min(1.8, len * ampK);
  var rnd = _hashRand(seed != null ? seed : 7);
  var prevOx = 0, prevOy = 0, i;
  for (i = 0; i <= segs; i++) {
    var t = i / segs, env = Math.sin(Math.PI * t), ox = 0, oy = 0;
    if (i > 0 && i < segs) {
      /* 1차 큰 꺾임 + 2차 미세 지터(이전 꺾임의 25% 이어짐) — 프랙탈 계단식 · 보간 없는 24fps 스텝 */
      ox = (rnd() - 0.5) * 2 * amp * env + prevOx * 0.25;
      oy = (rnd() - 0.5) * 2 * amp * 0.85 * env + prevOy * 0.25;
      prevOx = ox; prevOy = oy;
    }
    var cx = a.x + dx * t + sx * ox + ux * oy;
    var cy = a.y + dy * t + sy * ox + uy * oy;
    var cz = a.z + dz * t + sz * ox + uz * oy;
    var w = width * (0.30 + 0.70 * env);                 /* 양끝 테이퍼 · 가운데 최대 */
    outPos[i * 6 + 0] = cx + sx * w * 0.5; outPos[i * 6 + 1] = cy + sy * w * 0.5; outPos[i * 6 + 2] = cz + sz * w * 0.5;
    outPos[i * 6 + 3] = cx - sx * w * 0.5; outPos[i * 6 + 4] = cy - sy * w * 0.5; outPos[i * 6 + 5] = cz - sz * w * 0.5;
    if (outUv) {
      outUv[i * 4 + 0] = t; outUv[i * 4 + 1] = 0;
      outUv[i * 4 + 2] = t; outUv[i * 4 + 3] = 1;
    }
  }
}

V.createLightningStrip = function (a, b, o) {
  o = o || {};
  var T = _THREE(); if (!T || !T.BufferGeometry) return null;
  a = _vec(a); b = _vec(b);
  var segs = Math.max(3, Math.min(20, (o.segs | 0) || 9));
  var pos = new Float32Array((segs + 1) * 6), uv = new Float32Array((segs + 1) * 4);
  var idx = [], i;
  for (i = 0; i < segs; i++) { var a0 = i * 2; idx.push(a0, a0 + 2, a0 + 1, a0 + 1, a0 + 2, a0 + 3); }
  var opts = { segs: segs, width: o.width != null ? _num(o.width, 0.26) : 0.26, amp: o.amp != null ? _num(o.amp, 0.16) : 0.16 };
  _lightningPoints(a, b, opts, o.seed != null ? o.seed : ((Math.random() * 1e6) | 0) + 1, pos, uv);
  var geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  var mat = new T.ShaderMaterial({
    uniforms: { uColor: { value: new T.Color(o.color != null ? o.color : 0xffe84a) }, uOpacity: { value: o.opacity != null ? _num(o.opacity, 1) : 1 } },
    vertexShader: _ltVS, fragmentShader: _ltFS,
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false
  });
  var m = new T.Mesh(geo, mat);
  m.frustumCulled = false; m.renderOrder = 7; m.name = 'CPL_V144_LightningStrip';
  m.userData = {
    isV144LightningStrip: true, kind: 'lightning', segs: segs, opts: opts, pos: pos, uv: uv, seed: o.seed | 0,
    rebuild: function (na, nb, nseed) {
      _lightningPoints(_vec(na), _vec(nb), opts, nseed != null ? nseed : ((Math.random() * 1e6) | 0) + 1, pos, uv);
      geo.attributes.position.needsUpdate = true;
      geo.computeBoundingSphere();
      m.userData.seed = nseed | 0;
    },
    setOpacity: function (v) { mat.uniforms.uOpacity.value = v; },
    setColor: function (c) { mat.uniforms.uColor.value.setHex(c); }
  };
  V.plays.lightning++; _log('lightning');
  return m;
};

/* ================================================================ 3) createVolumetricBeam — 3겹 볼륨 레이저(헤일로 + 시스 + 축 코어 + 나선 코일) */
var _beamVS = [
  'uniform float uMode; varying vec3 vN; varying vec3 vView; varying vec2 vUv;',
  'void main(){',
  '  vUv = uv; vec4 wp; mat3 nm;',
  '  #ifdef USE_INSTANCING',
  '    wp = modelMatrix * instanceMatrix * vec4(position, 1.0);',
  '    nm = mat3(modelMatrix) * mat3(instanceMatrix);',
  '  #else',
  '    wp = modelMatrix * vec4(position, 1.0);',
  '    nm = mat3(modelMatrix);',
  '  #endif',
  '  vN = normalize(nm * normal);',
  '  vView = normalize(cameraPosition - wp.xyz);',
  '  gl_Position = projectionMatrix * viewMatrix * wp;',
  '}'
].join('\n');
var _beamFS = [
  'uniform vec3 uColor; uniform vec3 uMul; uniform float uOpacity; uniform float uTime; uniform float uRimMix; uniform float uWhite; uniform float uFlow;',
  'varying vec3 vN; varying vec3 vView; varying vec2 vUv;',
  'void main(){',
  '  float ndv = abs(dot(normalize(vN), normalize(vView)));',
  '  float rim = 1.0 - ndv;',
  '  float g = mix(pow(max(rim, 0.0), 2.0), pow(max(ndv, 0.0), 1.6), uRimMix);',   /* 0=림 가중 껍데기 · 1=축 가중 코어 */
  '  float flow = 1.0 - uFlow * 0.55 * (0.5 + 0.5 * sin(vUv.y * 26.0 - uTime * 30.0));',
  '  vec3 col = mix(uColor * uMul, vec3(1.0), clamp(pow(max(ndv, 0.0), 3.5) * uWhite, 0.0, 1.0));',
  '  float a = g * flow * uOpacity;',
  '  if (uFlow > 0.0) a *= smoothstep(0.0, 0.18, fract(vUv.y * 1.6 - uTime * 2.6));',
  '  if (a < 0.006) discard;',
  '  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));',
  '}'
].join('\n');

function _beamGeo(T, r) { /* 단위 길이 1 · +Z 로 z=0(머리) → z=1(꼬리) */
  var g = new T.CylinderGeometry(r, r, 1, 14, 1, true);
  g.rotateX(Math.PI / 2); g.translate(0, 0, 0.5);
  return g;
}
function _beamMat(T, color, o) {
  return new T.ShaderMaterial({
    blending: (o && o.normal) ? T.NormalBlending : T.AdditiveBlending,
    uniforms: {
      uColor: { value: new T.Color(color) },
      uMul: { value: new T.Color(o && o.mul != null ? o.mul : 0xffffff) },
      uOpacity: { value: o && o.op != null ? o.op : 0.8 },
      uTime: { value: 0 },
      uRimMix: { value: o && o.rim != null ? o.rim : 0 },
      uWhite: { value: o && o.white != null ? o.white : 0.3 },
      uFlow: { value: o && o.flow ? 1 : 0 },
      uMode: { value: 0 }
    },
    vertexShader: _beamVS, fragmentShader: _beamFS,
    transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false
  });
}
function _coilGeo(T) {
  var turns = 2.2, pts = [], i;
  for (i = 0; i <= 28; i++) { var t = i / 28, ang = t * turns * TAU; pts.push(new T.Vector3(Math.cos(ang) * 1.45, Math.sin(ang) * 1.45, t)); }
  return new T.TubeGeometry(new T.CatmullRomCurve3(pts), 44, 0.16, 5, false);
}
var BEAM_LAYERS = [
  { name: 'halo',   r: 1.90, rim: 0,   op: 0.12, white: 0.0,  flow: 0, mul: 0xffffff, order: 4 },
  { name: 'sheath', r: 1.25, rim: 0.25, op: 0.26, white: 0.0,  flow: 1, mul: 0xffffff, order: 5 },
  { name: 'core',   r: 0.50, rim: 1,   op: 0.90, white: 0.08, flow: 0, mul: 0xffffff, order: 6, normal: true }
];

V.createVolumetricBeam = function (len, radius, color) {
  var T = _THREE(); if (!T) return null;
  len = _num(len, 5.2); radius = _num(radius, 0.17); color = color != null ? color : 0xc77dff;
  var g = new T.Group(); g.name = 'CPL_V144_VolumetricBeam';
  var layers = [], i;
  for (i = 0; i < BEAM_LAYERS.length; i++) {
    var L = BEAM_LAYERS[i];
    var geo = _beamGeo(T, L.r);
    var mat = _beamMat(T, color, { op: L.op, rim: L.rim, white: L.white, flow: L.flow, mul: L.mul, normal: !!L.normal });
    var m = new T.Mesh(geo, mat); m.name = L.name; m.frustumCulled = false; m.renderOrder = L.order;
    g.add(m); layers.push({ mesh: m, role: L.name, radius: L.r });
  }
  var coilGeo = _coilGeo(T);
  var coilMat = new T.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.88, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
  try { coilMat.color.lerp(new T.Color(0xffffff), 0.35); } catch (e) {}
  var coil = new T.Mesh(coilGeo, coilMat); coil.name = 'coil'; coil.frustumCulled = false; coil.renderOrder = 7;
  g.add(coil); layers.push({ mesh: coil, role: 'coil', radius: 1.45 });
  g.scale.set(radius, radius, len);
  g.userData = {
    isV144VolumetricBeam: true, kind: 'beam', len: len, radius: radius, color: color, layers: layers,
    halo: layers[0].mesh, sheath: layers[1].mesh, core: layers[2].mesh, coil: coil
  };
  V.plays.beam++; _log('beam');
  return g;
};

/* ================================================================ 4) 3D 무기 템플릿 · createSpinningWeaponProj */
function _fbMat(T, color, em, ei) {
  return new T.MeshLambertMaterial({ color: color, emissive: em != null ? em : 0x000000, emissiveIntensity: ei != null ? ei : 0.35 });
}
function _fbDagger(T, g, steel, dark, gold, x, rz) {
  var mk = function (geo, mat, y, z) { var m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); if (rz) m.rotation.z = rz; g.add(m); return m; };
  mk(new T.BoxGeometry(0.10, 0.62, 0.045), steel, 0.30, 0);
  var tip = mk(new T.ConeGeometry(0.075, 0.20, 4), steel, 0.70, 0); tip.rotation.y = Math.PI / 4; if (rz) tip.rotation.z = rz;
  mk(new T.BoxGeometry(0.28, 0.06, 0.07), gold, 0.0, 0);
  mk(new T.CylinderGeometry(0.036, 0.042, 0.22, 6), dark, -0.14, 0);
}
/* GLB 템플릿이 아직 없을 때도 항상 보이는 3D 폴백 무기 — 실제 손에 드는 형태와 같은 실루엣의 입체 지오메트리 */
function _fallbackWeapon(key) {
  var T = _THREE();
  key = _canonKey(key);
  var g = new T.Group(); g.name = 'v144_fb_' + key;
  var steel = _fbMat(T, 0xdce8f6, 0x2a6aa8, 0.45), dark = _fbMat(T, 0x4a3a2c, 0x120a04, 0.3), gold = _fbMat(T, 0xffd24a, 0x6a3a00, 0.55);
  var hot = _fbMat(T, 0xffb070, 0xff4a08, 0.95), cyan = _fbMat(T, 0x8feaff, 0x1a8ad0, 0.7), violet = _fbMat(T, 0xd6b0ff, 0x7a2ae0, 0.8);
  var add = function (geo, mat, x, y, z, rx, ry, rz) {
    var m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0); g.add(m); return m;
  };
  var i, sd;
  switch (key) {
    case 'twin':
      _fbDagger(T, g, steel, dark, gold, -0.09, 0.38);
      _fbDagger(T, g, steel, dark, gold, 0.09, -0.38);
      break;
    case 'flame':
      add(new T.BoxGeometry(0.20, 1.05, 0.06), hot, 0, 0.52, 0);
      var ftip = add(new T.ConeGeometry(0.14, 0.34, 4), hot, 0, 1.21, 0); ftip.rotation.y = Math.PI / 4;
      add(new T.BoxGeometry(0.56, 0.10, 0.12), dark, 0, 0.0, 0);
      add(new T.CylinderGeometry(0.05, 0.055, 0.36, 6), dark, 0, -0.24, 0);
      break;
    case 'thunder':
      add(new T.CylinderGeometry(0.05, 0.065, 1.3, 8), dark, 0, 0.35, 0);
      add(new T.IcosahedronGeometry(0.17, 1), gold, 0, 1.15, 0);
      for (i = 0; i < 4; i++) { var a = i * Math.PI / 2; var pr = add(new T.ConeGeometry(0.05, 0.3, 4), gold, Math.cos(a) * 0.22, 1.15, Math.sin(a) * 0.22); pr.rotation.z = -Math.cos(a) * 1.1; pr.rotation.x = Math.sin(a) * 1.1; }
      break;
    case 'laserbeam':
    case 'laser':
      add(new T.BoxGeometry(0.16, 0.72, 0.18), dark, 0, 0.40, 0);
      add(new T.CylinderGeometry(0.08, 0.10, 0.40, 8), violet, 0, 0.90, 0);
      add(new T.BoxGeometry(0.30, 0.06, 0.12), violet, 0, 0.62, 0);
      break;
    case 'rapid':
      add(new T.BoxGeometry(0.18, 0.55, 0.20), dark, 0, 0.30, 0);
      add(new T.CylinderGeometry(0.05, 0.055, 0.5, 8), gold, -0.07, 0.85, 0);
      add(new T.CylinderGeometry(0.05, 0.055, 0.5, 8), gold, 0.07, 0.85, 0);
      add(new T.BoxGeometry(0.34, 0.07, 0.14), gold, 0, 0.60, 0);
      break;
    case 'shotgun':
      add(new T.BoxGeometry(0.13, 0.36, 0.17), dark, 0, 0.05, 0);
      add(new T.CylinderGeometry(0.05, 0.055, 0.95, 8), steel, -0.06, 0.62, 0);
      add(new T.CylinderGeometry(0.05, 0.055, 0.95, 8), steel, 0.06, 0.62, 0);
      add(new T.BoxGeometry(0.26, 0.17, 0.20), hot, 0, 0.38, 0);
      break;
    case 'holy':
      add(new T.BoxGeometry(0.14, 1.30, 0.05), gold, 0, 0.72, 0);
      var htip = add(new T.ConeGeometry(0.10, 0.34, 4), gold, 0, 1.52, 0); htip.rotation.y = Math.PI / 4;
      add(new T.BoxGeometry(0.46, 0.09, 0.11), gold, 0, 0.02, 0);
      for (sd = -1; sd <= 1; sd += 2) { var hw = add(new T.BoxGeometry(0.26, 0.05, 0.08), gold, sd * 0.30, 0.05, 0); hw.rotation.z = -sd * 0.5; }
      add(new T.CylinderGeometry(0.04, 0.04, 0.30, 6), dark, 0, -0.2, 0);
      break;
    case 'fire':
      add(new T.CylinderGeometry(0.05, 0.06, 1.15, 7), dark, 0, 0.40, 0);
      add(new T.TorusGeometry(0.16, 0.035, 7, 16), gold, 0, 1.0, 0, Math.PI / 2, 0, 0);
      add(new T.IcosahedronGeometry(0.18, 1), hot, 0, 1.10, 0);
      break;
    case 'ice':
      add(new T.CylinderGeometry(0.04, 0.05, 0.72, 6), dark, 0, 0.34, 0);
      var cd = add(new T.OctahedronGeometry(0.18, 0), cyan, 0, 1.0, 0); cd.scale.set(0.7, 2.3, 0.7);
      for (sd = -1; sd <= 1; sd += 2) { var fin = add(new T.OctahedronGeometry(0.09, 0), cyan, sd * 0.18, 0.86, 0); fin.scale.set(0.6, 1.8, 0.6); fin.rotation.z = sd * 0.5; }
      break;
    case 'lightning':
      add(new T.CylinderGeometry(0.07, 0.09, 0.85, 8), dark, 0, 0.40, 0);
      for (i = 0; i < 3; i++) { var lp = add(new T.ConeGeometry(0.06, 0.42, 4), gold, (i - 1) * 0.11, 1.06 + (i === 1 ? 0.12 : 0), 0); lp.rotation.z = (i - 1) * 0.3; }
      add(new T.TorusGeometry(0.14, 0.03, 6, 14), gold, 0, 0.62, 0, Math.PI / 2, 0, 0);
      break;
    case 'axe':
      add(new T.CylinderGeometry(0.045, 0.05, 1.25, 6), dark, 0, 0.45, 0);
      for (sd = -1; sd <= 1; sd += 2) {
        var bl = add(new T.CylinderGeometry(0.30, 0.30, 0.055, 12, 1, false, 0, Math.PI), cyan, sd * 0.24, 0.95, 0);
        bl.rotation.set(Math.PI / 2, 0, sd > 0 ? 0 : Math.PI);
      }
      add(new T.ConeGeometry(0.07, 0.22, 6), gold, 0, 1.16, 0);
      break;
    default: /* dagger */
      _fbDagger(T, g, steel, dark, gold, 0, 0);
      break;
  }
  g.userData.isV144Fallback = true;
  return g;
}
function _copyTpl(T, tpl) {
  /* 템플릿 복제 — 지오메트리는 공유(캐시), 재질은 공유(틴트 완료본) → 할당 최소 */
  var c = tpl.clone(true);
  return c;
}

V.registerWeapons = function (weapons, kits) {
  try {
    var k, w;
    if (weapons) for (k in weapons) { w = weapons[k]; if (V.WEAPON_META[k] && w && w.col != null) V.WEAPON_META[k].color = w.col; }
    if (kits) for (k in kits) { w = kits[k]; if (V.WEAPON_META[k] && w && w.col != null) V.WEAPON_META[k].color = w.col; }
  } catch (e) {}
  return true;
};

V.registerWeaponTemplate = function (key, tpl) {
  if (!key || !tpl) return false;
  var k = _canonKey(key);
  V.templates[k] = tpl;
  if (!V.templateSrc[k] || V.templateSrc[k] === 'fallback') V.templateSrc[k] = 'template';
  for (var i = 0; i < V.projs.length; i++) {
    var g = V.projs[i];
    if (g && g.userData && g.userData.key === k && g.userData.usedFallback) _fillProjSpin(g, k);
  }
  var b = V.batches[k];
  if (b && b.rebuild) b.rebuild();
  return true;
};

/* 가벼운 리본 꼬리 — 십자 2겹 테이퍼드 스트립(어느 각도에서도 보임) · 그라디언트 CanvasTexture(1회 생성) */
var _trailTexCache;
function _trailTexture(T) {
  if (_trailTexCache !== undefined) return _trailTexCache;
  try {
    if (typeof document === 'undefined' || !document.createElement || !T.CanvasTexture) { _trailTexCache = null; return null; }
    var cv = document.createElement('canvas'); cv.width = 8; cv.height = 64; var x = cv.getContext('2d');
    if (!x) { _trailTexCache = null; return null; }
    var gr = x.createLinearGradient(0, 0, 0, 64);
    gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.48)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 8, 64);
    var t = new T.CanvasTexture(cv); t.flipY = false; t.needsUpdate = true;
    _trailTexCache = t; return t;
  } catch (e) { _trailTexCache = null; return null; }
}
function _buildTrailGeo(T, len, w) {
  var pos = [], uv = [], idx = [], base = 0;
  function strip(ax, ay) {
    var steps = [0, 0.35, 0.75, 1.0], i;
    for (i = 0; i < steps.length; i++) {
      var t = steps[i], ww = w * (1 - t) * (1 - t) * 0.5 + 0.006, z = len * t;
      pos.push(ax * ww, ay * ww, z); uv.push(0, t);
      pos.push(-ax * ww, -ay * ww, z); uv.push(1, t);
    }
    for (i = 0; i < steps.length - 1; i++) { var a0 = base + i * 2; idx.push(a0, a0 + 1, a0 + 2, a0 + 1, a0 + 3, a0 + 2); }
    base += steps.length * 2;
  }
  strip(1, 0); strip(0, 1);
  var geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  return geo;
}
function _trailMat(T, color) {
  return new T.MeshBasicMaterial({
    color: color != null ? color : 0x9fe8ff, map: _trailTexture(T), transparent: true, depthWrite: false,
    side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false, opacity: 0.95
  });
}

function _fillProjSpin(g, key) {
  var T = _THREE(); var spin = g.userData.spin;
  while (spin.children.length) spin.remove(spin.children[0]);
  var tpl = V.templates[key];
  if (tpl) { spin.add(_copyTpl(T, tpl)); g.userData.usedFallback = false; }
  else { spin.add(_fallbackWeapon(key)); g.userData.usedFallback = true; }
  var meta = V.WEAPON_META[key] || {};
  if (meta.arc) {
    var arc = V.createArcRibbon({ radius: 0.95, width: 0.62, arc: 2.1, bank: 0.85, color: meta.color, flame: true, twist: 0.4 });
    if (arc) { arc.position.z = -0.05; spin.add(arc); }
  }
}

/* 실제 3D 무기 GLB/형태 템플릿을 복제해 고속 회전하는 단일 투사체 그룹을 만든다 (드로우콜이 중요한 대량 탄은 getWeaponBatch 사용) */
V.createSpinningWeaponProj = function (glbKey, opts) {
  opts = opts || {};
  var T = _THREE(); if (!T) return null;
  var key = _canonKey(glbKey);
  var meta = V.WEAPON_META[key] || V.WEAPON_META.dagger;
  var g = new T.Group(); g.name = 'CPL_V144_WeaponProj_' + key;
  var spin = new T.Group(); spin.name = 'spin'; g.add(spin);
  var trail = null;
  if (opts.trail !== false) {
    trail = new T.Mesh(_buildTrailGeo(T, 1, 0.46), _trailMat(T, meta.trail != null ? meta.trail : meta.color));
    trail.name = 'trail'; trail.frustumCulled = false; trail.renderOrder = 4;
    var tl = opts.trailLen != null ? +opts.trailLen : 1.8;
    trail.scale.set(1, 1, tl);
    g.add(trail);
  }
  g.userData = { isV144WeaponProj: true, key: key, spin: spin, trail: trail, phase: opts.phase != null ? +opts.phase : Math.random() * TAU, scale: opts.scale || 1, usedFallback: false, isFallback: false };
  _fillProjSpin(g, key);
  V.projs.push(g); if (V.projs.length > 64) V.projs.shift();
  V.plays.proj++; _log('proj');
  return g;
};
V.spinProj = function (g, t) {
  if (!g || !g.userData || !g.userData.spin) return;
  var meta = V.WEAPON_META[g.userData.key] || V.WEAPON_META.dagger;
  var sz = meta.spinZ != null ? meta.spinZ : 22, sy = meta.spinY != null ? meta.spinY : 6;
  var ph = g.userData.phase || 0; t = +t || 0;
  g.userData.spin.rotation.z = t * sz + ph;
  g.userData.spin.rotation.y = t * sy + ph;
  g.userData.spin.rotation.x = Math.sin(t * 3.1 + ph) * 0.24;
};

/* ================================================================ 5) createSparkBurst — 3D 사면체/뾰족 파편 버스트 */
var _shardGeoCache = null, _shardMatCache = {}, _shardPool = [];
function _shardGeo(T) {
  if (!_shardGeoCache) _shardGeoCache = new T.TetrahedronGeometry(0.095, 0);
  return _shardGeoCache;
}
function _shardMat(T, color) {
  var k = String(color);
  if (!_shardMatCache[k]) _shardMatCache[k] = new T.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.95, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
  return _shardMatCache[k];
}
function _shardRelease(s) {
  if (!s) return; s.active = false;
  try { if (s.mesh && s.mesh.parent && s.mesh.parent.remove) s.mesh.parent.remove(s.mesh); s.mesh.visible = false; } catch (e) {}
}
V.createSparkBurst = function (pos, color, count) {
  var T = _THREE(); if (!T || !T.TetrahedronGeometry) return 0;
  var p = _vec(pos || {});
  var scene = (pos && pos.scene) ? pos.scene : V._scene;
  if (!scene) return 0;
  var n = Math.max(1, Math.min(24, Math.round(count == null ? 8 : +count)));
  if (_lowFx()) n = Math.max(1, Math.ceil(n * 0.5));   /* v149: 저사양/저FPS → 사면체 파편 50% 캡 */
  var col = color != null ? color : 0xffe4a0;
  var made = 0, i;
  for (i = 0; i < n; i++) {
    var s = null;
    for (var k = 0; k < _shardPool.length; k++) if (!_shardPool[k].active) { s = _shardPool[k]; break; }
    if (!s) {
      if (_shardPool.length >= _capOf('shards')) { s = _shardPool.shift(); _shardPool.push(s); _shardRelease(s); }
      else { s = { mesh: new T.Mesh(_shardGeo(T), _shardMat(T, col)), active: false }; _shardPool.push(s); }
    }
    s.active = true; s.scene = scene;
    if (s.mesh.parent !== scene) scene.add(s.mesh);
    s.mesh.visible = true;
    s.mesh.material = _shardMat(T, i % 3 === 0 ? 0xffffff : col);
    s.mesh.position.set(p.x, p.y, p.z);
    var a = Math.random() * TAU, sp = 2.4 + Math.random() * 3.0;
    var hl = Math.sqrt((Math.random() - 0.5) * (Math.random() - 0.5));
    s.vx = Math.cos(a) * sp; s.vz = Math.sin(a) * sp * 0.7; s.vy = 1.8 + Math.random() * 3.2;
    s.max = 0.30 + Math.random() * 0.26; s.t = 0; s.grav = 12; s.size = 0.62 + Math.random() * 0.85;
    s.mesh.scale.set(s.size * 0.9, s.size * 1.25, s.size * 0.9);
    s.mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    s.vr = 8 + Math.random() * 8;
    V.shards.push(s); made++;
  }
  while (V.shards.length > _capOf('shards')) { _shardRelease(V.shards.shift()); }
  V.plays.spark++; _log('spark');
  return made;
};

/* v170(44508) — 레벨 비례 VFX 스케일 (Lv.1~2 절제 0.52 · Lv.3~5 0.75~0.88 · Lv.6+ 1.0→1.25) */
V.levelK = function (lv) {
  lv = +lv || 1;
  if (lv <= 2) return 0.52;
  if (lv <= 3) return 0.75;
  if (lv <= 4) return 0.80;
  if (lv <= 5) return 0.88;
  if (lv <= 6) return 1.0;
  return Math.min(1.25, 1.0 + (lv - 6) * 0.05);
};
function _heroLvNow() {
  try { var C = (typeof root !== 'undefined' && root) ? root : (typeof window !== 'undefined' ? window : null); var g = C && C.CPL && C.CPL.game && C.CPL.game.hero; return (g && g.lvl) || 1; } catch (e) { return 1; }
}

/* ================================================================ 6) shockwave — 3D 아크 리본 방사 충격파 (평면 링 완전 대체) */
V.shockwave = function (scene, x, z, o) {
  o = o || {};
  var T = _THREE(); if (!scene || !T || !T.BufferGeometry) return null;
  V._scene = scene;
  if (V.shocks.length >= _capOf('shocks')) return null;
  var col = o.color != null ? o.color : 0xffe08a;
  var r1 = Math.max(0.5, _num(o.r1, 2.0)), r0 = Math.max(0.05, _num(o.r0, 0.2));
  var life = Math.max(0.16, Math.min(0.68, _num(o.life, 0.42)));
  var y = o.y != null ? _num(o.y, 0.55) : 0.55;
  var op = o.opacity != null ? _num(o.opacity, 0.95) : 0.95;
  var n = r1 >= 3.2 ? 4 : r1 >= 1.4 ? 3 : 2;
  if (_lowFx()) n = Math.max(1, Math.ceil(n * 0.5));   /* v149: 저사양/저FPS → 아크 리본 50% 캡 */
  var baseYaw = Math.random() * TAU;
  var rec = { kind: 'shock', parts: [], scene: scene, t: 0, life: life, r0: r0, r1: r1, color: col, op: op };
  for (var i = 0; i < n; i++) {
    var dir = i % 2 ? -1 : 1;
    var mesh = V.createArcRibbon({ radius: 1.0, width: 0.60, arc: 1.5, bank: 0.72 + 0.14 * i, color: col, opacity: op, twist: 0.42 });
    if (!mesh) continue;
    mesh.rotation.set(dir * 0.35 * (i ? 1 : -0.6), baseYaw + i * (TAU / n), i * 0.5);
    mesh.position.set(+x || 0, y + i * 0.10, (z == null ? 0 : +z) + (i % 2 ? 0.05 : -0.05));
    try { mesh.material.uniforms.uHead.value = 1; } catch (e) {}
    scene.add(mesh);
    rec.parts.push({ mesh: mesh, geo: mesh.geometry, mat: mesh.material, spin: (i % 2 ? -1 : 1) * (1.6 + i * 0.4) });
  }
  V.shocks.push(rec); V.plays.shock++; _log('shock');
  try { V.createSparkBurst({ x: +x || 0, y: Math.max(0.3, y - 0.1), z: (z == null ? 0 : +z), scene: scene }, col, Math.max(3, Math.min(8, Math.round(2 + r1 * 1.3)))); } catch (e) {}
  return rec;
};

/* ================================================================ 7) strike — 24fps 번개 낙뢰 스트립 (수명 동안 재점멸) */
V.strike = function (scene, a, b, o) {
  o = o || {};
  var T = _THREE(); if (!scene || !T || !T.BufferGeometry) return null;
  V._scene = scene;
  if (V.strikes.length >= _capOf('strikes')) return null;
  var mesh = V.createLightningStrip(a, b, o);
  if (!mesh) return null;
  scene.add(mesh);
  var rec = { kind: 'strike', mesh: mesh, geo: mesh.geometry, mat: mesh.material, scene: scene, t: 0, life: _num(o.life, 0.34), a: _vec(a), b: _vec(b), seed0: (o.seed | 0) || 11, tick: -1, color: o.color != null ? o.color : 0xffe84a };
  V.strikes.push(rec); V.plays.strike++; _log('strike');
  try { var bb = rec.b; V.createSparkBurst({ x: bb.x, y: bb.y, z: bb.z, scene: scene }, rec.color, o.sparks != null ? o.sparks : 10); } catch (e) {}
  return rec;
};

/* ================================================================ 8) ultimate — 12직업 궁극기 True-3D 연출 (0.9~1.15s 선명) */
/* 공용 파츠 빌더들 ---------------------------------------------------------------- */
function _ultBeam(T, scene, x, y, z, len, rad, color, o) {
  o = o || {};
  var beam = V.createVolumetricBeam(len, rad, color);
  if (!beam) return null;
  /* 빔은 +Z 로 뻗으므로 위로 세우려면 rotation.x = -90° (로컬 +Z → +Y) */
  /* 화면 과노출 방지 — 궁극기 기둥은 halo 반지름 1.9×rad 이므로 rad 를 0.64× 로 압축해 색·형태가 읽히게 */
  var rk = rad * 0.5;
  beam.scale.set(rk, rk, len);
  beam.position.set(x, y, z);
  beam.rotation.set(o.rx != null ? o.rx : -Math.PI / 2, o.ry || 0, o.rz || 0);
  beam.userData.v144Part = { role: 'beam', baseScale: [rk, rk, len], baseOpacity: 1, fade: 1, opK: o.opK != null ? o.opK : 0.72 };
  scene.add(beam);
  return beam;
}
function _ultArc(T, scene, x, y, z, o) {
  o = o || {};
  var arc = V.createArcRibbon({ radius: o.radius != null ? o.radius : 2.2, width: o.width != null ? o.width : 0.9, arc: o.arc != null ? o.arc : 2.2, bank: o.bank != null ? o.bank : 0.8, color: o.color != null ? o.color : 0xffe08a, flame: !!o.flame, twist: 0.45 });
  if (!arc) return null;
  arc.position.set(x, y, z);
  arc.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  try { arc.material.uniforms.uHead.value = 1; } catch (e) {}
  arc.userData.v144Part = { role: 'arc', spin: o.spin || 0, bob: o.bob != null ? o.bob : 0, baseOpacity: 0.95 };
  scene.add(arc);
  return arc;
}
function _ultCross(T, scene, x, y, z, color, size) {
  /* 입체 3D 황금 십자 — 교차하는 2개의 블레이드 박스 + 발광 외곽 2겹 */
  var g = new T.Group(); g.name = 'CPL_V144_UltCross';
  var s = size || 1;
  var mCore = new T.MeshBasicMaterial({ color: 0xfff6d6, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false });
  var mGold = new T.MeshBasicMaterial({ color: color != null ? color : 0xffd23a, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false });
  var mRim = new T.MeshBasicMaterial({ color: color != null ? color : 0xffc21a, transparent: true, opacity: 0.22, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
  var add = function (w, h, d, mat, yy, xx) { var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(xx || 0, yy || 0, 0); m.frustumCulled = false; m.renderOrder = 9; g.add(m); return m; };
  /* 입체 십자 — 교차하는 2개 금빛 블레이드(세로검신·가로날) + 좁은 흰 심 + 옅은 외곽 글로우(과노출 0) */
  add(0.86 * s, 5.4 * s, 0.36 * s, mGold, 0, 0);
  add(3.0 * s, 0.9 * s, 0.36 * s, mGold, 0.85 * s, 0);
  add(0.24 * s, 4.6 * s, 0.42 * s, mCore, 0, 0);
  add(2.5 * s, 0.26 * s, 0.42 * s, mCore, 0.85 * s, 0);
  add(1.15 * s, 5.9 * s, 0.16 * s, mRim, 0, 0);
  add(3.5 * s, 1.3 * s, 0.16 * s, mRim, 0.85 * s, 0);
  g.position.set(x, y, z);
  g.scale.setScalar(1.6);
  g.userData.v144Part = { role: 'cross', spinY: 1.4, mats: [mCore, mGold, mRim], baseScale: 1.6 };
  scene.add(g);
  return g;
}

/* ================================================================ 8-a) v151(#66734) ULT 이펙트 팩 총동원 — Kenney Particle Pack(CC0) + Sakuga + 3D 토러스/빛살
   실기기: "심판 기술 더 화려하게 ㅠㅠ 우리 이펙트 팩좀 다 쓰자"
   → assets/vfx/kenney/*.webp · assets/kenney/particles/*.png (빛·불꽃·스파크·별·룬·소용돌이·연기·유성 꼬리) 를 궁극기에 다층으로 깐다:
     빛기둥 섬광(flare_01/light_01) · 부유 룬(symbol_01/magic_04/magic_01) · 방사형 스파크(spark_07/spark_04) ·
     떨어지는 유성(trace_02+star_06/08) · 여운 빛가루 · 3D 토러스 홀 3겹(TorusGeometry) · 방사형 3D 빛살(원뿔 12).
   모두 빌보드 스프라이트 또는 3D 메시 — 평면 링·평면 판 0. V.update 가 페이드·궤도·낙하를 진행하고 0.78~1.12s 후 회수한다. */
var _V144_WEBP = ['magic_04', 'symbol_01', 'twirl_03', 'spark_07', 'trace_02', 'flame_05', 'slash_02', 'smoke_06', 'dirt_01'];
var _V144_TEX_ALL = ['light_01', 'flare_01', 'symbol_01', 'magic_04', 'magic_01', 'magic_02', 'twirl_03', 'twirl_01', 'star_01', 'star_03', 'star_05', 'star_06', 'star_08', 'spark_01', 'spark_02', 'spark_04', 'spark_07', 'trace_01', 'trace_02', 'slash_01', 'slash_02', 'flame_02', 'flame_05', 'smoke_03', 'smoke_06', 'dirt_01', 'window_01'];
V.TEX_NAMES = _V144_TEX_ALL;
V._texCache = {};
V._texLoading = {};
V.tex = function (name) {
  if (!name) return null;
  if (Object.prototype.hasOwnProperty.call(V._texCache, name)) return V._texCache[name] || null;
  try { if (D.W && D.W.ASSETS && D.W.ASSETS.vfx && D.W.ASSETS.vfx[name]) { V._texCache[name] = D.W.ASSETS.vfx[name]; return V._texCache[name]; } } catch (e) {}
  var T = _THREE();
  if (typeof document === 'undefined' || !T || !T.TextureLoader) return null;   /* Node/무문서: 텍스처 없이 스프라이트 배치만 */
  if (V._texLoading[name]) return null;
  V._texLoading[name] = true;
  try {
    var isWebp = _V144_WEBP.indexOf(name) >= 0;
    var url = isWebp ? ('assets/vfx/kenney/' + name + '.webp') : ('assets/kenney/particles/' + name + '.png');
    new T.TextureLoader().load(url, function (tex) {
      try { tex.encoding = T.sRGBEncoding; tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping; } catch (e) {}
      V._texCache[name] = tex;
    }, undefined, function () { V._texCache[name] = null; });
  } catch (e) { return null; }
  return null;
};
/* 클래스별 궁극기 팔레트 + 이펙트 팩 텍스처 매핑 (12직업 전수) */
var ULT_FX_PRESET = {
  knight:      { a: 0xffd23a, b: 0xfff4c2, runes: ['symbol_01', 'magic_04', 'magic_01'], sparks: ['spark_07', 'spark_04', 'star_01'], stars: ['star_06', 'star_08', 'star_05'], trail: 'trace_02', glow: 'light_01', flash: 'flare_01' },
  paladin:     { a: 0xffe066, b: 0xfffbe0, runes: ['symbol_01', 'magic_04', 'magic_02'], sparks: ['spark_07', 'spark_04', 'star_05'], stars: ['star_06', 'star_08', 'star_03'], trail: 'trace_02', glow: 'light_01', flash: 'flare_01' },
  barbarian:   { a: 0xff6a2a, b: 0xffd23a, runes: ['magic_01', 'twirl_01', 'magic_04', 'twirl_03'], sparks: ['spark_04', 'spark_07', 'flame_02', 'dirt_01'], stars: ['star_01', 'flame_05', 'smoke_06'], trail: 'flame_05', glow: 'flare_01', flash: 'flare_01' },
  mage:        { a: 0x9a6bff, b: 0xd6b0ff, runes: ['magic_04', 'twirl_03', 'symbol_01', 'magic_01'], sparks: ['spark_07', 'spark_04', 'star_01', 'spark_02'], stars: ['star_06', 'star_08', 'star_03'], trail: 'trace_02', glow: 'light_01', flash: 'flare_01' },
  rogue:       { a: 0xbfe4ff, b: 0xffffff, runes: ['slash_02', 'trace_02', 'twirl_03', 'symbol_01'], sparks: ['slash_01', 'spark_01', 'spark_07', 'spark_04'], stars: ['star_05', 'star_06', 'star_03'], trail: 'slash_02', glow: 'light_01', flash: 'flare_01' },
  ranger:      { a: 0x3fb8ff, b: 0xd8f4ff, runes: ['symbol_01', 'trace_02', 'slash_02', 'trace_01'], sparks: ['spark_01', 'spark_04', 'spark_07', 'spark_02'], stars: ['star_03', 'star_06', 'star_05'], trail: 'trace_02', glow: 'light_01', flash: 'flare_01' },
  ninja:       { a: 0xffb020, b: 0xffe84a, runes: ['slash_02', 'symbol_01', 'magic_04', 'twirl_03'], sparks: ['spark_07', 'spark_04', 'spark_01', 'spark_02'], stars: ['star_08', 'star_06', 'trace_01'], trail: 'slash_02', glow: 'light_01', flash: 'flare_01' },
  witch:       { a: 0xb08cff, b: 0xf0e0ff, runes: ['magic_04', 'twirl_03', 'symbol_01', 'magic_01'], sparks: ['spark_07', 'spark_04', 'star_01', 'spark_02'], stars: ['star_06', 'star_08', 'star_03'], trail: 'trace_02', glow: 'light_01', flash: 'flare_01' },
  blackknight: { a: 0x8a4bff, b: 0xd6b0ff, runes: ['magic_04', 'magic_01', 'symbol_01'], sparks: ['spark_04', 'spark_07', 'spark_01'], stars: ['star_08', 'star_06', 'star_03'], trail: 'trace_02', glow: 'light_01', flash: 'flare_01' },
  vampire:     { a: 0xff3b4e, b: 0xff9ec4, runes: ['symbol_01', 'magic_04', 'magic_01'], sparks: ['spark_01', 'spark_04', 'spark_07'], stars: ['star_01', 'star_06', 'star_08'], trail: 'flame_05', glow: 'light_01', flash: 'flare_01' },
  druid:       { a: 0x2fd67a, b: 0x7dff9a, runes: ['magic_01', 'symbol_01', 'magic_04', 'twirl_03'], sparks: ['spark_04', 'spark_01', 'spark_07', 'dirt_01'], stars: ['star_03', 'star_05', 'trace_01'], trail: 'trace_02', glow: 'light_01', flash: 'flare_01' },
  cleric:      { a: 0xffe066, b: 0xfff4c2, runes: ['symbol_01', 'magic_04', 'magic_02'], sparks: ['spark_04', 'spark_07', 'star_05'], stars: ['star_06', 'star_08', 'star_03'], trail: 'trace_02', glow: 'light_01', flash: 'flare_01' }
};
V.ULT_FX_PRESET = ULT_FX_PRESET;
/* v168: 2D 빌보드 스프라이트(_ultSprite) 폐지 — 궁극기 이펙트 팩은 각진 3D 오브(팔면체) 메시로만 깐다.
   텍스처 로드 0 · SpriteMaterial 0 · NormalBlending(화이트아웃 0) · 소형 · 저투명(0.18~0.5). */
var _ultOrbGeoCache = null;
function _ultOrb(T, scene, x, y, z, color, size, info) {
  if (!_ultOrbGeoCache) { _ultOrbGeoCache = new T.OctahedronGeometry(1, 0); try { _ultOrbGeoCache.userData.ultShared = true; } catch (e) {} }
  var op = info && info.opacity != null ? info.opacity : 0.5;
  var mat = new T.MeshBasicMaterial({ color: color != null ? color : 0xffffff, transparent: true, opacity: Math.min(0.55, op), depthWrite: false, blending: T.NormalBlending, toneMapped: false });
  var m = new T.Mesh(_ultOrbGeoCache, mat);
  m.name = 'CPL_V144_UltOrb3D';
  m.position.set(x, y, z); m.scale.setScalar(size); m.renderOrder = 10; m.frustumCulled = false;
  var part = { role: 'orb3d', tex: null, baseSize: size, baseOpacity: Math.min(0.55, op), waitTex: false };
  for (var k in info) part[k] = info[k];
  part.baseOpacity = Math.min(0.55, op);
  m.userData.v144Part = part;
  scene.add(m);
  return m;
}
function _ultPack(T, scene, x, z, cls, col, ulife) {
  var P = ULT_FX_PRESET[cls] || ULT_FX_PRESET.knight;
  var out = [];
  var low = _lowFx();
  var n = function (v) { return low ? Math.max(1, Math.ceil(v * 0.5)) : v; };
  var push = function (p) { if (p) out.push(p); };
  var UF = Math.max(0.5, Math.min(1.2, +ulife || 1.12));
  var r, s, m, d, q;
  /* ① 코어 섬광/광휘 — 3D 팔면체 오브 2개(작게 · 저투명) */
  push(_ultOrb(T, scene, x, 0.9, z, P.b, 1.35, { delay: 0, life: Math.min(0.24, UF * 0.36), grow: 0.7, shrink: 0.85, opacity: 0.34 }));
  push(_ultOrb(T, scene, x, 3.0, z, P.a, 1.05, { delay: 0.02, life: Math.min(0.36, UF * 0.5), grow: 0.4, shrink: 0.7, opacity: 0.28, rise: 0.4 }));
  /* ② 부유 문양 — 빛기둥을 도는 3D 오브 (상승 궤도 회전) */
  var nr = n(6);
  for (r = 0; r < nr; r++) {
    var ang = (r / nr) * TAU + 0.4;
    push(_ultOrb(T, scene, x + Math.cos(ang) * 1.9, 0.9, z + Math.sin(ang) * 1.9, r % 2 ? P.a : P.b, 0.42, { delay: 0.02 + r * 0.025, life: UF * 0.84, orbit: { r: 1.9 + (r % 2) * 0.5, w: (r % 2 ? -1 : 1) * (1.5 + r * 0.12), phase: ang, y0: 0.7, y1: 3.4 }, spin: (r % 2 ? -1.6 : 1.6), grow: 0.25, opacity: 0.45 }));
  }
  /* ③ 방사형 파편 — 중심에서 사방으로 뻗는 3D 오브 */
  var ns = n(8);
  for (s = 0; s < ns; s++) {
    var sa = (s / ns) * TAU + 0.15;
    push(_ultOrb(T, scene, x, 1.1, z, s % 3 === 0 ? 0xffffff : P.a, 0.36, { delay: 0.01 * (s % 3), life: Math.min(0.34, UF * 0.46), radial: { ang: sa, r0: 0.5, r1: (3.2 + (s % 2) * 0.9) * (low ? 0.75 : 1) }, y: 1.05 + (s % 3) * 0.35, spin: (s % 2 ? -1 : 1) * 5.2, grow: 0.5, shrink: 0.7, opacity: 0.42 }));
  }
  /* ④ 내리꽂히는 유성 — 하늘에서 떨어지는 3D 오브 2겹 */
  var nm = n(5);
  for (m = 0; m < nm; m++) {
    var ma = (m / 5) * TAU + 0.8, mr = 0.9 + (m % 3) * 0.65;
    var ox = Math.cos(ma) * mr, oz = Math.sin(ma) * mr;
    var dl = 0.03 + m * 0.035;
    push(_ultOrb(T, scene, x + ox, 9.0, z + oz, P.a, 0.5, { delay: dl, life: 0.30, fall: { ox: ox, oz: oz, yTop: 9.0, yBot: 1.2 }, spin: 0.8, opacity: 0.4 }));
    push(_ultOrb(T, scene, x + ox, 9.0, z + oz, P.b, 0.34, { delay: dl + 0.02, life: 0.30, fall: { ox: ox, oz: oz, yTop: 9.0, yBot: 0.45 }, spin: (m % 2 ? -1 : 1) * 3.4, opacity: 0.46 }));
  }
  /* ⑤ 여운 빛가루 — 지면을 감싸 도는 3D 오브 링 */
  var nd = n(12);
  for (d = 0; d < nd; d++) {
    var da = (d / nd) * TAU + 0.2;
    push(_ultOrb(T, scene, x + Math.cos(da) * 2.6, 0.45, z + Math.sin(da) * 2.6, d % 2 ? P.b : P.a, 0.26, { delay: 0.10 + (d % 6) * 0.02, life: UF * 0.7, orbit: { r: 2.6 - (d % 3) * 0.3, w: (d % 2 ? -1 : 1) * 2.2, phase: da, y0: 0.35, y1: 1.5 }, spin: 4.0, grow: 0.3, opacity: 0.34 }));
  }
  /* ⑥ 3D 토러스 홀 3겹 — 바닥·허리·상단을 감싸며 회전 (평면 링 금지 → TorusGeometry) */
  var tori = [[2.3, 0.07, 0.28, 0.5, 0.8, 1.6], [1.6, 0.055, 1.5, 1.1, -0.6, 1.1], [1.15, 0.05, 3.2, 0.4, 0, 1.3]];
  var nq = low ? 2 : tori.length;
  for (q = 0; q < nq; q++) {
    var td = tori[q];
    var tor = new T.Mesh(new T.TorusGeometry(td[0], td[1], 8, 48), new T.MeshBasicMaterial({ color: q === 1 ? P.b : P.a, transparent: true, opacity: 0.78, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
    tor.rotation.x = Math.PI / 2 - 0.12;
    tor.position.set(x, td[2], z); tor.renderOrder = 8; tor.frustumCulled = false;
    tor.userData.v144Part = { role: 'torus', baseScale: 1, baseOpacity: 0.78, spinX: td[3], spinY: td[4], spinZ: td[5] };
    scene.add(tor); push(tor);
  }
  /* ⑦ 방사형 빛살 — 중심에서 360° 퍼지는 3D 원뿔 빛살 12개 (그룹 회전 전부 3D 메시) */
  var rays = new T.Group(); rays.name = 'CPL_V144_UltRays'; rays.position.set(x, 0, z);
  var rn = n(12), rlen = 4.2;
  var rayMat = new T.MeshBasicMaterial({ color: P.a, transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, side: T.DoubleSide });
  var UP = new T.Vector3(0, 1, 0);
  for (var ri = 0; ri < rn; ri++) {
    var ra = (ri / rn) * TAU;
    var cone = new T.Mesh(new T.ConeGeometry(0.12 + (ri % 2) * 0.05, rlen * (ri % 2 ? 0.8 : 1), 5), rayMat);
    var dir = new T.Vector3(Math.cos(ra), 0, Math.sin(ra));
    cone.position.set(dir.x * (rlen * 0.5 + 0.4), 1.0, dir.z * (rlen * 0.5 + 0.4));
    cone.quaternion.setFromUnitVectors(UP, dir);
    cone.renderOrder = 7; cone.frustumCulled = false;
    rays.add(cone);
  }
  rays.userData.v144Part = { role: 'ray', baseScale: 1, baseOpacity: 0.55, spinY: 0.9 };
  scene.add(rays); push(rays);
  /* ⑧ LowPolyVFX 3D 파편·가시·기둥은 V.ultimate 의 _ultLowPoly 가 담당(중복 생성 금지) */
  V.plays.ultPack = (V.plays.ultPack || 0) + 1;
  return out;
}

/* 직업별 궁극기 연출 구성 */
function _buildUlt(T, scene, o) {
  var cls = o.cls || 'knight';
  var x = o.x || 0, z = o.z || 0;
  var col = o.color != null ? o.color : 0xffd45e;
  var parts = [];
  var push = function (p) { if (p) parts.push(p); };
  var gold = 0xffd23a, white = 0xfff4c2;
  switch (cls) {
    case 'knight':
    case 'paladin': {
      /* 성십자 심판 / 천상의 심판 — 하늘 3D 볼륨 황금 빛기둥 + 입체 황금 십자 + 사면체 파편 + 24fps 번개 2줄기 */
      push(_ultBeam(T, scene, x, 0.15, z, 11.5, cls === 'paladin' ? 1.15 : 1.0, gold, { opK: 0.72 }));
      push(_ultBeam(T, scene, x, 0.15, z, 10.5, 0.52, white, { opK: 0.26 }));
      var cr = _ultCross(T, scene, x, 4.3, z + 0.2, gold, 1.05);
      if (cr) { cr.userData.v144Part.fullOpacityMats = true; push(cr); }
      var cr2 = _ultCross(T, scene, x, 2.1, z + 0.4, white, 0.6);
      if (cr2) { cr2.userData.v144Part.fullOpacityMats = true; cr2.rotation.y = Math.PI / 2; push(cr2); }
      for (var k = 0; k < 2; k++) {
        var lx = x + (k ? 1.55 : -1.55), lz = z + (k ? -0.5 : 0.4);
        var la = { x: lx, y: 9.5, z: lz }, lb = { x: lx, y: 0.15, z: lz };
        var lm = V.createLightningStrip(la, lb, { color: 0xffe84a, width: 0.36, seed: 101 + k * 37, amp: 0.24 });
        if (lm) { scene.add(lm); lm.userData.v144Part = { role: 'lightning', a: la, b: lb }; push(lm); }
      }
      try { V.createSparkBurst({ x: x, y: 1.2, z: z, scene: scene }, gold, 24); V.createSparkBurst({ x: x, y: 2.6, z: z, scene: scene }, white, 14); } catch (e) {}
      break;
    }
    case 'barbarian': {
      /* 폭풍 회오리 — 회전 화염 아크 리본 4겹 + 화염 볼륨 기둥 + 불티 */
      push(_ultBeam(T, scene, x, 0.15, z, 8.0, 0.95, 0xff6a2a));
      for (var b1 = 0; b1 < 4; b1++) push(_ultArc(T, scene, x, 0.7 + b1 * 0.55, z, { radius: 2.4 + b1 * 0.28, width: 1.0, arc: 2.5, bank: 0.9 + b1 * 0.12, color: b1 % 2 ? 0xffd23a : 0xff5a1e, flame: true, spin: (b1 % 2 ? -1 : 1) * (5.5 + b1), ry: b1 * 0.9 }));
      try { V.createSparkBurst({ x: x, y: 1.0, z: z, scene: scene }, 0xff9a3c, 22); } catch (e) {}
      break;
    }
    case 'mage': {
      /* 별의 심판 — 하늘에서 내리꽂히는 보랏빛 볼륨 빔 + 별빛 아크 + 파편 */
      push(_ultBeam(T, scene, x + Math.sin(o.facing || 0) * 1.6, 0.2, z + Math.cos(o.facing || 0) * 1.6, 12.0, 1.05, 0x7a2dff));
      push(_ultArc(T, scene, x, 1.2, z, { radius: 2.6, width: 1.0, arc: 2.3, bank: 0.8, color: 0xd6b0ff, spin: 4.5, rz: 0.4 }));
      push(_ultArc(T, scene, x, 1.6, z, { radius: 2.0, width: 0.8, arc: 2.0, bank: 0.7, color: 0xfff4c2, spin: -5.5, rx: 0.5 }));
      try { V.createSparkBurst({ x: x, y: 1.4, z: z, scene: scene }, 0xb08cff, 24); } catch (e) {}
      break;
    }
    case 'rogue': {
      /* 천 개의 칼날 — 교차 검기 아크 리본 6장 + 흰 파편 폭발 */
      for (var r1 = 0; r1 < 6; r1++) push(_ultArc(T, scene, x, 1.1 + (r1 % 3) * 0.35, z, { radius: 2.2 + (r1 % 2) * 0.5, width: 0.72, arc: 2.2, bank: 0.78, color: r1 % 2 ? 0xbfe4ff : white, spin: (r1 % 2 ? -1 : 1) * (4.0 + r1 * 0.6), ry: r1 * (Math.PI / 3), rx: (r1 % 3 - 1) * 0.3 }));
      try { V.createSparkBurst({ x: x, y: 1.1, z: z, scene: scene }, 0xbfe4ff, 24); } catch (e) {}
      break;
    }
    case 'ranger': {
      /* 화살 비 — 하늘에서 내리꽂는 슬림 볼륨 빔 5줄기 + 아크 + 파편 */
      for (var a1 = 0; a1 < 5; a1++) { var ox = (a1 - 2) * 0.85; push(_ultBeam(T, scene, x + ox, 0.2, z - 0.4, 9.0, 0.34, 0x3fb8ff, { opK: 0.8 })); }
      push(_ultArc(T, scene, x, 1.3, z, { radius: 2.3, width: 0.7, arc: 2.2, bank: 0.8, color: 0xbfe4ff, spin: 5.0 }));
      try { V.createSparkBurst({ x: x, y: 1.2, z: z, scene: scene }, 0x9fe8ff, 20); } catch (e) {}
      break;
    }
    case 'ninja': {
      /* 연옥 폭풍 — 회전 황금 아크 4겹 + 볼륨 빔 + 파편 */
      push(_ultBeam(T, scene, x, 0.2, z, 8.5, 0.8, 0xffb020));
      for (var n1 = 0; n1 < 4; n1++) push(_ultArc(T, scene, x, 0.9 + n1 * 0.45, z, { radius: 2.5, width: 0.85, arc: 2.4, bank: 0.9, color: n1 % 2 ? 0xffe84a : 0xff7a2a, spin: (n1 % 2 ? -1 : 1) * (5.0 + n1), ry: n1 * 0.8, flame: n1 % 2 === 1 }));
      try { V.createSparkBurst({ x: x, y: 1.1, z: z, scene: scene }, 0xffb020, 22); } catch (e) {}
      break;
    }
    case 'witch': {
      /* 별의 노래 — 24fps 번개 2줄기 + 보랏빛 아크 + 유성 볼륨 빔 + 파편 */
      for (var w1 = 0; w1 < 2; w1++) { var wx = x + (w1 ? 1.3 : -1.3), wz = z - 0.6; var wa = { x: wx, y: 9.5, z: wz }, wb = { x: wx, y: 0.15, z: wz }; var wlm = V.createLightningStrip(wa, wb, { color: 0xd6b0ff, width: 0.34, seed: 211 + w1 * 53, amp: 0.22 }); if (wlm) { scene.add(wlm); wlm.userData.v144Part = { role: 'lightning', a: wa, b: wb }; push(wlm); } }
      push(_ultArc(T, scene, x, 1.4, z, { radius: 2.5, width: 0.85, arc: 2.2, bank: 0.8, color: 0xb08cff, spin: 4.8, rx: 0.4 }));
      push(_ultBeam(T, scene, x, 0.2, z, 10.0, 0.7, 0x6a2dff));
      try { V.createSparkBurst({ x: x, y: 1.3, z: z, scene: scene }, 0xd6b0ff, 22); } catch (e) {}
      break;
    }
    case 'blackknight': {
      /* 심연의 낙하 — 거대 보랏빛 볼륨 빔 + 어두운 검이 아크 3겹 + 파편 */
      push(_ultBeam(T, scene, x, 0.15, z, 12.0, 1.2, 0x6a1fe0));
      for (var b2 = 0; b2 < 3; b2++) push(_ultArc(T, scene, x, 1.0 + b2 * 0.6, z, { radius: 2.6 + b2 * 0.3, width: 0.95, arc: 2.2, bank: 0.85, color: b2 % 2 ? 0xd6b0ff : 0x7a2ae0, spin: (b2 % 2 ? -1 : 1) * (4.2 + b2), ry: b2 * 1.1, rx: b2 * 0.25 }));
      try { V.createSparkBurst({ x: x, y: 1.3, z: z, scene: scene }, 0xb08cff, 24); } catch (e) {}
      break;
    }
    case 'vampire': {
      /* 핏빛 월광 — 붉은 볼륨 빔 + 핏빛 아크 3겹 + 붉은 파편 */
      push(_ultBeam(T, scene, x, 0.15, z, 10.5, 1.0, 0xff2d3a));
      for (var v1 = 0; v1 < 3; v1++) push(_ultArc(T, scene, x, 1.0 + v1 * 0.5, z, { radius: 2.4 + v1 * 0.35, width: 0.85, arc: 2.3, bank: 0.82, color: v1 % 2 ? 0xff3b4e : 0xff9ec4, spin: (v1 % 2 ? -1 : 1) * (4.6 + v1), ry: v1 * 1.2, rx: v1 * 0.3 }));
      try { V.createSparkBurst({ x: x, y: 1.2, z: z, scene: scene }, 0xff5a6a, 22); } catch (e) {}
      break;
    }
    case 'druid': {
      /* 세계수의 분노 — 에메랄드 볼륨 빔 + 대지 아크 3겹 + 파편 */
      push(_ultBeam(T, scene, x, 0.15, z, 10.5, 1.05, 0x2fd67a));
      for (var d1 = 0; d1 < 3; d1++) push(_ultArc(T, scene, x, 0.9 + d1 * 0.55, z, { radius: 2.2 + d1 * 0.3, width: 0.8, arc: 2.2, bank: 0.8, color: d1 % 2 ? 0x7dff9a : 0x2fd67a, spin: (d1 % 2 ? -1 : 1) * (4.0 + d1), ry: d1 * 1.2, rx: d1 * 0.3 }));
      try { V.createSparkBurst({ x: x, y: 1.1, z: z, scene: scene }, 0x7dff9a, 22); } catch (e) {}
      break;
    }
    case 'cleric': {
      /* 대축복 — 황금 볼륨 빔 2겹 + 십자 + 아크 + 파편 */
      push(_ultBeam(T, scene, x, 0.15, z, 11.0, 1.1, 0xffc41a, { opK: 0.72 }));
      push(_ultBeam(T, scene, x, 0.15, z, 10.0, 0.5, white, { opK: 0.26 }));
      var cc = _ultCross(T, scene, x, 3.6, z + 0.2, 0xffe066, 0.85);
      if (cc) { cc.userData.v144Part.fullOpacityMats = true; push(cc); }
      push(_ultArc(T, scene, x, 1.2, z, { radius: 2.4, width: 0.8, arc: 2.3, bank: 0.8, color: 0xffe066, spin: 4.5 }));
      try { V.createSparkBurst({ x: x, y: 1.2, z: z, scene: scene }, 0xffe066, 22); } catch (e) {}
      break;
    }
    default: {
      push(_ultBeam(T, scene, x, 0.15, z, 10.0, 1.0, gold));
      push(_ultArc(T, scene, x, 1.2, z, { radius: 2.4, width: 0.8, arc: 2.2, bank: 0.8, color: gold, spin: 4.5 }));
      try { V.createSparkBurst({ x: x, y: 1.2, z: z, scene: scene }, gold, 20); } catch (e) {}
      break;
    }
  }
  /* v151(#66734): 이펙트 팩 총동원 — 클래스별 팔레트로 빛기둥 섬광·부유 룬·방사 스파크·유성/빛가루·3D 토러스 홀·방사 빛살을 다층으로 */
  try { var pack = _ultPack(T, scene, x, z, cls, col, o && o.life); for (var pk = 0; pk < pack.length; pk++) parts.push(pack[pk]); } catch (e) {}
  return parts;
}

/* ================================================================ v152(#66917) ULT 로우폴리 3D 메쉬 폭발 — LowPolyVFX 안전 연동 (없으면 null · 기존 연출 그대로)
   직업별 테마의 7각 프레넬 빛기둥(pillar) + 테마 폭발(burst: 파편·불티·연기·가시) + 지면 가시 링(spikes) */
function _ultLowPoly(scene, x, z, cls, col, ulife) {
  var LP = _lowPoly(); if (!LP || !scene) return null;
  var theme = _lpThemeOf(cls);
  var TH = (LP.THEMES && LP.THEMES[theme]) || null;
  var cols = (TH && TH.colors) || null;
  var life = Math.max(0.45, Math.min(1.15, _num(ulife, 1.12)));
  var c1 = (cols && cols[0] != null) ? cols[0] : (col != null ? col : 0xffd45e);
  var out = { theme: theme, pillar: 0, burst: 0, spikes: 0, grouped: true };
  try { LP.attach(scene); } catch (e) {}
  try {
    var p1 = LP.pillar({ x: x, y: 0.05, z: z }, { radius: 1.3, height: 7.2, life: life, color: c1, color2: 0xffffff, opacity: 0.82, segments: 7, spin: 0.6 });
    if (p1) out.pillar++;
  } catch (e) {}
  try {
    var b1 = LP.burst({ x: x, y: 0.15, z: z }, theme, { density: 1.25, size: 1.15, power: 1.15, life: Math.min(1.3, life + 0.15), groundY: 0 });
    if (b1) out.burst = b1.total | 0;
  } catch (e) {}
  try {
    out.spikes = LP.spikes({ x: x, y: 0, z: z }, { count: 8, radius: 2.6, height: 1.4, width: 1.1, life: 0.9, stagger: 0.16, colors: cols || [c1, 0xffffff], groundY: 0 }) | 0;
  } catch (e) {}
  V.plays.lowpoly = (V.plays.lowpoly || 0) + 1;
  _log('lowpoly');
  return out;
}
V._ultLowPoly = _ultLowPoly;

V.ultimate = function (scene, o) {
  o = o || {};
  var T = _THREE(); if (!scene || !T) return null;
  V._scene = scene;
  while (V.ults.length >= _capOf('ults')) { _disposeUlt(V.ults.shift()); }
  var parts = _buildUlt(T, scene, o);
  /* v152: LowPolyVFX 있으면 각진 3D 메쉬 폭발을 같이 쌓는다 (없으면 무해 no-op) */
  var lp = null;
  try { lp = _ultLowPoly(scene, o.x || 0, o.z || 0, o.cls || 'knight', o.color != null ? o.color : null, _num(o.life, 1.12)); } catch (e) {}
  /* v170(44508): ULT 연출도 레벨 비례 스케일 — 초반엔 절제, 성장할수록 웅장하게 */
  var _ulk = o.levelK != null ? _num(o.levelK, 1) : V.levelK(_heroLvNow());
  _ulk = Math.max(0.4, Math.min(1.25, _ulk));
  var rec = { kind: 'ultimate', cls: o.cls || 'knight', ko: o.ko || '', parts: parts, scene: scene, t: 0, life: _num(o.life, 1.12), x: o.x || 0, z: o.z || 0, seedT: 0, lowpoly: lp, scaleK: _ulk };
  V.ults.push(rec); V.plays.ult++; _log('ult');
  return rec;
};
function _disposeUlt(rec) {
  if (!rec) return;
  for (var i = 0; i < rec.parts.length; i++) {
    var p = rec.parts[i];
    try { if (p.parent) p.parent.remove(p); } catch (e) {}
    try { p.traverse && p.traverse(function (o) { if (o.geometry && o.geometry !== _shardGeoCache && !o.isSprite && !(o.geometry.userData && o.geometry.userData.ultShared)) { try { o.geometry.dispose(); } catch (e) {} } if (o.material) { try { o.material.dispose(); } catch (e) {} } }); } catch (e) {}
    /* v151: 스프라이트는 three 내부 공유 지오메트리를 쓰므로 geometry dispose 금지 — material 만 회수 */
    if (p.isSprite && p.material) { try { p.material.dispose(); } catch (e) {} }
  }
  rec.parts.length = 0;
}

/* ================================================================ 9) 무기 투사체 InstancedMesh 배치 — 실제 GLB 메시 지오메트리 그대로 인스턴싱 */
var _arcBatchVS = [
  'varying vec2 vUv;',
  'void main(){',
  '  vUv = uv;',
  '  #ifdef USE_INSTANCING',
  '    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '  #else',
  '    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '  #endif',
  '}'
].join('\n');
var _arcBatchFS = [
  'uniform vec3 uColor; uniform float uTime; uniform float uOpacity; varying vec2 vUv;',
  'void main(){',
  '  float edge = 1.0 - vUv.y;',
  '  float core = pow(max(edge, 0.0), 4.2);',
  '  float wob = 0.70 + 0.30 * sin(vUv.x * 18.0 - uTime * 26.0 + vUv.y * 6.0);',
  '  float tip = smoothstep(0.0, 0.16, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));',
  '  float a = (0.10 + 0.72 * pow(max(edge, 0.0), 1.35)) * wob * tip * uOpacity;',
  '  vec3 col = mix(uColor * 1.35, vec3(1.0), core * 0.5);',
  '  if (a < 0.01) discard;',
  '  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));',
  '}'
].join('\n');

function _collectTemplateMeshes(T, tpl) {
  var out = [];
  if (!tpl) return out;
  try { tpl.updateMatrixWorld(true); } catch (e) {}
  var rootInv = new T.Matrix4();
  try { rootInv.copy(tpl.matrixWorld).invert(); } catch (e) { rootInv.identity(); }
  tpl.traverse(function (o) {
    if (!o || o.isSprite || !o.isMesh || !o.geometry) return;
    if (o.geometry.type === 'SpriteMaterial') return;
    var mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!mat) return;
    var local = new T.Matrix4();
    try { local.multiplyMatrices(rootInv, o.matrixWorld); } catch (e) { local.copy(o.matrix); }
    out.push({ geo: o.geometry, mat: mat, local: local });
  });
  return out;
}
function _makeIM(T, geo, mat, cap, order) {
  var im = new T.InstancedMesh(geo, mat, cap);
  im.frustumCulled = false; im.renderOrder = order || 5; im.count = 0; im.visible = false; im.name = 'CPL_V144_Batch';
  var off = new T.Matrix4().makeTranslation(0, -80, 0);
  for (var i = 0; i < cap; i++) im.setMatrixAt(i, off);
  try { im.instanceMatrix.needsUpdate = true; } catch (e) {}
  return im;
}

function _newBatch(key, cap) {
  var T = _THREE(); if (!T) return null;
  var canon = _canonKey(key);
  var meta = V.WEAPON_META[canon] || V.WEAPON_META.dagger;
  var mode = meta.mode || 'model';
  var b = {
    key: canon, mode: mode, cap: cap || 128, count: 0, layers: [], scene: null, usingTemplate: false,
    t24: -1, _t: 0, lightning: null, rebuild: null,
    begin: function (t) { this.count = 0; this._t = +t || 0; if (this.mode === 'beam') { for (var i = 0; i < this.layers.length; i++) { var L = this.layers[i]; if (L.role === 'coil' && L.local) L.local.makeRotationZ(this._t * 11); if (L.mesh && L.mesh.material && L.mesh.material.uniforms && L.mesh.material.uniforms.uTime) L.mesh.material.uniforms.uTime.value = this._t; } } },
    push: function (m4) {
      if (this.count >= this.cap) return false;
      if (!_mT) _mT = new T.Matrix4();
      var idx = this.count++;
      for (var k = 0; k < this.layers.length; k++) {
        var L = this.layers[k];
        if (L.local) _mT.multiplyMatrices(m4, L.local); else _mT.copy(m4);
        L.mesh.setMatrixAt(idx, _mT);
      }
      return true;
    },
    commit: function (t) {
      var i, L; this._t = +t || 0;
      for (i = 0; i < this.layers.length; i++) {
        L = this.layers[i];
        if (!L.mesh) continue;
        if (L.mesh.count !== this.count) L.mesh.count = this.count;
        L.mesh.visible = this.count > 0;
        if (this.count > 0) L.mesh.instanceMatrix.needsUpdate = true;
        if (L.mesh.material && L.mesh.material.uniforms) {
          if (L.mesh.material.uniforms.uTime) L.mesh.material.uniforms.uTime.value = this._t;
          if (L.mesh.material.uniforms.uOpacity && L.baseOpacity != null) L.mesh.material.uniforms.uOpacity.value = L.baseOpacity * (0.82 + 0.18 * Math.sin(this._t * 22 + i));
        }
      }
      if (this.mode === 'lightning' && this.lightning) {
        var tick = Math.floor(this._t * 24);
        if (tick !== this.t24) { this.t24 = tick; this.lightning.rebuild(((tick * 131 + 17) % 9973) + 7); }
      }
    }
  };
  _buildBatchLayers(b, T, canon, meta);
  b.rebuild = function () { _buildBatchLayers(b, T, canon, meta); };
  V.plays.batch++; _log('proj');
  return b;
}
var _mT = null;

function _buildBatchLayers(b, T, canon, meta) {
  /* 기존 레이어 제거 */
  for (var i = 0; i < b.layers.length; i++) {
    var ol = b.layers[i];
    try { if (ol.mesh && ol.mesh.parent) ol.mesh.parent.remove(ol.mesh); } catch (e) {}
    try { if (ol.ownedGeo && ol.mesh.geometry) ol.mesh.geometry.dispose(); } catch (e) {}
  }
  b.layers = [];
  var cap = b.cap;
  if (b.mode === 'lightning') {
    var segs = 9;
    var pos = new Float32Array((segs + 1) * 6), uv = new Float32Array((segs + 1) * 4);
    var idx = [];
    for (var s0 = 0; s0 < segs; s0++) { var a0 = s0 * 2; idx.push(a0, a0 + 2, a0 + 1, a0 + 1, a0 + 2, a0 + 3); }
    var lopts = { segs: segs, width: 0.34, amp: 0.22 };
    _lightningPoints({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, lopts, 13, pos, uv);
    var lgeo = new T.BufferGeometry();
    lgeo.setAttribute('position', new T.BufferAttribute(pos, 3));
    lgeo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    lgeo.setIndex(idx);
    lgeo.computeBoundingSphere();
    var lmat = new T.ShaderMaterial({
      uniforms: { uColor: { value: new T.Color(meta.color != null ? meta.color : 0xffe84a) }, uOpacity: { value: 1 } },
      vertexShader: _ltVS, fragmentShader: _ltFS, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false
    });
    var lim = _makeIM(T, lgeo, lmat, cap, 7);
    b.scene && b.scene.add(lim);
    b.layers.push({ mesh: lim, role: 'lightning', local: null, baseOpacity: 1 });
    b.lightning = { geo: lgeo, pos: pos, uv: uv, opts: lopts, rebuild: function (seed) { _lightningPoints({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, lopts, seed, pos, uv); lgeo.attributes.position.needsUpdate = true; lgeo.computeBoundingSphere(); } };
    return;
  }
  if (b.mode === 'beam') {
    var col = meta.beamColor != null ? meta.beamColor : (meta.color != null ? meta.color : 0x8a3cff);
    for (var bi = 0; bi < BEAM_LAYERS.length; bi++) {
      var BL = BEAM_LAYERS[bi];
      var bg = _beamGeo(T, BL.r);
      var bm = _beamMat(T, col, { op: BL.op, rim: BL.rim, white: BL.white, flow: BL.flow, mul: BL.mul, normal: !!BL.normal });
      var bim = _makeIM(T, bg, bm, cap, BL.order);
      b.scene && b.scene.add(bim);
      b.layers.push({ mesh: bim, role: BL.name, local: new T.Matrix4(), baseOpacity: BL.op, ownedGeo: false });
    }
    var cg = _coilGeo(T);
    var cm = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
    try { cm.color.lerp(new T.Color(0xffffff), 0.35); } catch (e) {}
    var cim = _makeIM(T, cg, cm, cap, 7);
    b.scene && b.scene.add(cim);
    b.layers.push({ mesh: cim, role: 'coil', local: new T.Matrix4(), baseOpacity: 0.85, ownedGeo: false });
    return;
  }
  /* mode 'model' — 등록된 3D 무기 GLB/형태 템플릿(없으면 3D 폴백) 메시를 그대로 InstancedMesh 레이어로 */
  var tpl = V.templates[canon];
  b.usingTemplate = !!tpl;
  var meshes = _collectTemplateMeshes(T, tpl || _fallbackWeapon(canon));
  for (var mi = 0; mi < meshes.length && mi < 10; mi++) {
    var mm = meshes[mi];
    var im = _makeIM(T, mm.geo, mm.mat, cap, 5);
    b.scene && b.scene.add(im);
    b.layers.push({ mesh: im, role: 'mesh', local: mm.local, baseOpacity: null });
  }
  /* 리본 꼬리 (가벼운 3D 스트립 · 십자 2겹 · 좁고 길게 — 과노출 0) */
  var trailGeo = _buildTrailGeo(T, 1, 0.42);
  var trailMat = _trailMat(T, meta.trail != null ? meta.trail : meta.color);
  trailMat.opacity = 0.82;
  var tim = _makeIM(T, trailGeo, trailMat, cap, 4);
  b.scene && b.scene.add(tim);
  var tlocal = new T.Matrix4().makeScale(1, 1, meta.trailLen != null ? meta.trailLen : 1.75);
  b.layers.push({ mesh: tim, role: 'trail', local: tlocal, baseOpacity: null });
  /* 화염 대검 — 3D 테이퍼드·뱅크드 화염 아크 리본 레이어 */
  if (meta.arc) {
    var ageo = _buildArcGeo(T, { radius: 0.82, width: 0.40, arc: 2.15, bank: 0.86, segments: 14, twist: 0.45 });
    var amat = new T.ShaderMaterial({
      uniforms: { uColor: { value: new T.Color(meta.color != null ? meta.color : 0xff7a2a) }, uTime: { value: 0 }, uOpacity: { value: 1 } },
      vertexShader: _arcBatchVS, fragmentShader: _arcBatchFS, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false
    });
    var aim = _makeIM(T, ageo, amat, cap, 6);
    b.scene && b.scene.add(aim);
    b.layers.push({ mesh: aim, role: 'arc', local: new T.Matrix4().makeTranslation(0, 0, -0.08), baseOpacity: 1, ownedGeo: true });
  }
}

function _attachBatch(b, scene) {
  if (!scene) return;
  b.scene = scene;
  for (var i = 0; i < b.layers.length; i++) {
    var m = b.layers[i].mesh;
    if (m && m.parent !== scene) scene.add(m);
  }
}

V.getWeaponBatch = function (key, cap, scene) {
  var T = _THREE(); if (!T) return null;
  var canon = _canonKey(key);
  var b = V.batches[canon];
  if (!b) { b = _newBatch(canon, cap || 128); V.batches[canon] = b; }
  if (scene && b.scene !== scene) _attachBatch(b, scene);
  if (scene) V._scene = scene;
  return b;
};
V.setScene = function (scene) { if (scene) V._scene = scene; };

/* ================================================================ 10) update(dt) — 충격파·낙뢰·파편·궁극기 */
var _qT = null, _eT = null;
function _fadeEnv(u, inK, outK) {
  if (u < inK) return u / Math.max(1e-4, inK);
  if (u > 1 - outK) return Math.max(0, (1 - u) / Math.max(1e-4, outK));
  return 1;
}
V.update = function (dt) {
  dt = +dt || 0; if (!(dt > 0)) return; if (dt > 0.1) dt = 0.1;
  var i, j;
  /* v152: LowPolyVFX 프레임 진행(단일 틱 소유자) — v143 tick 이 필드·던전 모두에서 V144VFX.update 를 매 프레임 호출한다 */
  try { var LPu = _lowPoly(); if (LPu) LPu.update(dt); } catch (e) {}
  /* 충격파 아크 — 바깥으로 확장 + 페이드 · 회전 */
  for (i = V.shocks.length - 1; i >= 0; i--) {
    var sh = V.shocks[i]; sh.t += dt;
    var u = Math.min(1, sh.t / sh.life);
    var e = 1 - Math.pow(1 - u, 2.2);
    var sc = (sh.r0 + (sh.r1 - sh.r0) * e) / 1.0;
    var op = sh.op * Math.pow(1 - u, 1.15);
    for (j = 0; j < sh.parts.length; j++) {
      var pt = sh.parts[j];
      pt.mesh.scale.set(sc, sc, sc);
      pt.mesh.rotation.y += dt * pt.spin;
      try { pt.mat.uniforms.uOpacity.value = op; pt.mat.uniforms.uHead.value = 1; } catch (err) {}
    }
    if (u >= 1) {
      for (j = 0; j < sh.parts.length; j++) { try { if (sh.parts[j].mesh.parent) sh.parts[j].mesh.parent.remove(sh.parts[j].mesh); sh.parts[j].geo.dispose(); sh.parts[j].mat.dispose(); } catch (err) {} }
      V.shocks.splice(i, 1);
    }
  }
  /* 낙뢰 스트립 — 24fps 재지터 + 점멸 */
  for (i = V.strikes.length - 1; i >= 0; i--) {
    var st = V.strikes[i]; st.t += dt;
    var su = st.t / st.life;
    var tick = Math.floor(st.t * 24);
    if (tick !== st.tick) {
      st.tick = tick;
      try { st.mesh.userData.rebuild(st.a, st.b, st.seed0 + tick * 37); } catch (err) {}
    }
    var sop = su < 0.12 ? (0.5 + 0.5 * Math.sin((su / 0.12) * Math.PI)) : su < 0.3 ? 0.12 : Math.max(0, 1 - (su - 0.3) / 0.7);
    try { st.mat.uniforms.uOpacity.value = sop; } catch (err) {}
    if (su >= 1) { try { if (st.mesh.parent) st.mesh.parent.remove(st.mesh); st.geo.dispose(); st.mat.dispose(); } catch (err) {} V.strikes.splice(i, 1); }
  }
  /* 사면체 파편 — 탄도 + 중력 + 회전 + 축소 */
  for (i = V.shards.length - 1; i >= 0; i--) {
    var s = V.shards[i]; s.t += dt;
    var qu = s.t / s.max;
    if (qu >= 1) { _shardRelease(s); V.shards.splice(i, 1); continue; }
    s.vy -= s.grav * dt;
    var px = s.mesh.position.x + s.vx * dt, py = s.mesh.position.y + s.vy * dt, pz = s.mesh.position.z + s.vz * dt;
    if (py < 0.05) { py = 0.05; s.vy = -s.vy * 0.35; }
    s.mesh.position.set(px, py, pz);
    s.mesh.rotation.x += dt * s.vr; s.mesh.rotation.y += dt * s.vr * 0.8;
    var ss = Math.max(0.01, s.size * (1 - qu * 0.8));
    s.mesh.scale.set(ss * 0.9, ss * 1.25, ss * 0.9);
  }
  /* 궁극기 — 1.12s 페이드 인/아웃 + 회전 + 24fps 번개 재지터 */
  for (i = V.ults.length - 1; i >= 0; i--) {
    var ul = V.ults[i]; ul.t += dt;
    var uu = Math.min(1, ul.t / ul.life);
    var env = _fadeEnv(uu, 0.10, 0.26);
    var grow = 0.82 + 0.18 * (1 - Math.pow(1 - Math.min(1, ul.t / 0.22), 3));
    var _ulk = ul.scaleK != null ? ul.scaleK : 1;   /* v170: 레벨 비례 ULT 스케일 */
    for (j = 0; j < ul.parts.length; j++) {
      var p = ul.parts[j];
      var info = p.userData && p.userData.v144Part;
      if (!info) continue;
      if (info.role === 'beam') {
        var bs = info.baseScale;
        var opK = info.opK != null ? info.opK : 0.72;
        p.scale.set(bs[0] * (0.8 + 0.2 * env) * _ulk, bs[0] * (0.8 + 0.2 * env) * _ulk, bs[2] * grow * _ulk);
        for (var ci = 0; ci < p.children.length; ci++) {
          var ch = p.children[ci];
          if (ch.material && ch.material.uniforms) {
            if (ch.material.uniforms.uTime) ch.material.uniforms.uTime.value = ul.t;
            if (ch.material.uniforms.uOpacity) {
              var bop = ch.name === 'halo' ? 0.30 : ch.name === 'sheath' ? 0.62 : 0.86;
              ch.material.uniforms.uOpacity.value = bop * opK * env * (0.86 + 0.14 * Math.sin(ul.t * 20 + ci));
            }
          } else if (ch.material) {
            ch.material.opacity = 0.8 * opK * env;
            if (ch.name === 'coil') ch.rotation.z = ul.t * 8;
          }
        }
      } else if (info.role === 'arc') {
        p.rotation.y += dt * (info.spin || 0);
        if (info.bob) p.position.y += Math.sin(ul.t * 4 + j) * dt * info.bob;
        try { p.material.uniforms.uOpacity.value = env * (info.baseOpacity || 0.95) * (0.8 + 0.2 * Math.sin(ul.t * 16 + j * 1.7)); } catch (e) {}
        try { p.material.uniforms.uHead.value = 1; } catch (e) {}
        p.scale.setScalar((0.7 + 0.45 * grow) * _ulk);
      } else if (info.role === 'cross') {
        p.rotation.y = ul.t * (info.spinY || 1.4);
        p.scale.setScalar((info.baseScale || 1.6) * grow * (1 + 0.05 * Math.sin(ul.t * 16)) * _ulk);
        if (info.mats) for (var mi = 0; mi < info.mats.length; mi++) {
          var baseOp = mi === 0 ? 0.85 : mi === 1 ? 0.95 : 0.22;
          info.mats[mi].opacity = baseOp * Math.min(1, env * 1.25);
        }
      } else if (info.role === 'lightning') {
        var tick2 = Math.floor(ul.t * 24);
        if (tick2 !== ul.seedT) {
          ul.seedT = tick2;
          try { p.userData.rebuild(info.a, info.b, 300 + ((tick2 * 97 + j * 31) % 997)); } catch (e) {}
        }
        try { p.material.uniforms.uOpacity.value = env * (0.72 + 0.28 * Math.sin(ul.t * 46)); } catch (e) {}
      } else if (info.role === 'orb3d') {
        /* v168: 3D 오브 — 스프라이트와 같은 지연/궤도/낙하/방사/상승 운동을 메시 스케일로 */
        var ob0 = info.delay || 0, ot = ul.t - ob0;
        var olife = info.life != null ? info.life : Math.max(0.12, ul.life - ob0);
        var ou = ot <= 0 ? 0 : Math.min(1, ot / olife);
        var oenv = ot <= 0 ? 0 : _fadeEnv(ou, 0.08, 0.35);
        p.visible = ot > 0;
        if (ot <= 0) continue;
        if (info.fall) { var ofl = info.fall; p.position.set(ul.x + ofl.ox, ofl.yTop + (ofl.yBot - ofl.yTop) * (ou * ou), ul.z + ofl.oz); }
        else if (info.orbit) { var oob = info.orbit, ooa = oob.phase + oob.w * ul.t; p.position.set(ul.x + Math.cos(ooa) * oob.r, oob.y0 + (oob.y1 - oob.y0) * ou, ul.z + Math.sin(ooa) * oob.r); }
        else if (info.radial) { var orb = info.radial, orr = orb.r0 + (orb.r1 - orb.r0) * (1 - Math.pow(1 - ou, 2.4)); p.position.set(ul.x + Math.cos(orb.ang) * orr, info.y != null ? info.y : 1.1, ul.z + Math.sin(orb.ang) * orr); }
        else if (info.rise) { p.position.y += info.rise * dt; }
        if (info.spin) p.rotation.y += info.spin * dt;
        var osc = (info.baseSize || 0.4) * (1 + (info.grow || 0) * ou);
        if (info.shrink) osc *= Math.max(0.12, 1 - info.shrink * ou);
        p.scale.set(osc * _ulk, osc * 1.15 * _ulk, osc * _ulk);
        if (p.material) p.material.opacity = Math.max(0, Math.min(0.55, (info.baseOpacity || 0.45) * oenv * (0.82 + 0.18 * Math.sin(ul.t * 22 + j * 1.9))));
      } else if (info.role === 'sprite') {
        /* v151(#66734): 이펙트 팩 스프라이트 — 텍스처 지연 로드·페이드·궤도/낙하/상승/방사 운동 */
        if (info.waitTex && p.material && !p.material.map) {
          var tx = V.tex(info.tex);
          if (tx) { p.material.map = tx; info.waitTex = false; p.material.needsUpdate = true; }
        }
        var st0 = info.delay || 0;
        var pt = ul.t - st0;
        var plife = info.life != null ? info.life : Math.max(0.12, ul.life - st0);
        var pu = pt <= 0 ? 0 : Math.min(1, pt / plife);
        /* 지연 스프라이트는 visible 은 그대로 두고 불투명도만 0 (테스트·문서 visible 검사와 호환) */
        var denv = pt <= 0 ? 0 : _fadeEnv(pu, 0.08, 0.35);
        if (!info.waitTex && p.material) p.material.opacity = Math.max(0, Math.min(1, info.baseOpacity * env * denv * (0.82 + 0.18 * Math.sin(ul.t * 22 + j * 1.9))));
        if (pt <= 0) continue;
        if (info.fall) {
          var fl = info.fall;
          p.position.set(ul.x + fl.ox + Math.sin(ul.t * 30 + j) * 0.05 * (1 - pu), fl.yTop + (fl.yBot - fl.yTop) * (pu * pu), ul.z + fl.oz);
        } else if (info.orbit) {
          var ob = info.orbit, oa = ob.phase + ob.w * ul.t;
          p.position.set(ul.x + Math.cos(oa) * ob.r, ob.y0 + (ob.y1 - ob.y0) * pu, ul.z + Math.sin(oa) * ob.r);
        } else if (info.radial) {
          var rb = info.radial, rr = rb.r0 + (rb.r1 - rb.r0) * (1 - Math.pow(1 - pu, 2.4));
          p.position.set(ul.x + Math.cos(rb.ang) * rr, info.y != null ? info.y : 1.1, ul.z + Math.sin(rb.ang) * rr);
        } else if (info.rise) {
          p.position.y += info.rise * dt;
        }
        if (info.spin && p.material) p.material.rotation += info.spin * dt;
        var sc = info.baseSize * (1 + (info.grow || 0) * pu);
        if (info.shrink) sc *= Math.max(0.12, 1 - info.shrink * pu);
        p.scale.set(sc * _ulk, sc * _ulk, 1);
      } else if (info.role === 'torus') {
        /* v151: 3D 토러스 홀 — 회전·확장·페이드 (평면 링 아님) */
        p.rotation.x = (info.rx || 0) + ul.t * (info.spinX || 0);
        p.rotation.y = (info.ry || 0) + ul.t * (info.spinY || 0);
        p.rotation.z = (info.rz || 0) + ul.t * (info.spinZ || 0);
        var ts = (info.baseScale || 1) * (0.55 + 0.45 * grow) * (1 + 0.05 * Math.sin(ul.t * 18 + j));
        p.scale.set(ts * _ulk, ts * _ulk, ts * _ulk);
        if (p.material) p.material.opacity = (info.baseOpacity != null ? info.baseOpacity : 0.78) * env;
      } else if (info.role === 'ray') {
        /* v151: 방사형 3D 빛살 그룹 — 회전 + 페이드 */
        p.rotation.y = ul.t * (info.spinY || 0.9);
        var rs = (info.baseScale || 1) * (0.6 + 0.4 * grow);
        p.scale.set(rs * _ulk, 1, rs * _ulk);
        for (var rj = 0; rj < p.children.length; rj++) { var rc = p.children[rj]; if (rc.material) rc.material.opacity = (info.baseOpacity != null ? info.baseOpacity : 0.55) * env; }
      }
    }
    if (uu >= 1) { _disposeUlt(ul); V.ults.splice(i, 1); }
  }
};

V.clear = function (scene) {
  var i;
  for (i = V.shocks.length - 1; i >= 0; i--) if (!scene || V.shocks[i].scene === scene) {
    var sh = V.shocks[i];
    for (var j = 0; j < sh.parts.length; j++) { try { if (sh.parts[j].mesh.parent) sh.parts[j].mesh.parent.remove(sh.parts[j].mesh); sh.parts[j].geo.dispose(); sh.parts[j].mat.dispose(); } catch (e) {} }
    V.shocks.splice(i, 1);
  }
  for (i = V.strikes.length - 1; i >= 0; i--) if (!scene || V.strikes[i].scene === scene) {
    var st = V.strikes[i]; try { if (st.mesh.parent) st.mesh.parent.remove(st.mesh); st.geo.dispose(); st.mat.dispose(); } catch (e) {}
    V.strikes.splice(i, 1);
  }
  for (i = V.shards.length - 1; i >= 0; i--) if (!scene || V.shards[i].scene === scene) { _shardRelease(V.shards[i]); V.shards.splice(i, 1); }
  for (i = V.ults.length - 1; i >= 0; i--) if (!scene || V.ults[i].scene === scene) { _disposeUlt(V.ults[i]); V.ults.splice(i, 1); }
  for (var kk in V.batches) { var b = V.batches[kk]; if (b && (!scene || b.scene === scene)) { b.count = 0; for (var li = 0; li < b.layers.length; li++) { var m = b.layers[li].mesh; if (m) { m.count = 0; m.visible = false; } } } }
  /* v152: LowPolyVFX 풀도 함께 회수 (다른 씬이면 엔진이 스스로 skip) */
  try { var LPc = _lowPoly(); if (LPc && typeof LPc.clear === 'function') LPc.clear(scene); } catch (e) {}
};

V.stats = function () {
  var batches = {};
  for (var k in V.batches) {
    var b = V.batches[k];
    var gtypes = [];
    for (var i = 0; i < b.layers.length; i++) { var g = b.layers[i].mesh && b.layers[i].mesh.geometry; gtypes.push(g ? g.type : 'none'); }
    batches[k] = { mode: b.mode, cap: b.cap, count: b.count, layers: b.layers.length, usingTemplate: !!b.usingTemplate, geom: gtypes };
  }
  var vShells = 0;
  for (var q = 0; q < V.ults.length; q++) vShells += V.ults[q].parts.length;
  return {
    version: 144, shocks: V.shocks.length, strikes: V.strikes.length, shards: V.shards.length, ults: V.ults.length, ultParts: vShells,
    templates: Object.keys(V.templates), templateSrc: JSON.parse(JSON.stringify(V.templateSrc)),
    batches: batches, plays: JSON.parse(JSON.stringify(V.plays)),
    lowpoly: { plays: V.plays.lowpoly || 0, themeMap: JSON.parse(JSON.stringify(ULT_LP_THEME)) },
    recent: { arc: _recent('arc'), lightning: _recent('lightning'), beam: _recent('beam'), shock: _recent('shock'), spark: _recent('spark'), ult: _recent('ult') }
  };
};

/* 테스트·검증용 내부 훅 */
V._buildArcGeo = _buildArcGeo;
V._fallbackWeapon = _fallbackWeapon;
V._lightningPoints = _lightningPoints;
V._canonKey = _canonKey;
V._ultPack = _ultPack;
/* v151: 웹p 전용 Kenney 텍스처 선로드 (브라우저만 · 로드 전 ULT 가 나와도 스프라이트가 로드 후 표시된다) */
try { if (typeof document !== 'undefined' && typeof setTimeout === 'function') setTimeout(function () { for (var ti = 0; ti < _V144_TEX_ALL.length; ti++) V.tex(_V144_TEX_ALL[ti]); }, 1400); } catch (e) {}

})(window.CPL);

;

/* ─── [4/14] petland-v148-ult-cinema.js ─── */
/* 🐾 큐브 펫 랜드 ?v=174 — 병렬 2: 특수기술(ULT) 3단계 시네마틱 연출 + 상단 HP/MP 바 정렬 보조
   ────────────────────────────────────────────────────────────────────────────────
   승철님 실기기 피드백(#65734): "특수기술 너무 빨리 끝나고 무슨 행동도 없이 십자가 나오고 땡 —
   다른 게임 참고좀 해서 멋지게 나오게해"
   → 실제 액션 RPG 궁극기 문법(원신·디아블로 이모탈·가디언 테일즈)의 3단계 타임라인으로 전면 개편.

   ① 전조·기 모으기 (Anticipation 0.38s)
      · 웅크림(스쿼시) → 공중 도약(+1.8~2.4m · 12직업별 높이) + 무기 치켜듦(Spellcast_Raise)
      · 발밑에서 몸으로 수렴하는 3D 에너지 입자 18개 + charge_aura 수렴 오라 + 짧은 차징 사운드
      · 카메라 살짝 줌인(camDist -12% · FOV -7° 천천히 당김)
   ② 폭발·내려찍기 (Impact 0.15s + 히트스탑 0.08s)
      · 빠른 낙하 내려찍기 + 3D 수직 참격 아크 리본 2~3장(무기 잔상 · 평면 2D 링 0)
      · CPL.V144VFX.ultimate 12직업 True-3D(3겹 볼륨 빛기둥 · 입체 십자 · 24fps 낙뢰 · 아크 · 사면체 파편)
      · 3D 아크 충격파(CPL.V144VFX.shockwave) + 화염·황금 파편 + 적 피격 플래시·넉백(2·3차 파동을 임팩트 프레임에)
      · trauma² pitch/yaw 카메라 쉐이크(Roll 절대 0 · trauma 1→0 선형 감쇠 0.62s · 진폭 = trauma²×0.030rad)
      · 묵직한 타격 사운드(hit + thud) · 화면 시네마틱 임팩트 펄스
   ③ 착지·여운 (Recovery Hold 0.65s · 총 1.26s — 1.1~1.35s 규격)
      · 착지 멋짐 포즈 홀드(클래스별 Block / Spellcast_Raise / Cheer · clamp 정지) + 착지 스쿼시 스프링
      · 3D 빛기둥·십자·낙뢰·불티가 서서히 흩어지며 페이드아웃(0.62 / 0.78 / 0.92s 불티 3파)
      · 카메라 camDist 0.53→0.93s 부드럽게 원복 · FOV·쉐이크 감쇠 · 0.95s 시네마틱 바·이름 오프

   CPL.V148ULT API
     TIMELINE · CLS_CFG · begin(o) · update(dt) · poseAt(t, jumpH, reduced) · shakeAt(rec) · fovK(t) · phaseAt(t) · status() · cancel()
   ──────────────────────────────────────────────────────────────────────────────── */
window.CPL = window.CPL || {};
(function (D) {
  'use strict';
  var W = D.W || (D.W = {});
  var U = D.V148ULT = D.V148ULT || {};
  U.version = 148;

  /* ================================================================ 0) 3단계 타임라인 (초) */
  var TL = U.TIMELINE = {
    windupCrouch: 0.12,      /* 웅크림(스쿼시) */
    anticipation: 0.38,      /* ① 전조·기 모으기 전체 */
    impact: 0.15,            /* ② 폭발·내려찍기 */
    hitstop: 0.08,           /* ② 히트스탑(월드 dt 정지 + 착지 포즈 고정) */
    recovery: 0.65,          /* ③ 착지·여운 홀드 */
    total: 1.26,             /* 0.38 + 0.15 + 0.08 + 0.65 */
    windupMotionAt: 0.12,    /* 도약 시작·무기 치켜듦 모션 전환 */
    impactAt: 0.38,          /* 내려찍기 폭발 프레임 */
    landAt: 0.53,            /* 착지 포즈 홀드 시작(= impact 종료) */
    hitstopEndAt: 0.61,      /* 히트스탑 해제(landAt + hitstop) */
    zoomBackStart: 0.53,     /* 카메라 원복 시작 */
    zoomBackEnd: 0.93,       /* 카메라 원복 완료(1.0s 틱 검증과 호환) */
    overlayOffAt: 0.95,      /* 시네마틱 바·이름 오프(v143 ultOverlay 와 동기) */
    zoomIn: 0.88,            /* camDist -12% */
    fovKick: 7,              /* FOV 추가 당김(도) */
    shakeMax: 0.030,         /* trauma=1 일 때 최대 회전 진폭(rad ≈ 1.7°) */
    shakeDur: 0.62,          /* trauma 1→0 선형 감쇠 시간 */
    jumpMin: 1.8, jumpMax: 2.4
  };

  /* 12직업 — 도약 높이(1.8~2.4m) · 착지 포즈 클립 · 대표 강조색 */
  var CLS_CFG = U.CLS_CFG = {
    knight:      { jump: 2.2, pose: 'Block',           accent: 0xffd23a, title: '성십자 심판' },
    paladin:     { jump: 2.2, pose: 'Block',           accent: 0xffe066, title: '천상의 심판' },
    barbarian:   { jump: 2.4, pose: 'Cheer',           accent: 0xff6a2a, title: '폭풍 회오리' },
    mage:        { jump: 1.9, pose: 'Spellcast_Raise', accent: 0x9a6bff, title: '별의 심판' },
    rogue:       { jump: 2.0, pose: 'Block',           accent: 0xbfe4ff, title: '천 개의 칼날' },
    ranger:      { jump: 1.8, pose: 'Spellcast_Raise', accent: 0x3fb8ff, title: '화살 비' },
    ninja:       { jump: 2.3, pose: 'Block',           accent: 0xffb020, title: '연옥 폭풍' },
    witch:       { jump: 1.9, pose: 'Spellcast_Raise', accent: 0xb08cff, title: '별의 노래' },
    blackknight: { jump: 2.3, pose: 'Block',           accent: 0x8a4bff, title: '심연의 낙하' },
    vampire:     { jump: 2.1, pose: 'Cheer',           accent: 0xff3b4e, title: '핏빛 월광' },
    druid:       { jump: 1.8, pose: 'Spellcast_Raise', accent: 0x2fd67a, title: '세계수의 분노' },
    cleric:      { jump: 1.8, pose: 'Spellcast_Raise', accent: 0xffe066, title: '대축복' }
  };
  var RAISE_CLIP = 'Spellcast_Raise';

  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, u) { return a + (b - a) * u; };
  var smooth = function (u) { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

  /* ================================================================ 1) 순수 타임라인 함수 (테스트 가능) */
  U.phaseAt = function (t) {
    t = +t || 0;
    if (t < TL.impactAt) return 'anticipation';
    if (t < TL.landAt) return 'impact';
    if (t < TL.hitstopEndAt) return 'hitstop';
    if (t < TL.total) return 'recovery';
    return 'done';
  };

  /* 캐릭터 3D 포즈 — lift(m) · sx/sy 스쿼시&스트레치 · lean(rad, rotation.x 가산) */
  U.poseAt = function (t, jumpH, reduced) {
    t = +t || 0;
    var jh = jumpH == null ? 2.2 : +jumpH;
    var rk = reduced ? 0.35 : 1;
    if (t < TL.windupCrouch) {
      var c = smooth(t / TL.windupCrouch);
      return { lift: 0, sx: 1 + 0.14 * c * rk, sy: 1 - 0.26 * c * rk, lean: 0.08 * c * rk };
    }
    if (t < TL.impactAt) {
      var u = (t - TL.windupCrouch) / (TL.impactAt - TL.windupCrouch);
      var e = 1 - Math.pow(1 - u, 3);
      return { lift: jh * e * rk, sx: 1.14 - 0.20 * e * rk, sy: 0.74 + 0.34 * e * rk, lean: -0.20 * e * rk };
    }
    if (t < TL.landAt) {
      var v = (t - TL.impactAt) / TL.impact;
      var f = v * v;
      return { lift: jh * (1 - f) * rk, sx: 0.94 + 0.06 * v * rk, sy: 1.08 - 0.08 * v * rk, lean: (-0.20 + 0.55 * v) * rk };
    }
    var r = clamp((t - TL.landAt) / 0.24, 0, 1);
    var k = (1 - r) * (1 - r);
    return { lift: 0, sx: 1 + 0.20 * k * rk, sy: 1 - 0.30 * k * rk, lean: 0.35 * k * rk };
  };

  /* trauma² pitch/yaw 쉐이크 — Roll(e.z) 은 절대 건드리지 않는다 */
  U.shakeAt = function (rec) {
    var tr = rec ? (+rec.trauma || 0) : 0;
    var t = rec ? (+rec.t || 0) : 0;
    var amp = tr * tr * TL.shakeMax * (rec && rec.reduced ? 0 : 1);
    var yaw = amp * (Math.sin(t * 63.0) * 0.62 + Math.sin(t * 97.3 + 1.7) * 0.38);
    var pitch = amp * 0.78 * (Math.cos(t * 71.0 + 0.4) * 0.62 + Math.sin(t * 113.1 + 0.9) * 0.38);
    return { yaw: yaw, pitch: pitch, roll: 0, amp: amp, trauma: tr };
  };

  /* FOV 당김 곡선 0..1 (전조에 1까지, 착지 후 0.5s 에 걸쳐 원복) */
  U.fovK = function (t) {
    t = +t || 0;
    if (t < TL.impactAt) return smooth(t / TL.impactAt);
    if (t < TL.landAt) return 1;
    var v = clamp((t - TL.landAt) / 0.5, 0, 1);
    return 1 - smooth(v);
  };

  function baseFov() {
    try { var asp = (window.innerWidth || 390) / (window.innerHeight || 844); return asp < 0.85 ? 65 : 62; } catch (e) { return 65; }
  }
  U.baseFov = baseFov;

  /* ================================================================ 2) 오버레이 · 효과 헬퍼 */
  function overlayEl() { try { return document.getElementById('v143UltFx'); } catch (e) { return null; } }
  function setOverlayClass(c, on) { var el = overlayEl(); if (!el || !el.classList) return; try { if (on) el.classList.add(c); else el.classList.remove(c); } catch (e) {} }
  function clearOverlay() {
    var el = overlayEl(); if (!el || !el.classList) return;
    try { el.classList.remove('on'); el.classList.remove('v148-cine'); el.classList.remove('v148-impact'); el.classList.remove('v148-recovery'); } catch (e) {}
  }
  function sfx(name, a, b, c, d) {
    try { var S = window.GameAudio || {}; if (typeof S[name] === 'function') return S[name](a, b, c, d, ''); } catch (e) {}
    return undefined;
  }

  /* ================================================================ v152(#66917) LowPolyVFX — 각진 로우폴리 3D 메쉬 ULT 연출 (전조 빛기둥 · 폭발 가시 · 착지 먼지)
     window.LowPolyVFX 가 없으면 전부 no-op(기존 연출 그대로 · 예외 0). */
  function lowPoly() {
    try {
      var L = (typeof window !== 'undefined' && window.LowPolyVFX) ? window.LowPolyVFX : null;
      if (!L) return null;
      if (typeof L.pillar !== 'function' || typeof L.spikes !== 'function' || typeof L.smoke !== 'function' || typeof L.attach !== 'function') return null;
      return L;
    } catch (e) { return null; }
  }
  /* 12직업 → LowPolyVFX 테마 8종 매핑 (V144VFX.ULT_LP_THEME 과 동일 · 단독 로드 시에도 동작) */
  var LP_THEME = U.LP_THEME = {
    knight: 'holy', paladin: 'holy', cleric: 'holy',
    barbarian: 'fire',
    mage: 'arcane', witch: 'arcane',
    rogue: 'shadow', ninja: 'shadow', blackknight: 'shadow', vampire: 'shadow',
    ranger: 'earth', druid: 'earth',
    ice: 'ice'
  };
  function lpTheme(cls) {
    try { var V14 = D.V144VFX; if (V14 && V14.ULT_LP_THEME && V14.ULT_LP_THEME[cls]) return V14.ULT_LP_THEME[cls]; } catch (e) {}
    return LP_THEME[cls] || 'holy';
  }
  U._lpTheme = lpTheme;
  U._lowPoly = lowPoly;

  /* 3D 수렴 입자 (도약 전조) */
  var MOTE_N = 18;
  function spawnMotes(rec) {
    var T = window.THREE, scene = rec.Fd && rec.Fd.scene;
    if (!T || !scene || typeof T.Mesh !== 'function' || typeof T.OctahedronGeometry !== 'function') return;
    try {
      var geo = new T.OctahedronGeometry(0.085, 0);
      var mat = new T.MeshBasicMaterial({ color: rec.accent, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
      for (var i = 0; i < MOTE_N; i++) {
        var m = new T.Mesh(geo, mat);
        m.frustumCulled = false; m.renderOrder = 8;
        scene.add(m);
        rec.motes.push({ mesh: m, a: (i / MOTE_N) * Math.PI * 2 + (i % 3) * 0.3, r0: 2.2 + (i % 4) * 0.35, y0: 0.5 + (i % 5) * 0.42, delay: (i % 5) * 0.012, spin: 2 + (i % 3) });
      }
      rec.moteGeo = geo; rec.moteMat = mat;
    } catch (e) {}
  }
  function updateMotes(rec) {
    if (!rec.motes.length) return;
    var t = rec.t;
    for (var i = 0; i < rec.motes.length; i++) {
      var m = rec.motes[i];
      var u = clamp((t - m.delay) / Math.max(0.05, TL.impactAt - m.delay), 0, 1);
      var e = u * u;
      var r = m.r0 * (1 - e);
      var ang = m.a + t * (2.2 + m.spin) * (1.4 - 0.6 * u);
      var y = m.y0 + (1.25 - m.y0) * e;
      try {
        m.mesh.position.set(rec.x + Math.cos(ang) * r, y, rec.z + Math.sin(ang) * r);
        m.mesh.rotation.set(t * 7 + i, t * 5, 0);
        var sc = 0.55 + 1.05 * u;
        m.mesh.scale.set(sc, sc * 1.55, sc);
      } catch (e) {}
    }
    if (t >= TL.impactAt) removeMotes(rec);
  }
  function removeMotes(rec) {
    for (var i = 0; i < rec.motes.length; i++) {
      try { var mm = rec.motes[i].mesh; if (mm && mm.parent) mm.parent.remove(mm); } catch (e) {}
    }
    rec.motes.length = 0;
    try { if (rec.moteGeo && rec.moteGeo.dispose) rec.moteGeo.dispose(); } catch (e) {}
    try { if (rec.moteMat && rec.moteMat.dispose) rec.moteMat.dispose(); } catch (e) {}
  }

  /* 3D 참격 아크 리본(무기 잔상) — CPL.V144VFX.createArcRibbon 재사용 · 평면 링 0 */
  function addArc(rec, arcOpt, place, life, spin) {
    var V = D.V144VFX;
    if (!V || typeof V.createArcRibbon !== 'function') return null;
    var m = null;
    try { m = V.createArcRibbon(arcOpt); } catch (e) { m = null; }
    if (!m) return null;
    try { m.position.set(place.x, place.y, place.z); m.rotation.set(place.rx || 0, place.ry || 0, place.rz || 0); } catch (e) {}
    try { if (m.material && m.material.uniforms && m.material.uniforms.uHead) m.material.uniforms.uHead.value = 1; } catch (e) {}
    try { if (rec.Fd.scene && rec.Fd.scene.add) rec.Fd.scene.add(m); } catch (e) {}
    var ex = { mesh: m, t: 0, life: life || 0.32, spin: spin || 0, op: arcOpt.opacity != null ? arcOpt.opacity : 1 };
    rec.extras.push(ex); rec.stats.extras++;
    return ex;
  }
  function removeExtra(ex) {
    try {
      var m = ex.mesh;
      if (m.parent) m.parent.remove(m);
      if (m.geometry && m.geometry.dispose) m.geometry.dispose();
      if (m.material && m.material.dispose) m.material.dispose();
    } catch (e) {}
  }
  function updateExtras(rec, dt) {
    for (var i = rec.extras.length - 1; i >= 0; i--) {
      var ex = rec.extras[i]; ex.t += dt;
      var u = Math.min(1, ex.t / ex.life), m = ex.mesh;
      try {
        if (m.material && m.material.uniforms) {
          if (m.material.uniforms.uOpacity) m.material.uniforms.uOpacity.value = ex.op * Math.pow(1 - u, 1.6);
          if (m.material.uniforms.uHead) m.material.uniforms.uHead.value = 1;
        }
        if (m.rotation) m.rotation.z += dt * ex.spin * 2.2;
        var sc = 0.86 + 0.5 * (1 - Math.pow(1 - u, 3));
        if (m.scale && m.scale.setScalar) m.scale.setScalar(sc);
      } catch (e) {}
      if (u >= 1) { removeExtra(ex); rec.extras.splice(i, 1); }
    }
  }

  /* ================================================================ 3) 시작 · 단계 이벤트 · 종료 */
  function windup(rec) {
    var h = rec.h, def = rec.def || {};
    /* 웅크림에서 벗어나 공중 도약 + 무기 치켜듦(Spellcast_Raise 보유 시) */
    var clip = (h.acts && h.acts[RAISE_CLIP]) ? RAISE_CLIP : (def.motion || '1H_Melee_Attack_Chop');
    if (rec.applyMotion) rec.applyMotion(h, clip, 0.26);
    try { h._atkT = Math.max(h._atkT || 0, TL.total - TL.windupMotionAt + 0.04); } catch (e) {}
    sfx('whoosh', 1, rec.weaponKey || '');
    if (rec.burst) {
      rec.burst(rec.Fd, rec.x, 0.14, rec.z, { color: 0xfff2c4, count: 8, speed: 1.6, up: 1.4, size: 0.24, life: 0.32, tex: 'smoke_03' });
      /* v151(#66734): 전조 차징 — 이펙트 팩 스파크·소용돌이·마법진을 모아 바친다 */
      rec.burst(rec.Fd, rec.x, 0.9, rec.z, { color: 0xfff2c4, count: 8, speed: 1.9, up: 1.2, size: 0.3, life: 0.4, tex: 'spark_04' });
      rec.burst(rec.Fd, rec.x, 1.3, rec.z, { color: rec.color, count: 5, speed: 1.4, up: 0.8, size: 0.42, life: 0.5, tex: 'twirl_01' });
      rec.burst(rec.Fd, rec.x, 1.6, rec.z, { color: 0xfff4c2, count: 4, speed: 0.9, up: 0.6, size: 0.52, life: 0.45, tex: 'magic_02' });
    }
  }

  function impact(rec) {
    var Fd = rec.Fd, h = rec.h, def = rec.def || {};
    var x = rec.x, z = rec.z, facing = rec.facing || 0;
    var fwdx = Math.sin(facing), fwdz = Math.cos(facing);
    rec.phase = 'impact';
    rec.trauma = 1;                                        /* trauma² 쉐이크 시작점 */
    Fd.hitstop = Math.max(Fd.hitstop || 0, TL.hitstop);    /* 0.08s 히트스탑 */
    Fd.flashI = Math.max(Fd.flashI || 0, 0.5);
    Fd.kick = Math.max(Fd.kick || 0, 1.15);                             /* v151: 카메라 펀치 강화 */
    Fd.heroSquash = Math.max(Fd.heroSquash || 0, 0.9); Fd.heroSquashDir = -1;
    if (rec.applyMotion) rec.applyMotion(h, def.motion || '1H_Melee_Attack_Chop', 0.18);
    try { h._atkT = Math.max(h._atkT || 0, TL.total - TL.impactAt + 0.04); } catch (e) {}
    /* 2·3차 충격파 — 적 피격 플래시·넉백을 임팩트 프레임(0.38s)에 맞춘다(기존 0.16/0.32s) */
    if (rec.wave) {
      if (rec.later) {
        rec.later(0.02, function () { try { rec.wave(1); } catch (e) {} });
        rec.later(0.10, function () { try { rec.wave(2); } catch (e) {} });
      } else { try { rec.wave(1); rec.wave(2); } catch (e) {} }
    }
    rec.stats.impacts++;
    var V = D.V144VFX, scene = Fd.scene;
    if (V && scene) {
      /* 12직업 True-3D — 3겹 볼륨 빛기둥 · 입체 십자 · 24fps 낙뢰 · 아크 리본 · 사면체 파편 (0.78s: 폭발 0.15s + 여운에 서서히 페이드아웃) */
      try { if (typeof V.ultimate === 'function') V.ultimate(scene, { cls: rec.cls, x: x, z: z, facing: facing, color: rec.color, ko: rec.ko || '', life: 0.78 }); } catch (e) {}
      /* v151(#66734): 바닥 마법 균열·섬광(V143VFX) — ULT 이펙트 팩 총동원 (다른 모듈 미탑재 시 skip) */
      try { var V3 = D.V143VFX; if (V3 && typeof V3.impact === 'function') { V3.impact(scene, 'crack', x, z, { color: rec.accent, r: rec.heroKnight ? 3.4 : 2.9, pal: rec.pal, life: 1.0, debris: 10 }); if (rec.heroKnight) V3.impact(scene, 'lightning', x + fwdx * 1.2, z + fwdz * 1.2, { color: 0xfff4c2, pal: rec.pal, top: 7.5 }); } } catch (e) {}
      /* 3D 아크 리본 충격파 (평면 링 0) */
      try { if (typeof V.shockwave === 'function') V.shockwave(scene, x, z, { color: rec.accent, r0: 0.45, r1: rec.heroKnight ? 4.4 : 3.8, life: 0.46, y: 0.5 }); } catch (e) {}
      try { if (typeof V.createSparkBurst === 'function') { V.createSparkBurst({ x: x, y: 1.0, z: z, scene: scene }, rec.accent, 22); V.createSparkBurst({ x: x + fwdx * 1.1, y: 1.5, z: z + fwdz * 1.1, scene: scene }, 0xfff4c2, 14); } } catch (e) {}
      /* 3D 수직 낙하 참격 — 무기 잔상 아크 리본 2장 (과노출 0: 얇고 빠르게 사라짐) */
      addArc(rec, { radius: 2.6, width: 1.0, arc: 2.1, bank: 0.9, color: rec.accent, opacity: 0.9, twist: 0.5 }, { x: x + fwdx * 1.1, y: 1.5, z: z + fwdz * 1.1, rx: -0.35, ry: facing }, 0.32, -1.6);
      addArc(rec, { radius: 1.8, width: 0.72, arc: 2.3, bank: 0.85, color: 0xfff4c2, opacity: 0.9, twist: 0.4 }, { x: x - fwdx * 0.3, y: 2.0, z: z - fwdz * 0.3, rx: -0.15, ry: facing + Math.PI / 2, rz: 0.4 }, 0.26, 1.8);
      if (rec.heroKnight) {
        /* 성십자 심판 — 사방 추가 낙뢰 2줄기 + 황금 십자 참격 아크 (대표 궁극기 완성도) */
        try {
          if (typeof V.strike === 'function') {
            V.strike(scene, { x: x + 2.0, y: 9.6, z: z + fwdx * 0.6 }, { x: x + 2.0, y: 0.2, z: z + fwdx * 0.6 }, { color: 0xffe84a, width: 0.32, amp: 0.2, life: 0.3, seed: 411 });
            V.strike(scene, { x: x - 2.0, y: 9.6, z: z - fwdx * 0.6 }, { x: x - 2.0, y: 0.2, z: z - fwdx * 0.6 }, { color: 0xfff4c2, width: 0.28, amp: 0.2, life: 0.26, seed: 523 });
            rec.stats.strikes += 2;
          }
        } catch (e) {}
        addArc(rec, { radius: 3.2, width: 0.85, arc: 1.6, bank: 0.8, color: 0xffd23a, opacity: 0.85, twist: 0.3 }, { x: x, y: 2.4, z: z, rx: 0.2, ry: facing }, 0.36, 2.2);
      }
    }
    /* v152: 폭발 프레임 — 3D 가시 링이 지면에서 솟고 각진 연기·파편이 퍼진다 (LowPolyVFX.burst 는 V144VFX.ultimate 가 담당) */
    try {
      var LPi = lowPoly();
      if (LPi && scene) {
        LPi.attach(scene);
        var thi = lpTheme(rec.cls), THi = (LPi.THEMES && LPi.THEMES[thi]) || null;
        var rr = rec.heroKnight ? 3.4 : 2.9;
        var spi = LPi.spikes({ x: x, y: 0, z: z }, { count: 10, radius: rr, height: 1.45, width: 1.1, life: 0.85, stagger: 0.14, colors: (THi && THi.colors) || [rec.accent, 0xffffff], groundY: 0 }) | 0;
        var smi = LPi.smoke({ x: x, y: 0.25, z: z }, { count: 6, size: 0.9, spread: 1.5, power: 1.2, life: 0.8, colors: (THi && THi.smoke) || [0xf2e7cf, 0xe0d2b4] }) | 0;
        if (!rec._lp) rec._lp = { theme: thi, pillar: 0, sparks: 0, spikes: 0, smoke: 0 };
        rec._lp.spikes += spi; rec._lp.smoke += smi;
      }
    } catch (e) {}
    /* Sakuga 마무리 스프라이트 — 임팩트 프레임에 */
    if (rec.sak) {
      rec.sak({ fx: 'ko_finisher', x: x, y: 1.1, z: z, pal: rec.pal, size: 7.0 });
      rec.sak({ fx: 'ground_slam', x: x, y: 0.6, z: z, pal: rec.pal, size: 6.8 });
      rec.sak({ fx: 'slash_cross', x: x + fwdx * 1.6, y: 1.2, z: z + fwdz * 1.6, pal: rec.pal, size: 5.4, flip: fwdx < -0.08 });
      rec.sak({ fx: 'critical_hit', x: x + fwdx * 1.2, y: 1.1, z: z + fwdz * 1.2, pal: 'impact_amber', size: 4.4 });
    }
    if (rec.burst) {
      rec.burst(Fd, x, 1.0, z, { color: rec.color, count: 34, speed: 5.0, up: 3.0, size: 0.36, life: 0.7, tex: 'star_01' });
      rec.burst(Fd, x + fwdx * 1.4, 1.1, z + fwdz * 1.4, { color: 0xfff2c4, count: 22, speed: 4.4, up: 2.6, size: 0.32, life: 0.6, tex: 'star_06' });
      /* v151(#66734): 이펙트 팩 총동원 — 플레어 섬광·마법진 룬·스파크·별가루 추가층 */
      rec.burst(Fd, x, 0.5, z, { color: 0xfff4c2, count: 12, speed: 3.2, up: 1.4, size: 0.5, life: 0.6, tex: 'flare_01' });
      rec.burst(Fd, x, 2.2, z, { color: rec.accent, count: 8, speed: 1.2, up: 3.4, size: 0.42, life: 0.7, tex: 'magic_01' });
      rec.burst(Fd, x, 3.0, z, { color: 0xffe9a8, count: 10, speed: 2.4, up: 2.0, size: 0.3, life: 0.65, tex: 'spark_01' });
    }
    /* v151: 임팩트 뒤 후속 카메라 펀치(0.10s) — 다층 펀치감 */
    if (rec.later) rec.later(0.10, function () { try { Fd.kick = Math.max(Fd.kick || 0, 0.65); } catch (e) {} });
    /* 묵직한 타격 사운드 */
    sfx('hit', true, 3, 'flesh', 3);
    sfx('thud');
    setOverlayClass('v148-impact', true);
    setOverlayClass('v148-recovery', false);
    /* 불티가 서서히 흩어지는 여운 3파 (0.62 / 0.78 / 0.92s) */
    if (rec.burst && rec.later) {
      var emberFx = ['star_08', 'star_05', 'magic_02', 'trace_01'];
      var ember = function (k) {
        return function () {
          try { rec.burst(rec.Fd, x + (k - 1) * 0.7, 1.0 + k * 0.45, z + (k % 2 ? 0.3 : -0.3), { color: 0xffe9a8, count: 10, speed: 1.5, up: 2.6, size: 0.26, life: 0.55, tex: emberFx[k % emberFx.length] }); } catch (e) {}
        };
      };
      rec.later(0.62, ember(0)); rec.later(0.70, ember(3)); rec.later(0.78, ember(1)); rec.later(0.92, ember(2));
    }
  }

  function land(rec) {
    var Fd = rec.Fd, h = rec.h, def = rec.def || {};
    rec.phase = 'hitstop';
    /* 착지 멋짐 포즈 홀드 — 클래스별 Block / Spellcast_Raise / Cheer (클립 끝 프레임에서 clamp 정지) */
    var pose = rec.poseClip;
    if (!(h.acts && h.acts[pose])) pose = def.motion || 'Cheer';
    if (rec.applyMotion) rec.applyMotion(h, pose, 0.55);
    try { h._atkT = Math.max(h._atkT || 0, TL.total - TL.landAt + 0.05); } catch (e) {}
    Fd.heroSquash = Math.max(Fd.heroSquash || 0, 1.0); Fd.heroSquashDir = -1;
    try { if (Fd.fx && Fd.fx.burst) Fd.fx.burst(rec.x, 0.12, rec.z, { color: 0xf2e7cf, count: 10, speed: 2.0, up: 0.7, size: 0.3, life: 0.45, tex: 'smoke_03' }); } catch (e) {}
    /* v152: 착지 먼지 — 각진 로우폴리 연기 퍼프 */
    try { var LPl = lowPoly(); if (LPl && Fd.scene) { LPl.attach(Fd.scene); var sml = LPl.smoke({ x: rec.x, y: 0.15, z: rec.z }, { count: 5, size: 0.55, spread: 1.0, power: 0.9, life: 0.55, colors: [0xf2e7cf, 0xd8cbb0] }) | 0; if (rec._lp) rec._lp.smoke += sml; } } catch (e) {}
    sfx('whoosh', 0, '');
    setOverlayClass('v148-impact', false);
    setOverlayClass('v148-recovery', true);
  }

  function finish(rec, aborted) {
    if (!rec || rec.done) return;
    rec.done = true; rec.phase = 'done';
    var Fd = rec.Fd, h = rec.h;
    try { if (Fd._v148Ult === rec) Fd._v148Ult = null; } catch (e) {}
    if (U.active === rec) U.active = null;
    try { Fd.camDist = rec.zoomPrev; } catch (e) {}
    try { if (h) { h._atkT = 0; if (typeof h.play === 'function') h.play('Idle', 1); } } catch (e) {}
    for (var i = 0; i < rec.extras.length; i++) removeExtra(rec.extras[i]);
    rec.extras.length = 0;
    removeMotes(rec);
    clearOverlay();
    U.lastFinished = { cls: rec.cls, ko: rec.ko, t: aborted ? +rec.t.toFixed(3) : TL.total, aborted: !!aborted, stats: { impacts: rec.stats.impacts, extras: rec.stats.extras, strikes: rec.stats.strikes, lp: rec._lp || null } };
    U.playsDone = (U.playsDone || 0) + 1;
  }

  /* V143S.castUlt → 여기로 연출 전체를 위임 */
  U.begin = function (o) {
    o = o || {};
    var Fd = o.Fd, h = o.hero;
    if (!Fd || !h) return null;
    if (U.active) { try { finish(U.active, true); } catch (e) {} }
    var cls = o.cls || 'knight';
    var cfg = CLS_CFG[cls] || CLS_CFG.knight;
    var def = o.def || {};
    var reduced = !!o.reduced;
    var prev = Fd.camDist;
    var base = (prev == null) ? 13.6 : prev;
    var z0 = Math.max(3.5, base * TL.zoomIn);
    var rec = {
      cls: cls, ko: def.ko || cfg.title, def: def, Fd: Fd, h: h,
      x: o.x || 0, z: o.z || 0, facing: o.facing || 0,
      color: o.color != null ? o.color : cfg.accent, accent: cfg.accent, pal: o.pal || 'impact_amber',
      reduced: reduced, heroKnight: (cls === 'knight' || cls === 'paladin'),
      weaponKey: o.weaponKey || '',
      wave: o.wave || null, sak: o.sak || null, burst: o.burst || null, floatTxt: o.floatTxt || null,
      ultOverlay: o.ultOverlay || null, applyMotion: o.applyMotion || null, later: o.later || null,
      t: 0, phase: 'anticipation', trauma: 0,
      zoomPrev: prev, zoomBase: base, zoom0: z0,
      jumpH: cfg.jump, poseClip: cfg.pose,
      extras: [], motes: [], ev: {}, done: false,
      stats: { impacts: 0, extras: 0, strikes: 0 }
    };
    /* 카메라 즉시 줌인(-12%) — 전조 시작부터 당겨진 채로, FOV 는 applyFrame 이 추가로 당긴다 */
    try { Fd.camDist = z0; } catch (e) {}
    try { Fd.slowmoT = Math.max(Fd.slowmoT || 0, 0.26); } catch (e) {}
    try { Fd.invulnT = Math.max(Fd.invulnT || 0, TL.total); } catch (e) {}
    try { Fd.hitstop = Math.max(Fd.hitstop || 0, TL.hitstop); } catch (e) {}
    try { Fd.flashI = Math.max(Fd.flashI || 0, 0.35); } catch (e) {}
    try { Fd.kick = Math.max(Fd.kick || 0, 0.5); } catch (e) {}
    try { Fd.heroSquash = Math.max(Fd.heroSquash || 0, 0.75); Fd.heroSquashDir = -1; } catch (e) {}
    try { h._atkT = Math.max(h._atkT || 0, TL.total + 0.04); } catch (e) {}
    if (rec.applyMotion) rec.applyMotion(h, def.motion || '1H_Melee_Attack_Chop', 0.7);
    if (rec.ultOverlay) rec.ultOverlay(def, cls);
    setOverlayClass('v148-cine', true); setOverlayClass('v148-impact', false); setOverlayClass('v148-recovery', false);
    /* 1차 파동은 기존처럼 즉시 등록(피해 응답성 유지) — 2·3차는 임팩트 프레임(0.38s)에 */
    if (rec.wave) { try { rec.wave(0); } catch (e) {} }
    /* 전조 수렴 오라(Sakuga·히어로 추적) + 3D 수렴 입자 + 짧은 차징 사운드 */
    if (rec.sak) rec.sak({ fx: 'charge_aura', x: rec.x, y: 1.15, z: rec.z, pal: rec.pal, size: 3.8, loop: true, dur: 0.4, fade: true, follow: Fd.player });
    spawnMotes(rec);
    /* v152: 전조(0.38s) — 3D 다면체 빛기둥이 발밑에서 차오르고, 각진 불티가 튀어 오른다 (평면 스프라이트 대신) */
    try {
      var LPb = lowPoly();
      if (LPb && Fd.scene) {
        LPb.attach(Fd.scene);
        var th0 = lpTheme(cls), TH0 = (LPb.THEMES && LPb.THEMES[th0]) || null, cols0 = (TH0 && TH0.colors) || [cfg.accent, 0xffffff];
        rec._lp = { theme: th0, pillar: 0, sparks: 0, spikes: 0, smoke: 0 };
        var pv = LPb.pillar({ x: rec.x, y: 0.05, z: rec.z }, { radius: 0.78, height: rec.jumpH + 1.6, life: TL.impactAt + 0.08, color: cfg.accent, color2: 0xffffff, opacity: 0.72, segments: 7, spin: 0.85 });
        if (pv) rec._lp.pillar++;
        rec._lp.sparks += LPb.sparks({ x: rec.x, y: 0.3, z: rec.z }, { count: 10, size: 0.13, power: 0.55, speed: 0.7, life: 0.7, spread: 0.9, colors: cols0 }) | 0;
      }
    } catch (e) {}
    sfx('spell');
    try { Fd._v148Ult = rec; } catch (e) {}
    U.active = rec;
    U.plays = (U.plays || 0) + 1;
    return rec;
  };

  /* V143S.tick → 매 프레임 (U.hold=true 면 rAF 자동 진행을 멈춘다 — 캡처·검증용) */
  U.hold = false;
  U._advanceTo = function (t) {
    var rec = U.active; if (!rec) return null;
    var guard = 0;
    while (U.active === rec && !rec.done && rec.t < t && guard++ < 600) U.update(1 / 60);
    return U.status();
  };
  U.update = function (dt) {
    var rec = U.active;
    if (!rec || rec.done) return;
    dt = Math.min(0.06, Math.max(0, +dt || 0));
    if (D.app && D.app.mode && D.app.mode !== 'field') { finish(rec, true); return; }
    var Fd = rec.Fd;
    /* trauma 1→0 선형 감쇠 → 진폭은 trauma² (이벤트보다 먼저 감쇠해야 임팩트 프레임에서 정확히 1) */
    if (rec.trauma > 0) rec.trauma = Math.max(0, rec.trauma - dt / TL.shakeDur);
    rec.t += dt;
    var t = rec.t;
    if (!rec.ev.windup && t >= TL.windupMotionAt) { rec.ev.windup = true; try { windup(rec); } catch (e) {} }
    if (!rec.ev.impact && t >= TL.impactAt) { rec.ev.impact = true; try { impact(rec); } catch (e) {} }
    if (!rec.ev.land && t >= TL.landAt) { rec.ev.land = true; try { land(rec); } catch (e) {} }
    /* 카메라 부드러운 원복 (0.53 → 0.93s) 후 정확히 원래 값으로 */
    if (t >= TL.zoomBackStart && t < TL.zoomBackEnd) {
      var u = (t - TL.zoomBackStart) / (TL.zoomBackEnd - TL.zoomBackStart);
      var target = (rec.zoomPrev == null) ? rec.zoomBase : rec.zoomPrev;
      try { Fd.camDist = lerp(rec.zoom0, target, smooth(u)); } catch (e) {}
    } else if (!rec.ev.zoomDone && t >= TL.zoomBackEnd) {
      rec.ev.zoomDone = true;
      try { Fd.camDist = rec.zoomPrev; } catch (e) {}
    }
    try { updateExtras(rec, dt); } catch (e) {}
    try { updateMotes(rec); } catch (e) {}
    rec.phase = U.phaseAt(t);
    if (t >= TL.total) finish(rec, false);
  };

  /* W.updateField 래핑 — 월드 카메라/히어로 갱신 직후, 렌더 직전에 3D 포즈·카메라를 얹는다 */
  function applyFrame(rec) {
    var Fd = rec.Fd; if (!Fd) return;
    var h = rec.h;
    if (h && h.group) {
      var p = U.poseAt(rec.t, rec.jumpH, rec.reduced);
      try {
        var g = h.group;
        /* v151(#66734): 프레임 누적 방지 — 월드 루프가 매 프레임 그룹을 리셋하지 않는 경로에서도 poseAt 이 절대 포즈가 되도록
           직전에 내가 얹은 값이 그대로 남아 있으면 기준값으로 되돌린 뒤 다시 얹는다(정상 월드 루프에서는 매 프레임 리셋되므로 no-op) */
        if (rec._posePrev && g.position.y === rec._posePrev.y && g.scale.x === rec._posePrev.sx && g.scale.y === rec._posePrev.sy && g.scale.z === rec._posePrev.sz && g.rotation.x === rec._posePrev.rx) {
          g.position.y = rec._poseBase.y; g.scale.x = rec._poseBase.sx; g.scale.y = rec._poseBase.sy; g.scale.z = rec._poseBase.sz; g.rotation.x = rec._poseBase.rx;
        }
        rec._poseBase = { y: g.position.y, sx: g.scale.x, sy: g.scale.y, sz: g.scale.z, rx: g.rotation.x };
        h.group.position.y += p.lift;
        h.group.scale.x *= p.sx; h.group.scale.y *= p.sy; h.group.scale.z *= p.sx;
        h.group.rotation.x += p.lean;
        rec._posePrev = { y: g.position.y, sx: g.scale.x, sy: g.scale.y, sz: g.scale.z, rx: g.rotation.x };
        if (h.group.visible === false) h.group.visible = true;   /* 무적 깜빡임으로 영웅이 사라지지 않게 */
      } catch (e) {}
    }
    var cam = Fd.cam;
    if (cam) {
      try {
        var nf = baseFov() - TL.fovKick * U.fovK(rec.t);
        if (Math.abs((cam.fov || 0) - nf) > 0.01) { cam.fov = nf; if (cam.updateProjectionMatrix) cam.updateProjectionMatrix(); }
      } catch (e) {}
      var sh = U.shakeAt(rec);
      if (sh.amp > 0 && cam.quaternion && window.THREE && typeof window.THREE.Euler === 'function') {
        try {
          if (!_eul) _eul = new window.THREE.Euler(0, 0, 0, 'YXZ');
          _eul.setFromQuaternion(cam.quaternion, 'YXZ');
          _eul.y += sh.yaw; _eul.x += sh.pitch;    /* Roll(e.z) 은 건드리지 않는다 */
          cam.quaternion.setFromEuler(_eul);
          if (cam.updateMatrixWorld) cam.updateMatrixWorld();
        } catch (e) {}
      }
    }
  }
  var _eul = null;
  try {
    if (W.updateField && !W.updateField._v148ult) {
      var _uf = W.updateField;
      W.updateField = function () {
        var r = _uf.apply(this, arguments);
        try { if (U.active && !U.active.done) applyFrame(U.active); } catch (e) {}
        return r;
      };
      W.updateField._v148ult = true;
    }
  } catch (e) {}

  U.cancel = function () { if (U.active) finish(U.active, true); };
  U.status = function () {
    var r = U.active;
    if (!r) return { active: false, plays: U.plays || 0, done: U.playsDone || 0, last: U.lastFinished || null };
    return {
      active: true, cls: r.cls, ko: r.ko, t: +r.t.toFixed(3), phase: r.phase, trauma: +r.trauma.toFixed(3),
      lift: +U.poseAt(r.t, r.jumpH, r.reduced).lift.toFixed(2), zoom: +(+r.Fd.camDist || r.zoom0).toFixed(3), jumpH: r.jumpH, pose: r.poseClip,
      extras: r.extras.length, motes: r.motes.length, lp: r._lp || null, stats: { impacts: r.stats.impacts, extras: r.stats.extras, strikes: r.stats.strikes, lp: r._lp || null },
      plays: U.plays || 0, done: U.playsDone || 0
    };
  };
  try { window.FANTASY = window.FANTASY || {}; window.FANTASY.api = window.FANTASY.api || {}; window.FANTASY.api.v148ult = U.status; } catch (e) {}

  /* ================================================================ 4) HUD 보조 — 상단 HP/MP 바를 '광장' 알약 바로 아래로 (실측 top) */
  var lastHpTop = -1;
  function syncHudTop() {
    try {
      var b = document.body;
      if (!b || !b.classList || !(b.classList.contains('mode-field') || b.classList.contains('mode-dungeon'))) return;
      var col = document.querySelector('#hudTL .v9-tl-col'); if (!col) return;
      if (!b.classList.contains('chips-collapsed')) return;   /* 펼침에서는 카드 안 2행(정적 배치) — CSS 담당 */
      var r = col.getBoundingClientRect(); if (!(r.height > 1)) return;
      var top = Math.round(r.bottom + 4);
      if (top !== lastHpTop) { lastHpTop = top; document.documentElement.style.setProperty('--v148-hp-top', top + 'px'); }
    } catch (e) {}
  }
  U.syncHudTop = syncHudTop;
  try {
    if (document.addEventListener) {
      document.addEventListener('click', function (e) { try { if (e.target && e.target.closest && e.target.closest('#chipsToggle')) setTimeout(syncHudTop, 80); } catch (er) {} }, true);
      document.addEventListener('DOMContentLoaded', function () { syncHudTop(); setTimeout(syncHudTop, 500); });
    }
    if (window.addEventListener) window.addEventListener('resize', function () { setTimeout(syncHudTop, 60); });
  } catch (e) {}
  if (typeof setInterval === 'function') setInterval(syncHudTop, 180);
  setTimeout(syncHudTop, 400); setTimeout(syncHudTop, 1200); setTimeout(syncHudTop, 2400);

})(window.CPL);

;

/* ─── [5/14] petland-v143-skills.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) ?v=174 — 병렬 C: 다중 액티브 스킬 3슬롯 + 궁극기 + 12클래스 고유 3D 모션
   ────────────────────────────────────────────────────────────────────────────────
   ① 액티브 스킬 슬롯 3개(①②③) + 궁극기(ULT) — 12클래스 전부
      · 저장: D.game.hero.skills = ['sig','dash','nova'] (additive · 로드 시 기본값 보충)
      · hero.skillId 는 하위 호환용으로 슬롯① 과 동기 (v105 V.equipped · v125 syncSkillBtn 그대로 동작)
   ② MP(v142 V105.mp/maxMp/setMp) 연동 — 슬롯/궁극기마다 소모량이 다르다 · 부족하면 토스트 금지(dim + aria-disabled)
   ③ 쿨타임 개별화 — 슬롯①은 Fd.skillCd(월드가 감산) · ②③은 Fd._v143Cd[] · 궁극기는 Fd._v143UltCd (이 모듈 tick 이 감산)
   ④ 상태별 3D 모션 클립 — 무기군/KayKit 클립 재사용 (1H/2H/Spellcast/Dodge/Cheer/Slice …) → h.play(clip, ts, true)
   ⑤ 전투 연출은 링 0개 원칙 — 원형 라인 메시·링 풀을 호출하지 않는다 · Sakuga 스프라이트 + fx.burst 파티클만
   ⑥ HUD: #btnSkill(①) + #btnSkill2(②) + #btnSkill3(③) + #btnUlt(ULT) · 쿨 부채꼴 · MP 비용 pill · 궁극기 충전 링
   ⑦ 스킬 편성 시트(#v143SkillSheet) — 슬롯 3칸에 풀 스킬 배치(길게 누르기 또는 레이디얼 '스킬 교체')
   ※ 충돌 방지: 전투 연출·오락실 본체 파일 무접촉 (런타임 래핑만 — 이 파일은 신규 모듈)
   ──────────────────────────────────────────────────────────────────────────────── */
window.CPL = window.CPL || {};
(function (D) {
  'use strict';
  const W = D.W || {}, UI = D.UI || {};
  const V = D.V105 = D.V105 || {};
  const V143 = D.V143S = D.V143S || {};
  const $ = (s) => document.querySelector(s);
  const Sfx = () => window.GameAudio || {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const CHIBI = 'assets/icons/chibi/128/';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const VER = '?v=174';

  /* ================================================================ 0-b) v170(#70835): MP 스킬 · ULT · 회피 시전 효과음
     기존 js/audio.js(GameAudio) 와 SfxJuice(Web Audio) 를 스킬 종류별로 확실히 울린다 —
     근접 베기(whoosh+hit) · 마법·화염·번개(spell+boom) · 수호·방패(clang+thud) · 연사(bowShot/spell) · 치유(rest) · ULT(ult+thud+ultBoom) · 회피(roll+whoosh).
     같은 종류 110~260ms 겹침 가드(쿨다운 · 연타 중복 음 겹침 0). */
  const _sfxLastAt = {};
  const SKILL_SFX_GAP = { sig: 110, dash: 120, nova: 120, volley: 100, heal: 200, ult: 260, dodge: 110 };
  const CLS_SFX_GROUP = { knight: 'shield', paladin: 'holy', cleric: 'holy', barbarian: 'melee', rogue: 'melee', ninja: 'melee', blackknight: 'melee', vampire: 'melee', mage: 'magic', witch: 'magic', druid: 'magic', ranger: 'ranged' };
  function skillSfx(kind, cls, wk) {
    try {
      const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      const key = String(kind || 'sig');
      const gap = SKILL_SFX_GAP[key] != null ? SKILL_SFX_GAP[key] : 110;
      if (_sfxLastAt[key] != null && now - _sfxLastAt[key] < gap) return false;   /* 중복·겹침 가드 */
      _sfxLastAt[key] = now;
      const S = Sfx(); const J = window.SfxJuice || null;
      const grp = CLS_SFX_GROUP[cls] || 'melee';
      const call = (n, a, b, c, d) => { try { if (S && typeof S[n] === 'function') S[n](a, b, c, d); } catch (e) {} };
      const jcall = (n, a) => { try { if (J && typeof J[n] === 'function') J[n](a); } catch (e) {} };
      try { S.unlock && S.unlock(); } catch (e) {}
      if (key === 'ult') { call('thud'); call('ult'); call('spell'); call('whoosh', 2, wk || ''); jcall('ultBoom'); }
      else if (key === 'dodge') { call('roll'); call('whoosh', 1, wk || ''); }
      else if (key === 'heal') { call('rest'); jcall('upgrade'); }
      else if (key === 'dash') { call('whoosh', 2, wk || ''); call('roll'); if (grp === 'magic') call('spell'); jcall('hit'); }
      else if (key === 'nova') {
        if (grp === 'shield' || grp === 'holy') { call('clang'); call('thud'); }
        else if (grp === 'magic') { call('spell'); call('boom'); }
        else { call('thud'); call('whoosh', 2, wk || ''); }
        jcall('hit');
      } else if (key === 'volley') {
        if (grp === 'ranged') { call('bowShot'); call('whoosh', 2, wk || ''); } else call('spell');
      } else { /* sig — 클래스 고유 기본 스킬 */
        if (grp === 'magic') { call('spell'); call('boom'); }
        else if (grp === 'ranged') { call('bowShot'); call('whoosh', 1, wk || ''); jcall('hit'); }
        else if (grp === 'shield' || grp === 'holy') { call('clang'); call('whoosh', 2, wk || ''); jcall('hit'); }
        else { call('whoosh', 2, wk || ''); call('thud'); jcall('hit'); }
      }
      return true;
    } catch (e) { return false; }
  }
  const _wkOf = (h) => { try { return (W.audioWeaponKey ? W.audioWeaponKey(h) : '') || ''; } catch (e) { return ''; } };

  /* ================================================================ 0) 수치 규칙
     sig 피해 = 기존 유지(hero.js starterFieldAction 3.84×) · dash/nova 2.2× · volley 1.5××3 · heal 20%+넉백 · ULT 8.0× + 범위 5.5m */
  const KIND = {
    sig:    { mp: 20, cd: 8,  mult: 3.84 },
    dash:   { mp: 25, cd: 5,  mult: 2.2 },
    nova:   { mp: 40, cd: 7,  mult: 2.2 },
    volley: { mp: 30, cd: 6,  mult: 1.5 },
    heal:   { mp: 35, cd: 12, mult: 0 },
    ult:    { mp: 60, cd: 12, mult: 8.0 }
  };
  /* v143 (#43931): 스킬 아이콘 의미 1:1 — 회피(armored_boots)·점프(jump_spring)·물약(potion/snack/mp_potion)과 절대 겹치지 않는다.
     · dash = 질주/번개/칼바람 계열 (신발 금지) · nova = 폭발/충격파 계열 (파란 구슬 금지) · volley = 화살/가시/빛 세례 · heal = 회복(heart_hp) */
  const KIND_ICON = { dash: 'bolt_energy', nova: 'sparkle_pop', volley: 'quiver_of_arrows', heal: 'heart_hp' };
  /* 클래스별 4슬롯(①②③ + 궁극기) 아이콘 — 12클래스 전수, 한 클래스 안에서 4개 + 회피/점프/물약 3종과 중복 0 (전수 검산은 tests/v143-multiskill.test.js) */
  const CLASS_ICON = {
    knight:      { sig: 'kite_shield',   dash: 'wind_dagger',   nova: 'sparkle_pop',   ult: 'holy_hammer' },   /* 방패 강타 · 질풍 돌진 · 수호의 함성 · 성십자 심판 */
    barbarian:   { sig: 'flail',         dash: 'bolt_energy',   nova: 'warhammer',     ult: 'flame_hot' },     /* 회전 베기 · 광폭 돌진 · 대지 강타 · 폭풍 회오리 */
    mage:        { sig: 'flame_hot',     volley: 'fire_staff',  nova: 'sparkle_pop',   ult: 'star_wand' },     /* 유성 낙하 · 불꽃 세례 · 마력 폭발 · 별의 심판 */
    rogue:       { sig: 'bolt_energy',   dash: 'wind_dagger',   nova: 'sparkle_pop',   ult: 'throwing_knife' },/* 그림자 돌진 · 그림자 연격 · 칼날 폭풍 · 천 개의 칼날 */
    ranger:      { sig: 'target_aim',    volley: 'quiver_of_arrows', heal: 'heart_hp', ult: 'bow' },           /* 연속 화살 · 화살 폭풍 · 바람의 가호 · 화살 비 */
    paladin:     { sig: 'sparkle_pop',   dash: 'bolt_energy',   nova: 'star_gold',     ult: 'holy_hammer' },   /* 성광 쇄도 · 성스러운 돌진 · 심판의 빛 · 천상의 심판 */
    ninja:       { sig: 'boomerang',     dash: 'wind_dagger',   nova: 'throwing_knife', ult: 'katana' },        /* 연옥 수리검 · 순간 참격 · 수리검 폭풍 · 연옥 폭풍 */
    witch:       { sig: 'star_gold',     volley: 'star_wand',   nova: 'aura_shard',    ult: 'moon_night' },    /* 별빛 소나기 · 별빛 세례 · 저주 폭발 · 별의 노래 */
    blackknight: { sig: 'aura_shard',    dash: 'bolt_energy',   nova: 'sparkle_pop',   ult: 'war_scythe' },    /* 심연 강타 · 심연 돌격 · 공포의 파동 · 심연의 낙하 */
    vampire:     { sig: 'heart_hp',      dash: 'wind_dagger',   nova: 'flame_hot',     ult: 'moon_night' },    /* 붉은 만찬 · 박쥐 돌진 · 피의 폭발 · 핏빛 월광 */
    druid:       { sig: 'javelin',       volley: 'throwing_knife', heal: 'heart_hp',   ult: 'emerald_shield' },/* 대지의 가시 · 가시 세례 · 자연의 치유 · 세계수의 분노 */
    cleric:      { sig: 'star_gold',     volley: 'sparkle_pop', heal: 'heart_hp',      ult: 'spell_tome' }     /* 천상의 축복 · 축복의 빛 · 치유의 기도 · 대축복 */
  };

  /* ================================================================ v171(#71142): 현재 장착 무기 계열 · 직업(hero.cls)에 맞는 특수 스킬 3종 + ULT 아이콘 자동 매칭
     44593: 기사(칼·망치)인데 우하단 스킬 칸이 활(thunder_bow)·번개(bolt_energy)·별(star_gold) 고정 →
     무기 계열(blade/bow/dagger/staff)의 치비 PNG 로 통일한다. CLASS_ICON(기존 12클래스 4슬롯 계약)은 그대로 두고
     makeDef 가 장착 무기 계열의 LOADOUT_ICONS 를 우선 사용한다. */
  const WEAPON_FAMILY_BY_CLASS = {
    knight: 'blade', paladin: 'blade', barbarian: 'blade', blackknight: 'blade',
    ranger: 'bow',
    rogue: 'dagger', ninja: 'dagger', vampire: 'dagger',
    mage: 'staff', witch: 'staff', druid: 'staff', cleric: 'staff'
  };
  const WEAPON_FAMILY_ART = {
    sword: 'blade', longsword: 'blade', dragon_blade: 'blade', warhammer: 'blade', mace: 'blade', holy_hammer: 'blade', gold_hammer: 'blade',
    battle_axe: 'blade', axe: 'blade', halberd: 'blade', shadow_scythe: 'blade', war_scythe: 'blade', frost_spear: 'blade', spear: 'blade',
    crossbow: 'bow', longbow: 'bow', thunder_bow: 'bow', bow: 'bow',
    dagger: 'dagger', dual_daggers: 'dagger', scimitar: 'dagger', throwing_knife: 'dagger', wind_dagger: 'dagger', katana: 'dagger', blowgun: 'dagger', javelin: 'dagger',
    magic_staff: 'staff', ice_wand: 'staff', phoenix_staff: 'staff', magic_wand: 'staff', lightning_rod: 'staff', star_wand: 'staff', spell_tome: 'staff'
  };
  /* 클래스별 4슬롯(①②③ + ULT) — 무기 계열 아이콘만 사용: 검·방패·망치 / 활·화살 / 단검 / 지팡이·오브 */
  const LOADOUT_ICONS = {
    knight:      { sig: 'kite_shield',   dash: 'wind_dagger',  nova: 'round_shield', ult: 'holy_hammer' },
    paladin:     { sig: 'warhammer',     dash: 'kite_shield',  nova: 'holy_hammer',  ult: 'gold_hammer' },
    barbarian:   { sig: 'battle_axe',    dash: 'axe',          nova: 'halberd',      ult: 'warhammer' },
    blackknight: { sig: 'shadow_scythe', dash: 'frost_spear',  nova: 'war_scythe',   ult: 'longsword' },
    ranger:      { sig: 'thunder_bow',   volley: 'quiver_of_arrows', heal: 'heart_hp', ult: 'bow' },
    rogue:       { sig: 'dagger',        dash: 'dual_daggers', nova: 'scimitar',     ult: 'throwing_knife' },
    ninja:       { sig: 'throwing_knife', dash: 'wind_dagger', nova: 'blowgun',      ult: 'katana' },
    vampire:     { sig: 'dagger',        dash: 'wind_dagger',  nova: 'heart_hp',     ult: 'moon_night' },
    mage:        { sig: 'fire_staff',    volley: 'phoenix_staff', nova: 'lightning_rod', ult: 'star_wand' },
    witch:       { sig: 'star_wand',     volley: 'magic_wand', nova: 'lightning_rod', ult: 'moon_night' },
    druid:       { sig: 'spear',         volley: 'javelin',    heal: 'heart_hp',     ult: 'emerald_shield' },
    cleric:      { sig: 'magic_wand',    volley: 'spell_tome', heal: 'heart_hp',     ult: 'phoenix_staff' }
  };
  function equippedWeaponId(){
    try {
      const h = D.game && D.game.hero;
      const id = h && h.equip && Object.prototype.hasOwnProperty.call(h.equip, 'weapon') ? h.equip.weapon : null;
      if (id) {
        const e = (D.EQUIPS_BY_ID && D.EQUIPS_BY_ID[id]) || null;
        if (e && e.ko && /활|석궁|단검|검|망치|철퇴|도끼|할버드|낫|창|수리검|총|지팡이|마법봉|완드|법서|성서|수정구/.test(e.ko)) return { id: id, ko: e.ko };
        const art = (D.equipIcon ? D.equipIcon(id) : '');
        if (art) return { id: id, ko: art };
      }
      if (W && typeof W.heroGear === 'function') { const g = W.heroGear(); if (g && g.equipWeapon) { const art2 = (D.equipIcon ? D.equipIcon(g.equipWeapon) : ''); return { id: String(g.equipWeapon), ko: art2 || '' }; } }
    } catch (e) {}
    return null;
  }
  function weaponFamily(cls){
    cls = cls || clsOf();
    const w = equippedWeaponId();
    if (w) {
      const ko = String(w.ko || '');
      let f = null;
      if (/활|석궁/.test(ko)) f = 'bow'; else if (/단검|수리검|쌍검|낫|카타나|수리검|총/.test(ko)) f = 'dagger'; else if (/지팡이|마법봉|완드|법서|성서|수정구|부적|보주/.test(ko)) f = 'staff'; else if (/검|망치|철퇴|도끼|할버드|창|도/.test(ko)) f = 'blade';
      if (!f) f = WEAPON_FAMILY_ART[w.ko] || WEAPON_FAMILY_ART[w.id] || null;
      if (f) return f;
    }
    return WEAPON_FAMILY_BY_CLASS[cls] || 'blade';
  }
  function loadoutIcon(cls, kind){
    const t = LOADOUT_ICONS[cls] || LOADOUT_ICONS.knight;
    if (t && t[kind]) return t[kind];
    return null;
  }

  /* v146(#65295·#65316·#65343): v144 인라인 SVG 실루엣 폐기 — v143 치비/게임 PNG 아이콘(::before)과 엄지 원호 다이얼로 롤백.
     아이콘은 CSS 변수 --v143-ico(① ~ ⑦) · --v134-attack-icon(공격) · --v125-skill-icon(①) 가 그대로 담당한다. */
  const KIND_SHORT = { sig: '강타', dash: '돌진', nova: '함성', volley: '연사', heal: '치유', ult: '심판' };

  /* ================================================================ 1) 12클래스 × 스킬 세트 (모션 = 보유 KayKit 클립만) */
  const CLASS_SKILLS = {
    knight: {
      sig:  { ko: '방패 강타', short: '강타',   desc: '방패로 전방을 강타 — 전방 3m 충격파', motion: '1H_Melee_Attack_Chop', pal: 'azure_steel' },
      dash: { ko: '질풍 돌진', short: '돌진',   desc: '전방으로 돌진해 지나가는 적을 베어 넘깁니다.', motion: 'Dodge_Forward', pal: 'azure_steel' },
      nova: { ko: '수호의 함성', short: '함성', desc: '주변 360° 적을 밀쳐내는 강한 충격파를 퍼뜨립니다.', motion: 'Cheer', pal: 'azure_steel' },
      ult:  { ko: '성십자 심판', short: '심판', desc: '성스러운 십자 참격으로 전방을 대폭발시킵니다.', motion: '1H_Melee_Attack_Slice_Horizontal', icon: 'angel_ring', pal: 'impact_amber' }
    },
    barbarian: {
      sig:  { ko: '회전 베기', short: '회전',   desc: '주변 360° 광역 회전 참격 + 거대한 밀치기', motion: '2H_Melee_Attack_Spin', pal: 'crimson_fury' },
      nova: { ko: '대지 강타', short: '대지',   desc: '도약 후 내리쳐 주변 360° 적을 한 번에 날려버립니다.', motion: '2H_Melee_Attack_Chop', pal: 'crimson_fury' },
      dash: { ko: '광폭 돌진', short: '돌진',   desc: '앞으로 내달리며 지나가는 길의 모든 적을 밀어냅니다.', motion: 'Dodge_Forward', pal: 'crimson_fury' },
      ult:  { ko: '폭풍 회오리', short: '폭풍', desc: '모든 것을 삼키는 회오리 참격 — 대지를 불태웁니다.', motion: '2H_Melee_Attack_Spin', icon: 'flame_hot', pal: 'crimson_fury' }
    },
    mage: {
      sig:    { ko: '유성 낙하', short: '유성', desc: '전방에 유성 3연 폭발 — 넓은 범위 마법 피해', motion: 'Spellcast_Raise', pal: 'void_violet' },
      volley: { ko: '불꽃 세례', short: '불꽃', desc: '전방 먼 곳까지 3연속 폭발을 일으켜 적을 휩쓸어요.', motion: 'Spellcast_Shoot', pal: 'void_violet' },
      nova:   { ko: '마력 폭발', short: '폭발', desc: '주변 360°에 마력을 폭발시켜 적을 밀쳐냅니다.', motion: 'Spellcasting', pal: 'void_violet' },
      ult:    { ko: '별의 심판', short: '심판', desc: '거대한 유성이 전장을 쓸어버립니다.', motion: 'Spellcast_Raise', icon: 'star_wand', pal: 'void_violet' }
    },
    rogue: {
      sig:  { ko: '그림자 돌진', short: '그림자', desc: '그림자 속으로 순간 돌진 — 지나간 자리를 연격!', motion: '1H_Melee_Attack_Stab', pal: 'impact_amber' },
      dash: { ko: '그림자 연격', short: '연격', desc: '그림자처럼 파고들어 지나가는 적을 빠르게 베어 넘깁니다.', motion: 'Dodge_Forward', pal: 'impact_amber' },
      nova: { ko: '칼날 폭풍', short: '폭풍',   desc: '주변 360°에 칼날을 휘둘러 적을 모두 베어냅니다.', motion: '2H_Melee_Attack_Spin', pal: 'impact_amber' },
      ult:  { ko: '천 개의 칼날', short: '칼날비', desc: '십자 참격이 연달아 폭발합니다.', motion: '1H_Melee_Attack_Slice_Diagonal', icon: 'throwing_knife', pal: 'impact_amber' }
    },
    ranger: {
      sig:    { ko: '연속 화살', short: '연사', desc: '전방 부채꼴 5연 화살 폭풍!', motion: 'Spellcast_Shoot', pal: 'azure_steel' },
      volley: { ko: '화살 폭풍', short: '화살', desc: '전방 먼 곳까지 화살을 쏟아내 3연속으로 꿰뚫습니다.', motion: 'Spellcast_Shoot', pal: 'azure_steel' },
      heal:   { ko: '바람의 가호', short: '가호', desc: '체력을 20% 회복하고 주변 적을 바람으로 밀쳐냅니다.', motion: 'Cheer', pal: 'azure_steel' },
      ult:    { ko: '화살 비', short: '화살비',   desc: '하늘에서 화살 12발이 쏟아집니다.', motion: 'Spellcast_Raise', icon: 'quiver_of_arrows', pal: 'azure_steel' }
    },
    paladin: {
      sig:  { ko: '성광 망치', short: '망치',   desc: '성광을 두른 망치를 내리쳐 전방을 정화합니다.', motion: '2H_Melee_Attack_Chop', pal: 'impact_amber' },
      dash: { ko: '성스러운 돌진', short: '돌진', desc: '성광 방패와 함께 돌진해 지나가는 적을 정화합니다.', motion: 'Dodge_Forward', pal: 'impact_amber' },
      nova: { ko: '심판의 망치', short: '심판',   desc: '주변 360°에 심판의 망치를 내리쳐 적을 물리칩니다.', motion: 'Cheer', pal: 'impact_amber' },
      ult:  { ko: '천상의 심판', short: '천상', desc: '천상의 빛기둥이 적을 내리칩니다.', motion: '2H_Melee_Attack_Chop', icon: 'holy_hammer', pal: 'impact_amber' }
    },
    ninja: {
      sig:  { ko: '연옥 수리검', short: '수리검', desc: '전방으로 수리검을 던져 적을 베어 넘깁니다.', motion: '1H_Melee_Attack_Stab', pal: 'impact_amber' },
      dash: { ko: '순간 참격', short: '참격',   desc: '잔상을 남기며 돌진해 지나가는 적을 베어 넘깁니다.', motion: 'Dodge_Forward', pal: 'impact_amber' },
      nova: { ko: '수리검 폭풍', short: '폭풍', desc: '주변 360°로 수리검을 뿌려 적을 한 번에 베어냅니다.', motion: '1H_Melee_Attack_Slice_Horizontal', pal: 'impact_amber' },
      ult:  { ko: '연옥 폭풍', short: '연옥',   desc: '연옥의 회전 참격이 전장을 휩씁니다.', motion: '2H_Melee_Attack_Spin', icon: 'katana', pal: 'impact_amber' }
    },
    witch: {
      sig:    { ko: '별빛 소나기', short: '별빛', desc: '전방에 별빛이 쏟아져 적을 태웁니다.', motion: 'Spellcast_Raise', pal: 'void_violet' },
      volley: { ko: '별빛 세례', short: '세례',  desc: '전방 먼 곳까지 별빛이 쏟아져 3연속 폭발합니다.', motion: 'Spellcast_Shoot', pal: 'void_violet' },
      nova:   { ko: '저주 폭발', short: '저주',  desc: '주변 360°에 저주의 충격파를 터뜨립니다.', motion: 'Spellcasting', pal: 'void_violet' },
      ult:    { ko: '별의 노래', short: '노래',  desc: '별빛 유성이 쏟아지고 번개가 내리칩니다.', motion: 'Spellcast_Raise', icon: 'moon_night', pal: 'void_violet' }
    },
    blackknight: {
      sig:  { ko: '심연 강타', short: '강타',   desc: '어둠을 두르고 내리쳐 전방을 부숩니다.', motion: '2H_Melee_Attack_Chop', pal: 'void_violet' },
      dash: { ko: '심연 돌격', short: '돌격',   desc: '어둠을 두르고 돌진해 지나가는 적을 짓밟습니다.', motion: 'Dodge_Forward', pal: 'void_violet' },
      nova: { ko: '공포의 파동', short: '파동', desc: '주변 360°에 공포의 충격파를 퍼뜨립니다.', motion: '2H_Melee_Attack_Spin', pal: 'void_violet' },
      ult:  { ko: '심연의 낙하', short: '낙하', desc: '심연의 대검이 대지를 가릅니다.', motion: '2H_Melee_Attack_Slice', icon: 'war_scythe', pal: 'void_violet' }
    },
    vampire: {
      sig:  { ko: '붉은 만찬', short: '만찬',   desc: '붉은 참격으로 적의 기력을 빼앗습니다.', motion: '1H_Melee_Attack_Stab', pal: 'crimson_fury' },
      dash: { ko: '박쥐 돌진', short: '돌진',   desc: '박쥐 떼로 흩어져 돌진하며 지나가는 적의 기력을 빼앗습니다.', motion: 'Dodge_Forward', pal: 'crimson_fury' },
      nova: { ko: '피의 폭발', short: '폭발',   desc: '주변 360°에 붉은 충격파를 터뜨립니다.', motion: 'Cheer', pal: 'crimson_fury' },
      ult:  { ko: '핏빛 월광', short: '월광',   desc: '붉은 달빛이 적을 삼킵니다.', motion: '1H_Melee_Attack_Slice_Horizontal', icon: 'heart_hp', pal: 'crimson_fury' }
    },
    druid: {
      sig:    { ko: '대지의 가시', short: '가시', desc: '전방에 가시가 솟아나 적을 꿰뚫습니다.', motion: 'Spellcast_Shoot', pal: 'azure_steel' },
      volley: { ko: '가시 세례', short: '세례',  desc: '전방 먼 곳까지 가시가 솟아나 3연속으로 적을 꿰뚫습니다.', motion: 'Spellcast_Raise', pal: 'azure_steel' },
      heal:   { ko: '자연의 치유', short: '치유', desc: '체력을 20% 회복하고 주변 적을 가시로 밀쳐냅니다.', motion: 'Cheer', pal: 'azure_steel' },
      ult:    { ko: '세계수의 분노', short: '분노', desc: '대지가 갈라지고 세계수의 빛이 솟습니다.', motion: 'Spellcast_Raise', icon: 'emerald_shield', pal: 'azure_steel' }
    },
    cleric: {
      sig:    { ko: '천상의 축복', short: '축복', desc: '하늘의 빛으로 적을 정화합니다.', motion: 'Spellcast_Raise', pal: 'impact_amber' },
      volley: { ko: '축복의 빛', short: '빛',  desc: '전방 먼 곳까지 빛이 쏟아져 3연속 폭발합니다.', motion: 'Spellcast_Shoot', pal: 'impact_amber' },
      heal:   { ko: '치유의 기도', short: '치유', desc: '체력을 20% 회복하고 주변 적을 빛으로 정화합니다.', motion: 'Cheer', pal: 'impact_amber' },
      ult:    { ko: '대축복', short: '대축복',     desc: '거대한 빛기둥이 전장을 감쌉니다.', motion: 'Spellcast_Raise', icon: 'spell_tome', pal: 'impact_amber' }
    }
  };
  const DEFAULT_SLOTS = {
    knight: ['sig', 'dash', 'nova'], barbarian: ['sig', 'nova', 'dash'], mage: ['sig', 'volley', 'nova'], rogue: ['sig', 'dash', 'nova'],
    ranger: ['sig', 'volley', 'heal'], paladin: ['sig', 'dash', 'nova'], ninja: ['sig', 'dash', 'nova'], witch: ['sig', 'volley', 'nova'],
    blackknight: ['sig', 'dash', 'nova'], vampire: ['sig', 'dash', 'nova'], druid: ['sig', 'volley', 'heal'], cleric: ['sig', 'volley', 'heal']
  };
  const EXTRA_ORDER = ['sig', 'dash', 'nova', 'volley', 'heal'];

  /* ================================================================ 2) 조회 헬퍼 */
  function clsOf() { try { return (D.game && D.game.hero && D.game.hero.cls) || 'knight'; } catch (e) { return 'knight'; } }
  function defsOf(cls) { return CLASS_SKILLS[cls] || CLASS_SKILLS.knight; }
  function defaultSlots(cls) { return (DEFAULT_SLOTS[cls] || DEFAULT_SLOTS.knight).slice(); }
  function validKind(cls, id) { const t = defsOf(cls); return id === 'sig' ? !!t.sig : (id !== 'ult' && !!t[id]); }
  function poolKinds(cls) { const t = defsOf(cls); const out = []; for (const k of EXTRA_ORDER) if (t[k]) out.push(k); return out; }
  function clsColor(cls) { try { const c = (D.HERO_CLASSES[cls] || {}).color || '#bfe0ff'; return parseInt(String(c).replace('#', ''), 16) || 0xbfe0ff; } catch (e) { return 0xbfe0ff; } }
  function sakPal(cls) { try { return (D.Sakuga && D.Sakuga.palForClass && D.Sakuga.palForClass(cls)) || 'azure_steel'; } catch (e) { return 'azure_steel'; } }
  function prefersReduced() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }

  /* 저장 스키마: hero.skills (길이 3, 유효하지 않으면 클래스 기본값) · hero.skillId 는 슬롯① 과 동기(하위 호환) */
  function heroSkills(cls) {
    const h = D.game && D.game.hero;
    const defArr = (DEFAULT_SLOTS[cls] || DEFAULT_SLOTS.knight);
    if (!h) return defArr;
    let arr = h._v143Skills; const src = h.skills;
    const stale = !Array.isArray(arr) || arr._cls !== cls || !Array.isArray(src) || src.length < 3 || src[0] !== arr[0] || src[1] !== arr[1] || src[2] !== arr[2];
    if (stale) {
      arr = (Array.isArray(src) ? src.slice(0, 3) : defArr.slice());
      while (arr.length < 3) arr.push(defArr[arr.length]);
      arr = arr.map((id, i) => validKind(cls, id) ? id : defArr[i]);
      arr._cls = cls;
      h.skills = arr.slice();
      h._v143Skills = arr;
    }
    if (h.skillId !== arr[0]) h.skillId = arr[0];
    return arr;
  }
  function makeDef(cls, kind, slot) {
    const t = defsOf(cls); const raw = t[kind] || t.sig; const k = t[kind] ? kind : 'sig';
    const base = KIND[k] || KIND.sig;
    let icon;
    const ci = (CLASS_ICON[cls] || {})[k];
    if (k === 'sig') icon = ci || (D.SKILL_ICON && D.SKILL_ICON[cls]) || 'longsword';
    else if (k === 'ult') icon = ci || raw.icon || 'holy_hammer';
    else icon = ci || raw.icon || KIND_ICON[k] || 'sparkle_pop';
    const _li = loadoutIcon(cls, k);
    if (_li) icon = _li;   /* v171(#71142): 현재 장착 무기 계열 · 직업에 맞는 특수 스킬/ULT 아이콘 자동 매칭 */
    const short = raw.short || KIND_SHORT[k] || String(raw.ko || '').slice(0, 2);
    return { id: k, kind: k, ko: raw.ko, short: short, desc: raw.desc || '', motion: raw.motion || '1H_Melee_Attack_Chop', pal: raw.pal || null, icon: icon, mp: base.mp, cd: base.cd, mult: base.mult, slot: slot };
  }
  function slotDef(cls, i) { return makeDef(cls, heroSkills(cls)[i] || 'sig', i); }
  function ultDef(cls) { return makeDef(cls, 'ult', 'ult'); }

  /* ================================================================ 3) 쿨타임 · MP */
  /* v151 (#66845): 던전 모드도 v143 스킬 홀더 — 광장 Fd(W.field) 와 던전 G(W.dungeon) 를 모드에 따라 라우팅 */
  function modeOf() { return (D.app && D.app.mode) || ''; }
  function holder() {
    const mode = modeOf();
    if (mode === 'dungeon') { const G = W.dungeon; if (!G || !G.hero || !G.player) return null; return G; }
    const Fd = W.field; if (!Fd || !Fd.hero || !Fd.player) return null; return Fd;
  }
  function combatHolder() { const H = holder(); return H || W.field || null; }
  function cdsArr(Fd) { if (!Array.isArray(Fd._v143Cd)) Fd._v143Cd = [0, 0, 0]; return Fd._v143Cd; }
  function cdOf(Fd, i) { if (!Fd) return 0; if (i === 0) return Math.max(0, Fd.skillCd || 0); return Math.max(0, cdsArr(Fd)[i] || 0); }
  function setCd(Fd, i, v) { if (i === 0) Fd.skillCd = v; cdsArr(Fd)[i] = v; }
  function ultCdOf(Fd) { return Math.max(0, (Fd && Fd._v143UltCd) || 0); }
  function mpNow() { return (V && typeof V.mp === 'function') ? V.mp() : 0; }
  function mpMax() { return (V && typeof V.maxMp === 'function') ? V.maxMp() : 60; }
  function spendMp(n) { try { if (V && V.setMp) V.setMp(Math.max(0, mpNow() - n)); } catch (e) {} }

  /* 지연 발동 큐 (궁극기 파동 · 3연 폭발 · 시네마틱 해제) — tick 이 dt 로 감산 */
  const Q = [];
  function later(t, fn) { Q.push({ t: Math.max(0, +t || 0), fn: fn }); }

  /* ================================================================ 4) 3D 모션 · 연출 (링 0개) */
  function applyMotion(h, motion, dur) {
    try {
      if (!h || !motion || typeof h.play !== 'function') return false;
      const act = h.acts && h.acts[motion]; if (!act) return false;
      let clipDur = 0.8; try { clipDur = (act.getClip && act.getClip().duration) || 0.8; } catch (e) {}
      const ts = Math.max(1.0, Math.min(3.6, clipDur / Math.max(0.3, dur || 0.6)));
      h.play(motion, ts, true);
      h._motion = motion; try { h._atkName = motion; } catch (e) {}
      return true;
    } catch (e) { return false; }
  }
  /* v167: Sakuga 2D 스프라이트시트 → LowPolyVFX 3D 로우폴리(초승달 리본 · 불티 · 충격파). 처리했으면 true.
     LowPolyVFX 미탑재(단독 로드 · 구형 · Node 테스트)에서는 false → 기존 Sakuga 폴백(안전 강등 계약). */
  const SAK3D_COL = { impact_amber: 0xffd45e, azure_steel: 0x9fe8ff, crimson_fury: 0xff6a4a, void_violet: 0xc78bff, stone_dust: 0xd8c2a0 };
  const SAK3D_SLASH = { slash_horizontal: 1, slash_cross: 1, slash_rising: 1, slash_overhead: 1, slash_spin: 1, thrust_pierce: 1 };
  function lp3d() {
    try {
      const LP = (typeof window !== 'undefined' && window.LowPolyVFX) ? window.LowPolyVFX : (D.LowPolyVFX || null);
      if (!LP || typeof LP.attach !== 'function' || typeof LP.slashRibbon !== 'function' || typeof LP.sparks !== 'function') return null;
      return LP;
    } catch (e) { return null; }
  }
  /* v170(44508) — 스킬/ULT 전용 레벨 비례 VFX 계수 (Lv.1~2 0.52 → Lv.6+ 1.0→1.25) */
  function vfxK() { try { return (W && W._vfxLevelScale) ? W._vfxLevelScale() : 1; } catch (e) { return 1; } }
  function sak3d(opt) {
    try {
      const LP = lp3d(); const Fd = combatHolder(); const scene = Fd && Fd.scene;
      if (!LP || !scene) return false;
      opt = opt || {};
      const x = +opt.x || 0, y = opt.y == null ? 1.1 : +opt.y, z = +opt.z || 0;
      const col = SAK3D_COL[opt.pal] != null ? SAK3D_COL[opt.pal] : 0xffd45e;
      const lk = vfxK();
      const size = Math.max(0.4, (+opt.size || 3) * lk);
      const fx = String(opt.fx || '');
      const CNT = (n) => Math.max(1, Math.round(n * (0.5 + 0.5 * lk)));
      LP.attach(scene);
      if (SAK3D_SLASH[fx]) {
        const dir = (opt.rot != null ? +opt.rot : 0) + (opt.flip ? Math.PI : 0);
        LP.slashRibbon({ x: x, y: y - 0.15, z: z }, dir, { radius: Math.max(0.5, Math.min(4.5, size * 0.42)), width: Math.max(0.25, Math.min(1.2, size * 0.16)), arc: fx === 'slash_spin' ? 4.6 : 2.2, life: fx === 'slash_spin' ? 0.34 : 0.24, color: col, color2: 0xffffff, opacity: 0.88, levelK: lk });
        return true;
      }
      if (fx === 'critical_hit' || fx === 'hit_spark_heavy' || fx === 'hit_spark_light' || fx === 'impact_splash') {
        const heavy = fx === 'critical_hit' || fx === 'hit_spark_heavy';
        LP.sparks({ x: x, y: y, z: z }, { count: CNT(heavy ? 8 : 5), size: 0.16 * lk, power: heavy ? 1.2 : 1.05, life: 0.42, spread: 0.22, colors: [col, 0xffffff], levelK: lk });
        return true;
      }
      if (fx === 'ground_slam' || fx === 'ko_finisher') {
        try { const V14 = D.V144VFX; if (V14 && V14.shockwave) V14.shockwave(scene, x, z, { color: col, r0: 0.3, r1: Math.max(1.4, Math.min(6.5, size * 0.55)), life: 0.45, opacity: 0.85, y: 0.55 }); } catch (e) {}
        LP.sparks({ x: x, y: Math.max(0.5, y * 0.5), z: z }, { count: CNT(fx === 'ko_finisher' ? 12 : 8), size: 0.17 * lk, power: 1.25, life: 0.5, spread: 0.3, colors: [col, 0xffffff], levelK: lk });
        try { LP.smoke({ x: x, y: 0.25, z: z }, { count: Math.max(1, Math.round(3 * lk)), size: 0.34, power: 0.8, life: 0.75, spread: 0.3, levelK: lk }); } catch (e) {}
        return true;
      }
      if (fx === 'charge_aura' || fx === 'dash_burst') {
        LP.sparks({ x: x, y: y, z: z }, { count: CNT(fx === 'dash_burst' ? 6 : 5), size: 0.14 * lk, power: 1.0, life: 0.42, spread: 0.22, colors: fx === 'dash_burst' ? [0xd8c2a0, 0xffffff] : [col, 0xffffff], levelK: lk });
        return true;
      }
      LP.sparks({ x: x, y: y, z: z }, { count: CNT(5), size: 0.15 * lk, power: 1.05, life: 0.4, spread: 0.2, colors: [col, 0xffffff], levelK: lk });
      return true;
    } catch (e) { return false; }
  }
  /* v168: D.Sakuga.play 폴백 삭제 — 3D LowPolyVFX 단일 경로(2D 스프라이트 0). 미탑재 시 no-op. */
  function sak(opt) {
    try { sak3d(opt); } catch (e) {}
  }
  function burst(Fd, x, y, z, o) { try { if (Fd && Fd.fx && Fd.fx.burst) { const lk = vfxK(); o = o || {}; if (o.count != null) o.count = Math.max(1, Math.round(o.count * (0.5 + 0.5 * lk))); if (o.size != null) o.size = o.size * lk; if (o.lpSize == null) o.lpSize = Math.min(0.34, 0.24 * lk); o.levelK = lk; Fd.fx.burst(x, y, z, o); } } catch (e) {} }
  /* v144 — 궁극기 True-3D 연출(CPL.V144VFX): 3겹 볼륨 빛기둥 + 입체 십자 + 24fps 프랙탈 낙뢰 + 3D 아크 리본 + 사면체 파편 — 0.9~1.15초 선명 · 평면 링 0 */
  function ultVfx(Fd, cls, def, p, col) {
    try {
      const V14 = D.V144VFX;
      if (!V14 || !V14.ultimate || !Fd || !Fd.scene) return null;
      return V14.ultimate(Fd.scene, { cls: cls, x: p.x, z: p.z, facing: p.facing || 0, color: col, ko: def ? def.ko : '', levelK: vfxK() });
    } catch (e) { return null; }
  }
  function floatTxt(txt, x, y, z, col, big) { try { const H = combatHolder(); if (UI.floatTextWorld) UI.floatTextWorld(txt, x, y, z, col, H && H.cam, { big: !!big, dur: 0.95 }); } catch (e) {} }
  function rgbaOf(hex, a) { const r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255; return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')'; }
  function ultOverlay(def, cls) {
    try {
      const el = document.getElementById('v143UltFx'); if (!el) return;
      el.style.setProperty('--v143-ultc', rgbaOf(clsColor(cls), 0.62));
      const nm = document.getElementById('v143UltName'); if (nm) nm.textContent = def.ko;
      el.classList.add('on');
      /* v148: 3단계 시네마틱(총 1.26s) — 시네마틱 바·이름은 0.95s 까지 (3D 여운·착지 포즈는 1.26s 까지) */
      later(0.95, () => { try { el.classList.remove('on'); } catch (e) {} });
    } catch (e) {}
  }

  /* ================================================================ 5) 발동 */
  function cast(slot) {
    const _mode = modeOf();
    if (_mode !== 'field' && _mode !== 'dungeon') return { ok: false, reason: 'mode' };
    const Fd = holder(); const h = Fd && Fd.hero;
    if (!h) return { ok: false, reason: 'mode' };
    let g; try { g = W.heroGear(); } catch (e) { g = null; } if (!g) return { ok: false, reason: 'gear' };
    const cls = g.cls || clsOf();
    const isUlt = slot === 'ult';
    const idx = isUlt ? -1 : (slot | 0);
    const def = isUlt ? ultDef(cls) : slotDef(cls, idx);
    const cd = isUlt ? ultCdOf(Fd) : cdOf(Fd, idx);
    if (cd > 0) return { ok: false, reason: 'cd', cd: +cd.toFixed(2), slot: slot };
    /* MP 부족 — 토스트 금지(버튼 dim + aria-disabled 로만 알린다) */
    if (mpNow() < def.mp - 1e-6) { try { syncHud(); } catch (e) {} return { ok: false, reason: 'mp', cost: def.mp, mp: Math.round(mpNow()), slot: slot }; }
    /* v151 (#66845): 던전 모드 — 광장 전용 경로 대신 던전 직접 타격·MP·쿨·3D 이펙트 라우팅 */
    if (_mode === 'dungeon') return castDungeon(Fd, h, g, cls, def, slot);
    if (idx === 0) return castSlot0(Fd, h, g, cls, def);
    /* 궁극기는 평타/스킬 모션을 끊고 즉시 발동(응답성) — 보조 스킬은 기존 규칙(공격 동작 중 거부) 유지 */
    if (h._atkT > 0 && !isUlt) return { ok: false, reason: 'attack_busy', slot: slot };
    return isUlt ? castUlt(Fd, h, g, cls, def) : castExtra(Fd, h, g, cls, def, idx);
  }

  /* 슬롯① — 기존 v105 래퍼(내부: hero.js starterFieldAction(sig) / v105 castPoolSkill)에 위임.
     MP 소모량만 이 스킬의 def.mp 로 바꿔 끼우고, 끝나면 쿨타임·모션을 v143 값으로 덮어쓴다. */
  function castSlot0(Fd, h, g, cls, def) {
    const inner = _innerHeroFieldSkill;
    if (typeof inner !== 'function') return { ok: false, reason: 'noimpl' };
    const oldCost = V.SKILL_MP_COST;
    let r;
    try { V.SKILL_MP_COST = def.mp; r = inner.call(W); }
    catch (e) { r = { ok: false, reason: 'error' }; }
    finally { V.SKILL_MP_COST = oldCost; }
    if (r && r.ok) {
      try { skillSfx(def.kind, cls, _wkOf(h)); } catch (eS) {}   /* v170(#70835): 슬롯① 시전 효과음 */
      setCd(Fd, 0, def.cd);
      Fd.skillName = def.ko;
      if (def.kind === 'sig') { try { Fd.skillShotT = 0.35; } catch (e) {} }
      applyMotion(h, def.motion, Math.max(0.35, h._atkT || 0.62));
      try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {}
      r.slot = 0; r.cd = def.cd; r.mpCost = def.mp;
    }
    return r || { ok: false };
  }

  function castExtra(Fd, h, g, cls, def, slot) {
    const p = Fd.player, kind = def.kind;
    const pal = def.pal || sakPal(cls);
    const col = clsColor(cls);
    spendMp(def.mp);
    try { skillSfx(kind, cls, _wkOf(h)); } catch (eS) {}   /* v170(#70835): 보조 스킬(②③) 시전 효과음 — 종류·클래스별 차별 */
    setCd(Fd, slot, def.cd);
    Fd.skillName = def.ko;
    try { W.faceNearestEnemy && W.faceNearestEnemy(5.5); } catch (e) {}
    const fwdx = Math.sin(p.facing), fwdz = Math.cos(p.facing);
    const scope = { g: g, skill: true, seen: new Set(), dmg: Math.round(g.atk * ((KIND[kind] || KIND.nova).mult || 2.2)) };
    let hits = 0;
    const impact = (shape, mul) => {
      try {
        if (mul != null) scope.dmg = Math.round(g.atk * mul);
        const r = W.resolveStarterImpact && W.resolveStarterImpact(scope, shape);
        if (r && r.count) hits += r.count;
      } catch (e) {}
    };
    let dur = 0.6;

    if (kind === 'dash') {
      dur = 0.42;
      impact({ kind: 'area', x: p.x, z: p.z, range: 2.6 });
      const dist = 4.2, nx = p.x + fwdx * dist, nz = p.z + fwdz * dist;
      p.vx += fwdx * 16; p.vz += fwdz * 16; Fd.dodgeT = 0.22; Fd.dodgeVX = fwdx * 16; Fd.dodgeVZ = fwdz * 16;
      impact({ kind: 'area', x: nx, z: nz, range: 3.4 });
      sak({ fx: 'dash_burst', x: p.x, y: 0.4, z: p.z, pal: 'stone_dust', size: 2.6, flip: fwdx < -0.08 });
      sak({ fx: 'slash_cross', x: nx, y: 1.2, z: nz, pal: pal, size: 4.2, flip: fwdx < -0.08 });
      burst(Fd, nx, 1.0, nz, { color: col, count: 22, speed: 3.4, up: 2.0, size: 0.3, life: 0.5, tex: 'star_08' });
      Fd.hitstop = Math.max(Fd.hitstop || 0, 0.05);
      applyMotion(h, def.motion, 0.36);
      h._atkT = 0.38;
    } else if (kind === 'nova') {
      dur = 0.62;
      impact({ kind: 'area', x: p.x, z: p.z, range: 4.4 });
      sak({ fx: 'ground_slam', x: p.x, y: 1.0, z: p.z, pal: pal, size: 5.4 });
      burst(Fd, p.x, 1.0, p.z, { color: col, count: 26, speed: 4.2, up: 2.2, size: 0.34, life: 0.55, tex: 'star_01' });
      Fd.hitstop = Math.max(Fd.hitstop || 0, 0.06); Fd.heroSquash = 0.6; Fd.heroSquashDir = -1;
      applyMotion(h, def.motion, dur);
      h._atkT = dur;
    } else if (kind === 'volley') {
      dur = 0.62;
      [2.4, 4.6, 6.8].forEach((d, k) => {
        const tx = p.x + fwdx * d, tz = p.z + fwdz * d;
        later(k * 0.09, () => {
          impact({ kind: 'area', x: tx, z: tz, range: 2.6 }, (KIND.volley.mult));
          sak({ fx: cls === 'ranger' ? 'thrust_pierce' : 'slash_rising', x: tx, y: 1.2, z: tz, pal: pal, size: 3.0 });
          burst(Fd, tx, 1.1, tz, { color: col, count: 14, speed: 2.8, up: 2.4, size: 0.3, life: 0.5, tex: 'star_06' });
        });
      });
      Fd.hitstop = Math.max(Fd.hitstop || 0, 0.05);
      applyMotion(h, def.motion, dur);
      h._atkT = dur;
    } else if (kind === 'heal') {
      dur = 0.6;
      const heal = Math.ceil((p.maxHp || 100) * 0.2); p.hp = Math.min(p.maxHp, p.hp + heal);
      impact({ kind: 'area', x: p.x, z: p.z, range: 3.6 });
      sak({ fx: 'charge_aura', x: p.x, y: 1.1, z: p.z, pal: 'impact_amber', size: 3.4, loop: true, dur: 0.7, fade: true });
      burst(Fd, p.x, 1.2, p.z, { color: 0xA8F2A0, count: 20, speed: 2.2, up: 2.8, size: 0.3, life: 0.7, tex: 'star_08' });
      floatTxt('+' + heal, p.x, 2.4, p.z, '#7CE86A', true);
      try { Sfx().rest && Sfx().rest(); } catch (e) {}
      applyMotion(h, def.motion, dur);
      h._atkT = dur;
    }

    Fd.kick = Math.max(Fd.kick || 0, 0.42);
    Fd.flashI = Math.max(Fd.flashI || 0, 0.26);
    if (hits > 0) {
      try { h._hitPunch = Math.max(h._hitPunch || 0, 0.16); h._hitPunchT = 0.12; } catch (e) {}
      try { Sfx().hit && Sfx().hit(true, 2, 'flesh', 3, W.audioWeaponKey ? W.audioWeaponKey(h) : ''); } catch (e) {}
    }
    try { Sfx().whoosh && Sfx().whoosh(2, W.audioWeaponKey ? W.audioWeaponKey(h) : ''); } catch (e) {}
    try { if (kind !== 'heal') { Sfx().ult && Sfx().ult(); Sfx().spell && Sfx().spell(); } } catch (e) {}
    floatTxt(def.ko + '!', p.x, 2.2, p.z, '#ffe033', true); /* v183 (#44722): 별표 제거 */
    try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {}
    return { ok: true, slot: slot, skill: def.ko, kind: kind, cd: def.cd, mp: def.mp, motion: def.motion, hits: hits };
  }

  function castUlt(Fd, h, g, cls, def) {
    const p = Fd.player;
    const pal = def.pal || sakPal(cls);
    const col = clsColor(cls);
    const reduced = prefersReduced();
    spendMp(def.mp);
    Fd._v143UltCd = def.cd;
    try { skillSfx('ult', cls, _wkOf(h)); } catch (eS) {}   /* v170(#70835): ULT 시전 — 묵직한 폭발음(ult+thud+ultBoom) */
    Fd.skillName = def.ko;
    try { W.faceNearestEnemy && W.faceNearestEnemy(6.5); } catch (e) {}
    const fwdx = Math.sin(p.facing), fwdz = Math.cos(p.facing);
    const wave = (k) => {
      try {
        const sc = { g: g, skill: true, seen: new Set(), dmg: Math.round(g.atk * KIND.ult.mult * (k === 0 ? 1 : 0.32)) };
        if (W.resolveStarterImpact) W.resolveStarterImpact(sc, { kind: 'area', x: p.x + (k ? fwdx * 0.6 : 0), z: p.z + (k ? fwdz * 0.6 : 0), range: 5.5 });
      } catch (e) {}
    };
    /* v148 — 3단계 시네마틱(① 전조 0.38s → ② 폭발 0.15s + 히트스탑 0.08s → ③ 여운 홀드 0.65s = 1.26s) 모듈이 있으면 연출 전체를 위임 */
    const CV = D.V148ULT;
    if (CV && typeof CV.begin === 'function') {
      try {
        CV.begin({
          Fd: Fd, hero: h, gear: g, cls: cls, def: def, x: p.x, z: p.z, facing: p.facing || 0,
          color: col, pal: pal, reduced: reduced, wave: wave, sak: sak, burst: burst, floatTxt: floatTxt,
          ultOverlay: ultOverlay, applyMotion: applyMotion, later: later,
          weaponKey: (W.audioWeaponKey ? W.audioWeaponKey(h) : '')
        });
        try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {}
        return { ok: true, slot: 'ult', skill: def.ko, kind: 'ult', cd: def.cd, mp: def.mp, motion: def.motion, reduced: reduced, cinema: 148 };
      } catch (e) { /* 시네마틱 실패 시 레거시 경로로 폴백 */ }
    }
    /* 이하 레거시(단독 로드·시네마틱 모듈 미탑재 폴백) — 발동 연출 0.45s — 월드 슬로우 · 무적 0.4s · 카메라 줌 -12% · 시네마틱 바/비네트 · 전용 3D 모션 */
    Fd.slowmoT = Math.max(Fd.slowmoT || 0, 0.26);
    Fd.invulnT = Math.max(Fd.invulnT || 0, 0.4);
    Fd.hitstop = Math.max(Fd.hitstop || 0, 0.08);
    Fd.flashI = Math.max(Fd.flashI || 0, 0.5);
    Fd.kick = Math.max(Fd.kick || 0, 0.6);
    Fd.heroSquash = 0.7; Fd.heroSquashDir = -1;
    applyMotion(h, def.motion, 0.7);
    h._atkT = 0.7;
    ultOverlay(def, cls);
    /* v144 — 12직업 궁극기 전용 True-3D 이펙트를 월드 scene 에 0.9~1.2초간 표시(평면 링 0) */
    try { ultVfx(Fd, cls, def, p, col); } catch (e) {}
    if (!reduced) {
      try {
        const prev = Fd.camDist; const base = prev == null ? 13.6 : prev;
        Fd.camDist = Math.max(3.5, base * 0.88);
        later(0.34, () => { try { Fd.camDist = prev; } catch (e) {} });
      } catch (e) {}
    }
    wave(0);
    later(0.16, () => wave(1));
    later(0.32, () => wave(2));
    /* Layer B/C 대체 — Sakuga 스프라이트 + 파티클 (링 0개 원칙) */
    sak({ fx: 'ko_finisher', x: p.x, y: 1.1, z: p.z, pal: pal, size: 6.4 });
    sak({ fx: 'slash_cross', x: p.x + fwdx * 1.6, y: 1.2, z: p.z + fwdz * 1.6, pal: pal, size: 5.4, flip: fwdx < -0.08 });
    sak({ fx: 'ground_slam', x: p.x, y: 0.6, z: p.z, pal: pal, size: 6.8 });
    sak({ fx: 'critical_hit', x: p.x + fwdx * 1.2, y: 1.1, z: p.z + fwdz * 1.2, pal: 'impact_amber', size: 4.4 });
    burst(Fd, p.x, 1.0, p.z, { color: col, count: 34, speed: 5.0, up: 3.0, size: 0.36, life: 0.7, tex: 'star_01' });
    later(0.16, () => burst(Fd, p.x + fwdx * 1.4, 1.1, p.z + fwdz * 1.4, { color: 0xfff2c4, count: 22, speed: 4.4, up: 2.6, size: 0.32, life: 0.6, tex: 'star_06' }));
    later(0.32, () => burst(Fd, p.x, 0.9, p.z, { color: 0xffffff, count: 26, speed: 4.8, up: 2.4, size: 0.34, life: 0.6, tex: 'star_08' }));
    try { Sfx().ult && Sfx().ult(); Sfx().spell && Sfx().spell(); Sfx().whoosh && Sfx().whoosh(2, W.audioWeaponKey ? W.audioWeaponKey(h) : ''); } catch (e) {}
    /* 이름은 시네마틱 오버레이(#v143UltName) 한 곳에서만 — 월드 플로팅과 이중 표기하지 않는다 */
    try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {}
    return { ok: true, slot: 'ult', skill: def.ko, kind: 'ult', cd: def.cd, mp: def.mp, motion: def.motion, reduced: reduced };
  }

  /* ================================================================ 5-b) v151 (#66845): 던전 모드 스킬 라우팅
     기존 v143 cast/useUlt/tick 은 광장 Fd(W.field) 전용이라 mode-dungeon 에서 완전히 무시됐다.
     던전에서는 W.dungeonDealAoe 로 직접 타격(몹·보스) · MP 차감 · 쿨타임 · 3D 이펙트(V144·Sakuga·파티클) · 카메라 쉐이크까지 연결한다. */
  function dgAoe(x, z, r, dmg, opts) {
    try { return W.dungeonDealAoe ? W.dungeonDealAoe(x, z, r, dmg, opts || {}) : { mobs: 0, boss: false, total: 0 }; }
    catch (e) { return { mobs: 0, boss: false, total: 0 }; }
  }
  function castDungeon(G, h, g, cls, def, slot) {
    if (!G || G.state !== 'play' || !G.player || !G.scene) return { ok: false, reason: 'state' };
    const p = G.player;
    const isUlt = slot === 'ult';
    const pal = def.pal || sakPal(cls);
    const col = clsColor(cls);
    const atk = g.atk || 12;
    spendMp(def.mp);
    if (!isUlt) { try { skillSfx(def.kind, cls, _wkOf(h)); } catch (eS) {} }   /* v170(#70835): 던전 스킬(①~③) 시전 효과음 */
    if (isUlt) G._v143UltCd = def.cd; else setCd(G, slot | 0, def.cd);
    G.skillName = def.ko;
    try { W.faceNearestEnemy && W.faceNearestEnemy(isUlt ? 6.5 : 5.5); } catch (e) {}
    const fwdx = Math.sin(p.facing || 0), fwdz = Math.cos(p.facing || 0);
    if (isUlt) return castDungeonUlt(G, h, g, cls, def, pal, col, atk, fwdx, fwdz);
    let hits = 0, dur = 0.6;
    const hit = (x, z, r, mult, opts) => {
      const res = dgAoe(x, z, r, Math.max(1, Math.round(atk * mult)), opts || {});
      hits += (res.mobs || 0) + (res.boss ? 1 : 0);
      return res;
    };
    if (def.kind === 'sig') {
      dur = 0.55;
      const ranged = (cls === 'mage' || cls === 'witch' || cls === 'cleric');
      hit(p.x, p.z, ranged ? 6.0 : 5.2, KIND.sig.mult, { arc: 0.05, facing: p.facing || 0, color: col });
      sak({ fx: cls === 'barbarian' ? 'ground_slam' : (cls === 'mage' || cls === 'witch' || cls === 'cleric') ? 'slash_spin' : 'slash_cross', x: p.x + fwdx * 2.0, y: 1.3, z: p.z + fwdz * 2.0, pal: pal, size: 6.0 });
      sak({ fx: 'critical_hit', x: p.x + fwdx * 2.0, y: 1.6, z: p.z + fwdz * 2.0, pal: 'impact_amber', size: 4.2 });
      burst(G, p.x + fwdx * 2.0, 1.2, p.z + fwdz * 2.0, { color: col, count: 24, speed: 4.4, up: 2.8, size: 0.38, life: 0.6, tex: 'star' });
      G.camShake = Math.max(G.camShake || 0, 0.32);
      G.heroSquash = 0.6; G.heroReactT = 0.35; G.heroReactKind = 'victory';
    } else if (def.kind === 'dash') {
      dur = 0.42;
      hit(p.x, p.z, 2.6, KIND.dash.mult, { color: col });
      const dist = 4.2, nx = p.x + fwdx * dist, nz = p.z + fwdz * dist;
      if (G.canWalk && G.canWalk(nx, p.z)) p.x = nx;
      if (G.canWalk && G.canWalk(p.x, nz)) p.z = nz;
      G.dodgeT = Math.max(G.dodgeT || 0, 0.22);
      try { if (W.spawnDashGhost) W.spawnDashGhost('dungeon', 2); } catch (e) {}
      hit(p.x, p.z, 3.4, KIND.dash.mult, { color: col });
      sak({ fx: 'dash_burst', x: p.x, y: 0.4, z: p.z, pal: 'stone_dust', size: 2.6, flip: fwdx < -0.08 });
      sak({ fx: 'slash_cross', x: p.x + fwdx * 0.4, y: 1.2, z: p.z + fwdz * 0.4, pal: pal, size: 4.2, flip: fwdx < -0.08 });
      burst(G, p.x, 1.0, p.z, { color: col, count: 22, speed: 3.4, up: 2.0, size: 0.3, life: 0.5, tex: 'star_08' });
      G.hitstopT = Math.max(G.hitstopT || 0, 0.05);
      G.camShake = Math.max(G.camShake || 0, 0.28);
      G.heroSquash = 0.6; G.heroReactT = 0.25;
    } else if (def.kind === 'nova') {
      dur = 0.62;
      hit(p.x, p.z, 4.4, KIND.nova.mult, { color: col, knock: 1.8 });
      sak({ fx: 'ground_slam', x: p.x, y: 1.0, z: p.z, pal: pal, size: 5.4 });
      burst(G, p.x, 1.0, p.z, { color: col, count: 26, speed: 4.2, up: 2.2, size: 0.34, life: 0.55, tex: 'star_01' });
      G.hitstopT = Math.max(G.hitstopT || 0, 0.06);
      G.camShake = Math.max(G.camShake || 0, 0.42);
      G.heroSquash = 0.6; G.heroReactT = 0.4;
    } else if (def.kind === 'volley') {
      dur = 0.62;
      [2.4, 4.6, 6.8].forEach((d, k) => {
        const tx = p.x + fwdx * d, tz = p.z + fwdz * d;
        later(k * 0.09, () => {
          try { if (modeOf() !== 'dungeon' || W.dungeon !== G || G.state !== 'play') return; } catch (e) { return; }
          const res = dgAoe(tx, tz, 2.6, Math.max(1, Math.round(atk * KIND.volley.mult)), { color: col });
          hits += (res.mobs || 0) + (res.boss ? 1 : 0);
          sak({ fx: cls === 'ranger' ? 'thrust_pierce' : 'slash_rising', x: tx, y: 1.2, z: tz, pal: pal, size: 3.0 });
          burst(G, tx, 1.1, tz, { color: col, count: 14, speed: 2.8, up: 2.4, size: 0.3, life: 0.5, tex: 'star_06' });
        });
      });
      G.hitstopT = Math.max(G.hitstopT || 0, 0.05);
      G.camShake = Math.max(G.camShake || 0, 0.3);
      G.heroReactT = 0.35;
    } else if (def.kind === 'heal') {
      dur = 0.6;
      const heal = Math.ceil((p.maxHp || 100) * 0.2); p.hp = Math.min(p.maxHp, p.hp + heal);
      dgAoe(p.x, p.z, 3.6, 0, { knock: 1.6 });
      sak({ fx: 'charge_aura', x: p.x, y: 1.1, z: p.z, pal: 'impact_amber', size: 3.4, loop: true, dur: 0.7, fade: true });
      burst(G, p.x, 1.2, p.z, { color: 0xA8F2A0, count: 20, speed: 2.2, up: 2.8, size: 0.3, life: 0.7, tex: 'star_08' });
      floatTxt('+' + heal, p.x, 2.4, p.z, '#7CE86A', true);
      try { Sfx().rest && Sfx().rest(); } catch (e) {}
      G.heroReactT = 0.4; G.heroSquash = 0.5;
    }
    applyMotion(h, def.motion, dur);
    h._atkT = Math.max(h._atkT || 0, dur);
    if (hits > 0) {
      try { h._hitPunch = Math.max(h._hitPunch || 0, 0.16); h._hitPunchT = 0.12; } catch (e) {}
      try { Sfx().hit && Sfx().hit(true, 2, 'flesh', 3, W.audioWeaponKey ? W.audioWeaponKey(h) : ''); } catch (e) {}
    }
    try { Sfx().whoosh && Sfx().whoosh(2, W.audioWeaponKey ? W.audioWeaponKey(h) : ''); } catch (e) {}
    try { if (def.kind !== 'heal') { Sfx().ult && Sfx().ult(); Sfx().spell && Sfx().spell(); } } catch (e) {}
    try { if (D.game && D.game.settings && D.game.settings.vibration !== false && navigator.vibrate) navigator.vibrate(def.kind === 'dash' ? 14 : 24); } catch (e) {}
    floatTxt(def.ko + '!', p.x, 2.2, p.z, '#ffe033', true); /* v183 (#44722): 별표 제거 */
    try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {}
    try { syncHud(); } catch (e) {}
    return { ok: true, slot: slot, skill: def.ko, kind: def.kind, cd: def.cd, mp: def.mp, motion: def.motion, hits: hits, mode: 'dungeon' };
  }
  function castDungeonUlt(G, h, g, cls, def, pal, col, atk, fwdx, fwdz) {
    const p = G.player;
    const reduced = prefersReduced();
    try { skillSfx('ult', cls, _wkOf(h)); } catch (eS) {}   /* v170(#70835): 던전 ULT 시전 — 묵직한 폭발음 */
    let accent = col; try { const C = D.V148ULT && D.V148ULT.CLS_CFG && D.V148ULT.CLS_CFG[cls]; if (C && C.accent != null) accent = C.accent; } catch (e) {}
    const dmgBase = Math.max(1, Math.round(atk * KIND.ult.mult));
    const wave = (k) => {
      try { if (modeOf() !== 'dungeon' || W.dungeon !== G || G.state !== 'play') return; } catch (e) { return; }
      const d = k === 0 ? dmgBase : Math.max(1, Math.round(dmgBase * 0.32));
      dgAoe(p.x + (k ? fwdx * 0.6 : 0), p.z + (k ? fwdz * 0.6 : 0), 5.5, d, { color: col });
    };
    G.dodgeT = Math.max(G.dodgeT || 0, 0.9);      /* 궁극기 무적 */
    G.hitstopT = Math.max(G.hitstopT || 0, 0.04);
    G.camShake = Math.max(G.camShake || 0, 0.35);
    G.heroSquash = 0.7; G.heroReactT = 0.5; G.heroReactKind = 'victory';
    applyMotion(h, def.motion, 0.7); h._atkT = Math.max(h._atkT || 0, 0.75);
    ultOverlay(def, cls);
    wave(0);
    const impactAt = 0.38;
    later(impactAt, () => {
      try { if (modeOf() !== 'dungeon' || W.dungeon !== G || G.state !== 'play') return; } catch (e) { return; }
      G.hitstopT = Math.max(G.hitstopT || 0, 0.08);
      G.camShake = Math.max(G.camShake || 0, 0.8);
      try {
        const V = D.V144VFX;
        if (V && G.scene) {
          if (typeof V.ultimate === 'function') V.ultimate(G.scene, { cls: cls, x: p.x, z: p.z, facing: p.facing || 0, color: col, ko: def.ko || '', life: 0.86, levelK: vfxK() });
          if (typeof V.shockwave === 'function') V.shockwave(G.scene, p.x, p.z, { color: accent, r0: 0.5, r1: 5.2 * vfxK(), life: 0.5, y: 0.5 });
          if (typeof V.createSparkBurst === 'function') { V.createSparkBurst({ x: p.x, y: 1.0, z: p.z, scene: G.scene }, accent, 20); }
          if (typeof V.strike === 'function' && (cls === 'knight' || cls === 'paladin' || cls === 'witch' || cls === 'cleric')) {
            V.strike(G.scene, { x: p.x + 1.8, y: 9.4, z: p.z + fwdz * 0.6 }, { x: p.x + 1.8, y: 0.2, z: p.z + fwdz * 0.6 }, { color: accent, width: 0.3, amp: 0.2, life: 0.3, seed: 411 });
            V.strike(G.scene, { x: p.x - 1.8, y: 9.4, z: p.z - fwdz * 0.6 }, { x: p.x - 1.8, y: 0.2, z: p.z - fwdz * 0.6 }, { color: 0xfff4c2, width: 0.26, amp: 0.2, life: 0.26, seed: 523 });
          }
        }
      } catch (e) {}
      sak({ fx: 'ko_finisher', x: p.x, y: 1.1, z: p.z, pal: pal, size: 7.0 });
      sak({ fx: 'ground_slam', x: p.x, y: 0.6, z: p.z, pal: pal, size: 6.8 });
      sak({ fx: 'slash_cross', x: p.x + fwdx * 1.6, y: 1.2, z: p.z + fwdz * 1.6, pal: pal, size: 5.4, flip: fwdx < -0.08 });
      sak({ fx: 'critical_hit', x: p.x + fwdx * 1.2, y: 1.1, z: p.z + fwdz * 1.2, pal: 'impact_amber', size: 4.4 });
      burst(G, p.x, 1.0, p.z, { color: col, count: 34, speed: 5.0, up: 3.0, size: 0.36, life: 0.7, tex: 'star_01' });
      burst(G, p.x + fwdx * 1.4, 1.1, p.z + fwdz * 1.4, { color: 0xfff2c4, count: 22, speed: 4.4, up: 2.6, size: 0.32, life: 0.6, tex: 'star_06' });
      try { Sfx().hit && Sfx().hit(true, 3, 'flesh', 3); Sfx().thud && Sfx().thud(); } catch (e) {}
      try { if (navigator.vibrate && D.game && D.game.settings && D.game.settings.vibration !== false) navigator.vibrate([24, 30, 46]); } catch (e) {}
    });
    later(impactAt + 0.02, () => wave(1));
    later(impactAt + 0.10, () => wave(2));
    try { Sfx().spell && Sfx().spell(); } catch (e) {}
    try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {}
    try { syncHud(); } catch (e) {}
    return { ok: true, slot: 'ult', skill: def.ko, kind: 'ult', cd: def.cd, mp: def.mp, motion: def.motion, reduced: reduced, cinema: 151, mode: 'dungeon' };
  }

  /* ================================================================ 6) HUD 동기화 */
  const HUD = [
    { btn: 'btnSkill', cd: 'skillCdTxt', cost: 'skillMpCost', slot: 0 },
    { btn: 'btnSkill2', cd: 'skillCdTxt2', cost: 'skillMpCost2', slot: 1 },
    { btn: 'btnSkill3', cd: 'skillCdTxt3', cost: 'skillMpCost3', slot: 2 }
  ];
  function setTxt(el, v) { if (el && el.textContent !== v) el.textContent = v; }
  function setVar(el, k, v) { try { if (el && el.style && el.style.getPropertyValue(k) !== v) el.style.setProperty(k, v); } catch (e) {} }
  function toggle(el, c, on) { try { if (el && el.classList.contains(c) !== !!on) el.classList.toggle(c, !!on); } catch (e) {} }

  function syncHud() {
    try {
      const cls = clsOf(); const _mode = modeOf(); const Fd = (_mode === 'dungeon') ? (W.dungeon || null) : W.field; const inField = !!(_mode === 'field' || _mode === 'dungeon');
      const mp = mpNow();
      for (let i = 0; i < HUD.length; i++) {
        const cfg = HUD[i]; const btn = document.getElementById(cfg.btn); if (!btn) continue;
        const def = slotDef(cls, cfg.slot);
        const label = def.ko + ' · 길게 눌러 스킬 편성';
        if (btn.getAttribute('aria-label') !== label) { btn.setAttribute('aria-label', label); btn.title = def.ko; }
        /* v161 병렬4: 48슬롯 고유 인라인 SVG (D.V161SkillIcons) 우선 — 없으면 기존 치비 PNG 폴백 */
        var _v161ico = (D.V161SkillIcons && D.V161SkillIcons.cssUrl) ? D.V161SkillIcons.cssUrl(cls, def.kind) : null;
        setVar(btn, '--v143-ico', _v161ico || ('url("' + CHIBI + def.icon + '.png' + VER + '")'));
        const cd = (Fd && inField) ? cdOf(Fd, cfg.slot) : 0;
        const ready = cd <= 0;
        const mpOk = mp >= def.mp - 1e-6;
        toggle(btn, 'ready', ready);
        toggle(btn, 'lowmp', ready && !mpOk);
        btn.setAttribute('aria-disabled', (ready && mpOk) ? 'false' : 'true');
        const pct = Math.round(clamp(1 - cd / Math.max(0.1, def.cd), 0, 1) * 100);
        setVar(btn, '--gds-cd', (100 - pct) + '%');
        setTxt(document.getElementById(cfg.cd), ready ? '' : String(Math.ceil(cd)));
        const costEl = document.getElementById(cfg.cost);
        if (costEl) { setTxt(costEl, 'MP ' + def.mp); toggle(costEl, 'short', !mpOk); }
        /* v151: 던전 슬롯① 쿨 부채꼴 — v92 의 던전 고정 6초 나눗셈 대신 실제 쿨(def.cd) 기준으로 덮어쓴다 */
        if (cfg.slot === 0 && _mode === 'dungeon') { const sf = document.getElementById('skillFill'); if (sf) sf.style.width = pct + '%'; }
      }
      const ub = document.getElementById('btnUlt');
      if (ub) {
        const ud = ultDef(cls);
        const ulabel = ud.ko + ' · 궁극기 (MP 가득 시 발동)';
        if (ub.getAttribute('aria-label') !== ulabel) { ub.setAttribute('aria-label', ulabel); ub.title = ud.ko; }
        var _v161ultIco = (D.V161SkillIcons && D.V161SkillIcons.cssUrl) ? D.V161SkillIcons.cssUrl(cls, 'ult') : null;
        setVar(ub, '--v143-ico', _v161ultIco || ('url("' + CHIBI + ud.icon + '.png' + VER + '")'));
        const ucd = (Fd && inField) ? ultCdOf(Fd) : 0;
        const charged = mp >= ud.mp - 1e-6;
        const uReady = ucd <= 0 && charged;
        toggle(ub, 'ready', uReady);
        toggle(ub, 'lowmp', ucd <= 0 && !charged);
        ub.setAttribute('aria-disabled', uReady ? 'false' : 'true');
        const upct = Math.round(clamp(1 - ucd / Math.max(0.1, ud.cd), 0, 1) * 100);
        setVar(ub, '--gds-cd', (100 - upct) + '%');
        setVar(ub, '--v143-charge', Math.round(clamp(mp / Math.max(1, mpMax()), 0, 1) * 100) + '%');
        setTxt(document.getElementById('ultCdTxt'), ucd > 0 ? String(Math.ceil(ucd)) : '');
        const ut = document.getElementById('ultTag'); if (ut) toggle(ut, 'short', !charged);
      }
    } catch (e) {}
  }

  /* ================================================================ 7) 프레임 tick (쿨 감산 · 지연 큐 · HUD) */
  let _syncT = 0;
  function tick(dt) {
    dt = Math.min(0.06, dt || 0.016);
    /* v148 — 궁극기 3단계 시네마틱 타임라인(전조 → 폭발 → 여운) 진행 */
    try { const C148 = D.V148ULT; if (C148 && C148.update && !C148.hold) C148.update(dt); } catch (e) {}
    /* v144 — 필드에서도 궁극기 True-3D 연출(빛기둥·십자·낙뢰·아크·파편)이 0.9~1.2초 진행·페이드·정리되도록 매 프레임 갱신 */
    try { const V14 = D.V144VFX; if (V14 && V14.update) V14.update(dt); } catch (e) {}
    const _tickMode = modeOf();
    const Fd = (_tickMode === 'dungeon') ? W.dungeon : W.field;
    if (Fd && (_tickMode === 'field' || _tickMode === 'dungeon')) {
      const cds = cdsArr(Fd);
      for (let i = 1; i < 3; i++) if (cds[i] > 0) cds[i] = Math.max(0, cds[i] - dt);
      if (Fd._v143UltCd > 0) Fd._v143UltCd = Math.max(0, Fd._v143UltCd - dt);
    }
    for (let i = Q.length - 1; i >= 0; i--) {
      const q = Q[i]; q.t -= dt;
      if (q.t <= 0) { Q.splice(i, 1); try { q.fn(); } catch (e) {} }
    }
    _syncT -= dt;
    if (_syncT <= 0) { _syncT = 0.1; try { syncHud(); } catch (e) {} }
  }

  /* ================================================================ 8) 스킬 편성 시트 */
  let _sheetSlot = 0;
  function assignSlot(slot, id) {
    const cls = clsOf(); if (!validKind(cls, id)) return false;
    const arr = heroSkills(cls).slice();
    const prev = arr[slot]; const ex = arr.indexOf(id);
    arr[slot] = id;
    if (ex >= 0 && ex !== slot) arr[ex] = prev; /* 중복 선택 = 자리 교체 */
    const h = D.game.hero; h.skills = arr; h._v143Skills = null;
    heroSkills(cls);
    try { D.save && D.save(); } catch (e) {}
    try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {}
    try { renderSheet(); } catch (e) {}
    try { Sfx().uiConfirm && Sfx().uiConfirm(); } catch (e) {}
    return true;
  }
  function renderSheet() {
    const el = document.getElementById('v143SkillSheet'); if (!el || !el.classList.contains('open')) return;
    const cls = clsOf(); const cd = (D.HERO_CLASSES && D.HERO_CLASSES[cls]) || { ko: '모험가' };
    const arr = heroSkills(cls); const kinds = poolKinds(cls); const ud = ultDef(cls);
    let html = '<div class="v143-ss-card"><div class="v143-ss-head"><b>' + esc(cd.ko || '모험가') + ' 스킬 편성</b><button type="button" class="v143-ss-close" data-v143-close aria-label="닫기"><svg class="v162-gl v162-gl-close" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button></div>' +
      '<p class="v143-ss-sub">슬롯 ①②③ 에 액티브 스킬을 배치하세요. 스킬마다 MP 소모·쿨타임이 다릅니다. 같은 스킬을 고르면 자리가 바뀝니다.</p>';
    for (let i = 0; i < 3; i++) {
      const cur = slotDef(cls, i);
      html += '<div class="v143-ss-row" data-v143-row="' + i + '"><div class="v143-ss-rowh"><span class="v143-ss-badge">' + ['①', '②', '③'][i] + '</span><b>' + esc(cur.ko) + '</b><small>MP ' + cur.mp + ' · 쿨 ' + cur.cd + '초</small></div><div class="v143-ss-opts">';
      for (let k = 0; k < kinds.length; k++) {
        const d = makeDef(cls, kinds[k], i);
        html += '<button type="button" class="v143-ss-opt' + (arr[i] === kinds[k] ? ' on' : '') + '" data-v143-slot="' + i + '" data-v143-kind="' + kinds[k] + '"><img src="' + (((D.V161SkillIcons && D.V161SkillIcons.src) ? D.V161SkillIcons.src(cls, d.kind) : null) || (CHIBI + d.icon + '.png' + VER)) + '" alt=""><span class="t"><b>' + esc(d.ko) + '</b><small>MP ' + d.mp + ' · ' + d.cd + '초</small></span></button>';
      }
      html += '</div><p class="v143-ss-desc">' + esc(cur.desc || '') + '</p></div>';
    }
    html += '<div class="v143-ss-row ult"><div class="v143-ss-rowh"><span class="v143-ss-badge">ULT</span><b>' + esc(ud.ko) + '</b><small>MP ' + ud.mp + ' (가득) · 쿨 ' + ud.cd + '초</small></div><p class="v143-ss-desc">' + esc(ud.desc || '') + ' — 궁극기는 클래스 전용으로 고정됩니다.</p></div></div>';
    el.innerHTML = html;
  }
  function openSheet(slot) {
    let el = document.getElementById('v143SkillSheet');
    if (!el) {
      el = document.createElement('div'); el.id = 'v143SkillSheet'; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el);
      el.addEventListener('pointerdown', (e) => {
        if (e.target === el || (e.target.closest && e.target.closest('[data-v143-close]'))) { e.preventDefault(); closeSheet(); return; }
        const b = e.target.closest && e.target.closest('[data-v143-kind]');
        if (b) { e.preventDefault(); e.stopPropagation(); _sheetSlot = +b.getAttribute('data-v143-slot') || 0; assignSlot(_sheetSlot, b.getAttribute('data-v143-kind')); }
      });
    }
    _sheetSlot = (slot === 'ult') ? 0 : ((slot | 0) % 3);
    el.classList.add('open'); el.setAttribute('aria-hidden', 'false');
    renderSheet();
    try { Sfx().uiOpen && Sfx().uiOpen(); } catch (e) {}
  }
  function closeSheet() { const el = document.getElementById('v143SkillSheet'); if (el) { el.classList.remove('open'); el.setAttribute('aria-hidden', 'true'); } }

  /* ================================================================ 9) 버튼 바인딩 · 부팅 */
  function bindSlotBtn(btn, slot) {
    if (!btn || btn._v143bound) return; btn._v143bound = 1;
    let hold = null, longPress = false;
    const cancel = () => { if (hold) { clearTimeout(hold); hold = null; } };
    btn.addEventListener('pointerdown', (e) => {
      if (!D.app || (D.app.mode !== 'field' && D.app.mode !== 'dungeon')) return;
      e.preventDefault(); e.stopPropagation();
      try { Sfx().unlock && Sfx().unlock(); } catch (er) {}
      longPress = false; cancel();
      try { btn.setPointerCapture(e.pointerId); } catch (er) {}
      hold = setTimeout(() => { hold = null; longPress = true; openSheet(slot); }, 420);
    }, true);
    btn.addEventListener('pointerup', (e) => {
      e.preventDefault(); e.stopPropagation(); cancel();
      if (longPress) { longPress = false; return; }
      try { Sfx().click && Sfx().click(); } catch (er) {}
      if (D.app && (D.app.mode === 'field' || D.app.mode === 'dungeon')) {
        try { cast(slot); } catch (er) {}
        try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (er) {}
      }
    }, true);
    btn.addEventListener('pointercancel', cancel, true);
    btn.addEventListener('lostpointercapture', cancel, true);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  function init() {
    try { bindSlotBtn(document.getElementById('btnSkill2'), 1); } catch (e) {}
    try { bindSlotBtn(document.getElementById('btnSkill3'), 2); } catch (e) {}
    try { bindSlotBtn(document.getElementById('btnUlt'), 'ult'); } catch (e) {}
    /* v105 퀵슬롯 버튼 → 원형 버튼 규격(v9-roundbtn · 게이트 CIRC)으로 런타임 승격 (v105 무접촉) */
    try { const qs = document.querySelectorAll('#v105Quick .v105-qslot'); for (let i = 0; i < qs.length; i++) qs[i].classList.add('v9-roundbtn'); } catch (e) {}
    try { heroSkills(clsOf()); } catch (e) {}
    try { syncHud(); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  setTimeout(init, 300); setTimeout(init, 1200); setTimeout(init, 2400);

  /* ================================================================ 10) 기존 훅 래핑 (무접촉 런타임) */
  /* ① 필드 스킬 = 슬롯① */
  const _innerHeroFieldSkill = W.heroFieldSkill;
  try {
    W.heroFieldSkill = function () {
      try { return cast(0); } catch (e) { try { console.warn('[v143 skill]', e); } catch (er) {} return { ok: false }; }
    };
    if (_innerHeroFieldSkill) W.heroFieldSkill._v143 = 1;
  } catch (e) {}

  /* ①-b v151 (#66845): 던전 스킬 버튼(① · R키) → v143 cast(0) (슬롯① def 기준 MP·쿨·모션·3D 이펙트) */
  try {
    const _innerDgSkill = W.dungeonForceSkill;
    W.dungeonForceSkill = function () {
      try {
        if (D.app && D.app.mode === 'dungeon') return cast(0);
        return _innerDgSkill ? _innerDgSkill.apply(this, arguments) : { ok: false, reason: 'mode' };
      } catch (e) { return { ok: false, reason: 'error' }; }
    };
    W.dungeonForceSkill._v143 = 1;
  } catch (e) {}

  /* ② 장착 스킬 이름/쿨 = 슬롯① 기준 (v105 래퍼 위) */
  try {
    const _hg = W.heroGear;
    if (_hg) W.heroGear = function () {
      const g = _hg.apply(this, arguments);
      try { if (g && g.cls) { const d = slotDef(g.cls, 0); g.skill = d.ko; g.skillDesc = d.desc; g.skillCd = d.cd; g.skillId = d.id; g.skillKind = d.kind; g.ult = ultDef(g.cls).ko; } } catch (e) {}
      return g;
    };
  } catch (e) {}

  /* ③ HUD 갱신 훅 */
  try {
    const _uhs = UI.updateHeroStatus;
    if (_uhs) UI.updateHeroStatus = function () { const r = _uhs.apply(this, arguments); try { syncHud(); } catch (e) {} return r; };
  } catch (e) {}

  /* ④ 프레임 훅 (v105 tick 뒤) */
  try {
    const _ue = UI.updateEmotes;
    if (_ue) UI.updateEmotes = function (dt) { const r = _ue.apply(this, arguments); try { tick(dt || 0.016); } catch (e) {} return r; };
  } catch (e) {}

  /* ⑤ v105 스킬 교체(단일 슬롯) → 슬롯① 편성으로 연결 */
  try {
    if (typeof V.equipSkill === 'function' && !V.equipSkill._v143) {
      const _eq = V.equipSkill;
      V.equipSkill = function (id) { const cls = clsOf(); if (!validKind(cls, id)) return _eq.apply(this, arguments); return assignSlot(0, id); };
      V.equipSkill._v143 = 1;
    }
  } catch (e) {}
  try { V.openSkillSheet = openSheet; V.closeSkillSheet = closeSheet; } catch (e) {}

  /* ⑥ 레이디얼 '스킬 교체'(v105 #v105RadialSwap) → 3슬롯 편성 시트로 가로채기 */
  try {
    document.addEventListener('click', function (e) {
      try {
        const t = e.target && e.target.closest && e.target.closest('#v105RadialSwap');
        if (!t) return;
        e.preventDefault(); e.stopImmediatePropagation();
        const w = document.getElementById('v101Radial');
        if (w) { w.classList.remove('on', 'fan'); w.setAttribute('aria-hidden', 'true'); }
        openSheet(0);
      } catch (er) {}
    }, true);
  } catch (e) {}

  /* ================================================================ 11) 공개 API (검증/QA) */
  V143.version = 143;
  V143.skillSfx = skillSfx;   /* v170(#70835): 회피(heroFieldDodge·dungeonDodge) 등 외부에서도 같은 스킬 SFX 디스패처 사용 */
  V143.KIND = KIND;
  V143.SKILLS = CLASS_SKILLS;
  V143.DEFAULTS = DEFAULT_SLOTS;
  V143.slots = function (cls) { return heroSkills(cls || clsOf()).slice(); };
  V143.slotDef = function (cls, i) { return slotDef(cls || clsOf(), i); };
  V143.ultDef = function (cls) { return ultDef(cls || clsOf()); };
  V143.poolKinds = poolKinds;
  V143.loadoutIcons = LOADOUT_ICONS;          /* v171(#71142): 무기 계열 · 직업별 스킬/ULT 아이콘 매칭표 */
  V143.weaponFamilyByClass = WEAPON_FAMILY_BY_CLASS;
  V143.weaponFamily = weaponFamily;           /* 현재 장착 무기(equip.weapon) + 직업으로 계열 판정 */
  V143.equippedWeapon = equippedWeaponId;
  V143.cast = cast;
  V143.assign = assignSlot;
  V143.openSheet = openSheet;
  V143.closeSheet = closeSheet;
  V143.syncHud = syncHud;
  V143.tick = tick;
  V143.sak3d = sak3d;   /* v167 QA 훅 — Sakuga 2D → LowPolyVFX 3D 라우팅 단일 검증점 */
  V143.state = function () {
    const cls = clsOf(); const _stMode = modeOf(); const Fd = (_stMode === 'dungeon') ? (W.dungeon || null) : W.field;
    return {
      mode: _stMode, cls: cls, slots: heroSkills(cls).slice(),
      cds: Fd ? [cdOf(Fd, 0), cdOf(Fd, 1), cdOf(Fd, 2)].map((v) => +v.toFixed(2)) : [0, 0, 0],
      ultCd: Fd ? +ultCdOf(Fd).toFixed(2) : 0,
      mp: Math.round(mpNow()), maxMp: Math.round(mpMax()),
      ult: ultDef(cls).ko,
      defs: [0, 1, 2].map((i) => { const d = slotDef(cls, i); return { ko: d.ko, kind: d.kind, mp: d.mp, cd: d.cd, motion: d.motion, icon: d.icon }; }),
      ultDef: (function () { const u = ultDef(cls); return { ko: u.ko, mp: u.mp, cd: u.cd, motion: u.motion, icon: u.icon }; })()
    };
  };
  try { window.FANTASY = window.FANTASY || {}; window.FANTASY.api = window.FANTASY.api || {}; window.FANTASY.api.v143 = V143.state; } catch (e) {}

})(window.CPL);

;

/* ─── [6/14] petland-v169-genshin-hud.js ─── */
/* ✨ 팡팡 펫 월드 (PANGPANG PET WORLD) ?v=167 — v169 병렬 1 + 병렬 3(마감)
   원신 느낌 플로팅 HUD — 스킬 다이얼 아이콘 치비 통일 보조 모듈
   ────────────────────────────────────────────────────────────────────────────────
   · 승인 시안(tmp-v169-3styles/style-2-genshin.png)의 스킬 3슬롯 = 치비 풀컬러 PNG.
   · 게임의 v161 병렬 4 모듈은 3슬롯·ULT 에 48종 인라인 SVG(data URI)를 `--v143-ico` 로 주입한다.
     이 모듈은 그 값을 건드리지 않고, 현재 장착 스킬(V143.slotDef(cls,i).icon)의 치비 PNG 를
     `--v169-ico` 로 따로 내려준다 → style-v169-genshin-hud.css 가 우선 사용한다.
     · 클래스 · 스킬 편성 변경 시 자동 갱신 (350ms 폴링 · 값이 같으면 쓰기 0)
     · ULT 아이콘은 CSS 고정(assets/icons/v169/ult_burst.png — 황금 검 폭발)
   · #70225 "안맞는 아이콘만 수정" — 치비 세트에서 평면 별(sparkle_pop)만 톤이 얕아
     풍부한 치비 `thunder_bow`(번개 활 · 44472 MP 40 자리)로 바꿔 내려준다.
     (kite_shield · wind_dagger 등 나머지 치비는 그대로)
   · v171(44575) MP 40 단순 노란 별(star_gold) 잔존 — FIX 맵에 star_gold→fire_staff 추가.
     팔라딘 기본 편성 ③«심판의 빛»(MP 40)이 star_gold 라 교체표에 없던 것이 원인.
   · 저장 · 상태 변경 · 게임 로직 0. UI 표시용 CSS 변수만 설정한다.
   ──────────────────────────────────────────────────────────────────────────────── */
window.CPL = window.CPL || {};
(function (D) {
  'use strict';
  var V = '?v=167';
  var BASE = 'assets/icons/chibi/128/';
  var BTN = ['btnSkill', 'btnSkill2', 'btnSkill3'];
  /* 치비 세트에서 톤이 얕은 아이콘만 풍부한 치비로 교체 (#70225 · v171 44575)
     · sparkle_pop(평면 별) → thunder_bow(번개 활)
     · star_gold(단순 노란 별 — 팔라딘 ③ MP 40 · 마녀 ① · 성직자 ①) → fire_staff(불꽃 지팡이) */
  var FIX = { sparkle_pop: 'thunder_bow', star_gold: 'fire_staff' };
  function fixId(id) { return (id && FIX[id]) || id; }
  function url(id) { return 'url("' + BASE + id + '.png' + V + '")'; }
  function v143() { return (D && D.V143S) || window.CPL.V143 || null; }
  function clsOf() { try { var g = (D.D && D.D.game) || (window.CPL && window.CPL.D && window.CPL.D.game) || {}; return (g.hero && g.hero.cls) || 'knight'; } catch (e) { return 'knight'; } }

  var lastKey = '';
  function sync(force) {
    try {
      var api = v143();
      if (!api || typeof api.slotDef !== 'function') return false;
      var cls = clsOf();
      var ids = [], i;
      for (i = 0; i < 3; i++) {
        var def = null;
        try { def = api.slotDef(cls, i); } catch (e) { def = null; }
        ids.push(fixId(def && def.icon ? String(def.icon) : ''));
      }
      var key = cls + '|' + ids.join(',');
      if (!force && key === lastKey) return true;
      lastKey = key;
      for (i = 0; i < 3; i++) {
        var btn = document.getElementById(BTN[i]);
        if (!btn || !ids[i]) continue;
        var want = url(ids[i]);
        if (btn.style.getPropertyValue('--v169-ico') !== want) btn.style.setProperty('--v169-ico', want);
      }
      return true;
    } catch (e) { return false; }
  }

  function tick() {
    /* v181 병렬 3 (#72473): 오락실(미니게임)·타이틀에서는 필드 스킬 버튼이 숨김 → 350ms 아이콘 동기화 0 */
    try { var _md = window.CPL.D && window.CPL.D.app && window.CPL.D.app.mode; if (_md === 'arcade' || _md === 'title') return; } catch (e) {}
    sync(false);
  }
  /* 이 스크립트는 </body> 직전(index.html 끝)에서 실행 → HUD 버튼 DOM 은 이미 존재한다. 즉시 1회 + DOMContentLoaded 보강 */
  sync(true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { sync(true); });
  setInterval(tick, 350);
  setTimeout(function () { sync(true); }, 900);
  setTimeout(function () { sync(true); }, 2400);

  window.CPL.V169 = { version: 169, sync: sync, clsOf: clsOf, iconUrl: url, fix: FIX, fixId: fixId, BTN: BTN.slice() };
})(window.CPL);

;

/* ─── [7/14] petland-v143-story.js ─── */
/* 👑 팡팡 펫 월드 (PANGPANG PET WORLD) v145 — 스토리 1~5장 아크 · 진행 · 보상 모듈
   ────────────────────────────────────────────────────────────────────────────────
   v145 세계관 동기화: 왕관 엠블럼 · 햇살 왕국 · 펫들의 놀이터 · 오락실 아케이드 모험
   · 5장 아크 데이터: 1장 햇살 왕국의 왕관 엠블럼 → 2장 바람 부는 초록 언덕 → 3장 디저트 카페 & 오락실 아케이드
     → 4장 고대 대성당 던전 → 5장 별빛 결전 (장별 제목·부제·오프닝 2줄·클리어 2줄·목표 체크리스트·보상)
   · Additive 세이브: SAVE_KEY 'cube-pet-land-v37-save' · SAVE_VERSION 37 불변.
     기존 저장 객체에 chapter:{ cur, cleared } 필드만 안전하게 추가(없으면 기본값, 이상값 정규화).
     · 목표 판정은 전부 기존 저장 필드(captured·feeds·trophies·arcade.games.*.stars·furnSlots·vip·dungeon·hero)에서 읽는다.
     · 칭호(보상)는 cleared 에서 파생 — 추가 저장 필드 0.
   · UI: 깔끔한 스토리 진행 모달 CPL.V143Story.open() + 현재 챕터 1줄 요약 API
     (summary() · summaryLine() · cardHTML() · mountCard()) — 메인/오락실 어디서든 바로 호출.
   · 다른 파일 무접촉: index.html 에 <script>/<link> 각 1줄 + style-v143-story.css 만 추가.
   · 어떤 모듈이 없어도 예외 0 (전부 옵셔널 가드) · 중복 로드 멱등.
*/
(function(root){
'use strict';
if (!root || (root.CPL && root.CPL.V143Story && root.CPL.V143Story.__installed)) return;

/* ================================================================ 0) 상수 */
var SAVE_KEY = 'cube-pet-land-v37-save';
var SAVE_VERSION = 37;
var TOTAL = 5;
var LAYER_ID = 'v143StoryLayer';
var V = '143.0.1';
var ICON = 'assets/icons/chibi/128/';
var CORE5 = ['rush', 'survival', 'match3', 'suika', 'mole']; /* 오락실 5종 — 3장 '3종 1스테이지 클리어' 기준 */

function C(){ return root.CPL || null; }
function num(v, d){ var n = Number(v); return (typeof n === 'number' && isFinite(n)) ? n : (d || 0); }
function arr(v){ return Array.isArray(v) ? v : []; }
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
function curGame(g){
  if (g && typeof g === 'object') return g;
  var D = C(); return (D && D.game && typeof D.game === 'object') ? D.game : null;
}

/* ================================================================ 1) 기존 저장 필드 판정 헬퍼 (읽기 전용) */
function petCount(g){ return arr(g.captured).length; }
function feedCount(g){ return Math.max(0, num(g.feeds, 0)); }
function bronzeWon(g){
  return !!(g.trophies && g.trophies.bronze) || num(g.cupsWon && g.cupsWon.bronze, 0) >= 1;
}
function furnPlaced(g){
  var s = (g.furnSlots && typeof g.furnSlots === 'object') ? g.furnSlots : {}; var n = 0;
  for (var k in s) if (Object.prototype.hasOwnProperty.call(s, k) && s[k]) n++;
  return n;
}
function stageCleared(g, id, stage){
  var ag = g.arcade && g.arcade.games && g.arcade.games[id]; if (!ag) return false;
  return num(ag.stars && ag.stars[stage], 0) >= 1 || num(ag.best, 0) >= stage;
}
function coreCleared(g){
  var n = 0; for (var i = 0; i < CORE5.length; i++) if (stageCleared(g, CORE5[i], 1)) n++;
  return n;
}
function vipServed(g){
  return num(g.vip && g.vip.served, 0) >= 1 || num(g.daily && g.daily.tipsEarned, 0) > 0;
}
function dungeonCleared(g){ return Math.max(0, num(g.dungeon && g.dungeon.cleared, 0)); }
function dungeonBoss(g){ return !!(g.dungeon && g.dungeon.bossDefeated); }
function heroLvl(g){ return Math.max(1, num(g.hero && g.hero.lvl, 1)); }

/* ================================================================ 2) 보상 정의 */
var REWARD_META = {
  coins:   { key: 'coins',   icon: ICON + 'coin.png',           label: function(r){ return '코인 +' + r.n; } },
  treats:  { key: 'treats',  icon: ICON + 'evo_candy.png',      label: function(r){ return '진화 사탕 +' + r.n; } },
  tickets: { key: 'tickets', icon: ICON + 'arcade_ticket.png',  label: function(r){ return '오락실 티켓 +' + r.n; } },
  title:   { key: 'title',   icon: ICON + 'crown_rank.png',     label: function(r){ return '칭호 「' + r.name + '」'; } }
};
function rewardView(r){
  var m = REWARD_META[r.kind] || { icon: ICON + 'gift_box.png', label: function(){ return String(r.kind); } };
  return { kind: r.kind, n: r.n || 0, name: r.name || '', icon: m.icon, label: m.label(r) };
}
function titleRewardOf(def){
  var rw = arr(def && def.rewards);
  for (var i = 0; i < rw.length; i++) if (rw[i].kind === 'title') return rw[i];
  return null;
}

/* ================================================================ 3) 5장 스토리 아크 데이터 */
var CHAPTERS = [
  {
    id: 1, key: 'plaza', no: '1장',
    title: '햇살 왕국의 왕관 엠블럼',
    subtitle: '햇살 왕국 · 펫들의 놀이터가 시작되는 광장',
    place: '햇살 왕국 · 팡팡 광장',
    img: 'assets/images/roadmap/rush-01-castle-plaza.webp',
    icon: ICON + 'home_plaza.png',
    open: [
      '왕관 엠블럼이 반짝! 여기는 펫들과 모험가가 함께 노는 햇살 왕국이야.',
      '광장 옆 야생 펫에게 간식을 주면 첫 친구가 돼 줄지도 몰라!'
    ],
    clear: [
      '첫 친구가 생겼어! 이제 햇살 왕국 곳곳을 함께 걸어 다닐 수 있어.',
      '다음은 바람 부는 초록 언덕 — 결투장과 첫 보스가 우리를 기다리고 있어!'
    ],
    goals: [
      { id: 'friend', text: '야생 펫에게 간식 주기 → 첫 친구 만들기', check: function(g){ return petCount(g) >= 1; } },
      { id: 'feed',   text: '친구가 된 펫에게 요리 먹이기', check: function(g){ return feedCount(g) >= 1; } },
      { id: 'buddy',  text: '광장에서 친구 한 마리 더 사귀기', check: function(g){ return petCount(g) >= 2; } }
    ],
    rewards: [
      { kind: 'coins',  n: 150 },
      { kind: 'treats', n: 1 },
      { kind: 'title',  name: '광장의 첫 친구' }
    ]
  },
  {
    id: 2, key: 'field', no: '2장',
    title: '바람 부는 초록 언덕',
    subtitle: '초록 언덕 · 200×200m 햇살 들판 너머로',
    place: '바람 부는 초록 언덕',
    img: 'assets/images/roadmap/ch1-meadow.webp',
    icon: ICON + 'map_pin.png',
    open: [
      '햇살 왕국 밖으로 나오니 바람이 부는 넓은 초록 언덕이 펼쳐졌어.',
      '언덕에는 결투장과 왕도깨비버섯이 지키는 첫 필드 보스가 기다려!'
    ],
    clear: [
      '브론즈 컵의 트로피를 들어 올렸어! 언덕의 펫들도 우리 편이 됐어.',
      '이제 달콤한 디저트 향이 솔솔 나는 카페와 오락실 아케이드로 가 볼까?'
    ],
    goals: [
      { id: 'bronze',  text: '결투장 브론즈 컵 1승', check: function(g){ return bronzeWon(g); } },
      { id: 'capture', text: '들판 야생 펫 3마리 포획', check: function(g){ return petCount(g) >= 3; } },
      { id: 'rush2',   text: '팡팡 러시! 「성문 전령」 2스테이지 클리어', check: function(g){ return stageCleared(g, 'rush', 2); } }
    ],
    rewards: [
      { kind: 'coins',   n: 250 },
      { kind: 'treats',  n: 3 },
      { kind: 'tickets', n: 1 },
      { kind: 'title',   name: '들판의 길잡이' }
    ]
  },
  {
    id: 3, key: 'cafe', no: '3장',
    title: '디저트 카페 & 오락실 아케이드',
    subtitle: '카페 & 오락실 아케이드 · 달콤함과 소동이 가득',
    place: '디저트 카페 · 오락실 아케이드',
    img: 'assets/images/roadmap/match3-01-candy-shop.webp',
    icon: ICON + 'cafe_cake.png',
    open: [
      '달콤한 디저트 향이 솔솔~ 카페 손님들이 벌써 줄을 서 있네!',
      '오락실 아케이드 불빛도 반짝반짝! 오늘은 어느 게임부터 해 볼까?'
    ],
    clear: [
      '카페에 우리만의 자리가 생겼어! 손님도 펭귄 셰프도 엄지 척!',
      '오락실 친구들이 알려 줬어 — 고대 대성당 던전에 보물이 잠들어 있다고 해.'
    ],
    goals: [
      { id: 'furn',   text: '내 카페에 가구 1개 놓기', check: function(g){ return furnPlaced(g) >= 1; } },
      { id: 'arcade', text: '오락실 5종 중 3종 1스테이지 클리어', check: function(g){ return coreCleared(g) >= 3; } },
      { id: 'vip',    text: '카페 손님 첫 주문 성공', check: function(g){ return vipServed(g); } }
    ],
    rewards: [
      { kind: 'coins',   n: 300 },
      { kind: 'treats',  n: 5 },
      { kind: 'tickets', n: 3 },
      { kind: 'title',   name: '디저트 카페 단골' }
    ]
  },
  {
    id: 4, key: 'dungeon', no: '4장',
    title: '고대 대성당 던전',
    subtitle: '던전 · 170×211m 햇살 왕국 아래 잠든 지하 성당',
    place: '고대 대성당 던전',
    img: 'assets/images/roadmap/tileking-06-tile-temple.webp',
    icon: ICON + 'chest_treasure.png',
    open: [
      '성당 문이 쿵 하고 열렸어. 어둠 속에서 오래된 수호자가 깨어난다!',
      '던전 보스는 체력 50%에서 2페이즈로 변신한다고 해. 조심해!'
    ],
    clear: [
      '대성당의 수호자를 쓰러뜨렸어! 빛나는 희귀 보물이 쏟아진다.',
      '하늘 너머 별구름 성채에서 별빛의 종소리가 들려. 마지막 여정이 기다리고 있어!'
    ],
    goals: [
      { id: 'boss',    text: '던전 1층 보스 격파', check: function(g){ return dungeonBoss(g); } },
      { id: 'clear3',  text: '던전 3스테이지 클리어', check: function(g){ return dungeonCleared(g) >= 3; } },
      { id: 'codex',   text: '타일 트리오! 「고대 도감 보관소」 1스테이지 클리어 (도감 파편)', check: function(g){ return stageCleared(g, 'tileking', 1); } }
    ],
    rewards: [
      { kind: 'coins',   n: 450 },
      { kind: 'treats',  n: 6 },
      { kind: 'tickets', n: 2 },
      { kind: 'title',   name: '대성당 탐험가' }
    ]
  },
  {
    id: 5, key: 'star', no: '5장',
    title: '별빛 결전',
    subtitle: '별구름 성채 · 햇살 왕국의 밤하늘 너머 마지막 싸움',
    place: '별빛 너머 · 별구름 성채',
    img: 'assets/images/roadmap/ch6-sky-castle.webp',
    icon: ICON + 'star_gold.png',
    open: [
      '별빛의 종이 울리지 않으면 햇살 왕국의 밤하늘 별이 하나씩 사라진대.',
      '별을 삼킨 그림자 왕이 기다린다. 3페이즈 격전 — 왕관 엠블럼의 힘으로 별빛을 되찾자!'
    ],
    clear: [
      '별빛의 종이 다시 울렸어! 밤하늘 가득 별이 쏟아진다.',
      '별을 삼킨 그림자 왕은 물러갔고, 햇살 왕국과 펫들의 놀이터에 평화가 돌아왔어. 축제를 즐겨!'
    ],
    goals: [
      { id: 'bell',   text: '별빛의 종 되찾기 — 던전 5스테이지 돌파', check: function(g){ return dungeonCleared(g) >= 5; } },
      { id: 'shadow', text: '최종 보스 「별을 삼킨 그림자 왕」 격파 — 던전 보스 격파 + 영웅 Lv.10', check: function(g){ return dungeonBoss(g) && heroLvl(g) >= 10; } },
      { id: 'all5',   text: '전 미니게임 별빛 테마 도전 — 오락실 5종 모두 1스테이지 클리어', check: function(g){ return coreCleared(g) >= CORE5.length; } }
    ],
    rewards: [
      { kind: 'coins',   n: 800 },
      { kind: 'treats',  n: 10 },
      { kind: 'tickets', n: 5 },
      { kind: 'title',   name: '별빛 수호자' }
    ]
  }
];

/* ================================================================ 4) Additive 세이브 — chapter:{ cur, cleared } */
function normalizeChapter(raw){
  var src = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : null;
  var list = (src && Array.isArray(src.cleared)) ? src.cleared : [];
  var cleared = [];
  for (var i = 0; i < list.length; i++) {
    var n = Number(list[i]);
    if (isFinite(n) && Math.floor(n) === n && n >= 1 && n <= TOTAL && cleared.indexOf(n) < 0) cleared.push(n);
  }
  cleared.sort(function(a, b){ return a - b; });
  var cur = 1; while (cur <= TOTAL && cleared.indexOf(cur) >= 0) cur++;
  if (cur > TOTAL) cur = TOTAL;
  var norm = { cur: cur, cleared: cleared };
  var patched = false;
  if (!src) patched = true;
  else {
    if (src.cur !== norm.cur) patched = true;
    if (!Array.isArray(src.cleared) || src.cleared.length !== cleared.length) patched = true;
    else for (var k = 0; k < cleared.length; k++) if (src.cleared[k] !== cleared[k]) { patched = true; break; }
    for (var key in src) if (Object.prototype.hasOwnProperty.call(src, key) && key !== 'cur' && key !== 'cleared') { patched = true; break; }
  }
  return { chapter: norm, patched: patched };
}
/* g.chapter 를 안전하게 보정 — 없으면 { cur:1, cleared:[] } 추가, 이상값은 정규화, 다른 필드는 무접촉 */
function applyTo(g){
  if (!g || typeof g !== 'object') return { chapter: { cur: 1, cleared: [] }, patched: false };
  var res = normalizeChapter(g.chapter);
  if (res.patched) {
    g.chapter = { cur: res.chapter.cur, cleared: res.chapter.cleared.slice() };
    res.chapter = g.chapter;
  }
  return res;
}
function persist(g){
  var D = C(); if (!D || typeof D.save !== 'function') return false;
  if (D.game !== g) return false;
  if (D.saveBlockedReason) return false;
  try { return D.save() !== false; } catch (e) { return false; }
}
/* 공개 ensure — chapter 필드 보정 + (opts.persist) 즉시 저장 */
function ensure(g, opts){
  g = curGame(g); if (!g) return null;
  var out = applyTo(g);
  if (out.patched && opts && opts.persist) persist(g);
  return g.chapter;
}

/* ================================================================ 5) 진행 판정 · 보상 지급 */
function isUnlocked(n, g){
  var ch = ensure(g); if (!ch) return false;
  return n === 1 || ch.cleared.indexOf(n - 1) >= 0;
}
function status(n, g){
  g = curGame(g); if (!g) return null;
  n = num(n, 0); var def = CHAPTERS[n - 1]; if (!def) return null;
  var ch = ensure(g);
  var cleared = ch.cleared.indexOf(n) >= 0;
  var unlocked = n === 1 || ch.cleared.indexOf(n - 1) >= 0;
  var goals = def.goals.map(function(gl){
    var done = false; try { done = !!gl.check(g); } catch (e) { done = false; }
    return { id: gl.id, text: gl.text, done: done };
  });
  var doneCount = 0; for (var i = 0; i < goals.length; i++) if (goals[i].done) doneCount++;
  return {
    id: def.id, no: def.no, title: def.title, subtitle: def.subtitle, place: def.place, icon: def.icon,
    cleared: cleared, unlocked: unlocked, isCurrent: unlocked && !cleared && ch.cur === n,
    goals: goals, done: doneCount, total: goals.length,
    percent: goals.length ? Math.round(doneCount / goals.length * 100) : 0,
    claimable: unlocked && !cleared && doneCount === goals.length,
    rewards: def.rewards.map(rewardView),
    titleName: (titleRewardOf(def) || {}).name || ''
  };
}
function allStatus(g){
  g = curGame(g); if (!g) return [];
  var out = []; for (var i = 1; i <= TOTAL; i++) out.push(status(i, g));
  return out;
}
function claimableCount(g){
  var list = allStatus(g), n = 0; for (var i = 0; i < list.length; i++) if (list[i].claimable) n++;
  return n;
}
function grantRewards(g, rewards){
  var out = [];
  for (var i = 0; i < rewards.length; i++) {
    var r = rewards[i]; if (!r) continue;
    if (r.kind === 'coins') g.coins = Math.max(0, num(g.coins, 0)) + r.n;
    else if (r.kind === 'treats') g.treats = Math.max(0, num(g.treats, 0)) + r.n;
    else if (r.kind === 'tickets') {
      if (!g.arcade || typeof g.arcade !== 'object') g.arcade = {};
      g.arcade.tickets = Math.max(0, num(g.arcade.tickets, 0)) + r.n;
    } else if (r.kind === 'title') { /* 칭호는 cleared 에서 파생 — 저장 필드 추가 없음 */ }
    out.push(rewardView(r));
  }
  return out;
}
/* 보상 수령 — 잠금·미완료·이미 완료(중복 보상 차단) 시 아무것도 지급하지 않는다 */
function claim(n, g){
  g = curGame(g); if (!g) return { ok: false, reason: 'no_game' };
  n = num(n, 0); var def = CHAPTERS[n - 1]; if (!def) return { ok: false, reason: 'bad_chapter' };
  var ch = ensure(g);
  if (ch.cleared.indexOf(n) >= 0) return { ok: false, reason: 'already', n: n, no: def.no };
  if (n !== 1 && ch.cleared.indexOf(n - 1) < 0) return { ok: false, reason: 'locked', n: n, no: def.no };
  var st = status(n, g);
  if (!st || st.done < st.total) return { ok: false, reason: 'incomplete', n: n, no: def.no, done: st ? st.done : 0, total: st ? st.total : 0 };
  var granted = grantRewards(g, def.rewards);
  ch.cleared.push(n); ch.cleared.sort(function(a, b){ return a - b; });
  var next = 1; while (next <= TOTAL && ch.cleared.indexOf(next) >= 0) next++;
  var allCleared = next > TOTAL;
  ch.cur = allCleared ? TOTAL : next;
  persist(g);
  return {
    ok: true, n: n, no: def.no, title: def.title, granted: granted,
    cur: ch.cur, next: allCleared ? null : next,
    nextTitle: allCleared ? '' : CHAPTERS[next - 1].title,
    allCleared: allCleared, titleName: (titleRewardOf(def) || {}).name || ''
  };
}
function claimCurrent(g){
  g = curGame(g); if (!g) return { ok: false, reason: 'no_game' };
  var ch = ensure(g); return claim(ch.cur, g);
}
/* 해금된 칭호 목록 — cleared 에서 파생 */
function titles(g){
  g = curGame(g); if (!g) return [];
  var ch = ensure(g); var out = [];
  for (var i = 0; i < ch.cleared.length; i++) {
    var def = CHAPTERS[ch.cleared[i] - 1]; var tr = titleRewardOf(def);
    if (tr) out.push({ n: def.id, no: def.no, name: tr.name, chapter: def.title });
  }
  return out;
}
function currentTitle(g){
  var t = titles(g); return t.length ? t[t.length - 1] : null;
}

/* ================================================================ 6) 현재 챕터 1줄 요약 API (메인/오락실 호출용) */
function stateOf(g){
  g = curGame(g); if (!g) return null;
  var ch = ensure(g);
  return { cur: ch.cur, cleared: ch.cleared.slice(), clearedCount: ch.cleared.length, allCleared: ch.cleared.length >= TOTAL };
}
function summary(g){
  g = curGame(g); if (!g) return null;
  var ch = ensure(g); var st = status(ch.cur, g); if (!st) return null;
  var allCleared = ch.cleared.length >= TOTAL;
  var line = st.no + ' ' + st.title + ' · ' + ((st.cleared || allCleared) ? '완료' : ('목표 ' + st.done + '/' + st.total));
  return {
    cur: ch.cur, no: st.no, title: st.title, subtitle: st.subtitle, place: st.place, icon: st.icon,
    done: st.done, total: st.total, percent: st.percent,
    claimable: st.claimable, cleared: st.cleared, allCleared: allCleared, clearedCount: ch.cleared.length,
    titleName: currentTitle(g) ? currentTitle(g).name : '',
    line: line
  };
}
function summaryLine(g){ var s = summary(g); return s ? s.line : ''; }
function cardHTML(g){
  var s = summary(g); if (!s) return '';
  var prog = (s.cleared || s.allCleared) ? '완료' : ('목표 ' + s.done + '/' + s.total);
  return '<button type="button" class="v143st-mini" data-v143st-open="1" aria-label="스토리 진행 열기 — ' + esc(s.line) + '">' +
    '<img class="v143st-mini-ic" src="' + esc(s.icon) + '?v=174" alt="" draggable="false">' +
    '<span class="v143st-mini-txt"><b>' + esc(s.no) + '</b> ' + esc(s.title) + '</span>' +
    '<span class="v143st-mini-prog' + (s.claimable ? ' is-claim' : '') + '">' + esc(prog) + '</span>' +
  '</button>';
}
function mountCard(el, g){
  if (typeof document === 'undefined') return false;
  var host = (typeof el === 'string') ? document.querySelector(el) : el;
  if (!host) return false;
  host.innerHTML = cardHTML(g);
  return true;
}

/* ================================================================ 7) 스토리 진행 모달 */
var ui = { sel: 1, reward: null };

function badgeOf(s){
  if (s.cleared) return { cls: 'is-done', txt: '완료' };
  if (!s.unlocked) return { cls: 'is-locked', txt: '잠김' };
  if (s.claimable) return { cls: 'is-ready', txt: '보상 받기' };
  return { cls: 'is-cur', txt: '목표 ' + s.done + '/' + s.total };
}
function dotOf(s){
  if (s.cleared) return '<img src="' + ICON + 'check_ok.png?v=174" alt="" draggable="false">';
  if (s.unlocked) return '<b>' + s.id + '</b>';
  return '<img src="' + ICON + 'lock_gold.png?v=174" alt="" draggable="false">';
}
function cardHtml(def, s){
  var b = badgeOf(s);
  var h = '<article class="v143st-card ' + b.cls + '" data-v143st-card="' + def.id + '">' +
    '<div class="v143st-banner"><img src="' + esc(def.img) + '?v=174" alt="" draggable="false">' +
      '<span class="v143st-bno">' + esc(def.no) + '</span><span class="v143st-bstate">' + esc(b.txt) + '</span></div>' +
    '<div class="v143st-cardbody">' +
      '<h3 class="v143st-ctitle">' + esc(def.title) + '</h3>' +
      '<p class="v143st-csub">' + esc(def.subtitle) + '</p>';
  if (!s.unlocked) {
    h += '<div class="v143st-locknote"><img src="' + ICON + 'lock_gold.png?v=174" alt="" draggable="false">' +
      '<span>' + esc((def.id - 1) + '장 「' + CHAPTERS[def.id - 2].title + '」을 먼저 클리어하면 열려요!') + '</span></div>' +
      '</div></article>';
    return h;
  }
  h += '<div class="v143st-sec"><span class="v143st-seclab">오프닝</span><div class="v143st-quote">' +
    def.open.map(function(l){ return '<p>' + esc(l) + '</p>'; }).join('') + '</div></div>';
  h += '<div class="v143st-sec"><span class="v143st-seclab">목표 <b>' + s.done + '/' + s.total + '</b></span><ul class="v143st-goals">' +
    s.goals.map(function(gl){
      return '<li class="v143st-goal' + (gl.done ? ' is-done' : '') + '">' +
        '<span class="v143st-goal-ic" aria-hidden="true">' + (gl.done ? '<img src="' + ICON + 'check_ok.png?v=174" alt="" draggable="false">' : '') + '</span>' +
        '<span class="v143st-goal-tx">' + esc(gl.text) + '</span></li>';
    }).join('') + '</ul></div>';
  h += '<div class="v143st-sec"><span class="v143st-seclab">클리어 보상</span><div class="v143st-rews">' +
    s.rewards.map(function(r){
      return '<span class="v143st-rew' + (r.kind === 'title' ? ' is-title' : '') + '">' +
        '<img src="' + esc(r.icon) + '?v=174" alt="" draggable="false">' + esc(r.label) + '</span>';
    }).join('') + '</div></div>';
  if (s.cleared) {
    h += '<div class="v143st-sec"><span class="v143st-seclab">클리어</span><div class="v143st-quote is-clear">' +
      def.clear.map(function(l){ return '<p>' + esc(l) + '</p>'; }).join('') + '</div></div>';
    h += '<div class="v143st-done-note"><img src="' + ICON + 'check_ok.png?v=174" alt="" draggable="false">' +
      '<span>이 장은 완료했어요' + (s.titleName ? ' · 칭호 「' + esc(s.titleName) + '」 획득' : '') + '</span></div>';
  } else if (s.claimable) {
    h += '<button type="button" class="v143st-claim" data-v143st-claim="' + def.id + '">보상 받기</button>';
  } else {
    h += '<button type="button" class="v143st-claim is-wait" disabled>남은 목표 ' + (s.total - s.done) + '개 — 모두 달성하면 보상!</button>';
  }
  h += '</div></article>';
  return h;
}
function ensureLayer(){
  if (typeof document === 'undefined') return null;
  var layer = document.getElementById(LAYER_ID);
  if (layer) return layer;
  layer = document.createElement('div');
  layer.id = LAYER_ID;
  layer.className = 'v143st-layer';
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML =
    '<div class="v143st-dim" data-v143st-close="1"></div>' +
    '<section class="v143st-sheet" role="dialog" aria-modal="true" aria-label="팡팡 펫 월드 스토리">' +
      '<div class="v143st-grip" aria-hidden="true"></div>' +
      '<header class="v143st-head">' +
        '<div class="v143st-headtxt"><span class="v143st-kicker">스토리 아크 · 1~5장</span><h2 class="v143st-title">팡팡 펫 월드 스토리</h2></div>' +
        /* v151(#66663): 빨간 비트맵 close_x.png → 매끄러운 둥근 벡터 인라인 SVG × (클릭 핸들러 data-v143st-close 불변) */
        '<button type="button" class="v143st-x" data-v143st-close="1" aria-label="스토리 닫기"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="#3A3F45" stroke-width="2.4" stroke-linecap="round"/></svg></button>' +
      '</header>' +
      '<div class="v143st-strip" id="v143StoryStrip" aria-label="장 진행도"></div>' +
      '<div class="v143st-body" id="v143StoryBody"></div>' +
      '<div class="v143st-reward" id="v143StoryReward" aria-hidden="true"></div>' +
    '</section>';
  document.body.appendChild(layer);
  return layer;
}
function render(){
  if (typeof document === 'undefined') return false;
  var g = curGame(); if (!g) return false;
  var ch = ensure(g);
  var layer = document.getElementById(LAYER_ID); if (!layer) return false;
  var sel = num(ui.sel, ch.cur); if (!CHAPTERS[sel - 1]) sel = ch.cur; ui.sel = sel;
  var strip = layer.querySelector('#v143StoryStrip');
  if (strip) {
    strip.innerHTML = '<ol class="v143st-steps">' + CHAPTERS.map(function(c){
      var s = status(c.id, g);
      var cls = s.cleared ? 'is-done' : (c.id === ch.cur ? 'is-cur' : (s.unlocked ? 'is-open' : 'is-locked'));
      return '<li class="v143st-step ' + cls + (c.id === sel ? ' is-sel' : '') + '">' +
        '<button type="button" class="v143st-stepbtn" data-v143st-ch="' + c.id + '" aria-label="' + esc(c.no + ' ' + c.title) + '"' + (c.id === sel ? ' aria-current="true"' : '') + '>' +
          '<span class="v143st-dot">' + dotOf(s) + '</span><span class="v143st-stepno">' + esc(c.no) + '</span></button></li>';
    }).join('') + '</ol>';
  }
  var body = layer.querySelector('#v143StoryBody');
  if (body) {
    var html = '';
    CHAPTERS.forEach(function(c){
      var s = status(c.id, g);
      if (c.id === sel) { html += cardHtml(c, s); return; }
      var b = badgeOf(s);
      html += '<button type="button" class="v143st-row ' + b.cls + '" data-v143st-ch="' + c.id + '">' +
        '<span class="v143st-row-no">' + esc(c.no) + '</span>' +
        '<span class="v143st-row-title">' + esc(c.title) + '</span>' +
        '<span class="v143st-row-state">' + esc(b.txt) + '</span></button>';
    });
    body.innerHTML = html;
  }
  return true;
}
function showReward(res){
  if (typeof document === 'undefined') return false;
  var rw = document.getElementById('v143StoryReward'); if (!rw) return false;
  var list = res.granted.map(function(x){
    return '<li' + (x.kind === 'title' ? ' class="is-title"' : '') + '><img src="' + esc(x.icon) + '?v=174" alt="" draggable="false"><span>' + esc(x.label) + '</span></li>';
  }).join('');
  var nextTxt = res.allCleared ? '별빛의 종을 되찾았어요! 5장 올 클리어 — 축제가 시작돼요!' : ('다음 장 「' + res.nextTitle + '」 잠금 해제!');
  rw.innerHTML = '<div class="v143st-rw-panel" role="alertdialog" aria-label="장 클리어 보상">' +
    '<span class="v143st-rw-kick">' + esc(res.no) + ' 클리어!</span>' +
    '<h3 class="v143st-rw-title">' + esc(res.title) + '</h3>' +
    '<ul class="v143st-rw-list">' + list + '</ul>' +
    '<p class="v143st-rw-next">' + esc(nextTxt) + '</p>' +
    '<button type="button" class="v143st-rw-ok" data-v143st-ok="1">좋아!</button></div>';
  rw.classList.add('is-on'); rw.setAttribute('aria-hidden', 'false');
  return true;
}
function hideReward(){
  if (typeof document === 'undefined') return false;
  var rw = document.getElementById('v143StoryReward'); if (!rw) return false;
  rw.classList.remove('is-on'); rw.setAttribute('aria-hidden', 'true'); rw.innerHTML = '';
  return true;
}
function sfx(name){
  try { if (root.GameAudio && typeof root.GameAudio[name] === 'function') root.GameAudio[name](); } catch (e) {}
}
function open(no, g){
  g = curGame(g); if (!g || typeof document === 'undefined') return false;
  var ch = ensure(g, { persist: true });
  var layer = ensureLayer(); if (!layer) return false;
  var n = num(no, 0);
  ui.sel = CHAPTERS[n - 1] ? n : ch.cur;
  ui.reward = null;
  hideReward();
  render();
  layer.classList.add('is-open'); layer.setAttribute('aria-hidden', 'false');
  scrollToSel();
  sfx('open');
  return true;
}
function close(){
  if (typeof document === 'undefined') return false;
  var layer = document.getElementById(LAYER_ID); if (!layer) return false;
  hideReward();
  layer.classList.remove('is-open'); layer.setAttribute('aria-hidden', 'true');
  return true;
}
function isOpen(){
  if (typeof document === 'undefined') return false;
  var layer = document.getElementById(LAYER_ID);
  return !!(layer && layer.classList.contains('is-open'));
}
function scrollToSel(){
  try {
    if (typeof document === 'undefined') return;
    var layer = document.getElementById(LAYER_ID); if (!layer) return;
    var body = layer.querySelector('#v143StoryBody'); if (!body) return;
    var card = body.querySelector('.v143st-card');
    if (!card) { body.scrollTop = 0; return; }
    var delta = card.getBoundingClientRect().top - body.getBoundingClientRect().top;
    body.scrollTop = Math.max(0, body.scrollTop + delta - 8);
  } catch (e) {}
}
function select(n){
  n = num(n, 0); if (!CHAPTERS[n - 1]) return false;
  ui.sel = n;
  if (!render()) return false;
  scrollToSel();
  sfx('select');
  return true;
}
function onClaim(n){
  var g = curGame(); if (!g) return { ok: false, reason: 'no_game' };
  var res = claim(n, g);
  if (res.ok) {
    ui.sel = res.n; ui.reward = res;
    render(); scrollToSel(); showReward(res);
    sfx('levelup');
    try { var D = C(); if (D && D.UI && D.UI.refreshHud) D.UI.refreshHud(); } catch (e) {}
    try {
      var D2 = C();
      if (D2 && D2.UI && typeof D2.UI.toast === 'function') D2.UI.toast(res.no + ' 클리어! ' + res.granted.map(function(x){ return x.label; }).join(' · '), 'good');
    } catch (e) {}
  } else {
    sfx('click');
  }
  return res;
}

/* ================================================================ 8) 부트 훅 — D.load 직후 chapter 필드 보정 (additive)
   ※ petland-data.js 의 D.load 는 defaultGame 스키마에 있는 키만 복사하므로(무접촉 파일) chapter 는
     기본값에 없다 → 로드 전에 저장본의 chapter 를 읽어 두었다가 로드 직후 D.game.chapter 로 되살린다.
     (저장 키·버전·다른 필드는 그대로, 새 키는 만들지 않는다) */
function readSavedChapter(D){
  try {
    var ls = root.localStorage; if (!ls || typeof ls.getItem !== 'function') return undefined;
    var raw = ls.getItem(D.SAVE_KEY); if (raw == null) return undefined;
    var obj = JSON.parse(raw);
    if (obj && typeof obj === 'object' && !Array.isArray(obj) && Object.prototype.hasOwnProperty.call(obj, 'chapter')) return obj.chapter;
  } catch (e) {}
  return undefined;
}
function hookBoot(){
  var D = C(); if (!D) return;
  if (typeof D.load === 'function' && !D.load.__v143story) {
    var orig = D.load;
    var wrapped = function(){
      var savedCh;
      try { savedCh = readSavedChapter(D); } catch (e) { savedCh = undefined; }
      var r = orig.apply(this, arguments);
      try {
        if (r) {
          var restored = savedCh !== undefined && D.game && typeof D.game === 'object';
          if (restored) D.game.chapter = savedCh;
          var out = applyTo(D.game);
          var needSave = out.patched;
          if (restored && !needSave) {
            var still = undefined; try { still = readSavedChapter(D); } catch (e2) { still = undefined; }
            if (still === undefined) needSave = true; /* 안쪽 D.load 래퍼(v96)가 chapter 없는 본을 저장했으면 되살려 다시 저장 */
          }
          if (needSave && !D.saveBlockedReason && typeof D.save === 'function') D.save();
        } else {
          applyTo(D.game);
        }
      } catch (e) {}
      return r;
    };
    wrapped.__v143story = true;
    D.load = wrapped;
  }
  try {
    var o = applyTo(D.game);
    if (o.patched && D.app && D.app.ready && !D.saveBlockedReason && typeof D.save === 'function') D.save();
  } catch (e) {}
}
try { hookBoot(); } catch (e) {}

/* ================================================================ 9) 클릭 위임 (모달 + 1줄 카드 열기) */
function onDocClick(e){
  try {
    var t = e.target; if (!t || !t.closest) return;
    var op = t.closest('[data-v143st-open]');
    if (op) { e.preventDefault(); open(); return; }
    if (!t.closest('#' + LAYER_ID)) return;
    if (t.closest('[data-v143st-close]')) { e.preventDefault(); close(); return; }
    var ok = t.closest('[data-v143st-ok]'); if (ok) { e.preventDefault(); hideReward(); return; }
    var cl = t.closest('[data-v143st-claim]');
    if (cl) { if (!cl.disabled) onClaim(num(cl.getAttribute('data-v143st-claim'), 0)); return; }
    var chb = t.closest('[data-v143st-ch]');
    if (chb) { select(num(chb.getAttribute('data-v143st-ch'), 0)); return; }
  } catch (er) {}
}
if (typeof document !== 'undefined') {
  try { document.addEventListener('click', onDocClick, false); } catch (e) {}
  try {
    document.addEventListener('keydown', function(e){ if (e && (e.key === 'Escape' || e.keyCode === 27)) close(); }, false);
  } catch (e) {}
  try { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hookBoot, { once: true }); } catch (e) {}
  try { setTimeout(hookBoot, 600); } catch (e) {}
}

/* ================================================================ 10) 공개 API */
var api = {
  __installed: true,
  VERSION: V,
  SAVE_KEY: SAVE_KEY,
  SAVE_VERSION: SAVE_VERSION,
  TOTAL: TOTAL,
  CORE5: CORE5,
  CHAPTERS: CHAPTERS,
  REWARD_META: REWARD_META,
  /* 세이브 */
  ensure: ensure,
  state: stateOf,
  saveKey: function(){ var D = C(); return D ? D.SAVE_KEY : null; },
  /* 진행 */
  status: status,
  allStatus: allStatus,
  isUnlocked: isUnlocked,
  claimableCount: claimableCount,
  claim: claim,
  claimCurrent: claimCurrent,
  titles: titles,
  currentTitle: currentTitle,
  /* 1줄 요약 카드 API */
  summary: summary,
  summaryLine: summaryLine,
  cardHTML: cardHTML,
  mountCard: mountCard,
  /* 모달 */
  open: open,
  close: close,
  isOpen: isOpen,
  select: select,
  _render: render,
  _scrollToSel: scrollToSel,
  _onClaim: onClaim,
  _hideReward: hideReward
};
var D0 = root.CPL || (root.CPL = {});
D0.V143Story = api;
root.CPL_V143STORY = api;
})(typeof window !== 'undefined' ? window : globalThis);

;

/* ─── [8/14] petland-v143-opening.js ─── */
/* 👑 팡팡 펫 월드 (PANGPANG PET WORLD) v143 → v145 — petland-v143-opening.js
   --------------------------------------------------------------------------
   v145 세계관 동기화: 오프닝 로고 = 왕관 엠블럼(D · 클린 엠블럼, #titleEmblem)이「팡!」에 팝 등장,
   그 아래 리본 「햇살 왕국 · 펫들의 놀이터」(.title-tagline)가 3.8초에 슬라이드 업.
   (기존 평면 글자 로고 .pp-logo 는 style-v144-title-hud.css 가 숨김 · 타임라인 상수 TL 은 그대로)
   ① 타이틀 오프닝 5.4초 모션 (§2)
      0.00–0.45 웜 화이트 페이드 → 0.45–2.20 카메라 팬(1.18→1.00 · 좌→우 8%)
      → 2.20–2.45 「팡!」 스쿼시 + 흰 플래시 + 진동 12ms → 2.45–3.70 로고 글자 바운스
      → 3.70–4.10 한글 서브 리본 슬라이드 업 → 4.10–4.40 하이라이트 스윕 →
      4.70–5.40 START 16px 상승 + 펄스(1.06↔1.0 · 1.1s) + 별가루 6개 → 5.4s 후 대기(펄스만)
      · 배경 = 기존 라이브 3D 광장(#scene) — 이미지 커버 없음
      · 스킵: 첫 탭/스와이프/Esc/건너뛰기 칩 → 300ms 크로스페이드
      · 세션당 1회(sessionStorage) · #titleReplay 「오프닝 다시 보기」 재생
      · 저사양·prefers-reduced-motion → 0.4초 페이드 + 정적 로고
      · 신규 오디오 0 (기존 GameAudio.startTitle / capturePop 재사용)
   ② 무접촉 파일 js/petland-v106-games.js 의 아쿠아 표시명만 런타임 패치
      (D.ARCADE_GAMES.aqua ko/en · V98.META.aqua · V98.CUSTOM_ROUTE.aqua · aquaHud 제목)
   v162 병렬 9 (#68665 · "오프닝 구리고 빛효과 구리고") — 오프닝·빛효과 시네마틱 리뉴얼:
      · 싸구려 흰 플래시·뿌연 흰 구름·하얀 검기 스윕·색종이 폭발 제거 → 딥틸/골드 시네마틱
      · 웜 화이트 페이드 → 딥틸(#0A3439) 페이드 인, 흰 플래시 → 골드 라디얼 블룸(약)
      · 구름 2장 → 또렷한 골드 빛줄기(blur 0) · 별 → 4각 골드 스파클 · 컨페티 → 골드 다이아 24
      · 전부 GPU transform/opacity 만 사용 · 풀블리드(scale ≥ 1.0) 규칙은 그대로 보존
   -------------------------------------------------------------------------- */
window.CPL = window.CPL || {};
(function(D){
'use strict';

/* ================================================================ 0) 런타임 브랜드 패치 (아쿠아 = 오션 먹방!) */
(function patchAquaBrand(){
  try {
    const fixPet = function(s){ return String(s == null ? '' : s).replace(/큐브\s?펫/g, '팡팡 펫'); };
    const def = D.ARCADE_GAMES && D.ARCADE_GAMES.aqua;
    if (def) {
      def.ko = '오션 먹방!'; def.en = 'OCEAN MUKBANG!';
      if (Array.isArray(def.pityRewards)) def.pityRewards.forEach(function(r){ if (r && typeof r.label === 'string') r.label = fixPet(r.label); });
      if (typeof def.desc === 'string') def.desc = fixPet(def.desc);
    }
    if (D.NEW_GAME_DEFS && D.NEW_GAME_DEFS.aqua) {
      D.NEW_GAME_DEFS.aqua.ko = '오션 먹방!'; D.NEW_GAME_DEFS.aqua.en = 'OCEAN MUKBANG!';
    }
    const V98 = D.V98;
    if (V98) {
      if (V98.META && V98.META.aqua) V98.META.aqua.short = '오션 먹방!';
      if (V98.CUSTOM_ROUTE && V98.CUSTOM_ROUTE.aqua) V98.CUSTOM_ROUTE.aqua.sub = '오션 먹방! · 30단계';
    }
  } catch (e) {}
  try {
    const V96 = D.V96;
    if (V96 && typeof V96.mkHud === 'function' && !V96._v143mkHud) {
      const orig = V96.mkHud;
      V96.mkHud = function(id){
        const a = Array.prototype.slice.call(arguments);
        if (a[0] === 'aquaHud' && a[1] === '펫 아쿠아 먹방') a[1] = '오션 먹방!';
        return orig.apply(this, a);
      };
      V96._v143mkHud = 1;
    }
  } catch (e) {}
})();

/* ================================================================ 1) 타이틀 오프닝 모션 */
const V143 = D.V143 = D.V143 || {};
const TL = {
  WASH_DUR: 450,
  PAN0: 450, IMPACT0: 2200, IMPACT1: 2450,
  LOGO0: 2450, STEP: 55, BOUNCE: 420,
  SUB0: 3820, SUB_DUR: 200,      /* 3.70s + 120ms 지연 (200ms) */
  SHINE0: 4120, SHINE_DUR: 240,
  START0: 4700, PULSE_AT: 5040,
  END: 5400
};
const SSR_KEY = 'pp-opening-seen-v143';
const ROT1 = [-4, 3, -2, 4, -3, 2, -4, 3];
const ROT2 = [3, -3, 2, 0, -3, 3, -2, 3, -3];
const STAR_POS = [[9, 20], [23, 9], [39, 16], [56, 7], [73, 15], [89, 10], [13, 36], [90, 34], [5, 54], [95, 52], [19, 64], [84, 66]];
/* v162(#68665): 알록달록 색종이 6색 → 앤티크 골드 4색(다이아 글린트)만 */
const CONF_COL = ['#FFE08A', '#F5D17A', '#FFEAB0', '#D9B45B'];
/* v162(#68665): 건너뛰기 ▶ 폰트 문자 → 균일 2.4px 스트로크 인라인 SVG 재생 아이콘 */
const SKIP_IC = '<svg class="v162-gl v162-gl-play" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5.5l10 6.5-10 6.5z"/></svg>';

let ovEl = null, chars = [], starEls = [], confEls = [], dustEls = [];
let playing = false, initDone = false, watchIv = null, timers = [], anims = [], lastMode = '';

function $(id){ return document.getElementById(id); }
function safeGet(){ try { return sessionStorage.getItem(SSR_KEY); } catch (e) { return null; } }
function safeSet(){ try { sessionStorage.setItem(SSR_KEY, '1'); } catch (e) {} }
function reduced(){ try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
function lowMode(){
  if (reduced()) return 'reduce';
  try { if (window.CPL_LOWSPEC && window.CPL_LOWSPEC.tier === 'low') return 'low'; } catch (e) {}
  try { if (D.W && (D.W.lowspec === true || (D.W.lowspec && D.W.lowspec.on))) return 'low'; } catch (e) {}
  try { if (D.game && D.game.settings && (D.game.settings.gfx === 'low' || D.game.settings.graphics === 'low')) return 'low'; } catch (e) {}
  try { if (document.documentElement && document.documentElement.getAttribute('data-cpl-lowspec') === 'low') return 'low'; } catch (e) {}
  return '';
}

function buildChars(lineEl, text, rots){
  const out = [];
  let i = 0;
  for (let k = 0; k < text.length; k++) {
    const c = text.charAt(k);
    if (c === ' ') {
      const sp = document.createElement('span'); sp.className = 'pp-sp'; sp.textContent = '\u00A0';
      lineEl.appendChild(sp); continue;
    }
    const rot = rots[i % rots.length];
    const ch = document.createElement('span'); ch.className = 'pp-ch'; ch.setAttribute('data-ch', c); ch.style.setProperty('--r', rot + 'deg');
    const rim = document.createElement('span'); rim.className = 'pp-rim'; rim.textContent = c; rim.setAttribute('aria-hidden', 'true');
    const wh = document.createElement('span'); wh.className = 'pp-wh'; wh.textContent = c; wh.setAttribute('aria-hidden', 'true');
    const fill = document.createElement('span'); fill.className = 'pp-fill'; fill.textContent = c; fill.setAttribute('aria-hidden', 'true');
    ch.appendChild(rim); ch.appendChild(wh); ch.appendChild(fill);
    lineEl.appendChild(ch);
    out.push({ el: ch, rot: rot, i: out.length });
    i++;
  }
  return out;
}

function buildOverlay(){
  if (ovEl && ovEl.isConnected) return ovEl;
  const ts = $('titleScr'); if (!ts) return null;
  let ov = $('openingScr');
  if (ov) { ovEl = ov; return ov; }
  ov = document.createElement('div');
  ov.id = 'openingScr';
  ov.className = 'pp-scr';
  ov.hidden = true;
  let stars = '', conf = '', dust = '';
  for (let i = 0; i < 12; i++) stars += '<i style="left:' + STAR_POS[i][0] + '%;top:' + STAR_POS[i][1] + '%"></i>';
  for (let i = 0; i < 24; i++) {
    const a = (i * 15 + ((i * 7) % 13) - 6) * Math.PI / 180;
    const d = 96 + ((i * 37) % 9) * 10;
    const r = ((i * 53) % 120) - 60;
    conf += '<i data-dx="' + (Math.cos(a) * d).toFixed(1) + '" data-dy="' + (Math.sin(a) * d * 0.86 + 26).toFixed(1) + '" data-rot="' + r + '" style="--pp-c:' + CONF_COL[i % CONF_COL.length] + '"></i>';
  }
  for (let i = 0; i < 6; i++) dust += '<i></i>';
  ov.innerHTML =
    '<div class="pp-fx" aria-hidden="true">' +
      '<i class="pp-wash"></i>' +
      '<i class="pp-cloud pp-cloud-a"></i><i class="pp-cloud pp-cloud-b"></i>' +
      '<div class="pp-stars">' + stars + '</div>' +
      '<i class="pp-sweep"></i>' +
      '<div class="pp-confetti">' + conf + '</div>' +
      '<i class="pp-flash"></i>' +
    '</div>' +
    '<div class="pp-logo" role="img" aria-label="PANGPANG PET WORLD — 팡팡 펫 월드">' +
      '<div class="pp-main" aria-hidden="true"><div class="pp-line pp-line1"></div><div class="pp-line pp-line2"></div><i class="pp-shine"></i></div>' +
      '<span class="pp-sub" aria-hidden="true">팡팡 펫 월드</span>' +
    '</div>' +
    '<div class="pp-stardust" aria-hidden="true">' + dust + '</div>' +
    '<button type="button" id="openingSkip" class="pp-skip" aria-label="오프닝 건너뛰기">건너뛰기 <span class="pp-skip-ic" aria-hidden="true">' + SKIP_IC + '</span></button>';
  ts.appendChild(ov);
  chars = buildChars(ov.querySelector('.pp-line1'), 'PANGPANG', ROT1)
          .concat(buildChars(ov.querySelector('.pp-line2'), 'PET WORLD', ROT2));
  starEls = Array.prototype.slice.call(ov.querySelectorAll('.pp-stars i'));
  confEls = Array.prototype.slice.call(ov.querySelectorAll('.pp-confetti i'));
  dustEls = Array.prototype.slice.call(ov.querySelectorAll('.pp-stardust i'));
  const sk = $('openingSkip');
  if (sk) sk.addEventListener('click', function(ev){ ev.preventDefault(); ev.stopPropagation(); finish(); });
  ovEl = ov;
  return ov;
}

function anim(el, kf, opts){
  if (!el || typeof el.animate !== 'function') return null;
  try { const a = el.animate(kf, opts); anims.push(a); return a; } catch (e) { return null; }
}
function cancelAnims(){
  anims.forEach(function(a){ try { a.cancel(); } catch (e) {} });
  anims = [];
}
function clearTimers(){ timers.forEach(function(t){ clearTimeout(t); }); timers = []; }

function positionStardust(ov, btn){
  if (!ov || !btn) return;
  const o = ov.getBoundingClientRect(), b = btn.getBoundingClientRect();
  const fx = [[0.07, -26], [0.24, 20], [0.43, -32], [0.62, 22], [0.80, -22], [0.95, 15]];
  for (let i = 0; i < dustEls.length; i++) {
    const f = fx[i % fx.length];
    dustEls[i].style.left = (b.left - o.left + b.width * f[0]).toFixed(1) + 'px';
    dustEls[i].style.top = (b.top - o.top + b.height / 2 + f[1]).toFixed(1) + 'px';
  }
}

function runTimeline(ts, ov){
  const scene = $('scene'), btn = $('btnStart');
  /* 0.00–2.20 카메라 팬: 1.06×(−2%) → 1.20×(−7%) → 1.00×(0%) 좌→우 8%
     v160 병렬 3 (#44160): #scene(fixed 100vw×100dvh)의 transform 은 항상 캔버스가 뷰포트를
     덮어야 한다(가장자리 0px). scale 은 중심 기준이라 `scale(s) translateX(-p%)` 의 오른쪽 끝은
     W/2 + s·(W/2 − pW) — s·(0.5 − p) ≥ 0.5 여야 한다.
     · 기존 peak `scale(1.18) translateX(-8%)` → 1.18×0.42 = 0.4956 < 0.5 (오른쪽 1.2~1.6px 틈)
       → `scale(1.20) translateX(-7%)` → 1.20×0.43 = 0.516 ✓ (전 구간 ≥ 0.5088 ✓)
     · scale < 1 금지 — 캔버스가 줄면 사방에 웜크림(#F5EFE4) 테두리가 드러난다.
     · 「팡!」 스쿼시를 delay + fill:'both' 로 걸면 delay 구간(0~2.2s)에 0% 키프레임 scale(0.97)이
       먼저 적용돼 팬 애니메이션을 덮고, 오프닝 내내 캔버스가 97%(좌우 5.8px · 상하 12.7px)로
       축소된 채 고정됐다 → 실기기 44160 사방 연한 테두리의 원인. */
  if (scene) {
    anim(scene, [
      { transform: 'scale(1.06) translateX(-2%)', offset: 0 },
      { transform: 'scale(1.20) translateX(-7%)', offset: TL.PAN0 / TL.IMPACT0 },
      { transform: 'scale(1.00) translateX(0%)', offset: 1 }
    ], { duration: TL.IMPACT0, easing: 'cubic-bezier(.30,.45,.32,1)', fill: 'both' });
    /* 2.20–2.45 「팡!」 팝 — setTimeout 으로 임팩트 시점에 시작(뒤쪽 fill 0) · scale 은 1.0 이상만
       (v160 #44160: cubic-bezier(.2,1.4,.4,1) 의 꼬리 오버슈트가 1.0 밑으로 0.9977 까지 내려가
        캔버스 가장자리에 0.4~1.3px 틈을 만들었다 → 오버슈트 없는 easing 으로 교체) */
    timers.push(setTimeout(function(){
      if (!playing) return;
      anim(scene, [
        { transform: 'scale(1.0)', offset: 0 },
        { transform: 'scale(1.045)', offset: .55 },
        { transform: 'scale(1.0)', offset: 1 }
      ], { duration: TL.IMPACT1 - TL.IMPACT0, easing: 'cubic-bezier(.2,.8,.3,1)' });
    }, TL.IMPACT0));
  }
  /* 0.00–0.45 딥틸 페이드 인 (v162 #68665: 웜 화이트 번쩍임 → 딥틸 #0A3439 → 투명) */
  anim(ov.querySelector('.pp-wash'), [{ opacity: 1 }, { opacity: 0 }], { duration: TL.WASH_DUR, easing: 'cubic-bezier(.2,.6,.3,1)', fill: 'both' });
  /* v162(#68665): 뿌연 흰 구름 2장 → 또렷한 골드 빛줄기 2줄기 (blur 0 · 느린 패럴랙스) */
  anim(ov.querySelector('.pp-cloud-a'), [
    { opacity: 0, transform: 'translateX(0) skewX(-14deg)' },
    { opacity: .9, transform: 'translateX(7vw) skewX(-14deg)', offset: .3 },
    { opacity: .55, transform: 'translateX(16vw) skewX(-14deg)', offset: .88 },
    { opacity: 0, transform: 'translateX(22vw) skewX(-14deg)' }
  ], { duration: 2200, delay: TL.PAN0, easing: 'cubic-bezier(.3,.3,.3,1)', fill: 'both' });
  anim(ov.querySelector('.pp-cloud-b'), [
    { opacity: 0, transform: 'translateX(0) skewX(-14deg)' },
    { opacity: .62, transform: 'translateX(9vw) skewX(-14deg)', offset: .36 },
    { opacity: .38, transform: 'translateX(19vw) skewX(-14deg)', offset: .88 },
    { opacity: 0, transform: 'translateX(26vw) skewX(-14deg)' }
  ], { duration: 2300, delay: TL.PAN0 + 120, easing: 'cubic-bezier(.3,.3,.3,1)', fill: 'both' });
  /* v162(#68665): 별 12개 — 노란 뭉개진 점 → 또렷한 4각 골드 스파클 트윙클 */
  starEls.forEach(function(el, i){
    anim(el, [
      { opacity: 0, transform: 'scale(.45) rotate(0deg)' },
      { opacity: .92, transform: 'scale(1) rotate(18deg)', offset: .24 },
      { opacity: .2, transform: 'scale(.68) rotate(36deg)', offset: .52 },
      { opacity: .8, transform: 'scale(.96) rotate(54deg)', offset: .78 },
      { opacity: 0, transform: 'scale(.5) rotate(72deg)' }
    ], { duration: 1900, delay: TL.PAN0 + (i % 6) * 100, easing: 'ease-in-out', fill: 'both' });
  });
  /* v162(#68665): 하얀 검기 아크 스윕(가산광·blur) → 가느다란 골드 광택 한 줄기 (screen/blur 0) */
  anim(ov.querySelector('.pp-sweep'), [
    { opacity: 0, transform: 'rotate(16deg) translateX(0)' },
    { opacity: .9, transform: 'rotate(16deg) translateX(26vw)', offset: .18 },
    { opacity: .85, transform: 'rotate(16deg) translateX(98vw)', offset: .8 },
    { opacity: 0, transform: 'rotate(16deg) translateX(132vw)' }
  ], { duration: 1650, delay: TL.PAN0, easing: 'cubic-bezier(.3,.45,.3,.95)', fill: 'both' });
  /* 2.20–2.45 「팡!」 — 흰 전화면 플래시(0.95) → 엠블럼 자리의 약한 골드 라디얼 블룸 */
  anim(ov.querySelector('.pp-flash'), [{ opacity: 0 }, { opacity: .9, offset: .14 }, { opacity: 0 }],
    { duration: 260, delay: TL.IMPACT0, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' });

  /* 2.45–3.70 로고 글자별 바운스 (영문 메인: PANGPANG / PET WORLD) */
  chars.forEach(function(c, idx){
    const delay = TL.LOGO0 + idx * TL.STEP;
    anim(c.el, [
      { opacity: 0, transform: 'translateY(-64px) rotate(' + c.rot + 'deg) scale(.7)' },
      { opacity: 1, transform: 'translateY(14px) rotate(' + (c.rot * -0.5) + 'deg) scale(1.07)', offset: .46 },
      { opacity: 1, transform: 'translateY(0) rotate(0deg) scale(1)', offset: 1 }
    ], { duration: TL.BOUNCE, delay: delay, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'both' });
  });
  /* 뒤에서 방사형 컨페티 24개 */
  confEls.forEach(function(el, i){
    const dx = parseFloat(el.getAttribute('data-dx')) || 0, dy = parseFloat(el.getAttribute('data-dy')) || 0, rot = parseFloat(el.getAttribute('data-rot')) || 0;
    /* v162(#68665): 색종이 6색 → 앤티크 골드 다이아 글린트(같은 궤적 · 약간 짧고 차분하게) */
    anim(el, [
      { opacity: 0, transform: 'translate(0px, 0px) rotate(0deg) scale(.4)' },
      { opacity: 1, transform: 'translate(' + (dx * .5).toFixed(1) + 'px,' + (dy * .5).toFixed(1) + 'px) rotate(' + (rot * .5).toFixed(0) + 'deg) scale(1)', offset: .32 },
      { opacity: .9, transform: 'translate(' + (dx * .86).toFixed(1) + 'px,' + (dy * .86).toFixed(1) + 'px) rotate(' + rot.toFixed(0) + 'deg) scale(.94)', offset: .74 },
      { opacity: 0, transform: 'translate(' + (dx * .98).toFixed(1) + 'px,' + (dy + 34).toFixed(1) + 'px) rotate(' + (rot * 1.2).toFixed(0) + 'deg) scale(.82)' }
    ], { duration: 940, delay: TL.LOGO0 + (i % 4) * 18, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' });
  });

  /* 3.70–4.10 한글 서브 리본 슬라이드 업 */
  anim(ov.querySelector('.pp-sub'), [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'translateY(0)' }],
    { duration: TL.SUB_DUR, delay: TL.SUB0, easing: 'cubic-bezier(.2,1.2,.4,1)', fill: 'both' });
  /* 4.10–4.40 로고 하이라이트 스윕 1회 */
  anim(ov.querySelector('.pp-shine'), [
    { opacity: 0, backgroundPosition: '130% 0' },
    { opacity: 1, backgroundPosition: '64% 0', offset: .25 },
    { opacity: 1, backgroundPosition: '-24% 0', offset: .78 },
    { opacity: 0, backgroundPosition: '-56% 0' }
  ], { duration: TL.SHINE_DUR, delay: TL.SHINE0, easing: 'cubic-bezier(.4,0,.5,1)', fill: 'both' });

  /* 파티클 정지 (5.4s 대기 상태) — 스윕/컨페티/별/스파클은 여기서 끝난다 */
  /* 「팡!」 사운드 + 진동 */
  timers.push(setTimeout(function(){
    if (!playing) return;
    try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}
    try { const S = window.GameAudio; if (S && typeof S.capturePop === 'function') S.capturePop(); } catch (e) {}
  }, TL.IMPACT0));

  /* 4.70–5.40 START: 16px 상승 + 펄스 + 별가루 6개 */
  timers.push(setTimeout(function(){
    if (!playing || !btn) return;
    ts.classList.add('pp-start');
    anim(btn, [
      { opacity: 0, transform: 'translateY(16px) scale(1)' },
      { opacity: 1, transform: 'translateY(0) scale(1)' }
    ], { duration: 320, easing: 'cubic-bezier(.2,1.35,.4,1)', fill: 'both' });
    positionStardust(ov, btn);
    dustEls.forEach(function(el, i){
      anim(el, [
        { opacity: 0, transform: 'scale(.3) rotate(0deg)' },
        { opacity: 1, transform: 'scale(1.12) rotate(45deg)', offset: .5 },
        { opacity: 0, transform: 'scale(.4) rotate(90deg)' }
      ], { duration: 620, delay: 40 + i * 70, easing: 'ease-out', fill: 'both' });
    });
  }, TL.START0));
  timers.push(setTimeout(function(){
    if (!playing || !btn) return;
    /* v151(#66767·#66770): pp-pulse 제거 — 타이틀 버튼 차분 고정 */
    btn.classList.remove('pp-pulse');
  }, TL.PULSE_AT));

  /* 5.40 종료 → 타이틀 완성 상태로 크로스페이드 (v162 #68665: 260ms 페이드 + 280ms 타이틀 인) */
  timers.push(setTimeout(function(){ if (playing) finish(); }, TL.END));
}

function startOpening(force){
  const ts = $('titleScr'); if (!ts) return false;
  if (playing) return false;
  if (D.Front && D.Front.state && D.Front.state !== 'title') return false;
  const ov = buildOverlay(); if (!ov) return false;
  clearTimers(); cancelAnims();
  const mode = force ? '' : lowMode();
  lastMode = mode || '';
  playing = true; initDone = true;
  ts.classList.remove('pp-brand-in');
  ts.classList.add('pp-on');
  ts.classList.toggle('pp-low', !!mode);
  ts.classList.remove('pp-start');
  ov.hidden = false;
  ov.classList.remove('pp-out');
  /* 오디오: 기존 타이틀 BGM 첫 0.5초 페이드 인 (제스처 전이면 조용히 무시됨 · 신규 음원 0) */
  if (!mode) { try { const S = window.GameAudio; if (S && typeof S.startTitle === 'function') S.startTitle(); } catch (e) {} }
  window.addEventListener('pointerdown', onAnyPointer, true);
  window.addEventListener('keydown', onAnyKey, true);
  watchIv = setInterval(function(){
    if (!playing) return;
    if (D.Front && D.Front.state && D.Front.state !== 'title') abortNow();
  }, 200);
  if (mode) {
    /* 저사양·모션 최소화: 0.4초 페이드 + 정적 로고 (바운스·팬 생략) */
    ts.classList.add('pp-start');
    timers.push(setTimeout(function(){ if (playing) finish(); }, 400));
    return true;
  }
  requestAnimationFrame(function(){ if (playing) requestAnimationFrame(function(){ if (playing) runTimeline(ts, ov); }); });
  return true;
}

function onAnyPointer(ev){
  if (!playing) return;
  if (ev.target && ev.target.closest && ev.target.closest('#openingSkip')) return;
  finish();
}
function onAnyKey(ev){
  if (!playing) return;
  if (ev.key === 'Escape' || ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); finish(); }
}
function stopWatchers(){
  window.removeEventListener('pointerdown', onAnyPointer, true);
  window.removeEventListener('keydown', onAnyKey, true);
  if (watchIv) { clearInterval(watchIv); watchIv = null; }
  clearTimers();
}
function pulseAfterIdle(){
  const btn = $('btnStart');
  /* v151(#66767·#66770): pp-pulse 제거 — 계속 커졌다 작아지던 타이틀 버튼 애니메이션 폐지 */
  if (btn) btn.classList.remove('pp-pulse');
}
function markIdle(){
  const rp = $('titleReplay'); if (rp) rp.hidden = false;
  pulseAfterIdle();
}
/* 타이틀 완성 상태로 300ms 크로스페이드 */
function finish(){
  if (!playing) return;
  playing = false;
  stopWatchers();
  const ts = $('titleScr'), ov = $('openingScr'), btn = $('btnStart');
  safeSet();
  ts.classList.remove('pp-on', 'pp-start', 'pp-low');
  ts.classList.add('pp-brand-in');
  /* v162(#68665): 오프닝 → 타이틀 전환 — 오버레이 페이드아웃(260ms)과 타이틀 인(280ms)을 같은 호흡으로 겹쳐 날카롭게 */
  setTimeout(function(){ ts.classList.remove('pp-brand-in'); }, 360);
  if (btn) btn.classList.remove('pp-pulse'); /* v151: pp-pulse 폐지 */
  if (ov) {
    ov.classList.add('pp-out');
    setTimeout(function(){
      if (playing) return;
      cancelAnims();
      ov.hidden = true; ov.classList.remove('pp-out');
    }, 260);
  }
}
/* 게임 시작 등으로 타이틀이 닫힐 때: 즉시 정리 (연출 없음) */
function abortNow(){
  if (!playing) return;
  playing = false;
  stopWatchers(); cancelAnims();
  const ts = $('titleScr'), ov = $('openingScr'), btn = $('btnStart');
  if (ts) ts.classList.remove('pp-on', 'pp-start', 'pp-low', 'pp-brand-in');
  if (btn) btn.classList.remove('pp-pulse');
  if (ov) { ov.hidden = true; ov.classList.remove('pp-out'); }
}

/* ================================================================ 2) 부트 연결 */
function onTitleReady(){
  const rp = $('titleReplay'); if (rp) rp.hidden = false;
  if (safeGet() === '1') { markIdle(); return; }
  timers.push(setTimeout(function(){ startOpening(false); }, 230));
}
function init(){
  if (initDone) return; initDone = true;
  buildOverlay();
  /* #titleReplay 「오프닝 다시 보기」 → 5.4초 오프닝 재생 (기존 cinematic 오프닝 대신) */
  const ts = $('titleScr');
  if (ts && !ts._v143Replay) {
    ts._v143Replay = 1;
    ts.addEventListener('click', function(ev){
      const t = ev.target && ev.target.closest ? ev.target.closest('#titleReplay') : null;
      if (!t) return;
      ev.preventDefault(); ev.stopPropagation();
      if (playing) return;
      const ov = buildOverlay(); if (ov) { ov.hidden = true; ov.classList.remove('pp-out'); }
      startOpening(true);
    }, true);
  }
  let tries = 0;
  const iv = setInterval(function(){
    tries++;
    const ready = !!(window.FANTASY && window.FANTASY.ready === true) || !!(D.app && D.app.ready);
    if (D.Front && D.Front.state === 'title' && ready) { clearInterval(iv); onTitleReady(); return; }
    if (tries > 2400) clearInterval(iv); /* ~4분 안전 상한 */
  }, 80);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

V143.opening = {
  VERSION: '143',
  TL: TL,
  play: function(){ return startOpening(true); },
  skip: function(){ finish(); return true; },
  abort: abortNow,
  get playing(){ return playing; },
  get mode(){ return lastMode; },
  lowMode: lowMode,
  seen: function(){ return safeGet() === '1'; }
};
})(window.CPL);

;

/* ─── [9/14] petland-v144-survival-evo.js ─── */
/* 🐾 큐브 펫 랜드 (CUBE PET LAND) ?v=174 — 펫 서바이벌 '몬스터 웨이브!' 보스·진화 카드·초반 템포 강화
   · style-v144-survival-evo.css · js/petland-v144-survival-evo.js (신규 파일 2개)
   · v151(#66596·#66618·#66628): 진화 조합식 행 보유 현황 배지(evoOwned·decorateEvoList) · 보스 교전 BOSS! 시간 무제한 타이머(v59 모델 래핑) · 왕 출현 2초 전 예고
   · petland-arcade.js · petland-arcade-ui.js · petland-v106-games.js 무접촉 — 로드 후
     UI.arcade.renderSurvivalHud 를 런타임 래핑해 DOM 만 보강한다(원본 동작 100% 보존).
   · 신규 이미지 0장 — 기존 survival-aqua WebP · chibi PNG 아이콘만 재사용.

   ① 레벨업 3택 카드 — 짧은 핵심 수치 칩(피해 +88% · 범위 +33% · 피해 +16% …)
      + 진화 짝 조합식 칩([무기]+[패시브]=[진화] 아이콘 3개 · '진화 가능!' / 짝 이름)
   ② 보스 등장 경고 띠 — 'WARNING · 보스 출현!' + 보스 이름(중간/최종) · 앰버/크림슨 리본
      · 실측 상단 HUD(← y104~136 · 슬롯 y148~184 · 플로트 y118~146 · 배너 y190~224)와 0px² 비겹침 — y = safe + 234px
   ③ 웨이브 전환 배너(.sv-banner.wave) — 앰버 링 · 골드 타이틀 · 글로우 펄스 (CSS)
   ④ 보스 HP 바(#svBoss) — 빨강→금빛 그라데이션 필 · 금빛 링/글로우 · 최종 보스 크림슨+골드
   ⑤ 초반 템포 알림 뱃지(#svNotiLayer) — 정예 등장/정예 격파 · 보물 상자(남은 시간) ·
      황금 몹/보물 상자 몹 등장 · 보너스 획득(코인 +N) — 우측 상단 정돈 스택(최대 3 · 2.4초)
*/
window.CPL = window.CPL || {};
(function (D) {
  'use strict';
  var W = D.W = D.W || {};
  var V = '?v=174';
  var UI = D.UI = D.UI || {};
  var AUI = UI.arcade = UI.arcade || {};
  var ART_BASE = 'assets/artpack/survival-aqua/';
  var CHIBI_BASE = 'assets/icons/chibi/128/';

  var WARN_MS = 2600;      /* 보스 경고 띠 노출 */
  var NOTI_MS = 2400;      /* 알림 뱃지 1개 체류 */
  var NOTI_MAX = 3;        /* 동시 최대 3개 */
  var WARN_TOP = 234;      /* safe-area + 234px — ←(104~136) · 슬롯(148~184) · 플로트(118~146) · 배너(190~224) 아래 10px */
  var NOTI_TOP = 300;      /* safe-area + 300px — 경고 띠(y234~290) 아래 10px · 우측 정렬(right 10) */
  var RIBBON_EST_H = 56;   /* 경고 띠 실측 높이(55.3px — 패딩 8+7 · 1행 20 · 간격 2 · 2행 16.3 · 테두리 3 ≈ 56) */

  /* 패시브 1줄 핵심 수치 칩 (SV_PASSIVES.desc 를 카드 폭 99px 안에 들어오는 짧은 칩으로) */
  var PASSIVE_CHIPS = {
    might: [['피해', '+16%']],
    wind: [['이동', '+8%']],
    blast: [['범위', '+12%']],
    swift: [['쿨', '-9%']],
    hawk: [['자석', '+0.15m'], ['치명', '+7%']],
    life: [['최대HP', '+15'], ['회복', '+0.4/s']],
    magnet: [['자석', '+50%'], ['젬', '청소']],  /* v170(#70482·#70487): 자석 문장 Lv.1→5 뱀서 정석 +50/100/150/200/300% — statChips 가 단계별 값 출력 */
    clover: [['드랍', '+18%'], ['치명', '+6%']]
  };
  var MAGNET_LV_CHIP = ['+50%', '+100%', '+150%', '+200%', '+300%']; /* v170: 자석 문장 Lv.1→5 뱀서 Attractorb 정석 */
  var EVO_ULT_CSS = '#svEvoFx'; /* v170(#70492): 궁극 진화 완성 풀 연출 레이어 */
  var PICK_LABEL = { magnet: '전체 젬 흡입!', bomb: '주변 폭발!', heal: '체력 회복!' };

  /* v151(#66618·#66628): 보스 교전 = BOSS! (시간 무제한) — v59 슬림 HUD 모델을 런타임 래핑해 타이머 자리를 'BOSS!' 로 */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtClock(t) { t = Math.max(0, Math.floor(+t || 0)); return pad2(Math.floor(t / 60)) + ':' + pad2(t % 60); }
  function patchV59Model(m) {
    if (!m || m.game !== 'survival') return m;
    var sv = null;
    try { var hud = (W.arcadeHud && W.arcadeHud()) || {}; sv = hud.survival || null; } catch (e) { sv = null; }
    if (!sv) return m;
    if (sv.bossMode) {
      m.big = 'BOSS!';
      m.alert = true;
      var fin = !!(sv.boss && (sv.boss.final || (sv.boss.name && sv.boss.name.indexOf('왕') >= 0)));
      m.sub = fin ? '시간 무제한 · 왕을 쓰러뜨려라!' : '시간 무제한 · 보스를 쓰러뜨려라!';
    } else if (sv.survT != null) {
      m.big = fmtClock(sv.survT);
      m.alert = false;
    }
    return m;
  }
  function installV59() {
    if (!AUI || !AUI.v59 || typeof AUI.v59.model !== 'function') return false;
    if (AUI.v59._svV151) return true;
    var orig = AUI.v59.model;
    AUI.v59.model = function (gid) {
      var m = orig.apply(this, arguments);
      try { return patchV59Model(m); } catch (e) { return m; }
    };
    AUI.v59._svV151 = true;
    return true;
  }
  function patchLegacyTimer(sv) {
    var tm = document.getElementById('svTimer'); var hudEl = document.getElementById('survivalHud');
    if (hudEl) hudEl.classList.toggle('sv-bossmode', !!(sv && sv.bossMode));
    if (tm && sv && sv.bossMode && tm.textContent !== 'BOSS!') tm.textContent = 'BOSS!';
  }

  /* v151(#66596): 진화 조합식 — 내 보유 현황(무기/짝꿍 Lv.X · 진화 가능/완료) 계산 + 행 DOM 보강 */
  function evoOwned(sv) {
    var list = W.SV_EVO_LIST || [];
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var e = list[i]; if (!e) continue;
      var ow = ownedWeapon(sv, e.wid);
      var wl = ow ? (ow.lvl | 0) : 0, wev = !!(ow && ow.evolved);
      var pl = (sv && sv.passives && sv.passives[e.pid]) || 0;
      var ready = !wev && wl >= 3 && pl >= 2;
      out.push({
        wid: e.wid, pid: e.pid, name: e.name,
        wOwned: !!ow, wLvl: wl, wEvolved: wev,
        pOwned: pl > 0, pLvl: pl,
        wText: wev ? '진화 완료' : (ow ? '보유 Lv.' + wl : '미보유'),
        pText: pl > 0 ? '짝꿍 Lv.' + pl : '짝꿍 미보유',
        ready: ready, done: wev
      });
    }
    return out;
  }
  function decorateEvoList(sv) {
    var de = document.getElementById('svDraftEvo'); if (!de) return 0;
    var rows = de.querySelectorAll ? de.querySelectorAll('.svf-row') : null;
    var info = evoOwned(sv), by = {};
    for (var i = 0; i < info.length; i++) by[info[i].wid] = info[i];
    var chips = de.querySelectorAll ? de.querySelectorAll('.svf-chip') : null;
    if (chips && chips.length) {
      for (var c = 0; c < chips.length; c++) {
        var ch = chips[c]; var cwid = ch.getAttribute ? ch.getAttribute('data-evo-wid') : null; var co = cwid ? by[cwid] : null;
        if (!co) continue;
        ch.classList.toggle('own', !!(co.wOwned || co.pOwned));
        ch.classList.toggle('ready', !!co.ready);
        ch.classList.toggle('done', !!co.done);
      }
    }
    if (!rows || !rows.length) return 0;
    var n = 0;
    for (var j = 0; j < rows.length; j++) {
      var row = rows[j]; var wid = row.getAttribute ? row.getAttribute('data-evo-row') : null; var o = wid ? by[wid] : null; if (!o) continue;
      if (row.getAttribute('data-svfo') === '1') continue;
      row.setAttribute('data-svfo', '1');
      n++;
      var tx = (row.querySelector && row.querySelector('.svf-txt')) || row;
      var box = document.createElement('span'); box.className = 'svf-own';
      var w = document.createElement('em'); w.className = 'svf-ol ' + (o.wEvolved ? 'evo' : o.wOwned ? 'on' : 'off') + ' w';
      w.textContent = o.wText; box.appendChild(w);
      var p = document.createElement('em'); p.className = 'svf-ol ' + (o.pOwned ? 'on' : 'off') + ' p';
      p.textContent = o.pText; box.appendChild(p);
      if (o.ready) { var r = document.createElement('em'); r.className = 'svf-ready'; r.textContent = '진화 가능!'; box.appendChild(r); }
      tx.appendChild(box);
      if (o.ready) row.classList.add('is-ready');
      else if (o.done) row.classList.add('is-evo');
      else if (o.wOwned && o.pOwned) row.classList.add('is-both');
      else if (o.wOwned || o.pOwned) row.classList.add('is-part');
    }
    return n;
  }

  function nowMs() {
    try { return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); }
    catch (e) { return Date.now(); }
  }
  function num1(v) { return String(Math.round(v * 10) / 10); }
  function pct(from, to) {
    if (!(from > 0) || !(to > 0)) return '';
    var d = Math.round((to / from - 1) * 100);
    return (d >= 0 ? '+' : '') + d + '%';
  }
  function weaponsDef() { return W.SV_WEAPONS || {}; }
  function passivesDef() { return W.SV_PASSIVES || {}; }
  function ownedWeapon(sv, id) {
    var ws = (sv && sv.weapons) || [];
    for (var i = 0; i < ws.length; i++) if (ws[i] && ws[i].id === id) return ws[i];
    return null;
  }

  /* ---------------------------------------------------------------- ① 카드 핵심 수치 */
  function statChips(card, sv) {
    var out = [];
    if (!card) return out;
    var defs = weaponsDef();
    if (card.kind === 'wup') {
      var def = defs[card.wid]; if (!def) return out;
      var own = ownedWeapon(sv, card.wid);
      var cur = own ? (own.lvl | 0) : 1;
      if (!own) { var m = /Lv\.(\d+)/.exec(card.title || ''); if (m) cur = Math.max(1, (+m[1]) - 1); }
      var ci = Math.max(0, Math.min(2, cur - 1));
      var ni = Math.max(0, Math.min(2, cur));       /* 다음 레벨 = 0-index cur */
      if (def.dmg && def.dmg[ni] != null && def.dmg[ci] != null) out.push({ k: '피해', v: pct(def.dmg[ci], def.dmg[ni]) });
      if (def.r && def.r[ni] != null && def.r[ci] != null) out.push({ k: '범위', v: pct(def.r[ci], def.r[ni]) });
    } else if (card.kind === 'wnew') {
      var d2 = defs[card.wid]; if (!d2) return out;
      if (d2.dmg && d2.dmg[0] != null) out.push({ k: '피해', v: String(d2.dmg[0]) });
      if (d2.r && d2.r[0] != null) out.push({ k: '범위', v: num1(d2.r[0]) + 'm' });
    } else if (card.kind === 'pup') {
      var arr = PASSIVE_CHIPS[card.pid];
      if (card.pid === 'magnet') {
        /* v170(#70482·#70487): 자석 문장 카드 — 다음 레벨의 실제 흡입 증가율(+50/100/150/200/300%) */
        var mlv = ((sv && sv.passives && sv.passives.magnet) || 0) + 1;
        out.push({ k: '자석', v: MAGNET_LV_CHIP[Math.max(1, Math.min(5, mlv)) - 1] });
        out.push({ k: '젬', v: '청소' });
      } else if (arr) for (var i = 0; i < arr.length; i++) out.push({ k: arr[i][0], v: arr[i][1] });
    } else if (card.kind === 'evo') {
      out.push({ k: '진화', v: '각성' });
    }
    return out;
  }

  /* ---------------------------------------------------------------- ① 진화 짝 힌트 */
  function evoHint(card, sv) {
    if (!card) return null;
    var defs = weaponsDef(), pds = passivesDef();
    if (card.kind === 'evo') {
      var ed = defs[card.wid]; if (!ed || !ed.evo) return null;
      return { state: 'evo', wid: card.wid, pid: ed.evo.passive, text: '진화 완성!', evoName: ed.evo.name };
    }
    var wid = null, pid = null, state = 'pair', text = '';
    if (card.kind === 'wup' || card.kind === 'wnew') {
      var def = defs[card.wid]; if (!def || !def.evo) return null;
      wid = card.wid; pid = def.evo.passive;
      var pLv = (sv && sv.passives && sv.passives[pid]) || 0;
      var own = ownedWeapon(sv, wid);
      var wl = own ? (own.lvl | 0) : 1;
      var after = card.kind === 'wup' ? Math.min(3, wl + 1) : 1;
      var ready = card.kind === 'wup' && after >= 3 && pLv >= 2 && !(own && own.evolved);
      state = ready ? 'ready' : 'pair';
      text = ready ? '진화 가능!' : ((pds[pid] && pds[pid].ko) || pid);
      return { state: state, wid: wid, pid: pid, text: text, evoName: def.evo.name };
    }
    if (card.kind === 'pup') {
      pid = card.pid;
      var owned = null, anyW = null;
      for (var k in defs) {
        var dd = defs[k]; if (!dd || !dd.evo || dd.evo.passive !== pid) continue;
        if (!anyW) anyW = k;
        var ow = ownedWeapon(sv, k);
        if (ow && !ow.evolved) {
          if (!owned || (ow.lvl | 0) > owned.lvl) owned = { id: k, lvl: ow.lvl | 0 };
        }
      }
      wid = owned ? owned.id : anyW;
      if (!wid) return null;                         /* magnet · clover — 진화 무기 없음 */
      var pcur = (sv && sv.passives && sv.passives[pid]) || 0;
      var ow2 = ownedWeapon(sv, wid);
      var rdy = !!(ow2 && (ow2.lvl | 0) >= 3 && !ow2.evolved && (pcur + 1) >= 2);
      state = rdy ? 'ready' : 'pair';
      text = rdy ? '진화 가능!' : (defs[wid].ko || wid);
      return { state: state, wid: wid, pid: pid, text: text, evoName: defs[wid].evo.name };
    }
    return null;
  }

  /* ---------------------------------------------------------------- 아이콘 URL (기존 에셋만) */
  function artName(id, evolved) {
    var m = evolved ? (W.SV_ART_EVO && W.SV_ART_EVO[id]) : (W.SV_ART && W.SV_ART[id]);
    if (m) return m;
    return W.SV_ART && W.SV_ART.holy ? W.SV_ART.holy : 'sword';
  }
  function fallbackUrl(id) {
    var p = W.SV_PNG && W.SV_PNG[id];
    return p ? ('assets/minigames/' + p + '.png' + V) : '';
  }
  function makeArtImg(id, evolved, cls) {
    var img = document.createElement('img');
    img.className = cls || '';
    img.alt = '';
    img.draggable = false;
    img.setAttribute('aria-hidden', 'true');
    img.src = ART_BASE + artName(id, evolved) + '.webp' + V;
    var fb = fallbackUrl(id);
    if (fb) img.onerror = function () { this.onerror = null; this.src = fb; };
    return img;
  }

  /* ---------------------------------------------------------------- ① 카드 DOM 보강 */
  function buildEvoHintDom(hint) {
    var box = document.createElement('div');
    box.className = 'svc-evo r-' + hint.state + (hint.state === 'ready' ? ' is-ready' : '');
    box.setAttribute('data-evo', hint.wid + ':' + hint.pid);
    var eq = document.createElement('div');
    eq.className = 'svc-eq';
    if (hint.state === 'evo') {
      eq.appendChild(makeArtImg(hint.wid, true, 'svc-ic evc'));
    } else {
      eq.appendChild(makeArtImg(hint.wid, false, 'svc-ic'));
      var o1 = document.createElement('div'); o1.className = 'svc-op'; o1.textContent = '+'; eq.appendChild(o1);
      eq.appendChild(makeArtImg(hint.pid, false, 'svc-ic'));
      var o2 = document.createElement('div'); o2.className = 'svc-op'; o2.textContent = '='; eq.appendChild(o2);
      eq.appendChild(makeArtImg(hint.wid, true, 'svc-ic evc'));
    }
    box.appendChild(eq);
    var tx = document.createElement('div');
    tx.className = 'svc-tx';
    tx.textContent = hint.text || '';
    box.appendChild(tx);
    return box;
  }
  function decorateDraft(sv) {
    var wrap = document.getElementById('svDraftCards'); if (!wrap) return 0;
    var cards = sv.draft || [];
    var btns = wrap.querySelectorAll('.sv-card');
    var n = 0;
    for (var i = 0; i < btns.length; i++) {
      var btn = btns[i]; var c = cards[i]; if (!c) continue;
      if (btn.getAttribute('data-svc') === '1') continue;
      btn.setAttribute('data-svc', '1');
      n++;
      var em = (btn.lastElementChild && btn.lastElementChild.tagName === 'EM') ? btn.lastElementChild : null;
      if (c.kind !== 'evo') btn.classList.add('svc-no-desc');
      var chips = statChips(c, sv);
      if (chips.length) {
        var box = document.createElement('div'); box.className = 'svc-chips';
        for (var j = 0; j < chips.length; j++) {
          var st = document.createElement('div'); st.className = 'svc-stat';
          var k = document.createElement('div'); k.className = 'svc-k'; k.textContent = chips[j].k;
          var v = document.createElement('div'); v.className = 'svc-v'; v.textContent = chips[j].v;
          st.appendChild(k); st.appendChild(v); box.appendChild(st);
        }
        btn.insertBefore(box, em);
      }
      var hint = evoHint(c, sv);
      if (hint) btn.insertBefore(buildEvoHintDom(hint), em);
    }
    return n;
  }

  /* ---------------------------------------------------------------- ② 보스 경고 띠 */
  var warnEl = null;
  function ensureBossWarn() {
    if (warnEl && warnEl.isConnected) return warnEl;
    var play = document.getElementById('arcadePlay'); if (!play) return null;
    warnEl = document.createElement('div');
    warnEl.id = 'svBossWarn';
    warnEl.className = 'sv-boss-warn';
    warnEl.setAttribute('role', 'status');
    warnEl.setAttribute('aria-live', 'assertive');
    var top = document.createElement('div'); top.className = 'svbw-top';
    var kick = document.createElement('div'); kick.className = 'svbw-kick'; kick.textContent = 'WARNING';
    var sep = document.createElement('div'); sep.className = 'svbw-sep'; sep.textContent = '·';
    var title = document.createElement('div'); title.className = 'svbw-title'; title.textContent = '보스 출현!';
    top.appendChild(kick); top.appendChild(sep); top.appendChild(title);
    var name = document.createElement('div'); name.className = 'svbw-name';
    warnEl.appendChild(top); warnEl.appendChild(name);
    play.appendChild(warnEl);
    return warnEl;
  }
  function showBossWarn(sv) {
    var el = ensureBossWarn(); if (!el) return;
    var boss = sv.boss || {}; var fin = !!boss.final;
    var kick = el.querySelector('.svbw-kick');
    var title = el.querySelector('.svbw-title');
    var name = el.querySelector('.svbw-name');
    if (kick) kick.textContent = fin ? 'FINAL WARNING' : 'WARNING';
    if (title) title.textContent = '보스 출현!';
    if (name) name.textContent = boss.name || (fin ? '최종 보스' : '보스');
    el.classList.remove('pre');
    try { el.removeAttribute('data-pre'); } catch (eP) {}
    el.classList.toggle('final', fin);
    el.classList.add('on');
    st.warnUntil = nowMs() + WARN_MS;
  }
  function hideBossWarn() {
    if (warnEl) { warnEl.classList.remove('on'); warnEl.classList.remove('final'); warnEl.classList.remove('pre'); try { warnEl.removeAttribute('data-pre'); } catch (eP) {} }
  }

  /* ---------------------------------------------------------------- ⑤ 알림 뱃지 스택 */
  var notiLayer = null;
  function ensureNotiLayer() {
    if (notiLayer && notiLayer.isConnected) return notiLayer;
    var play = document.getElementById('arcadePlay'); if (!play) return null;
    notiLayer = document.createElement('div');
    notiLayer.id = 'svNotiLayer';
    notiLayer.className = 'sv-noti-layer';
    notiLayer.setAttribute('aria-live', 'polite');
    play.appendChild(notiLayer);
    return notiLayer;
  }
  function buildNotiEl(o) {
    var el = document.createElement('div');
    el.className = 'sv-noti tone-' + (o.tone || 'gold');
    var img = document.createElement('img');
    img.className = 'sv-ni-img'; img.alt = ''; img.draggable = false;
    img.setAttribute('aria-hidden', 'true');
    img.src = CHIBI_BASE + o.icon + V;
    var col = document.createElement('div'); col.className = 'sv-ni-col';
    var k = document.createElement('div'); k.className = 'sv-ni-k'; k.textContent = o.kicker || '';
    var tx = document.createElement('div'); tx.className = 'sv-ni-tx'; tx.textContent = o.text || '';
    col.appendChild(k); col.appendChild(tx);
    el.appendChild(img); el.appendChild(col);
    if (o.value != null) {
      var v = document.createElement('div'); v.className = 'sv-ni-v'; v.textContent = o.value; el.appendChild(v);
    }
    return el;
  }
  function addNoti(o, now) {
    var layer = ensureNotiLayer(); if (!layer) return null;
    var el = buildNotiEl(o);
    el._exp = now + (o.ms || NOTI_MS);
    layer.appendChild(el);
    st.notis.push(el);
    while (st.notis.length > NOTI_MAX) {
      var old = st.notis.shift();
      if (old && old.parentNode) old.parentNode.removeChild(old);
    }
    return el;
  }
  function clearNotis() {
    if (notiLayer) { while (notiLayer.firstChild) notiLayer.removeChild(notiLayer.firstChild); }
    st.notis.length = 0;
    st.chestEl = null;
  }
  function expireNotis(now) {
    for (var i = st.notis.length - 1; i >= 0; i--) {
      var n = st.notis[i];
      if (!n) { st.notis.splice(i, 1); continue; }
      if (!n.isConnected) { st.notis.splice(i, 1); continue; }
      if (now >= n._exp) {
        if (n.parentNode) n.parentNode.removeChild(n);
        st.notis.splice(i, 1);
      }
    }
  }
  /* 보물 상자 — 상자가 있는 동안 우측 맨 위에 남은 초 카운트다운 (— 떨어지면 사라짐) */
  function updateChestNoti(sv, now) {
    var layer = ensureNotiLayer(); if (!layer) return;
    var c = sv.chest;
    var show = !!(c && c.t > 0 && !sv.paused && !sv.over);
    if (show) {
      if (!st.chestEl || !st.chestEl.isConnected) {
        st.chestEl = buildNotiEl({ tone: 'chest', icon: 'chest_treasure.png', kicker: '보물 상자', text: '열기까지', value: '' });
        st.chestEl.classList.add('sv-noti-live');
        layer.insertBefore(st.chestEl, layer.firstChild);
      }
      var v = st.chestEl.querySelector('.sv-ni-v');
      var txt = Math.max(0, Math.ceil(c.t)) + '초';
      if (v && v.textContent !== txt) v.textContent = txt;
    } else if (st.chestEl) {
      if (st.chestEl.parentNode) st.chestEl.parentNode.removeChild(st.chestEl);
      st.chestEl = null;
    }
  }

  /* ---------------------------------------------------------------- 상태 */
  var st = {
    installed: false, lastT: -1, decoKey: null,
    bossKey: null, warnUntil: 0,
    eliteSet: (typeof Set === 'function') ? new Set() : null,
    eliteList: [],
    bonusOn: false, bonusKills: null,
    notis: [], chestEl: null
  };
  function resetRunState() {
    st.decoKey = null; st.bossKey = null; st.warnUntil = 0;
    if (st.eliteSet) st.eliteSet.clear();
    st.eliteList.length = 0;
    st.bonusOn = false; st.bonusKills = null;
    hideBossWarn();
    clearNotis();
  }

  function trackElites(live, now) {
    if (!st.eliteSet) return;
    var es = (live && live.enemies) || [];
    for (var i = 0; i < es.length; i++) {
      var e = es[i];
      if (!e || !e.alive || !e.elite || e.golden || e.boss) continue;
      if (!st.eliteSet.has(e)) {
        st.eliteSet.add(e); st.eliteList.push(e);
        addNoti({ tone: 'elite', icon: 'crown_rank.png', kicker: 'ELITE', text: '정예 몬스터 등장!' }, now);
      }
    }
    for (var j = st.eliteList.length - 1; j >= 0; j--) {
      var q = st.eliteList[j];
      if (q && !q.alive) {
        st.eliteList.splice(j, 1); st.eliteSet.delete(q);
        addNoti({ tone: 'elite', icon: 'trophy.png', kicker: 'ELITE 처치', text: '정예 격파! 보너스 골드' }, now);
      }
    }
  }

  /* ---------------------------------------------------------------- v170(#70492) 궁극 진화 풀 연출 레이어
     #svEvoFx — 골드/퍼플 글로우 · 회전 빛살 · 3겹 충격 링 · 별 스파크 · 「ULTIMATE EVOLUTION / 궁극 진화! / 무기명」 타이틀.
     sv.evoBanner.ult 가 켜져 있는 동안만 .on (3.4초) — 꺼지면 display:none 으로 겹침 0. */
  function syncEvoFx(sv) {
    if (typeof document === 'undefined') return null;
    var play = document.getElementById('arcadePlay'); if (!play) return null;
    var el = document.getElementById('svEvoFx');
    if (!el) {
      el = document.createElement('div'); el.id = 'svEvoFx'; el.className = 'sv-evofx'; el.setAttribute('aria-hidden', 'true');
      el.innerHTML = '<i class="ef-glow"></i><i class="ef-rays"></i>' +
        '<i class="ef-ring r1"></i><i class="ef-ring r2"></i><i class="ef-ring r3"></i>' +
        '<i class="ef-spark s1"></i><i class="ef-spark s2"></i><i class="ef-spark s3"></i><i class="ef-spark s4"></i><i class="ef-spark s5"></i><i class="ef-spark s6"></i>' +
        '<div class="ef-title"><small>ULTIMATE EVOLUTION</small><b>궁극 진화!</b><span class="ef-name"></span></div>';
      play.appendChild(el);
    }
    var b = sv && sv.evoBanner;
    var on = !!(b && b.ult);
    var nm = el.querySelector('.ef-name'); if (nm && b && nm.textContent !== (b.name || '')) nm.textContent = b.name || '';
    if (on) {
      var key = (sv.evos || 0) + ':' + (b.wid || '') + ':' + (b.name || '');
      if (el.getAttribute('data-key') !== key) {
        el.setAttribute('data-key', key);
        el.classList.remove('on'); try { void el.offsetWidth; } catch (e) {}
        el.classList.add('on');
      } else if (!el.classList.contains('on')) el.classList.add('on');
    } else if (el.classList.contains('on')) el.classList.remove('on');
    return el;
  }

  /* ---------------------------------------------------------------- renderSurvivalHud 래퍼 */
  function afterRender(sv) {
    var now = nowMs();
    try { syncEvoFx(sv); } catch (eEf) {}
    if (!sv) { hideBossWarn(); return; }
    var t = +sv.t || 0;
    if (st.lastT < 0 || t < st.lastT - 0.5) {
      resetRunState();
      st.lastT = t;
      st.bonusKills = (sv.bonusMobsKilled != null) ? sv.bonusMobsKilled : 0;
      st.bonusOn = !!sv.bonusMob;
    } else { st.lastT = t; }

    /* ① 레벨업 3택 카드 — 원본이 innerHTML 을 새로 그린 순간에만 1회 보강 */
    if (sv.paused === 'draft' && sv.draft && sv.draft.length) {
      var key = (sv.levelups || 0) + ':' + sv.draft.map(function (c) { return c.kind + (c.wid || c.pid || ''); }).join(',');
      var wrap = document.getElementById('svDraftCards');
      var first = wrap && wrap.firstElementChild;
      if (st.decoKey !== key || (first && first.getAttribute('data-svc') !== '1')) {
        st.decoKey = key;
        decorateDraft(sv);
      }
      /* v151(#66596): 진화 조합식 행에도 내 보유(무기/짝꿍 Lv.X · 진화 가능!) 표시 */
      try { decorateEvoList(sv); } catch (eEv) {}
    } else { st.decoKey = null; }

    /* v151(#66618·#66628): 보스 교전 = BOSS! 타이머 */
    try { patchLegacyTimer(sv); } catch (eTm) {}

    /* ② 보스 등장 경고 띠 */
    var boss = sv.boss;
    if (boss) {
      var bkey = (sv.bossKills || 0) + '|' + (boss.name || '') + '|' + Math.round(boss.maxHp || 0);
      if (bkey !== st.bossKey) { st.bossKey = bkey; showBossWarn(sv); }
    } else { st.bossKey = null; }
    var modalOpen = sv.paused === 'draft' || sv.paused === 'chest' || sv.paused === 'offer';
    var warn = ensureBossWarn();
    /* ②-b v150: 보스 출현 2초 전 예고 — live bossT 가 0 < t <= 2 이고 아직 보스가 없으면
       경고 띠를 'pre' 모드로 먼저 띄워 박동 강조 + 남은 초 카운트다운(보스 스폰 시 기존 경고 띠가 이어받는다) */
    var liveS = (W.arcade && W.arcade.active === 'survival') ? W.arcade.sv : null;
    var preN = (!boss && !modalOpen && !sv.over && liveS && !liveS.boss && !liveS.over && !liveS.paused && +liveS.bossT > 0 && +liveS.bossT <= 2.0) ? Math.max(1, Math.ceil(+liveS.bossT)) : 0;
    /* v151(#66618·#66628): 왕(최종 보스) 출현 2초 전 예고 — 3분 도전 2:28 · 10분 정규 9:58 (제한 시간 도달 시 왕 소환) */
    var _preBossN = preN;
    if (!(preN > 0) && !boss && !modalOpen && !sv.over && !sv.timeUp && (sv.mode === 'quick' || sv.mode === 'regular')) {
      var _kingAt = sv.mode === 'quick' ? Math.max(1, (+sv.limit || 180) - 30) : (+sv.limit || 600);
      var _kingEta = _kingAt - (+sv.survT != null ? +sv.survT : (+sv.t || 0));
      if (_kingEta > 0 && _kingEta <= 2.0) preN = Math.max(1, Math.ceil(_kingEta));
    }
    if (warn) {
      if (preN > 0) {
        var _pk = warn.querySelector('.svbw-kick'), _pt = warn.querySelector('.svbw-title'), _pn = warn.querySelector('.svbw-name');
        if (_pk) _pk.textContent = 'WARNING';
        if (_pt) _pt.textContent = '보스 출현 임박!';
        if (_pn) _pn.textContent = preN + '초 후 등장 — 준비하세요!';
        warn.classList.remove('final'); warn.classList.add('on', 'pre');
        if (_preBossN <= 0) { /* v151(#66618·#66628): 왕(최종 보스) 예고 — 문구·크림슨 골드만 교체 */
          if (_pk) _pk.textContent = 'FINAL WARNING';
          if (_pt) _pt.textContent = '왕 출현 임박!';
          if (_pn) _pn.textContent = preN + '초 후 왕 등장 — 준비하세요!';
          warn.classList.add('final');
        }
        try { warn.setAttribute('data-pre', String(preN)); } catch (eP0) {}
        st.warnUntil = Math.max(st.warnUntil || 0, now + 300);
      } else if (warn.classList.contains('pre')) {
        warn.classList.remove('pre'); warn.classList.remove('on');
        try { warn.removeAttribute('data-pre'); } catch (eP1) {}
        st.warnUntil = 0;
      }
      var keep = warn.classList.contains('on') && !sv.over && !modalOpen && now < st.warnUntil;
      if (!keep && warn.classList.contains('on')) warn.classList.remove('on');
    }
    var layer0 = ensureNotiLayer();
    if (layer0) layer0.classList.toggle('is-hidden', modalOpen && !sv.over);

    /* ⑤ 알림 뱃지 — 모달·종료 중에는 새로 띄우지 않는다 */
    if (sv.over) { clearNotis(); hideBossWarn(); return; }
    var paused = !!sv.paused;
    if (!paused) {
      var live = (W.arcade && W.arcade.active === 'survival') ? W.arcade.sv : null;
      /* 정예 등장/격파 */
      if (live) trackElites(live, now);
      /* 돌발 보너스 몹(황금 몹 / 보물 상자 몹) 등장 */
      var bm = sv.bonusMob;
      if (bm && !st.bonusOn) {
        st.bonusOn = true;
        if (bm.kind === 'chest') addNoti({ tone: 'gold', icon: 'chest_treasure.png', kicker: '보너스', text: '보물 상자 몹 등장!' }, now);
        else addNoti({ tone: 'gold', icon: 'star_gold.png', kicker: '보너스', text: '황금 몹 등장!' }, now);
      } else if (!bm) st.bonusOn = false;
      /* 보너스 획득 (코인 +N) */
      var bk = sv.bonusMobsKilled || 0;
      if (st.bonusKills == null) st.bonusKills = bk;
      if (bk > st.bonusKills && sv.bonusLast) {
        st.bonusKills = bk;
        var bl = sv.bonusLast;
        addNoti({ tone: 'gold', icon: 'coin.png', kicker: '보너스 획득!', text: PICK_LABEL[bl.pick] || '보너스!', value: '+' + (bl.coins || 0) + ' 코인' }, now);
      } else if (bk > st.bonusKills) st.bonusKills = bk;
    }
    /* 보물 상자 카운트다운 뱃지 (상시 유지) */
    updateChestNoti(sv, now);
    /* 만료 정리 */
    expireNotis(now);
  }

  function install() {
    if (st.installed) return true;
    if (!AUI || typeof AUI.renderSurvivalHud !== 'function') return false;
    var orig = AUI.renderSurvivalHud;
    AUI.renderSurvivalHud = function (sv) {
      var r = orig.apply(this, arguments);
      try { afterRender(sv); } catch (e) {}
      return r;
    };
    st.installed = true;
    try { installV59(); } catch (eV59) {}
    return true;
  }

  /* ---------------------------------------------------------------- 검증/디버그 훅 */
  var API = {
    version: 'v144',
    WARN_MS: WARN_MS, NOTI_MS: NOTI_MS, NOTI_MAX: NOTI_MAX,
    WARN_TOP: WARN_TOP, NOTI_TOP: NOTI_TOP, RIBBON_EST_H: RIBBON_EST_H,
    PASSIVE_CHIPS: PASSIVE_CHIPS,
    MAGNET_LV_CHIP: MAGNET_LV_CHIP,
    syncEvoFx: syncEvoFx,
    statChips: statChips,
    evoHint: evoHint,
    evoOwned: evoOwned,
    decorateEvoList: decorateEvoList,
    fmtClock: fmtClock,
    patchV59Model: patchV59Model,
    installV59: installV59,
    artName: artName,
    decorateDraft: decorateDraft,
    afterRender: afterRender,
    state: st,
    reset: function () { resetRunState(); st.lastT = -1; },
    install: install,
    installed: function () { return st.installed; }
  };
  W.V144 = API;
  try { W.arcadeDebug = W.arcadeDebug || {}; W.arcadeDebug.v144 = API; } catch (e) {}

  if (typeof document !== 'undefined') {
    if (!install()) {
      try { window.addEventListener('DOMContentLoaded', function () { install(); }); } catch (e) {}
    }
  }
})(window.CPL);

;

/* ─── [10/14] petland-v145-title-emblem.js ─── */
/* 👑 팡팡 펫 월드 ?v=174 — petland-v145-title-emblem.js
   --------------------------------------------------------------------------
   · 타이틀 메인 로고 = 사용자 확정 `D · 클린 엠블럼` (assets/ui/title-emblem-v145.webp)
     — index.html `#titleEmblem` <img> · 숨쉬기/팝은 style-v145-emblem-title.css
   · 기울기 패럴랙스: 타이틀 위 포인터/터치 위치를 ±1 로 정규화 → 엠블럼 rotateX/rotateY
     (CSS 변수 --v145-rx / --v145-ry · ±3° / ±4.5°, 0.08 lerp — 미세하게만 움직인다)
   · 타이틀을 벗어나면 기울기를 0으로 되돌린다 · 무접촉(다른 모듈 래핑 없음)
   -------------------------------------------------------------------------- */
window.CPL = window.CPL || {};
(function (D) {
  'use strict';
  const V145 = D.V145 = D.V145 || {};
  const SRC = 'assets/ui/title-emblem-v145.webp';
  const W = 808, H = 549;
  const MAXY = 3.0, MAXX = 4.5;              /* 상하 ±3° · 좌우 ±4.5° */
  const st = { tx: 0, ty: 0, cx: 0, cy: 0, raf: 0, on: false, reads: 0 };

  function tsEl() { return document.getElementById('titleScr'); }
  function titleVisible() {
    const ts = tsEl(); const app = D.app || {};
    return !!(app.mode === 'title' && ts && !ts.inert && ts.getAttribute('aria-hidden') !== 'true' && !ts.classList.contains('done'));
  }
  function apply() {
    const ts = tsEl(); if (!ts) return;
    ts.style.setProperty('--v145-ry', (st.cx * MAXX).toFixed(2) + 'deg');
    ts.style.setProperty('--v145-rx', (-st.cy * MAXY).toFixed(2) + 'deg');
  }
  function reset() {
    st.tx = st.ty = st.cx = st.cy = 0; st.on = false; apply();
  }
  function tick() {
    st.raf = 0;
    if (!titleVisible()) { reset(); return; }
    st.cx += (st.tx - st.cx) * 0.08; st.cy += (st.ty - st.cy) * 0.08;
    apply(); st.reads++;
    if (Math.abs(st.tx - st.cx) > 0.004 || Math.abs(st.ty - st.cy) > 0.004) schedule();
  }
  function schedule() {
    if (st.raf) return;
    if (typeof requestAnimationFrame !== 'function') { st.cx = st.tx; st.cy = st.ty; apply(); return; }
    st.raf = requestAnimationFrame(tick);
  }
  function onPointer(e) {
    if (!titleVisible()) { if (st.on) reset(); return; }
    const w = window.innerWidth || 1, h = window.innerHeight || 1;
    const px = (e && typeof e.clientX === 'number') ? e.clientX : w / 2;
    const py = (e && typeof e.clientY === 'number') ? e.clientY : h / 2;
    st.tx = Math.max(-1, Math.min(1, (px / w) * 2 - 1));
    st.ty = Math.max(-1, Math.min(1, (py / h) * 2 - 1));
    st.on = true; schedule();
  }
  function bind() {
    if (st.bound) return; st.bound = true;
    try { window.addEventListener('pointermove', onPointer, { passive: true }); } catch (e) {}
    try { window.addEventListener('touchmove', onPointer, { passive: true }); } catch (e) {}
    try { window.addEventListener('pointerleave', function () { if (st.on) { st.tx = 0; st.ty = 0; schedule(); } }, { passive: true }); } catch (e) {}
  }
  function init() {
    bind(); reset();
    const img = document.getElementById('titleEmblem');
    if (img) {
      img.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      try { if (img.decode && !img.complete) img.decode().catch(function () {}); } catch (e) {}
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  V145.emblem = {
    VERSION: '145', SRC: SRC, W: W, H: H, aspect: +(W / H).toFixed(4),
    maxTilt: { rx: MAXY, ry: MAXX },
    info: function () {
      const img = document.getElementById('titleEmblem');
      return {
        version: '145', src: SRC, loaded: !!(img && img.complete && img.naturalWidth > 0),
        natural: img ? [img.naturalWidth, img.naturalHeight] : null,
        tilt: [+st.cx.toFixed(3), +st.cy.toFixed(3)], reads: st.reads, title: titleVisible()
      };
    },
    setTilt: function (x, y) { st.tx = Math.max(-1, Math.min(1, +x || 0)); st.ty = Math.max(-1, Math.min(1, +y || 0)); st.on = true; schedule(); },
    reset: reset
  };
})(window.CPL);

;

/* ─── [11/14] petland-v161-house-interior.js ─── */
/* 🏠 펫 월드 v161 병렬 3 — 마이홈 3D 실내 구경 (독립 모듈 · 기존 파일 무접촉)
   ── v162 병렬 1 리터칭: 하얗게 들뜬 Lambert 과노출 제거 — 본게임 낮 햇살(따뜻한 흰색 방향광 + 맑은 하늘
      반사광 + 전구 포인트라이트 + 실시간 그림자) · 채도 높은 허니/월넛 마루·파스텔 벽지·우드·채도 대비 ·
      펫 인형 호흡/고개 까딱/통통 뛰기 · 안전영역(상태바·내비게이션 바) CSS 여백 보정.
   ────────────────────────────────────────────────────────────────────────────────────────────
   제보 #44184: "집 안구경도 할수있어야지 그리고 마을안에 있어야지 ㅠㅠ 마을 왜 안키워!! 많이 크게"
   · MyHomeVisit 카드(내 집 · 친구 집 · 마을 주민 · 빈 집)에 `🚪 집 안 구경하기` 버튼 →
     클릭하면 그 집만의 3D 로우폴리 실내(마루 · 벽지 · 창문 · 커튼 · 러그 · 소파 · 침대 · 테이블 · 책장 · 화분 ·
     스탠드 · 주인 펫 인형)를 독립 캔버스로 띄운다. 위쪽 `🚪 집 밖으로 나가기` · Escape 로 안전 종료.
   · 주민별 고유 테마 8종(집 터 roof/accent/wall 색과 연동 · 내 집 지붕/보석 색 변경도 즉시 반영)
   · 카메라 둘러보기 — 화면 드래그(좌우 회전 · 상하 시선) · 휠(확대/축소) · ⟲/⟳ 버튼 · 가만히 두면 천천히 자동 회전.
     · v172 (44616): 확대·축소 — 두 손가락 핀치(pointer 거리 변화) + 마우스 휠 + 우하단 +/− 버튼(.v161hi-cbtn 재사용 · camera dist 7.6~19.5 clamp)
     벽 3면은 카메라가 바깥으로 돌아가면 자동으로 숨겨지는 돌하우스 컷어웨이(집 안이 가리지 않는다).
   · Three.js 프로시저럴 저폴리 3D — Box · Cylinder · Cone · Icosahedron · Sphere 5종 공유 지오메트리 + 공유 Lambert 재질.
     평면 링/스프라이트/캔버스 텍스처 0 · 무작위 난수 0(결정적).
   · GPU 누수 0 — 닫을 때 모든 지오메트리 · 재질 dispose() + renderer.dispose() + forceContextLoss() + rAF 취소.
   · 3D 를 켤 수 없는 환경(WebGL 없음 · jsdom)에서는 안내 문구와 함께 `집 밖으로 나가기` 만 동작(무해).
   · 기존 방명록/하트/간식 기능은 MyHomeVisit 에 그대로 보존 — 카드는 닫지 않고 실내 오버레이만 위에 겹친다.
   ────────────────────────────────────────────────────────────────────────────────────────────
   ■ 공개 API — window.HouseInterior (별칭 CPL.HouseInterior · CPL.V161HouseInterior)
        open(target) · close() · isOpen() · stats() · resolveView(target) · themeFor(view)
        buildInterior(THREE, view, theme?) → { group, geos, mats, meshes, kinds, doll, walls, theme, pet }
        setOrbit(az, el, dist) · orbitDelta(dx, dy) · zoomBy(dy) · rotateBy(daz) · zoomFactor(f) · zoomIn() · zoomOut()
        installCss() · ensureDom() · boot() · _state
   ■ CSS — js 가 <link id="v161-house-interior-css"> 를 자동 주입(index.html <link> 미추가 · ?v=174)
   ──────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var D = root.CPL = root.CPL || {};
var VERSION = 161;
var NAME = 'HouseInterior';
var STYLE_ID = 'v161-house-interior-css';
var CSS_HREF = 'style-v161-house-interior.css?v=174';
var OPEN_LABEL = '🚪 집 안 구경하기';
var EXIT_LABEL = '🚪 집 밖으로 나가기';
var Z_INDEX = 130;

/* ================================================================ 0) 집 테마 8종 (VillageExpand PLOT_DEFS 와 1:1) */
var THEMES = {
  'home-1': { ko: '해님 언덕',   wall: '#FFF1D6', roof: '#D9534F', accent: '#FFD45E', floor: '#E2A258', floor2: '#C9863F' },
  'home-2': { ko: '꽃바람 언덕', wall: '#FFE4D2', roof: '#2E9E8F', accent: '#FF9A5C', floor: '#DDA05E', floor2: '#C28244' },
  'home-3': { ko: '노을 언덕',   wall: '#E6F0FF', roof: '#3F6FB5', accent: '#8FD3FF', floor: '#D99A58', floor2: '#BE7E44' },
  'home-4': { ko: '달빛 언덕',   wall: '#F0E8FF', roof: '#6B4FA8', accent: '#C8A2FF', floor: '#C99468', floor2: '#AD7648' },
  'home-5': { ko: '솔바람 언덕', wall: '#E8F5E0', roof: '#3E8E5A', accent: '#9BE07A', floor: '#D6A35C', floor2: '#B98744' },
  'home-6': { ko: '별빛 언덕',   wall: '#FFF3D8', roof: '#E08A2E', accent: '#FFD45E', floor: '#E5AB60', floor2: '#CC8E46' },
  'home-7': { ko: '이끼 언덕',   wall: '#E9F7F2', roof: '#B5527A', accent: '#FF7FA8', floor: '#CF9E66', floor2: '#B27F48' },
  'home-8': { ko: '구름 언덕',   wall: '#E4F4FF', roof: '#4A9AC7', accent: '#63C7F5', floor: '#DDA968', floor2: '#C18C4C' }
};
var PLOT_FALLBACK = [
  ['home-1', '해님 언덕'], ['home-2', '꽃바람 언덕'], ['home-3', '노을 언덕'], ['home-4', '달빛 언덕'],
  ['home-5', '솔바람 언덕'], ['home-6', '별빛 언덕'], ['home-7', '이끼 언덕'], ['home-8', '구름 언덕']
];
var PET_STYLE = {
  dog:     { body: '#C7834C', belly: '#F5D9B4', ear: '#87532A', earType: 'flop' },
  cat:     { body: '#F29B4C', belly: '#FFE0BA', ear: '#C4712F', earType: 'point' },
  bunny:   { body: '#F3E3D2', belly: '#FFFFFF', ear: '#E6BDB4', earType: 'long' },
  chick:   { body: '#FFD84A', belly: '#FFF0A0', ear: '#FFA51E', earType: 'tuft' },
  pig:     { body: '#F28EA6', belly: '#FFCEDB', ear: '#DB6C88', earType: 'point' },
  fox:     { body: '#E87A2E', belly: '#FFE0BA', ear: '#85451A', earType: 'point' },
  penguin: { body: '#33455A', belly: '#FFFFFF', ear: '#243140', earType: 'flop' },
  rabbit:  { body: '#F3E3D2', belly: '#FFFFFF', ear: '#E6BDB4', earType: 'long' }
};
var KIND_KO = { me: '내 집', peer: '친구 집', villager: '마을 주민', empty: '빈 집' };
/* v172 (44616): 확대·축소 거리 한계 — setOrbit 클램프와 동일 */
var ZOOM_MIN = 7.6, ZOOM_MAX = 19.5, ZOOM_STEP = 1.18;

var state = {
  booted: false, css: false, dom: false, open: false, id: null, view: null, theme: null,
  overlay: null, stage: null, canvas: null, nameEl: null, subEl: null, fallbackEl: null,
  renderer: null, scene: null, cam: null, res: null, gl: false,
  raf: 0, lastT: 0, t: 0, frames: 0, renders: 0,
  az: 0.32, el: 0.92, dist: 10.6, dragging: false, dragId: null, lastX: 0, lastY: 0, manualAt: -1e9,
  ptrs: {}, pinch: null, pinches: 0, zooms: 0,
  size: { w: 0, h: 0 },
  builds: 0, opens: 0, closes: 0, disposes: 0,
  geosCreated: 0, geosDisposed: 0, matsCreated: 0, matsDisposed: 0,
  errors: []
};

/* ================================================================ 1) 색 · 문자열 헬퍼 */
function numToCss(n) {
  if (typeof n !== 'number' || !isFinite(n)) return null;
  return '#' + ('000000' + ((n >>> 0) & 0xFFFFFF).toString(16)).slice(-6).toUpperCase();
}
function validHex(c) { return typeof c === 'string' && /^#[0-9A-Fa-f]{6}$/.test(c); }
function cssHex(c) { return validHex(c) ? c.toUpperCase() : null; }
function hexToNum(c, def) {
  if (typeof c === 'number' && isFinite(c)) return c >>> 0;
  if (typeof c === 'string') {
    var s = c.replace('#', '').trim();
    if (/^[0-9a-fA-F]{6}$/.test(s)) return parseInt(s, 16);
  }
  return def == null ? 0xFFFFFF : def;
}
function mixCss(a, b, t) {
  var A = hexToNum(a, 0xFFFFFF), B = hexToNum(b, 0xFFFFFF), k = Math.max(0, Math.min(1, +t || 0));
  var r = Math.round(((A >> 16) & 255) * (1 - k) + ((B >> 16) & 255) * k);
  var g = Math.round(((A >> 8) & 255) * (1 - k) + ((B >> 8) & 255) * k);
  var bl = Math.round((A & 255) * (1 - k) + (B & 255) * k);
  return '#' + ('000000' + ((r << 16) | (g << 8) | bl).toString(16)).slice(-6).toUpperCase();
}
/* v162: HSL 변환 — 집 테마 wall(파스텔)을 선명한 소프트 파스텔 벽 페인트로 끌어올린다 */
function rgbOf(css) {
  var n = hexToNum(css, 0xFFFFFF);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function hslOf(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  var mx = Math.max(r, g, b), mn = Math.min(r, g, b), h = 0, s = 0, l = (mx + mn) / 2;
  if (mx !== mn) {
    var d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return [h, s, l];
}
function hueToRgb(p, q, t) {
  if (t < 0) t += 1; if (t > 1) t -= 1;
  if (t < 1 / 6) return p + (q - p) * 6 * t;
  if (t < 1 / 2) return q;
  if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
  return p;
}
function cssFromHsl(h, s, l) {
  h = ((h % 1) + 1) % 1; s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l));
  var r, g, b;
  if (s === 0) { r = g = b = l; }
  else {
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    var p = 2 * l - q;
    r = hueToRgb(p, q, h + 1 / 3); g = hueToRgb(p, q, h); b = hueToRgb(p, q, h - 1 / 3);
  }
  return '#' + ('000000' + ((Math.round(r * 255) << 16) | (Math.round(g * 255) << 8) | Math.round(b * 255)).toString(16)).slice(-6).toUpperCase();
}
function pastelTone(css, minS, maxS, maxL) {
  var c = rgbOf(css), p = hslOf(c[0], c[1], c[2]);
  var s = Math.max(minS, Math.min(maxS, p[1]));
  return cssFromHsl(p[0], s, Math.min(p[2], maxL));
}
function nowMs() {
  try { return (root.performance && typeof root.performance.now === 'function') ? root.performance.now() : Date.now(); }
  catch (e) { return Date.now(); }
}
function sfx(name) {
  try {
    var S = root.SfxJuice || (D && D.SfxJuice) || null;
    if (S && typeof S[name] === 'function') { S[name](); return true; }
  } catch (e) {}
  return false;
}
function esc(v) {
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* ================================================================ 2) 테마 · 집 해석 */
function themeFor(view) {
  var v = view || {};
  var base = THEMES[v.id] || THEMES['home-' + ((((+v.index || 0) % 8) + 8) % 8 + 1)] || THEMES['home-1'];
  var wall = cssHex(v.wall) || base.wall;
  var roof = cssHex(v.roof) || base.roof;
  var accent = cssHex(v.accent) || base.accent;
  /* v162: 채도·대비 튜닝 — wall(집 도색 파스텔)은 그대로 두고 실내 벽 페인트(wallPaint)만 선명한 소프트 파스텔로 끌어올린다 */
  var floor2 = base.floor2;
  return {
    id: v.id || base.id || 'home-1', ko: base.ko || '',
    wall: wall, roof: roof, accent: accent,
    wallPaint: pastelTone(wall, 0.5, 0.82, 0.83),
    floor: base.floor, floor2: floor2,
    floorGap: mixCss(floor2, '#5A3418', 0.5),
    base: mixCss(floor2, '#4E2E16', 0.55),
    trim: mixCss(roof, '#3B2A1E', 0.55),
    wainscot: mixCss(roof, '#23302C', 0.26),
    stripe: mixCss(roof, '#FFFFFF', 0.1),
    paint: '#FFFDF4',
    sofa: mixCss(roof, '#FFFFFF', 0.22),
    curtain: mixCss(roof, '#FFFFFF', 0.06), blanket: roof,
    rug: accent, rug2: roof, rugCenter: mixCss(accent, '#FFFFFF', 0.58),
    woodLight: '#D89852', woodMid: '#C07E3E', woodDark: '#99602F', woodDeep: '#7A4A24'
  };
}
function fromMyHomeView(v) {
  return {
    id: String(v.id), index: v.index != null ? v.index : 0, ko: v.ko || '',
    kind: v.kind || 'empty', owner: v.owner || '', name: v.name || v.ko || '우리 집',
    title: v.title || (v.kind === 'me' ? ((v.name || v.ko || '우리 집') + ' · 내 집') : (v.owner ? (v.owner + '님의 집') : (v.ko || '우리 집'))),
    roof: cssHex(v.roof), accent: cssHex(v.gem) || cssHex(v.accent), wall: cssHex(v.wall),
    pet: v.pet || null, petKo: v.petKo || ''
  };
}
function resolveView(target) {
  try {
    var MH = root.MyHomeVisit || D.MyHomeVisit || D.V152MyHomeVisit;
    if (MH && typeof MH.getView === 'function') {
      var v = MH.getView(target);
      if (v && v.id) return fromMyHomeView(v);
    }
  } catch (e) {}
  try {
    var VE = root.VillageExpand || D.VillageExpand || D.V152VillageExpand;
    if (VE && Array.isArray(VE.plots) && VE.plots.length) {
      var t = target, p = null, i;
      if (typeof t === 'string') { for (i = 0; i < VE.plots.length; i++) if (String(VE.plots[i].id) === t) { p = VE.plots[i]; break; } }
      else if (typeof t === 'number' && isFinite(t)) p = VE.plots[Math.floor(t)] || null;
      else if (t && typeof t === 'object') {
        if (t.id != null) return resolveView(String(t.id));
        if (t.index != null) return resolveView(t.index);
      }
      if (p) {
        var r = p.resident || {}, idx = p.index != null ? p.index : 0;
        var base = THEMES[p.id] || {};
        return {
          id: String(p.id), index: idx, ko: p.ko || base.ko || '', kind: r.kind || 'empty',
          owner: r.name || '', name: p.ko || base.ko || '우리 집',
          title: r.kind === 'me' ? ((p.ko || '우리 집') + ' · 내 집') : (r.name ? (r.name + '님의 집') : (p.ko || '우리 집')),
          roof: numToCss(p.roof), accent: numToCss(p.accent), wall: numToCss(p.wall),
          pet: r.pet || null, petKo: r.petKo || ''
        };
      }
      return null;
    }
  } catch (e) {}
  /* 내장 8채 폴백 (단독 실행 · 문서 없는 vm) */
  var id = null, idx = -1;
  if (typeof target === 'string') { for (var k = 0; k < PLOT_FALLBACK.length; k++) if (PLOT_FALLBACK[k][0] === target) { idx = k; id = target; break; } }
  else if (typeof target === 'number' && isFinite(target)) { idx = Math.floor(target); if (idx >= 0 && idx < PLOT_FALLBACK.length) id = PLOT_FALLBACK[idx][0]; }
  else if (target && typeof target === 'object') { if (target.id != null) return resolveView(String(target.id)); if (target.index != null) return resolveView(target.index); }
  if (id == null) return null;
  var fb = PLOT_FALLBACK[idx], th = THEMES[fb[0]];
  return { id: fb[0], index: idx, ko: fb[1], kind: idx === 0 ? 'me' : 'empty', owner: '', name: fb[1], title: idx === 0 ? (fb[1] + ' · 내 집') : fb[1], roof: th.roof, accent: th.accent, wall: th.wall, pet: idx === 0 ? 'dog' : null, petKo: '' };
}

/* ================================================================ 3) 로우폴리 3D 실내 빌더 (순수 · THREE 만 사용) */
function buildInterior(T, view, theme) {
  theme = theme || themeFor(view);
  var res = {
    group: new T.Group(), geos: [], mats: [], matCache: {}, meshes: 0, kinds: {},
    theme: theme, view: view, pet: (view && view.pet) || 'dog', doll: null, dollHead: null, walls: {}, lampBulb: null,
    room: { w: 9.6, d: 7.6, h: 3.2 }
  };
  res.group.name = 'HouseInterior_' + ((view && view.id) || 'home');
  var unit = {
    box: new T.BoxGeometry(1, 1, 1),
    cyl: new T.CylinderGeometry(0.5, 0.5, 1, 10),
    cyl6: new T.CylinderGeometry(0.5, 0.5, 1, 6),
    cone4: new T.ConeGeometry(0.5, 1, 4),
    cone8: new T.ConeGeometry(0.5, 1, 8),
    ico: new T.IcosahedronGeometry(0.5, 0),
    sph: new T.SphereGeometry(0.5, 8, 6)
  };
  for (var uk in unit) res.geos.push(unit[uk]);

  function matOf(colorCss, opt) {
    var key = String(colorCss) + (opt ? ('|' + (opt.emissive || '') + '|' + (opt.ei == null ? '' : opt.ei)) : '');
    if (res.matCache[key]) return res.matCache[key];
    var mo = { color: hexToNum(colorCss, 0xFFFFFF), flatShading: true };
    if (opt && opt.emissive != null) { mo.emissive = hexToNum(opt.emissive, 0x000000); mo.emissiveIntensity = opt.ei == null ? 0.7 : opt.ei; }
    var m = new T.MeshLambertMaterial(mo);
    res.matCache[key] = m; res.mats.push(m);
    return m;
  }
  /* v162: 그림자 — 벽·바닥·러그·문·창문은 그림자를 만들지 않고(컷어웨이 벽이 방을 가리지 않게) 받기만 한다.
     가구·소품·펫 인형은 castShadow → 창문으로 드는 낮 햇살에 바닥 그림자가 진다. */
  var NO_CAST = {
    floor: 1, plank: 1, floorGap: 1, rug: 1, rugRing: 1, rugCenter: 1,
    wall: 1, wainscot: 1, baseboard: 1, wallStripe: 1,
    windowFrame: 1, windowGlass: 1, windowBar: 1, windowSill: 1, curtain: 1, curtainRod: 1, sun: 1, cloud: 1,
    doorFrame: 1, door: 1, doorPanel: 1, doorknob: 1, doormat: 1, pictureFrame: 1, picture: 1,
    lampBulb: 1, pendantBulb: 1, pendantCord: 1, pendantShade: 1
  };
  function add(kind, geo, color, x, y, z, sx, sy, sz, ry, opt, parent) {
    var mesh = new T.Mesh(unit[geo], matOf(color, opt));
    mesh.name = 'v161hi_' + kind + '_' + res.meshes;
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    if (ry) mesh.rotation.y = ry;
    mesh.castShadow = !NO_CAST[kind]; mesh.receiveShadow = true;
    mesh.userData.v161hi = kind;
    (parent || res.group).add(mesh);
    res.meshes++; res.kinds[kind] = (res.kinds[kind] || 0) + 1;
    return mesh;
  }

  /* ---- ① 마루 (월넛 받침 플랜지 + 허니/월넛 오크 판자 11장 + 판자 틈 10줄) ---- */
  add('floor', 'box', theme.base, 0, -0.13, 0, 10.1, 0.26, 8.1);
  for (var fp = 0; fp < 11; fp++) {
    add('plank', 'box', fp % 2 ? theme.floor2 : theme.floor, -4.5 + fp * 0.9, 0.015, 0, 0.86, 0.03, 7.38);
  }
  for (var fg = 0; fg < 10; fg++) {
    add('floorGap', 'box', theme.floorGap, -4.05 + fg * 0.9, 0.014, 0, 0.08, 0.028, 7.38);
  }

  /* ---- ② 벽 3면 (돌하우스 컷어웨이 그룹) — 선명한 파스텔 벽 페인트 + 진한 아랫도리 + 크림 걸레받이 + 벽지 줄무늬 ---- */
  var wBack = new T.Group(); wBack.name = 'v161hi_wall_back';
  add('wall', 'box', theme.wallPaint, 0, 1.6, -3.8, 9.6, 3.2, 0.24, 0, null, wBack);
  add('wainscot', 'box', theme.wainscot, 0, 0.42, -3.66, 9.6, 0.84, 0.12, 0, null, wBack);
  add('baseboard', 'box', theme.paint, 0, 0.07, -3.55, 9.5, 0.14, 0.1, 0, null, wBack);
  var stripeX = [-3.75, -3.05, -0.15, 0.6, 1.3, 2.0];
  for (var st = 0; st < stripeX.length; st++) add('wallStripe', 'box', theme.stripe, stripeX[st], 2.12, -3.66, 0.14, 1.86, 0.05, 0, null, wBack);
  res.group.add(wBack); res.walls.back = wBack;

  var wLeft = new T.Group(); wLeft.name = 'v161hi_wall_left';
  add('wall', 'box', theme.wallPaint, -4.8, 1.6, 0, 0.24, 3.2, 7.6, 0, null, wLeft);
  add('wainscot', 'box', theme.wainscot, -4.66, 0.42, 0, 0.12, 0.84, 7.6, 0, null, wLeft);
  add('baseboard', 'box', theme.paint, -4.55, 0.07, 0, 0.1, 0.14, 7.5, 0, null, wLeft);
  add('windowFrame', 'box', theme.trim, -4.65, 1.95, 1.6, 0.16, 1.5, 1.75, 0, null, wLeft);
  add('windowGlass', 'box', '#9BE2FF', -4.56, 1.95, 1.6, 0.06, 1.2, 1.44, 0, { emissive: '#4FC3FF', ei: 0.65 }, wLeft);
  add('windowBar', 'box', theme.trim, -4.52, 1.95, 1.6, 0.05, 0.08, 1.44, 0, null, wLeft);
  add('windowBar', 'box', theme.trim, -4.52, 1.95, 1.6, 0.05, 1.2, 0.08, 0, null, wLeft);
  add('windowSill', 'box', theme.paint, -4.5, 1.2, 1.6, 0.26, 0.1, 1.95, 0, null, wLeft);
  res.group.add(wLeft); res.walls.left = wLeft;

  var wRight = new T.Group(); wRight.name = 'v161hi_wall_right';
  add('wall', 'box', theme.wallPaint, 4.8, 1.6, 0, 0.24, 3.2, 7.6, 0, null, wRight);
  add('wainscot', 'box', theme.wainscot, 4.66, 0.42, 0, 0.12, 0.84, 7.6, 0, null, wRight);
  add('baseboard', 'box', theme.paint, 4.55, 0.07, 0, 0.1, 0.14, 7.5, 0, null, wRight);
  add('pictureFrame', 'box', theme.trim, 4.65, 2.05, -1.4, 0.14, 1.05, 1.25, 0, null, wRight);
  add('picture', 'box', '#8FD3FF', 4.56, 2.05, -1.4, 0.06, 0.86, 1.06, 0, null, wRight);
  add('picture', 'box', theme.accent, 4.54, 1.86, -1.4, 0.08, 0.42, 0.86, 0, null, wRight);
  add('pictureFrame', 'box', theme.trim, 4.65, 2.15, 0.9, 0.14, 1.15, 1.0, 0, null, wRight);
  add('picture', 'box', theme.roof, 4.56, 2.15, 0.9, 0.06, 0.96, 0.8, 0, null, wRight);
  res.group.add(wRight); res.walls.right = wRight;

  /* ---- ③ 창문 (뒷벽 · 커튼 · 햇살 · 구름) ---- */
  add('windowFrame', 'box', theme.trim, -1.5, 1.95, -3.66, 1.95, 1.65, 0.16);
  add('windowGlass', 'box', '#9BE2FF', -1.5, 1.95, -3.56, 1.62, 1.32, 0.06, 0, { emissive: '#4FC3FF', ei: 0.7 });
  add('windowBar', 'box', theme.trim, -1.5, 1.95, -3.52, 0.08, 1.32, 0.05);
  add('windowBar', 'box', theme.trim, -1.5, 1.95, -3.52, 1.62, 0.08, 0.05);
  add('windowSill', 'box', theme.paint, -1.5, 1.09, -3.5, 2.15, 0.12, 0.32);
  add('curtain', 'box', theme.curtain, -2.52, 1.96, -3.48, 0.34, 1.78, 0.1);
  add('curtain', 'box', theme.curtain, -0.48, 1.96, -3.48, 0.34, 1.78, 0.1);
  add('curtainRod', 'box', theme.trim, -1.5, 2.92, -3.5, 2.6, 0.07, 0.07);
  add('sun', 'ico', '#FFE066', -1.86, 2.32, -3.5, 0.34, 0.34, 0.1, 0, { emissive: '#FFD43B', ei: 0.85 });
  add('cloud', 'box', '#FFFFFF', -1.02, 1.72, -3.5, 0.52, 0.16, 0.05);
  add('cloud', 'box', '#FFFFFF', -0.76, 1.63, -3.5, 0.34, 0.14, 0.05);

  /* ---- ④ 문 (뒷벽 오른쪽) · 발매트 · 현관 소품 ---- */
  add('doorFrame', 'box', theme.trim, 3.1, 1.18, -3.66, 1.32, 2.38, 0.18);
  add('door', 'box', theme.woodMid, 3.1, 1.05, -3.56, 1.04, 2.08, 0.12);
  add('doorPanel', 'box', theme.roof, 3.1, 1.56, -3.49, 0.7, 0.72, 0.05);
  add('doorPanel', 'box', theme.roof, 3.1, 0.6, -3.49, 0.7, 0.72, 0.05);
  add('doorknob', 'ico', '#FFD45E', 3.46, 1.06, -3.44, 0.13, 0.13, 0.13);
  add('doormat', 'box', theme.accent, 3.1, 0.045, -2.85, 1.25, 0.04, 0.55);
  add('pictureFrame', 'box', theme.trim, -3.4, 2.15, -3.66, 0.95, 1.1, 0.12);
  add('picture', 'box', '#8FD3FF', -3.4, 2.15, -3.58, 0.75, 0.9, 0.05);
  add('picture', 'box', theme.accent, -3.4, 2.0, -3.55, 0.6, 0.35, 0.04);

  /* ---- ⑤ 러그 (바닥 원형 3겹 — accent · roof · 크림 센터) ---- */
  add('rug', 'cyl', theme.rug, 0, 0.05, 0.7, 4.2, 0.05, 4.2);
  add('rugRing', 'cyl', theme.rug2, 0, 0.07, 0.7, 3.1, 0.04, 3.1);
  add('rugCenter', 'cyl', theme.rugCenter, 0, 0.09, 0.7, 1.9, 0.035, 1.9);

  /* ---- ⑥ 소파 (왼쪽 뒤) — 등받이·팔걸이·쿠션·던지기 베개 ---- */
  add('sofa', 'box', theme.sofa, -2.35, 0.42, -1.35, 2.45, 0.55, 1.0);
  add('sofaBack', 'box', theme.sofa, -2.35, 0.96, -1.78, 2.45, 0.86, 0.28);
  add('sofaArm', 'box', theme.sofa, -3.5, 0.66, -1.35, 0.26, 0.7, 1.0);
  add('sofaArm', 'box', theme.sofa, -1.2, 0.66, -1.35, 0.26, 0.7, 1.0);
  add('sofaCushion', 'box', mixCss(theme.sofa, '#FFFFFF', 0.3), -2.9, 0.78, -1.28, 0.95, 0.2, 0.78);
  add('sofaCushion', 'box', mixCss(theme.sofa, '#FFFFFF', 0.3), -1.8, 0.78, -1.28, 0.95, 0.2, 0.78);
  add('sofaLeg', 'box', theme.woodDeep, -3.45, 0.1, -1.78, 0.12, 0.2, 0.12);
  add('sofaLeg', 'box', theme.woodDeep, -1.25, 0.1, -1.78, 0.12, 0.2, 0.12);
  add('sofaLeg', 'box', theme.woodDeep, -3.45, 0.1, -0.92, 0.12, 0.2, 0.12);
  add('sofaLeg', 'box', theme.woodDeep, -1.25, 0.1, -0.92, 0.12, 0.2, 0.12);
  add('pillow', 'box', theme.roof, -3.0, 1.04, -1.6, 0.46, 0.46, 0.15);
  add('pillow', 'box', theme.accent, -1.62, 1.04, -1.6, 0.46, 0.46, 0.15);

  /* ---- ⑦ 침대 (오른쪽 뒤) — 프레임·헤드보드·매트리스·이불·베개 ---- */
  add('bedFrame', 'box', theme.woodMid, 2.6, 0.28, -2.05, 1.95, 0.34, 2.6);
  add('headboard', 'box', theme.woodMid, 2.6, 0.85, -3.38, 2.05, 1.1, 0.16);
  add('bedLeg', 'box', theme.woodDeep, 1.72, 0.09, -3.2, 0.14, 0.18, 0.14);
  add('bedLeg', 'box', theme.woodDeep, 3.48, 0.09, -3.2, 0.14, 0.18, 0.14);
  add('bedLeg', 'box', theme.woodDeep, 1.72, 0.09, -0.92, 0.14, 0.18, 0.14);
  add('bedLeg', 'box', theme.woodDeep, 3.48, 0.09, -0.92, 0.14, 0.18, 0.14);
  add('mattress', 'box', '#F6EAD2', 2.6, 0.52, -2.05, 1.7, 0.26, 2.4);
  add('blanket', 'box', theme.blanket, 2.6, 0.67, -1.72, 1.74, 0.14, 1.35);
  add('blanketFold', 'box', theme.accent, 2.6, 0.745, -1.08, 1.74, 0.06, 0.18);
  add('pillow', 'box', '#FFFFFF', 2.6, 0.72, -3.02, 0.8, 0.18, 0.44);
  add('pillow', 'box', theme.accent, 2.15, 0.7, -2.72, 0.5, 0.15, 0.3);

  /* ---- ⑧ 테이블 · 의자 · 찻주전자 · 컵 ---- */
  add('tableTop', 'cyl6', theme.woodLight, 1.35, 0.92, 1.05, 1.7, 0.12, 1.7);
  add('tableLeg', 'cyl', theme.woodDark, 1.35, 0.46, 1.05, 0.18, 0.9, 0.18);
  add('tableBase', 'cyl6', theme.woodDark, 1.35, 0.06, 1.05, 0.95, 0.1, 0.95);
  add('teapot', 'ico', theme.accent, 1.2, 1.12, 1.0, 0.36, 0.32, 0.36);
  add('teapotLid', 'ico', theme.paint, 1.2, 1.32, 1.0, 0.14, 0.12, 0.14);
  add('teapotSpout', 'cone4', theme.accent, 1.5, 1.16, 1.0, 0.12, 0.26, 0.12);
  add('cup', 'cyl', '#FFFFFF', 0.92, 1.03, 1.3, 0.2, 0.16, 0.2);
  add('cup', 'cyl', '#FFFFFF', 1.58, 1.03, 1.42, 0.2, 0.16, 0.2);
  add('plate', 'cyl', '#FFFFFF', 1.02, 1.0, 1.56, 0.5, 0.04, 0.5);
  add('chairSeat', 'box', theme.woodMid, 0.2, 0.55, 1.3, 0.55, 0.1, 0.55);
  add('chairBack', 'box', theme.woodMid, 0.2, 0.9, 1.58, 0.55, 0.62, 0.1);
  add('chairLeg', 'box', theme.woodDark, -0.02, 0.26, 1.08, 0.08, 0.52, 0.08);
  add('chairLeg', 'box', theme.woodDark, 0.42, 0.26, 1.08, 0.08, 0.52, 0.08);
  add('chairLeg', 'box', theme.woodDark, -0.02, 0.26, 1.52, 0.08, 0.52, 0.08);
  add('chairLeg', 'box', theme.woodDark, 0.42, 0.26, 1.52, 0.08, 0.52, 0.08);

  /* ---- ⑨ 책장 (왼쪽 벽) — 책 16권 ---- */
  add('bookshelf', 'box', theme.woodMid, -4.4, 1.22, 0.5, 0.5, 2.44, 2.0);
  add('shelfBack', 'box', theme.woodDark, -4.62, 1.22, 0.5, 0.08, 2.2, 1.84);
  var bookCols = ['#E0564F', '#2FA898', '#4A7FCC', '#FFD257', '#7A5BC0', '#EE9A35', '#45A163', '#FF86B0'];
  for (var sh = 0; sh < 4; sh++) {
    var shelfY = 0.56 + sh * 0.55;
    add('shelf', 'box', theme.woodLight, -4.32, shelfY, 0.5, 0.42, 0.07, 1.88);
    for (var bk = 0; bk < 4; bk++) {
      var bh = 0.3 + ((sh + bk) % 3) * 0.06;
      add('book', 'box', bookCols[(sh * 4 + bk) % bookCols.length], -4.28, shelfY + 0.035 + bh / 2, 0.05 + bk * 0.3, 0.3, bh, 0.12);
    }
  }
  add('bookStack', 'box', bookCols[3], -4.26, 2.42, 0.98, 0.34, 0.12, 0.42);

  /* ---- ⑩ 스탠드 · 펜던트 등 · 화분 · 쿠션 · 밥그릇 ---- */
  add('lampPole', 'cyl', '#3E4752', -4.0, 0.95, -2.9, 0.08, 1.9, 0.08);
  add('lampBase', 'cyl', '#3E4752', -4.0, 0.05, -2.9, 0.5, 0.1, 0.5);
  add('lampShade', 'cone8', theme.accent, -4.0, 2.04, -2.9, 0.62, 0.5, 0.62, 0, { emissive: '#FFE7A0', ei: 0.45 });
  res.lampBulb = add('lampBulb', 'ico', '#FFE9A0', -4.0, 1.9, -2.9, 0.22, 0.22, 0.22, 0, { emissive: '#FFE08A', ei: 1.0 });
  add('pendantCord', 'cyl', '#3E4752', 0.2, 3.08, 0.4, 0.04, 0.5, 0.04);
  add('pendantShade', 'cone8', theme.roof, 0.2, 2.78, 0.4, 0.7, 0.36, 0.7);
  add('pendantBulb', 'ico', '#FFE9A0', 0.2, 2.64, 0.4, 0.22, 0.22, 0.22, 0, { emissive: '#FFE08A', ei: 1.0 });
  add('pot', 'cyl6', '#D9774B', -3.85, 0.21, 2.6, 0.62, 0.42, 0.62);
  add('soil', 'cyl6', '#6B4526', -3.85, 0.44, 2.6, 0.54, 0.06, 0.54);
  add('leaf', 'ico', '#46A23E', -3.85, 0.78, 2.6, 0.55, 0.5, 0.5);
  add('leaf', 'ico', '#6BC24E', -4.08, 0.9, 2.48, 0.4, 0.36, 0.36);
  add('leaf', 'ico', '#2F8A3E', -3.62, 0.88, 2.74, 0.38, 0.34, 0.34);
  add('leaf', 'ico', '#6BC24E', -3.85, 1.08, 2.6, 0.32, 0.32, 0.32);
  add('cushion', 'cyl', theme.roof, -0.9, 0.1, 1.9, 1.1, 0.16, 1.1);
  add('cushionTop', 'cyl', mixCss(theme.roof, '#FFFFFF', 0.26), -0.9, 0.16, 1.9, 0.9, 0.1, 0.9);
  add('petBowl', 'cyl6', theme.accent, 3.0, 0.06, -2.45, 0.6, 0.12, 0.6);
  add('petBowlInner', 'cyl6', '#FFF6E4', 3.0, 0.1, -2.45, 0.44, 0.06, 0.44);

  /* ---- ⑪ 주인 펫 인형 (대표 펫 종류별 귀 모양 · 테마 스카프) + v162 목(head) 피벗 그룹 ---- */
  var doll = new T.Group(); doll.name = 'v161hi_petDoll';
  doll.position.set(0.15, 0, 0.35);
  var ps = PET_STYLE[res.pet] || PET_STYLE.dog;
  add('petDollBody', 'ico', ps.body, 0, 0.4, 0, 0.62, 0.72, 0.56, 0, null, doll);
  add('petDollBelly', 'ico', ps.belly, 0, 0.36, 0.16, 0.4, 0.46, 0.32, 0, null, doll);
  /* 목 피벗(0, 0.72, 0.04) — 머리·얼굴·눈·코·귀를 이 그룹에 넣어 고개를 까딱이게 한다 */
  var head = new T.Group(); head.name = 'v161hi_petDollHead';
  head.position.set(0, 0.72, 0.04);
  doll.add(head);
  add('petDollHead', 'sph', ps.body, 0, 0.23, 0, 0.62, 0.58, 0.6, 0, null, head);
  add('petDollFace', 'ico', ps.belly, 0, 0.18, 0.22, 0.32, 0.26, 0.16, 0, null, head);
  add('petDollEye', 'ico', '#232B2E', -0.14, 0.28, 0.26, 0.09, 0.1, 0.06, 0, null, head);
  add('petDollEye', 'ico', '#232B2E', 0.14, 0.28, 0.26, 0.09, 0.1, 0.06, 0, null, head);
  add('petDollNose', 'ico', '#3A2A22', 0, 0.15, 0.32, 0.08, 0.07, 0.06, 0, null, head);
  if (ps.earType === 'long') {
    add('petDollEar', 'cone4', ps.ear, -0.18, 0.6, -0.02, 0.16, 0.42, 0.12, 0, null, head);
    add('petDollEar', 'cone4', ps.ear, 0.18, 0.6, -0.02, 0.16, 0.42, 0.12, 0, null, head);
  } else if (ps.earType === 'point') {
    add('petDollEar', 'cone4', ps.ear, -0.22, 0.54, -0.02, 0.2, 0.24, 0.14, 0, null, head);
    add('petDollEar', 'cone4', ps.ear, 0.22, 0.54, -0.02, 0.2, 0.24, 0.14, 0, null, head);
  } else if (ps.earType === 'tuft') {
    add('petDollEar', 'cone4', ps.ear, 0, 0.58, -0.02, 0.18, 0.2, 0.14, 0, null, head);
  } else {
    add('petDollEar', 'box', ps.ear, -0.31, 0.3, -0.02, 0.16, 0.34, 0.1, 0, null, head);
    add('petDollEar', 'box', ps.ear, 0.31, 0.3, -0.02, 0.16, 0.34, 0.1, 0, null, head);
  }
  add('petDollScarf', 'box', theme.roof, 0, 0.68, 0.02, 0.5, 0.12, 0.4, 0, null, doll);
  add('petDollScarfTail', 'box', theme.roof, 0.2, 0.52, 0.22, 0.14, 0.3, 0.08, 0, null, doll);
  add('petDollTail', 'ico', ps.ear, 0, 0.34, -0.3, 0.2, 0.22, 0.2, 0, null, doll);
  add('petDollFoot', 'ico', ps.belly, -0.2, 0.13, 0.2, 0.2, 0.16, 0.24, 0, null, doll);
  add('petDollFoot', 'ico', ps.belly, 0.2, 0.13, 0.2, 0.2, 0.16, 0.24, 0, null, doll);
  res.group.add(doll);
  res.doll = doll;
  res.dollHead = head;
  res.dollBaseY = 0;

  return res;
}

/* ================================================================ 4) CSS · DOM */
function installCss() {
  var doc = root.document; if (!doc) return false;
  if (doc.getElementById && doc.getElementById(STYLE_ID)) { state.css = true; return true; }
  try {
    var link = doc.createElement('link');
    link.id = STYLE_ID; link.rel = 'stylesheet'; link.href = CSS_HREF;
    link.setAttribute('data-v161hi', '1');
    var host = doc.head || doc.documentElement || doc.body;
    if (!host) return false;
    host.appendChild(link);
    state.css = true;
    return true;
  } catch (e) { return false; }
}
function overlayMarkup() {
  return '<div class="v161hi-stage">' +
    '<canvas id="v161hiCanvas" class="v161hi-canvas" aria-label="집 안 3D 실내 — 드래그해서 둘러보기"></canvas>' +
    '<div class="v161hi-sky" aria-hidden="true"></div>' +
    '<header class="v161hi-top">' +
      '<span class="v161hi-badge"><span class="v161hi-badge-ico" aria-hidden="true">🏠</span><b id="v161hiName">우리 집</b><em id="v161hiSub"></em></span>' +
      '<button type="button" class="v161hi-exit" id="v161hiExit" data-v161hi-act="exit" aria-label="집 밖으로 나가기">' + EXIT_LABEL + '</button>' +
    '</header>' +
    '<div class="v161hi-hint" aria-hidden="true">드래그 회전 · 두 손가락·휠로 확대/축소!</div>' +
    '<div class="v161hi-ctrl">' +
      '<button type="button" class="v161hi-cbtn" data-v161hi-act="rot-l" aria-label="왼쪽으로 돌기">⟲</button>' +
      '<button type="button" class="v161hi-cbtn" data-v161hi-act="rot-r" aria-label="오른쪽으로 돌기">⟳</button>' +
    '</div>' +
    '<div class="v161hi-zoom" role="group" aria-label="확대 · 축소">' +
      '<button type="button" class="v161hi-cbtn v161hi-zoom-in" data-v161hi-act="zoom-in" aria-label="확대">+</button>' +
      '<button type="button" class="v161hi-cbtn v161hi-zoom-out" data-v161hi-act="zoom-out" aria-label="축소">−</button>' +
    '</div>' +
    '<div class="v161hi-fallback" id="v161hiFallback">이 기기에서는 3D 실내를 표시할 수 없어요. 🚪 집 밖으로 나가기로 돌아가세요.</div>' +
  '</div>';
}
function ensureDom() {
  var doc = root.document; if (!doc || !doc.body) return false;
  if (state.dom && state.overlay && state.overlay.parentNode === doc.body) return true;
  var ov = (doc.getElementById && doc.getElementById('v161HouseInterior')) || null;
  if (!ov) {
    ov = doc.createElement('div');
    ov.id = 'v161HouseInterior';
    ov.className = 'v9-modal v161hi';
    ov.setAttribute('aria-hidden', 'true');
    ov.innerHTML = overlayMarkup();
    doc.body.appendChild(ov);
    ov.addEventListener('click', onOverlayClick);
  }
  state.overlay = ov;
  state.stage = ov.querySelector ? ov.querySelector('.v161hi-stage') : null;
  state.canvas = ov.querySelector ? ov.querySelector('#v161hiCanvas') : null;
  state.nameEl = ov.querySelector ? ov.querySelector('#v161hiName') : null;
  state.subEl = ov.querySelector ? ov.querySelector('#v161hiSub') : null;
  state.fallbackEl = ov.querySelector ? ov.querySelector('#v161hiFallback') : null;
  if (state.canvas) {
    state.canvas.addEventListener('pointerdown', onPointerDown);
    state.canvas.addEventListener('pointermove', onPointerMove);
    state.canvas.addEventListener('pointerup', onPointerUp);
    state.canvas.addEventListener('pointercancel', onPointerUp);
    try { state.canvas.addEventListener('wheel', onWheel, { passive: false }); } catch (e) { state.canvas.addEventListener('wheel', onWheel); }
  }
  try {
    if (!ensureDom.__key && doc.addEventListener) { doc.addEventListener('keydown', onKey); ensureDom.__key = true; }
    if (!ensureDom.__rs && root.addEventListener) { root.addEventListener('resize', onResize); ensureDom.__rs = true; }
  } catch (e) {}
  state.dom = true;
  return true;
}

/* ================================================================ 5) 입력 · 카메라 */
function onOverlayClick(e) {
  var t = (e && e.target && e.target.closest) ? e.target.closest('[data-v161hi-act]') : null;
  if (!t) return;
  var act = t.getAttribute('data-v161hi-act');
  if (e && e.preventDefault) e.preventDefault();
  sfx('uiClick');
  if (act === 'exit') { close(); return; }
  if (act === 'rot-l') rotateBy(0.72);
  else if (act === 'rot-r') rotateBy(-0.72);
  else if (act === 'zoom-in') zoomIn();
  else if (act === 'zoom-out') zoomOut();
}
function onKey(e) {
  if (!state.open) return;
  if (e && (e.key === 'Escape' || e.key === 'Esc' || e.keyCode === 27)) {
    if (e.preventDefault) e.preventDefault();
    if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
    close();
    return;
  }
  /* v172 (44616): 키보드 + / − 도 확대·축소 */
  if (e && (e.key === '+' || e.key === '=')) { if (e.preventDefault) e.preventDefault(); zoomIn(); return; }
  if (e && (e.key === '-' || e.key === '_')) { if (e.preventDefault) e.preventDefault(); zoomOut(); return; }
}
function onResize() { if (state.open) { resize(); render(); } }
function ptrKey(e) { return (e && e.pointerId != null) ? ('p' + e.pointerId) : 'm'; }
function ptrKeys() { var out = [], k; for (k in state.ptrs) if (Object.prototype.hasOwnProperty.call(state.ptrs, k)) out.push(k); return out; }
function ptrDist(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); }
function beginPinch(keys) {
  var a = state.ptrs[keys[0]], b = state.ptrs[keys[1]];
  if (!a || !b) return false;
  var d = ptrDist(a, b);
  if (!(d > 0)) return false;
  state.pinch = { d0: d, dist0: state.dist };
  state.pinches++;
  return true;
}
function updatePinch(keys) {
  var a = state.ptrs[keys[0]], b = state.ptrs[keys[1]];
  if (!a || !b || !state.pinch) return false;
  var d = ptrDist(a, b);
  if (!(d > 0) || !(state.pinch.d0 > 0)) return false;
  /* 손가락을 벌리면(d↑) 카메라가 가까이(dist↓) — dist = dist0 × d0 / d, 7.6~19.5 클램프 */
  return setOrbit(state.az, state.el, state.pinch.dist0 * (state.pinch.d0 / d));
}
function onPointerDown(e) {
  if (!state.open) return;
  var key = ptrKey(e);
  state.ptrs[key] = { x: (e && e.clientX) || 0, y: (e && e.clientY) || 0 };
  var keys = ptrKeys();
  if (keys.length >= 2) {
    /* 두 손가락 = 핀치 확대·축소 (회전 아님) */
    state.dragging = false; state.dragId = null;
    beginPinch(keys);
  } else {
    state.dragging = true;
    state.dragId = (e && e.pointerId != null) ? e.pointerId : null;
    state.lastX = (e && e.clientX) || 0; state.lastY = (e && e.clientY) || 0;
  }
  state.manualAt = nowMs();
  try { if (state.canvas && state.canvas.setPointerCapture && e && e.pointerId != null) state.canvas.setPointerCapture(e.pointerId); } catch (er) {}
}
function onPointerMove(e) {
  if (!state.open) return;
  var key = ptrKey(e), x = (e && e.clientX) || 0, y = (e && e.clientY) || 0;
  if (state.ptrs[key]) { state.ptrs[key].x = x; state.ptrs[key].y = y; }
  var keys = ptrKeys();
  if (keys.length >= 2) {
    if (!state.pinch) beginPinch(keys);
    updatePinch(keys);
    state.manualAt = nowMs();
    if (e && e.preventDefault) e.preventDefault();
    return;
  }
  if (!state.dragging) return;
  orbitDelta(x - state.lastX, y - state.lastY);
  state.lastX = x; state.lastY = y;
  if (e && e.preventDefault) e.preventDefault();
}
function onPointerUp(e) {
  var key = ptrKey(e);
  if (state.ptrs[key]) delete state.ptrs[key];
  state.pinch = null;
  var keys = ptrKeys();
  if (keys.length === 1) {
    /* 핀치 중 한 손가락만 남으면 그 손가락으로 이어서 회전 */
    var p = state.ptrs[keys[0]];
    state.dragging = true;
    state.dragId = (e && e.pointerId != null && ('p' + e.pointerId) === keys[0]) ? e.pointerId : null;
    state.lastX = p.x; state.lastY = p.y;
  } else if (!keys.length) {
    state.dragging = false; state.dragId = null;
  }
  state.manualAt = nowMs();
}
function onWheel(e) {
  if (!state.open) return;
  if (e.preventDefault) e.preventDefault();
  /* v172 (44616): 트랙패드 핀치(ctrlKey wheel)는 더 민감하게 */
  zoomBy((e.deltaY || 0) * (e.ctrlKey ? 2.6 : 0.6));
  state.manualAt = nowMs();
}
function applyOrbit() {
  var cam = state.cam; if (!cam) return false;
  var ce = Math.cos(state.el);
  cam.position.set(Math.sin(state.az) * ce * state.dist, 1.1 + Math.sin(state.el) * state.dist, Math.cos(state.az) * ce * state.dist);
  cam.lookAt(0, 1.05, -0.25);
  var w = state.res && state.res.walls;
  if (w) {
    if (w.back) w.back.visible = cam.position.z > -3.45;
    if (w.left) w.left.visible = cam.position.x > -4.45;
    if (w.right) w.right.visible = cam.position.x < 4.45;
  }
  return true;
}
function setOrbit(az, el, dist) {
  if (typeof az === 'number' && isFinite(az)) state.az = az;
  if (typeof el === 'number' && isFinite(el)) state.el = Math.max(0.42, Math.min(1.34, el));
  if (typeof dist === 'number' && isFinite(dist)) state.dist = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, dist));
  state.manualAt = nowMs();
  applyOrbit(); render();
  syncZoomButtons();
  return { az: state.az, el: state.el, dist: state.dist };
}
function orbitDelta(dx, dy) {
  return setOrbit(state.az - (+dx || 0) * 0.0055, state.el + (+dy || 0) * 0.0035, state.dist);
}
function zoomBy(dy) { return setOrbit(state.az, state.el, state.dist + (+dy || 0) * 0.01); }
/* v172 (44616): 확대·축소 — +/− 버튼(1.18배 단계) · 핀치(거리 비율) · 휠 공통 진입점 */
function zoomFactor(f) {
  var k = +f; if (!isFinite(k) || k <= 0) k = 1;
  if (k !== 1) state.zooms++;
  return setOrbit(state.az, state.el, state.dist * k);
}
function zoomIn() { return zoomFactor(1 / ZOOM_STEP); }
function zoomOut() { return zoomFactor(ZOOM_STEP); }
function zoomAtLimit(dir) { return dir < 0 ? state.dist <= ZOOM_MIN + 1e-6 : state.dist >= ZOOM_MAX - 1e-6; }
function syncZoomButtons() {
  try {
    var ov = state.overlay; if (!ov || !ov.querySelector) return;
    var bi = ov.querySelector('[data-v161hi-act="zoom-in"]'), bo = ov.querySelector('[data-v161hi-act="zoom-out"]');
    if (bi) { if (zoomAtLimit(-1)) bi.classList.add('is-limit'); else bi.classList.remove('is-limit'); }
    if (bo) { if (zoomAtLimit(1)) bo.classList.add('is-limit'); else bo.classList.remove('is-limit'); }
  } catch (e) {}
}
function rotateBy(r) { return setOrbit(state.az + (+r || 0), state.el, state.dist); }

/* ================================================================ 6) 렌더러 · 루프 · 정리 */
function ensureRenderer() {
  if (state.renderer) return true;
  var T = root.THREE; if (!T || !state.canvas) return false;
  try {
    /* v162: alpha:true — 캔버스 뒤 CSS .v161hi-sky 의 맑은 낮 하늘 그라디언트가 비친다(돌하우스가 배경에서 떠 보인다) */
    /* v172 병렬 5 (#71271): 모바일 antialias OFF(MSAA 백버퍼 절감) */
    var r = new T.WebGLRenderer({ canvas: state.canvas, antialias: !(D.W && D.W.isMobile), alpha: true, powerPreference: 'default' });
    r.setPixelRatio(Math.min(2, root.devicePixelRatio || 1));
    try {
      /* v162: r149 레거시 색 관리에서는 재질 hex 가 sRGB 그대로 저장된다 — sRGBEncoding + ACES 를 겹치면
         이중 감마 + 톤앰 매핑으로 밝은 파스텔이 전부 白로 날아간다(원인). 선형 톤맵 + 선형 출력으로
         재질 색을 화면 색 그대로 살리고, 빛의 합을 1.0 부근으로 맞춘다. */
      r.outputEncoding = T.LinearEncoding;
      r.toneMapping = T.LinearToneMapping;
      r.toneMappingExposure = 1.06;
      r.setClearColor(0x000000, 0);
    } catch (e) {}
    try {
      /* v162: 정적 실내 섀도우 맵 — 첫 프레임 1회만 그리기(autoUpdate=false + needsUpdate=true) → 회전 중 비용 0 */
      if (r.shadowMap) { r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap || T.PCFShadowMap; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true; }
    } catch (e) {}
    state.renderer = r;
    return true;
  } catch (e) {
    state.renderer = null;
    state.errors.push('renderer:' + String(e && e.message || e));
    return false;
  }
}
function resize() {
  var w = 0, h = 0;
  try {
    var el = state.stage || state.overlay;
    w = (el && el.clientWidth) || root.innerWidth || 390;
    h = (el && el.clientHeight) || root.innerHeight || 844;
  } catch (e) { w = 390; h = 844; }
  if (!(w > 0)) w = 390; if (!(h > 0)) h = 844;
  state.size = { w: w, h: h };
  if (state.renderer) {
    try { state.renderer.setSize(w, h, false); } catch (e) {}
  }
  if (state.cam) {
    var aspect = w / h;
    state.cam.aspect = aspect;
    /* 세로 화면(폰)은 화각을 넓혀 집 전체가 화면 폭에 들어오게 — 가로는 52도 유지 */
    state.cam.fov = aspect < 0.8 ? 62 : 52;
    state.cam.updateProjectionMatrix();
  }
  return state.size;
}
/* v161: 화면 비율에 맞춘 기본 구도 — 세로(폰)는 3/4 측면 구도(az≈77°) + 넓은 화각으로 집 전체를 담는다 */
function fitDistance() {
  var aspect = (state.size.w / state.size.h) || 0.46;
  var fov = state.cam ? state.cam.fov : 52;
  var halfW = 4.8 * Math.abs(Math.cos(state.az)) + 3.8 * Math.abs(Math.sin(state.az)) + 0.55;
  var need = halfW / (Math.tan(fov * Math.PI / 360) * Math.max(0.3, aspect));
  return Math.max(8.8, Math.min(19.0, need));
}
function frameDefault() {
  var aspect = (state.size.w / state.size.h) || 0.46;
  if (aspect < 0.8) { state.az = 1.35; state.el = 0.98; }
  else { state.az = 0.32; state.el = 0.92; }
  state.dist = fitDistance();
}
function render() {
  if (!state.renderer || !state.scene || !state.cam) return false;
  try { state.renderer.render(state.scene, state.cam); state.renders++; return true; }
  catch (e) { state.errors.push('render:' + String(e && e.message || e)); return false; }
}
function loop() {
  if (!state.open) return;
  state.raf = root.requestAnimationFrame(loop);
  var t = nowMs();
  var dt = Math.min(0.05, Math.max(0, (t - (state.lastT || t)) / 1000)); state.lastT = t;
  state.t += dt;
  if (!state.dragging && (t - state.manualAt) > 1500) state.az += dt * 0.16;
  /* v162: 주인 펫 인형이 살아있는 듯 — 부드러운 호흡(세로 스케일) + 3.6초마다 통통 뛰기 + 고개 까딱(목 피벗) */
  if (state.res && state.res.doll) {
    var d = state.res.doll, hd = state.res.dollHead, tt = state.t;
    var breath = Math.sin(tt * 2.15);
    var cyc = (tt % 3.6) / 3.6;
    var hop = cyc < 0.16 ? Math.sin(cyc / 0.16 * Math.PI) : 0;
    d.position.y = hop * 0.12 + breath * 0.012 + 0.004;
    d.scale.y = 1 + breath * 0.028;
    d.rotation.y = Math.sin(tt * 0.62) * 0.16;
    if (hd) {
      hd.rotation.z = Math.sin(tt * 1.35) * 0.11;
      hd.rotation.x = Math.sin(tt * 1.9 + 0.6) * 0.075;
      hd.rotation.y = Math.sin(tt * 0.82) * 0.16;
    }
  }
  applyOrbit();
  render();
  state.frames++;
}
function startLoop() {
  stopLoop();
  if (state.gl && state.res && typeof root.requestAnimationFrame === 'function') {
    state.lastT = nowMs();
    state.raf = root.requestAnimationFrame(loop);
  }
}
function stopLoop() {
  if (state.raf) { try { root.cancelAnimationFrame(state.raf); } catch (e) {} state.raf = 0; }
}
function disposeRes() {
  var res = state.res; if (!res) return { geos: 0, mats: 0 };
  var gd = 0, md = 0, i;
  for (i = 0; i < res.geos.length; i++) { try { if (res.geos[i] && typeof res.geos[i].dispose === 'function') { res.geos[i].dispose(); gd++; } } catch (e) {} }
  for (i = 0; i < res.mats.length; i++) { try { if (res.mats[i] && typeof res.mats[i].dispose === 'function') { res.mats[i].dispose(); md++; } } catch (e) {} }
  try { if (res.group && typeof res.group.clear === 'function') res.group.clear(); } catch (e) {}
  state.geosDisposed += gd; state.matsDisposed += md;
  state.res = null;
  return { geos: gd, mats: md };
}
function disposeGL() {
  stopLoop();
  if (state.renderer) {
    try { state.renderer.dispose(); } catch (e) {}
    try { if (typeof state.renderer.forceContextLoss === 'function') state.renderer.forceContextLoss(); } catch (e) {}
    state.renderer = null;
  }
  state.scene = null; state.cam = null; state.gl = false; state.lights = null;
}
function showOverlay() {
  var ov = state.overlay; if (!ov) return;
  ov.classList.add('open'); ov.setAttribute('aria-hidden', 'false');
  ov.classList.toggle('no-gl', !state.gl);
}
function hideOverlay() {
  var ov = state.overlay; if (!ov) return;
  ov.classList.remove('open'); ov.classList.remove('no-gl'); ov.setAttribute('aria-hidden', 'true');
}
function renderHeader(view) {
  if (state.nameEl) state.nameEl.textContent = view.title || view.name || '우리 집';
  if (state.subEl) {
    var k = KIND_KO[view.kind] || '집';
    var who = view.owner || (view.kind === 'me' ? '나' : '');
    var pet = view.petKo || '';
    state.subEl.textContent = k + (who ? ' · ' + who : '') + (pet ? ' · ' + pet : '');
  }
}

/* ================================================================ 7) 열기 · 닫기 */
function open(target) {
  try { installCss(); } catch (e) {}
  try { ensureDom(); } catch (e) {}
  var view = resolveView(target);
  if (!view) return { ok: false, reason: 'unknown' };
  if (state.open && state.id === view.id) {
    showOverlay();
    return { ok: true, id: view.id, index: view.index, reused: true, gl: state.gl, theme: state.theme };
  }
  if (state.open) close(true);
  var T = root.THREE;
  state.view = view; state.id = view.id; state.theme = themeFor(view);
  state.res = null; state.gl = false; state.errors = [];
  state.az = 0.32; state.el = 0.92; state.dist = 10.6; state.t = 0; state.frames = 0;
  state.ptrs = {}; state.pinch = null; state.dragging = false; state.dragId = null;
  if (T) {
    try {
      var res = buildInterior(T, view, state.theme);
      state.res = res;
      state.builds++;
      state.geosCreated += res.geos.length; state.matsCreated += res.mats.length;
      var scene = new T.Scene();
      /* v162: 배경은 투명(alpha) — CSS .v161hi-sky 맑은 낮 크림·하늘 그라디언트가 비친다 */
      try { scene.background = null; } catch (e) {}
      try {
        /* v162 조명 재설계 — 본게임 필드의 맑은 낮 햇살을 실내 버전으로.
           기존 과광(흰 hemi 0.95 + dir 0.85 + fill 0.30 = 2.1)을 1.0 부근으로 걷어내고
           창문 낮 햇살(방향광 + 그림자) · 맑은 하늘 반사(hemi·좌우 fill) · 전구 포인트라이트로 대비·입체를 만든다. */
        var hemi = new T.HemisphereLight(0xEAF4FF, 0x8A9460, 0.34); scene.add(hemi);
        var sun = new T.DirectionalLight(0xFFF4DC, 0.74);
        sun.position.set(2, 7.5, 9.5);
        sun.castShadow = true;
        try {
          if (sun.shadow) {
            if (sun.shadow.mapSize && sun.shadow.mapSize.set) sun.shadow.mapSize.set(1024, 1024);
            var shc = sun.shadow.camera;
            if (shc) { shc.left = -7; shc.right = 7; shc.top = 7; shc.bottom = -7; shc.near = 1; shc.far = 30; shc.updateProjectionMatrix(); }
            sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
          }
        } catch (e) {}
        scene.add(sun);
        /* 좌우 벽 반사광 — 낮게 누운 수평광이라 벽면(+x/−x)만 밝히고 바닥·그림자 대비는 거의 건드리지 않는다.
           (카메라가 어느 쪽으로 돌아도 보이는 옆벽이 어둡게 죽지 않게 왼쪽 0.42 · 오른쪽 0.62) */
        var fill = new T.DirectionalLight(0xD6ECFF, 0.42); fill.position.set(10, 0.8, 1.5); scene.add(fill);
        var fill2 = new T.DirectionalLight(0xD6ECFF, 0.62); fill2.position.set(-10, 0.8, 1.5); scene.add(fill2);
        /* 창문 하늘 반사광 — 뒷벽 상부와 가구의 그늘을 맑게 */
        var sky = new T.DirectionalLight(0xBFE0FF, 0.16); sky.position.set(8, 4, 6); scene.add(sky);
        var pendant = new T.PointLight(0xFFE6A6, 0.22, 7.5, 1.6); pendant.position.set(0.2, 2.35, 0.4); scene.add(pendant);
        var lamp = new T.PointLight(0xFFDFA0, 0.20, 5, 1.6); lamp.position.set(-3.85, 1.85, -2.72); scene.add(lamp);
        state.lights = { hemi: hemi, sun: sun, fill: fill, fill2: fill2, sky: sky, pendant: pendant, lamp: lamp };
      } catch (e) {}
      scene.add(res.group);
      state.scene = scene;
      state.cam = new T.PerspectiveCamera(52, 1, 0.1, 60);
      state.gl = ensureRenderer();
    } catch (e) {
      state.errors.push('build:' + String(e && e.message || e));
      state.res = null;
    }
  } else {
    state.errors.push('no-three');
  }
  renderHeader(view);
  state.open = true;
  showOverlay();
  resize();
  if (state.cam) frameDefault();
  applyOrbit();
  syncZoomButtons();
  render();
  startLoop();
  state.opens++;
  try { sfx('cafeBell'); } catch (e) {}
  return {
    ok: true, id: view.id, index: view.index, kind: view.kind, gl: state.gl,
    theme: state.theme, meshes: state.res ? state.res.meshes : 0,
    geos: state.res ? state.res.geos.length : 0, mats: state.res ? state.res.mats.length : 0
  };
}
function close(silent) {
  var was = state.id;
  var disposed = disposeRes();
  disposeGL();
  state.open = false; state.id = null; state.view = null; state.dragging = false;
  state.ptrs = {}; state.pinch = null; state.dragId = null;
  hideOverlay();
  if (was != null) { state.closes++; state.disposes++; if (!silent) { try { sfx('uiClick'); } catch (e) {} } }
  return { ok: true, was: was, disposed: disposed };
}
function isOpen() { return !!state.open; }

/* ================================================================ 8) 통계 · 부팅 · 공개 API */
function stats() {
  return {
    version: VERSION, name: NAME, open: !!state.open, id: state.id, gl: !!state.gl,
    booted: !!state.booted, css: !!state.css, dom: !!state.dom,
    opens: state.opens, closes: state.closes, disposes: state.disposes, builds: state.builds,
    frames: state.frames, renders: state.renders,
    meshes: state.res ? state.res.meshes : 0, kinds: state.res ? state.res.kinds : {},
    geosCreated: state.geosCreated, geosDisposed: state.geosDisposed,
    matsCreated: state.matsCreated, matsDisposed: state.matsDisposed,
    leakedGeos: state.geosCreated - state.geosDisposed, leakedMats: state.matsCreated - state.matsDisposed,
    az: +state.az.toFixed(3), el: +state.el.toFixed(3), dist: +state.dist.toFixed(2),
    pinches: state.pinches, zooms: state.zooms, zoomRange: [ZOOM_MIN, ZOOM_MAX],
    size: { w: state.size.w, h: state.size.h }, errors: state.errors.slice(0, 4),
    theme: state.theme, label: { open: OPEN_LABEL, exit: EXIT_LABEL }, zIndex: Z_INDEX
  };
}
function boot() {
  if (state.booted) {
    try { installCss(); ensureDom(); } catch (e) {}
    return true;
  }
  state.booted = true;
  try { installCss(); ensureDom(); } catch (e) {}
  return true;
}

var API = {
  version: VERSION, name: NAME, OPEN_LABEL: OPEN_LABEL, EXIT_LABEL: EXIT_LABEL, Z_INDEX: Z_INDEX,
  ROOM: { w: 9.6, d: 7.6, h: 3.2 },
  THEMES: THEMES, PET_STYLE: PET_STYLE, KIND_KO: KIND_KO,
  mixCss: mixCss, hexToNum: hexToNum, numToCss: numToCss,
  themeFor: themeFor, resolveView: resolveView, buildInterior: buildInterior,
  open: open, close: close, isOpen: isOpen,
  setOrbit: setOrbit, orbitDelta: orbitDelta, zoomBy: zoomBy, rotateBy: rotateBy,
  zoomFactor: zoomFactor, zoomIn: zoomIn, zoomOut: zoomOut, ZOOM: { min: ZOOM_MIN, max: ZOOM_MAX, step: ZOOM_STEP },
  installCss: installCss, ensureDom: ensureDom, boot: boot, stats: stats,
  _state: state
};
root.HouseInterior = API;
D.HouseInterior = API;
D.V161HouseInterior = API;

/* ---- 자동 부팅 (브라우저에서만 · Node/jsdom 테스트에서는 호출자가 제어) ---- */
try {
  if (root.document) {
    if (root.document.readyState === 'loading') {
      root.document.addEventListener('DOMContentLoaded', function () { try { boot(); } catch (e) {} });
    } else { boot(); }
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));

;

/* ─── [12/14] petland-v152-safezone-bgm.js ─── */
/* 🏘️ v152 병렬 2 — 마을 안전 구역(몬스터 진입 0) & 구역별 BGM 자동 전환 (#66941)
   "던전이나 마을 배경 음악이 달라야지 ㅠㅠ 마을 안은 평화롭고 몬스터 나오는곳부터 긴장감을 있게 마을안에는 몬스터 못들어오게"
   ────────────────────────────────────────────────────────────────────────────────────────────
   v161(#44184) "집 안구경도 할수있어야지 그리고 마을안에 있어야지 ㅠㅠ 마을 왜 안키워!! 많이 크게"
     · 초대형 안전 마을 확장 — 광장 안전 반지름 20 → 49m (마이홈 8채 + 카페/상점가 꽃길 + 피크닉/달빛 호수 부두 + 외곽 울타리 47.2m 전부 안).
     · 몬스터 1차 링 캠프 6곳을 확장 마을 울타리 바깥(반경 57~65m)으로 이전 — 스폰 링 3m 까지 안전 구역 밖(최소 5m 여유).
     · 돌발 레이드 6지점도 울타리 바깥 전용 지점으로 이전 — 안쪽에서 스폰되면 첫 프레임에 바깥 지점으로 옮기고 빛기둥·링·그룹 좌표까지 동기화.
     · 지역 칩(UI.arcade.zoneInfo) 래핑 — 안전 구역 안에서 '들판' 대신 '마을 · N일차'. (기존 명소 id 는 그대로)

   ① 마을 안전 구역 (window.VillageSafeZone)
      - 실제 월드 좌표 측정값(광장 코블 12.7 · 오락실 줄 11.7 · 분수 0,-2.5 · 우물 -15.8,10.6 · 카페 -16,-6.5 r 5.4 ·
        결투장 기둥 링 22.5,7.8 r 6.4 · 달빛 연못 -30,24 r 6.2 + 부두 · 연못 오솔길)으로 만든 원 5개의 합집합.
      - 몬스터 캠프 최근접(0,-30) (34,6) (-34,-4) (4,34) (-24,-27) (27,-24) 와 돌발 레이드 6개 지점은 모두 경계 바깥.
      - 필드 몬스터가 안전 구역 안에 들어오면 → 경계 바깥으로 즉시 밀어내기(클램프) + 어그로 해제 + 공격 예고 취소 + 스폰 지점 복귀(leash).
      - 플레이어가 안전 구역 안에 있을 때는 → 몬스터 선공/투사체 발사 0(궁수 화살은 안전 구역 목표면 제거) · 돌발 레이드 슬라임도 비활성.
      - W.updateField / W.initWildV93 를 런타임에 감싸기만 한다(기존 파일 무수정 · v150/v151 병렬과 충돌 0).
   ② 구역별 BGM 자동 전환
      - W.fieldMood 를 덮어써서 마을 안 = village(낮)·night(밤) / 마을 밖 = danger(긴장) / 명소(성채·숲·호수·설원)는 기존 고유곡 유지 / 던전 = dungeon(기존).
      - 경계 잡음 0: 안전 구역을 벗어나면 즉시 몬스터 구역 BGM, 안으로 들어올 때는 2m 안쪽까지 들어와야 마을 BGM(히스테리시스).
      - 같은 구역 안에서는 setMood 를 다시 호출하지 않는다(재시작 0). 전환은 audio.js 의 0.8s/0.7s 크로스페이드.
*/
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W || (D.W = {});
const Sfx = function(){ try { return window.GameAudio || {}; } catch (e) { return {}; } };

/* ================================================================ 1) 마을 안전 구역 지오메트리 (petland-world.js 실측) */
const VILLAGE_SAFE_RADIUS = 49;     /* v161(#44184): 초대형 안전 마을 — 광장 20 → 49m. 마이홈 8채(최대 42.3m)+마당(45.4m)+외곽 울타리(47.2m) 전부 안 */
const SAFE_CIRCLES = [
  { id: 'hub',   ko: '마을',       x: 0,    z: 0,    r: 49 },    /* v161: 초대형 마을 전체 — 광장·오락실·분수·우물·결투장·카페·상점가 꽃길·마이홈 8채·외곽 울타리 */
  { id: 'cafe',  ko: '내 카페',     x: -16,  z: -6.5, r: 10 },    /* 카페 건물 반지름 5.4 + 앞마당·배럴 */
  { id: 'arena', ko: '결투장',     x: 22.5, z: 7.8,  r: 8.5 },   /* 결투장 기둥 링 6.4 + 관람 여유 */
  { id: 'trail', ko: '연못 오솔길', x: -14,  z: 16,   r: 8.5 },   /* 광장 ↔ 연못 흙길(곡선 좌표 -11.5,14.5 ~ -19,18.6) */
  { id: 'pond',  ko: '달빛 연못',   x: -30,  z: 24,   r: 11 }     /* 연못 6.2 + 부두(-28.8,23) + 등불 — 남서쪽 0.4m 돌출 */
];
/* v161(#44184): 몬스터 1차 링 캠프 6곳을 확장 마을 울타리(반경 47.2m) 바깥으로 이전 — 스폰 링 3m 까지 안전 구역 밖(최소 5.2m 여유).
   petland-wild-v93.js 무수정 — initWildV93 직후 WILD.camps[0..5] 와 소속 몬스터·스폰 홈을 좌표 이동한다. */
const VILLAGE_CAMP_DEFS = [
  { x: 10,  z: -62 },   /* 0 북   — 기존 (0,-30) → r 62.8 (안전 여유 13.8m) */
  { x: 56,  z: 16 },    /* 1 동   — 기존 (34,6)  → r 58.2 (여유 9.2m) */
  { x: -56, z: -12 },   /* 2 서   — 기존 (-34,-4) → r 57.3 (여유 8.3m) */
  { x: 8,   z: 57 },    /* 3 남   — 기존 (4,34)  → r 57.6 (여유 8.6m) */
  { x: -38, z: -52 },   /* 4 북서 — 기존 (-24,-27) → r 64.4 (여유 15.4m) */
  { x: 44,  z: -40 }    /* 5 북동(보스) — 기존 (27,-24) → r 59.5 (여유 10.5m) */
];
/* v161: 돌발 레이드 6지점 — 확장 마을 울타리 바깥(안전 구역 밖, 최소 5.6m 여유) */
const VILLAGE_RAID_SPOTS = [
  [0, -55, '북쪽'], [30, -46, '북동쪽'], [-55, 0, '서쪽'],
  [-8, 54, '남쪽'], [25, -50, '북동쪽'], [-36, -42, '북서쪽']
];
const SAFE_MARGIN = 0.45;           /* 몬스터를 경계 바깥으로 밀어낼 때의 여유(m) */
const GUARD_MARGIN = 0.6;          /* 경계 0.6m 이내 = 이번 프레임에 걸어 들어올 수 있음 → 선공 금지 가드 */
const RAID_PARK_MARGIN = 30;        /* 안전 구역 안 플레이어를 향해 레이드 슬라임을 잠시 세워 두는 거리(이번 프레임만) */
const ZONE_HYSTERESIS = 2.0;        /* 안전 구역으로 들어올 때 2m 안쪽까지 — 경계 떨림 0 */
const SAFE_HINT_CD = 90;            /* 안전 구역 안내 토스트 쿨다운(초) — 스팸 금지 */
const LANDMARK_MOODS = { citadel: 'citadel', forest: 'forest', deepforest: 'forest', lake: 'lake', snowfield: 'snow' };

const state = { inVillage: true, s: -99, x: 0, z: 5.6, t: 0, lastMood: null, lastToastT: -1e9, changes: 0, combatT: -1e9 };
const stats = { steps: 0, clamps: 0, aggroResets: 0, phaseCancels: 0, arrowsCulled: 0, raidDisengage: 0, raidRelocated: 0, campsMoved: 0, leashes: 0, moodSwitches: 0, restarts: 0, toasts: 0 };

/* ---- 순수 지오메트리 ---- */
function signedDist(x, z){
  let s = Infinity;
  for (let i = 0; i < SAFE_CIRCLES.length; i++) { const c = SAFE_CIRCLES[i]; const d = Math.hypot(x - c.x, z - c.z) - c.r; if (d < s) s = d; }
  return s;
}
function isSafe(x, z){ return signedDist(x, z) <= 0; }
function isInSafeZone(x, z){ return isSafe(x, z); }   /* v161: 별칭 — 테스트·외부 조회용 */
function circleAt(x, z){
  let best = null, bd = 1e9;
  for (let i = 0; i < SAFE_CIRCLES.length; i++) { const c = SAFE_CIRCLES[i]; const d = Math.hypot(x - c.x, z - c.z) - c.r; if (d <= 0 && d < bd) { bd = d; best = c; } }
  return best;
}
function zoneKey(x, z){ return isSafe(x, z) ? 'village' : 'field'; }
function zoneName(x, z){ const k = zoneKey(x, z); return k === 'village' ? '마을 안전 구역' : '몬스터 구역'; }
/* 원 합집합 바깥으로 밀어내기 — 안에 있으면 가장 가까운 바깥(림 + margin)까지. 겹친 원 때문에 밀려들어간 경우 반복 수렴 */
function clampOut(x, z, margin){
  const m = margin == null ? SAFE_MARGIN : margin;
  let px = x, pz = z, pushed = false;
  for (let iter = 0; iter < 16; iter++) {
    let inside = false;
    for (let i = 0; i < SAFE_CIRCLES.length; i++) {
      const c = SAFE_CIRCLES[i]; const dx = px - c.x, dz = pz - c.z; const d = Math.hypot(dx, dz); const lim = c.r + m;
      if (d < lim) {
        const ux = d < 1e-6 ? 1 : dx / d, uz = d < 1e-6 ? 0 : dz / d;
        px = c.x + ux * lim; pz = c.z + uz * lim; pushed = true; inside = true;
      }
    }
    if (!inside) break;
  }
  /* 최후 안전망: 16회 안에 못 나오면 광장 중심에서 방사형으로 확실히 바깥으로 (연못 돌출부까지 재검사) */
  if (signedDist(px, pz) <= 0) {
    const d = Math.hypot(px, pz) || 1; const lim = VILLAGE_SAFE_RADIUS + m;
    px = px / d * lim; pz = pz / d * lim; pushed = true;
    for (let i = 0; i < SAFE_CIRCLES.length; i++) {
      const c = SAFE_CIRCLES[i]; const dx = px - c.x, dz = pz - c.z; const dd = Math.hypot(dx, dz); const lm = c.r + m;
      if (dd < lm) { const ux = dd < 1e-6 ? 1 : dx / dd, uz = dd < 1e-6 ? 0 : dz / dd; px = c.x + ux * lm; pz = c.z + uz * lm; }
    }
  }
  return { x: px, z: pz, pushed: pushed };
}

/* ---- 구역 상태 (히스테리시스): 밖으로 나가면 즉시 field, 안으로는 2m 깊이 들어와야 village ---- */
function update(x, z){
  const s = signedDist(x, z);
  const prev = state.inVillage;
  if (prev) { if (s > 0) state.inVillage = false; }
  else if (s < -ZONE_HYSTERESIS) state.inVillage = true;
  const changed = prev !== state.inVillage;
  state.x = x; state.z = z; state.s = s;
  if (changed) state.changes++;
  return { inVillage: state.inVillage, changed: changed, s: s };
}
function isNightNow(){
  const t = (D.game && typeof D.game.time === 'number') ? D.game.time : 0.3;
  return (t >= 0.62 && t < 0.88) || t >= 0.88 || t < 0.08;   /* petland-v95 zoneMoodFor 의 밤 판정과 동일 */
}
function zoneId(){
  try { if (D.UI && D.UI.arcade && D.UI.arcade.zoneInfo) return D.UI.arcade.zoneInfo().id || 'field'; } catch (e) {}
  return 'field';
}
function moodFromState(night, zone){
  if (state.inVillage) return night ? 'night' : 'village';
  if (!night) { const lm = LANDMARK_MOODS[zone || zoneId()]; if (lm && !landmarkCombatHot()) return lm; }
  return 'danger';
}
/* 테스트·디버그용: (x,z) 로 이동했을 때의 무드 — 히스테리시스 상태를 함께 갱신한다 */
function moodAt(x, z, night, zone){
  update(x, z);
  return moodFromState(night === undefined ? isNightNow() : !!night, zone);
}
/* v161(#68133): 마을 밖 명소(성채·숲·호수·설원)에서도 실제 교전/돌발 레이드가 벌어지면 평화 명소곡 대신 전투곡(danger)!
   - 돌발 레이드 슬라임이 깨어 있거나(awake), 필드 몬스터가 추격/공격 예고 중이면 전투 열기(combat hot)로 판정
   - 추격이 끊긴 뒤에도 4초간은 전투곡을 유지(경계 떨림 0) — fieldCombatHot 은 updateField 훅(매 프레임)에서 state.t 를 갱신한다 */
const COMBAT_HOLD_SEC = 4.0;
function fieldCombatHot(){
  try {
    const WILD = W.wildV93; const Fd = W.field; const p = Fd && Fd.player; if (!WILD || !p) return false;
    const R = WILD.raid;
    if (R && R.active && R.ent && R.ent.awake) { state.combatT = state.t + COMBAT_HOLD_SEC; return true; }
    const pool = WILD.pool || [];
    for (let i = 0; i < pool.length; i++) {
      const M = pool[i]; if (!M || !M.active || M.dying) continue;
      if (M.state === 'chase' || M.phase) { state.combatT = state.t + COMBAT_HOLD_SEC; return true; }
    }
  } catch (e) {}
  return state.t < state.combatT;
}
function landmarkCombatHot(){ try { return state.t < state.combatT || fieldCombatHot(); } catch (e) { return false; } }

/* ================================================================ 2) window.VillageSafeZone 공개 API */
const SZ = window.VillageSafeZone = {
  version: 'v152',
  radius: VILLAGE_SAFE_RADIUS,
  circles: SAFE_CIRCLES,
  margin: SAFE_MARGIN,
  hysteresis: ZONE_HYSTERESIS,
  hintCooldown: SAFE_HINT_CD,
  state: state,
  stats: stats,
  signedDist: signedDist,
  isSafe: isSafe,
  isInSafeZone: isInSafeZone,
  campDefs: VILLAGE_CAMP_DEFS,
  raidSpots: VILLAGE_RAID_SPOTS,
  circleAt: circleAt,
  clampOut: clampOut,
  zoneKey: zoneKey,
  zoneName: zoneName,
  update: update,
  moodAt: moodAt,
  moodFromState: function(night, zone){ return moodFromState(!!night, zone); },
  reset: function(x, z){
    state.inVillage = true; state.s = -99; state.t = 0; state.lastMood = null; state.lastToastT = -1e9; state.changes = 0; state.combatT = -1e9;
    stats.steps = stats.clamps = stats.aggroResets = stats.phaseCancels = stats.arrowsCulled = stats.raidDisengage = stats.raidRelocated = stats.campsMoved = stats.leashes = stats.moodSwitches = stats.restarts = stats.toasts = 0;
    if (typeof x === 'number' && typeof z === 'number') { state.x = x; state.z = z; state.inVillage = isSafe(x, z); }
    return state;
  },
  install: install,
  installed: false
};

/* ================================================================ 3) BGM 무드 — W.fieldMood 덮어쓰기 */
const origFieldMood = (typeof W.fieldMood === 'function') ? W.fieldMood : null;
W.v152OrigFieldMood = origFieldMood;
W.fieldMood = function(){
  const Fd = W.field; const p = Fd && Fd.player;
  const night = isNightNow();
  if (!p) return night ? 'night' : 'village';
  update(p.x, p.z);
  /* v161(#68133): 마을 밖에서 교전/레이드 중이면 명소 평화곡 대신 danger (전투곡) */
  if (!state.inVillage && fieldCombatHot()) return 'danger';
  return moodFromState(night);
};

/* ================================================================ 4) 필드 몬스터 안전 구역 강제 */
function cancelMobAttack(M){
  if (M.phase) { M.phase = ''; M.phaseT = 0; stats.phaseCancels++; }
  const teleOn = !!(M.tele && M.tele.visible);
  if (teleOn) {
    if (M.m && M.m.mats) M.m.mats.forEach(function(mm){
      if (mm && mm.emissive) {
        const base = (mm.userData && mm.userData.baseEmissive != null) ? mm.userData.baseEmissive : 0;
        mm.emissive.setHex(base);
        mm.emissiveIntensity = (mm.userData && mm.userData.baseEmissiveI != null) ? mm.userData.baseEmissiveI : 1;
      }
    });
  }
  if (M.tele) M.tele.visible = false;
  if (M.teleArc) M.teleArc.visible = false;
  if (M.teleFill) M.teleFill.visible = false;
  if (M.teleWarn) M.teleWarn.visible = false;
}
/* 안쪽 업데이트(updateWild) 직전: 안전 구역 안의 플레이어면 이번 프레임 pSafe=true 가 되도록 safeR 를 크게.
   돌발 레이드 슬라임은 안전 구역 안의 플레이어에게 닿지 못하게 바깥으로 3.6m 더 밀어 둔다(프레임 끝에 원복) */
function preField(safe){
  const WILD = W.wildV93 || {};
  const pool = WILD.pool || [];
  for (let i = 0; i < pool.length; i++) { const M = pool[i]; if (M && M.active && !M.dying) M._v152Chase = (M.state === 'chase'); }
  const R = WILD.raid;
  if (!R || !R.active || !R.ent) return null;
  const E = R.ent; const st = { x: E.x, z: E.z };
  if (safe) {
    /* 이번 프레임만 경계에서 30m 밖으로 세워 둔다(렌더 전에 원위치 복구) — 안전 구역 안 플레이어에게 닿지도, 반응하지도 못하게 */
    const out = clampOut(E.x, E.z, SAFE_MARGIN + RAID_PARK_MARGIN);
    E.x = out.x; E.z = out.z; E.awake = false; E.phase = ''; E.phaseT = 0;
  }
  return st;
}
/* v161: 레이드 빛기둥·링·그룹 좌표를 엔티티 위치와 동기화 */
function syncRaidVisuals(R, E){
  try {
    if (R.group) { R.group.position.x = E.x; R.group.position.z = E.z; }
    if (R.beam) { R.beam.position.x = E.x; R.beam.position.z = E.z; }
    if (R.beam2) { R.beam2.position.x = E.x; R.beam2.position.z = E.z; }
    if (R.ring) { R.ring.position.x = E.x; R.ring.position.z = E.z; }
  } catch (e) {}
}
/* v161: 안쪽에서 스폰된 돌발 레이드를 울타리 바깥 전용 지점으로 — 원래 방향과 가까운 순환 순서 */
function reclaimRaidSpot(R, E){
  const base = (R.count || 0) % VILLAGE_RAID_SPOTS.length;
  for (let k = 0; k < VILLAGE_RAID_SPOTS.length; k++) {
    const sp = VILLAGE_RAID_SPOTS[(base + k) % VILLAGE_RAID_SPOTS.length];
    if (isSafe(sp[0], sp[1])) continue;
    E.x = sp[0]; E.z = sp[1]; E.hx = sp[0]; E.hz = sp[1];
    if (typeof E.sx === 'number') E.sx = sp[0];
    if (typeof E.sz === 'number') E.sz = sp[1];
    if (R.spot && R.spot.length) { R.spot[0] = sp[0]; R.spot[1] = sp[1]; if (sp[2]) R.spot[2] = sp[2]; }
    else R.spot = [sp[0], sp[1], sp[2]];
    stats.raidRelocated++;
    return sp;
  }
  return null;
}
function postRaid(safe, stash){
  if (!stash) return;
  const R = W.wildV93 && W.wildV93.raid; const E = R && R.ent; if (!E) return;
  if (safe) {
    E.x = stash.x; E.z = stash.z; E.awake = false; E.phase = ''; E.phaseT = 0;
    if (R.parts && R.parts.tele) R.parts.tele.visible = false;
    stats.raidDisengage++;
  }
  if (isSafe(E.x, E.z)) {
    const sp = reclaimRaidSpot(R, E);
    if (!sp) { const o = clampOut(E.x, E.z); if (o.pushed) { E.x = o.x; E.z = o.z; stats.clamps++; } }
  }
  syncRaidVisuals(R, E);
}
/* v161: 1차 링 몬스터 캠프 6곳을 확장 마을 울타리 바깥으로 이전 (petland-wild-v93.js 무수정 · initWildV93 직후 1회) */
function relocateVillageCamps(){
  const WILD = W.wildV93; if (!WILD || !WILD.camps || !WILD.camps.length) return 0;
  let moved = 0;
  for (let i = 0; i < VILLAGE_CAMP_DEFS.length && i < WILD.camps.length; i++) {
    const c = WILD.camps[i], n = VILLAGE_CAMP_DEFS[i];
    if (!c || !n || c._v161Moved) continue;
    const dx = n.x - (c.x || 0), dz = n.z - (c.z || 0);
    c.x = n.x; c.z = n.z; c._v161Moved = true;
    const mobs = c.mobs || [];
    for (let k = 0; k < mobs.length; k++) {
      const M = mobs[k]; if (!M) continue;
      if (typeof M.x === 'number') M.x += dx; if (typeof M.z === 'number') M.z += dz;
      if (typeof M.sx === 'number') M.sx += dx; if (typeof M.sz === 'number') M.sz += dz;
      M.hx = n.x; M.hz = n.z;
      if (M.group && M.group.position) { M.group.position.x = M.x; M.group.position.z = M.z; }
    }
    moved++;
  }
  if (moved) stats.campsMoved = (stats.campsMoved || 0) + moved;
  return moved;
}
function enforceField(dt, safe, raidStash){
  const WILD = W.wildV93; if (!WILD) return;
  const pool = WILD.pool || [];
  for (let i = 0; i < pool.length; i++) {
    const M = pool[i]; if (!M.active || M.dying) continue;
    let wasClamped = false;
    if (isSafe(M.x, M.z)) {
      const o = clampOut(M.x, M.z);
      if (o.pushed) {
        wasClamped = true;
        M.x = o.x; M.z = o.z; stats.clamps++;
        cancelMobAttack(M);
        if (M.state !== 'idle') { M.state = 'idle'; stats.aggroResets++; }
        if (M.group) { M.group.position.x = M.x; M.group.position.z = M.z; }
        if (typeof M.hx === 'number' && isSafe(M.hx, M.hz)) { M.hx = M.x; M.hz = M.z; }   /* 스폰 지점이 안에 있으면 밖으로 옮긴다 */
        M._v152Return = true;
      }
    }
    const wasChase = !!M._v152Chase; M._v152Chase = false;
    /* 플레이어가 안전 구역 안 → 어그로·공격 예고 해제(프레임 시작에 추격 중이었어도 idle 로) */
    if (safe && (M.state === 'chase' || (!wasClamped && wasChase && M.state === 'idle'))) {
      M.state = 'idle'; cancelMobAttack(M);
      if (!wasClamped) stats.aggroResets++;
      M._v152Return = true;
    }
    /* 제자리(스폰 지점) 복귀 — 쫓아와 경계에 걸린 몬스터가 캠프로 걸어 돌아간다 */
    if (M._v152Return && M.state === 'idle' && typeof M.hx === 'number') {
      const dx = M.hx - M.x, dz = M.hz - M.z; const dh = Math.hypot(dx, dz);
      if (dh <= 1.2 || dh > 26) M._v152Return = false;
      else {
        const step = Math.min(dh, (M.spd || 2) * 0.9 * dt);
        const nx = M.x + dx / dh * step, nz = M.z + dz / dh * step;
        if (!isSafe(nx, nz) && (!W.canWalk || W.canWalk(nx, nz))) {
          M.x = nx; M.z = nz; stats.leashes++;
          if (M.group) { M.group.position.x = M.x; M.group.position.z = M.z; }
        }
      }
    }
  }
  /* 궁수 화살 — 착탄 지점이 안전 구역 안이면 즉시 제거(안전 구역 안 피격 0) */
  const arrows = WILD.arrows || [];
  for (let i = 0; i < arrows.length; i++) {
    const A = arrows[i];
    if (A.alive && isSafe(A.tx, A.tz)) { A.alive = false; if (A.mesh) A.mesh.visible = false; stats.arrowsCulled++; }
  }
  postRaid(safe, raidStash);
}

/* ================================================================ 5) 구역 전환 감지 · BGM 요청 · 안내 토스트 */
function toastSafe(text, cls){ try { if (D.UI && typeof D.UI.toast === 'function') D.UI.toast(text, cls); } catch (e) {} }
function requestMood(mood){
  if (state.lastMood === mood) { stats.restarts++; return false; }   /* 같은 무드 재요청 = 재시작 — 정상 경로에선 0건 */
  state.lastMood = mood; stats.moodSwitches++;
  try { const S = Sfx(); if (S.setMood) S.setMood(mood); } catch (e) {}
  return true;
}
function tickZone(dt, P){
  state.t += dt;
  const res = update(P.x, P.z);
  if (!res.changed) return;
  /* v161: 밖으로 나가는 순간 이미 교전 중이면(돌발 레이드 포함) 곧바로 전투곡으로 */
  requestMood((!res.inVillage && fieldCombatHot()) ? 'danger' : moodFromState(isNightNow()));
  if (state.t - state.lastToastT > SAFE_HINT_CD) {
    state.lastToastT = state.t; stats.toasts++;
    if (!res.inVillage) toastSafe('안전 구역 밖이에요 — 몬스터가 다가와요!', 'warn');
    else toastSafe('마을 안전 구역 — 몬스터가 들어오지 못해요', 'good');
  }
}

/* ================================================================ 6) 런타임 훅 (기존 파일 무수정) */
function v152UpdateField(prev, ctx, args, dt){
  if (!SZ.zoneWrapped) { try { wrapZoneInfo(); } catch (e) {} }
  const Fd = W.field; const P = Fd && Fd.player; const WILD = W.wildV93;
  if (!P || !WILD || !WILD._ecoBuilt || (D.app && D.app.mode && D.app.mode !== 'field')) return prev.apply(ctx, args);
  if (!(dt > 0)) dt = 0.016;
  /* 가드: 경계 안이거나 경계 0.6m 이내(이번 프레임에 걸어 들어올 수 있음) → 이번 프레임은 pSafe=true 로 격리 */
  const guard = signedDist(P.x, P.z) < GUARD_MARGIN;
  const prevSafeR = WILD.safeR;
  if (guard) WILD.safeR = 1e9;        /* 이번 프레임 pSafe=true — 선공·어그로·궁수 발사 0 */
  let raidStash = null;
  try { raidStash = preField(guard); } catch (e) {}
  let r;
  try { r = prev.apply(ctx, args); } finally { WILD.safeR = prevSafeR; }
  const safe = guard || isSafe(P.x, P.z);
  try { enforceField(dt, safe, raidStash); } catch (e) {}
  try { tickZone(dt, P); } catch (e) {}
  stats.steps++;
  return r;
}
function hookUpdateField(){
  if (!W.updateField || W.updateField._v152) return false;
  const prev = W.updateField;
  const wrapped = function(dt, input){ return v152UpdateField(prev, this, arguments, dt); };
  wrapped._v152 = true; wrapped._orig = prev; if (prev._wildV93) wrapped._wildV93 = true; W.updateField = wrapped;
  return true;
}
function wrapInit(){
  if (!W.initWildV93 || W.initWildV93._v152) return false;
  const orig = W.initWildV93;
  const wrapped = function(){ const r = orig.apply(this, arguments); try { relocateVillageCamps(); } catch (e) {} try { hookUpdateField(); } catch (e) {} return r; };
  wrapped._v152 = true; wrapped._orig = orig; W.initWildV93 = wrapped;
  return true;
}
/* v161: 지역 칩(UI.arcade.zoneInfo) 래핑 — 확장 안전 구역 안에서는 절대 '들판'이 아니라 '마을 · N일차'.
   기존 명소 id(citadel·lake·deepforest·snowfield·plaza·cafe·arena·pond·ruins·dungeon 등)는 그대로 통과. */
function wrapZoneInfo(){
  try {
    const A = D.UI && D.UI.arcade;
    if (!A || typeof A.zoneInfo !== 'function' || A.zoneInfo._v161) return false;
    const orig = A.zoneInfo;
    const w = function(){
      const r = orig.apply(this, arguments);
      try {
        if (r && r.id === 'field') {
          const p = W.field && W.field.player;
          if (p && typeof p.x === 'number' && typeof p.z === 'number' && isSafe(p.x, p.z)) {
            const day = r.day || (D.game && D.game.daily && D.game.daily.day) || 1;
            const phase = r.phase || '낮';
            return { zone: '마을', id: 'village', day: day, phase: phase, text: '마을 · ' + day + '일차' };
          }
        }
      } catch (e) {}
      return r;
    };
    w._v161 = true; w._orig = orig;
    A.zoneInfo = w; SZ.zoneWrapped = true;
    return true;
  } catch (e) { return false; }
}
function install(){
  if (SZ.installed) return true;
  try { wrapInit(); } catch (e) {}
  /* WILD(_wildV93) 가 W.updateField 를 감싼 뒤에만 우리 훅을 그 위에 얹는다 — 순서: WILD updateWild → 안전 구역 강제 */
  try { if (W.updateField && W.updateField._wildV93) hookUpdateField(); } catch (e) {}
  try { wrapSetMood(); } catch (e) {}
  try { wrapZoneInfo(); } catch (e) {}
  SZ.installed = true;
  return true;
}
/* 미니게임·결투장을 빠져나오며 setMood('day')/('plaza') 를 직접 부르는 기존 호출을 필드에서는 구역 무드로 바꿔 준다 */
function wrapSetMood(){
  const S = Sfx(); if (!S || typeof S.setMood !== 'function' || S.setMood._v152) return false;
  const orig = S.setMood;
  const w = function(m){
    try {
      if ((m === 'day' || m === 'plaza') && W.field && W.field.player && D.app && D.app.mode === 'field') m = W.fieldMood();
    } catch (e) {}
    return orig.call(S, m);
  };
  w._v152 = true; w._orig = orig;
  S.setMood = w;
  SZ.setMoodWrapped = true;
  return true;
}
install();

})(window.CPL);

;

/* ─── [13/14] petland-v163-chest-rush-themes.js ─── */
/* 🎁⚔️ 팡팡 펫 월드 v163 병렬 5 — 「보물 상자」 다크 고딕 통일(44265) + 「팡팡 러시!」 보스 라벨 분리(44261) 독립 확장 모듈
   ────────────────────────────────────────────────────────────────────────────────────────────────
   · 기존 JS/CSS 무접촉 — 신규 CSS 2장(style-v163-chest-gothic.css · style-v163-rush-themes.css)을 런타임에 1회 주입
   · 44265: #svChest 모달을 다크 고딕 퍼플+골드로 통일(크림 글라스 ::before 제거 · 네모 판/빛살 제거 · 단일 보상 카드 · 고대비 글씨)
   · 44261: #lwBossBar.on(보스전) 동안 #arcadePlay 에 lw-boss-labels-off 클래스를 토글해 잡몹 이름표/HP 바를 숨김
     (:has() 미지원 브라우저 폴백 · 지원 브라우저는 CSS 만으로도 동작)
   · SAVE_KEY / SAVE_VERSION 불변 · 저장소 접근 0 · 래퍼 멱등
   공개: window.ChestRushThemes = CPL.CHESTRUSH = V (version 163)
   ──────────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';
if (!root) return;

var VERSION = 163;
var CSS_LIST = [
  { id: 'v163ChestGothicCss', href: 'style-v163-chest-gothic.css?v=174' },
  { id: 'v163RushThemesCss', href: 'style-v163-rush-themes.css?v=174' }
];
var stats = { injected: 0, toggles: 0, bossOn: 0, errors: 0, ticks: 0 };

function getD() { return root.CPL || null; }
function getW() { return (root.CPL && root.CPL.W) ? root.CPL.W : null; }
function getDoc() { return root.document || null; }
function logErr() { stats.errors++; }

function injectCss() {
  var doc = getDoc(); if (!doc || !doc.head || !doc.createElement) return 0;
  var n = 0;
  for (var i = 0; i < CSS_LIST.length; i++) {
    var it = CSS_LIST[i];
    try {
      if (doc.getElementById(it.id)) { n++; continue; }
      var links = doc.querySelectorAll ? doc.querySelectorAll('link[href*="' + it.href.split('?')[0] + '"]') : [];
      if (links && links.length) { try { links[0].id = it.id; } catch (e0) {} n++; continue; }
      var l = doc.createElement('link'); l.id = it.id; l.rel = 'stylesheet'; l.href = it.href;
      doc.head.appendChild(l); n++;
    } catch (e) { logErr(); }
  }
  stats.injected = n;
  return n;
}

/* 보스전이면 #arcadePlay 에 lw-boss-labels-off — CSS 가 잡몹 이름표·HP 바를 숨긴다(보스 HP 숫자 겹침 0px²) */
function syncBossLabels() {
  var doc = getDoc(); if (!doc || !doc.getElementById) return false;
  try {
    var play = doc.getElementById('arcadePlay'); if (!play || !play.classList) return false;
    var bar = doc.getElementById('lwBossBar');
    var on = !!(bar && bar.classList && bar.classList.contains('on'));
    var has = play.classList.contains('lw-boss-labels-off');
    if (on !== has) { play.classList.toggle('lw-boss-labels-off', on); stats.toggles++; }
    if (on) stats.bossOn++;
    return on;
  } catch (e) { logErr(); return false; }
}

/* WCAG 대비비(테스트·검증용 순수 함수) */
function relLum(hex) {
  var h = String(hex || '').replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  var r = parseInt(h.slice(0, 2), 16) / 255, g = parseInt(h.slice(2, 4), 16) / 255, b = parseInt(h.slice(4, 6), 16) / 255;
  var f = function (c) { return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrastRatio(a, b) {
  var la = relLum(a), lb = relLum(b);
  var hi = Math.max(la, lb), lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

var installedFlag = false;
function install() {
  var W = getW();
  try { injectCss(); } catch (e) { logErr(); }
  try {
    /* 가장 바깥 래퍼로 한 번만 — 늦게 로드되는 다른 모듈(lastwar 등)이 다시 감싸면 다음 프레임에 스스로 재후킹 */
    if (W && typeof W.updateArcade === 'function' && !W.updateArcade.__v163crtOuter) {
      var prevU = W.updateArcade;
      var wrapU = function () {
        var r = prevU.apply(this, arguments);
        try { stats.ticks++; syncBossLabels(); } catch (e) { logErr(); }
        try { var cur = getW(); if (cur && cur.updateArcade && cur.updateArcade !== wrapU && !cur.updateArcade.__v163crtOuter) install(); } catch (e2) {}
        return r;
      };
      wrapU.__v163crtOuter = true; wrapU.__v163crt = true; W.updateArcade = wrapU;
    }
  } catch (e) { logErr(); }
  try { syncBossLabels(); } catch (e) {}
  installedFlag = true;
  return true;
}

var V = {
  version: VERSION, name: 'ChestRushThemes',
  css: CSS_LIST.slice(), injectCss: injectCss, syncBossLabels: syncBossLabels,
  contrastRatio: contrastRatio, install: install, installed: function () { return !!installedFlag; },
  state: function () { return { version: VERSION, installed: !!installedFlag, injected: stats.injected, toggles: stats.toggles, errors: stats.errors, ticks: stats.ticks }; }
};
root.ChestRushThemes = V;
try { root.CPL = root.CPL || {}; root.CPL.CHESTRUSH = V; } catch (e) {}

try { install(); } catch (e) {}
try {
  var _doc = getDoc();
  if (_doc && _doc.addEventListener) {
    if (_doc.readyState === 'loading') _doc.addEventListener('DOMContentLoaded', function () { try { install(); syncBossLabels(); } catch (e) {} });
  }
  if (root.addEventListener) root.addEventListener('load', function () { try { install(); syncBossLabels(); } catch (e) {} });
} catch (e) {}

})(typeof window !== 'undefined' ? window : this);

;

/* ─── [14/14] petland-v163-juice-pack.js ─── */
/* 🎮 v163 병렬 2 — 미니게임 5종 손맛·원작 리듬 심화 팩 (독립 모듈 · 기존 파일 무접촉)
   ────────────────────────────────────────────────────────────────────────────────────────────
   ■ 1) 콤보/피버 손맛 마이크로 피드백 (window.JuicePack)
        · 미니게임 5종(오션 먹방! · 팡팡 러시! · 몬스터 웨이브! · 스위트 팡팡! · 타일 트리오!) 공통
        · 연속 득점 · 처치 · 매치 시 화면 외곽 은은한 골드/아쿠아 비네팅 펄스
            → opacity 전용 (중앙 60% 완전 투명 — 시야 방해 0)
        · 짧은 스케일 히트 피드백 → GPU transform 전용 (레이아웃 리플로우 0)
        · SfxJuice 안전 연동 (없거나 던져도 예외 0 · 스로틀/뮤트는 SfxJuice 가 그대로 존중)
   ■ 2) 오락실 원작 정석 리듬 가이드
        · 게임 시작 직후 1.6초 간결한 한 줄 미션 카드 — 상단 미니 배너로 자동 페이드아웃
        · 5종 문구: 오션 먹방! · 몬스터 웨이브! · 팡팡 러시! · 스위트 팡팡! · 타일 트리오!
        · 2D 스티커/방해 0 · pointer-events:none · HUD 스택(≤164px) 아래 전용 밴드(172px)
   ■ 3) 종료 직후 "한 판 더" 즉시 루프 피드백
        · 최고 기록(NEW BEST) 갱신 시 축하 팡파르(SfxJuice.bossKill) + NEW BEST 배지
        · 콤보/생존/처치 요약 칩을 결과 카드 안(.res-btns 앞)에 깔끔하게 표시
   ■ 4) 기능성 폰트 기호 0 (#68762 영구 규칙) — 모든 아이콘은 인라인 벡터 <svg> 만
   ■ 5) 기존 파일 무접촉 · 충돌 0 — 상태 게터/결과 표시 래핑(멱등 · 원본 반환 보존) + 자체 DOM 만 사용
        · SAVE_KEY / SAVE_VERSION / localStorage 무접촉
        · prefers-reduced-motion: 스케일 히트/전환/애니메이션 전부 정지
   ────────────────────────────────────────────────────────────────────────────────────────────
   ■ 공개 API — window.JuicePack (별칭 CPL.JuicePack · CPL.V163JuicePack)
        boot(opts) · shutdown() · tick(now) · installCss(doc) · ensureDom() · attachHooks() · unhook()
        showMission(gameId) · hideMission() · missionFor(gameId)
        pulse(kind, opts) · registerHit(gameId, snap?, now?) · observe(gameId, state, now?)
        buildSummary(res, gameId) · decorateResult(card, res, gameId) · onResult(res, gameId)
        missionRect(vw, vh, safeTop) · hudReservedRect(vw, safeTop) · overlapArea(a, b)
        state() · stats() · reset() · _setClock(fn) · isReducedMotion()
   ■ CSS — js 가 <link id="v163-juice-pack-css"> 를 자동 주입 (index.html <link> 미추가 · ?v=174)
   ──────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var doc = root && root.document;
var VERSION = 163;
var NAME = 'JuicePack';
var STYLE_ID = 'v163-juice-pack-css';
var CSS_HREF = 'style-v163-juice-pack.css?v=174';

var GAME_IDS = ['aqua', 'rush', 'survival', 'match3', 'tileking'];

/* 손맛 상수 — 전부 이 파일 안에서만 쓰는 독립 값 */
var MISSION_MS = 1600;        /* 미션 카드 노출 시간 (1.6초) */
var TICK_MS = 110;            /* 폴링 주기 (틱) */
var COMBO_WINDOW_MS = 1400;   /* 이 시간 안의 연속 득점은 같은 콤보 체인 */
var PULSE_MS = 260;           /* 비네팅 opacity 감쇠 시간 */
var HIT_MS = 120;             /* 스케일 히트 피크 유지 */
var HIT_SCALE = 1.024;        /* 짧은 스케일 히트 배율 (은은하게) */
var VIG_BASE = 0.14;          /* 비네팅 기본 농도 */
var VIG_STEP = 0.016;         /* 콤보 1회당 추가 농도 */
var VIG_MAX = 0.42;           /* 비네팅 최대 농도 (초록/아쿠아 비네팅 과폭발 0) */
var OBS_GAP_MS = 45;          /* 같은 게임 상태 관찰 최소 간격 */
var STALE_MS = 420;           /* 상태 게터가 이 시간 동안 안 불리면 tick 이 대신 읽음 */
var HUD_STACK_BOTTOM = 164;   /* 상단 HUD(v59) 스택이 차지하는 최대 높이 (px, safe-area 아래) */
var MISSION_TOP = 172;        /* 미션 미니 배너 top (HUD 스택 + 8px 여유) */
var SFX_MILESTONES = [3, 5, 8, 12, 16, 20, 30, 50, 80];

/* 미션 카드 문구 — 오락실 원작 정석 리듬 가이드 (한 줄) */
var MISSIONS = {
  aqua:     { id: 'aqua',     title: '오션 먹방!',      text: '나보다 작은 먹이를 먹고 커지세요!' },
  rush:     { id: 'rush',     title: '팡팡 러시!',      text: '배럴을 깨고 분대를 키워 보스까지!' },
  survival: { id: 'survival', title: '몬스터 웨이브!',  text: '15분 버티고 최종 왕을 쓰러뜨리세요!' },
  match3:   { id: 'match3',   title: '스위트 팡팡!',    text: '목표 블록을 모아 3별 클리어!' },
  tileking: { id: 'tileking', title: '타일 트리오!',    text: '같은 타일 3개씩 트레이 넘치기 전에!' }
};

/* 인라인 벡터 SVG 아이콘 — 기능성 폰트 기호 0 (#68762) */
var ICON = {
  aqua:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12c3-4.5 8-6 12-4l5-3-1.5 7L20 17l-5-3c-4 2-9 .5-12-2z"/><circle cx="8" cy="11" r="1" fill="currentColor" stroke="none"/></svg>',
  rush:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.5 2.5L5 13.5h5.2L9.5 21.5 19 10h-5.4z"/></svg>',
  survival: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c3 3.6 5.5 6 5.5 9.6A5.5 5.5 0 0 1 12 18a5.5 5.5 0 0 1-5.5-5.4C6.5 10 8 8.4 9.3 6.6c.4 1.4.9 2.3 1.6 3 .3-2 .6-4.4 1.1-6.6z"/><path d="M12 21v-3"/></svg>',
  match3:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M8 12L4 8.5v7zM16 12l4 3.5v-7z"/></svg>',
  tileking: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="10" height="10" rx="2"/><rect x="10" y="10" width="10" height="10" rx="2"/></svg>',
  combo:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2.5L5.5 13H11L9.5 21.5 18.5 10H13z"/></svg>',
  time:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  score:    '<svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><path d="M12 2.8l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.6l-5.8 3.1 1.1-6.5L2.6 9.6l6.5-.9z"/></svg>',
  kills:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4l16 16M20 4L4 20"/><path d="M17 4h3v3M7 4H4v3"/></svg>',
  squad:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8.5" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="16.5" cy="9.5" r="2.4"/><path d="M15.5 14.5a4.6 4.6 0 0 1 5 4.5"/></svg>',
  level:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  best:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4.5a2 2 0 0 0 2.5 4M17 6h2.5a2 2 0 0 1-2.5 4"/><path d="M12 14v4M8 21h8M9.5 18h5"/></svg>'
};

/* ---------------------------------------------------------------- 상태 */
function newSession(gid) {
  return { gid: gid || '', startAt: 0, hits: 0, kills: 0, eats: 0, maxCombo: 0, bestSquad: 0, levelups: 0, t: 0, score: 0, feverSeen: false };
}
var S = {
  booted: false, css: null, hooks: false, dom: false,
  layer: null, vigGold: null, vigAqua: null, hitEl: null, missionEl: null,
  game: null, round: 0,
  session: newSession(''),
  base: null, lastSnap: null, lastObsAt: -1e9, lastObsGid: '',
  feverWas: false, streak: 0, streakAt: -1e9,
  vig: { gold: { peak: 0, at: -1e9 }, aqua: { peak: 0, at: -1e9 } },
  hit: { on: false, until: 0, offAt: 0, n: 0 },
  mission: { gid: null, on: false, shownAt: 0, until: 0, count: 0, timer: null },
  result: { lastAt: 0, lastGid: '', count: 0 },
  stats: { starts: 0, missions: 0, hits: 0, pulses: 0, feverPulses: 0, sfxCalls: 0, sfxErrors: 0, newBests: 0, summaries: 0, errors: 0, wraps: 0 },
  wraps: [],
  timer: null
};
var _clock = null;

/* ---------------------------------------------------------------- 공용 헬퍼 */
function cplD() { return root.CPL = root.CPL || {}; }
function getW() { var d = cplD(); return d.W || (d.W = {}); }
function hasDOM() { return !!(doc && doc.createElement && doc.getElementById); }
function nowMs() {
  try { if (_clock) { var v = +_clock(); if (isFinite(v)) return v; } } catch (e) {}
  try { if (root.performance && typeof root.performance.now === 'function') return root.performance.now(); } catch (e) {}
  try { return Date.now(); } catch (e2) { return 0; }
}
function clamp(v, a, b) { v = +v; if (!isFinite(v)) v = a; return v < a ? a : (v > b ? b : v); }
function round3(v) { return Math.round((+v || 0) * 1000) / 1000; }
function toNum(v) { v = +v; return isFinite(v) ? v : 0; }
function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function fmtNum(n) {
  n = Math.round(toNum(n));
  var neg = n < 0; var s = String(Math.abs(n)); var out = '';
  while (s.length > 3) { out = ',' + s.slice(-3) + out; s = s.slice(0, -3); }
  return (neg ? '-' : '') + s + out;
}
function fmtClock(sec) {
  sec = Math.max(0, Math.floor(toNum(sec)));
  var m = Math.floor(sec / 60), s = sec % 60;
  return m + ':' + (s < 10 ? '0' : '') + s;
}
function copyObj(o) { var r = {}; for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) r[k] = o[k]; return r; }

/* ---------------------------------------------------------------- CSS 주입 (index.html <link> 미추가) */
function installCss(d) {
  d = d || doc; if (!d) return null;
  var head = d.head || d.documentElement; if (!head) return null;
  var cur = d.getElementById ? d.getElementById(STYLE_ID) : null; if (cur) { S.css = cur; return cur; }
  var links = d.querySelectorAll ? d.querySelectorAll('link[href*="style-v163-juice-pack.css"]') : [];
  if (links && links.length) { try { links[0].id = STYLE_ID; } catch (e) {} S.css = links[0]; return links[0]; }
  if (!d.createElement) return null;
  var l = d.createElement('link');
  l.id = STYLE_ID; l.rel = 'stylesheet'; l.href = CSS_HREF;
  head.appendChild(l); S.css = l;
  return l;
}

/* ---------------------------------------------------------------- DOM 생성 — 레이어(장식) + 미션 배너 */
function ensureDom() {
  if (!hasDOM()) return false;
  if (S.layer && S.layer.parentNode && S.missionEl) return true;
  var host = doc.getElementById('arcadePlay') || doc.body || doc.documentElement;
  if (!host) return false;
  var layer = doc.getElementById('v163JpLayer');
  if (!layer) {
    layer = doc.createElement('div');
    layer.id = 'v163JpLayer'; layer.className = 'v163-jp-layer';
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = '<div class="v163-jp-vig v163-jp-vig-gold" id="v163JpVigGold" aria-hidden="true"></div>' +
      '<div class="v163-jp-vig v163-jp-vig-aqua" id="v163JpVigAqua" aria-hidden="true"></div>' +
      '<div class="v163-jp-hit" id="v163JpHit" aria-hidden="true"></div>';
    host.appendChild(layer);
  }
  var mis = doc.getElementById('v163JpMission');
  if (!mis) {
    mis = doc.createElement('div');
    mis.id = 'v163JpMission'; mis.className = 'v163-jp-mission';
    mis.setAttribute('role', 'status'); mis.setAttribute('aria-live', 'polite');
    host.appendChild(mis);
  }
  S.layer = layer;
  S.vigGold = doc.getElementById('v163JpVigGold');
  S.vigAqua = doc.getElementById('v163JpVigAqua');
  S.hitEl = doc.getElementById('v163JpHit');
  S.missionEl = mis;
  S.dom = !!(S.vigGold && S.vigAqua && S.hitEl && S.missionEl);
  return S.dom;
}

/* ---------------------------------------------------------------- 모션 · SFX */
function isReducedMotion() {
  try { return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
}
function sfxCall(name, args) {
  try {
    var sj = root.SfxJuice || (cplD() && cplD().SfxJuice) || null;
    if (!sj || typeof sj[name] !== 'function') return false;
    S.stats.sfxCalls++;
    try { sj[name].apply(sj, args || []); return true; }
    catch (e2) { S.stats.sfxErrors++; return false; }
  } catch (e) { S.stats.sfxErrors++; return false; }
}

/* ---------------------------------------------------------------- 1) 비네팅(opacity 전용) · 히트 스케일(transform 전용) */
function paintVig(t) {
  if (t == null) t = nowMs();
  var keys = ['gold', 'aqua'];
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i]; var v = S.vig[k]; var op = 0;
    if (v.peak > 0) {
      var u = (t - v.at) / PULSE_MS;
      if (!(u >= 0)) u = 0;
      if (u >= 1) { v.peak = 0; op = 0; } else op = v.peak * (1 - u);
    }
    var el = k === 'gold' ? S.vigGold : S.vigAqua;
    if (el && el.style) {
      var str = op > 0 ? String(round3(op)) : '0';
      if (el.style.opacity !== str) el.style.opacity = str;
    }
  }
}
function resetHit(t) {
  if (!S.hitEl || !S.hitEl.style) return;
  if (S.hit.on && t >= S.hit.until) {
    S.hit.on = false;
    try { S.hitEl.style.transform = 'scale(1)'; } catch (e) {}
    if (!S.hit.offAt) S.hit.offAt = t + 140;
  }
  if (S.hit.offAt && t >= S.hit.offAt) {
    S.hit.offAt = 0;
    try { S.hitEl.style.opacity = '0'; } catch (e) {}
  }
}
/* kind: 'gold' | 'aqua' · opts: { peak } */
function pulse(kind, opts) {
  try {
    kind = (kind === 'aqua') ? 'aqua' : 'gold';
    opts = opts || {};
    var t = (opts.now != null && isFinite(+opts.now)) ? +opts.now : nowMs();
    var peak = clamp(opts.peak == null ? VIG_BASE : opts.peak, 0.05, VIG_MAX);
    var v = S.vig[kind];
    v.at = t; v.peak = Math.max(v.peak || 0, peak);
    S.stats.pulses++;
    paintVig(t);
    if (S.hitEl && S.hitEl.style) {
      S.hit.n++;
      if (!isReducedMotion()) {
        S.hit.on = true; S.hit.until = t + HIT_MS; S.hit.offAt = 0;
        try { S.hitEl.style.transform = 'scale(' + round3(HIT_SCALE) + ')'; } catch (e) {}
        try { S.hitEl.style.opacity = '1'; } catch (e) {}
      }
    }
    return { kind: kind, peak: round3(v.peak), at: t };
  } catch (e) { S.stats.errors++; return null; }
}

/* ---------------------------------------------------------------- 2) 미션 배너 (1.6초 자동 페이드아웃) */
function missionFor(gid) {
  var m = MISSIONS[gid]; return m ? { id: m.id, title: m.title, text: m.text } : null;
}
function showMission(gid) {
  try {
    var m = MISSIONS[gid]; if (!m) return null;
    if (!S.dom) ensureDom();
    var el = S.missionEl; if (!el) return null;
    var t = nowMs();
    el.innerHTML = '<span class="v163-jp-m-ico" aria-hidden="true">' + (ICON[gid] || '') + '</span>' +
      '<b class="v163-jp-m-title">' + esc(m.title) + '</b>' +
      '<span class="v163-jp-m-txt">' + esc(m.text) + '</span>';
    try { el.setAttribute('data-game', gid); } catch (e) {}
    try { el.classList.add('on'); } catch (e2) {}
    S.mission.gid = gid; S.mission.on = true; S.mission.shownAt = t; S.mission.until = t + MISSION_MS;
    S.mission.count++; S.stats.missions++;
    if (S.mission.timer) { try { root.clearTimeout(S.mission.timer); } catch (e3) {} S.mission.timer = null; }
    var round = S.round;
    if (S.booted && !_clock && typeof root.setTimeout === 'function') {
      try {
        S.mission.timer = root.setTimeout(function () { S.mission.timer = null; if (S.round === round) hideMission(); }, MISSION_MS + 30);
      } catch (e4) {}
    }
    return el;
  } catch (e) { S.stats.errors++; return null; }
}
function hideMission() {
  try {
    var el = S.missionEl;
    if (el) {
      try { el.classList.remove('on'); } catch (e) {}
      try { if (el.removeAttribute) el.removeAttribute('data-game'); } catch (e2) {}
    }
    if (S.mission.timer) { try { root.clearTimeout(S.mission.timer); } catch (e3) {} S.mission.timer = null; }
    S.mission.on = false; S.mission.gid = null;
    return true;
  } catch (e) { S.stats.errors++; return false; }
}

/* ---------------------------------------------------------------- 3) 상태 → 손맛 신호 (5종 공통) */
function extract(gid, st) {
  if (!st || typeof st !== 'object') return null;
  if (gid === 'aqua') {
    if (st.active === false) return null;
    return { score: toNum(st.score), kills: toNum(st.eats), combo: toNum(st.combo), fever: !!(st.frenzy && st.frenzy.active), t: toNum(st.t), lv: toNum(st.lv) };
  }
  if (gid === 'rush') {
    return { score: toNum(st.score), kills: toNum(st.kills), combo: 0, fever: !!(st.od && st.od.on), squad: toNum(st.squad), bestSquad: toNum(st.bestSquad), progress: toNum(st.progress) };
  }
  if (gid === 'survival') {
    return { score: toNum(st.kills), kills: toNum(st.kills), combo: 0, fever: !!(st.fever && st.fever.on), levelups: toNum(st.levelups), t: toNum(st.t), lv: toNum(st.lvl) };
  }
  if (gid === 'match3') {
    if (st.active === false) return null;
    return { score: toNum(st.score), kills: 0, combo: toNum(st.combo), chain: toNum(st.chain), fever: toNum(st.feverT) > 0, t: 0 };
  }
  if (gid === 'tileking') {
    if (st.active === false) return null;
    return { score: toNum(st.score), kills: 0, combo: toNum(st.combo), fever: toNum(st.feverT) > 0, timeLeft: toNum(st.time), trayFree: st.trayFree };
  }
  return null;
}

function registerHit(gid, snap, at) {
  try {
    if (GAME_IDS.indexOf(gid) < 0) return 0;
    var t = (at != null && isFinite(+at)) ? +at : nowMs();
    S.stats.hits++;
    var ses = S.session;
    if (!ses || ses.gid !== gid) { ses = S.session = newSession(gid); }
    ses.hits++;
    if (t - S.streakAt <= COMBO_WINDOW_MS) S.streak++; else S.streak = 1;
    S.streakAt = t;
    var comboView = Math.max(S.streak, snap ? toNum(snap.combo) : 0);
    if (comboView > ses.maxCombo) ses.maxCombo = comboView;
    var fever = !!(snap && snap.fever);
    var weight = VIG_BASE + Math.min(12, Math.max(0, S.streak - 1)) * VIG_STEP + (fever ? 0.10 : 0);
    pulse(fever ? 'aqua' : 'gold', { peak: weight, now: t });
    if (SFX_MILESTONES.indexOf(S.streak) >= 0) sfxCall('combo', [Math.min(8, S.streak)]);
    return comboView;
  } catch (e) { S.stats.errors++; return 0; }
}

function observe(gid, st, at) {
  try {
    if (!S.game || S.game !== gid) return false;
    var snap = extract(gid, st); if (!snap) return false;
    var t = (at != null && isFinite(+at)) ? +at : nowMs();
    if (S.lastObsGid === gid && (t - S.lastObsAt) < OBS_GAP_MS) return false;
    S.lastObsAt = t; S.lastObsGid = gid; S.lastSnap = snap;
    var ses = S.session;
    if (!ses || ses.gid !== gid) { ses = S.session = newSession(gid); }
    if (snap.kills > ses.kills) ses.kills = snap.kills;
    if (snap.score > ses.score) ses.score = snap.score;
    if (snap.t > ses.t) ses.t = snap.t;
    if (snap.bestSquad > ses.bestSquad) ses.bestSquad = snap.bestSquad;
    if (snap.squad > ses.bestSquad) ses.bestSquad = snap.squad;
    if (snap.levelups > ses.levelups) ses.levelups = snap.levelups;
    var prev = S.base;
    S.base = snap;
    if (snap.fever && !S.feverWas) {
      S.feverWas = true; ses.feverSeen = true; S.stats.feverPulses++;
      pulse('aqua', { peak: Math.max(0.30, VIG_BASE + 0.12), now: t });
      sfxCall('crit');
    } else if (!snap.fever) {
      S.feverWas = false;
    }
    if (!prev) return true;
    var gain = 0;
    if (snap.score > prev.score) gain += (snap.score - prev.score);
    if (snap.kills > prev.kills) gain += (snap.kills - prev.kills);
    if (gain > 0) registerHit(gid, snap, t);
    return true;
  } catch (e) { S.stats.errors++; return false; }
}

/* ---------------------------------------------------------------- 게임 세션 */
function startSession(gid, src) {
  try {
    if (GAME_IDS.indexOf(gid) < 0) return false;
    var t = nowMs();
    S.round++;
    S.game = gid;
    S.session = newSession(gid); S.session.startAt = t;
    S.base = null; S.lastSnap = null; S.lastObsAt = -1e9; S.lastObsGid = '';
    S.feverWas = false; S.streak = 0; S.streakAt = -1e9;
    S.vig.gold.peak = 0; S.vig.aqua.peak = 0; paintVig(t);
    S.stats.starts++;
    if (!S.dom) ensureDom();
    showMission(gid);
    return true;
  } catch (e) { S.stats.errors++; return false; }
}
function endSession() {
  hideMission();
  S.game = null; S.base = null; S.lastSnap = null; S.lastObsGid = '';
  return true;
}
function detectGameFromDom() {
  if (!hasDOM()) return null;
  var ap = doc.getElementById('arcadePlay');
  if (!ap) { if (S.game) endSession(); return null; }
  var showing = false;
  try { showing = !!(ap.classList && ap.classList.contains('show')); } catch (e) {}
  var gid = showing && ap.getAttribute ? ap.getAttribute('data-game') : null;
  if (gid && GAME_IDS.indexOf(gid) >= 0) {
    if (S.game !== gid) startSession(gid, 'dom');
    return gid;
  }
  if (S.game) endSession();
  return null;
}

/* ---------------------------------------------------------------- 4) 종료 직후 요약 칩 · NEW BEST */
function buildSummary(res, gid) {
  res = res || {};
  var ses = (S.session && S.session.gid === gid) ? S.session : null;
  var score = Math.round(toNum(res.score));
  var chips = [];
  if (gid === 'aqua' || gid === 'match3' || gid === 'tileking') {
    var combo = Math.max(Math.round(toNum(res.maxCombo)), ses ? ses.maxCombo : 0);
    if (combo >= 2) chips.push({ ico: 'combo', label: '최고 콤보', val: String(combo) });
  }
  if (gid === 'aqua') {
    var sec = toNum(res.survival) || (ses ? ses.t : 0);
    if (sec > 0) chips.push({ ico: 'time', label: '생존', val: fmtClock(sec) });
    if (score > 0) chips.push({ ico: 'score', label: '점수', val: fmtNum(score) });
  } else if (gid === 'survival') {
    var kills = Math.max(score, ses ? ses.kills : 0);
    if (kills > 0) chips.push({ ico: 'kills', label: '처치', val: fmtNum(kills) });
    var t2 = ses ? ses.t : 0;
    if (t2 > 0) chips.push({ ico: 'time', label: '생존', val: fmtClock(t2) });
    if (ses && ses.levelups > 0) chips.push({ ico: 'level', label: '레벨업', val: String(ses.levelups) });
  } else if (gid === 'rush') {
    var sq = ses ? ses.bestSquad : 0;
    if (sq > 0) chips.push({ ico: 'squad', label: '최고 분대', val: String(sq) });
    if (ses && ses.kills > 0) chips.push({ ico: 'kills', label: '처치', val: fmtNum(ses.kills) });
    if (score > 0) chips.push({ ico: 'score', label: '점수', val: fmtNum(score) });
  } else if (gid === 'match3' || gid === 'tileking') {
    if (score > 0) chips.push({ ico: 'score', label: '점수', val: fmtNum(score) });
  }
  return chips.slice(0, 3);
}

function decorateResult(card, res, gid) {
  try {
    res = res || {};
    if (!card || !doc || !doc.createElement) return null;
    gid = gid || res.gameId || '';
    var isBest = !!res.newRecord;
    if (card.querySelector) {
      var oldS = card.querySelector('.v163-jp-sum'); if (oldS && oldS.parentNode) oldS.parentNode.removeChild(oldS);
      var oldB = card.querySelector('.v163-jp-best'); if (oldB && oldB.parentNode) oldB.parentNode.removeChild(oldB);
    }
    var btns = card.querySelector ? card.querySelector('.res-btns') : null;
    var anchor = (btns && btns.parentNode === card) ? btns : null;
    if (isBest) {
      var b = doc.createElement('div'); b.className = 'v163-jp-best';
      b.innerHTML = '<span class="v163-jp-sumi" aria-hidden="true">' + ICON.best + '</span>' +
        '<b>NEW BEST!</b><span class="v163-jp-best-sub">최고 기록 갱신!</span>';
      if (anchor) card.insertBefore(b, anchor); else card.appendChild(b);
      S.stats.newBests++;
      sfxCall('bossKill');
    }
    var chips = buildSummary(res, gid);
    if (chips.length) {
      var sum = doc.createElement('div'); sum.className = 'v163-jp-sum';
      sum.setAttribute('role', 'group'); sum.setAttribute('aria-label', '한 판 요약');
      for (var i = 0; i < chips.length; i++) {
        var c = chips[i]; var it = doc.createElement('span'); it.className = 'v163-jp-sumitem';
        it.innerHTML = '<i class="v163-jp-sumi" aria-hidden="true">' + (ICON[c.ico] || '') + '</i>' +
          '<em>' + esc(c.label) + '</em><b>' + esc(c.val) + '</b>';
        sum.appendChild(it);
      }
      if (anchor) card.insertBefore(sum, anchor); else card.appendChild(sum);
      S.stats.summaries++;
    }
    if (isBest && btns && btns.querySelector) {
      var ag = btns.querySelector('[data-res-again]');
      if (ag && ag.classList) { try { ag.classList.add('v163-jp-again'); } catch (e) {} }
    }
    S.result.lastAt = nowMs(); S.result.lastGid = gid; S.result.count++;
    return { isBest: isBest, chips: chips.length };
  } catch (e) { S.stats.errors++; return null; }
}

function onResult(res, gidArg) {
  try {
    if (!res || typeof res !== 'object') return null;
    var gid = res.gameId || gidArg || (S.session && S.session.gid) || '';
    var host = hasDOM() ? doc.getElementById('arcadeResult') : null;
    if (!host || !host.querySelector) return null;
    var card = host.querySelector('.res-card');
    if (!card) return null;
    return decorateResult(card, res, gid);
  } catch (e) { S.stats.errors++; return null; }
}

/* ---------------------------------------------------------------- 5) 기존 모듈 무접촉 래핑 (멱등 · 원본 반환 보존) */
function wrapMethod(host, key, after, marker) {
  try {
    if (!host) return false;
    var orig = host[key];
    if (typeof orig !== 'function') return false;
    marker = marker || '__v163Jp';
    if (orig[marker]) return false;
    var w = function () {
      var res = orig.apply(this, arguments);
      try { after(res, arguments); } catch (e) { S.stats.errors++; }
      return res;
    };
    try { Object.defineProperty(w, marker, { value: orig, configurable: true, writable: true }); }
    catch (e2) { try { w[marker] = orig; } catch (e3) {} }
    host[key] = w;
    S.wraps.push({ host: host, key: key, orig: orig, wrapped: w });
    S.stats.wraps++;
    return true;
  } catch (e) { S.stats.errors++; return false; }
}

/* 결과 정산 훅 — 아쿠아·매치3·타일 트리오는 newRecord 를 직접 세팅하지 않으므로,
   원본 호출 직전 bestScore 를 보관해 NEW BEST 를 5겜 공통으로 판정한다. */
function wrapArcadeResult() {
  try {
    var D = cplD(); var orig = D.arcadeResult;
    if (typeof orig !== 'function' || orig.__v163JpResult) return false;
    var w = function (gameId, resArg) {
      var prev = -1;
      try {
        var ag = (D.game && D.game.arcade && D.game.arcade.games) ? D.game.arcade.games[gameId] : null;
        if (ag && GAME_IDS.indexOf(gameId) >= 0) prev = toNum(ag.bestScore);
      } catch (e) {}
      var out = orig.apply(this, arguments);
      try {
        if (out && prev >= 0 && GAME_IDS.indexOf(gameId) >= 0) {
          var sc = Math.round(toNum(out.score != null ? out.score : (resArg && resArg.score)));
          var best = Math.max(prev, sc);
          var explicit = (resArg && typeof resArg.newRecord === 'boolean') ? resArg.newRecord : null;
          var flag;
          if (explicit != null) flag = explicit;
          else flag = (sc > 0 && sc > prev);
          if (out.newRecord == null) {
            out.newRecord = flag;
            if (out.bestScore == null) out.bestScore = (flag && resArg && resArg.bestScore != null) ? Math.round(toNum(resArg.bestScore)) : best;
          }
          if (resArg && resArg.newRecord == null && flag) { resArg.newRecord = true; resArg.bestScore = best; }
        }
      } catch (e2) {}
      return out;
    };
    try { Object.defineProperty(w, '__v163JpResult', { value: orig, configurable: true, writable: true }); }
    catch (e3) { try { w.__v163JpResult = orig; } catch (e4) {} }
    D.arcadeResult = w;
    S.wraps.push({ host: D, key: 'arcadeResult', orig: orig, wrapped: w });
    S.stats.wraps++;
    return true;
  } catch (e) { S.stats.errors++; return false; }
}

function attachHooks() {
  var W = getW(); var D = cplD();
  var any = false;
  any = wrapArcadeResult() || any;
  any = wrapMethod(W, 'aquaState', function (r) { try { observe('aqua', r); } catch (e) {} }) || any;
  any = wrapMethod(W, 'arcadeHud', function (r) {
    try { if (r && r.rush) observe('rush', r.rush); if (r && r.survival) observe('survival', r.survival); } catch (e) {}
  }) || any;
  any = wrapMethod(W, 'match3Hud', function (r) { try { observe('match3', r); } catch (e) {} }) || any;
  any = wrapMethod(W, 'match3State', function (r) { try { observe('match3', r); } catch (e) {} }) || any;
  any = wrapMethod(W, 'tileState', function (r) { try { observe('tileking', r); } catch (e) {} }) || any;
  var A = D.UI && D.UI.arcade;
  if (A) {
    any = wrapMethod(A, 'showGameUI', function (res, args) {
      try {
        var gid = args && args[0];
        if (gid && GAME_IDS.indexOf(gid) >= 0) startSession(gid, 'showGameUI');
        else if (S.game) endSession();
      } catch (e) {}
    }, '__v163JpUi') || any;
    any = wrapMethod(A, 'showResult', function (res, args) {
      try { onResult(args && args[0], args && args[1]); } catch (e) {}
    }, '__v163JpUi') || any;
  }
  if (any) S.hooks = true;
  return any;
}

function unhook() {
  for (var i = S.wraps.length - 1; i >= 0; i--) {
    try { S.wraps[i].host[S.wraps[i].key] = S.wraps[i].orig; } catch (e) {}
  }
  S.wraps.length = 0;
  S.hooks = false;
  return true;
}

/* ---------------------------------------------------------------- 6) 기하 — 겹침 0 검증용 순수 계산 */
function missionRect(vw, vh, safeTop) {
  vw = +vw || 390; vh = +vh || 844; safeTop = Math.max(0, +safeTop || 0);
  var w = Math.min(vw - 20, 344);
  var h = 34;
  var left = Math.round((vw - w) / 2);
  var top = Math.round(safeTop + MISSION_TOP);
  return { left: left, top: top, width: w, height: h, right: left + w, bottom: top + h };
}
function hudReservedRect(vw, safeTop) {
  vw = +vw || 390; safeTop = Math.max(0, +safeTop || 0);
  return { left: 0, top: safeTop, width: vw, height: HUD_STACK_BOTTOM, right: vw, bottom: safeTop + HUD_STACK_BOTTOM };
}
function overlapArea(a, b) {
  if (!a || !b) return 0;
  var ow = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  var oh = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return (ow > 0 && oh > 0) ? +(ow * oh).toFixed(1) : 0;
}

/* ---------------------------------------------------------------- 7) tick · boot · shutdown */
function fallbackRead(gid, t) {
  try {
    var W = getW();
    if (gid === 'aqua' && typeof W.aquaState === 'function') {
      var a = W.aquaState(); if (!W.aquaState.__v163Jp) observe('aqua', a, t);
    } else if ((gid === 'rush' || gid === 'survival') && typeof W.arcadeHud === 'function') {
      var h = W.arcadeHud(); if (h && h[gid] && !W.arcadeHud.__v163Jp) observe(gid, h[gid], t);
    } else if (gid === 'match3') {
      var m = (typeof W.match3Hud === 'function') ? W.match3Hud() : (typeof W.match3State === 'function' ? W.match3State() : null);
      if (m && !(W.match3Hud && W.match3Hud.__v163Jp) && !(W.match3State && W.match3State.__v163Jp)) observe('match3', m, t);
    } else if (gid === 'tileking' && typeof W.tileState === 'function') {
      var tk = W.tileState(); if (!W.tileState.__v163Jp) observe('tileking', tk, t);
    }
  } catch (e) { S.stats.errors++; }
}

function tick(tArg) {
  try {
    var t = (tArg != null && isFinite(+tArg)) ? +tArg : nowMs();
    /* 늦게 정의되는 래퍼(로드 순서 변동) 대비 — 1초마다 멱등 재부착 시도 */
    S._hookTick = (S._hookTick || 0) + 1;
    if (S._hookTick % 10 === 0 && S.booted) { try { attachHooks(); } catch (e0) {} }
    try { detectGameFromDom(); } catch (e) { S.stats.errors++; }
    if (S.mission.on && t >= S.mission.until) hideMission();
    paintVig(t);
    resetHit(t);
    var resultOpen = false;
    try { var rEl = hasDOM() ? doc.getElementById('arcadeResult') : null; resultOpen = !!(rEl && rEl.classList && rEl.classList.contains('show')); } catch (e2) {}
    if (!resultOpen && S.game && GAME_IDS.indexOf(S.game) >= 0 && (t - S.lastObsAt) > STALE_MS) fallbackRead(S.game, t);
  } catch (e) { S.stats.errors++; }
  return api;
}

function boot(opts) {
  if (S.booted || !doc) return api;
  opts = opts || {};
  installCss(doc);
  ensureDom();
  attachHooks();
  S.booted = true;
  try { detectGameFromDom(); } catch (e) {}
  if (!opts.noTimer) {
    try { if (!S.timer && typeof root.setInterval === 'function') S.timer = root.setInterval(function () { tick(); }, TICK_MS); } catch (e2) {}
  }
  return api;
}

function shutdown() {
  if (S.timer) { try { root.clearInterval(S.timer); } catch (e) {} S.timer = null; }
  hideMission();
  unhook();
  S.booted = false;
  return true;
}

function reset() {
  S.streak = 0; S.streakAt = -1e9; S.feverWas = false;
  S.base = null; S.lastSnap = null; S.lastObsAt = -1e9; S.lastObsGid = '';
  S.vig.gold.peak = 0; S.vig.aqua.peak = 0; S.vig.gold.at = -1e9; S.vig.aqua.at = -1e9;
  S.hit.on = false; S.hit.until = 0; S.hit.offAt = 0; S.hit.n = 0;
  S.session = newSession(S.game || '');
  paintVig(0); resetHit(1e15);
  return true;
}

function stateSnap() {
  var ses = S.session;
  return {
    version: VERSION, name: NAME, booted: S.booted, game: S.game, round: S.round,
    session: { gid: ses.gid, hits: ses.hits, maxCombo: ses.maxCombo, kills: ses.kills, t: round3(ses.t), bestSquad: ses.bestSquad, levelups: ses.levelups, score: ses.score },
    streak: S.streak,
    vig: { gold: round3(S.vig.gold.peak), aqua: round3(S.vig.aqua.peak) },
    hit: { on: S.hit.on, n: S.hit.n },
    mission: { gid: S.mission.gid, on: S.mission.on, until: S.mission.until, count: S.mission.count },
    result: { count: S.result.count, lastGid: S.result.lastGid },
    stats: copyObj(S.stats)
  };
}
function statsSnap() { return copyObj(S.stats); }

var api = {
  version: VERSION, name: NAME,
  STYLE_ID: STYLE_ID, CSS_HREF: CSS_HREF,
  GAME_IDS: GAME_IDS.slice(), MISSIONS: MISSIONS, ICON: ICON,
  MISSION_MS: MISSION_MS, TICK_MS: TICK_MS, COMBO_WINDOW_MS: COMBO_WINDOW_MS, PULSE_MS: PULSE_MS, HIT_MS: HIT_MS, HIT_SCALE: HIT_SCALE,
  VIG_BASE: VIG_BASE, VIG_STEP: VIG_STEP, VIG_MAX: VIG_MAX, SFX_MILESTONES: SFX_MILESTONES.slice(),
  HUD_STACK_BOTTOM: HUD_STACK_BOTTOM, MISSION_TOP: MISSION_TOP,
  installCss: installCss, ensureDom: ensureDom,
  missionFor: missionFor, showMission: showMission, hideMission: hideMission,
  pulse: pulse, registerHit: registerHit, observe: observe, extract: extract,
  startSession: startSession, endSession: endSession, detectGameFromDom: detectGameFromDom,
  buildSummary: buildSummary, decorateResult: decorateResult, onResult: onResult,
  attachHooks: attachHooks, unhook: unhook,
  missionRect: missionRect, hudReservedRect: hudReservedRect, overlapArea: overlapArea,
  tick: tick, boot: boot, shutdown: shutdown, reset: reset,
  state: stateSnap, stats: statsSnap,
  isReducedMotion: isReducedMotion,
  _setClock: function (fn) { _clock = (typeof fn === 'function') ? fn : null; return !!_clock; },
  _state: S
};

try {
  if (root) {
    root.JuicePack = api;
    var D = cplD();
    D.JuicePack = api; D.V163JuicePack = api;
    if (doc && !root.__CPL_V163_NO_AUTOBOOT) {
      if (doc.readyState === 'loading' && typeof root.addEventListener === 'function') {
        root.addEventListener('DOMContentLoaded', function () { try { boot(); } catch (e) {} });
      } else boot();
    }
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : this);

;
