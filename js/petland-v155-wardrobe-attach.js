/* ⚔️🛡️🎒 팡팡 펫 월드 v155 병렬 3 — Wardrobe 실제 3D 모험가 무기·방패·액세서리 실시간 부착 (독립 모듈 · 기존 파일 무접촉)
   ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
   v155 병렬 2 감사 근거:
     · 히어로 그룹: D.W.field.hero.group (makeClassHero) · 손뼈: handslotr(오른손 무기) / handslotl(왼손 방패)
     · 기존 절차 무기·방패: 손뼈 자식 `held_prop` 홀더 (+ V134W `held_prop_v134w/l` · 네이티브 리그 내장 무기/방패 메시)
     · KayKitCatalog.loadModel(item) 가 Wardrobe 아이템({slot,id,file,path,…})을 카탈로그 항목으로 해석해 캐시 공유 로드
   동작:
     1) `cpl:wardrobe` 이벤트 구독 (+ addEventListener 없으면 Wardrobe.subscribe 폴백)
     2) D.W.buildFieldScene · D.W.refreshFieldHero · D.load 래핑 → 씬 재구축 · 새로고침 · 직업 변경 시 저장된 장착 자동 재부착
     3) 슬롯별 부착:
          weapon    → handslotr  (KayKit 네이티브 1H_Sword/2H_Sword 정착 변환: t(0,0.0333,0) · Ry(π))
          shield    → handslotl  (KayKit 네이티브 Round_Shield 정착 변환: t(0,0.0170,0.1559) · 무회전)
          accessory → 몸통/등/머리 뼈 (chest/spine/back/head, 없으면 hero root 폴백) + 아이템별 오프셋
        · 무기·방패 장착 중에는 그 손의 기존 무기/방패 노드(held_prop·held_prop_v134*·내장 메시)를 숨기고,
          해제·교체 시 원래 visible 상태를 그대로 복원한다. (장식 슬롯은 기존 노드를 건드리지 않는다)
     4) Box3 자동 정규화 — 로드한 GLTF 원본 바운딩 maxDim = 슬롯/아이템별 목표 월드 크기(m),
        그립 비율 지점을 원점으로 피벗 정렬. 뼈 월드 스케일 역수 홀더로 월드 미터 스케일 보정.
     5) 메모리 — 인스턴스마다 지오메트리·재질을 clone 하고 해제/교체/재구축 시 dispose.
        공유 캐시(gltf.scene)는 절대 변조·dispose 하지 않는다.
     6) latest-wins 토큰 — 슬롯별 요청 토큰으로 급속 교체·재구축 중 늦게 도착한 로드는 버린다(중복 부착 0).
     7) plaza / forest / medieval / city 테마 전환(cpl:world · KayKitWorlds)과 무관 — 히어로 뼈만 다룬다.
   공개 API — window.WardrobeAttach (별칭 CPL.WardrobeAttach · CPL.V155WardrobeAttach)
     version · name · SLOTS · stats · TARGET_SIZE · GRIP
     applySlot(slot,id) (별칭 attachSlot) · detachSlot(slot) · detachAll() · syncNow() (별칭 syncFromWardrobe·reattach)
     hookBuild() · hookRefreshHero() · hookLoad() · bindEvents() · boot()
     inspect() · getAttachment(slot) · sizeFor(item,slot) · gripFor(item,slot) · resolveHero()
   ───────────────────────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var D = root.CPL = root.CPL || {};
var VERSION = 155;
var NAME = 'WardrobeAttach';
var HOLDER_PREFIX = 'v155wa_';
var PACK_PREFIX = 'assets/models/kaykit/';
var SLOTS = ['weapon', 'shield', 'accessory'];

/* ================================================================ 0) 정규화 목표 크기(m) · 그립 비율
   KayKit Adventurers 원본 비율(네이티브 단위 × 히어로 스케일 ≈ 0.62)을 유지한 월드 미터 값.
   카탈로그에만 있는 미지 아이템은 슬롯 기본값으로 폴백한다. */
