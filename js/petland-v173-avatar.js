/* 🎨 팡팡 펫 월드 v173 병렬 2 — 아바타 커마 A안 (독립 모듈 · 기존 파일 무접촉)
   ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
   사용자 확정 (#70631 · #70657 · #70662): "먼저 꾸미고 직업 선택에 따라 보여주는 것도 달라지게" → A안 확정
     · KayKit 2~3등신 톤 유지 · 추가 대용량 에셋 0MB · 60fps 유지
     · 피부 톤 5종 · 머리/투구 강조 톤 6종 · 의상 주색 8종 · 망토/보조색 8종
     · 머리 소켓 악세서리 6종(없음/황금 왕관/동물 귀/작은 꽃/마법 모자/날개 헤어핀)
     · 등 소켓 악세서리 5종(없음/작은 날개/모험가 배낭/빛나는 링/리본)
     → 총 38개 옵션 · 57,600 조합

   ■ 1) 저장 상태 — D.game.avatar (SAVE_KEY 'cube-pet-land-v24-save' · SAVE_VERSION 24 불변 · D.S.avatar 별칭)
        { skinTone:0..4, hairTone:0..5, outfitTint:0..7, capeTint:0..7, hatAcc:0..5, backAcc:0..4 }
        · D.load / D.save / D.reset 래핑 — 구 세이브(avatar 없음)도 기본값으로 안전 보충, 손상 값은 0 폴백

   ■ 2) 실제 3D KayKit 모델 즉시 적용 — applyToHero(root, avatar)
        · 기존 KayKit 텍스처(map)는 그대로 살리고, 부위별로 mesh.material 을 1회만 clone 해 캐싱(WeakMap)
          → 반복 적용(색상 연타) 시 새 clone 0 = 메모리 누수 0. hero.dispose() 시 원본 복원 + clone dispose.
        · 부위 판별: *_Cape → 망토 / *_Helmet·*_Hat·*_Hood·*_Headband·*_Mask·*_Hair·*_Glasses → 머리 강조
                     / *_Head → 피부+머리 강조 / *_Body·*_Chest·*_Arm*·*_Leg*·*_Shoulder* → 의상
                     / 손 슬롯(handslot·hand·held_prop) 아래 무기·방패·장식은 절대 건드리지 않는다.
        · 곱셈 틴트: clone.color = 원본 색 × (흰색 → 팔레트 lerp). 금속(_metallic·Shoulder)은 0.35 로 은은하게.
        · hatAcc/backAcc: 경량 로우폴리 THREE.Group 을 head / chest 뼈에 부착(로컬 행렬 변환 · 뼈 스케일 보정).
          지오메트리는 파트별 1개로 병합(mergeGeos) → 악세서리 1~2 드로우콜 · castShadow=false · 공유 풀.

   ■ 3) 실시간 4갈래 직업 미리보기 — #creatorScr
        · 1단계: 내 외형 꾸미기(피부·머리·의상·망토·머리/등 악세서리) → 2단계: 직업 선택
        · 4갈래: 전사(기사·버서커·성기사·흑기사) / 원거리(궁수·로그·닌자·뱀파이어) / 마법(마법사·마녀·드루이드) / 서포트(사제)
        · 갈래를 고르면 대표 모델(기사/궁수/마법사/사제)로 즉시 전환 + 무기 포즈(공격 시연) 1회 재생.
          외형(피부·머리·의상·망토·악세서리)은 그대로 유지된 채 모델만 바뀐다.
        · 인게임 옷장(#v153WardrobeModal) · 가방/프로필(#bagModal)에 「외형 꾸미기」 버튼 주입 → #v173AvatarModal
          에서 고르면 즉시 D.game.avatar 저장 + 필드 히어로(W.field.hero) 3D 즉시 반영.

   ■ 4) UI 톤 — 다크 슬레이트 rgba(16,24,38,0.92) + 얇은 골드 림 rgba(232,199,122,0.44) + backdrop-filter:none
        · 신규 CSS style-v173-avatar.css (크림/흰 박스 0 · 원형 라인/링 0)

   공개 API — window.CPL.Avatar (별칭 window.CPL.V173Avatar · window.Avatar · window.D.Avatar)
     version · name · FIELDS · OPTIONS · FIELD_KO · JOBS
     counts() · defaultAvatar() · normalize(v) · state() · set(partial) · setField(field,val) · randomize() · reset()
     applyToHero(root, avatar) · release(root) · refreshLiveHeroes() · applyToOwnedHeroes() · ownedHeroes() · inspect(root)
     buildAvatarPanelHTML(av,opt) · buildCreatorStepHTML(step) · buildJobTabsHTML(job)
     branchForClass(cls) · jobFor(id) · chooseJob(id) · setStep(n) · creatorView()
     open() · close() · isOpen() · ensureModal() · syncCreatorUI() · refreshPanels() · stats()
   ───────────────────────────────────────────────────────────────────────────────────────────────────────────── */
