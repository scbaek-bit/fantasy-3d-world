/* 🐾 큐브 펫 랜드 ?v=149 — 실제 3D GLB 무기·보조 장착 (12클래스 × w0/w1/w2/s0/s1 = 60슬롯 · GLB 60/60 · 프로시저럴 0)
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
var V = '?v=149', BASE = 'assets/models/weapons/', ICON_BASE = 'assets/icons/weapons3d/128/';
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