var TARGET_SIZE = {
  /* 무기 12 */
  sword_1handed: 1.10, sword_2handed: 1.47, sword_2handed_color: 1.47,
  axe_1handed: 0.78, axe_2handed: 1.07, dagger: 0.75,
  crossbow_1handed: 0.76, crossbow_2handed: 0.89,
  staff: 1.33, wand: 0.60, arrow: 0.47, arrow_bundle: 0.45,
  /* 방패 9 */
  shield_badge: 0.63, shield_badge_color: 0.63,
  shield_round: 0.55, shield_round_barbarian: 0.55, shield_round_color: 0.55,
  shield_spikes: 0.64, shield_spikes_color: 0.64,
  shield_square: 0.74, shield_square_color: 0.74,
  /* 액세서리 6 */
  quiver: 0.58, spellbook_closed: 0.35, spellbook_open: 0.51,
  smokebomb: 0.26, mug_empty: 0.33, mug_full: 0.34
};
var SLOT_DEFAULT_SIZE = { weapon: 1.00, shield: 0.62, accessory: 0.40 };
var SLOT_DEFAULT_GRIP = { weapon: 0.20, shield: 0.50, accessory: 0.50 };
var GRIP = {
  sword_1handed: 0.13, sword_2handed: 0.13, sword_2handed_color: 0.13,
  axe_1handed: 0.22, axe_2handed: 0.22, dagger: 0.17,
  crossbow_1handed: 0.50, crossbow_2handed: 0.50,
  staff: 0.22, wand: 0.26, arrow: 0.50, arrow_bundle: 0.50
};

/* 손뼈 부착 정착 변환 — KayKit 네이티브 리그(knight.glb)의 1H_Sword · Round_Shield 노드 값 그대로 */
var HAND_ATTACH = {
  weapon: { names: ['handslotr', 'handslot.r', 'handr', 'hand.r'], pos: [0, 0.0333, 0], rot: [0, Math.PI, 0], fallbackPos: [0.32, 0.68, 0.16], propKey: 'prop' },
  shield: { names: ['handslotl', 'handslot.l', 'handl', 'hand.l'], pos: [0, 0.0170, 0.1559], rot: [0, 0, 0], fallbackPos: [-0.32, 0.68, 0.16], propKey: 'shieldProp' }
};
/* 액세서리 — 몸통/등/머리 뼈 + 월드 미터 오프셋(뼈 로컬 = 오프셋 / 뼈 월드 스케일) */
var ACC_ATTACH = {
  quiver:           { bones: ['chest', 'spine', 'back'], pos: [0, 0.08, -0.22], rot: [0, Math.PI, 0] },
  spellbook_closed: { bones: ['spine', 'chest'],        pos: [0.17, -0.02, 0.04], rot: [0, 0, 0] },
  spellbook_open:   { bones: ['spine', 'chest'],        pos: [0.17, -0.02, 0.04], rot: [0, 0, 0] },
  smokebomb:        { bones: ['spine', 'chest'],        pos: [0.16, -0.08, 0.02], rot: [0, 0, 0] },
  mug_empty:        { bones: ['spine', 'chest'],        pos: [-0.18, -0.04, 0.02], rot: [0, 0, 0] },
  mug_full:         { bones: ['spine', 'chest'],        pos: [-0.18, -0.04, 0.02], rot: [0, 0, 0] },
  _default:         { bones: ['chest', 'spine', 'back', 'head'], pos: [0, -0.02, -0.20], rot: [0, 0, 0] }
};
var FALLBACK_ROOT_POS = { weapon: [0.32, 0.68, 0.16], shield: [-0.32, 0.68, 0.16], accessory: [0.18, 0.92, -0.15] };
var FALLBACK_ROOT_ROT = { weapon: [0, Math.PI, 0], shield: [0, 0, 0], accessory: [0, 0, 0] };

var stats = {
  boots: 0, events: 0, hooks: 0, rebuilds: 0, refreshes: 0, loads: 0, fallbackLoads: 0, loadFails: 0,
  attaches: 0, detaches: 0, superseded: 0, staleHero: 0, hiddenNodes: 0, restored: 0, disposedGeos: 0,
  disposedMats: 0, pending: 0, errors: 0, subscribes: 0
};
var _state = { weapon: null, shield: null, accessory: null };
var _token = { weapon: 0, shield: 0, accessory: 0 };
var _bound = false, _booted = false, _subscribed = false, _unsub = null;
var _lastEventKey = '', _lastEventAt = 0;