window.CPL = window.CPL || {};
(function (D) {
'use strict';
var win = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : this);
var W = D.W || (D.W = {});
var VERSION = 173;
var NAME = 'Avatar';
var MODAL_ID = 'v173AvatarModal';

/* ================================================================ 0) 팔레트 · 옵션 (총 38옵션 · 5×6×8×8×6×5 = 57,600 조합) */
var SKIN_TONES = [
  { id: 'light',  ko: '밝은 살구', hex: '#FFE3C8' },
  { id: 'peach',  ko: '복숭아',   hex: '#F9C9A6' },
  { id: 'honey',  ko: '허니',     hex: '#E8AE7C' },
  { id: 'caramel',ko: '캐러멜',   hex: '#C98B5E' },
  { id: 'cocoa',  ko: '초콜릿',   hex: '#9A6544' }
];
var HAIR_TONES = [
  { id: 'default', ko: '기본',   hex: null,      swatch: '#8A6A4A' },
  { id: 'gold',    ko: '황금',   hex: '#FFD86B', swatch: '#FFD86B' },
  { id: 'rose',    ko: '장밋빛', hex: '#FF8FB0', swatch: '#FF8FB0' },
  { id: 'sky',     ko: '하늘빛', hex: '#78C8FF', swatch: '#78C8FF' },
  { id: 'forest',  ko: '숲빛',   hex: '#7BD88A', swatch: '#7BD88A' },
  { id: 'violet',  ko: '자줏빛', hex: '#B48CFF', swatch: '#B48CFF' }
];
var OUTFIT_TINTS = [
  { id: 'default', ko: '기본',        hex: null,      swatch: '#9AA7B8' },
  { id: 'royal',   ko: '로열 블루',   hex: '#4F8CFF', swatch: '#4F8CFF' },
  { id: 'crimson', ko: '크림슨',      hex: '#E5564B', swatch: '#E5564B' },
  { id: 'emerald', ko: '에메랄드',    hex: '#3FBF7A', swatch: '#3FBF7A' },
  { id: 'purple',  ko: '로얄 퍼플',   hex: '#9B6BFF', swatch: '#9B6BFF' },
  { id: 'gold',    ko: '골드',        hex: '#F2C14E', swatch: '#F2C14E' },
  { id: 'sunset',  ko: '선셋 오렌지', hex: '#F08A3C', swatch: '#F08A3C' },
  { id: 'snow',    ko: '스노우 화이트', hex: '#E8EEF7', swatch: '#E8EEF7' }
];
var CAPE_TINTS = [
  { id: 'default',  ko: '기본',      hex: null,      swatch: '#7A8394' },
  { id: 'crimson',  ko: '크림슨',    hex: '#D94B4B', swatch: '#D94B4B' },
  { id: 'royal',    ko: '로열 블루', hex: '#3F6FE0', swatch: '#3F6FE0' },
  { id: 'emerald',  ko: '에메랄드',  hex: '#2FA86A', swatch: '#2FA86A' },
  { id: 'gold',     ko: '골드',      hex: '#E9B949', swatch: '#E9B949' },
  { id: 'purple',   ko: '퍼플',      hex: '#7C4DD6', swatch: '#7C4DD6' },
  { id: 'midnight', ko: '미드나이트', hex: '#2B3346', swatch: '#2B3346' },
  { id: 'ivory',    ko: '아이보리',  hex: '#EFE6D3', swatch: '#EFE6D3' }
];
var HAT_ACCS = [
  { id: 'none',     ko: '없음' },
  { id: 'crown',    ko: '황금 왕관' },
  { id: 'ears',     ko: '동물 귀' },
  { id: 'flower',   ko: '작은 꽃' },
  { id: 'wizard',   ko: '마법 모자' },
  { id: 'wingclip', ko: '날개 헤어핀' }
];
var BACK_ACCS = [
  { id: 'none',     ko: '없음' },
  { id: 'wings',    ko: '작은 날개' },
  { id: 'backpack', ko: '모험가 배낭' },
  { id: 'ring',     ko: '빛나는 링' },
  { id: 'ribbon',   ko: '리본' }
];
var OPTIONS = {
  skinTone: SKIN_TONES, hairTone: HAIR_TONES, outfitTint: OUTFIT_TINTS,
  capeTint: CAPE_TINTS, hatAcc: HAT_ACCS, backAcc: BACK_ACCS
};
var FIELDS = ['skinTone', 'hairTone', 'outfitTint', 'capeTint', 'hatAcc', 'backAcc'];
var FIELD_KO = {
  skinTone: '피부 톤', hairTone: '머리 · 투구 톤', outfitTint: '의상 주색',
  capeTint: '망토 · 보조색', hatAcc: '머리 장식', backAcc: '등 장식'
};
var COLOR_FIELDS = { skinTone: 1, hairTone: 1, outfitTint: 1, capeTint: 1 };

/* 4갈래 직업 미리보기 — 12클래스 전부가 정확히 한 갈래에 속한다 */
var JOBS = [
  { id: 'warrior', ko: '전사',   cls: 'knight', hint: '검 · 도끼 · 방패', classes: ['knight', 'barbarian', 'paladin', 'blackknight'] },
  { id: 'ranged',  ko: '원거리', cls: 'ranger', hint: '석궁 · 단검 · 민첩', classes: ['ranger', 'rogue', 'ninja', 'vampire'] },
  { id: 'magic',   ko: '마법',   cls: 'mage',   hint: '지팡이 · 폭발 마법', classes: ['mage', 'witch', 'druid'] },
  { id: 'support', ko: '서포트', cls: 'cleric', hint: '홀 · 축복 · 회복', classes: ['cleric'] }
];
var JOB_BY_ID = {};
(function () { for (var i = 0; i < JOBS.length; i++) JOB_BY_ID[JOBS[i].id] = JOBS[i]; })();

var SVG_X = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">' +
  '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';

var stats = {
  boots: 0, applies: 0, tinted: 0, clonesCreated: 0, clonesReused: 0, released: 0, disposed: 0,
  socketBuilds: 0, socketRemoves: 0, sets: 0, randoms: 0, opens: 0, closes: 0, creatorOpens: 0,
  errors: 0, saves: 0, loads: 0, resets: 0
};

/* ================================================================ 1) 상태 · 정규화 · 저장 */
function defaultAvatar() { return { skinTone: 0, hairTone: 0, outfitTint: 0, capeTint: 0, hatAcc: 0, backAcc: 0 }; }
function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
function clampIdx(n, len) { n = Math.floor(Number(n)); if (!isFinite(n)) return 0; if (n < 0) return 0; if (n >= len) return len - 1; return n; }
function optionIndex(field, v) {
  var list = OPTIONS[field]; if (!list) return -1;
  if (typeof v === 'string') {
    var s = v.trim(); var lc = s.toLowerCase();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === lc || list[i].ko === s) return i;
    }
    if (s !== '' && isFinite(Number(s))) return clampIdx(Number(s), list.length);
    return -1;
  }
  if (typeof v === 'number' && isFinite(v)) return clampIdx(v, list.length);
  return -1;
}
function normalize(src) {
  var out = defaultAvatar();
  if (!src || typeof src !== 'object') return out;
  for (var i = 0; i < FIELDS.length; i++) {
    var f = FIELDS[i], v = src[f], idx = optionIndex(f, v);
    out[f] = idx < 0 ? 0 : idx;
  }
  return out;
}
function game() { return D.game || null; }
function ensureState() {
  var g = game();
  if (!g) return defaultAvatar();
  g.avatar = normalize(g.avatar);
  return g.avatar;
}
function state() {
  var g = game();
  return g && g.avatar ? normalize(g.avatar) : defaultAvatar();
}
function emit(action, detail) {
  try {
    var ev = null;
    if (typeof win.CustomEvent === 'function') ev = new win.CustomEvent('cpl:avatar', { detail: Object.assign({ action: action, at: Date.now() }, detail || {}) });
    if (ev && typeof win.dispatchEvent === 'function') win.dispatchEvent(ev);
  } catch (e) {}
}
function set(partial) {
  var g = game(); if (!g) return null;
  var av = ensureState();
  var changed = [];
  if (partial && typeof partial === 'object') {
    for (var i = 0; i < FIELDS.length; i++) {
      var f = FIELDS[i];
      if (!own(partial, f)) continue;
      var idx = optionIndex(f, partial[f]);
      if (idx < 0) continue;
      if (av[f] !== idx) { av[f] = idx; changed.push(f); }
    }
  }
  stats.sets++;
  if (typeof D.save === 'function') { try { D.save(); } catch (e) {} }
  emit('change', { avatar: snapshot(), changed: changed });
  refreshLiveHeroes();
  return snapshot();
}
function setField(field, val) {
  if (!OPTIONS[field]) return null;
  var idx = optionIndex(field, val);
  if (idx < 0) return null;
  var p = {}; p[field] = idx;
  var r = set(p);
  refreshPanels();
  return r;
}
function randomize() {
  var av = defaultAvatar();
  for (var i = 0; i < FIELDS.length; i++) {
    var f = FIELDS[i], len = OPTIONS[f].length;
    av[f] = Math.floor(Math.random() * len);
  }
  if (av.hatAcc === 0 && OPTIONS.hatAcc.length > 1) av.hatAcc = 1 + Math.floor(Math.random() * (OPTIONS.hatAcc.length - 1));
  if (av.backAcc === 0 && OPTIONS.backAcc.length > 1) av.backAcc = 1 + Math.floor(Math.random() * (OPTIONS.backAcc.length - 1));
  stats.randoms++;
  var g = game(); if (g) g.avatar = av;
  if (typeof D.save === 'function') { try { D.save(); } catch (e) {} }
  emit('random', { avatar: snapshot() });
  refreshLiveHeroes();
  refreshPanels();
  return snapshot();
}
function reset() {
  var g = game(); if (!g) return defaultAvatar();
  g.avatar = defaultAvatar();
  if (typeof D.save === 'function') { try { D.save(); } catch (e) {} }
  emit('reset', { avatar: snapshot() });
  refreshLiveHeroes();
  refreshPanels();
  return snapshot();
}
function snapshot() {
  var av = state(), o = {};
  for (var i = 0; i < FIELDS.length; i++) o[FIELDS[i]] = av[FIELDS[i]];
  return o;
}
function counts() {
  var c = { skinTone: SKIN_TONES.length, hairTone: HAIR_TONES.length, outfitTint: OUTFIT_TINTS.length, capeTint: CAPE_TINTS.length, hatAcc: HAT_ACCS.length, backAcc: BACK_ACCS.length };
  c.totalOptions = c.skinTone + c.hairTone + c.outfitTint + c.capeTint + c.hatAcc + c.backAcc;
  c.combinations = c.skinTone * c.hairTone * c.outfitTint * c.capeTint * c.hatAcc * c.backAcc;
  return c;
}

/* ================================================================ 2) THREE 머티리얼 틴트 · 소켓 악세서리 */
var caches = (typeof WeakMap === 'function') ? new WeakMap() : null;
var _cacheList = [];   /* WeakMap 없는 환경 폴백 */

function three() { return win.THREE || null; }
function docOf() { return win.document || null; }
function rootObjOf(root) {
  if (!root) return null;
  if (root.isObject3D) return root;
  if (root.group && root.group.isObject3D) return root.group;
  if (root.model && root.model.isObject3D) return root.model;
  return null;
}
function cacheGet(root) {
  if (caches) return caches.get(root) || null;
  for (var i = 0; i < _cacheList.length; i++) if (_cacheList[i].root === root) return _cacheList[i];
  return null;
}
function cacheSet(root, c) {
  if (caches) { caches.set(root, c); return; }
  _cacheList.push(c);
}
function cacheDel(root) {
  if (caches) { caches.delete(root); return; }
  for (var i = _cacheList.length - 1; i >= 0; i--) if (_cacheList[i].root === root) _cacheList.splice(i, 1);
}

var WEAPON_RE = /(^|_)(1h|2h)_|offhand|knife|sword|axe|dagger|crossbow|bow|staff|wand|shield|mug|arrow|quiver|blade|club|weapon|hammer|spellbook|held_prop|v173_/i;
var HAND_ANC_RE = /^(handslot|hand|held_prop|v173_)/i;
var CAPE_RE = /cape|cloak/i;
var HAIR_RE = /helmet|hat|hood|headband|mask|hair|glasses|horn/i;
var HEAD_RE = /(^|_)head$/i;
var OUTFIT_RE = /body|chest|torso|_arm|armleft|armright|_leg|legleft|legright|shoulder|boot|glove|belt|sleeve|robe/i;

