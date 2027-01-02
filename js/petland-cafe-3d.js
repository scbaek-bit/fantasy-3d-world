/* 🐾 팡팡 펫 월드 v144 — 『펫 카페』 전면 다이어트 + 3D 펫 클로즈업·리액션 (실기기 #43953 · #43957)
   ------------------------------------------------------------------
   #43953 "하아 복잡 하다 복잡해 효과도 구리고"
   #43957 "시비 재롱등 아니 보여야 보는거지 반응도 하아 진짜 아니 여기 그냥 텍스트 게임이야????"
   · 배타 패널 상태 — 한 번에 패널 1개만 (요리 시작 → 인기 3/메뉴/음식 접힘, 펫 터치 → 인기 3/주문 말풍선 비움)
   · 검정 하단 토스트 → 상단 얇은 밝은 칩 1개 (1줄 · keep-all · 1.6s 페이드)
   · +코인 팝 1개씩 · 주문 배지 겹침 0 · 카페 말풍선 동시 1개
   · 펫 터치 → 카메라 lerp 클로즈업(화면 중앙 3D 펫) · 닫으면 원래 카페 시점 복귀
   · 거대 정보 카드 → 슬림 하단 액션 독 (시비 걸기 · 놀아주기 · 재롱 · 간식 · 쓰다듬기)
   · 5종 진짜 3D 리액션(그룹 변형) + 파티클
   ★ 이 파일은 petland-life.js 뒤 · 마지막 <script> 로 로드되어 기존 W/UI 함수를 감싼다. */