function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
function isSlot(s) { return s === 'weapon' || s === 'shield' || s === 'accessory'; }
function copyStats() { var o = {}; for (var k in stats) if (own(stats, k)) o[k] = stats[k]; return o; }
function three() { return root.THREE || null; }
function ward() { return (root.Wardrobe || D.Wardrobe || D.V153Wardrobe || null); }

/* ================================================================ 1) 히어로 · 뼈 탐색 */
function resolveHero() {
  var W = D.W;
  var h = null;
  try { h = (W && W.field && W.field.hero) || null; } catch (e) { h = null; }
  if (!h) return null;
  if (!h.group && !h.model) return null;
  return h;
}
function modelOf(hero) { return hero ? (hero.model || null) : null; }
function findBone(hero, names) {
  if (!hero || !names) return null;
  var m = modelOf(hero);
  var i, o;
  if (m && typeof m.getObjectByName === 'function') {
    for (i = 0; i < names.length; i++) {
      try { o = m.getObjectByName(names[i]); } catch (e) { o = null; }
      if (o) return o;
    }
  }
  /* 모델 탐색 실패 시 hero API 직접 참조 폴백 */
  if (names[0] === 'handslotr' || names[0] === 'handslot.r') return hero.boneR || hero.boneRight || null;
  if (names[0] === 'handslotl' || names[0] === 'handslot.l') return hero.boneL || hero.boneLeft || null;
  return null;
}
function worldScaleOf(obj) {
  var T = three();
  if (!obj) return 1;
  try {
    if (typeof obj.getWorldScale === 'function' && T && typeof T.Vector3 === 'function') {
      var v = new T.Vector3();
      obj.getWorldScale(v);
      var s = Math.max(Math.abs(v.x) || 0, Math.abs(v.y) || 0, Math.abs(v.z) || 0);
      if (isFinite(s) && s > 0.0001) return s;
    }
    if (obj.matrixWorld && typeof obj.matrixWorld.getMaxScaleOnAxis === 'function') {
      var s2 = obj.matrixWorld.getMaxScaleOnAxis();
      if (isFinite(s2) && s2 > 0.0001) return s2;
    }
  } catch (e) {}
  return 1;
}

/* ================================================================ 2) 크기 · 그립 설정 */
function sizeFor(item, slot) {
  var id = (item && item.id != null) ? String(item.id) : '';
  if (id && own(TARGET_SIZE, id)) return TARGET_SIZE[id];
  var s = slot || (item && item.slot);
  return own(SLOT_DEFAULT_SIZE, s) ? SLOT_DEFAULT_SIZE[s] : 1.0;
}
function gripFor(item, slot) {
  var id = (item && item.id != null) ? String(item.id) : '';
  if (id && own(GRIP, id)) return GRIP[id];
  var s = slot || (item && item.slot);
  return own(SLOT_DEFAULT_GRIP, s) ? SLOT_DEFAULT_GRIP[s] : 0.5;
}