function hasHandAncestor(obj, root) {
  var cur = obj;
  while (cur && cur !== root) {
    var nm = cur.name || '';
    if (HAND_ANC_RE.test(nm)) return true;
    cur = cur.parent;
  }
  return false;
}
function isWeaponMesh(obj, root) {
  if (obj.userData && obj.userData.v173Acc) return true;
  if (WEAPON_RE.test(obj.name || '')) return true;
  if (hasHandAncestor(obj, root)) return true;
  return false;
}
function roleOfMesh(obj) {
  var nm = obj.name || '';
  if (obj.userData && obj.userData.v173Acc) return null;
  if (CAPE_RE.test(nm)) return 'cape';
  if (HAIR_RE.test(nm)) return 'hair';
  if (HEAD_RE.test(nm)) return 'head';
  if (OUTFIT_RE.test(nm)) return 'outfit';
  /* 갑옷 해제 캐주얼 프록시 — 버텍스/재질 색으로 피부(따뜻한 살색) / 옷(흰·파랑) 구분, 회색 밑창은 제외 */
  if (obj.userData && obj.userData.casualProxy) {
    var mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    var m = mats[0]; if (!m || !m.color) return null;
    var r = m.color.r, g = m.color.g, b = m.color.b, mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx - mn < 0.05) return null;
    if (r > g && g > b && r - b > 0.08) return 'skin';
    if (mx > 0.75) return 'outfit';
    return null;
  }
  return null;
}
function tintMultiplier(role, av, metallic) {
  var T = three(); if (!T) return null;
  var m = new T.Color(1, 1, 1);
  var skin = SKIN_TONES[av.skinTone] || SKIN_TONES[0];
  var hair = HAIR_TONES[av.hairTone] || HAIR_TONES[0];
  var outfit = OUTFIT_TINTS[av.outfitTint] || OUTFIT_TINTS[0];
  var cape = CAPE_TINTS[av.capeTint] || CAPE_TINTS[0];
  if (role === 'skin') { if (skin.hex) m.lerp(new T.Color(skin.hex), 0.72); }
  else if (role === 'head') {
    if (skin.hex) m.lerp(new T.Color(skin.hex), 0.72);
    if (hair.hex) m.lerp(new T.Color(hair.hex), 0.22);       /* 얼굴(피부) 중심 + 머리카락 강조 22% */
  }
  else if (role === 'hair') { if (hair.hex) m.lerp(new T.Color(hair.hex), 0.80); }
  else if (role === 'outfit') { if (outfit.hex) m.lerp(new T.Color(outfit.hex), metallic ? 0.35 : 0.88); }
  else if (role === 'cape') { if (cape.hex) m.lerp(new T.Color(cape.hex), 0.88); }
  return m;
}
function isMetallicMat(m) {
  if (!m) return false;
  var nm = String(m.name || '');
  if (/metal/i.test(nm)) return true;
  if (typeof m.metalness === 'number' && m.metalness >= 0.5 && m.map == null) return true;
  return false;
}
function cloneFor(c, T, orig, role, metallic) {
  var byRole = c.clones.get(orig);
  if (!byRole) { byRole = new Map(); c.clones.set(orig, byRole); }
  var key = role + (metallic ? '|m' : '');
  var clone = byRole.get(key);
  if (clone) { stats.clonesReused++; return clone; }
  clone = orig.clone();
  clone.userData = Object.assign({}, clone.userData || {}, { v173Clone: true });
  byRole.set(key, clone);
  c.base.set(clone, { color: clone.color ? clone.color.clone() : null });
  c.cloneCount++;
  stats.clonesCreated++;
  return clone;
}

/* ---------- 소켓 부착용 행렬/지오메트리 헬퍼 ---------- */
function mkMat4(T, p, r, s) {
  var m = new T.Matrix4();
  var q = new T.Quaternion().setFromEuler(new T.Euler(r ? r[0] : 0, r ? r[1] : 0, r ? r[2] : 0));
  m.compose(new T.Vector3(p ? p[0] : 0, p ? p[1] : 0, p ? p[2] : 0), q, new T.Vector3(s ? s[0] : 1, s ? s[1] : 1, s ? s[2] : 1));
  return m;
}
function gpart(T, geo, p, r, s) { return { geo: geo, matrix: mkMat4(T, p, r, s) }; }
/* 파트 여러 개 → 단일 BufferGeometry (드로우콜 최소화: 악세서리 1~2 메시) */
function mergedGeo(T, parts) {
  var arrays = [], total = 0, i;
  for (i = 0; i < parts.length; i++) {
    var src = parts[i].geo;
    var g = src.index ? src.toNonIndexed() : src.clone();
    if (parts[i].matrix) g.applyMatrix4(parts[i].matrix);
    if (!g.attributes.normal) g.computeVertexNormals();
    arrays.push(g); total += g.attributes.position.count;
    try { src.dispose(); } catch (e) {}
  }
  var pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), off = 0;
  for (i = 0; i < arrays.length; i++) {
    var a = arrays[i];
    pos.set(a.attributes.position.array, off * 3);
    nor.set(a.attributes.normal.array, off * 3);
    off += a.attributes.position.count;
    try { a.dispose(); } catch (e) {}
  }
  var out = new T.BufferGeometry();
  out.setAttribute('position', new T.BufferAttribute(pos, 3));
  out.setAttribute('normal', new T.BufferAttribute(nor, 3));
  out.computeBoundingBox(); out.computeBoundingSphere();
  return out;
}
function accMat(T, color, opt) {
  opt = opt || {};
  var m = new T.MeshStandardMaterial({
    color: color,
    roughness: opt.rough != null ? opt.rough : 0.55,
    metalness: opt.metal != null ? opt.metal : 0.15,
    emissive: opt.emissive != null ? opt.emissive : 0x000000,
    emissiveIntensity: opt.emissiveIntensity != null ? opt.emissiveIntensity : 0
  });
  if (opt.opacity != null && opt.opacity < 1) { m.transparent = true; m.opacity = opt.opacity; }
  if (opt.side != null) m.side = opt.side;
  if (opt.depthWrite === false) m.depthWrite = false;
  m.userData = { v173AccMat: true };
  return m;
}

