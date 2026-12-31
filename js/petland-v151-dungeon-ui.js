/* 🐾 큐브 펫 랜드 ?v=158 — 병렬 5: 던전 몹 말풍선 비겹침 레이아웃 (44106 · 44110)
   ────────────────────────────────────────────────────────────────────────────────
   ① 동시 말풍선 상한 = 2 (던전 모드) — 세 번째가 들어오면 가장 오래된 것 제거
   ② 말풍선끼리 AABB 비겹침 — 최소 간격 gap ≥ 6px (가장 새로운 말풍선이 우선 자리 유지, 오래된 것이 위로 비켜남)
   ③ 우하단 버튼 다이얼(#actionCluster 7버튼 실제 rect 합집합) 영역 진입 금지 — 좌측 또는 위로 회피
   ④ 상단 HUD 레인(토스트·배너·미니맵) 아래로 클램프 (topSafe = 200)
   ────────────────────────────────────────────────────────────────────────────────
   이 파일은 petland.js 뒤 · v96-core 앞에서 로드된다 (UI.bubbleAt / UI.updateEmotes 가 이미 정의된 뒤). */
window.CPL = window.CPL || {};
(function (D) {
  'use strict';
  const W = D.W || (D.W = {});
  const UI = D.UI || (D.UI = {});

  function isDungeon() { return !!(D.app && D.app.mode === 'dungeon'); }

  /* 순수 레이아웃 — items: [{ sx, sy, w, h }] (오래된 것 → 최신 순) · env: { W, H, topSafe, gap, m, dial } */
  function dgBubbleLayout(items, env) {
    env = env || {};
    const Wd = env.W || 390, Hd = env.H || 844;
    const gap = env.gap == null ? 6 : env.gap, m = env.m == null ? 8 : env.m;
    const topSafe = env.topSafe == null ? 200 : env.topSafe;
    const dialIn = env.dial || { x1: Wd - 240, y1: Hd - 340, x2: Wd, y2: Hd };
    const dial = { l: dialIn.x1, t: dialIn.y1, r: dialIn.x2, b: dialIn.y2, x1: dialIn.x1, y1: dialIn.y1, x2: dialIn.x2, y2: dialIn.y2 };
    const out = (items || []).map(it => ({ sx: +it.sx || 0, sy: +it.sy || 0, w: Math.max(1, +it.w || 1), h: Math.max(1, +it.h || 1) }));
    const rect = (o) => ({ l: o.sx - o.w / 2, r: o.sx + o.w / 2, t: o.sy - o.h, b: o.sy });
    const tooClose = (a, b, g) => !(a.r + g <= b.l || b.r + g <= a.l || a.b + g <= b.t || b.b + g <= a.t);
    const clampOne = (o) => {
      o.sx = Math.min(Wd - m - o.w / 2, Math.max(m + o.w / 2, o.sx));
      o.sy = Math.min(Hd - m, Math.max(topSafe + o.h, o.sy));
    };
    const avoidDial = (o) => {
      let r = rect(o);
      if (!tooClose(r, dial, 0)) return;
      const nx = dial.x1 - gap - o.w / 2;
      if (nx >= m + o.w / 2) { o.sx = nx; r = rect(o); if (!tooClose(r, dial, 0)) return; }
      const ny = dial.y1 - gap;
      if (ny >= topSafe + o.h) { o.sy = ny; r = rect(o); if (!tooClose(r, dial, 0)) return; }
      o.sx = Math.max(m + o.w / 2, Math.min(o.sx, dial.x1 - gap - o.w / 2));
      o.sy = Math.max(topSafe + o.h, Math.min(o.sy, dial.y1 - gap));
    };
    /* 최신 우선 배치 */
    for (let i = out.length - 1; i >= 0; i--) { clampOne(out[i]); avoidDial(out[i]); }
    /* 서로 겹치면(간격 < gap) 오래된 쪽을 위로 → 안 되면 좌/우로 비켜 */
    for (let i = 0; i < out.length; i++) {
      for (let j = out.length - 1; j > i; j--) {
        const a = out[i], b = out[j];
        let ra = rect(a), rb = rect(b);
        if (!tooClose(ra, rb, gap)) continue;
        const ny = rb.t - gap;
        if (ny >= topSafe + a.h) a.sy = ny;
        else {
          const nx = rb.l - gap - a.w / 2;
          if (nx >= m + a.w / 2) a.sx = nx;
          else {
            const nx2 = rb.r + gap + a.w / 2;
            if (nx2 <= Wd - m - a.w / 2) a.sx = nx2;
            else a.sy = Math.max(topSafe + a.h, rb.b + gap);
          }
        }
        clampOne(a); avoidDial(a);
      }
    }
    return out.map(o => ({ sx: Math.round(o.sx), sy: Math.round(o.sy) }));
  }
  W.dgBubbleLayout = dgBubbleLayout;
  W.DG_BUBBLE_MAX = 2;
  W.DG_BUBBLE_GAP = 6;

  /* 우하단 버튼 다이얼 실제 rect 합집합 (없으면 고정 추정) */
  function dgDialRect(Wd, Hd) {
    try {
      const ids = ['btnAttack', 'btnSkill', 'btnSkill2', 'btnSkill3', 'btnUlt', 'btnDodge', 'btnJump'];
      let x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9, any = false;
      for (const id of ids) {
        const el = document.getElementById(id); if (!el || !el.getBoundingClientRect) continue;
        const r = el.getBoundingClientRect(); if (!(r.width > 1) || !(r.height > 1)) continue;
        any = true; x1 = Math.min(x1, r.left); y1 = Math.min(y1, r.top); x2 = Math.max(x2, r.right); y2 = Math.max(y2, r.bottom);
      }
      if (any) return { x1: x1 - 6, y1: y1 - 6, x2: Math.min(Wd, x2 + 6), y2: Math.min(Hd, y2 + 6) };
    } catch (e) {}
    return { x1: Wd - 240, y1: Hd - 340, x2: Wd, y2: Hd };
  }

  function dgLayoutBubbles() {
    try {
      if (!isDungeon()) return;
      const B = UI._bubbles || []; if (!B.length) return;
      const Wd = window.innerWidth || 390, Hd = window.innerHeight || 844;
      const V3 = window.THREE && window.THREE.Vector3;
      const v = UI._v3 || (V3 ? (UI._v3 = new V3()) : null); if (!v) return;
      /* 안전망 — 다른 경로로 3개 이상 쌓였으면 가장 오래된 것부터 제거 */
      while (B.length > (W.DG_BUBBLE_MAX || 2)) { const old = B.shift(); try { old.el.remove(); } catch (e) {} }
      const items = [];
      for (const b of B) {
        try {
          v.set(b.x, b.y, b.z).project(b.cam);
          if (v.z > 1) { b.el.style.opacity = '0'; continue; }
        } catch (e) { continue; }
        const sx = (v.x * 0.5 + 0.5) * Wd, sy = (-v.y * 0.5 + 0.5) * Hd;
        const w = b.el.offsetWidth || 110, h = b.el.offsetHeight || 30;
        items.push({ b: b, w: w, h: h, sx: sx, sy: sy });
      }
      if (!items.length) return;
      const env = { W: Wd, H: Hd, topSafe: 200, gap: W.DG_BUBBLE_GAP || 6, m: 8, dial: dgDialRect(Wd, Hd) };
      const pos = dgBubbleLayout(items.map(it => ({ sx: it.sx, sy: it.sy, w: it.w, h: it.h })), env);
      for (let i = 0; i < items.length; i++) {
        const it = items[i], p = pos[i], b = it.b;
        const pop = 1 + 0.18 * Math.sin(Math.min(1, b.t / 0.2) * Math.PI);
        const out = b.t > b.dur - 0.25 ? Math.max(0, (b.dur - b.t) / 0.25) : 1;
        b.el.style.transform = 'translate(-50%,-100%) translate(' + p.sx + 'px,' + p.sy + 'px) scale(' + (pop * out).toFixed(2) + ')';
      }
    } catch (e) {}
  }

  /* ① 던전 말풍선 상한 2개 — UI.bubbleAt 래핑 */
  try {
    const _bubbleAt = UI.bubbleAt;
    if (typeof _bubbleAt === 'function') {
      UI.bubbleAt = function (text, x, y, z, cam, dur) {
        if (isDungeon()) {
          const B = UI._bubbles || (UI._bubbles = []);
          while (B.length >= (W.DG_BUBBLE_MAX || 2)) { const old = B.shift(); try { old.el.remove(); } catch (e) {} }
        }
        return _bubbleAt.apply(this, arguments);
      };
    }
  } catch (e) {}

  /* ② 프레임 레이아웃 후처리 — UI.updateEmotes 래핑 */
  try {
    const _ue = UI.updateEmotes;
    if (typeof _ue === 'function') {
      UI.updateEmotes = function (dt) {
        const r = _ue.apply(this, arguments);
        try { if (isDungeon()) dgLayoutBubbles(); } catch (e) {}
        return r;
      };
    }
  } catch (e) {}

  D.V151UI = { version: 151, layout: dgBubbleLayout, layoutNow: dgLayoutBubbles, maxBubbles: 2, gap: 6 };
})(window.CPL);
