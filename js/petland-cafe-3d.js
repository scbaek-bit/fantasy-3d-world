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
      return;
    }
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
     · 접힌 상태(.collapsed)의 라벨만 '인기 3' 으로 — 펼친 카드(TOP3.open)와 life.js 마크업·동작은 그대로
     · life.js 가 접기/펼치기·재진입 때 innerHTML 을 다시 그리므로 #cafeTop3 DOM 을 감시해 라벨을 되돌린다 */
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
})(window.CPL);