/* 공유 지오메트리/머티리얼 풀 — 악세서리 종류별 1회 생성 · 히어로끼리 공유 (메모리 누수 0) */
var ACC_POOL = {};
function accAsset(slot, id) {
  var key = slot + ':' + id;
  if (ACC_POOL[key]) return ACC_POOL[key];
  var T = three(); if (!T) return null;
  var parts = [];
  var DS = T.DoubleSide;
  if (slot === 'hat') {
    if (id === 'crown') {
      var gold = accMat(T, 0xFFD45E, { metal: 0.65, rough: 0.30, emissive: 0x6B4A10, emissiveIntensity: 0.35, side: DS });
      var list = [gpart(T, new T.CylinderGeometry(0.112, 0.094, 0.085, 8, 1, true), [0, 0, 0])];
      for (var i = 0; i < 5; i++) {
        var a = (i / 5) * Math.PI * 2;
        list.push(gpart(T, new T.ConeGeometry(0.032, 0.085, 4), [Math.sin(a) * 0.098, 0.078, Math.cos(a) * 0.098], [0, a, 0]));
      }
      parts.push({ geo: mergedGeo(T, list), mat: gold });
    } else if (id === 'ears') {
      var outer = accMat(T, 0xE8A66B, { rough: 0.80 });
      var inner = accMat(T, 0xFFC4B0, { rough: 0.80 });
      parts.push({ geo: mergedGeo(T, [
        gpart(T, new T.ConeGeometry(0.058, 0.125, 4), [0.108, 0.070, 0], [0, 0, -0.28]),
        gpart(T, new T.ConeGeometry(0.058, 0.125, 4), [-0.108, 0.070, 0], [0, 0, 0.28])
      ]), mat: outer });
      parts.push({ geo: mergedGeo(T, [
        gpart(T, new T.ConeGeometry(0.030, 0.080, 4), [0.108, 0.060, 0.014], [0, 0, -0.28]),
        gpart(T, new T.ConeGeometry(0.030, 0.080, 4), [-0.108, 0.060, 0.014], [0, 0, 0.28])
      ]), mat: inner });
    } else if (id === 'flower') {
      var petal = accMat(T, 0xFF8FB5, { rough: 0.70 });
      var core = accMat(T, 0xFFE27A, { rough: 0.55, emissive: 0x6B4A10, emissiveIntensity: 0.25 });
      var petals = [];
      for (var k = 0; k < 5; k++) {
        var ang = (k / 5) * Math.PI * 2;
        petals.push(gpart(T, new T.SphereGeometry(0.030, 6, 4), [Math.cos(ang) * 0.042, Math.sin(ang) * 0.042, 0], [0, 0, ang], [1.25, 0.55, 0.55]));
      }
      parts.push({ geo: mergedGeo(T, petals), mat: petal });
      parts.push({ geo: mergedGeo(T, [gpart(T, new T.SphereGeometry(0.026, 6, 5), [0, 0, 0.012], null, [1, 1, 0.6])]), mat: core });
    } else if (id === 'wizard') {
      var purple = accMat(T, 0x5B44C2, { rough: 0.72 });
      var band = accMat(T, 0xFFD45E, { rough: 0.35, metal: 0.55, emissive: 0x6B4A10, emissiveIntensity: 0.3, side: DS });
      parts.push({ geo: mergedGeo(T, [
        gpart(T, new T.ConeGeometry(0.145, 0.30, 8), [0, 0.19, 0], [-0.08, 0, 0.10]),
        gpart(T, new T.CylinderGeometry(0.20, 0.225, 0.03, 10), [0, 0.04, 0])
      ]), mat: purple });
      parts.push({ geo: mergedGeo(T, [gpart(T, new T.CylinderGeometry(0.150, 0.158, 0.050, 8, 1, true), [0, 0.052, 0])]), mat: band });
    } else if (id === 'wingclip') {
      var white = accMat(T, 0xF2F7FF, { rough: 0.40, emissive: 0xBFD8FF, emissiveIntensity: 0.35, side: DS });
      parts.push({ geo: mergedGeo(T, [
        gpart(T, new T.ConeGeometry(0.050, 0.14, 4), [0.130, 0.0, 0], [0, 0, -1.05], [1, 1, 0.35]),
        gpart(T, new T.ConeGeometry(0.050, 0.14, 4), [-0.130, 0.0, 0], [0, 0, 1.05], [1, 1, 0.35])
      ]), mat: white });
    }
  } else {
    if (id === 'wings') {
      var wing = accMat(T, 0xDDF1FF, { rough: 0.45, emissive: 0x5C9BE0, emissiveIntensity: 0.28, side: DS, opacity: 0.94 });
      var orb = accMat(T, 0xFFE27A, { rough: 0.30, metal: 0.40, emissive: 0xFFC94A, emissiveIntensity: 0.75 });
      parts.push({ geo: mergedGeo(T, [
        gpart(T, new T.ConeGeometry(0.095, 0.32, 4), [0.17, 0.03, 0], [0, 0, -0.60], [1, 1, 0.28]),
        gpart(T, new T.ConeGeometry(0.095, 0.32, 4), [-0.17, 0.03, 0], [0, 0, 0.60], [1, 1, 0.28])
      ]), mat: wing });
      parts.push({ geo: mergedGeo(T, [gpart(T, new T.SphereGeometry(0.045, 6, 4), [0, 0.02, -0.02])]), mat: orb });
    } else if (id === 'backpack') {
      var brown = accMat(T, 0x8A5A3A, { rough: 0.85 });
      var tan = accMat(T, 0xC9A06B, { rough: 0.85 });
      parts.push({ geo: mergedGeo(T, [
        gpart(T, new T.BoxGeometry(0.20, 0.24, 0.12), [0, 0, 0]),
        gpart(T, new T.BoxGeometry(0.21, 0.09, 0.135), [0, 0.08, 0])
      ]), mat: brown });
      parts.push({ geo: mergedGeo(T, [gpart(T, new T.CylinderGeometry(0.055, 0.055, 0.25, 8), [0, 0.155, 0], [0, 0, Math.PI / 2])]), mat: tan });
    } else if (id === 'ring') {
      var ringGold = accMat(T, 0xFFE27A, { rough: 0.28, metal: 0.60, emissive: 0xFFC94A, emissiveIntensity: 0.85, side: DS });
      var sparkles = [gpart(T, new T.TorusGeometry(0.16, 0.020, 6, 24), [0, 0, 0])];
      for (var s = 0; s < 3; s++) {
        var sa = (s / 3) * Math.PI * 2 + 0.4;
        sparkles.push(gpart(T, new T.OctahedronGeometry(0.024), [Math.cos(sa) * 0.16, Math.sin(sa) * 0.16, 0.01]));
      }
      parts.push({ geo: mergedGeo(T, sparkles), mat: ringGold });
    } else if (id === 'ribbon') {
      var pink = accMat(T, 0xFF7FA9, { rough: 0.65, side: DS });
      var knot = accMat(T, 0xFFD45E, { rough: 0.40, metal: 0.45, emissive: 0x6B4A10, emissiveIntensity: 0.25 });
      parts.push({ geo: mergedGeo(T, [
        gpart(T, new T.ConeGeometry(0.075, 0.11, 4), [-0.075, 0, 0], [0, 0, Math.PI / 2], [1, 1, 0.35]),
        gpart(T, new T.ConeGeometry(0.075, 0.11, 4), [0.075, 0, 0], [0, 0, -Math.PI / 2], [1, 1, 0.35])
      ]), mat: pink });
      parts.push({ geo: mergedGeo(T, [gpart(T, new T.SphereGeometry(0.030, 6, 5), [0, 0, 0.01])]), mat: knot });
    }
  }
  if (!parts.length) return null;
  ACC_POOL[key] = { parts: parts, meshes: parts.length };
  return ACC_POOL[key];
}
function createAccGroup(slot, id) {
  var asset = accAsset(slot, id); if (!asset) return null;
  var T = three(); if (!T) return null;
  var group = new T.Group();
  group.name = 'v173_' + slot + '_' + id;
  group.userData = { v173Acc: true, slot: slot, id: id };
  for (var i = 0; i < asset.parts.length; i++) {
    var mesh = new T.Mesh(asset.parts[i].geo, asset.parts[i].mat);
    mesh.name = group.name + '_p' + i;
    mesh.castShadow = false; mesh.receiveShadow = false;
    mesh.userData = { v173Acc: true };
    group.add(mesh);
  }
  stats.socketBuilds++;
  return group;
}