/* ================================================================ 3) 인스턴스 구성 — clone · Box3 정규화 · dispose 소유권 */
function buildInstance(T, gltf, item, slot) {
  var src = gltf && (gltf.scene || gltf);
  if (!src || typeof src.clone !== 'function') return null;
  var root = src.clone(true);
  var ownedGeos = [], ownedMats = [];
  try {
    root.traverse(function (o) {
      if (!o || !(o.isMesh || o.isSkinnedMesh)) return;
      o.frustumCulled = false;
      o.castShadow = true;
      o.receiveShadow = true;
      if (o.geometry && typeof o.geometry.clone === 'function') {
        try { o.geometry = o.geometry.clone(); ownedGeos.push(o.geometry); } catch (e) {}
      }
      if (o.material) {
        if (Array.isArray(o.material)) {
          var arr = [];
          for (var i = 0; i < o.material.length; i++) {
            var m = o.material[i];
            if (m && typeof m.clone === 'function') { var cm = m.clone(); ownedMats.push(cm); arr.push(cm); }
            else arr.push(m);
          }
          o.material = arr;
        } else if (typeof o.material.clone === 'function') {
          var c1 = o.material.clone(); ownedMats.push(c1); o.material = c1;
        }
      }
    });
  } catch (e) {
    stats.errors++;
  }
  var box = null, size = null, ctr = null;
  try {
    if (typeof root.updateMatrixWorld === 'function') root.updateMatrixWorld(true);
    box = new T.Box3().setFromObject(root);
    size = box.getSize(new T.Vector3());
    ctr = box.getCenter(new T.Vector3());
  } catch (e2) { box = null; }
  var md = 1, k = 1, pivotX = 0, pivotY = 0, pivotZ = 0;
  var target = sizeFor(item, slot), grip = gripFor(item, slot);
  if (box && size && ctr && md > 0) {
    var empty = (typeof box.isEmpty === 'function') ? box.isEmpty() : false;
    if (!empty && isFinite(size.x) && isFinite(size.y) && isFinite(size.z)) {
      md = Math.max(size.x, size.y, size.z) || 1;
      k = target / md;
      pivotX = ctr.x; pivotZ = ctr.z;
      pivotY = box.min.y + size.y * grip;
    } else {
      md = 1; k = 1; pivotX = 0; pivotY = 0; pivotZ = 0;
    }
  }
  try {
    if (root.scale && typeof root.scale.setScalar === 'function') root.scale.setScalar(k);
    if (root.position && typeof root.position.set === 'function') root.position.set(-pivotX * k, -pivotY * k, -pivotZ * k);
  } catch (e3) {}
  var inst = null;
  try { inst = new T.Group(); } catch (e4) { inst = root; }
  inst.name = 'v155wa_inst_' + (slot || '') + '_' + ((item && item.id) || '');
  inst.userData = { v155wa: true, slot: slot, id: (item && item.id) || null, target: target, grip: grip, nativeMax: md, scale: k };
  if (inst !== root) inst.add(root);
  return {
    inst: inst, ownedGeos: ownedGeos, ownedMats: ownedMats,
    scale: k, nativeMax: md, target: target,
    nativeSize: size ? { x: size.x, y: size.y, z: size.z } : null
  };
}

function disposeRecord(rec) {
  if (!rec) return 0;
  var n = 0, i;
  try {
    if (rec.ownedGeos) {
      for (i = 0; i < rec.ownedGeos.length; i++) {
        try { if (rec.ownedGeos[i] && typeof rec.ownedGeos[i].dispose === 'function') { rec.ownedGeos[i].dispose(); stats.disposedGeos++; n++; } } catch (e) {}
      }
    }
    if (rec.ownedMats) {
      for (i = 0; i < rec.ownedMats.length; i++) {
        try { if (rec.ownedMats[i] && typeof rec.ownedMats[i].dispose === 'function') { rec.ownedMats[i].dispose(); stats.disposedMats++; n++; } } catch (e) {}
      }
    }
  } catch (e) {}
  rec.ownedGeos = []; rec.ownedMats = [];
  return n;
}

/* ================================================================ 4) 기존 무기/방패 숨김 · 복원 */
function hideExisting(bone) {
  var hidden = [];
  if (!bone || !bone.children) return hidden;
  var kids = bone.children.slice();
  for (var i = 0; i < kids.length; i++) {
    var ch = kids[i];
    if (!ch) continue;
    if (ch.userData && ch.userData.v155wa) continue;
    var prev = (ch.visible !== false);
    hidden.push({ node: ch, prev: prev, name: ch.name || ch.type || '' });
    try { ch.visible = false; } catch (e) {}
    stats.hiddenNodes++;
  }
  return hidden;
}
function hideHeroProp(hero, slot) {
  var hidden = [];
  if (!hero) return hidden;
  var cfg = HAND_ATTACH[slot];
  var node = cfg ? hero[cfg.propKey] : null;
  if (node && !(node.userData && node.userData.v155wa)) {
    var prev = (node.visible !== false);
    hidden.push({ node: node, prev: prev, name: node.name || node.type || cfg.propKey });
    try { node.visible = false; } catch (e) {}
    stats.hiddenNodes++;
  }
  return hidden;
}
function restoreHidden(rec) {
  if (!rec || !rec.hidden || !rec.hidden.length) return 0;
  var n = 0;
  for (var i = 0; i < rec.hidden.length; i++) {
    var h = rec.hidden[i];
    if (!h || !h.node) continue;
    try { h.node.visible = !!h.prev; n++; stats.restored++; } catch (e) {}
  }
  return n;
}