window.CPL = window.CPL || {};
(function (D) {
  'use strict';
  const W = D.W = D.W || {};
  const UI = D.UI = D.UI || {};
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const qs = (s) => { try { return document.querySelector(s); } catch (e) { return null; } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const Sfx = () => window.GameAudio || {};
  const ai = () => W.cafeAI || { pets: [], selected: null };
  const pick = (a) => a[(Math.random() * a.length) | 0];

  /* ================================================================ 1) 배타 패널 상태 — 한 번에 패널 1개만 */
  const diet = { panel: null };
  let _dietBusy = false;
  function dietAttr() { try { if (document.body && document.body.setAttribute) document.body.setAttribute('data-cafe-panel', diet.panel || 'none'); } catch (e) {} }
  W.cafeDiet = {
    get panel() { return diet.panel; },
    /* 패널을 여는 동작: 나머지 패널은 전부 닫는다. name = 'top3' | 'food' | 'cook' | 'pet' | 'shop' | 'edit' | null */
    set(name) {
      if (_dietBusy) return diet.panel;
      name = name || null;
      _dietBusy = true;
      try {
        if (name !== 'top3') {
          try { if (W.cafeTop3State && W.cafeTop3State().open && W.cafeTop3Toggle) W.cafeTop3Toggle(false); } catch (e) {}
        }
        if (name !== 'food') {
          try { const b = qs('.cafe-bottom'); if (b && b.classList && b.classList.contains('open')) b.classList.remove('open'); } catch (e) {}
        }
        if (name !== 'pet') {
          let sel = null; try { sel = (W.cafeAI && W.cafeAI.selected != null) ? W.cafeAI.selected : ((W.cafeAIState && W.cafeAIState().selected) != null ? W.cafeAIState().selected : null); } catch (e) {}
          if (sel != null) { try { if (W.cafeDeselect) W.cafeDeselect(); } catch (e) {} }
        }
        diet.panel = name;
        dietAttr();
      } finally { _dietBusy = false; }
      return diet.panel;
    },
    /* 열려 있던 패널이 스스로 닫힐 때만 상태를 비운다 (다른 패널을 닫지 않음) */
    note(name, open) {
      if (_dietBusy) return diet.panel;
      if (open) { if (diet.panel !== name) return this.set(name); return diet.panel; }
      if (diet.panel === name) { diet.panel = null; dietAttr(); }
      return diet.panel;
    },
    close() { return this.set(null); }
  };

  /* ================================================================ 2) 카페 전용 토스트 — 상단 얇은 밝은 칩 1개 (최대 1줄 · 1.6s) */
  const _origToast = UI.toast;
  let _tT1 = 0, _tT2 = 0;
  const TOAST_MS = 1600;
  function cafeToast(text, cls, opts) {
    const layer = qs('#toastLayer'); if (!layer) return false;
    opts = opts || {};
    const dur = opts.duration > 0 ? Math.min(TOAST_MS, opts.duration) : TOAST_MS;
    while (layer.firstChild) layer.removeChild(layer.firstChild);
    const el = document.createElement('div');
    el.className = 'v9-toast cafe-top-toast ' + String(cls || '');
    el.textContent = String(text == null ? '' : text);
    layer.appendChild(el);
    UI._toastEl = el;
    const body = document.body;
    if (body && body.classList) body.classList.add('cafe-toasting');
    try { if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => el.classList.add('on')); else el.classList.add('on'); } catch (e) { try { el.classList.add('on'); } catch (er) {} }
    try { clearTimeout(_tT1); clearTimeout(_tT2); } catch (e) {}
    _tT1 = setTimeout(() => {
      try { el.classList.remove('on'); } catch (e) {}
      _tT2 = setTimeout(() => {
        try { el.remove(); } catch (e) {}
        if (body && body.classList) body.classList.remove('cafe-toasting');
      }, 200);
    }, dur);
    return true;
  }
  W.cafe3dToast = cafeToast;
  W.cafe3dToastMs = TOAST_MS;
  UI.toast = function (text, cls, opts) {
    if (D.app && D.app.mode === 'cafe') { try { if (cafeToast(text, cls, opts)) return; } catch (e) {} }
    return _origToast.apply(this, arguments);
  };

  /* ================================================================ 3) 중복 팝업 정리 — 카페 말풍선 1개 · 코인 팝 1개(순차) · 주문 배지 겹침 0 */
  const _origBubbleAt = UI.bubbleAt;
  if (typeof _origBubbleAt === 'function') {
    UI.bubbleAt = function (text, x, y, z, cam, dur) {
      if (D.app && D.app.mode === 'cafe') {
        try { const B = UI._bubbles; if (B && B.length) { for (let i = B.length - 1; i >= 0; i--) { try { B[i].el.remove(); } catch (e) {} } B.length = 0; } } catch (e) {}
      }
      return _origBubbleAt.apply(this, arguments);
    };
  }
  const _origFloat = UI.floatTextWorld;
  if (typeof _origFloat === 'function') {
    UI.floatTextWorld = function (text, x, y, z, color, cam, opt) {
      if (D.app && D.app.mode === 'cafe' && /코인/.test(String(text))) {
        if (F.active) return;                       /* 펫 포커스 중엔 코인 팝 생략(깔끔) — 적립은 그대로 */
        try { if (W.cafeTop3State && W.cafeTop3State().open) return; } catch (e) {}   /* 인기 3 펌침 중에도 코인 팝 생략(카드 글씨 안 가림) */
        try {
          const Fs = UI._floats || [];
          for (let i = Fs.length - 1; i >= 0; i--) { if (Fs[i]._coin) { try { Fs[i].el.remove(); } catch (e) {} Fs.splice(i, 1); } }
        } catch (e) {}
        const r = _origFloat.call(this, text, x, y + 0.65, z, color, cam, opt);
        try { const f = UI._floats && UI._floats[UI._floats.length - 1]; if (f) { f._coin = true; } } catch (e) {}
        return r;
      }
      return _origFloat.apply(this, arguments);
    };
  }
  function clearBubbles() {
    try { const B = UI._bubbles; if (B && B.length) { for (let i = B.length - 1; i >= 0; i--) { try { B[i].el.remove(); } catch (e) {} } B.length = 0; } } catch (e) {}
  }
  function clearFloats() {
    try {
      const Fs = UI._floats || [];
      for (let i = Fs.length - 1; i >= 0; i--) { if (Fs[i]._coin) { try { Fs[i].el.remove(); } catch (e) {} Fs.splice(i, 1); } }
      const Bs = UI._bubbles || [];
      for (let i = Bs.length - 1; i >= 0; i--) { try { Bs[i].el.remove(); } catch (e) {} }
      Bs.length = 0;
    } catch (e) {}
  }
  /* 주문 배지 2개가 겹치면 아래 배지를 위로 밀어 올린다 (프레임마다 원래 위치로 다시 놓이므로 매 프레임 재적용) */
  function declutterBadges() {
    let layer = null; try { layer = document.getElementById('cafeOrderLayer'); } catch (e) {}
    if (!layer) return 0;
    const list = [];
    const kids = layer.children || [];
    for (let i = 0; i < kids.length; i++) {
      const el = kids[i]; if (!el || !el.classList || !el.classList.contains('co-badge')) continue;
      if (!el.style || el.style.display === 'none') continue;
      const r = el.getBoundingClientRect ? el.getBoundingClientRect() : null; if (!r || r.width < 1) continue;
      list.push({ el, r });
    }
    if (list.length > 2) { for (let i = 2; i < list.length; i++) { try { list[i].el.style.display = 'none'; } catch (e) {} } list.length = 2; }
    if (list.length < 2) return 0;
    const a = list[0], b = list[1];
    const overlap = !(a.r.right + 6 <= b.r.left || b.r.right + 6 <= a.r.left || a.r.bottom + 6 <= b.r.top || b.r.bottom + 6 <= a.r.top);
    if (!overlap) return 0;
    const tf = b.el.style.transform || '';
    const m = tf.match(/translate\(\s*(-?[\d.]+)px\s*,\s*(-?[\d.]+)px\s*\)\s*$/);
    if (!m) return 0;
    const delta = Math.round(a.r.top - 8 - b.r.bottom);   /* <= 0 : 겹친 만큼 + 8px 여유 */
    if (delta >= 0) return 0;
    const ny = Math.round(parseFloat(m[2]) + delta);
    b.el.style.transform = tf.replace(/translate\(\s*(-?[\d.]+)px\s*,\s*(-?[\d.]+)px\s*\)\s*$/, 'translate(' + m[1] + 'px,' + ny + 'px)');
    return delta;
  }

  /* ================================================================ 4) 3D 리액션 — 순수 포즈 함수 (테스트 가능) */
  /* p: 0..1 정규화 시간 → { back, fwd, side, y, rx, ry, rz, sx, sy, sz } (미터 · 라디안 · 배율) */
  function cafe3dPose(act, p) {
    p = clamp(Number(p) || 0, 0, 1);
    const o = { back: 0, fwd: 0, side: 0, y: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1 };
    if (act === 'tease') {
      /* 시비 걸기 — 삐짐 뒷걸음 + 빠른 좌우 떨림 + 뒤로 젖힘 */
      const u = Math.min(1, p / 0.32);
      o.back = 0.36 * (1 - Math.pow(1 - u, 3));
      o.rx = p < 0.32 ? -0.24 * u : -0.24 * (1 - Math.min(1, (p - 0.32) / 0.6));
      const shake = p < 0.78 ? 1 : Math.max(0, (1 - p) / 0.22);
      o.rz = Math.sin(p * TAU * 9) * 0.13 * shake;
      o.side = Math.sin(p * TAU * 9) * 0.028 * shake;
      o.sy = 1 - 0.045 * Math.abs(Math.sin(p * TAU * 9)) * shake;
      o.sx = o.sz = 1 + 0.02 * Math.abs(Math.sin(p * TAU * 9)) * shake;
    } else if (act === 'trick') {
      /* 재롱 — 공중 점프 + Y축 360° 한 바퀴 빙글 */
      const jn = p < 0.72 ? p / 0.72 : 1;
      const j = p < 0.72 ? Math.sin(jn * Math.PI) : 0;
      o.y = 0.86 * j;
      o.ry = TAU * (p < 0.72 ? jn : 1);
      o.sx = o.sz = 1 + 0.05 * Math.sin(p * Math.PI);
      o.sy = 1 + 0.10 * j;
    } else if (act === 'pet') {
      /* 쓰다듬기 — 좌우 갸우뚱 · 몸 흔들림 */
      const damp = 1 - Math.pow(p, 3);
      o.rz = Math.sin(p * TAU * 2.5) * 0.20 * damp;
      o.rx = Math.sin(p * TAU * 2.5 + 0.6) * 0.10 * damp;
      o.sy = 1 + 0.045 * Math.sin(p * TAU * 2.5) * damp;
      o.sx = o.sz = 1 - 0.02 * Math.sin(p * TAU * 2.5) * damp;
    } else if (act === 'snack') {
      /* 간식 — 앞쪽으로 냠냠 2회 고개 숙이기 */
      const b1 = (p >= 0.08 && p <= 0.42) ? Math.sin(((p - 0.08) / 0.34) * Math.PI) : 0;
      const b2 = (p >= 0.52 && p <= 0.86) ? Math.sin(((p - 0.52) / 0.34) * Math.PI) : 0;
      const b = Math.max(b1, b2);
      o.rx = 0.44 * b;
      o.sy = 1 - 0.10 * b;
      o.sx = o.sz = 1 + 0.04 * b;
      o.y = -0.03 * b;
    } else if (act === 'play') {
      /* 놀아주기 — 신나는 2연속 통통 점프 */
      const j1 = p < 0.42 ? Math.sin((p / 0.42) * Math.PI) : 0;
      const j2 = (p >= 0.5 && p < 0.95) ? Math.sin(((p - 0.5) / 0.45) * Math.PI) : 0;
      o.y = 0.56 * Math.max(j1, j2);
      o.ry = j1 > 0 ? 0.35 * j1 : (j2 > 0 ? -0.35 * j2 : 0);
      const land = (p >= 0.42 && p < 0.5) || p >= 0.95 ? 1 : 0;
      o.sy = 1 - 0.10 * land + 0.07 * (j1 + j2);
      o.sx = o.sz = 1 + 0.06 * land - 0.03 * (j1 + j2);
    }
    return o;
  }
  const RXN = {
    tease: { dur: 1.20, clip: 'attack', label: '시비 걸기' },
    trick: { dur: 1.30, clip: 'cheer', label: '재롱' },
    pet:   { dur: 1.15, clip: 'cheer', label: '쓰다듬기' },
    snack: { dur: 1.20, clip: 'eat', label: '간식' },
    play:  { dur: 1.30, clip: 'cheer', label: '놀아주기' }
  };
  const CUES = {
    tease: [
      { at: 0.00, kind: 'emote', emote: 'anger' },
      { at: 0.02, kind: 'burst', hy: 0.70, opt: { color: 0xff6a3c, count: 12, speed: 1.6, up: 2.9, size: 0.28, life: 0.55, tex: 'flame_02' } },
      { at: 0.22, kind: 'burst', hy: 0.86, opt: { color: 0xff3d3d, count: 10, speed: 1.8, up: 2.2, size: 0.22, life: 0.45, tex: 'spark_01' } },
      { at: 0.40, kind: 'burst', hy: 0.94, opt: { color: 0xffe4d6, count: 7, speed: 1.0, up: 2.0, size: 0.34, life: 0.70, tex: 'smoke_03' } },
      { at: 0.66, kind: 'burst', hy: 0.98, opt: { color: 0xffd2c0, count: 6, speed: 0.9, up: 1.8, size: 0.32, life: 0.65, tex: 'smoke_03' } }
    ],
    trick: [
      { at: 0.04, kind: 'emote', emote: 'music' },
      { at: 0.05, kind: 'burst', hy: 0.60, opt: { color: 0x7fe9ff, count: 12, speed: 1.9, up: 2.4, size: 0.24, life: 0.60, tex: 'star_06' } },
      { at: 0.42, kind: 'emote', emote: 'music' },
      { at: 0.50, kind: 'burst', hy: 0.72, opt: { color: 0xffe066, count: 14, speed: 2.0, up: 2.6, size: 0.26, life: 0.62, tex: 'star_06' } }
    ],
    pet: [
      { at: 0.04, kind: 'emote', emote: 'heart' },
      { at: 0.05, kind: 'burst', hy: 0.62, opt: { color: 0xff7ab8, count: 10, speed: 1.0, up: 1.9, size: 0.24, life: 0.72, tex: 'spark_01', grav: 1.2 } },
      { at: 0.42, kind: 'emote', emote: 'heart' },
      { at: 0.46, kind: 'burst', hy: 0.66, opt: { color: 0xff9ad0, count: 10, speed: 1.1, up: 2.0, size: 0.26, life: 0.72, tex: 'spark_01', grav: 1.0 } }
    ],
    snack: [
      { at: 0.14, kind: 'burst', hy: 0.46, opt: { color: 0xffd45e, count: 10, speed: 1.2, up: 0.7, size: 0.18, life: 0.50, tex: 'star_08', grav: 7.5 } },
      { at: 0.58, kind: 'burst', hy: 0.44, opt: { color: 0xffe27a, count: 12, speed: 1.3, up: 0.8, size: 0.19, life: 0.52, tex: 'star_08', grav: 7.5 } },
      { at: 0.86, kind: 'emote', emote: 'heart' }
    ],
    play: [
      { at: 0.03, kind: 'emote', emote: 'star' },
      { at: 0.05, kind: 'burst', hy: 0.45, opt: { color: 0xffe066, count: 14, speed: 2.2, up: 2.6, size: 0.26, life: 0.60, tex: 'star_06' } },
      { at: 0.50, kind: 'emote', emote: 'music' },
      { at: 0.52, kind: 'burst', hy: 0.50, opt: { color: 0x9be8ff, count: 16, speed: 2.4, up: 2.8, size: 0.28, life: 0.64, tex: 'star_06' } }
    ]
  };
  W.cafe3dPose = cafe3dPose;
  W.cafe3dCues = function (act) { return JSON.parse(JSON.stringify(CUES[act] || [])); };
  W.cafe3dActs = function () { return ['tease', 'play', 'trick', 'snack', 'pet']; };

  /* ================================================================ 5) 포커스 · 카메라 클로즈업 · 리액션 엔진 */
  const F = { active: false, uid: null, k: 0, baseRy: 0, anchor: { x: 0, z: 0 }, cp: null };
  const RX = { act: null, uid: null, t: 0, dur: 0, fired: null, cp: null, anchor: null, baseRy: 0 };
  const LINE = { text: '', t: 0 };
  const PLOG = { n: 0, emote: 0, last: null, badgeShift: 0 };
  let _barT = 0;

  function getFocusCp() {
    const Cf = W.cafe; if (!Cf || !Cf.pets) return null;
    for (let i = 0; i < Cf.pets.length; i++) if (Cf.pets[i].uid === F.uid) return Cf.pets[i];
    return null;
  }
  function guardPlay(cp) {
    if (!cp || !cp.pet || cp.pet._cafeGuard) return;
    try {
      const api = cp.pet; const orig = api.play;
      api._cafeOrigPlay = orig.bind(api);
      api._cafeGuard = true;
      api.play = function (name, o) { if (RX.act && (name === 'idle' || name === 'walk')) return; return api._cafeOrigPlay(name, o); };
    } catch (e) {}
  }
  function restorePlay(cp) {
    if (!cp || !cp.pet || !cp.pet._cafeGuard) return;
    try { const api = cp.pet; if (api._cafeOrigPlay) api.play = api._cafeOrigPlay; delete api._cafeGuard; } catch (e) {}
  }
  function resetPet(cp) {
    if (!cp || !cp.pet || !cp.pet.group) return;
    try {
      const g = cp.pet.group;
      g.position.set(cp.x, 0, cp.z);
      g.rotation.set(0, F.baseRy, 0);
      g.scale.set(1, 1, 1);
    } catch (e) {}
  }

  W.cafe3dFocusEnter = function (uid) {
    const Cf = W.cafe; const cp = Cf && Cf.pets ? Cf.pets.find(q => q.uid === uid) : null;
    if (!cp) return false;
    if (F.cp && F.cp !== cp) restorePlay(F.cp);
    endReaction(false);
    F.active = true; F.uid = uid; F.cp = cp;
    try { if (cp.pet && cp.pet.group) F.baseRy = cp.pet.group.rotation.y || 0; } catch (e) { F.baseRy = 0; }
    F.anchor = { x: cp.x, z: cp.z };
    guardPlay(cp);
    clearBubbles(); clearFloats();
    LINE.text = ''; LINE.t = 0;
    try { if (document.body && document.body.classList) document.body.classList.add('cafe-pet-focus'); } catch (e) {}
    return true;
  };
  W.cafe3dFocusExit = function () {
    const was = F.active || F.uid != null;
    F.active = false;
    try { if (document.body && document.body.classList) document.body.classList.remove('cafe-pet-focus'); } catch (e) {}
    endReaction(false);
    restorePlay(F.cp);
    resetPet(F.cp);
    F.cp = null;
    LINE.text = ''; LINE.t = 0;
    try { const le = document.getElementById('cafePetLine'); if (le) le.remove(); } catch (e) {}
    return was;
  };
  W.cafe3dFocus = F;

  /* 카메라 클로즈업 목표점 — 펫 정면 3/4 시점 · 화면 중앙에 3D 펫이 시원하게 (fov 48) */
  W.cafe3dCamTarget = function (cp, ry, petH) {
    const h = Math.max(0.5, Number(petH) || 0.78);
    const dist = clamp(2.45 * h / 0.80, 2.2, 3.7);
    const fov = 48;
    const pitch = 0.14;
    const yaw = (Number(ry) || 0) + 0.30;
    const dh = Math.cos(pitch) * dist;
    const x = cp.x + Math.sin(yaw) * dh;
    const z = cp.z + Math.cos(yaw) * dh;
    const lookY = h * 0.56;
    const y = lookY + Math.sin(pitch) * dist * 0.6 + h * 0.22;
    return { x: x, y: y, z: z, lookX: cp.x, lookY: lookY, lookZ: cp.z, fov: fov, dist: dist };
  };

  function applyPose(cp, pose, anchor, baseRy) {
    if (!cp || !cp.pet || !cp.pet.group) return;
    const g = cp.pet.group;
    const fx = Math.sin(baseRy), fz = Math.cos(baseRy);
    const along = (pose.fwd || 0) - (pose.back || 0);
    const side = pose.side || 0;
    g.position.set(anchor.x + fx * along + fz * side, pose.y || 0, anchor.z + fz * along - fx * side);
    g.rotation.set(pose.rx || 0, baseRy + (pose.ry || 0), pose.rz || 0);
    g.scale.set(pose.sx == null ? 1 : pose.sx, pose.sy == null ? 1 : pose.sy, pose.sz == null ? 1 : pose.sz);
  }
  function startReaction(cp, act) {
    if (!cp || !RXN[act]) return false;
    endReaction(false);
    RX.act = act; RX.uid = cp.uid; RX.t = 0; RX.dur = RXN[act].dur; RX.fired = {}; RX.cp = cp;
    RX.anchor = { x: cp.x, z: cp.z };
    try { RX.baseRy = (cp.pet && cp.pet.group) ? (F.uid === cp.uid ? F.baseRy : (cp.pet.group.rotation.y || 0)) : 0; } catch (e) { RX.baseRy = 0; }
    try { if (cp.pet && cp.pet.setState) cp.pet.setState(RXN[act].clip, { restart: true }); } catch (e) {}
    return true;
  }
  function endReaction(finished) {
    if (!RX.act) return;
    const cp = RX.cp;
    RX.act = null; RX.uid = null; RX.t = 0; RX.fired = null; RX.cp = null;
    if (cp && cp.pet && cp.pet.group) {
      try {
        const g = cp.pet.group;
        g.rotation.set(0, RX.baseRy || 0, 0); g.scale.set(1, 1, 1);
        g.position.set(cp.x, 0, cp.z);
        if (finished && cp.pet.setState) cp.pet.setState('idle');
      } catch (e) {}
    }
  }
  function fireCue(cp, cue, act) {
    const Cf = W.cafe; if (!cp || !Cf) return;
    const h = (cp.pet && cp.pet.height) || 0.78;
    const g = cp.pet && cp.pet.group;
    const gy = (RX.act && RX.cp === cp) ? (g ? g.position.y : 0) : 0;
    if (cue.kind === 'burst') {
      if (Cf.fx && Cf.fx.burst) {
        const o = Object.assign({}, cue.opt);
        Cf.fx.burst(cp.x, gy + h * (cue.hy == null ? 0.72 : cue.hy), cp.z, o);
        PLOG.n++; PLOG.last = { act: act, tex: o.tex, color: o.color, count: o.count };
      }
    } else if (cue.kind === 'emote') {
      if (UI.emoteAt && Cf.cam) {
        /* 포커스 클로즈업에선 머리 바로 위(상단 VIP 카드 안 가림) · 일반 시점은 기존 높이 */
        const ey = gy + (F.active && F.uid === cp.uid ? h * 0.94 : h + 0.30);
        try { UI.emoteAt(cue.emote, cp.x, ey, cp.z, Cf.cam, 1.3); PLOG.emote++; } catch (e) {}
      }
    }
  }

  /* 포커스 중 짧은 대사 — 독 바로 위 1줄 칩 */
  function focusLine(text) {
    LINE.text = String(text || ''); LINE.t = 2.8;
    const el = document.getElementById('cafePetLine');
    if (el) { el.textContent = '“' + LINE.text + '”'; }
    else { W.renderCafePetCard(); }
  }

  /* ---------------- renderCafePetCard → 슬림 하단 액션 독 ---------------- */
  function actBtn(act, ico, label) {
    const ic = (typeof UI.icon === 'function') ? UI.icon(ico) : '';
    return '<button type="button" class="cd-act" data-pet-act="' + act + '">' + ic + '<span>' + label + '</span></button>';
  }
  W.renderCafePetCard = function () {
    const el = document.getElementById('cafePetCard'); if (!el) return;
    const st = (W.cafeAIState) ? W.cafeAIState() : null;
    const p = st && st.selected != null && st.pets ? st.pets.find(q => q.uid === st.selected) : null;
    if (!p) { el.classList.remove('on', 'cafe-dock'); el.innerHTML = ''; el.setAttribute('aria-hidden', 'true'); return; }
    let ent = null; try { ent = D.petByUid ? D.petByUid(p.uid) : null; } catch (e) {}
    const ko = (ent && D.PETS && D.PETS[ent.key] && D.PETS[ent.key].ko) || p.key || '펫';
    const lvl = (ent && ent.lvl) || 1;
    const n = p.needs || {};
    const bar = (label, v, cls) => '<div class="cd-need ' + cls + '"><span>' + label + '</span><i><em style="width:' + Math.round(clamp(Number(v) || 0, 0, 100)) + '%"></em></i></div>';
    const lineTxt = LINE.text || p.line || '';
    el.innerHTML =
      (lineTxt ? '<div class="cd-line" id="cafePetLine">“' + esc(lineTxt) + '”</div>' : '') +
      '<div class="cd-top">' +
        '<div class="cd-id"><b>' + esc(ko) + '</b><em>Lv.' + lvl + '</em><span>' + esc(p.traitKo || '') + ' · 기분 ' + Math.round(Number(p.mood) || 0) + '%</span></div>' +
        '<div class="cd-needs">' + bar('배고픔', n.hunger, 'hunger') + bar('재미', n.fun, 'fun') + bar('사회', n.social, 'social') + bar('에너지', n.energy, 'energy') + '</div>' +
        '<button type="button" class="cd-close" id="cafePetClose" aria-label="닫기">' + ((UI.ICON && UI.ICON.close) || '✕') + '</button>' +
      '</div>' +
      '<div class="cd-acts">' +
        actBtn('tease', 'anger', '시비 걸기') + actBtn('play', 'spark', '놀아주기') + actBtn('trick', 'music', '재롱') + actBtn('snack', 'snack', '간식') + actBtn('pet', 'heart', '쓰다듬기') +
      '</div>';
    el.classList.add('on', 'cafe-dock');
    el.setAttribute('aria-hidden', 'false');
  };
  /* 게이지·기분 실시간 갱신 (0.25s 스로틀) — 전체 재렌더 없이 폭만 */
  function updateDockBars() {
    const el = document.getElementById('cafePetCard'); if (!el || !el.classList || !el.classList.contains('on')) return;
    const st = (W.cafeAIState) ? W.cafeAIState() : null;
    const p = st && st.selected != null && st.pets ? st.pets.find(q => q.uid === st.selected) : null;
    if (!p || !p.needs) return;
    const map = { hunger: '.cd-need.hunger em', fun: '.cd-need.fun em', social: '.cd-need.social em', energy: '.cd-need.energy em' };
    Object.keys(map).forEach(k => { const b = el.querySelector(map[k]); if (b) b.style.width = Math.round(clamp(p.needs[k], 0, 100)) + '%'; });
    const sp = el.querySelector('.cd-id span');
    if (sp) sp.textContent = (p.traitKo || '') + ' · 기분 ' + Math.round(p.mood || 0) + '%';
  }

  /* ---------------- W.cafeBubble — 포커스 중엔 말풍선 전부 비우고, 선택 펫 대사는 독 칩으로 ---------------- */
  const _origCafeBubble = W.cafeBubble;
  W.cafeBubble = function (cp, text) {
    if (!cp || !text) return;
    const sel = ai().selected;
    if (sel != null) {
      if (cp.uid === sel) {
        if (D.game && D.game.settings && D.game.settings.showBubbles === false) return;
        const p = ai().pets.find(q => q.uid === sel); if (p) p.line = String(text);
        focusLine(String(text));
      }
      return;
    }
    return _origCafeBubble.apply(this, arguments);
  };

  /* ---------------- W.cafeInteract — 5종 상호작용 + 진짜 3D 리액션 ---------------- */
  W.cafeInteract = function (uid, act) {
    const Cf = W.cafe; const A = ai();
    const p = A.pets.find(q => q.uid === uid); const cp = Cf && Cf.pets ? Cf.pets.find(q => q.uid === uid) : null;
    if (!p || !cp) return { ok: false };
    const CH = D.PET_CHATTER || {};
    const g = D.game || {}; let line = '', res = { ok: true, action: act };
    if (act === 'tease') { p.needs.fun = clamp(p.needs.fun + 14, 0, 100); p.mood = clamp(p.mood - (p.trait === 'grumpy' ? 6 : 2), 0, 100); line = pick(CH.quarrel || ['흥!']); }
    else if (act === 'play') { p.needs.fun = clamp(p.needs.fun + 28, 0, 100); p.needs.energy = clamp(p.needs.energy - 8, 0, 100); p.mood = clamp(p.mood + 8, 0, 100); line = pick(CH.trick || ['신난다!']); }
    else if (act === 'trick') { p.needs.fun = clamp(p.needs.fun + 18, 0, 100); p.needs.social = clamp(p.needs.social + 12, 0, 100); p.mood = clamp(p.mood + 6, 0, 100); line = pick(CH.trick || ['빙그르르~']); }
    else if (act === 'snack') {
      if ((g.snacks || 0) > 0) {
        g.snacks -= 1; p.needs.hunger = clamp(p.needs.hunger + 40, 0, 100); p.mood = clamp(p.mood + 10, 0, 100);
        try { D.save && D.save(); } catch (e) {} try { UI.refreshHud && UI.refreshHud(); } catch (e) {}
        line = pick(['냠냠! 주인님 최고!!', '이 간식… 사랑해요!', '와아! 하나 더 줘요!']);
        if (Math.random() < 0.35) line = pick(CH.roast || [line]);
      } else { line = '간식이 없잖아요… 주인님!'; }
    }
    else if (act === 'pet') { p.needs.social = clamp(p.needs.social + 20, 0, 100); p.mood = clamp(p.mood + 12, 0, 100); line = pick(CH.affection || ['행복해~']); }
    else { return { ok: false, reason: 'act' }; }
    p.line = line;
    /* 진짜 3D 리액션 시작 (그룹 점프·빙글·떨림·갸우뚱 + 파티클) */
    startReaction(cp, act);
    if (A.selected === uid) focusLine(line); else W.cafeBubble(cp, line);
    try {
      const S = Sfx();
      const key = act === 'tease' ? 'bonk' : act === 'snack' ? 'harvest' : 'petHappy';
      if (S[key]) S[key]();
    } catch (e) {}
    res.line = line; res.mood = p.mood; res.needs = Object.assign({}, p.needs); res.reaction = act;
    W.renderCafePetCard();
    return res;
  };

  /* ---------------- updateCafeAI 래퍼 — 포커스된 펫은 제자리에 고정 ---------------- */
  const _origAI = W.updateCafeAI;
  if (typeof _origAI === 'function') {
    W.updateCafeAI = function (dt) {
      let cp = null, p = null;
      if (F.active && F.uid != null) {
        cp = getFocusCp(); p = cp ? ai().pets.find(q => q.uid === F.uid) : null;
        if (cp && p) {
          try {
            cp.x = F.anchor.x; cp.z = F.anchor.z; cp.tx = F.anchor.x; cp.tz = F.anchor.z; cp.wait = 999; cp._decT = 1; cp._actT = 1;
            p.target = null; p.cur = null; if (p.action !== 'idle') { p.action = 'idle'; p.actionT = 0; }
          } catch (e) {}
        }
      }
      const r = _origAI.apply(this, arguments);
      if (cp) { try { cp.x = F.anchor.x; cp.z = F.anchor.z; cp.tx = F.anchor.x; cp.tz = F.anchor.z; cp.wait = 999; } catch (e) {} }
      /* 포커스 중 다른 펫은 클로즈업 무대 밖으로 스스로 비켜나게 (시야 가림 방지) */
      if (F.active && F.uid != null && W.cafe && W.cafe.pets) {
        try {
          for (let i = 0; i < W.cafe.pets.length; i++) {
            const o = W.cafe.pets[i]; if (!o || o.uid === F.uid) continue;
            const dx = o.x - F.anchor.x, dz = o.z - F.anchor.z, d = Math.hypot(dx, dz);
            if (d < 1.7) {
              const ux = d > 0.01 ? dx / d : 1, uz = d > 0.01 ? dz / d : 0;
              let nx = F.anchor.x + ux * 2.4, nz = F.anchor.z + uz * 2.4;
              if (W.cafePushOut) { const po = W.cafePushOut(nx, nz, 0.3); nx = po[0]; nz = po[1]; }
              o.tx = nx; o.tz = nz; o.wait = Math.min(o.wait || 1, 0.5);
            }
          }
        } catch (e) {}
      }
      return r;
    };
  }

  /* ---------------- updateCafe 래퍼 — 리액션 포즈 · 카메라 클로즈업 · 정리 ---------------- */
  let TV1 = null, TV2 = null, TV3 = null, TQ1 = null, TQ2 = null, TM1 = null;
  function ensureTemps() {
    const T = window.THREE; if (!T || !T.Vector3) return false;
    if (!TV1) { TV1 = new T.Vector3(); TV2 = new T.Vector3(); TV3 = new T.Vector3(); TQ1 = new T.Quaternion(); TQ2 = new T.Quaternion(); TM1 = new T.Matrix4(); }
    return true;
  }
  const _origUpdateCafe = W.updateCafe;
  if (typeof _origUpdateCafe === 'function') {
    W.updateCafe = function (dt) {
      const r = _origUpdateCafe.apply(this, arguments);
      try { cafe3dPost(dt || 0.016); } catch (e) { try { console.warn && console.warn('cafe3d', e); } catch (er) {} }
      return r;
    };
  }
  function cafe3dPost(dt) {
    const Cf = W.cafe; if (!Cf || !Cf.cam) return;
    if (!(D.app && D.app.mode === 'cafe')) {
      if (F.active || F.k > 0) { W.cafe3dFocusExit(); F.uid = null; F.k = 0; }
      if (diet.panel) W.cafeDiet.set(null);
      try { if (VR.active) { VR.pendingClear = true; VR.holdPanel = true; finishVipReaction(); } } catch (e) {}
      return;
    }
    try { watchCookNode(); } catch (e) {}
    const cam = Cf.cam;
    const okT = ensureTemps();
    /* 1) 원래 카페 카메라(이번 프레임 계산값) 저장 */
    const bx = cam.position.x, by = cam.position.y, bz = cam.position.z, bfov = cam.fov;
    if (okT) { TQ1.set(cam.quaternion.x, cam.quaternion.y, cam.quaternion.z, cam.quaternion.w); }

    const cpFocus = (F.uid != null) ? getFocusCp() : null;

    /* 2) 리액션 포즈 (선택 펫이 아니어도 진행) */
    if (RX.act) {
      const rcp = RX.cp;
      if (!rcp || !rcp.pet || !rcp.pet.group) { endReaction(false); }
      else {
        RX.t += dt;
        const p = clamp(RX.t / RX.dur, 0, 1);
        applyPose(rcp, cafe3dPose(RX.act, p), RX.anchor, RX.baseRy);
      }
    } else if (cpFocus && F.active && cpFocus.pet && cpFocus.pet.group) {
      /* 포커스 대기 자세 — 제자리 고정 + 잔잔한 숨쉬기 */
      applyPose(cpFocus, { back: 0, fwd: 0, side: 0, y: 0.025 + 0.02 * Math.sin((Cf.t || 0) * 2.6), rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1 }, F.anchor, F.baseRy);
    }

    /* 3) 카메라 클로즈업 lerp (열림 k→1 · 닫힘 k→0) */
    const wantK = F.active ? 1 : 0;
    F.k += (wantK - F.k) * Math.min(1, dt * 9);
    if (!F.active && F.k < 0.02) { F.k = 0; F.uid = null; }
    if (okT && F.k > 0.001 && F.uid != null && cpFocus && cpFocus.pet) {
      const h = cpFocus.pet.height || 0.78;
      const tg = W.cafe3dCamTarget(cpFocus, F.baseRy, h);
      const e = F.k * F.k * (3 - 2 * F.k);
      const px = bx + (tg.x - bx) * e, py = by + (tg.y - by) * e, pz = bz + (tg.z - bz) * e;
      TV1.set(px, py, pz); TV2.set(tg.lookX, tg.lookY, tg.lookZ); TV3.set(0, 1, 0);
      TM1.lookAt(TV1, TV2, TV3);
      TQ2.setFromRotationMatrix(TM1);
      TQ1.slerp(TQ2, e);
      cam.position.set(px, py, pz); cam.quaternion.copy(TQ1);
      cam.fov = bfov + (tg.fov - bfov) * e; cam.updateProjectionMatrix();
    }

    /* 4) 리액션 파티클 큐 — 카메라 확정 뒤 발사(이모트가 새 카메라로 투영) */
    if (RX.act && RX.cp) {
      const cues = CUES[RX.act] || [];
      for (let i = 0; i < cues.length; i++) {
        if (!RX.fired[i] && RX.t >= cues[i].at) { RX.fired[i] = true; fireCue(RX.cp, cues[i], RX.act); }
      }
      if (RX.t >= RX.dur) endReaction(true);
    }

    /* 5) 대사 칩 만료 · 독 게이지 갱신 */
    if (LINE.t > 0) {
      LINE.t -= dt;
      if (LINE.t <= 0) {
        LINE.text = '';
        const le = document.getElementById('cafePetLine'); if (le) le.remove();
        const sel = ai().selected; const pp = sel != null ? ai().pets.find(q => q.uid === sel) : null; if (pp) pp.line = '';
      }
    }
    _barT -= dt;
    if (_barT <= 0) { _barT = 0.25; try { updateDockBars(); } catch (e) {} }

    /* 6) 주문 배지 겹침 정리 */
    PLOG.badgeShift = declutterBadges();

    /* 7) v151 — 대접! 미니게임 4단계 옵저버 + VIP 손님 기쁨/시무룩 반응 진행 */
    try { updateVipReaction(dt); } catch (e) {}
    try { watchCookNode(); } catch (e) {}
  }

  /* 카페 입장(초기화) — 열려 있던 패널·포커스·리액션 전부 리셋 */
  const _origAIInit = W.cafeAIInit;
  if (typeof _origAIInit === 'function') {
    W.cafeAIInit = function () {
      try { if (F.active || F.uid != null) { W.cafe3dFocusExit(); } } catch (e) {}
      try { endReaction(false); } catch (e) {}
      F.k = 0; F.uid = null; F.cp = null; LINE.text = ''; LINE.t = 0;
      try { if (document.body && document.body.classList) document.body.classList.remove('cafe-pet-focus', 'cafe-toasting'); } catch (e) {}
      const r = _origAIInit.apply(this, arguments);
      try { diet.panel = null; dietAttr(); if (W.cafeTop3State && W.cafeTop3State().open && W.cafeTop3Toggle) W.cafeTop3Toggle(false); } catch (e) {}
      try { W.renderCafePetCard(); } catch (e) {}
      try { syncTop3Chip(); } catch (e) {}
      return r;
    };
  }

  /* ================================================================ 6) v145(#64984): 접힌 '오늘의 인기 3 · 메뉴' 바 → 초경량 코너 칩
     · 접힌 상태(.collapsed)의 라벨만 '인기 3' 으로 — 펼친 카드(TOP3.open)와 petland-life.js 마크업·동작은 그대로
     · petland-life.js 가 접기/펼치기·재진입 때 innerHTML 을 다시 그리므로 #cafeTop3 DOM 을 감시해 라벨을 되돌린다 */
  const CHIP_LABEL = '인기 3';
  const CHIP_ARIA = '인기 3 · 메뉴 펼치기';
  let _chipObsEl = null;
  function syncTop3Chip() {
    let el = null; try { el = document.getElementById('cafeTop3'); } catch (e) {}
    if (!el || !el.querySelector) return false;
    if (el !== _chipObsEl) {
      _chipObsEl = el;
      try {
        if (typeof MutationObserver === 'function') {
          new MutationObserver(() => { try { syncTop3Chip(); } catch (e) {} }).observe(el, { childList: true });
        }
      } catch (e) {}
    }
    let b = null; try { b = el.querySelector('.ct3-bar b'); } catch (e) {}
    if (!b) return false;
    const btn = b.parentElement;
    let changed = false;
    if (b.textContent !== CHIP_LABEL) { b.textContent = CHIP_LABEL; changed = true; }
    if (btn && btn.getAttribute && btn.getAttribute('aria-label') !== CHIP_ARIA) { btn.setAttribute('aria-label', CHIP_ARIA); changed = true; }
    if (btn && btn.classList && !btn.classList.contains('ct3-chip')) btn.classList.add('ct3-chip');
    return changed;
  }
  W.cafe3dChipLabel = CHIP_LABEL;
  W.cafe3dSyncChip = syncTop3Chip;
  try { syncTop3Chip(); } catch (e) {}
  const _origTop3Toggle = W.cafeTop3Toggle;
  if (typeof _origTop3Toggle === 'function') {
    W.cafeTop3Toggle = function () {
      const r = _origTop3Toggle.apply(this, arguments);
      try { syncTop3Chip(); } catch (e) {}
      return r;
    };
  }

  /* 헬퍼(테스트/디버그) */
  W.cafe3dState = function () {
    const cam = W.cafe && W.cafe.cam;
    return {
      focus: !!F.active, focusUid: F.active || F.k > 0 ? F.uid : null, blendK: +F.k.toFixed(3),
      anchor: { x: F.anchor.x, z: F.anchor.z }, baseRy: F.baseRy,
      reaction: RX.act ? { act: RX.act, t: +RX.t.toFixed(3), dur: RX.dur, uid: RX.uid } : null,
      line: LINE.text, diet: diet.panel,
      cam: cam ? { fov: +(+cam.fov).toFixed(2), x: +cam.position.x.toFixed(2), y: +cam.position.y.toFixed(2), z: +cam.position.z.toFixed(2) } : null,
      particles: { bursts: PLOG.n, emotes: PLOG.emote, last: PLOG.last },
      badgeShift: PLOG.badgeShift
    };
  };
  W.cafe3dResetStats = function () { PLOG.n = 0; PLOG.emote = 0; PLOG.last = null; PLOG.badgeShift = 0; };
  W.cafe3dSim = function (dt, cp) {   /* 테스트 전용: post 없이 리액션 포즈 진행 */
    if (!RX.act) return null;
    RX.t += dt; const p = clamp(RX.t / RX.dur, 0, 1);
    return { act: RX.act, p: p, pose: cafe3dPose(RX.act, p) };
  };

  /* ================================================================ 7) ?v=170 병렬 6 — 실기기 44114 · 44116 · 44118 · #67008 · #67020 · #67032
     카페 전용 파일(petland-cafe-3d.js · style-v144-cafe.css)만 수정 — 마지막 로드 스크립트로 W/UI 를 감싼다. */

  /* ---------------- 7-1) 가구 GLB 로더 복구 (#67032)
     v121 몬스터 통합(1b7c8ee)에서 W.loadAll 의 `D.FURNITURE.forEach(... W.ASSETS.furn[f.id] = g)` 줄이 빠졌다.
     → W.ASSETS.furn[id] 가 없어 W.rebuildCafeFurniture 가 전부 return (배치해도 3D 메쉬 0)
     → W.bakeThumbs 도 가구 썸네일을 못 구워 트레이가 같은 집 이모지로만 표시. 여기서 복구한다. */
  const FURN_LOAD = { started: false, settled: false, total: 0, done: 0, failed: 0 };
  function furnAssetMap() {
    if (!W.ASSETS) W.ASSETS = { pets: {}, furn: {}, kk: {}, vfx: {}, hero: null };
    if (!W.ASSETS.furn) W.ASSETS.furn = {};
    return W.ASSETS.furn;
  }
  function onFurnitureAssetsReady() {
    FURN_LOAD.settled = true;
    try { if (typeof W.bakeThumbs === 'function') W.bakeThumbs(); } catch (e) {}
    try {
      if (W.cafe && W.cafe.furnGroup && typeof W.rebuildCafeFurniture === 'function') {
        const sel = (UI && UI._cafeSelSlot) || (W.cafeAI && W.cafeAI.editSel && W.cafeAI.editSel.slot) || null;
        W.rebuildCafeFurniture();
        if (sel && typeof W.cafeEditReselect === 'function') W.cafeEditReselect(sel);
      }
    } catch (e) {}
    try { if (typeof UI.cafeTrayRender === 'function' && document.getElementById('cafeTray')) UI.cafeTrayRender(); } catch (e) {}
  }
  function loadCafeFurnitureAssets() {
    if (FURN_LOAD.started) return FURN_LOAD;
    FURN_LOAD.started = true;
    try {
      const list = (D.FURNITURE || []); const T = window.THREE; const map = furnAssetMap();
      FURN_LOAD.total = list.length;
      if (!list.length) { FURN_LOAD.settled = true; return FURN_LOAD; }
      if (!T || typeof T.GLTFLoader !== 'function') { FURN_LOAD.settled = true; return FURN_LOAD; }
      const loader = new T.GLTFLoader();
      const finish = (f, g) => {
        if (g) map[f.id] = g; else FURN_LOAD.failed++;
        FURN_LOAD.done++;
        if (FURN_LOAD.done >= FURN_LOAD.total) onFurnitureAssetsReady();
      };
      list.forEach(f => {
        if (!f || !f.id) return;
        if (map[f.id]) { FURN_LOAD.done++; if (FURN_LOAD.done >= FURN_LOAD.total) onFurnitureAssetsReady(); return; }
        try { loader.load(f.file, g => finish(f, g), undefined, () => finish(f, null)); } catch (e) { finish(f, null); }
      });
    } catch (e) { FURN_LOAD.settled = true; }
    return FURN_LOAD;
  }
  W.cafe151FurnitureLoad = loadCafeFurnitureAssets;
  W.cafe151FurnitureLoadState = function () { return Object.assign({}, FURN_LOAD, { assets: Object.keys(furnAssetMap()).length }); };

  /* ---------------- 7-2) 가구 원하는 위치 배치 · 이동 · 자동 배치 (#67032) */
  const PLACE = { pending: null, snap: 0.5, bx: 6.0, bzMin: -4.2, bzMax: 4.4 };
  const FURN_R = {
    rug: 1.3, chair: 0.45, table: 0.62, plant: 0.45, lamp: 0.42, burger: 0.45, shelf: 0.62, counter: 0.78,
    sofa: 0.86, bed: 1.0, books: 0.68, ptable: 0.48, cushion: 0.34, stove: 0.68, armchair: 0.78,
    gtable: 0.62, sweet: 0.45, treatstand: 0.68, melonpot: 0.42, molehill: 0.34
  };
  function furnRadius(id) { return FURN_R[id] || 0.5; }
  function snapCoord(x, z) {
    const nx = Number(x), nz = Number(z);
    const sx = Math.max(-PLACE.bx, Math.min(PLACE.bx, Math.round((isFinite(nx) ? nx : 0) / PLACE.snap) * PLACE.snap));
    const sz = Math.max(PLACE.bzMin, Math.min(PLACE.bzMax, Math.round((isFinite(nz) ? nz : 0) / PLACE.snap) * PLACE.snap));
    return { x: +sx.toFixed(2), z: +sz.toFixed(2) };
  }
  function furnSlotsOf() { const g = D.game || (D.game = {}); if (!g.furnSlots || typeof g.furnSlots !== 'object') g.furnSlots = {}; if (!g.furniturePos || typeof g.furniturePos !== 'object') g.furniturePos = {}; if (!g.furnitureRot || typeof g.furnitureRot !== 'object') g.furnitureRot = {}; return g; }
  function firstFreeSlotFor(kind) {
    const g = furnSlotsOf(); const arr = (kind === 'floor' ? D.FLOOR_SLOTS : D.CORNER_SLOTS) || []; const pre = kind === 'floor' ? 'f' : 'c';
    for (let i = 0; i < arr.length; i++) { const k = pre + i; if (!g.furnSlots[k]) return k; }
    return null;
  }
  function afterFurnitureChange(slot, newId) {
    /* 빈 슬롯에 남은 옛 좌표·회전 정리 (보관·이동 뒤 새 가구가 옛 자리로 튀지 않게) */
    try {
      const g = D.game || {}; const S = g.furnSlots || {};
      if (g.furniturePos) Object.keys(g.furniturePos).forEach(k => { if (!S[k]) delete g.furniturePos[k]; });
      if (g.furnitureRot) Object.keys(g.furnitureRot).forEach(k => { if (!S[k]) delete g.furnitureRot[k]; });
    } catch (e) {}
    try { if (typeof W.rebuildCafeFurniture === 'function') W.rebuildCafeFurniture(newId || null); } catch (e) {}
    try { if (slot && typeof W.cafeEditReselect === 'function') W.cafeEditReselect(slot); } catch (e) {}
    try { if (typeof W.cafeAIRequery === 'function') W.cafeAIRequery(); } catch (e) {}
    try { if (D.save) D.save(); } catch (e) {}
    try {
      const Cf = W.cafe; const fm = Cf && Cf.furnMeshes && Cf.furnMeshes.find(m => m.slot === slot);
      if (Cf && Cf.fx && Cf.fx.ring && fm && fm.wrap && fm.wrap.position) Cf.fx.ring(fm.wrap.position.x, fm.wrap.position.z, { color: 0xffe033, r0: 0.3, r1: 1.4, life: 0.45 });
    } catch (e) {}
    try { if (typeof UI.cafeTraySync === 'function') UI.cafeTraySync(); } catch (e) {}
  }
  function placeFurnitureAt(id, x, z) {
    const g = furnSlotsOf(); const f = (D.FURN_BY_ID || {})[id];
    if (!f) return { ok: false, reason: 'unknown' };
    const n = g.furniture && g.furniture[id] ? (g.furniture[id].n || 0) : 0;
    const placed = Object.values(g.furnSlots || {}).filter(v => v === id).length;
    if (placed >= n) { try { UI.toast('모두 배치 중이에요! 「상점」에서 더 살 수 있어요.', 'warn'); } catch (e) {} return { ok: false, reason: 'placed' }; }
    const slot = firstFreeSlotFor(f.kind);
    if (!slot) { try { UI.toast((f.kind === 'floor' ? '바닥' : '코너') + ' 자리가 가득 찼어요!', 'warn'); } catch (e) {} return { ok: false, reason: 'full' }; }
    const sc = snapCoord(x, z);
    g.furnSlots[slot] = id; g.furniturePos[slot] = { x: sc.x, z: sc.z };
    afterFurnitureChange(slot, id);
    return { ok: true, slot: slot, id: id, x: sc.x, z: sc.z };
  }
  function beginPlaceFurniture(id) {
    const g = furnSlotsOf(); const f = (D.FURN_BY_ID || {})[id];
    if (!f) return { ok: false, reason: 'unknown' };
    const n = g.furniture && g.furniture[id] ? (g.furniture[id].n || 0) : 0;
    const placed = Object.values(g.furnSlots || {}).filter(v => v === id).length;
    if (placed >= n) { try { UI.toast('모두 배치 중이에요! 「상점」에서 더 살 수 있어요.', 'warn'); } catch (e) {} return { ok: false, reason: 'placed' }; }
    if (!firstFreeSlotFor(f.kind)) { try { UI.toast((f.kind === 'floor' ? '바닥' : '코너') + ' 자리가 가득 찼어요!', 'warn'); } catch (e) {} return { ok: false, reason: 'full' }; }
    PLACE.pending = id;
    try { if (W.cafeAI && W.cafeAI.editSel) W.cafeAI.editSel = null; } catch (e) {}
    try { if (UI._cafeSelSlot !== undefined) UI._cafeSelSlot = null; } catch (e) {}
    try { UI.toast('「' + f.ko + '」 놓을 바닥을 탭하세요!', 'good'); } catch (e) {}
    try { if (typeof UI.cafeTraySync === 'function') UI.cafeTraySync(); } catch (e) {}
    syncTrayHighlight();
    return { ok: true, pending: true, id: id };
  }
  function moveSelectedFurnitureTo(x, z) {
    const g = furnSlotsOf(); const A = W.cafeAI; const sel = A && A.editSel; const slot = sel && sel.slot ? sel.slot : null;
    if (!slot) return { ok: false, reason: 'nosel' };
    const id = g.furnSlots[slot]; if (!id) return { ok: false, reason: 'empty' };
    const sc = snapCoord(x, z);
    g.furniturePos[slot] = { x: sc.x, z: sc.z };
    afterFurnitureChange(slot, null);
    return { ok: true, slot: slot, id: id, x: sc.x, z: sc.z };
  }
  /* 자동 배치 — 보유 가구 전부를 중앙(바닥) 격자 + 벽면(코너) 자리에 겹침 0 으로 정렬 */
  function autoArrangeFurniture() {
    const g = furnSlotsOf();
    const owned = [];
    (D.FURNITURE || []).forEach(f => {
      const o = (g.furniture && g.furniture[f.id]) || null; const n = o ? (o.n || 0) : 0;
      for (let i = 0; i < n; i++) owned.push(f);
    });
    const floorItems = owned.filter(f => f.kind === 'floor').sort((a, b) => furnRadius(b.id) - furnRadius(a.id)).slice(0, (D.FLOOR_SLOTS || []).length || 10);
    const cornerItems = owned.filter(f => f.kind !== 'floor').sort((a, b) => furnRadius(b.id) - furnRadius(a.id)).slice(0, (D.CORNER_SLOTS || []).length || 6);
    /* 바닥 격자 (0.5m 스냅 · 방 경계 안) — 중앙에서 가까운 순 */
    const floorSpots = [];
    const xs = [-4.5, -3.0, -1.5, 0, 1.5, 3.0, 4.5], zs = [-4.0, -2.5, -1.0, 0.5, 2.0, 3.5];
    xs.forEach(x => zs.forEach(z => floorSpots.push([x, z])));
    floorSpots.sort((a, b) => Math.hypot(a[0], a[1] - 0.5) - Math.hypot(b[0], b[1] - 0.5));
    /* 코너(벽면) 자리 — 좌우 번갈아(원본 CORNER_SLOTS baseRot 부호와 일치) · 0.5m 격자에 이미 정렬된 좌표 */
    const cornerSpots = [[-6.0, -4.0], [6.0, -4.0], [-6.0, -1.0], [6.0, -1.0], [-6.0, 2.0], [6.0, 2.0], [-6.0, 4.0], [6.0, 4.0]];
    const newSlots = {}, newPos = {}, placed = [];
    const assign = (items, spots, prefix) => {
      let si = 0;
      for (let k = 0; k < items.length; k++) {
        const f = items[k]; const r = furnRadius(f.id); let pick = null;
        for (let i = 0; i < spots.length; i++) {
          const sc = snapCoord(spots[i][0], spots[i][1]);
          let hit = false;
          for (let j = 0; j < placed.length; j++) { const p = placed[j]; if (Math.hypot(p.x - sc.x, p.z - sc.z) < p.r + r + 0.12) { hit = true; break; } }
          if (!hit) { pick = sc; break; }
        }
        if (!pick) continue;
        const key = prefix + si; si++;
        newSlots[key] = f.id; newPos[key] = { x: pick.x, z: pick.z };
        placed.push({ x: pick.x, z: pick.z, r: r, id: f.id, slot: key });
      }
    };
    assign(floorItems, floorSpots, 'f');
    assign(cornerItems, cornerSpots, 'c');
    g.furnSlots = newSlots; g.furniturePos = newPos; g.furnitureRot = {};
    PLACE.pending = null;
    try { if (W.cafeAI) W.cafeAI.editSel = null; } catch (e) {}
    try { if (UI._cafeSelSlot !== undefined) UI._cafeSelSlot = null; } catch (e) {}
    afterFurnitureChange(null, null);
    try { if (typeof UI.cafeTrayRender === 'function') UI.cafeTrayRender(); } catch (e) {}
    const total = floorItems.length + cornerItems.length; const left = Math.max(0, owned.length - total);
    try { UI.toast(left ? ('가구 ' + total + '개 자동 배치! 자리가 부족해 ' + left + '개는 보관 중이에요.') : ('가구 ' + total + '개를 자동으로 배치했어요!'), left ? 'warn' : 'good'); } catch (e) {}
    /* 겹침 검증(테스트/디버그용) */
    let overlaps = 0;
    for (let i = 0; i < placed.length; i++) for (let j = i + 1; j < placed.length; j++) {
      if (Math.hypot(placed[i].x - placed[j].x, placed[i].z - placed[j].z) < placed[i].r + placed[j].r) overlaps++;
    }
    return { ok: true, placed: placed.length, left: left, overlaps: overlaps, slots: Object.assign({}, newSlots), pos: Object.assign({}, newPos) };
  }
  /* 캔버스 탭 — 바닥 좌표(레이캐스트 y=0 평면) → 격자 스냅 + 경계 클램프 */
  let _flRay = null, _flNdc = null, _flPt = null, _flPlane = null;
  function cafe151FloorPoint(clientX, clientY) {
    try {
      const T = window.THREE; const Cf = W.cafe; const cv = W.canvas || (Cf && Cf.canvas);
      if (!T || !Cf || !Cf.cam || !cv || !cv.getBoundingClientRect) return null;
      const r = cv.getBoundingClientRect(); if (!r || !(r.width > 0) || !(r.height > 0)) return null;
      if (!_flRay) { _flRay = new T.Raycaster(); _flNdc = new T.Vector2(); _flPt = new T.Vector3(); _flPlane = new T.Plane(new T.Vector3(0, 1, 0), 0); }
      _flNdc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
      _flRay.setFromCamera(_flNdc, Cf.cam);
      if (_flRay.ray.intersectPlane(_flPlane, _flPt)) return { x: _flPt.x, z: _flPt.z };
    } catch (e) {}
    return null;
  }
  function cafe151FurnitureHit(clientX, clientY) {
    try {
      const T = window.THREE; const Cf = W.cafe; const cv = W.canvas || (Cf && Cf.canvas);
      if (!T || !Cf || !Cf.cam || !cv || !Cf.furnMeshes || !Cf.furnMeshes.length) return false;
      const r = cv.getBoundingClientRect(); if (!r || !(r.width > 0) || !(r.height > 0)) return false;
      if (!_flRay) { _flRay = new T.Raycaster(); _flNdc = new T.Vector2(); _flPt = new T.Vector3(); _flPlane = new T.Plane(new T.Vector3(0, 1, 0), 0); }
      _flNdc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
      _flRay.setFromCamera(_flNdc, Cf.cam);
      const targets = [];
      Cf.furnMeshes.forEach(fm => { if (fm && fm.wrap && fm.wrap.traverse) fm.wrap.traverse(o => { if (o && o.isMesh) targets.push(o); }); });
      if (!targets.length) return false;
      return _flRay.intersectObjects(targets, false).length > 0;
    } catch (e) { return false; }
  }
  function handleCafe151CanvasTap(clientX, clientY) {
    if (!(D.app && D.app.mode === 'cafe')) return false;
    const A = W.cafeAI || null; const editSel = !!(A && A.edit && A.editSel);
    if (!PLACE.pending && !editSel) return false;
    const pt = cafe151FloorPoint(clientX, clientY); if (!pt) return false;
    if (PLACE.pending) {
      const id = PLACE.pending; PLACE.pending = null; syncTrayHighlight();
      const r = placeFurnitureAt(id, pt.x, pt.z);
      if (r.ok) { try { UI.toast('「' + ((D.FURN_BY_ID || {})[id] ? D.FURN_BY_ID[id].ko : '가구') + '」 배치 완료!', 'good'); } catch (e) {} }
      return true;
    }
    if (cafe151FurnitureHit(clientX, clientY)) return false;   /* 가구 자체 탭 = petland-life.js 가 선택만 */
    const r = moveSelectedFurnitureTo(pt.x, pt.z);
    if (r.ok) { try { UI.toast('가구 위치를 옮겼어요!', 'good'); } catch (e) {} }
    return !!r.ok;
  }
  (function bindCafe151Tap() {
    try {
      const cv = W.canvas; if (!cv || typeof cv.addEventListener !== 'function') return;
      let tap = null;
      cv.addEventListener('pointerdown', (e) => { try { if (!(D.app && D.app.mode === 'cafe')) { tap = null; return; } tap = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }; } catch (er) {} });
      cv.addEventListener('pointermove', (e) => { if (!tap || e.pointerId !== tap.id) return; try { if (Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 8) tap.moved = true; } catch (er) {} });
      cv.addEventListener('pointercancel', (e) => { if (tap && e.pointerId === tap.id) tap = null; });
      cv.addEventListener('pointerup', (e) => {
        if (!tap || e.pointerId !== tap.id) return; const moved = tap.moved; tap = null;
        if (moved) return;
        try { handleCafe151CanvasTap(e.clientX, e.clientY); } catch (er) {}
      });
    } catch (e) {}
  })();

  /* ---------------- 7-3) 가구 트레이 강화 (#67020) — 가구별 고유 아이콘 · 배지 · 자동 배치 버튼 */
  const FURN_ICON = {
    rug: 'assets/artpack/extras/pillow.webp', chair: 'assets/artpack/map-props/forest_stall.webp', table: 'assets/artpack/extras/tea.webp',
    plant: 'assets/artpack/map-props/desert_cactus.webp', lamp: 'assets/artpack/map-props/swamp_lantern.webp', burger: 'assets/artpack/extras/sandwich.webp',
    shelf: 'assets/artpack/suika/mug.webp', counter: 'assets/artpack/map-props/volcano_smith.webp', sofa: 'assets/artpack/suika/slipper.webp',
    bed: 'assets/artpack/map-props/snow_cabin.webp', books: 'assets/artpack/suika/book.webp', ptable: 'assets/artpack/extras/latte.webp',
    cushion: 'assets/artpack/suika/snack.webp', stove: 'assets/artpack/extras/croissant.webp', armchair: 'assets/artpack/map-props/forest_cottage.webp',
    gtable: 'assets/artpack/suika/cake.webp', sweet: 'assets/artpack/suika/teacup.webp', treatstand: 'assets/artpack/mechanics/cupcake.webp',
    melonpot: 'assets/artpack/suika/watermelon_king.webp', molehill: 'assets/artpack/map-props/swamp_hut.webp'
  };
  function furnIconSrc(id) {
    const baked = (W.assetThumb && W.assetThumb('furn:' + id)) || '';
    if (baked) return { src: baked, baked: true };
    const f = FURN_ICON[id]; return f ? { src: f + '?v=170', baked: false } : { src: '', baked: false };
  }
  function ensureAutoPlaceBtn() {
    try {
      const acts = document.querySelector('#cafeTray .ct-actions'); if (!acts) return;
      if (document.getElementById('cafeAutoPlaceBtn')) return;
      const b = document.createElement('button'); b.type = 'button'; b.id = 'cafeAutoPlaceBtn'; b.className = 'ct-auto';
      b.setAttribute('aria-label', '보유 가구 자동 배치'); b.textContent = '자동 배치';
      acts.insertBefore(b, acts.firstChild);
    } catch (e) {}
  }
  function syncTrayHighlight() {
    try {
      const cards = document.querySelectorAll('#cafeTrayList .ct-card[data-ct-place]');
      for (let i = 0; i < cards.length; i++) {
        const card = cards[i]; const id = card.getAttribute('data-ct-place');
        if (!card.classList) continue;
        if (PLACE.pending && PLACE.pending === id) card.classList.add('pending'); else card.classList.remove('pending');
      }
    } catch (e) {}
  }
  function enhanceCafeTray() {
    try {
      const tray = document.getElementById('cafeTray'); if (!tray) return;
      ensureAutoPlaceBtn();
      const cards = tray.querySelectorAll('#cafeTrayList .ct-card[data-ct-place]');
      for (let i = 0; i < cards.length; i++) {
        const card = cards[i]; const id = card.getAttribute('data-ct-place');
        if (!id) continue;
        const ic = furnIconSrc(id); if (!ic.src) continue;
        let img = card.querySelector('img');
        const ph = card.querySelector('.ct-ph');
        if (!img) {
          img = document.createElement('img'); img.alt = ''; img.draggable = false; img.className = 'ct-ic';
          if (ph && ph.parentNode) ph.parentNode.replaceChild(img, ph); else card.insertBefore(img, card.firstChild);
        }
        img.classList.add('ct-ic');
        if (img.getAttribute('data-ct-icon') !== id || img.getAttribute('src') !== ic.src) {
          img.setAttribute('data-ct-icon', id); img.setAttribute('src', ic.src);
          if (ic.baked) img.setAttribute('data-ct-baked', '1'); else img.removeAttribute('data-ct-baked');
        }
      }
      /* 배달(배지) 텍스트가 비면 원래대로 되돌림 */
      const badges = tray.querySelectorAll('.ct-card .ct-badge');
      for (let i = 0; i < badges.length; i++) { const b = badges[i]; if (!String(b.textContent || '').trim()) b.textContent = '배치 1'; }
      syncTrayHighlight();
      /* 진행 중 배치 안내 문구 */
      if (PLACE.pending) {
        const hint = document.getElementById('cafeTrayHint'); const f = (D.FURN_BY_ID || {})[PLACE.pending];
        if (hint && f) hint.textContent = '「' + f.ko + '」 놓을 바닥을 탭하세요!';
      }
    } catch (e) {}
  }
  W.cafe151EnhanceTray = enhanceCafeTray;
  const _origTrayRender = UI.cafeTrayRender;
  if (typeof _origTrayRender === 'function') {
    UI.cafeTrayRender = function () {
      const r = _origTrayRender.apply(this, arguments);
      try { enhanceCafeTray(); } catch (e) {}
      return r;
    };
  }
  const _origTraySync = UI.cafeTraySync;
  if (typeof _origTraySync === 'function') {
    UI.cafeTraySync = function () {
      const r = _origTraySync.apply(this, arguments);
      try { enhanceCafeTray(); } catch (e) {}
      return r;
    };
  }
  /* 보관(store) — 빈 슬롯에 남는 좌표·회전 제거 */
  const _origStore151 = W.cafeEditStore;
  if (typeof _origStore151 === 'function') {
    W.cafeEditStore = function () {
      const sel = W.cafeAI && W.cafeAI.editSel; const slot = sel && sel.slot ? sel.slot : null;
      const r = _origStore151.apply(this, arguments);
      if (r && slot) {
        try { const g = D.game || {}; if (g.furniturePos) delete g.furniturePos[slot]; if (g.furnitureRot) delete g.furnitureRot[slot]; } catch (e) {}
      }
      return r;
    };
  }
  /* 드래그 이동(cafeMoveSelected) — 잡고 놓은 바닥 좌표(스냅)를 furniturePos 로 반영 · 옛 슬롯 좌표 정리 */
  const _origMoveSelected151 = W.cafeMoveSelected;
  if (typeof _origMoveSelected151 === 'function') {
    W.cafeMoveSelected = function (slotIdx) {
      const g = D.game || {}; const sel = W.cafeAI && W.cafeAI.editSel; const from = sel && sel.slot ? sel.slot : null;
      const drag = W.cafeAI && W.cafeAI._dragPos; const id = from ? (g.furnSlots || {})[from] : null;
      const r = _origMoveSelected151.apply(this, arguments);
      if (r && from && id) {
        try {
          const f = (D.FURN_BY_ID || {})[id]; const to = (f && f.kind === 'floor' ? 'f' : 'c') + slotIdx;
          if (g.furniturePos) { delete g.furniturePos[from]; if (drag) g.furniturePos[to] = snapCoord(drag.x, drag.z); else if (from !== to) delete g.furniturePos[to]; }
          if (g.furnitureRot && from !== to) delete g.furnitureRot[from];
          if (typeof W.rebuildCafeFurniture === 'function') W.rebuildCafeFurniture();
          if (typeof W.cafeEditReselect === 'function') W.cafeEditReselect(to);
          try { if (D.save) D.save(); } catch (e) {}
        } catch (e) {}
      }
      return r;
    };
  }
  /* 카드 탭 → 배치 모드(바닥 탭으로 원하는 위치) · 자동 배치 버튼 */
  if (typeof UI.cafeTrayPlaceOwned === 'function') {
    UI.cafeTrayPlaceOwned = function (id) { return beginPlaceFurniture(id); };
  }
  try {
    const api = window.FANTASY && window.FANTASY.api;
    if (api && api.cafePlaceOwned) api.cafePlaceOwned = function (id, x, z) { return (x == null || z == null) ? (beginPlaceFurniture(id)) : placeFurnitureAt(id, x, z); };
  } catch (e) {}
  try {
    document.addEventListener('click', (e) => {
      const t = e.target; if (!t || !t.closest) return;
      if (t.closest('#cafeAutoPlaceBtn')) { try { Sfx().click && Sfx().click(); } catch (er) {} autoArrangeFurniture(); return; }
    });
  } catch (e) {}

  W.cafe151Snap = snapCoord;
  W.cafe151FurnRadius = furnRadius;
  W.cafe151BeginPlace = beginPlaceFurniture;
  W.cafe151PlaceAt = placeFurnitureAt;
  W.cafe151MoveSelectedTo = moveSelectedFurnitureTo;
  W.cafe151AutoArrange = autoArrangeFurniture;
  W.cafe151Pending = function () { return PLACE.pending; };
  W.cafe151SetPending = function (v) { PLACE.pending = v || null; try { syncTrayHighlight(); } catch (e) {} };
  W.cafe151Tap = handleCafe151CanvasTap;


  /* ---------------- 7-4) 대접! 미니게임 — 음식 아이콘 · 4단계(prep/play/success/fail) · 판정 라벨 5칸 (#66996) */
  const DISH_ICON = {
    golden: { file: 'burger_gold.png', ko: '황금버거' },
    spicy: { file: 'spicy_grill.png', ko: '매운 구이' },
    moon: { file: 'soup_bowl.png', ko: '달빛 수프' },
    candy: { file: 'evo_candy.png', ko: '진화 사탕' }
  };
  const COOK_PREP_MS = 420;
  const CK = { sig: null, stage: '', timer: 0, note: '', observed: null, mo: null };
  function cookDishKey(target) {
    if (!target) return 'golden';
    if (target.kind === 'candy') return 'candy';
    return DISH_ICON[target.dish] ? target.dish : 'golden';
  }
  function ensureCookDom(el) {
    if (!el || !el.querySelector) return;
    const head = el.querySelector('.cck-head');
    if (head && !head.querySelector('.cck-dish-wrap')) {
      const w = document.createElement('span'); w.className = 'cck-dish-wrap';
      w.innerHTML = '<img class="cck-dish" alt=""><span class="cck-steam"><i></i><i></i><i></i></span>';
      head.insertBefore(w, head.firstChild);
    }
    const legend = el.querySelector('.cck-legend');
    if (legend && legend.querySelectorAll('.cck-lg').length !== 5) {
      /* 바로 위 존과 1:1 정렬: 회색(0~18·82~100)=살짝 탐… · 민트(18~39·61~82)=좋아! · 중앙 골드(39~61)=완벽! ✨ */
      legend.innerHTML = '<span class="cck-lg x">살짝 탐…</span><span class="cck-lg m">좋아!</span><span class="cck-lg g">완벽! ✨</span><span class="cck-lg m">좋아!</span><span class="cck-lg x">살짝 탐…</span>';
    }
    if (!el.querySelector('.cck-note')) {
      const n = document.createElement('div'); n.className = 'cck-note'; n.id = 'cckNote'; el.appendChild(n);
    }
  }
  function applyCookDish(el, target) {
    try {
      const key = cookDishKey(target); const d = DISH_ICON[key] || DISH_ICON.golden;
      const img = el.querySelector('.cck-dish'); if (!img) return;
      const src = 'assets/icons/chibi/128/' + d.file + '?v=170';
      if (img.getAttribute('src') !== src) img.setAttribute('src', src);
      img.alt = d.ko;
      img.setAttribute('data-dish', key);
      el.setAttribute('data-dish', key);
    } catch (e) {}
  }
  function setCookStage(el, name) {
    try {
      if (el && el.classList) {
        ['stage-prep', 'stage-play', 'stage-success', 'stage-fail'].forEach(c => el.classList.remove(c));
        if (name) el.classList.add('stage-' + name);
        if (name !== 'success' && name !== 'fail') el.classList.remove('cck-ok', 'cck-bad');
      }
      CK.stage = name || '';
    } catch (e) {}
  }
  function resetCookFx(el) {
    try { clearTimeout(CK.timer); CK.timer = 0; } catch (e) {}
    try {
      if (el && el.querySelectorAll) {
        const sm = el.querySelectorAll('.cck-smoke'); for (let i = 0; i < sm.length; i++) { try { sm[i].remove(); } catch (er) {} }
        const note = el.querySelector('.cck-note'); if (note) note.textContent = '';
        el.classList.remove('cck-play', 'cck-ok', 'cck-bad');
      }
    } catch (e) {}
  }
  function spawnCookSmoke(el) {
    try {
      for (let i = 0; i < 6; i++) {
        const s = document.createElement('i'); s.className = 'cck-smoke';
        s.style.setProperty('--sx', ((i - 2.5) * 16 + (Math.random() * 8 - 4)).toFixed(1) + 'px');
        s.style.setProperty('--sy', (-22 - Math.random() * 26).toFixed(1) + 'px');
        s.style.animationDelay = (i * 40) + 'ms';
        el.appendChild(s);
        setTimeout(() => { try { s.remove(); } catch (er) {} }, 900 + i * 40);
      }
    } catch (e) {}
  }
  function cookSigOf(el) {
    const cls = el && el.classList ? el.classList : null;
    if (!cls) return '0|0|';
    const on = cls.contains('on') ? 1 : 0, done = cls.contains('done') ? 1 : 0;
    const grade = cls.contains('perfect') ? 'perfect' : cls.contains('good') ? 'good' : cls.contains('miss') ? 'miss' : '';
    return on + '|' + done + '|' + grade;
  }
  function onCookSig(el, sig) {
    if (sig === CK.sig) return;
    CK.sig = sig;
    const cls = el.classList;
    const on = cls.contains('on'), done = cls.contains('done');
    const grade = cls.contains('perfect') ? 'perfect' : cls.contains('good') ? 'good' : cls.contains('miss') ? 'miss' : '';
    if (!on && !done) { resetCookFx(el); setCookStage(el, ''); try { const hint = el.querySelector('.cck-hint'); if (hint) hint.textContent = '골드 존에서 탭!'; } catch (e) {} return; }
    if (done && grade) {
      resetCookFx(el);
      const ok = grade === 'perfect' || grade === 'good';
      setCookStage(el, ok ? 'success' : 'fail');
      el.classList.add(ok ? 'cck-ok' : 'cck-bad');
      try { const hint = el.querySelector('.cck-hint'); if (hint) hint.textContent = '골드 존에서 탭!'; } catch (e) {}
      const note = el.querySelector('.cck-note');
      if (note) note.textContent = grade === 'perfect' ? '완벽하게 완성! ✨ 팁 보너스!' : grade === 'good' ? '맛있게 완성! 👍' : '살짝 탔어요… 아쉬워요!';
      if (!ok) spawnCookSmoke(el);
      return;
    }
    if (on && !done) {
      CK.timer && clearTimeout(CK.timer);
      ensureCookDom(el);
      const st = (typeof W.cafeCookState === 'function') ? W.cafeCookState() : null;
      applyCookDish(el, st && st.target);
      const note = el.querySelector('.cck-note'); if (note) note.textContent = '';
      setCookStage(el, 'prep');
      try { const hint = el.querySelector('.cck-hint'); if (hint) hint.textContent = '준비...'; } catch (e) {}
      CK.timer = setTimeout(function () {
        try {
          CK.timer = 0;
          if (el.classList.contains('on') && !el.classList.contains('done') && !el.classList.contains('perfect') && !el.classList.contains('good') && !el.classList.contains('miss')) {
            setCookStage(el, 'play');
            const hint = el.querySelector('.cck-hint'); if (hint) hint.textContent = '골드 존에서 탭!';
            el.classList.add('cck-play');
          }
        } catch (e) {}
      }, COOK_PREP_MS);
    }
  }
  function watchCookNode() {
    try {
      let el = document.getElementById('cafeCook'); if (!el) return false;
      if (CK.observed === el) return true;
      CK.observed = el; CK.sig = null; CK.stage = '';
      try { if (CK.mo) CK.mo.disconnect(); } catch (e) {}
      if (el.querySelector && el.querySelector('.cck-head')) ensureCookDom(el);
      try {
        if (typeof MutationObserver === 'function') {
          CK.mo = new MutationObserver(function () { try { onCookSig(el, cookSigOf(el)); } catch (e) {} });
          CK.mo.observe(el, { attributes: true, attributeFilter: ['class'] });
        }
      } catch (e) {}
      onCookSig(el, cookSigOf(el));
      return true;
    } catch (e) { return false; }
  }
  W.cafe151WatchCook = watchCookNode;
  W.cafe151CookState = function () { return { stage: CK.stage, sig: CK.sig, prepMs: COOK_PREP_MS }; };

  /* ---------------- 7-5) 카페 말풍선 ↔ +코인 팝 겹침 0 (44116) — updateEmotes 뒤 화면 좌표 기준으로 팝을 말풍선 위로 */
  function shiftFloatElementY(el, dy) {
    try {
      const tf = String(el.style.transform || '');
      const re = /^(translate\(-50%,\s*-50%\)\s*translate\(\s*(-?[\d.]+)px\s*,\s*(-?[\d.]+)px\s*\))(\s*scale\([^)]*\))?\s*$/;
      const m = re.exec(tf); if (!m) return false;
      const ny = Math.round(parseFloat(m[3]) + dy);
      el.style.transform = 'translate(-50%,-50%) translate(' + m[2] + 'px,' + ny + 'px)' + (m[4] || '');
      return true;
    } catch (e) { return false; }
  }
  function declutterCafePopups() {
    try {
      const B = UI._bubbles || []; const Fs = UI._floats || [];
      if (!B.length || !Fs.length) return 0;
      const brects = [];
      for (let i = 0; i < B.length; i++) { const el = B[i] && B[i].el; if (!el || !el.getBoundingClientRect) continue; const r = el.getBoundingClientRect(); if (r && r.width > 0 && r.height > 0) brects.push(r); }
      if (!brects.length) return 0;
      let moved = 0;
      for (let i = 0; i < Fs.length; i++) {
        const f = Fs[i]; const el = f && f.el; if (!el || !el.style || !el.getBoundingClientRect) continue;
        const r = el.getBoundingClientRect(); if (!(r && r.width > 0 && r.height > 0)) continue;
        let need = 0;
        for (let k = 0; k < brects.length; k++) {
          const b = brects[k];
          if (r.left < b.right + 4 && r.right > b.left - 4 && r.top < b.bottom + 4 && r.bottom > b.top - 4) {
            const dyc = (b.top - 4) - r.bottom;   /* 음수 = 위로 이동할 거리 */
            if (dyc < need) need = dyc;
          }
        }
        if (need < 0) { if (shiftFloatElementY(el, need)) moved++; }
      }
      return moved;
    } catch (e) { return 0; }
  }
  W.cafe3dDeclutterPopups = declutterCafePopups;
  const _origUpdateEmotes = UI.updateEmotes;
  if (typeof _origUpdateEmotes === 'function') {
    UI.updateEmotes = function (dt) {
      const r = _origUpdateEmotes.apply(this, arguments);
      try { if (D.app && D.app.mode === 'cafe') PLOG.popShift = declutterCafePopups(); } catch (e) {}
      return r;
    };
  }

  /* ---------------- 7-6) VIP 손님 썸네일 = 판다/여우/펭귄 동물 아트 (#67020 ④) · 기쁨/시무룩 3D+카드 반응 (#67008) */
  const VIP_GUEST_ART = {
    panda: 'assets/artpack/suika/pineapple_panda.webp',
    fox: 'assets/artpack/suika/apple_fox.webp',
    penguin: 'assets/artpack/suika/blueberry_penguin.webp'
  };
  function vipGuestArtSrc(key) { const a = VIP_GUEST_ART[key]; return a ? (a + '?v=170') : ''; }
  function applyVipGuestArt() {
    try {
      const el = document.getElementById('cafeVip'); if (!el || !el.classList || !el.classList.contains('on')) return;
      const g = D.game; const v = g && g.vip && g.vip.active; if (!v) return;
      const src = vipGuestArtSrc(v.guest); if (!src) return;
      const img = el.querySelector('img'); if (!img) return;
      if (img.getAttribute('src') !== src) img.setAttribute('src', src);
      img.alt = v.name || 'VIP 손님';
      img.classList.add('vip-guest-art');
    } catch (e) {}
  }
  const VR = { active: false, kind: '', t: 0, dur: 0, guest: null, pet: null, base: null, baseRy: 0, line: '', holdClear: false, holdPanel: false, pendingClear: false, joyN: 0, upsetN: 0 };
  function applyVipCardReaction() {
    try {
      const el = document.getElementById('cafeVip'); if (!el || !el.classList) return;
      if (!VR.active) { el.classList.remove('cafe-vip-react', 'cafe-react-joy', 'cafe-react-upset'); try { el.removeAttribute('data-react-line'); } catch (e) {} return; }
      el.classList.add('cafe-vip-react');
      if (VR.kind === 'joy') { el.classList.add('cafe-react-joy'); el.classList.remove('cafe-react-upset'); }
      else { el.classList.add('cafe-react-upset'); el.classList.remove('cafe-react-joy'); }
      try { el.setAttribute('data-react-line', VR.line); } catch (e) {}
    } catch (e) {}
  }
  function startVipReaction(grade, guest, done) {
    const joy = grade !== 'miss';
    VR.active = true; VR.kind = joy ? 'joy' : 'upset'; VR.t = 0; VR.dur = joy ? 1.25 : 1.05;
    VR.guest = guest || null;
    VR.pet = (W.cafe && W.cafe.vipPet) || null;
    VR.holdClear = !!done && !!VR.pet; VR.pendingClear = false;
    VR.holdPanel = !!done;
    VR.line = joy ? (grade === 'perfect' ? '최고예요! 단골 할래요!' : '맛있어요! 고마워요~') : '으악 살짝 탔잖아요!';
    if (joy) VR.joyN++; else VR.upsetN++;
    const g = VR.pet && VR.pet.group;
    if (g) {
      try {
        VR.baseRy = (g.rotation && typeof g.rotation.y === 'number') ? g.rotation.y : 0;
        VR.base = { x: (g.position && g.position.x) || -3.9, z: (g.position && g.position.z) || -2.9 };
      } catch (e) { VR.base = null; VR.baseRy = 0; }
    } else VR.base = null;
    const Cf = W.cafe;
    const px = VR.base ? VR.base.x : -3.9, pz = VR.base ? VR.base.z : -2.9;
    const ph = (VR.pet && VR.pet.height) || 0.95;
    if (joy) {
      /* 머리 위 하트 + 반짝이 + 음표 (같은 틱에 호출 — UI.emoteAt 자리 겹침 억제에 안 걸리게 살짝씩 흩어 배치) */
      try { if (UI.emoteAt && Cf && Cf.cam) UI.emoteAt('heart', px, ph + 0.35, pz, Cf.cam, 1.35); } catch (e) {}
      try { if (UI.emoteAt && Cf && Cf.cam) UI.emoteAt('star', px + 0.34, ph + 0.58, pz, Cf.cam, 1.35); } catch (e) {}
      try { if (UI.emoteAt && Cf && Cf.cam) UI.emoteAt('music', px - 0.34, ph + 0.52, pz, Cf.cam, 1.35); } catch (e) {}
      try { if (Cf && Cf.fx && Cf.fx.burst) Cf.fx.burst(px, ph + 0.25, pz, { color: 0xffd45e, count: 14, speed: 2.0, up: 2.6, size: 0.26, life: 0.7, tex: 'star_06' }); } catch (e) {}
    } else {
      /* 머리 위 화남 마크 + 땀방울 */
      try { if (UI.emoteAt && Cf && Cf.cam) UI.emoteAt('anger', px, ph + 0.35, pz, Cf.cam, 1.3); } catch (e) {}
      try { if (UI.emoteAt && Cf && Cf.cam) UI.emoteAt('drop', px + 0.32, ph + 0.55, pz, Cf.cam, 1.3); } catch (e) {}
      try { if (Cf && Cf.fx && Cf.fx.burst) Cf.fx.burst(px, ph + 0.25, pz, { color: 0x8a7f76, count: 10, speed: 0.9, up: 1.4, size: 0.34, life: 0.8, tex: 'smoke_03' }); } catch (e) {}
    }
    applyVipCardReaction();
    return VR;
  }
  function finishVipReaction() {
    const pet = VR.pet; const g = pet && pet.group; const b = VR.base;
    if (g && b) {
      try {
        g.position.set(b.x, 0, b.z);
        g.rotation.set(0, VR.baseRy || 0, 0);
        g.scale.set(1, 1, 1);
      } catch (e) {}
    }
    const pendClear = VR.pendingClear, pendHome = VR.holdPanel;
    VR.active = false; VR.pendingClear = false; VR.holdClear = false; VR.holdPanel = false; VR.pet = null;
    try { const el = document.getElementById('cafeVip'); if (el && el.classList) { el.classList.remove('cafe-vip-react', 'cafe-react-joy', 'cafe-react-upset'); try { el.removeAttribute('data-react-line'); } catch (e) {} } } catch (e) {}
    if (pendClear) { try { if (typeof _origVipClear === 'function') _origVipClear.call(W); } catch (e) {} }
    if (pendHome) { try { if (typeof _origUpdateVipPanel === 'function') _origUpdateVipPanel.call(UI); } catch (e) {} }
  }
  function updateVipReaction(dt) {
    if (!VR.active) return;
    VR.t += dt;
    const p = clamp(VR.t / VR.dur, 0, 1);
    const g = VR.pet && VR.pet.group;
    if (g) {
      try {
        if (VR.kind === 'joy') {
          const hop = Math.abs(Math.sin(p * Math.PI * 2.5));
          g.position.y = hop * 0.55;
          g.rotation.y = (VR.baseRy || 0) + Math.sin(p * Math.PI * 2) * 0.9 + p * Math.PI * 2;
          g.rotation.z = Math.sin(p * Math.PI * 3) * 0.08;
          const s = 1 + 0.06 * Math.sin(p * Math.PI * 5);
          g.scale.set(s, 1 + 0.08 * hop, s);
        } else {
          const damp = 1 - p * 0.4;
          const dip = Math.sin(Math.min(1, p * 2) * Math.PI * 0.5);
          g.rotation.z = Math.sin(p * Math.PI * 2 * 6) * 0.16 * damp;
          g.rotation.x = 0.12 * dip;
          g.position.y = -0.07 * dip;
          g.scale.set(1, 1 - 0.07 * dip, 1);
        }
      } catch (e) {}
    }
    if (VR.t >= VR.dur) finishVipReaction();
  }
  /* D.vipServe 래핑 — 요리 미니게임('대접!') 판정 직후 등급을 붙잡아 손님 반응 시작 */
  const _origVipServe = D.vipServe;
  if (typeof _origVipServe === 'function') {
    D.vipServe = function (dishId) {
      let cook = null;
      try { const cs = (typeof W.cafeCookState === 'function') ? W.cafeCookState() : null; if (cs && cs.open && cs.resolved && cs.grade && cs.target && cs.target.kind === 'vip') cook = cs; } catch (e) {}
      let guest = null;
      try { const v0 = D.game && D.game.vip && D.game.vip.active; if (v0) guest = { key: v0.guest, name: v0.name }; } catch (e) {}
      const r = _origVipServe.apply(this, arguments);
      if (cook && r && r.ok) { try { startVipReaction(cook.grade, guest, !!r.done); } catch (e) {} }
      return r;
    };
  }
  /* 완료(done)로 VIP 가 떠나는 순간에도 반응이 끝날 때까지 3D 손님·카드를 잠시 붙잡는다 */
  const _origVipClear = W.cafeVipClear;
  if (typeof _origVipClear === 'function') {
    W.cafeVipClear = function () {
      if (VR.active && VR.holdClear && W.cafe && W.cafe.vipPet) { VR.pendingClear = true; return null; }
      return _origVipClear.apply(this, arguments);
    };
  }
  const _origUpdateVipPanel = UI.updateVipPanel;
  if (typeof _origUpdateVipPanel === 'function') {
    UI.updateVipPanel = function () {
      if (VR.active && VR.holdPanel) { try { applyVipCardReaction(); } catch (e) {} return; }
      const r = _origUpdateVipPanel.apply(this, arguments);
      try { applyVipGuestArt(); if (VR.active) applyVipCardReaction(); } catch (e) {}
      return r;
    };
  }
  const _origPoke151 = UI.poke;
  if (typeof _origPoke151 === 'function') {
    UI.poke = function (o) {
      const r = _origPoke151.apply(this, arguments);
      try {
        const key = o && o.key; const src = key ? vipGuestArtSrc(key) : '';
        if (src) {
          const im = document.getElementById('pokeImg'); if (im) { im.setAttribute('src', src); im.classList.add('vip-guest-art'); }
          const nm = document.getElementById('pokeName'); if (nm && o && o.name) nm.textContent = o.name;
        }
      } catch (e) {}
      return r;
    };
  }
  W.cafe3dReactState = function () {
    return { active: VR.active, kind: VR.kind, t: +VR.t.toFixed(3), dur: VR.dur, line: VR.line, holdClear: VR.holdClear, holdPanel: VR.holdPanel, pendingClear: VR.pendingClear, joyN: VR.joyN, upsetN: VR.upsetN };
  };
  W.cafe151VipGuestArt = function (key) { return vipGuestArtSrc(key); };

  /* 가구 GLB 로딩 시작 (카페 씬 빌드·배치보다 먼저 — 도착하면 rebuild·bakeThumbs 재실행) */
  try { loadCafeFurnitureAssets(); } catch (e) {}
  try { watchCookNode(); } catch (e) {}

})(window.CPL);