var HAT_OFFSET = {
  crown: [0, -0.015, 0], ears: [0, -0.040, 0], flower: [0.100, -0.030, 0.015],
  wizard: [0, -0.020, 0], wingclip: [0, -0.075, 0.010]
};
var BACK_OFFSET = {
  wings: [0, 0.020, -0.015], backpack: [0, -0.020, -0.010], ring: [0, 0.030, 0], ribbon: [0, -0.060, 0.010]
};
function findBone(rootObj, names) {
  var found = null;
  if (typeof rootObj.getObjectByName === 'function') {
    for (var i = 0; i < names.length && !found; i++) {
      try { found = rootObj.getObjectByName(names[i]); } catch (e) { found = null; }
    }
  }
  if (found) return found;
  rootObj.traverse(function (o) {
    if (found || !o.name) return;
    var nm = String(o.name).toLowerCase().replace(/[._]/g, '');
    for (var j = 0; j < names.length; j++) if (nm === names[j]) { found = o; return; }
  });
  return found;
}
/* 루트(히어로 group) 공간 기준 머리 박스 — *_Head 메시 8코너 변환 */
function headBoxInRoot(rootObj, rootInv) {
  var T = three(); if (!T) return null;
  var best = null;
  rootObj.updateMatrixWorld(true);
  rootObj.traverse(function (o) {
    if (!(o.isMesh || o.isSkinnedMesh)) return;
    if (!o.geometry) return;
    if (isWeaponMesh(o, rootObj)) return;
    if (!HEAD_RE.test(o.name || '')) return;
    if (!o.geometry.boundingBox) { try { o.geometry.computeBoundingBox(); } catch (e) { return; } }
    var bb = o.geometry.boundingBox; if (!bb) return;
    var corners = [
      [bb.min.x, bb.min.y, bb.min.z], [bb.max.x, bb.min.y, bb.min.z], [bb.min.x, bb.max.y, bb.min.z], [bb.max.x, bb.max.y, bb.min.z],
      [bb.min.x, bb.min.y, bb.max.z], [bb.max.x, bb.min.y, bb.max.z], [bb.min.x, bb.max.y, bb.max.z], [bb.max.x, bb.max.y, bb.max.z]
    ];
    var v = new T.Vector3();
    for (var i = 0; i < corners.length; i++) {
      v.set(corners[i][0], corners[i][1], corners[i][2]).applyMatrix4(o.matrixWorld).applyMatrix4(rootInv);
      if (!isFinite(v.x) || !isFinite(v.y) || !isFinite(v.z)) continue;
      if (!best) best = { min: v.clone(), max: v.clone() };
      else { best.min.min(v); best.max.max(v); }
    }
  });
  return best;
}
function attachWithLocalMatrix(rootObj, bone, group, posRoot, quatRoot, scaleRoot) {
  var T = three(); if (!T) return false;
  rootObj.updateMatrixWorld(true);
  var rootInv = new T.Matrix4().copy(rootObj.matrixWorld).invert();
  var boneRel = new T.Matrix4().multiplyMatrices(rootInv, bone.matrixWorld);
  var boneRelInv = boneRel.clone().invert();
  var s = scaleRoot || 1;
  var desired = new T.Matrix4().compose(posRoot, quatRoot || new T.Quaternion(), new T.Vector3(s, s, s));
  var local = new T.Matrix4().multiplyMatrices(boneRelInv, desired);
  bone.add(group);
  local.decompose(group.position, group.quaternion, group.scale);
  group.updateMatrix();
  return true;
}
function syncSocket(rootObj, c, slot, accIdx) {
  var T = three(); if (!T) return false;
  var list = slot === 'hat' ? HAT_ACCS : BACK_ACCS;
  var opt = list[clampIdx(accIdx, list.length)] || list[0];
  var wantId = opt.id;
  if (c.accKey[slot] === wantId) return true;
  if (c.sockets[slot]) {
    try { c.sockets[slot].removeFromParent(); } catch (e) {}
    c.sockets[slot] = null;
    stats.socketRemoves++;
  }
  c.accKey[slot] = wantId;
  if (wantId === 'none') return true;
  var boneNames = slot === 'hat' ? ['head'] : ['chest', 'spine', 'back'];
  var bone = findBone(rootObj, boneNames);
  if (!bone) { c.accKey[slot] = null; return false; }
  var group = createAccGroup(slot, wantId);
  if (!group) { c.accKey[slot] = null; return false; }
  rootObj.updateMatrixWorld(true);
  var rootInv = new T.Matrix4().copy(rootObj.matrixWorld).invert();
  var pos = new T.Vector3();
  if (slot === 'hat') {
    var hb = headBoxInRoot(rootObj, rootInv);
    if (hb) {
      pos.set((hb.min.x + hb.max.x) * 0.5, hb.max.y, (hb.min.z + hb.max.z) * 0.5);
    } else {
      bone.getWorldPosition(pos); pos.applyMatrix4(rootInv);
      pos.y += 0.20;
    }
    var ho = HAT_OFFSET[wantId] || [0, 0, 0];
    pos.x += ho[0]; pos.y += ho[1]; pos.z += ho[2];
  } else {
    bone.getWorldPosition(pos); pos.applyMatrix4(rootInv);
    pos.z -= 0.14;   /* 등 뒤(캐릭터 정면 = +Z) */
    var bo = BACK_OFFSET[wantId] || [0, 0, 0];
    pos.x += bo[0]; pos.y += bo[1]; pos.z += bo[2];
  }
  var q = new T.Quaternion();
  attachWithLocalMatrix(rootObj, bone, group, pos, q, 1);
  c.sockets[slot] = group;
  return true;
}

/* applyToHero(root, avatar) — root: THREE.Object3D | 히어로 api({group, model}) */
function applyToHero(root, avatar) {
  var rootObj = rootObjOf(root);
  if (!rootObj) return { ok: false, reason: 'not-object3d' };
  var T = three();
  if (!T) return { ok: false, reason: 'no-three' };
  var av = normalize(avatar || state());
  var c = cacheGet(rootObj);
  if (!c) {
    c = {
      root: rootObj, entries: new Map(), clones: new Map(), base: new Map(), cloneCount: 0,
      sockets: { hat: null, back: null }, accKey: { hat: null, back: null }, tinted: 0
    };
    cacheSet(rootObj, c);
  }
  var tinted = 0, scanned = 0;
  try {
    /* 원본 재질이 바뀌었으면(예: 크리에이터 기존 의상 색 tintCloth · setPreviewTint) clone 의 기준값도 동기화 */
    c.clones.forEach(function (byRole, om) {
      if (!om) return;
      byRole.forEach(function (cl) {
        var b = c.base.get(cl); if (!b) return;
        if (b.color && om.color) b.color.copy(om.color);
        if (cl.map !== om.map) { cl.map = om.map; cl.needsUpdate = true; }
      });
    });
    rootObj.traverse(function (obj) {
      if (!(obj.isMesh || obj.isSkinnedMesh)) return;
      if (isWeaponMesh(obj, rootObj)) return;
      var role = roleOfMesh(obj);
      if (!role) return;
      scanned++;
      var ent = c.entries.get(obj);
      if (!ent) {
        var orig = obj.material;
        if (!orig) return;
        var arr = Array.isArray(orig) ? orig : [orig];
        var clones = [], roles = [], metals = [];
        for (var i = 0; i < arr.length; i++) {
          var o = arr[i]; if (!o) { clones.push(o); roles.push(null); metals.push(false); continue; }
          var met = isMetallicMat(o);
          clones.push(cloneFor(c, T, o, role, met));
          roles.push(role); metals.push(met);
        }
        ent = { orig: orig, isArray: Array.isArray(orig), clones: clones, roles: roles, metals: metals };
        c.entries.set(obj, ent);
        obj.material = ent.isArray ? clones : clones[0];
      }
      for (var j = 0; j < ent.clones.length; j++) {
        var clone = ent.clones[j]; if (!clone || !clone.color) continue;
        var base = c.base.get(clone);
        var mul = tintMultiplier(ent.roles[j], av, ent.metals[j]);
        if (base && base.color && mul) { clone.color.copy(base.color).multiply(mul); }
      }
      tinted++;
    });
    c.tinted = tinted;
    var hatOk = syncSocket(rootObj, c, 'hat', av.hatAcc);
    var backOk = syncSocket(rootObj, c, 'back', av.backAcc);
    stats.applies++; stats.tinted += tinted;
    return {
      ok: true, root: rootObj, scanned: scanned, tinted: tinted,
      clonesCreated: c.cloneCount, hat: c.accKey.hat || 'none', back: c.accKey.back || 'none',
      hatAttached: !!c.sockets.hat, backAttached: !!c.sockets.back,
      sockets: { hat: c.sockets.hat ? c.sockets.hat.name : null, back: c.sockets.back ? c.sockets.back.name : null }
    };
  } catch (e) {
    stats.errors++;
    return { ok: false, reason: 'error', error: String(e && e.message || e) };
  }
}
function release(root) {
  var rootObj = rootObjOf(root);
  if (!rootObj) return false;
  var c = cacheGet(rootObj);
  if (!c) return false;
  var disposed = 0;
  try {
    c.entries.forEach(function (ent, mesh) {
      try { mesh.material = ent.orig; } catch (e) {}
    });
    c.clones.forEach(function (byRole) {
      byRole.forEach(function (clone) {
        try { if (clone && typeof clone.dispose === 'function') { clone.dispose(); disposed++; } } catch (e) {}
      });
    });
    ['hat', 'back'].forEach(function (slot) {
      if (c.sockets[slot]) { try { c.sockets[slot].removeFromParent(); stats.socketRemoves++; } catch (e) {} }
    });
  } catch (e) { stats.errors++; }
  cacheDel(rootObj);
  stats.released++; stats.disposed += disposed;
  return true;
}
function inspect(root) {
  var rootObj = rootObjOf(root); if (!rootObj) return null;
  var c = cacheGet(rootObj);
  if (!c) return { cached: false, clones: 0, tinted: 0, sockets: { hat: null, back: null } };
  return {
    cached: true, clones: c.cloneCount, tinted: c.tinted,
    sockets: { hat: c.sockets.hat ? c.sockets.hat.name : null, back: c.sockets.back ? c.sockets.back.name : null },
    accKey: { hat: c.accKey.hat, back: c.accKey.back }
  };
}
function ownedHeroes() {
  var list = [];
  try { if (W.field && W.field.hero) list.push(W.field.hero); } catch (e) {}
  try { if (W.dungeon && W.dungeon.hero) list.push(W.dungeon.hero); } catch (e) {}
  try { if (W.arena && W.arena.hero) list.push(W.arena.hero); } catch (e) {}
  try {
    var UI = D.UI;
    var pv = UI && UI.creatorPreview && UI.creatorPreview();
    var ph = pv && pv.hero && pv.hero();
    if (ph) list.push(ph);
  } catch (e) {}
  return list;
}
function isOwnedHero(hero) { return !!hero && ownedHeroes().indexOf(hero) >= 0; }
function applyToOwnedHeroes() {
  var av = state(); var list = ownedHeroes(); var n = 0;
  for (var i = 0; i < list.length; i++) {
    try { if (applyToHero(list[i], av).ok) n++; } catch (e) {}
  }
  return n;
}
function refreshLiveHeroes() { return applyToOwnedHeroes(); }
function wrapHeroDispose(hero) {
  if (!hero || hero.__v173DisposeWrapped) return;
  if (typeof hero.dispose !== 'function') return;
  var orig = hero.dispose;
  hero.dispose = function () {
    try { release(hero.group || hero.model || hero); } catch (e) {}
    return orig.apply(this, arguments);
  };
  hero.__v173DisposeWrapped = true;
  /* 크리에이터 기존 의상 색(HERO_TINTS) 라이브 전환(setPreviewTint)도 clone 에 즉시 반영 */
  if (typeof hero.setPreviewTint === 'function' && !hero.__v173TintWrapped) {
    var origTint = hero.setPreviewTint;
    hero.setPreviewTint = function () {
      var r = origTint.apply(this, arguments);
      try { applyToHero(hero.group || hero.model || hero, state()); } catch (e) {}
      return r;
    };
    hero.__v173TintWrapped = true;
  }
}