/* ================================================================ 5) 부착 대상 결정 */
function resolveTarget(T, hero, slot, item) {
  var id = (item && item.id != null) ? String(item.id) : '';
  var root = hero.group || hero.model || null;
  if (slot === 'weapon' || slot === 'shield') {
    var cfg = HAND_ATTACH[slot];
    var bone = findBone(hero, cfg.names);
    if (bone) {
      return { bone: bone, boneName: bone.name || cfg.names[0], pos: cfg.pos.slice(), posUnit: 'bone', rot: cfg.rot.slice(), root: root };
    }
    return {
      bone: null, boneName: 'root', root: root,
      pos: FALLBACK_ROOT_POS[slot].slice(), posUnit: 'root', rot: FALLBACK_ROOT_ROT[slot].slice()
    };
  }
  /* accessory — 몸통/등/머리 뼈 → 없으면 hero root */
  var spec = (id && own(ACC_ATTACH, id)) ? ACC_ATTACH[id] : ACC_ATTACH._default;
  for (var i = 0; i < spec.bones.length; i++) {
    var bn = spec.bones[i];
    var b = findBone(hero, [bn]);
    if (b) return { bone: b, boneName: b.name || bn, pos: spec.pos.slice(), posUnit: 'meter', rot: spec.rot.slice(), root: root };
  }
  return {
    bone: null, boneName: 'root', root: root,
    pos: FALLBACK_ROOT_POS.accessory.slice(), posUnit: 'root', rot: FALLBACK_ROOT_ROT.accessory.slice()
  };
}

/* ================================================================ 6) 모델 로드 — KayKitCatalog 캐시 우선 · 자체 GLTFLoader 폴백 */
function loadItemModel(item, cb) {
  var KC = root.KayKitCatalog;
  if (KC && typeof KC.loadModel === 'function') {
    try {
      var p = KC.loadModel(item);
      if (p && typeof p.then === 'function') {
        stats.loads++;
        p.then(function (g) { cb(null, g); }, function (e) { cb(e || new Error('wardrobe load failed')); });
        return 'catalog';
      }
    } catch (e1) { /* 폴백 로더로 */ }
  }
  try {
    var T = three();
    if (!T || typeof T.GLTFLoader !== 'function' || !item || !item.file) {
      cb(new Error('no loader'));
      return 'none';
    }
    var url = item.path || (PACK_PREFIX + item.file);
    stats.loads++; stats.fallbackLoads++;
    new T.GLTFLoader().load(url, function (g) { cb(null, g); }, undefined, function (err) { cb(err || new Error('load failed ' + url)); });
    return 'gltf';
  } catch (e2) { cb(e2 || new Error('load threw')); return 'none'; }
}

/* ================================================================ 7) 부착 / 해제 */
function detachSlot(slot, opts) {
  opts = opts || {};
  if (!isSlot(slot)) return false;
  if (!opts.keepToken) _token[slot] = (_token[slot] || 0) + 1;
  var rec = _state[slot];
  if (!rec) return false;
  _state[slot] = null;
  try { if (rec.holder && rec.holder.parent && typeof rec.holder.parent.remove === 'function') rec.holder.parent.remove(rec.holder); } catch (e) {}
  disposeRecord(rec);
  restoreHidden(rec);
  rec.holder = null; rec.inst = null; rec.bone = null; rec.parentRef = null; rec.hidden = [];
  stats.detaches++;
  return true;
}
function detachAll() {
  var n = 0;
  for (var i = 0; i < SLOTS.length; i++) if (detachSlot(SLOTS[i])) n++;
  return n;
}