/* ================================================================ 3) UI HTML (패널 · 단계 · 직업 갈래) */
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function sigOf(av) { var a = normalize(av); return FIELDS.map(function (f) { return a[f]; }).join('.'); }
function buildAvatarPanelHTML(av, opt) {
  av = normalize(av);
  opt = opt || {};
  var out = '';
  for (var fi = 0; fi < FIELDS.length; fi++) {
    var field = FIELDS[fi], list = OPTIONS[field], cur = av[field];
    var isColor = !!COLOR_FIELDS[field];
    out += '<div class="v173-av-group" data-v173-group="' + field + '">' +
      '<div class="v173-av-head"><h4 class="v173-av-title">' + esc(FIELD_KO[field]) + '</h4>' +
      '<small class="v173-av-cur" data-v173-cur="' + field + '">' + esc(list[cur].ko) + '</small></div>' +
      '<div class="v173-av-opts" role="group" aria-label="' + esc(FIELD_KO[field]) + '">';
    for (var i = 0; i < list.length; i++) {
      var o = list[i], on = i === cur;
      if (isColor) {
        var sw = o.swatch || o.hex || '#9AA7B8';
        out += '<button type="button" class="v173-av-opt v173-av-swbtn' + (on ? ' on' : '') + (o.hex == null ? ' v173-default' : '') + '"' +
          ' data-av-field="' + field + '" data-av-val="' + i + '" aria-pressed="' + (on ? 'true' : 'false') + '"' +
          ' aria-label="' + esc(o.ko) + '" title="' + esc(o.ko) + '">' +
          '<span class="v173-av-sw" style="background:' + sw + '" aria-hidden="true"></span>' +
          '<span class="v173-av-optlabel">' + esc(o.ko) + '</span></button>';
      } else {
        out += '<button type="button" class="v173-av-opt v173-av-chip' + (on ? ' on' : '') + '"' +
          ' data-av-field="' + field + '" data-av-val="' + i + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(o.ko) + '</button>';
      }
    }
    out += '</div></div>';
  }
  var idp = opt.idp || 'v173';
  out += '<div class="v173-av-actions">' +
    '<button type="button" id="' + esc(idp) + 'Random" class="v173-av-btn v173-av-rand" data-v173-random="1">랜덤 외형</button>' +
    (opt.next ? '<button type="button" id="' + esc(idp) + 'Next" class="v173-av-btn v173-av-primary" data-v173-step="2">다음 · 직업 선택 →</button>' : '') +
    '</div>';
  return out;
}
function buildCreatorStepHTML(step) {
  step = step === 2 ? 2 : 1;
  return '<button type="button" class="v173-cr-stepbtn' + (step === 1 ? ' on' : '') + '" data-v173-step="1" aria-pressed="' + (step === 1) + '"><b>1</b> 외형 꾸미기</button>' +
    '<button type="button" class="v173-cr-stepbtn' + (step === 2 ? ' on' : '') + '" data-v173-step="2" aria-pressed="' + (step === 2) + '"><b>2</b> 직업 선택</button>';
}
function buildJobTabsHTML(activeJob) {
  var out = '';
  for (var i = 0; i < JOBS.length; i++) {
    var j = JOBS[i], on = j.id === activeJob;
    out += '<button type="button" class="v173-job' + (on ? ' on' : '') + '" data-job="' + j.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
      '<b>' + esc(j.ko) + '</b><small>' + esc(j.hint) + '</small></button>';
  }
  return out;
}
function syncPanelActive(container, av) {
  if (!container) return false;
  av = normalize(av);
  var btns = container.querySelectorAll('[data-av-field]');
  for (var i = 0; i < btns.length; i++) {
    var b = btns[i], f = b.getAttribute('data-av-field'), v = Number(b.getAttribute('data-av-val'));
    var on = av[f] === v;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  var curs = container.querySelectorAll('[data-v173-cur]');
  for (var j = 0; j < curs.length; j++) {
    var c = curs[j], field = c.getAttribute('data-v173-cur');
    if (OPTIONS[field]) c.textContent = OPTIONS[field][av[field]].ko;
  }
  container.setAttribute('data-v173-sig', sigOf(av));
  return true;
}

/* ================================================================ 4) 직업 갈래 (4갈래) */
function jobFor(id) { return JOB_BY_ID[id] || null; }
function branchForClass(cls) {
  for (var i = 0; i < JOBS.length; i++) if (JOBS[i].classes.indexOf(cls) >= 0) return JOBS[i].id;
  return 'warrior';
}

/* ================================================================ 5) 훅 — 히어로 팩토리 · 저장 · 크리에이터 · 옷장/가방 */
function hookHeroFactory() {
  if (typeof W.makeClassHero !== 'function' || W.makeClassHero.__v173av) return false;
  var orig = W.makeClassHero;
  var wrapped = function (cls, opt) {
    var hero = orig.apply(this, arguments);
    try {
      if (hero) {
        wrapHeroDispose(hero);
        /* 미리보기(preview)는 즉시 적용. 그 외(필드·던전·NPC·썸네일)는 소유 히어로일 때만 적용한다
           — 멀티 원격 플레이어·마을 NPC·썸네일·미니게임 모델에 내 아바타가 묻지 않게. */
        if (opt && opt.preview) applyToHero(hero, state());
        else if (isOwnedHero(hero)) applyToHero(hero, state());
        else if (typeof win.setTimeout === 'function') {
          win.setTimeout(function () { try { if (hero && isOwnedHero(hero)) applyToHero(hero, state()); } catch (e) {} }, 0);
        }
      }
    } catch (e) { stats.errors++; }
    return hero;
  };
  wrapped.__v173av = true; wrapped.__orig = orig;
  W.makeClassHero = wrapped;
  return true;
}
/* 필드·던전 씬 구축/히어로 교체 직후 소유 히어로에 즉시 적용 */
function hookPhase() {
  var names = ['buildFieldScene', 'refreshFieldHero', 'buildDungeonScene', 'enterDungeon'];
  var n = 0;
  for (var i = 0; i < names.length; i++) {
    (function (name) {
      if (typeof W[name] !== 'function' || W[name].__v173av) return;
      var orig = W[name];
      var wrapped = function () {
        var r = orig.apply(this, arguments);
        try { applyToOwnedHeroes(); } catch (e) { stats.errors++; }
        return r;
      };
      wrapped.__v173av = true; wrapped.__orig = orig; W[name] = wrapped; n++;
    })(names[i]);
  }
  return n > 0;
}
function hookData() {
  /* defaultGame 에 avatar 기본값을 넣어야 D.load 의 base 키 복사(Object.keys(base))가 저장된 avatar 를 살린다 */
  if (typeof D.defaultGame === 'function' && !D.defaultGame.__v173av) {
    var oldDG = D.defaultGame;
    var wdg = function () {
      var g = oldDG.apply(this, arguments);
      try { if (g && typeof g === 'object') { g.avatar = own(g, 'avatar') ? normalize(g.avatar) : defaultAvatar(); } } catch (e) {}
      return g;
    };
    wdg.__v173av = true; wdg.__orig = oldDG; D.defaultGame = wdg;
  }
  if (typeof D.load === 'function' && !D.load.__v173av) {
    var oldLoad = D.load;
    var wload = function () {
      var r = oldLoad.apply(this, arguments);
      try { ensureState(); stats.loads++; refreshLiveHeroes(); } catch (e) { stats.errors++; }
      return r;
    };
    wload.__v173av = true; wload.__orig = oldLoad; D.load = wload;
  }
  if (typeof D.save === 'function' && !D.save.__v173av) {
    var oldSave = D.save;
    var wsave = function () {
      try { ensureState(); stats.saves++; } catch (e) {}
      return oldSave.apply(this, arguments);
    };
    wsave.__v173av = true; wsave.__orig = oldSave; D.save = wsave;
  }
  if (typeof D.reset === 'function' && !D.reset.__v173av) {
    var oldReset = D.reset;
    var wreset = function () {
      var r = oldReset.apply(this, arguments);
      try { ensureState(); stats.resets++; refreshLiveHeroes(); } catch (e) {}
      return r;
    };
    wreset.__v173av = true; wreset.__orig = oldReset; D.reset = wreset;
  }
  try { if (!own(D, 'S')) Object.defineProperty(D, 'S', { configurable: true, get: function () { return D.game; } }); } catch (e) {}
  return true;
}

var creatorStep = 1, creatorJob = 'warrior';
function creatorOpen() {
  var doc = docOf(); var m = doc && doc.getElementById ? doc.getElementById('creatorScr') : null;
  return !!(m && m.classList && m.classList.contains('open'));
}
function currentCls() {
  var doc = docOf();
  var on = doc && doc.querySelector ? doc.querySelector('#crClasses .cr-card.on') : null;
  if (on) { var c = on.getAttribute('data-cr-cls'); if (c) return c; }
  var cs = D.UI && D.UI.creatorState && D.UI.creatorState();
  if (cs && cs.cls) return cs.cls;
  return (D.game && D.game.hero && D.game.hero.cls) || 'knight';
}
function ensureCreatorUI() {
  var doc = docOf(); if (!doc || !doc.querySelector) return false;
  var options = doc.querySelector('#creatorScr .cr-options'); if (!options) return false;
  if (!doc.getElementById('crV173Step')) {
    var stepEl = doc.createElement('div'); stepEl.id = 'crV173Step'; stepEl.className = 'v173-cr-step';
    stepEl.setAttribute('role', 'tablist'); stepEl.setAttribute('aria-label', '모험가 만들기 단계');
    options.insertBefore(stepEl, options.firstChild);
    var panel = doc.createElement('div'); panel.id = 'crV173Avatar'; panel.className = 'v173-av-panel';
    panel.setAttribute('role', 'group'); panel.setAttribute('aria-label', '내 외형 꾸미기');
    options.insertBefore(panel, stepEl.nextSibling);
    var jobs = doc.createElement('div'); jobs.id = 'crV173Jobs'; jobs.className = 'v173-cr-jobs';
    jobs.setAttribute('role', 'tablist'); jobs.setAttribute('aria-label', '직업 갈래');
    var picker = options.querySelector('.cr-class-picker');
    if (picker && picker.parentNode === options) options.insertBefore(jobs, picker); else options.appendChild(jobs);
  }
  return true;
}
function syncCreatorUI() {
  var doc = docOf(); if (!doc || !doc.querySelector) return false;
  if (!ensureCreatorUI()) return false;
  var stepEl = doc.getElementById('crV173Step'), panel = doc.getElementById('crV173Avatar'), jobs = doc.getElementById('crV173Jobs');
  if (!stepEl || !panel || !jobs) return false;
  var av = state();
  var cls = currentCls();
  creatorJob = branchForClass(cls);
  stepEl.innerHTML = buildCreatorStepHTML(creatorStep);
  if (panel.getAttribute('data-v173-sig') !== sigOf(av) || !panel.querySelector('[data-av-field]')) {
    panel.innerHTML = buildAvatarPanelHTML(av, { idp: 'crV173', next: true });
  }
  syncPanelActive(panel, av);
  panel.hidden = creatorStep !== 1;
  jobs.innerHTML = buildJobTabsHTML(creatorJob);
  jobs.hidden = creatorStep !== 2;
  var hide = creatorStep !== 2;
  var blocks = doc.querySelectorAll('#creatorScr .cr-class-picker, #creatorScr #crMore, #creatorScr .cr-colors');
  for (var i = 0; i < blocks.length; i++) blocks[i].hidden = hide;
  var cards = doc.querySelectorAll('#crClasses .cr-card');
  for (var j = 0; j < cards.length; j++) {
    var c = cards[j].getAttribute('data-cr-cls');
    cards[j].hidden = hide || branchForClass(c) !== creatorJob;
  }
  try {
    var UI = D.UI;
    var pv = UI && UI.creatorPreview && UI.creatorPreview();
    var h = pv && pv.hero && pv.hero();
    if (h && (h.group || h.model)) applyToHero(h, av);
  } catch (e) {}
  return true;
}
function setStep(n) {
  creatorStep = Number(n) === 2 ? 2 : 1;
  syncCreatorUI();
  try { var doc = docOf(); var panel = doc && doc.querySelector && doc.querySelector('#creatorScr .cr-options'); if (panel) panel.scrollTop = 0; } catch (e) {}
  return creatorStep;
}
function chooseJob(id) {
  var job = jobFor(id);
  if (!job) return null;
  creatorJob = job.id;
  var cur = currentCls();
  var target = job.classes.indexOf(cur) >= 0 ? cur : job.cls;
  var doc = docOf();
  var card = doc && doc.querySelector ? doc.querySelector('#crClasses .cr-card[data-cr-cls="' + target + '"]') : null;
  if (card && typeof card.click === 'function') { try { card.click(); } catch (e) {} }
  else syncCreatorUI();
  /* 무기 포즈 즉시 전환 — 대표 모델의 공격 시연 1회 */
  try {
    var UI = D.UI;
    var pv = UI && UI.creatorPreview && UI.creatorPreview();
    if (pv && typeof pv.demoAttack === 'function') pv.demoAttack();
  } catch (e) {}
  return { job: job.id, cls: target };
}
function hookCreator() {
  var UI = D.UI; if (!UI) return false;
  if (typeof UI.openCreator === 'function' && !UI.openCreator.__v173av) {
    var oldOpen = UI.openCreator;
    var wopen = function () {
      var r = oldOpen.apply(this, arguments);
      try {
        creatorStep = 1; creatorJob = branchForClass(currentCls());
        ensureCreatorUI(); syncCreatorUI();
        stats.creatorOpens++;
      } catch (e) { stats.errors++; }
      return r;
    };
    wopen.__v173av = true; wopen.__orig = oldOpen; UI.openCreator = wopen;
  }
  if (typeof UI.refreshCreatorRender === 'function' && !UI.refreshCreatorRender.__v173av) {
    var oldRef = UI.refreshCreatorRender;
    var wref = function () {
      var r = oldRef.apply(this, arguments);
      try { if (creatorOpen()) syncCreatorUI(); } catch (e) { stats.errors++; }
      return r;
    };
    wref.__v173av = true; wref.__orig = oldRef; UI.refreshCreatorRender = wref;
  }
  if (typeof UI.creatorState === 'function' && !UI.creatorState.__v173av) {
    var oldState = UI.creatorState;
    var wstate = function () {
      var s = oldState.apply(this, arguments) || {};
      try { s.avatar = snapshot(); s.step = creatorStep; s.job = creatorJob; } catch (e) {}
      return s;
    };
    wstate.__v173av = true; wstate.__orig = oldState; UI.creatorState = wstate;
  }
  return true;
}
function hookWardrobe() {
  var wd = win.Wardrobe || D.Wardrobe || D.V153Wardrobe || null;
  if (!wd || typeof wd.open !== 'function' || wd.open.__v173av) return false;
  var orig = wd.open;
  var wrapped = function () {
    var r = orig.apply(this, arguments);
    try { decorateWardrobe(); } catch (e) { stats.errors++; }
    return r;
  };
  wrapped.__v173av = true; wrapped.__orig = orig; wd.open = wrapped;
  try { if (wd.isOpen && wd.isOpen()) decorateWardrobe(); } catch (e) {}
  return true;
}
function decorateWardrobe() {
  var doc = docOf(); if (!doc || !doc.getElementById) return false;
  var modal = doc.getElementById('v153WardrobeModal'); if (!modal) return false;
  if (doc.getElementById('v173WdAvatarBtn')) return true;
  var host = modal.querySelector('.v153-wd-eqbar') || modal.querySelector('.v153-wd-head'); if (!host) return false;
  var btn = doc.createElement('button');
  btn.type = 'button'; btn.id = 'v173WdAvatarBtn'; btn.className = 'v173-av-entry'; btn.textContent = '외형 꾸미기';
  host.appendChild(btn);
  return true;
}
function hookBag() {
  var UI = D.UI; if (!UI || typeof UI.renderBag !== 'function' || UI.renderBag.__v173av) return false;
  var orig = UI.renderBag;
  var wrapped = function () {
    var r = orig.apply(this, arguments);
    try { decorateBag(); } catch (e) { stats.errors++; }
    return r;
  };
  wrapped.__v173av = true; wrapped.__orig = orig; UI.renderBag = wrapped;
  return true;
}
function decorateBag() {
  var doc = docOf(); if (!doc || !doc.getElementById) return false;
  var body = doc.getElementById('bagBody'); if (!body) return false;
  if (doc.getElementById('bagAvatarBtn')) return true;
  var host = body.querySelector('.bag-hero .bh-btns') || body.querySelector('.bag-hero'); if (!host) return false;
  var btn = doc.createElement('button');
  btn.type = 'button'; btn.id = 'bagAvatarBtn'; btn.className = 'v9-btn small v173-av-entry'; btn.textContent = '외형 꾸미기';
  host.appendChild(btn);
  return true;
}

/* ================================================================ 6) 인게임 모달 (#v173AvatarModal) */
function isOpen() {
  var doc = docOf(); var m = doc && doc.getElementById ? doc.getElementById(MODAL_ID) : null;
  return !!(m && m.classList && m.classList.contains('open'));
}
function ensureModal() {
  var doc = docOf(); if (!doc || !doc.body || typeof doc.createElement !== 'function') return null;
  var m = doc.getElementById(MODAL_ID);
  if (!m) {
    m = doc.createElement('div');
    m.id = MODAL_ID; m.className = 'v9-modal v173-av-modal'; m.setAttribute('aria-hidden', 'true');
    m.innerHTML = '<div class="v173-av-sheet" role="dialog" aria-modal="true" aria-labelledby="v173AvTitle">' +
      '<header class="v173-av-sheethead"><div class="v173-av-titlewrap"><span class="v173-av-kicker">AVATAR STUDIO</span>' +
      '<h2 class="v173-av-sheettitle" id="v173AvTitle">내 아바타 꾸미기</h2></div>' +
      '<button type="button" id="v173AvClose" class="v173-av-close" aria-label="닫기">' + SVG_X + '</button></header>' +
      '<div class="v173-av-body v173-av-panel" id="v173AvBody" role="group" aria-label="외형 설정"></div>' +
      '<p class="v173-av-foot">고르면 바로 내 캐릭터에 적용돼요</p></div>';
    doc.body.appendChild(m);
    if (doc.addEventListener) doc.addEventListener('keydown', function (e) {
      if (e && (e.key === 'Escape' || e.key === 'Esc') && isOpen()) { try { close(); } catch (er) {} }
    });
  }
  return m;
}
function open() {
  var m = ensureModal(); if (!m) return false;
  var body = m.querySelector ? m.querySelector('#v173AvBody') : null;
  if (body) {
    osig = sigOf(state());
    if (body.getAttribute('data-v173-sig') !== osig || !body.querySelector('[data-av-field]')) {
      body.innerHTML = buildAvatarPanelHTML(state(), { idp: 'v173Av' });
    }
    syncPanelActive(body, state());
  }
  m.classList.add('open'); m.setAttribute('aria-hidden', 'false');
  stats.opens++;
  try { var b = m.querySelector('[data-av-field]'); if (b && b.focus) b.focus({ preventScroll: true }); } catch (e) {}
  return true;
}
var osig = '';
function close() {
  var doc = docOf(); var m = doc && doc.getElementById ? doc.getElementById(MODAL_ID) : null;
  if (!m) return false;
  var was = m.classList.contains('open');
  m.classList.remove('open'); m.setAttribute('aria-hidden', 'true');
  if (was) stats.closes++;
  return was;
}
function refreshPanels() {
  var doc = docOf(); if (!doc || !doc.getElementById) return;
  var av = state();
  if (isOpen()) {
    var body = doc.getElementById('v173AvBody');
    if (body) syncPanelActive(body, av);
  }
  if (creatorOpen()) {
    var panel = doc.getElementById('crV173Avatar');
    if (panel) syncPanelActive(panel, av);
  }
  var jh = doc.getElementById('heroHud');
  if (jh) jh.setAttribute('data-v173-avatar', sigOf(av));
}

/* ================================================================ 7) 클릭 위임 */
function onDocClick(e) {
  var t = e && e.target; if (!t || !t.closest) return;
  try {
    var opt = t.closest('#crV173Avatar [data-av-field], #v173AvBody [data-av-field]');
    if (opt) {
      if (e.preventDefault) e.preventDefault();
      setField(opt.getAttribute('data-av-field'), Number(opt.getAttribute('data-av-val')));
      return;
    }
    if (t.closest('[data-v173-random]')) {
      if (e.preventDefault) e.preventDefault();
      randomize();
      return;
    }
    if (t.closest('#creatorScr [data-v173-step]')) {
      if (e.preventDefault) e.preventDefault();
      setStep(Number(t.closest('[data-v173-step]').getAttribute('data-v173-step')));
      return;
    }
    var jb = t.closest('#crV173Jobs [data-job]');
    if (jb) { if (e.preventDefault) e.preventDefault(); chooseJob(jb.getAttribute('data-job')); return; }
    if (t.closest('#v173AvClose')) { close(); return; }
    var modal = docOf() && docOf().getElementById(MODAL_ID);
    if (modal && modal.classList.contains('open') && t === modal) { close(); return; }
    if (t.closest('#v173WdAvatarBtn') || t.closest('#bagAvatarBtn')) {
      if (e.preventDefault) e.preventDefault();
      open();
      return;
    }
  } catch (er) { stats.errors++; }
}

/* ================================================================ 8) 부팅 · API */
var _bound = false, _booted = false;
function bind() {
  if (_bound) return true;
  var doc = docOf(); if (!doc || !doc.addEventListener) return false;
  doc.addEventListener('click', onDocClick);
  _bound = true;
  return true;
}
function boot() {
  try { hookData(); } catch (e) { stats.errors++; }
  try { hookHeroFactory(); } catch (e) { stats.errors++; }
  try { hookPhase(); } catch (e) { stats.errors++; }
  try { hookCreator(); } catch (e) { stats.errors++; }
  try { hookWardrobe(); } catch (e) { stats.errors++; }
  try { hookBag(); } catch (e) { stats.errors++; }
  try { bind(); } catch (e) { stats.errors++; }
  try { ensureState(); } catch (e) {}
  try { refreshLiveHeroes(); } catch (e) {}
  _booted = true; stats.boots++;
  return true;
}

var API = {
  version: VERSION, name: NAME, MODAL_ID: MODAL_ID,
  FIELDS: FIELDS.slice(), FIELD_KO: FIELD_KO, OPTIONS: OPTIONS, JOBS: JOBS,
  COLOR_FIELDS: COLOR_FIELDS,
  counts: counts, defaultAvatar: defaultAvatar, normalize: normalize,
  state: snapshot, set: set, setField: setField, randomize: randomize, reset: reset,
  applyToHero: applyToHero, release: release, refreshLiveHeroes: refreshLiveHeroes, applyToOwnedHeroes: applyToOwnedHeroes, ownedHeroes: ownedHeroes, inspect: inspect,
  buildAvatarPanelHTML: buildAvatarPanelHTML, buildCreatorStepHTML: buildCreatorStepHTML, buildJobTabsHTML: buildJobTabsHTML,
  branchForClass: branchForClass, jobFor: jobFor, chooseJob: chooseJob, setStep: setStep,
  creatorView: function () {
    return { open: creatorOpen(), step: creatorStep, job: creatorJob, cls: currentCls(), avatar: snapshot() };
  },
  open: open, close: close, isOpen: isOpen, ensureModal: ensureModal,
  ensureCreatorUI: ensureCreatorUI, syncCreatorUI: syncCreatorUI, refreshPanels: refreshPanels,
  decorateWardrobe: decorateWardrobe, decorateBag: decorateBag,
  hookData: hookData, hookHeroFactory: hookHeroFactory, hookPhase: hookPhase, hookCreator: hookCreator, hookWardrobe: hookWardrobe, hookBag: hookBag,
  boot: boot, bind: bind,
  stats: function () { var o = {}; for (var k in stats) if (own(stats, k)) o[k] = stats[k]; return o; },
  _debug: function () { return { accPool: Object.keys(ACC_POOL), booted: _booted, bound: _bound }; }
};

try { D.Avatar = API; D.V173Avatar = API; } catch (e) {}
try { win.Avatar = API; } catch (e) {}
try { win.D = win.D || {}; win.D.Avatar = API; } catch (e) {}
try { if (typeof module !== 'undefined' && module.exports) module.exports = API; } catch (e) {}
try { boot(); } catch (e) {}

})(window.CPL);