function applySlot(slot, id) {
  if (!isSlot(slot)) return { ok: false, reason: 'unknown-slot', slot: slot };
  var key = (id === null || id === undefined || id === '') ? null : String(id);
  var token = ++_token[slot];
  detachSlot(slot, { keepToken: true });
  if (!key) return { ok: true, action: 'detach', slot: slot };
  var hero = resolveHero();
  if (!hero) { stats.pending++; return { ok: false, reason: 'no-hero', slot: slot, id: key }; }
  var Wd = ward();
  var item = null;
  try { if (Wd && typeof Wd.getItem === 'function') item = Wd.getItem(slot, key); } catch (e) { item = null; }
  if (!item) {
    item = { slot: slot, id: key, file: 'adventurers/' + key + '.gltf', path: PACK_PREFIX + 'adventurers/' + key + '.gltf' };
  }
  if (!item.slot) item.slot = slot;
  var src = loadItemModel(item, function (err, gltf) {
    if (_token[slot] !== token) { stats.superseded++; return; }
    var heroNow = resolveHero();
    if (!heroNow || heroNow !== hero) { stats.superseded++; stats.staleHero++; return; }
    if (err || !gltf) { stats.loadFails++; return; }
    attachModel(slot, key, item, heroNow, gltf, token);
  });
  return { ok: true, action: 'loading', slot: slot, id: key, source: src };
}

function attachModel(slot, id, item, hero, gltf, token) {
  var T = three();
  if (!T) { stats.errors++; return false; }
  var built = buildInstance(T, gltf, item, slot);
  if (!built || !built.inst) { stats.errors++; return false; }
  var target = resolveTarget(T, hero, slot, item);
  var holder = null;
  try { holder = new T.Group(); } catch (e) { disposeRecord({ ownedGeos: built.ownedGeos, ownedMats: built.ownedMats }); stats.errors++; return false; }
  holder.name = HOLDER_PREFIX + slot + '_' + id;
  holder.userData = { v155wa: true, slot: slot, id: id };
  var hidden = [];
  var parentRef = null, boneName = target.boneName, fallback = false;
  try {
    if (target.bone) {
      var ws = worldScaleOf(target.bone);
      holder.scale.setScalar(1 / Math.max(0.0001, ws));
      if (target.posUnit === 'meter') holder.position.set(target.pos[0] / ws, target.pos[1] / ws, target.pos[2] / ws);
      else holder.position.set(target.pos[0], target.pos[1], target.pos[2]);
      holder.rotation.set(target.rot[0], target.rot[1], target.rot[2]);
      target.bone.add(holder);
      parentRef = target.bone;
      if (slot === 'weapon' || slot === 'shield') hidden = hideExisting(target.bone);
    } else {
      fallback = true;
      var rootObj = target.root;
      if (!rootObj) { disposeRecord({ ownedGeos: built.ownedGeos, ownedMats: built.ownedMats }); stats.errors++; return false; }
      holder.scale.setScalar(1);
      if (target.posUnit === 'root') holder.position.set(target.pos[0], target.pos[1], target.pos[2]);
      else holder.position.set(target.pos[0], target.pos[1], target.pos[2]);
      holder.rotation.set(target.rot[0], target.rot[1], target.rot[2]);
      rootObj.add(holder);
      parentRef = rootObj;
      if (slot === 'weapon' || slot === 'shield') hidden = hideHeroProp(hero, slot);
    }
    holder.add(built.inst);
  } catch (e2) {
    try { if (holder.parent) holder.parent.remove(holder); } catch (e3) {}
    disposeRecord({ ownedGeos: built.ownedGeos, ownedMats: built.ownedMats });
    stats.errors++;
    return false;
  }
  _state[slot] = {
    slot: slot, id: id, item: item, hero: hero, holder: holder, inst: built.inst,
    bone: target.bone || null, boneName: boneName, parentRef: parentRef, fallback: fallback,
    hidden: hidden, ownedGeos: built.ownedGeos, ownedMats: built.ownedMats,
    scale: built.scale, target: built.target, token: token, at: Date.now()
  };
  stats.attaches++;
  return true;
}

/* ================================================================ 8) 저장 장착 상태 동기화 */
function equippedFromWardrobe() {
  var Wd = ward();
  var eq = { weapon: null, shield: null, accessory: null };
  if (Wd && typeof Wd.getEquipped === 'function') {
    try { var g = Wd.getEquipped(); if (g) eq = g; } catch (e) {}
  } else {
    try {
      var g2 = D.game && D.game.wardrobe;
      if (g2) eq = g2;
    } catch (e2) {}
  }
  return {
    weapon: (typeof eq.weapon === 'string' && eq.weapon) ? eq.weapon : null,
    shield: (typeof eq.shield === 'string' && eq.shield) ? eq.shield : null,
    accessory: (typeof eq.accessory === 'string' && eq.accessory) ? eq.accessory : null
  };
}
function isAlive(rec, hero) {
  if (!rec || !rec.holder) return false;
  if (rec.hero !== hero) return false;
  if (rec.holder.parent !== rec.parentRef) return false;
  return true;
}
function syncNow() {
  var hero = resolveHero();
  var eq = equippedFromWardrobe();
  var out = { hero: !!hero, applied: [], detached: [], kept: [] };
  for (var i = 0; i < SLOTS.length; i++) {
    var slot = SLOTS[i];
    var want = eq[slot];
    var cur = _state[slot];
    if (!want) {
      if (cur) { detachSlot(slot); out.detached.push(slot); }
      continue;
    }
    if (cur && cur.id === want && isAlive(cur, hero)) { out.kept.push(slot); continue; }
    if (cur) out.detached.push(slot);
    var r = applySlot(slot, want);
    out.applied.push({ slot: slot, id: want, ok: !!(r && r.ok) });
  }
  return out;
}

/* ================================================================ 9) 이벤트 구독 — cpl:wardrobe (+ subscribe 폴백) */
function handleDetail(detail) {
  if (!detail || typeof detail !== 'object') { syncNow(); return; }
  var key = String(detail.action || '') + '|' + String(detail.slot || '') + '|' + String(detail.id || '') + '|' + String(detail.at || '');
  var now = Date.now();
  if (key === _lastEventKey && (now - _lastEventAt) < 30) return; /* 이벤트+구독 중복 전달 1회만 */
  _lastEventKey = key; _lastEventAt = now;
  stats.events++;
  var act = detail.action || '';
  var slot = detail.slot || '';
  if (act === 'equip') {
    if (isSlot(slot)) applySlot(slot, detail.id);
    else syncNow();
  } else if (act === 'unequip') {
    if (slot === 'all') {
      var eq = equippedFromWardrobe();
      for (var i = 0; i < SLOTS.length; i++) if (!eq[SLOTS[i]]) detachSlot(SLOTS[i]);
      syncNow();
    } else if (isSlot(slot)) {
      /* 해제(또는 null 장착) — 저장 상태를 다시 읽어 확실히 비운다 */
      applySlot(slot, null);
      var eq2 = equippedFromWardrobe();
      if (eq2[slot]) applySlot(slot, eq2[slot]);
    } else syncNow();
  } else syncNow();
}
function onWardrobeEvent(ev) {
  try { handleDetail(ev && ev.detail); } catch (e) { stats.errors++; }
}
function bindEvents() {
  if (_bound) return true;
  try {
    if (typeof root.addEventListener === 'function') {
      root.addEventListener('cpl:wardrobe', onWardrobeEvent);
      _bound = true;
    }
  } catch (e) {}
  if (!_bound) {
    var Wd = ward();
    if (Wd && typeof Wd.subscribe === 'function' && !_subscribed) {
      try {
        _unsub = Wd.subscribe(function (detail) { try { handleDetail(detail); } catch (e2) { stats.errors++; } });
        _subscribed = true; _bound = true; stats.subscribes++;
      } catch (e3) {}
    }
  }
  return _bound;
}

/* ================================================================ 10) 씬 재구축 · 직업 변경 · 로드 훅 */
function onHeroChanged() {
  try { syncNow(); } catch (e) { stats.errors++; }
}
function hookBuild() {
  var W = D.W;
  if (!W || typeof W.buildFieldScene !== 'function' || W.buildFieldScene.__v155waHooked) return false;
  var orig = W.buildFieldScene;
  var wrapped = function () {
    var r = orig.apply(this, arguments);
    stats.rebuilds++;
    onHeroChanged();
    return r;
  };
  wrapped.__v155waHooked = true;
  wrapped.__v155waOrig = orig;
  W.buildFieldScene = wrapped;
  stats.hooks++;
  return true;
}
function hookRefreshHero() {
  var W = D.W;
  if (!W || typeof W.refreshFieldHero !== 'function' || W.refreshFieldHero.__v155waHooked) return false;
  var orig = W.refreshFieldHero;
  var wrapped = function () {
    var r = orig.apply(this, arguments);
    stats.refreshes++;
    onHeroChanged();
    return r;
  };
  wrapped.__v155waHooked = true;
  wrapped.__v155waOrig = orig;
  W.refreshFieldHero = wrapped;
  stats.hooks++;
  return true;
}
function hookLoad() {
  if (typeof D.load !== 'function' || D.load.__v155wa) return false;
  var orig = D.load;
  var wrapped = function () {
    var r = orig.apply(this, arguments);
    try { syncNow(); } catch (e) { stats.errors++; }
    return r;
  };
  wrapped.__v155wa = true;
  wrapped.__v155waOrig = orig;
  D.load = wrapped;
  stats.hooks++;
  return true;
}

/* ================================================================ 11) 부팅 · 상태 점검 */
function boot() {
  hookBuild();
  hookRefreshHero();
  hookLoad();
  bindEvents();
  try { syncNow(); } catch (e) { stats.errors++; }
  if (!_booted) { _booted = true; stats.boots++; }
  return true;
}
function inspect() {
  var out = { version: VERSION, name: NAME, boots: stats.boots, stats: copyStats(), slots: {} };
  for (var i = 0; i < SLOTS.length; i++) {
    var slot = SLOTS[i], rec = _state[slot];
    if (!rec) { out.slots[slot] = null; continue; }
    out.slots[slot] = {
      id: rec.id, bone: rec.boneName, fallback: !!rec.fallback,
      holder: rec.holder ? rec.holder.name : null,
      parent: rec.holder && rec.holder.parent ? (rec.holder.parent.name || rec.holder.parent.type || 'parent') : null,
      attached: !!(rec.holder && rec.parentRef && rec.holder.parent === rec.parentRef),
      hidden: rec.hidden.map(function (h) { return { name: h.name, prev: h.prev }; }),
      hiddenCount: rec.hidden.length,
      scale: rec.scale, target: rec.target
    };
  }
  return out;
}
function getAttachment(slot) { return isSlot(slot) ? _state[slot] : null; }

/* ================================================================ 12) 공개 API */
var API = {
  version: VERSION,
  name: NAME,
  SLOTS: SLOTS.slice(),
  HOLDER_PREFIX: HOLDER_PREFIX,
  TARGET_SIZE: TARGET_SIZE,
  GRIP: GRIP,
  stats: stats,
  applySlot: applySlot,
  attachSlot: applySlot,
  detachSlot: detachSlot,
  detachAll: detachAll,
  syncNow: syncNow,
  syncFromWardrobe: syncNow,
  reattach: syncNow,
  hookBuild: hookBuild,
  hookRefreshHero: hookRefreshHero,
  hookLoad: hookLoad,
  bindEvents: bindEvents,
  boot: boot,
  inspect: inspect,
  getAttachment: getAttachment,
  sizeFor: sizeFor,
  gripFor: gripFor,
  resolveHero: resolveHero
};
root.WardrobeAttach = API;
D.WardrobeAttach = API;
D.V155WardrobeAttach = API;

/* ---- 배선은 스크립트 실행 즉시(다른 모듈이 씬을 만들기 전) + 준비되면 부팅 ---- */
try { hookBuild(); } catch (e) {}
try { hookRefreshHero(); } catch (e) {}
try { hookLoad(); } catch (e) {}
try { bindEvents(); } catch (e) {}
try {
  var doc0 = root.document;
  if (!doc0) { boot(); }
  else if (doc0.readyState === 'loading') doc0.addEventListener('DOMContentLoaded', function () { try { boot(); } catch (e) {} });
  else boot();
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
