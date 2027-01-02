/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v9.2 — 히스토리 내비 · 캐릭터 선택 · HUD 상태/접이식 칩/배치 · 펫 상태/이름 · 보물 뽑기 · 아레나 컨트롤/FX */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
/* v90(?v=90): querySelector 캐시 — 매 프레임 호출 GC 절감 (연결 끊긴 노드만 재조회) */
const _elCache = new Map();
const $ = (s) => { let e = _elCache.get(s); if (e && e.isConnected) return e; e = document.querySelector(s); if (e) _elCache.set(s, e); else _elCache.delete(s); return e; };
const $$ = (s) => Array.from(document.querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const Sfx = () => window.GameAudio || {};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const haptic = (ms) => { try { if (D.game.settings.vibration !== false && navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };
const sfxClick = () => { try { Sfx().unlock && Sfx().unlock(); Sfx().click && Sfx().click(); } catch (e) {} };

/* ====================================================================== 1) Android 뒤로가기 내비게이션 스택 */
const nav = UI.nav = {
  stack: [], _expectPop: false, _expectTimer: null,
  init(){
    try { history.replaceState({ cplHome: true, cplDepth: 0, cplBuf: 2 }, '', location.href); } catch (e) {}
    this.trap();
    /* v50(#48638): 외부 사이트에서 게임으로 넘어온 경우에도 뒤로가기 1~2회는 내부 히스토리 버퍼에서 흡수 — 외부 페이지로 이탈 0 */
    try { history.pushState({ cplHome: true, cplDepth: 0, cplBuf: 1 }, '', location.href); } catch (e) {}
    window.addEventListener('popstate', (e) => this._onPop(e.state));
  },
  /* v50(#48638): 현재 히스토리 엔트리가 '우리 내부 스택(cplDepth>0)'일 때만 history.back() 허용.
     depth 0(=홈 트랩, 그 뒤는 외부 페이지)이면 절대 back() 하지 않고 제자리에서 트랩만 다시 무장한다. */
  safeBack(){
    try {
      const st = history.state;
      if (st && (st.cplDepth | 0) > 0) { this._expectPop = true; clearTimeout(this._expectTimer); this._expectTimer = setTimeout(() => { this._expectPop = false; }, 500); history.back(); return true; }
    } catch (e) {}
    try { if (this.stack.length) history.replaceState({ cplNav: this.top().id, cplDepth: this.stack.length }, '', location.href); else history.replaceState({ cplHome: true, cplDepth: 0 }, '', location.href); } catch (e) {}
    return false;
  },
  trap(){ try { history.pushState({ cplHome: true, cplDepth: 0 }, '', location.href); } catch (e) {} },
  top(){ return this.stack.length ? this.stack[this.stack.length - 1] : null; },
  isTop(id){ const t = this.top(); return !!t && t.id === id; },
  has(id){ return this.stack.some(x => x.id === id); },
  push(id, closeFn){
    if (this.isTop(id)) return;
    this.stack.push({ id, closeFn });
    try { history.pushState({ cplNav: id, cplDepth: this.stack.length }, '', location.href); } catch (e) {}
  },
  replaceTop(id, closeFn){
    if (this.stack.length) this.stack.pop();
    this.stack.push({ id, closeFn });
    try { history.replaceState({ cplNav: id, cplDepth: this.stack.length }, '', location.href); } catch (e) {}
  },
  drop(id){ for (let i = this.stack.length - 1; i >= 0; i--) if (this.stack[i].id === id) { this.stack.splice(i, 1); return; } },
  programmaticBack(){ return this.safeBack(); },
  // 닫기 버튼: 스택 맨 위면 history.back() + 즉시 닫기
  requestClose(id){
    const t = this.top(); if (!t || t.id !== id) return false;
    this.stack.pop();
    this.safeBack();
    try { t.closeFn(); } catch (e) {}
    return true;
  },
  _onPop(state){
    if (UI._creatorOpenedAt && performance.now() - UI._creatorOpenedAt < CREATOR_GUARD_MS && this.isTop('creator')) { try { history.pushState({ cplNav: 'creator', cplDepth: this.stack.length }, '', location.href); } catch (e) {} return; }
    if (this._expectPop) { this._expectPop = false; clearTimeout(this._expectTimer); if (!this.stack.length) { this.trap(); try { history.pushState({ cplHome: true, cplDepth: 0, cplBuf: 1 }, '', location.href); } catch (e) {} } return; }
    /* v10.9(?v=40, #46355): 내비 스택 밖의 모달/드로어(출전 모험가 선택·강화 상점·펫 상태·뽑기·일일 정산·아쿠아 방·스토리)도
       뒤로가기로 최상단 하나만 깔끔히 닫고, 현재 스택 깊이를 히스토리에 다시 무장한다. */
    if (UI.navCloseOverlay && UI.navCloseOverlay()) {
      if (this.stack.length) { const t = this.top(); try { history.pushState({ cplNav: t.id, cplDepth: this.stack.length }, '', location.href); } catch (e) {} }
      else this.trap();
      return;
    }
    const depth = (state && state.cplNav) ? (state.cplDepth || 0) : 0;
    const hadStack = this.stack.length;
    this._popTo(depth);
    if (!this.stack.length) {
      this.trap();   // 홈/타이틀: 이탈하지 않고 안전하게 머무름 (팝업 반복 없음)
      try { history.pushState({ cplHome: true, cplDepth: 0, cplBuf: 1 }, '', location.href); } catch (e) {}
      /* 이미 첫 화면(필드·타이틀) — 더 뒤로 가지 않고 제자리 유지. 짧은 안내 토스트만 (연타 스팸 방지 2.5초 스로틀) */
      if (!hadStack && D.app && (D.app.mode === 'field' || D.app.mode === 'cafe')) {
        const nowT = performance.now();
        if (!this._rootToastAt || nowT - this._rootToastAt > 2500) { this._rootToastAt = nowT; try { UI.toast && UI.toast('여기가 첫 화면이에요!', 'info'); } catch (e) {} }
      }
    }
  },
  _popTo(depth){
    while (this.stack.length > depth) { const e = this.stack.pop(); try { e.closeFn(); } catch (err) {} }
  },
  state(){ return { depth: this.stack.length, top: this.top() ? this.top().id : null, ids: this.stack.map(x => x.id) }; }
};

/* v10.9(?v=40, #46355): nav 스택에 등록되지 않은 팝업/드로어를 뒤로가기로 닫는다 (열린 것 중 화면 최상단 1개) */
UI.navCloseOverlay = function(){
  try {
    /* nav 스택에 등록된 모달(codex·bag·menu·resetConfirm·worldMap·heroPicker·mp·chat·arcadeHub·shop)은 제외 — 스택이 닫는다 */
    const sels = ['#v96StoryModal', '#dayReceipt', '#aquaRoomModal', '#svShopModal', '#svPrepModal', '#petStatusModal', '#gachaModal'];
    let target = null;
    for (const s of sels) { const m = document.querySelector(s); if (m && m.classList.contains('open')) { target = m; break; } }
    if (!target) {
      /* v116(감사 1 #2): 통합 랭킹 시트(#cplRankSheet.on)도 뒤로가기로 닫는다 */
      const rk = document.querySelector('#cplRankSheet.on');
      if (rk) {
        const rx = rk.querySelector('[data-cplrk-close]');
        if (rx) { try { rx.click(); } catch (e) {} }
        if (rk.classList.contains('on')) { rk.classList.remove('on'); try { window.CPL_RANKING && window.CPL_RANKING.close && window.CPL_RANKING.close(); } catch (e) {} }
        try { Sfx().click && Sfx().click(); } catch (e) {}
        return true;
      }
      return false;
    }
    const btn = target.querySelector('#dayReceiptOk, .v9-back, [data-aqr-close], [id$="Close"], [data-close]');
    if (btn) { try { btn.click(); } catch (e) {} }
    if (target.classList.contains('open')) { /* 버튼이 없는 모달은 표준 닫기 처리로 폴백 */
      target.classList.remove('open'); target.setAttribute('aria-hidden', 'true');
      if (target.id === 'dayReceipt') { try { D.game.daily.receiptPending = false; D.save(); } catch (e) {} }
    }
    try { Sfx().click && Sfx().click(); } catch (e) {}
    return true;
  } catch (e) { return false; }
};

/* ====================================================================== 2) 월드 플로팅 텍스트 · 말풍선 (DOM, z-index 낮음) */
UI._floats = []; UI._bubbles = [];
/* v142: 연타로 같은 자리 숫자가 겹칠 때 미세 분산 오프셋(px) — 84×46px 안에 최근 0.36초 팝이 있으면 다음 칸으로 */
const FLOAT_SPREAD = [[0, 0], [34, -8], [-34, -8], [18, -32], [-18, -32], [52, -8], [-52, -8]];
/* v147: 팡팡 러시! 데미지 팝 ↔ 상단 HUD 비겹침 — 팝 레이어 z-index 는 그대로 두고, 화면에 그릴 팝의 사각형이
   상단 HUD 박스(우상단 무기 칩 #rushWpnChip 등) + 8px 안전 여백에 걸리면 아래(또는 안쪽)로 클램프한다. */
const POP_HUD_PAD = 8;
const POP_HUD_SEL = ['#rushWpnChip', '#rushComboBadge', '#rushWaveBadge', '#rushSideBadge', '#rushBonusGauge', '#rushEvoBanner', '#arcadeQuitBtn', '#rushHud > *', '#v59Hud .v59-lv', '#v59Hud .v59-chips', '#v59Hud .v59-center', '#v59Hud .v59-back', '#v59Hud .v59-slots', '#v59Hud .v59-more'];
let _popHudBlk = { at: -1, list: [] };
function popHudBlockers(){
  let now = 0; try { now = (window.performance && performance.now) ? performance.now() : Date.now(); } catch (e) { now = 0; }
  if (_popHudBlk.at >= 0 && now - _popHudBlk.at < 90) return _popHudBlk.list;
  _popHudBlk.at = now;
  const out = [];
  try {
    const ap = document.getElementById('arcadePlay');
    if (ap && ap.classList && ap.classList.contains('show') && ap.getAttribute('data-game') === 'rush') {
      const Hd0 = window.innerHeight || 844;
      for (let i = 0; i < POP_HUD_SEL.length; i++) {
        const nodes = document.querySelectorAll(POP_HUD_SEL[i]);
        for (let k = 0; k < nodes.length; k++) {
          const el = nodes[k]; if (!el || !el.getBoundingClientRect) continue;
          const cs = window.getComputedStyle ? window.getComputedStyle(el) : null;
          if (cs && (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05)) continue;
          const r = el.getBoundingClientRect();
          if (!(r.width > 2 && r.height > 2)) continue;
          if (r.top > Hd0 * 0.55) continue; /* 상단 HUD 안전 영역만 — 하단 바는 기존 클램프가 맡는다 */
          out.push({ l: r.left, r: r.right, t: r.top, b: r.bottom });
        }
      }
    }
  } catch (e) {}
  _popHudBlk.list = out;
  return out;
}
UI._popHudBlockers = popHudBlockers;
UI._popHudBlkReset = function(){ _popHudBlk.at = -1; _popHudBlk.list = []; };
UI.floatTextWorld = function(text, x, y, z, color, cam, opt){
  opt = opt || {};
  const layer = $('#emoteLayer'); if (!layer || !cam) return;
  /* v80(§16): 크리티컬은 crit 클래스(골드/오렌지 강조) · 포물선 상승용 좌우 드리프트 dx 부여 */
  const el = document.createElement('div'); el.className = 'float3d' + (opt.big ? ' big' : '') + (opt.crit ? ' crit' : ''); el.textContent = text;
  el.style.color = color || '#fff3c4'; layer.appendChild(el);
  let spx = 0, spy = 0, s0x = null, s0y = null;
  try {
    const v = UI._v3 || (UI._v3 = new window.THREE.Vector3());
    v.set(x, y, z).project(cam);
    const Wd = window.innerWidth || 390, Hd = window.innerHeight || 700;
    s0x = (v.x * 0.5 + 0.5) * Wd; s0y = (-v.y * 0.5 + 0.5) * Hd;
    let cnt = 0;
    for (let i = UI._floats.length - 1; i >= 0; i--) {
      const o = UI._floats[i]; if (!(o.t < 0.36) || o._sx == null || o._sy == null) continue;
      if (Math.abs(o._sx - s0x) < 84 && Math.abs(o._sy - s0y) < 46) cnt++;
    }
    const sp = FLOAT_SPREAD[cnt % FLOAT_SPREAD.length]; spx = sp[0]; spy = sp[1];
  } catch (e) {}
  UI._floats.push({ el, x, y, z, cam, t: 0, dur: opt.dur || 0.85, crit: !!opt.crit, dx: ((Math.random() * 2) - 1) * (opt.drift != null ? opt.drift : 1), spx: spx, spy: spy, _sx: s0x, _sy: s0y });
  if (UI._floats.length > 24) { const f = UI._floats.shift(); try { f.el.remove(); } catch (e) {} }
};
/* v150(#44069): 모달·시트·미니게임·메뉴·채팅 드로어가 열려 있으면 월드 말풍선을 전부 끈다.
   월드 말풍선 레이어는 #hud(쌓임 30) 바깥의 body 자식이라 모달(도감·오락실 허브 등) 위로 뚫고 나왔다 */
UI.BUBBLE_BLOCK_SEL = '#arcadePlay.show, .v9-modal.open, .v9-modal[aria-hidden="false"], .sheet.open, .modal.open, #arenaUI.show, #creatorScr.open, #hudMenu.open, #chatDrawer.open';
UI.worldBubblesBlocked = function(){
  try { return !!document.querySelector(UI.BUBBLE_BLOCK_SEL); } catch (e) { return false; }
};
/* v172 병렬 5 (#44612 · #44622): 월드 말풍선 전역 규칙 — ① 동시 최대 1개(최신 우선 교체) ② 상단 중앙 안전 구역(top 18%~52%) 클램프 */
UI.WORLD_BUBBLE_SAFE = { TOP: 0.18, BOTTOM: 0.52 };
/* 말풍선은 translate(-50%,-100%) → (sx, sy) 는 말풍선의 '아래끝 중심'.
   위끝이 화면 18% 아래, 아래끝이 화면 52% 위에 오도록 클램프 → 하단 ULT·스킬 버튼 / 조이스틱 영역을 절대 침범하지 않는다. */
UI.worldBubbleSafe = function(sx, sy, Wd, Hd, bw, bh){
  Wd = +Wd || 390; Hd = +Hd || 844;
  var bwv = Math.max(40, +bw || 120), bhv = Math.max(16, +bh || 40);
  var hw = Math.min(Wd * 0.42, bwv * 0.5 + 6);
  var minX = hw + 4, maxX = Wd - hw - 4;
  var minY = Hd * UI.WORLD_BUBBLE_SAFE.TOP + bhv, maxY = Hd * UI.WORLD_BUBBLE_SAFE.BOTTOM;
  if (maxY < minY) maxY = minY;
  var x = +sx, y = +sy; if (!isFinite(x)) x = Wd * 0.5; if (!isFinite(y)) y = minY;
  return { x: Math.max(minX, Math.min(maxX, x)), y: Math.max(minY, Math.min(maxY, y)) };
};
/* 기존 월드 말풍선(펫·적 UI._bubbles · 요정 #fairyBubble · 마을주민 #v163vlBubble)을 전부 내린다 — 새 말풍선을 띄우기 직전 호출 */
UI.clearWorldBubble = function(){
  try { var B = UI._bubbles; if (B && B.length) { for (var i = B.length - 1; i >= 0; i--) { try { B[i].el.remove(); } catch (e) {} } B.length = 0; } } catch (e) {}
  try {
    var Fd = D.W && D.W.field;
    if (Fd) { Fd.fairySayT = Fd.fairySayDur || 0; }
    var fb = document.getElementById('fairyBubble');
    if (fb) { fb.classList.remove('on'); fb.setAttribute('aria-hidden', 'true'); fb.style.opacity = '0'; }
  } catch (e) {}
  try { var VL = D.VillageLife; if (VL && typeof VL.hideBubble === 'function') VL.hideBubble(); } catch (e) {}
  return true;
};
UI.bubbleAt = function(text, x, y, z, cam, dur, alive){
  const layer = $('#emoteLayer'); if (!layer || !cam) return;
  try { if (UI.worldBubblesBlocked()) return; } catch (e) {} /* v150: 모달 열림 중 생성 금지 */
  /* v10.5: 필드 펫 말풍선은 동시 1개만 (새 말풍선이 이전 것을 대체) */
  if (D.app && D.app.mode === 'field' && UI._bubbles.length) { for (const ob of UI._bubbles) { try { ob.el.remove(); } catch (e) {} } UI._bubbles.length = 0; }
  const el = document.createElement('div'); el.className = 'bubble3d'; el.textContent = text; el.style.visibility = 'hidden'; el.style.opacity = '0'; layer.appendChild(el);
  UI._bubbles.push({ el, x, y, z, cam, t: 0, dur: dur || 1.8, alive: typeof alive === 'function' ? alive : null });
  if (UI._bubbles.length > 10) { const b = UI._bubbles.shift(); try { b.el.remove(); } catch (e) {} }
};
const _origUpdateEmotes = UI.updateEmotes;
UI.updateEmotes = function(dt){
  _origUpdateEmotes(dt);
  const v = UI._v3 || (UI._v3 = new window.THREE.Vector3());
  const Wd = window.innerWidth, Hd = window.innerHeight;
  for (let i = UI._floats.length - 1; i >= 0; i--) {
    const f = UI._floats[i]; f.t += dt; if (f.t >= f.dur) { try { f.el.remove(); } catch (e) {} UI._floats.splice(i, 1); continue; }
    v.set(f.x, f.y, f.z).project(f.cam); const u = f.t / f.dur;
    /* v91(?v=92): 보상 플로팅 텍스트가 화면 좌우·상하 밖으로 잘리지 않게 가장자리 클램프 */
    if (!f._hw) { f._hw = Math.min(Wd * 0.34, (f.el.offsetWidth || 80) / 2 + 8); f._hh = (f.el.offsetHeight || 24) / 2 + 6; }
    const _sx0 = (v.x * 0.5 + 0.5) * Wd, _sy0 = (-v.y * 0.5 + 0.5) * Hd;
    f._sx = _sx0; f._sy = _sy0;
    /* v142: 연타 겹침 방지 — 같은 자리에 최근 팝이 있었으면 미세 분산 오프셋을 더해 분리 */
    const sx = Math.min(Wd - f._hw, Math.max(f._hw, _sx0 + (f.spx || 0))), sy = Math.min(Hd - f._hh - 70, Math.max(Hd * 0.09 + f._hh, _sy0 + (f.spy || 0)));
    /* v80(§16): 스케일 팝 1.45×→1.0× (0.16s ease-out) · 포물선 상승(위로 솟았다가 살짝 가라앉음) · 좌우 드리프트 */
    const _pu = Math.min(1, f.t / 0.16); const _ps = 1 + ((f.crit ? 0.55 : 0.45) * Math.pow(1 - _pu, 2));
    const _ay = f.crit ? (70 * u - 36 * u * u) : (48 * u - 14 * u * u);
    const _ax = (f.dx || 0) * 14 * Math.sin(u * Math.PI);
    /* v147: 상단 HUD 안전 영역 — 팝 사각형이 HUD 박스 + 8px 에 걸리면 아래로, 아래가 막히면 안쪽(왼쪽)으로 클램프 */
    let _fx = sx + _ax, _fy = sy - _ay;
    const _blks = popHudBlockers();
    for (let bi = 0; bi < _blks.length; bi++) {
      const b = _blks[bi];
      if (_fx + f._hw > b.l - POP_HUD_PAD && _fx - f._hw < b.r + POP_HUD_PAD && _fy + f._hh > b.t - POP_HUD_PAD && _fy - f._hh < b.b + POP_HUD_PAD) {
        const _dn = b.b + POP_HUD_PAD + f._hh;
        if (_dn <= Hd - f._hh - 70) _fy = _dn;
        else _fx = Math.max(f._hw, b.l - POP_HUD_PAD - f._hw);
      }
    }
    f.el.style.transform = 'translate(-50%,-50%) translate(' + _fx.toFixed(0) + 'px,' + _fy.toFixed(0) + 'px) scale(' + _ps.toFixed(2) + ')';
    f.el.style.opacity = (v.z < 1 ? Math.max(0, 1 - u * u) : 0).toFixed(2);
  }
  const _bubBlocked = (function(){ try { return !!(UI.worldBubblesBlocked && UI.worldBubblesBlocked()); } catch (e) { return false; } })();
  const _bubPlaced = []; /* v150: 프레임 내 놓인 말풍선 사각형 — 겹침 0px²(간격 ≥ 6px) */
  for (let i = UI._bubbles.length - 1; i >= 0; i--) {
    const b = UI._bubbles[i]; b.t += dt; if (b.t >= b.dur) { try { b.el.remove(); } catch (e) {} UI._bubbles.splice(i, 1); continue; }
    if (_bubBlocked || !b.cam || (b.alive && !b.alive())) { b.el.style.opacity = '0'; b.el.style.visibility = 'hidden'; continue; } /* v150: 모달 열림 · 대상 소실 */
    v.set(b.x, b.y, b.z).project(b.cam);
    const _rx = (v.x * 0.5 + 0.5) * Wd, _ry = (-v.y * 0.5 + 0.5) * Hd;
    /* v150(#44069): 카메라 뒤(z ≥ 1 / z ≤ -1)·화면 밖(빈 바닥 위 유령 말풍선 '배고파아…')·NaN → 띄우지 않고 즉시 숨김 */
    if (!(v.z < 1 && v.z > -1) || !isFinite(_rx) || !isFinite(_ry) || _rx < 2 || _rx > Wd - 2 || _ry < 2 || _ry > Hd - 2) {
      b.el.style.opacity = '0'; b.el.style.visibility = 'hidden'; continue;
    }
    let sx = _rx, sy = _ry;
    /* v10.5: 화면 밖 말풍선 잘림 방지 — 화면 폭 12%~88% · 높이 10%~80% 클램프 */
    /* v10.6: 필드·던전에서는 하단 HUD 액션 클러스터(회피·점프·공격) 위로 — 말풍선 bottom 이 화면 바닥에서 210px 이상 */
    const _bwFull = (b.el.offsetWidth || 120), _bhFull = (b.el.offsetHeight || 40);
    const _bw = _bwFull * 0.6 + 8, _bh = _bhFull + 8;
    const _bmode = (D.app && D.app.mode) || '';
    const _worldMode = (_bmode === 'field' || _bmode === 'dungeon');
    /* v172 병렬 5 (#44612·#44622): 필드·던전 말풍선은 상단 중앙 안전 구역(top 18%~52%) — 하단 ULT·스킬 버튼/조이스틱 영역 침범 0 */
    const _bmaxY = _worldMode ? Hd * 0.52 : Hd * 0.80;
    let _bminY = (_worldMode ? Hd * 0.18 : Hd * 0.10) + _bh;
    /* v134: 카페 말풍선(어서 오세요, 주인님!)이 인기 3 카드·메뉴판을 스치지 않게 그 아래로 클램프 */
    if (_bmode === 'cafe') { try { let bot = 0; const ct = document.getElementById('cafeTop3'); if (ct && ct.offsetParent) bot = Math.max(bot, ct.getBoundingClientRect().bottom); const mb = document.getElementById('cafeMenuBoard'); if (mb && mb.offsetParent) bot = Math.max(bot, mb.getBoundingClientRect().bottom); if (bot > 0) _bminY = Math.max(_bminY, bot + _bh + 12); } catch (e) {} }
    if (_worldMode) { const _hx = Math.min(Wd * 0.40, _bwFull * 0.5 + 8); sx = Math.min(Wd - _hx, Math.max(_hx, sx)); }
    else sx = Math.min(Wd - _bw, Math.max(_bw, sx));
    sy = Math.min(_bmaxY, Math.max(_bminY, sy));
    /* v150: 말풍선끼리 겹침 0 — 이미 놓인 말풍선과 부딪히면 6px 위로 밀고(위가 막히면 아래로), 자리가 없으면 숨김 */
    const _hw = _bwFull / 2, _hh = _bhFull;
    let _ok = false;
    for (let pass = 0; pass < 6 && !_ok; pass++) {
      let hit = null;
      for (let k = 0; k < _bubPlaced.length; k++) {
        const p = _bubPlaced[k];
        if (sx + _hw > p.left - 6 && sx - _hw < p.right + 6 && sy > p.top - 6 && sy - _hh < p.bottom + 6) { hit = p; break; }
      }
      if (!hit) { _ok = true; break; }
      sy = hit.top - 6;
      if (sy - _hh < _bminY - _bh + 8) sy = hit.bottom + 6 + _hh;
      if (sy > _bmaxY || sy - _hh < 8) { _ok = false; break; }
    }
    if (!_ok) { b.el.style.opacity = '0'; b.el.style.visibility = 'hidden'; continue; }
    _bubPlaced.push({ left: sx - _hw, right: sx + _hw, top: sy - _hh, bottom: sy });
    const pop = 1 + 0.18 * Math.sin(Math.min(1, b.t / 0.2) * Math.PI); const out = b.t > b.dur - 0.25 ? (b.dur - b.t) / 0.25 : 1;
    b.el.style.visibility = 'visible';
    b.el.style.transform = 'translate(-50%,-100%) translate(' + sx.toFixed(0) + 'px,' + sy.toFixed(0) + 'px) scale(' + (pop * out).toFixed(2) + ')';
    b.el.style.opacity = (Math.min(1, b.t / 0.1) * out).toFixed(2);
  }
};

/* ====================================================================== 3) 모달/화면 열기·닫기 + 내비 스택 연결 */
function wrapPair(openObj, openKey, closeKey, id, afterClose){
  const rawOpen = openObj[openKey], rawClose = openObj[closeKey];
  openObj['_raw_' + closeKey] = rawClose;
  openObj[closeKey] = function(silent){
    if (!silent && UI.nav.requestClose(id)) return;
    rawClose();
  };
  openObj[openKey] = function(){
    const r = rawOpen.apply(this, arguments);
    UI.nav.push(id, () => rawClose());
    return r;
  };
}
wrapPair(UI, 'openCodex', 'closeCodex', 'codex');
wrapPair(UI, 'openBag', 'closeBag', 'bag');
wrapPair(UI, 'openMenu', 'closeMenu', 'menu');
wrapPair(UI, 'confirmResetOpen', 'confirmResetClose', 'resetConfirm');
wrapPair(UI.arcade, 'openWorldMap', 'closeWorldMap', 'worldMap');
wrapPair(UI.arcade, 'openHeroPicker', 'closeHeroPicker', 'heroPicker');
wrapPair(UI.arcade, 'openMP', 'closeMP', 'mp');
wrapPair(UI.arcade, 'openChat', 'closeChat', 'chat');
wrapPair(UI.arcade, 'openHub', 'closeHub', 'arcadeHub');
if (typeof W.openShop === 'function' && typeof W.closeShop === 'function') wrapPair(W, 'openShop', 'closeShop', 'shop');

/* ====================================================================== 4) HUD 전체 메뉴 드로어 (전체 지도 · 보물 뽑기 · 멀티 · 캐릭터 · 배치) */
UI.openHudMenu = function(){
  const m = $('#hudMenu'); if (!m) return;
  m.classList.add('open'); m.setAttribute('aria-hidden', 'false');
  const b = $('#btnHudMenu'); if (b) b.setAttribute('aria-expanded', 'true');
  nav.push('hudMenu', () => UI._rawCloseHudMenu());
  try { Sfx().open && Sfx().open(); } catch (e) {}
};
UI._rawCloseHudMenu = function(){
  const m = $('#hudMenu'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); }
  const b = $('#btnHudMenu'); if (b) b.setAttribute('aria-expanded', 'false');
};
UI.closeHudMenu = function(silent){ if (!silent && nav.requestClose('hudMenu')) return; UI._rawCloseHudMenu(); };

/* ====================================================================== 5) 접이식 정보 칩 (목표 · VIP · 이벤트) + 온보딩 목표 */
UI.chipsCollapsed = function(){ return !!(D.game.hudPrefs && D.game.hudPrefs.chipsCollapsed); };
UI.applyChips = function(){
  const c = UI.chipsCollapsed();
  document.body.classList.toggle('chips-collapsed', c);
  const t = $('#chipsToggle'); if (t) { t.setAttribute('aria-expanded', c ? 'false' : 'true'); t.setAttribute('aria-label', c ? '정보 칩 펼치기' : '정보 칩 접기'); }
  const rail = $('#infoRail'); if (rail) rail.setAttribute('aria-hidden', c ? 'false' : 'true');
};
UI.setChipsCollapsed = function(v){ D.game.hudPrefs = D.game.hudPrefs || {}; D.game.hudPrefs.chipsCollapsed = !!v; D.save(); UI.applyChips(); };
UI.objectiveText = function(){
  const st = D.currentStory();
  if (st) {
    /* v118(#59170): 펼침 카드 1줄(건너뛰기/이어하기 칩과 같은 행)에 절대 말줄임 없이 들어가는 간결 표기 */
    if (st.id === 'friend') { return '① 강아지 간식'; }
    if (st.id === 'battle') return '② 결투장 1승!';
    if (st.id === 'cafe') return '③ 카페서 요리';
  }
  return '④ 오락실·던전';
};
UI.refreshInfoChips = function(){
  // 목표 칩 (1줄 · ①②③ 단계)
  const qt = $('#questText'); if (qt) { const txt = UI.objectiveText(); if (qt.textContent !== txt) qt.textContent = txt; }
  const ql = $('#questLine'); if (ql) ql.classList.toggle('done', !D.currentStory());
  // VIP 주문 칩
  const v = D.game.vip && D.game.vip.active; const vt = $('#vipChipText'); const vc = $('#vipChip'); const vd = $('#railVipDot');
  if (vt) {
    let txt;
    if (v) { const dish = D.DISHES[v.dish]; const nm = String(v.name || '').split(' ').pop(); txt = 'VIP ' + nm + ' · ' + (dish ? dish.ko : '') + ' ' + v.served + '/' + v.need; }
    else { const g0 = D.VIP_GUESTS && D.VIP_GUESTS[((D.game.daily.day || 1) - 1) % D.VIP_GUESTS.length]; txt = g0 ? ('VIP · 오늘의 손님 없음') : 'VIP · 손님 없음'; }
    if (vt.textContent !== txt) vt.textContent = txt;
    if (vc) vc.classList.toggle('on', !!v);
    if (vd) vd.classList.toggle('on', !!v);
  }
  // 이벤트 칩 (핫타임 ×2 / 다음 핫타임)
  const et = $('#eventChipText'); const ec = $('#eventChip'); const ed = $('#railEventDot');
  if (et) {
    let txt = '이벤트 · ', on = false;
    try { const h = D.arcadeHotInfo(); if (h.active) { txt += '핫타임 ×2 중'; on = true; } else txt += '핫타임 ' + Math.max(0, Math.ceil(h.nextIn / 60)) + '분 후'; } catch (e) { txt += '도감 24/24'; }
    if (et.textContent !== txt) et.textContent = txt;
    if (ec) ec.classList.toggle('on', on); if (ed) ed.classList.toggle('on', on);
  }
  // 레일 아이콘 (숨김 상태에서도 각 칩 열기 가능)
  const iv = $('#infoRail'); if (iv) { /* labels only */ }
};
$('#chipsToggle') && $('#chipsToggle').addEventListener('click', () => { sfxClick(); UI.setChipsCollapsed(!UI.chipsCollapsed()); });
$('#infoRail') && $('#infoRail').addEventListener('click', (e) => {
  const b = e.target.closest('[data-rail]'); if (!b) return; sfxClick();
  const k = b.getAttribute('data-rail');
  UI.setChipsCollapsed(false);
  if (k === 'quest') { const st = D.currentStory(); if (st) UI.poke({ key: (D.leader() || { key: 'dog' }).key, title: st.title, text: st.line }); }
  else if (k === 'vip') { UI.toast($('#vipChipText') ? $('#vipChipText').textContent : 'VIP 주문', 'good'); }
  else if (k === 'event') { UI.toast($('#eventChipText') ? $('#eventChipText').textContent : '이벤트', 'good'); }
});
$('#vipChip') && $('#vipChip').addEventListener('click', () => { sfxClick(); const v = D.game.vip && D.game.vip.active; UI.toast(v ? ('VIP 손님! 카페에서 ' + D.DISHES[v.dish].ko + ' ' + v.need + '접시를 대접하세요!') : ($('#vipChipText') ? $('#vipChipText').textContent : ''), 'good'); if (D.app.mode === 'field') { try { W.fastTravel && W.fastTravel('cafe'); } catch (e) {} } });
$('#eventChip') && $('#eventChip').addEventListener('click', () => { sfxClick(); if (D.app.mode === 'field') UI.arcade.openHub(); else UI.toast($('#eventChipText') ? $('#eventChipText').textContent : '', 'good'); });

/* ====================================================================== 6) 모험가 HP/XP · 스킬 쿨다운 · 펫 링 HP (변경분만 갱신) */
const _setTxt = (el, v) => { if (el && el.textContent !== v) el.textContent = v; };
/* v50(#48842·#48845): 12클래스 전부 스킬 의미에 1:1 맞는 보유 컬러 아이콘 — 기사 '방패 강타' = 방패 아이콘(shield-bash) */
D.COMBAT_ART=Object.freeze({
  knight:{attack:'assets/icons/chibi/128/sword.png',skill:'assets/icons/chibi/128/longsword.png'},
  ranger:{attack:'assets/icons/chibi/128/crossbow.png',skill:'assets/icons/chibi/128/quiver_of_arrows.png'},
  mage:{attack:'assets/icons/chibi/128/magic_staff.png',skill:'assets/icons/chibi/128/fire_staff.png'},
  barbarian:{attack:'assets/icons/chibi/128/battle_axe.png',skill:'assets/icons/chibi/128/flail.png'},
  rogue:{attack:'assets/icons/chibi/128/dual_daggers.png',skill:'assets/icons/chibi/128/throwing_knife.png'},
  paladin:{attack:'assets/icons/chibi/128/warhammer.png',skill:'assets/icons/chibi/128/mace.png'},
  ninja:{attack:'assets/icons/chibi/128/katana.png',skill:'assets/icons/chibi/128/throwing_knife.png'},
  witch:{attack:'assets/icons/chibi/128/magic_wand.png',skill:'assets/icons/chibi/128/crystal_orb.png'},
  blackknight:{attack:'assets/icons/chibi/128/longsword.png',skill:'assets/icons/chibi/128/war_scythe.png'},
  vampire:{attack:'assets/icons/chibi/128/dagger.png',skill:'assets/icons/chibi/128/potion.png'},
  druid:{attack:'assets/icons/chibi/128/magic_staff.png',skill:'assets/icons/chibi/128/spear.png'},
  cleric:{attack:'assets/icons/chibi/128/magic_wand.png',skill:'assets/icons/chibi/128/spell_tome.png'}
});
function updateCombatArt(cls,def){
  const art=D.COMBAT_ART[cls],atk=$('#btnAttack'),sk=$('#btnSkill');
  if(!atk||!sk) return;
  /* v134: 공격 버튼 = 현재 장착 무기의 3D GLB 1:1 렌더 아이콘 · 스킬 버튼 = 직업 고유 스킬 아이콘(D.SKILL_ICON, v125-hud 가 반영) — 두 버튼 모두 칼 금지 */
  let wid=cls+'_w0'; try{ const st=W.equipState?W.equipState():null; if(st&&st.equip&&st.equip.weapon) wid=st.equip.weapon; }catch(e){}
  const wsrc=atk.dataset.artClass===cls&&atk.dataset.artWeapon===wid?null:((D.equipIconSrc?D.equipIconSrc(wid):(art&&art.attack))||(art&&art.attack));
  const skIconId=(D.SKILL_ICON&&D.SKILL_ICON[cls])||null;
  const ssrc=skIconId?('assets/icons/chibi/128/'+skIconId+'.png?v=171'):(art&&art.skill);
  const key=cls+'|'+wsrc+'|'+ssrc;
  if(atk.dataset.artKey!==key){
    atk.dataset.artKey=key; atk.dataset.artClass=cls; atk.dataset.artWeapon=wid;
    const aw=(D.equipIconSrc?D.equipIconSrc(wid):(art&&art.attack));
    if(aw){atk.dataset.art=cls; const ai=$('#hudAttackArt'); if(ai)ai.src=aw; if(atk.style&&atk.style.setProperty)atk.style.setProperty('--v134-attack-icon','url("'+aw+'")');}else delete atk.dataset.art;
    if(ssrc){sk.dataset.art=cls; const si=$('#hudSkillArt'); if(si)si.src=ssrc; if(sk.style&&sk.style.setProperty)sk.style.setProperty('--v125-skill-icon','url("'+ssrc+'")');}else delete sk.dataset.art;
    sk.setAttribute('aria-label',(def?.skill||'스킬')+' · 길게 눌러 펫 스킬 선택');
    sk.title=(def?.skill||'스킬')+' · 길게 눌러 펫 스킬 선택';
  }
}
UI.updateHeroStatus = function(){
  const g = D.game; const h = g.hero || {}; const cls = h.cls || 'knight'; const cd = D.HERO_CLASSES[cls] || D.HERO_CLASSES.knight;
  const lvl = Math.max(1, h.lvl || 1); const xp = Math.max(0, h.xp || 0); const need = D.heroXpNeed(lvl);
  let hp = 100, maxHp = 100;
  if (D.app && D.app.mode === 'dungeon' && W.dungeonState) { try { const ds = W.dungeonState(); hp = ds.player.hp; maxHp = ds.player.maxHp; } catch (e) {} }
  else if (D.app && D.app.mode === 'field' && W.field && W.field.hero) { const Fd = W.field; const p = Fd.player; if (p && p.hp != null) { hp = p.hp; maxHp = p.maxHp || 100; } }
  _setTxt($('#heroLv'), 'Lv.' + lvl); /* v9.9 (#41811): 12클래스 전부 실제 클래스 이름 표시 (흑기사가 레인저로 보이던 버그) */ _setTxt($('#heroClsName'), (cd && cd.ko) || '기사');
  _setTxt($('#heroHpNum'), Math.round(hp) + ' / ' + Math.max(1, Math.round(maxHp)));
  const hf = $('#heroHpFill'); if (hf) { const w = Math.round(clamp(hp / Math.max(1, maxHp), 0, 1) * 100) + '%'; if (hf.style.width !== w) hf.style.width = w; }
  const xf = $('#heroXpFill'); if (xf) { const w = Math.round(clamp(xp / need, 0, 1) * 100) + '%'; if (xf.style.width !== w) xf.style.width = w; }
  /* v142: HP 잔상(딜레이 드레인) — 피해를 입으면 밝은 잔상이 0.32초 늦게 따라 줄고(피격감), 회복하면 잔상도 즉시 찪다 */
  const _hpPct = Math.round(clamp(hp / Math.max(1, maxHp), 0, 1) * 100);
  const hg = $('#heroHpGhost');
  if (hg) {
    const _prevPct = (UI._hpGhostPct == null) ? _hpPct : UI._hpGhostPct;
    const _hw = _hpPct + '%';
    if (_hpPct >= _prevPct) { hg.style.transition = 'none'; hg.style.width = _hw; }
    else { hg.style.transition = ''; hg.style.width = _hw; }
    UI._hpGhostPct = _hpPct;
  }
  /* v142: MP 바 · 수치 — V105.mp() 실데이터(없으면 maxMp 기본값) 연동 */
  let _mp = 0, _mx = 0;
  try { if (D.V105 && D.V105.mp) { _mp = D.V105.mp(); _mx = D.V105.maxMp(); } } catch (e) {}
  if (!(_mx > 0)) _mx = 60;
  const mf = $('#heroMpFill'); if (mf) { const w = Math.round(clamp(_mp / Math.max(1, _mx), 0, 1) * 100) + '%'; if (mf.style.width !== w) mf.style.width = w; }
  _setTxt($('#heroMpNum'), 'MP ' + Math.round(_mp) + '/' + Math.round(_mx));
  const hh = $('#heroHud'); if (hh) { hh.setAttribute('data-cls', cls); const _low = (hp / Math.max(1, maxHp)) < 0.25 && hp > 0; if (hh.classList.contains('low-hp') !== _low) hh.classList.toggle('low-hp', _low); }
  updateCombatArt(cls,cd);
  const dungeon = D.app?.mode === 'dungeon';
  const combat = dungeon ? W.dungeon : W.field;
  const dodge = $('#btnDodge');
  if (dodge) {
    const left = combat?.dodgeCd || 0;
    const value = Math.round(clamp(left / (dungeon ? 1 : 1.1), 0, 1) * 100) + '%';
    if (dodge.style.getPropertyValue('--gds-cd') !== value) dodge.style.setProperty('--gds-cd', value);
    dodge.classList.toggle('cooling', left > 0);
  }
  const sf = $('#skillFill'); const sb = $('#btnSkill');
  if (sf && sb) {
    const cd0 = combat?.skillCd || 0; const pct = Math.round(clamp(1 - cd0 / (dungeon ? 6 : W.FIELD_SKILL_CD || 6), 0, 1) * 100);
    const w = pct + '%'; if (sf.style.width !== w) sf.style.width = w;
    const ready = cd0 <= 0; if (sb.classList.contains('ready') !== ready) sb.classList.toggle('ready', ready);
    sb.style.setProperty('--gds-cd',(100-pct)+'%');
    /* v142: MP 부족 시 숨기지 않고 dim(lowmp) — 스킬 버튼에 작은 MP 소모량 상시 표기(평타=0) */
    const _mpNow = (D.V105 && D.V105.mp) ? D.V105.mp() : 0;
    const _mpCost = (D.V105 && D.V105.SKILL_MP_COST) || 0;
    const _lowMp = ready && _mpNow < _mpCost;
    if (sb.classList.contains('lowmp') !== _lowMp) sb.classList.toggle('lowmp', _lowMp);
    const mc = $('#skillMpCost'); if (mc) { _setTxt(mc, 'MP ' + _mpCost); if (mc.classList.contains('short') !== (_mpNow < _mpCost)) mc.classList.toggle('short', _mpNow < _mpCost); }
    const cdTxt = ready ? '' : Math.ceil(cd0).toString(); _setTxt($('#skillCdTxt'), cdTxt);
  }
  // 대표 펫 HP 바 (작은 막대)
  const lead = D.leader(); const php = $('#petRingHp'); const pr = $('#petRing');
  if (lead && php) { const ratio = clamp(1, 0, 1); const w = Math.round(ratio * 100) + '%'; if (php.style.width !== w) php.style.width = w; if (pr) pr.setAttribute('title', D.petName(lead)); }
  // 접이식 칩 · 지도 · 정보
  try { UI.refreshInfoChips(); } catch (e) {}
};
const _origRefreshHud = UI.refreshHud;
UI.refreshHud = function(){ const r = _origRefreshHud.apply(this, arguments); try { UI.updateHeroStatus(); } catch (e) {} return r; };

/* ====================================================================== 7) 펫 상태 · 이름 변경 모달 (v127: 동행 N/3마리 · ATK/HP/SPD · 동행 선택 · 교체 델타) */
UI._petStatusDelta = null;
UI.openPetStatus = function(uid){
  const g = D.game; let ent = uid != null ? D.petByUid(+uid) : D.leader();
  if (!ent) { UI.toast('아직 친구가 없어요! 야생 펫에게 간식을 주면 첫 친구가 돼요.', 'warn'); return false; }
  UI.petStatusUid = ent.uid; UI._petStatusDelta = null; UI.renderPetStatus();
  const m = $('#petStatusModal'); if (m) { m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); }
  nav.push('petStatus', () => UI._rawClosePetStatus());
  try { Sfx().open && Sfx().open(); } catch (e) {}
  return true;
};
UI._rawClosePetStatus = function(){ const m = $('#petStatusModal'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); } UI._petStatusDelta = null; };
UI.closePetStatus = function(silent){ if (!silent && nav.requestClose('petStatus')) return; UI._rawClosePetStatus(); };

/* v127: 펫 상태 모달 헬퍼 — 코어 스탯(ATK/HP/SPD)과 대표 교체 델타(+N / -N) */
function psCore(ent){ try { if (UI.petCoreStats) return UI.petCoreStats(ent); } catch (e) {} return ent ? { atk: D.petAtk(ent), hp: D.petMaxHp(ent), spd: D.petSpeed(ent) } : { atk: 0, hp: 0, spd: 0 }; }
function psLeaderCore(){ const le = D.leader ? D.leader() : null; return psCore(le); }
function psDeltaOf(before, after){
  try { const d = UI.statDelta(before, after); const text = UI.statDeltaText(d); return { d: d, text: text, sum: (d.atk || 0) + (d.hp || 0) + (d.spd || 0) * 100 }; } catch (e) { return { d: { atk: 0, hp: 0, spd: 0 }, text: '', sum: 0 }; }
}
function psAfterChange(msg){
  try { D.save && D.save(); } catch (e) {}
  UI.renderPetStatus();
  try { UI.refreshHud && UI.refreshHud(); } catch (e) {}
  if (D.app && D.app.mode === 'field' && W.spawnPartyPets) { try { W.spawnPartyPets(); } catch (e) {} }
  if (msg) UI.toast(msg, 'good');
}
UI.renderPetStatus = function(){
  const g = D.game; const ent = D.petByUid(UI.petStatusUid) || D.leader(); if (!ent) return;
  const def = D.PETS[ent.key]; const rar = D.RARITY[def.rarity]; const au = D.AURA[ent.aura || 'none']; const el = D.ELEM[def.elem];
  const sub = $('#petStatusSub'); if (sub) sub.textContent = rar.ko + ' · ' + el.ko + ' 속성 · ' + def.role;
  const body = $('#petStatusBody'); if (!body) return;
  const need = D.xpNeed(ent.lvl); const isLeader = g.party[0] === ent.uid; const inParty = g.party.includes(ent.uid);
  const sig = D.signatureOf ? D.signatureOf(ent) : null;
  const st = psCore(ent); const evo = UI.evoStage ? UI.evoStage(ent) : 0;
  const sum = UI.partySummary ? UI.partySummary(g) : { count: g.party.length, max: 3, free: Math.max(0, 3 - g.party.length), full: g.party.length >= 3, leaderUid: g.party[0], party: g.party.slice(0, 3) };
  const leadUid = sum.leaderUid; const leadCore = psLeaderCore();
  const delta = UI._petStatusDelta;
  const fmtSpd = UI.fmtSpd || function(v){ return (+v).toFixed(2) + '×'; };
  const nameOf = function(e){ return D.petName ? D.petName(e) : ((D.PETS[e.key] || {}).ko || ''); };

  /* 동행 슬롯 3칸 — 상단 1줄(동행 N/3마리) + 탭해서 그 펫 선택 */
  let slotsHtml = '';
  for (let i = 0; i < sum.max; i++) {
    const uid = sum.party[i]; const e = uid ? D.petByUid(uid) : null;
    if (e) {
      const on = e.uid === ent.uid;
      slotsHtml += '<button type="button" class="ps-slot' + (i === 0 ? ' leader' : '') + (on ? ' sel' : '') + '" data-ps-slot="' + e.uid + '" aria-pressed="' + (on ? 'true' : 'false') + '" style="flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:6px 4px;border:0;border-radius:12px;cursor:pointer;background:' + (on ? '#E6F5F3' : '#FAF8F4') + ';box-shadow:' + (on ? 'inset 0 0 0 2px #109386' : 'none') + ';color:#2F3D3B">' +
        '<img src="' + W.portrait(e.key) + '" alt="" draggable="false" style="width:34px;height:34px;object-fit:contain">' +
        '<b style="font-size:11px;font-weight:800;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(nameOf(e)) + '</b>' +
        '<small style="font-size:10px;font-weight:800;color:' + (i === 0 ? '#0D7A70' : '#6E787C') + '">' + (i === 0 ? '대표' : '동행') + (on ? ' · 선택' : '') + '</small></button>';
    } else {
      slotsHtml += '<div class="ps-slot empty" style="flex:1 1 0;min-width:0;min-height:76px;display:flex;align-items:center;justify-content:center;border-radius:12px;background:#FAF8F4;color:#9AA3A6;font-size:11px;font-weight:800">＋ 빈 자리</div>';
    }
  }
  /* 보유 친구 목록 — 동행 우선 → 레벨 높은 순. 탭=선택, [동행]=원터치 편성/교체 */
  const partyIdx = function(uid){ return sum.party.indexOf(uid); };
  const list = (g.captured || []).slice().sort(function(a, b){
    const pa = partyIdx(a.uid), pb = partyIdx(b.uid);
    if (pa >= 0 && pb >= 0) return pa - pb;
    if (pa >= 0) return -1; if (pb >= 0) return 1;
    return (b.lvl || 1) - (a.lvl || 1) || a.uid - b.uid;
  });
  let listHtml = '';
  list.forEach(function(c){
    const d = D.PETS[c.key]; if (!d) return;
    const cs = psCore(c); const isSel = c.uid === ent.uid; const inP = partyIdx(c.uid) >= 0; const isL = c.uid === leadUid;
    const cevo = UI.evoStage ? UI.evoStage(c) : 0;
    let dHtml = '';
    if (c.uid !== leadUid) {
      const dd = psDeltaOf(leadCore, cs);
      if (dd.text) dHtml = '<small style="font-size:10px;font-weight:800;color:' + (dd.sum > 0 ? '#0D7A70' : '#B0453A') + '">대표 대비 ' + esc(dd.text) + '</small>';
    }
    listHtml += '<div class="ps-item' + (isSel ? ' sel' : '') + (inP ? ' in' : '') + '" style="display:flex;align-items:center;gap:6px;padding:6px;border-radius:12px;background:' + (isSel ? '#E6F5F3' : '#FAF8F4') + '">' +
      '<button type="button" class="ps-item-main" data-ps-pick="' + c.uid + '" aria-pressed="' + (isSel ? 'true' : 'false') + '" style="flex:1;min-width:0;display:flex;align-items:center;gap:8px;border:0;background:transparent;padding:0;text-align:left;cursor:pointer;color:#232B2E">' +
        '<img src="' + W.portrait(c.key) + '" alt="" draggable="false" style="width:36px;height:36px;flex:none;object-fit:contain">' +
        '<span style="min-width:0;flex:1;display:flex;flex-direction:column;gap:1px">' +
          '<b style="font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(nameOf(c)) + (isL ? ' <em style="font-style:normal;font-size:10px;color:#0D7A70;background:#D6EEEA;border-radius:999px;padding:1px 5px">대표</em>' : '') + (inP && !isL ? ' <em style="font-style:normal;font-size:10px;color:#6E787C;background:#ECE7DF;border-radius:999px;padding:1px 5px">동행</em>' : '') + '</b>' +
          '<small style="font-size:11px;color:#6E787C;font-weight:800">Lv.' + c.lvl + ' · 진화 ' + cevo + '단계 · ATK ' + cs.atk + ' · HP ' + cs.hp + ' · SPD ' + fmtSpd(cs.spd) + '</small>' +
          dHtml +
        '</span></button>' +
      '<button type="button" class="ps-item-act' + (inP ? ' on' : '') + '" data-ps-quick="' + c.uid + '" aria-pressed="' + (inP ? 'true' : 'false') + '" style="flex:none;min-height:34px;padding:0 10px;border:0;border-radius:10px;font-weight:800;font-size:11px;cursor:pointer;white-space:nowrap;background:' + (inP ? '#E6F5F3' : '#0F766E') + ';color:' + (inP ? '#0D7A70' : '#FAF8F4') + '">' + (inP ? '동행 중' : (sum.full ? '교체' : '동행')) + '</button></div>';
  });

  let deltaHtml = '';
  if (delta) {
    if (delta.text) deltaHtml = '<em class="ps-delta" style="margin-left:auto;font-style:normal;font-weight:900;font-size:11px;border-radius:999px;padding:2px 7px;white-space:nowrap;background:' + (delta.up ? '#D6EEEA' : '#FBE9E6') + ';color:' + (delta.up ? '#0D7A70' : '#B0453A') + '">' + (delta.up ? '▲ ' : '▼ ') + esc(delta.text) + '</em>';
    else deltaHtml = '<em class="ps-delta" style="margin-left:auto;font-style:normal;font-weight:800;font-size:11px;border-radius:999px;padding:2px 7px;white-space:nowrap;background:#ECE7DF;color:#6E787C">스탯 변화 없음</em>';
  }

  body.innerHTML =
    '<div class="ps-party" style="background:#F1EDE6;border-radius:14px;padding:8px 10px;display:flex;flex-direction:column;gap:6px">' +
      '<div class="ps-party-head" style="display:flex;align-items:center;gap:6px;font-size:12px;color:#6E787C;font-weight:800;min-width:0">' +
        '<b style="color:#232B2E;font-size:13px;font-weight:900;white-space:nowrap">동행 <em style="font-style:normal;color:#0D7A70">' + sum.count + '/' + sum.max + '마리</em></b>' +
        '<span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + (sum.full ? '가득 참' : '빈 자리 ' + sum.free) + ' · 탭해 선택</span>' + deltaHtml +
      '</div>' +
      '<div class="ps-slots" style="display:flex;gap:6px">' + slotsHtml + '</div>' +
    '</div>' +
    '<div class="ps-hero"><div class="ps-face" style="border-color:' + rar.color + '"><img src="' + W.portrait(ent.key) + '" alt="' + esc(def.ko) + '"></div>' +
      '<div class="ps-info"><b>' + esc(nameOf(ent)) + ' <em>Lv.' + ent.lvl + '</em></b><small>' + esc(def.ko) + (nameOf(ent) !== def.ko ? ' (원래 이름)' : '') + ' · ' + esc(def.role) + ' · 진화 ' + evo + '단계</small>' +
      '<span class="ps-aura" style="color:' + au.hex + '">' + au.ko + ' (Tier ' + au.tier + ')</span></div></div>' +
    '<div class="ps-stats" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px">' +
      '<div class="ps-stat atk" style="background:#F1EDE6;border-radius:12px;padding:7px 6px;text-align:center"><small style="display:block;font-size:10px;font-weight:800;color:#6E787C;letter-spacing:.04em">ATK</small><b style="font-size:16px;font-weight:900;color:#232B2E">' + st.atk + '</b></div>' +
      '<div class="ps-stat hp" style="background:#F1EDE6;border-radius:12px;padding:7px 6px;text-align:center"><small style="display:block;font-size:10px;font-weight:800;color:#6E787C;letter-spacing:.04em">HP</small><b style="font-size:16px;font-weight:900;color:#232B2E">' + st.hp + '</b></div>' +
      '<div class="ps-stat spd" style="background:#F1EDE6;border-radius:12px;padding:7px 6px;text-align:center"><small style="display:block;font-size:10px;font-weight:800;color:#6E787C;letter-spacing:.04em">SPD</small><b style="font-size:16px;font-weight:900;color:#232B2E">' + fmtSpd(st.spd) + '</b></div>' +
    '</div>' +
    '<div class="ps-bars"><div class="ps-row"><span>경험치</span><div class="ps-bar xp"><i style="width:' + Math.min(100, Math.round(ent.xp / Math.max(1, need) * 100)) + '%"></i></div><b>' + ent.xp + '/' + need + '</b></div></div>' +
    '<div class="ps-rename"><label for="petNameInput">이름 변경</label><div><input id="petNameInput" type="text" maxlength="12" placeholder="' + esc(def.ko) + '" value="' + esc(nameOf(ent)) + '" autocomplete="off"><button type="button" id="petNameSave" class="cp-btn small">저장</button></div></div>' +
    (sig ? '<div class="ps-sig">필살기 · <b>' + esc(sig.name) + '</b>' + (sig.unlocked ? ' 해금!' : ' (진화 Lv.5 해금)') + '</div>' : '') +
    '<div class="ps-btns"><button type="button" class="cd-btn' + (isLeader ? ' on' : '') + '" id="psLeader">' + (isLeader ? '★ 대표 펫' : '☆ 대표 지정') + '</button>' +
      '<button type="button" class="cd-btn' + (inParty ? ' on' : '') + '" id="psParty">' + (inParty ? '🐾 동행 해제' : '🐾 동행 편성') + '</button>' +
      '<button type="button" class="cd-btn" id="psTreat"' + (g.treats <= 0 ? ' disabled' : '') + '>진화 사탕 · ' + g.treats + '</button>' +
      ((g.evoGold || 0) > 0 ? '<button type="button" class="cd-btn gold" id="psGoldTreat">황금 진화 사탕 · ' + g.evoGold + '</button>' : '') + '</div>' +
    '<div class="ps-list-head" style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-top:2px"><b style="font-size:13px;font-weight:900;color:#232B2E">동행 선택 · 보유 ' + list.length + '마리</b><span style="font-size:11px;color:#6E787C;font-weight:700">탭=선택 · [동행]=원터치 교체</span></div>' +
    '<div class="ps-list" style="display:flex;flex-direction:column;gap:5px">' + listHtml + '</div>';
};
$('#petStatusClose') && $('#petStatusClose').addEventListener('click', () => { sfxClick(); UI.closePetStatus(); });
$('#petStatusModal') && $('#petStatusModal').addEventListener('pointerdown', (e) => { if (e.target === $('#petStatusModal')) UI.closePetStatus(); });
$('#petStatusBody') && $('#petStatusBody').addEventListener('click', (e) => {
  const uid = UI.petStatusUid; const ent = D.petByUid(uid); if (!ent) return;
  const t = e.target;
  if (t.closest('#petNameSave')) {
    const inp = $('#petNameInput'); const r = D.renamePet(uid, inp ? inp.value : '');
    sfxClick(); UI.toast('이름이 「' + r.name + '」로 바뀌었어요!', 'good'); UI.renderPetStatus(); UI.refreshHud(); UI.updateLabelsAfterRename && 0;
  } else if (t.closest('#psLeader')) {
    const before = psLeaderCore(); D.setLeader(uid); sfxClick();
    const dd = psDeltaOf(before, psLeaderCore());
    UI._petStatusDelta = { text: dd.text, up: dd.sum > 0 };
    psAfterChange('「' + (D.petName(ent)) + '」 대표 펫 교체!' + (dd.text ? ' · ' + dd.text : ''));
  }
  else if (t.closest('#psParty')) {
    const before = psLeaderCore(); const was = D.game.party.includes(uid);
    const ok = D.toggleParty(uid);
    if (!ok && !D.game.party.includes(uid)) { UI.toast('동행은 최대 ' + (UI.PARTY_MAX || 3) + '마리까지예요. 아래 [교체]로 바로 바꿀 수 있어요.', 'warn'); return; }
    sfxClick();
    const sum2 = UI.partySummary ? UI.partySummary(D.game) : { count: D.game.party.length, max: 3 };
    const dd = psDeltaOf(before, psLeaderCore());
    UI._petStatusDelta = dd.text ? { text: dd.text, up: dd.sum > 0 } : null;
    psAfterChange('「' + D.petName(ent) + '」 ' + (was ? '동행 해제' : '동행 합류') + ' (' + sum2.count + '/' + sum2.max + '마리)' + (dd.text ? ' · ' + dd.text : ''));
  }
  else if (t.closest('#psTreat') || t.closest('#psGoldTreat')) {
    const golden = !!t.closest('#psGoldTreat'); const r = D.useTreat(uid, golden);
    if (r.ok) { sfxClick(); const ev = r.evo || {}; if (ev.lvTierUp || ev.moveUnlocked || ev.auraUp) { UI.evoFlash(); UI.toast('진화! 「' + D.petName(ent) + '」 Lv.' + r.lvl + (ev.moveUnlocked ? ' · 필살기 「' + ev.moveName + '」 해금!' : ''), 'good'); D.advanceStory('cafe'); try { Sfx().forgeSuccess && Sfx().forgeSuccess(); } catch (er) {} } else UI.toast('진화 사탕 냠냠! Lv.' + r.lvl, 'good'); }
    else UI.toast(r.reason === 'max' ? '이미 최고 레벨이에요!' : '진화 사탕이 부족해요.', 'warn');
    UI._petStatusDelta = null;
    psAfterChange('');
  }
  else if (t.closest('[data-ps-slot]') || t.closest('[data-ps-pick]')) {
    const el2 = t.closest('[data-ps-slot]') || t.closest('[data-ps-pick]');
    const u2 = +(el2.getAttribute(el2.hasAttribute('data-ps-slot') ? 'data-ps-slot' : 'data-ps-pick'));
    if (u2 && D.petByUid(u2)) { UI.petStatusUid = u2; UI._petStatusDelta = null; sfxClick(); UI.renderPetStatus(); }
  }
  else if (t.closest('[data-ps-quick]')) {
    const u2 = +t.closest('[data-ps-quick]').getAttribute('data-ps-quick'); const c = D.petByUid(u2); if (!c) return;
    const g2 = D.game; const was = g2.party.includes(u2); const before = psLeaderCore();
    if (was) {
      if (g2.party.length <= 1) { UI.toast('마지막 동행은 해제할 수 없어요.', 'warn'); return; }
      D.toggleParty(u2); sfxClick();
      const sum2 = UI.partySummary ? UI.partySummary(g2) : { count: g2.party.length, max: 3 };
      const dd = psDeltaOf(before, psLeaderCore());
      UI._petStatusDelta = dd.text ? { text: dd.text, up: dd.sum > 0 } : null;
      psAfterChange('「' + D.petName(c) + '」 동행 해제 (' + sum2.count + '/' + sum2.max + '마리)' + (dd.text ? ' · ' + dd.text : ''));
    } else {
      const sum0 = UI.partySummary ? UI.partySummary(g2) : { count: g2.party.length, max: 3 };
      let outEnt = null;
      if (sum0.full) { const outUid = g2.party[sum0.max - 1]; outEnt = D.petByUid(outUid); if (outUid) D.toggleParty(outUid); }
      const ok = D.toggleParty(u2);
      if (!ok) { UI.toast('동행 교체에 실패했어요.', 'warn'); UI.renderPetStatus(); return; }
      sfxClick();
      const sum2 = UI.partySummary ? UI.partySummary(g2) : { count: g2.party.length, max: 3 };
      const dd = psDeltaOf(before, psLeaderCore());
      UI._petStatusDelta = dd.text ? { text: dd.text, up: dd.sum > 0 } : null;
      if (outEnt) psAfterChange('동행 교체! 「' + D.petName(outEnt) + '」 나가고 「' + D.petName(c) + '」 합류 (' + sum2.count + '/' + sum2.max + '마리)' + (dd.text ? ' · ' + dd.text : ''));
      else psAfterChange('「' + D.petName(c) + '」 동행 합류 (' + sum2.count + '/' + sum2.max + '마리)');
    }
  }
});

/* ====================================================================== 8) 보물 뽑기 (1× / 5× · 스킵 · 희귀/전설 연출) */
const GACHA = UI._gacha = { results: [], revealed: 0, busy: false, skipped: false, timer: null };
function gachaRoll(){
  const g = D.game; const r = Math.random();
  if (r < 0.42) { const n = 40 + Math.floor(Math.random() * 50); g.coins += n; return { kind: 'coin', rarity: 'common', label: '코인 +' + n, amount: n }; }
  if (r < 0.58) { const n = 1 + Math.floor(Math.random() * 3); g.snacks += n; return { kind: 'snack', rarity: 'common', label: '간식 +' + n, amount: n }; }
  if (r < 0.72) { g.treats += 1; return { kind: 'treat', rarity: 'uncommon', label: '진화 사탕 +1', amount: 1 }; }
  if (r < 0.82) { const id = D.DISH_ORDER[(Math.random() * D.DISH_ORDER.length) | 0]; g.dishes[id] = (g.dishes[id] || 0) + 1; return { kind: 'dish', rarity: 'uncommon', label: D.DISHES[id].ko + ' +1', amount: 1 }; }
  if (r < 0.90) { g.evoGold = (g.evoGold || 0) + 1; return { kind: 'evoGold', rarity: 'rare', label: '황금 진화 사탕 +1', amount: 1 }; }
  const pool = D.PET_KEYS.filter(k => !D.hasPet(k));
  if (pool.length) {
    const weights = pool.map(k => ({ k, w: D.RARITY[D.PETS[k].rarity].rank <= 2 ? 6 : D.PETS[k].rarity === 'rare' ? 3 : D.PETS[k].rarity === 'legendary' ? 1.2 : 0.5 }));
    let tot = weights.reduce((n, x) => n + x.w, 0), pick = Math.random() * tot, chosen = weights[0].k; for (const x of weights) { pick -= x.w; if (pick <= 0) { chosen = x.k; break; } }
    const e = D.grantPet(chosen); const rk = D.PETS[chosen].rarity;
    return { kind: 'pet', rarity: rk === 'common' || rk === 'uncommon' ? 'rare' : rk, label: '새 친구 「' + D.PETS[chosen].ko + '」!', key: chosen, amount: 1 };
  }
  g.evoGold = (g.evoGold || 0) + 2; return { kind: 'evoGold', rarity: 'legendary', label: '황금 진화 사탕 +2', amount: 2 };
}
/* v76(#50199): 뽑기 카드 등급 한글 통일 — LEGEND/RARE/UNCOMMON/COMMON 영문 라벨 노출 0 */
function gachaRarKo(r){ return ({ legendary: '전설', epic: '영웅', rare: '희귀', uncommon: '고급', common: '일반' })[r] || '일반'; }
function gachaRender(){
  const g = D.game; const tk = g.arcade.tickets || 0; const sub = $('#gachaTickets'); if (sub) sub.textContent = '뽑기권 ' + tk;
  const b1 = $('#gacha1'), b5 = $('#gacha5'), sk = $('#gachaSkip');
  if (b1) { b1.textContent = '1× 뽑기'; b1.disabled = GACHA.busy || tk < 1; }
  if (b5) { b5.textContent = '5× 뽑기'; b5.disabled = GACHA.busy || tk < 5; }
  if (sk) { sk.disabled = !GACHA.busy || GACHA.skipped; sk.classList.toggle('ready', GACHA.busy && !GACHA.skipped); }
  const rv = $('#gachaReveal'); if (rv) {
    if (!GACHA.results.length) rv.innerHTML = '<div class="gacha-empty">보물 상자를 열어 뽑기권을 써 보세요!</div>';
    else rv.innerHTML = GACHA.results.map((r, i) => '<div class="gacha-card r-' + r.rarity + (i < GACHA.revealed ? ' on' : '') + '" data-gi="' + i + '"><i class="gc-rar">' + gachaRarKo(r.rarity) + '</i>' + (r.key ? '<img src="' + W.portrait(r.key) + '" alt="">' : '<span class="gc-ico">' + (r.kind === 'coin' ? '●' : r.kind === 'snack' ? '◆' : '★') + '</span>') + '<b>' + esc(r.label) + '</b></div>').join('') + '<div class="gacha-skip-hint">' + (GACHA.busy && !GACHA.skipped ? '스킵을 누르면 한 번에 공개!' : '') + '</div>';
  }
  const chest = $('#gachaChest'); if (chest) chest.classList.toggle('opening', GACHA.busy);
}
UI.openGacha = function(){
  /* v135: 보물 뽑기 단일 경로 = CPL.V96.openGacha(10×·보석·천장·확률표·치비 아이콘 무대) — 구 1×/5× 렌더 경로는 폴백으로만 남김 */
  /* v141: V96 은 IIFE 스코프라 window.V96 이 늘 undefined → CPL.V96(=D.V96) 로 통일 */
  const V = window.CPL && CPL.V96;
  if (V && typeof V.openGacha === 'function') {
    V.openGacha();
    nav.push('gacha', () => { try { V.skipGacha && V.skipGacha(); } catch (e) {} UI._rawCloseGacha(); });
    try { Sfx().open && Sfx().open(); } catch (e) {}
    return;
  }
  UI.renderMenu && 0; gachaRender();
  const m = $('#gachaModal'); if (m) { m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); }
  nav.push('gacha', () => UI._rawCloseGacha());
  try { Sfx().open && Sfx().open(); } catch (e) {}
};
UI._rawCloseGacha = function(){ clearInterval(GACHA.timer); GACHA.busy = false; const m = $('#gachaModal'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); } };
UI.closeGacha = function(silent){ if (!silent && nav.requestClose('gacha')) return; UI._rawCloseGacha(); };
UI.runGacha = function(n){
  const g = D.game; n = n === 5 ? 5 : 1;
  if (GACHA.busy) return { ok: false, reason: 'busy' };
  if ((g.arcade.tickets || 0) < n) { UI.toast('뽑기권이 부족해요! 펫도쿠 클리어로 모아 보세요.', 'warn'); try { Sfx().error && Sfx().error(); } catch (e) {} return { ok: false, reason: 'tickets', tickets: g.arcade.tickets || 0 }; }
  g.arcade.tickets -= n; g.gacha = g.gacha || { pulls: 0, lastBest: '' }; g.gacha.pulls = (g.gacha.pulls || 0) + n;
  const res = []; for (let i = 0; i < n; i++) res.push(gachaRoll());
  const best = res.some(r => r.rarity === 'legendary') ? 'legendary' : res.some(r => r.rarity === 'rare') ? 'rare' : res.some(r => r.rarity === 'uncommon') ? 'uncommon' : 'common';
  if (best === 'legendary' || best === 'rare') g.gacha.lastBest = best;
  D.save(); UI.refreshHud();
  GACHA.results = res; GACHA.revealed = 0; GACHA.busy = true; GACHA.skipped = false;
  gachaRender();
  try { Sfx().casinoSpin && Sfx().casinoSpin(); } catch (e) {}
  clearInterval(GACHA.timer);
  GACHA.timer = setInterval(() => {
    if (!GACHA.busy) { clearInterval(GACHA.timer); return; }
    GACHA.revealed++;
    if (GACHA.revealed >= GACHA.results.length) {
      clearInterval(GACHA.timer); GACHA.busy = false;
      const top = GACHA.results.find(r => r.rarity === 'legendary') || GACHA.results.find(r => r.rarity === 'rare');
      try { if (GACHA.results.some(r => r.rarity === 'legendary')) Sfx().casinoWin && Sfx().casinoWin(3); else if (top) Sfx().jingleWin && Sfx().jingleWin(); else Sfx().gem && Sfx().gem(); } catch (e) {}
      gachaRender();
    } else { gachaRender(); try { Sfx().uiSelect && Sfx().uiSelect(); } catch (e) {} }
  }, GACHA.results.length > 1 ? 420 : 620);
  return { ok: true, n, results: res.map(r => ({ kind: r.kind, rarity: r.rarity, label: r.label })), tickets: g.arcade.tickets };
};
UI.skipGacha = function(){
  if (!GACHA.busy) return false;
  clearInterval(GACHA.timer); GACHA.skipped = true; GACHA.revealed = GACHA.results.length; GACHA.busy = false;
  try { if (GACHA.results.some(r => r.rarity === 'legendary')) Sfx().casinoWin && Sfx().casinoWin(3); else Sfx().jingleWin && Sfx().jingleWin(); } catch (e) {}
  gachaRender(); return true;
};
$('#gachaClose') && $('#gachaClose').addEventListener('click', () => { sfxClick(); UI.closeGacha(); });
$('#gachaModal') && $('#gachaModal').addEventListener('pointerdown', (e) => { if (e.target === $('#gachaModal')) UI.closeGacha(); });
$('#gacha1') && $('#gacha1').addEventListener('click', () => { sfxClick(); if (GACHA.busy) { UI.skipGacha(); return; } UI.runGacha(1); });
$('#gacha5') && $('#gacha5').addEventListener('click', () => { sfxClick(); if (GACHA.busy) { UI.skipGacha(); return; } UI.runGacha(5); });
$('#gachaSkip') && $('#gachaSkip').addEventListener('click', () => { sfxClick(); UI.skipGacha(); });

/* ====================================================================== 9) HUD 전체 메뉴 · 배치 편집 (좌/우 손 반전 · 기본 정렬 · 완료) · 드래그 */
$('#btnHudMenu') && $('#btnHudMenu').addEventListener('click', (e) => { e.stopPropagation(); sfxClick(); if (nav.isTop('hudMenu')) UI.closeHudMenu(); else UI.openHudMenu(); });
$('#hudMenuClose') && $('#hudMenuClose').addEventListener('click', () => { sfxClick(); UI.closeHudMenu(); });
$('#hmMap') && $('#hmMap').addEventListener('click', () => { sfxClick(); UI.closeHudMenu(true); nav.drop('hudMenu'); UI.arcade.openWorldMap(); });
$('#hmGacha') && $('#hmGacha').addEventListener('click', () => { sfxClick(); UI.closeHudMenu(true); nav.drop('hudMenu'); UI.openGacha(); });
$('#hmMulti') && $('#hmMulti').addEventListener('click', () => { sfxClick(); UI.closeHudMenu(true); nav.drop('hudMenu'); UI.arcade.openMP(); });
$('#hmHero') && $('#hmHero').addEventListener('click', () => { sfxClick(); UI.closeHudMenu(true); nav.drop('hudMenu'); UI.openCreator({ mode: 'switch' }); });
$('#hmHudEdit') && $('#hmHudEdit').addEventListener('click', () => { sfxClick(); UI.closeHudMenu(true); nav.drop('hudMenu'); UI.enterHudEdit(); });
$('#hmHudReset') && $('#hmHudReset').addEventListener('click', () => { sfxClick(); UI.resetHudLayout(); });

UI.applyHandSwap = function(){
  const sw = !!(D.game.hudPrefs && D.game.hudPrefs.handSwap);
  document.body.classList.toggle('hand-swap', sw);
  if (UI._joyRest) { try { UI._joyRest(); } catch (e) {} }
  const b = $('#hudEditSwap'); if (b) b.classList.toggle('on', sw);
  UI._hudRectsDirty = true;
};
UI.toggleHandSwap = function(){ D.game.hudPrefs = D.game.hudPrefs || {}; D.game.hudPrefs.handSwap = !D.game.hudPrefs.handSwap; D.save(); UI.applyHandSwap(); UI.toast(D.game.hudPrefs.handSwap ? '좌/우 손 반전! 조이스틱 ↔ 액션 버튼을 바꿨어요.' : '원래 손 배치로 돌아왔어요.', 'good'); };

const HUD_EDIT = UI.hudEdit = UI.hudEdit || { active: false, drag: null, press: null };
const _rawEnterEdit = UI.enterHudEdit, _rawExitEdit = UI.exitHudEdit;
UI.enterHudEdit = function(){
  if (HUD_EDIT.active) return;
  _rawEnterEdit(); UI._hudRectsDirty = true;
  try { UI.closePoke(); } catch (e) {}   // 배치 편집 중엔 말풍선이 컨트롤을 가리지 않도록 닫기
  const bar = $('#hudEditBar'); if (bar) bar.classList.add('on');
  nav.push('hudEdit', () => UI._rawExitEditFn());
  HUD_EDIT.sel = null; HUD_EDIT.press = null; HUD_EDIT.drag = null;
  UI.toast('배치 모드 · 버튼을 탭해 고르고 ↑↓←→ 로 옮기세요!', 'good');
  try { Sfx().uiOpen && Sfx().uiOpen(); } catch (e) {}
};
UI._rawExitEditFn = function(){ _rawExitEdit(); const bar = $('#hudEditBar'); if (bar) bar.classList.remove('on'); HUD_EDIT.sel = null; try { $$('.hud-drag').forEach(el => el.classList.remove('sel')); } catch (e) {} UI._hudRectsDirty = true; };
UI.exitHudEdit = function(){
  if (!HUD_EDIT.active) return;
  if (nav.requestClose('hudEdit')) return;
  UI._rawExitEditFn();
};
$('#hudEditSwap') && $('#hudEditSwap').addEventListener('click', () => { sfxClick(); UI.toggleHandSwap(); });
/* v9.9 (#42213): 탭 선택 + 결정적 넛지(12px) + 크기 ± */
UI.hudEditSelect = function(key){
  HUD_EDIT.sel = key;
  $$('.hud-drag').forEach(el => el.classList.toggle('sel', el.getAttribute('data-hud') === key));
  const t = $('#ebTxt'); if (t) t.textContent = key ? '선택됨 · ↑↓←→ 로 12px씩 이동' : '버튼을 탭해 선택하세요';
  try { if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate(8); } catch (e) {}
};
UI.hudEditNudge = function(dx, dy){
  const key = HUD_EDIT.sel; if (!key) { UI.toast('먼저 옮길 버튼을 탭해 선택하세요.', 'warn'); return null; }
  const o2 = UI.ori(); const g = D.game; g.hudLayout[o2] = g.hudLayout[o2] || {};
  const o = g.hudLayout[o2][key] || { dx: 0, dy: 0 };
  o.dx = Math.max(-260, Math.min(260, (o.dx || 0) + (dx || 0))); o.dy = Math.max(-420, Math.min(420, (o.dy || 0) + (dy || 0)));
  g.hudLayout[o2][key] = o; D.save(); UI.applyHudLayout(); UI._hudRectsDirty = true; sfxClick();
  return o;
};
UI.hudEditScale = function(d){
  const key = HUD_EDIT.sel; if (!key) { UI.toast('먼저 크기를 바꿀 버튼을 탭해 선택하세요.', 'warn'); return null; }
  const g = D.game; g.hudPrefs = g.hudPrefs || {}; g.hudPrefs.hudScale = g.hudPrefs.hudScale || {};
  const s0 = g.hudPrefs.hudScale[key] || 1; const s1 = Math.max(0.75, Math.min(1.35, Math.round((s0 + d) * 100) / 100));
  g.hudPrefs.hudScale[key] = s1; D.save(); UI.applyHudLayout(); UI._hudRectsDirty = true; sfxClick();
  return s1;
};
UI.applyHudLayout = function(){
  const g = D.game; const lay = (g.hudLayout && g.hudLayout[UI.ori()]) || {}; const sc = (g.hudPrefs && g.hudPrefs.hudScale) || {};
  $$('.hud-drag').forEach(el => {
    const k = el.getAttribute('data-hud'); const o = lay[k] || { dx: 0, dy: 0 }; const s = sc[k] || 1;
    el.style.transformOrigin = 'center center';
    el.style.transform = ((o.dx || o.dy) || s !== 1) ? ('translate(' + (o.dx || 0) + 'px,' + (o.dy || 0) + 'px)' + (s !== 1 ? ' scale(' + s + ')' : '')) : '';
  });
};
document.addEventListener('click', (e) => {
  const b = e.target && e.target.closest && e.target.closest('#hudEditBar [data-eb]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const k = b.getAttribute('data-eb');
  if (k === 'up') UI.hudEditNudge(0, -12); else if (k === 'down') UI.hudEditNudge(0, 12);
  else if (k === 'left') UI.hudEditNudge(-12, 0); else if (k === 'right') UI.hudEditNudge(12, 0);
  else if (k === 'scale+') UI.hudEditScale(0.08); else if (k === 'scale-') UI.hudEditScale(-0.08);
}, true);

UI.initHudDrag = function(){
  const setDrag = (el, key, e, o) => {
    // v9.5 (#39749): 변형 전 기본 위치를 기억 → 화면 안(가장자리 6px)에만 머물도록 자유 드래그
    try { const t0 = el.style.transform; el.style.transform = ''; const r0 = el.getBoundingClientRect(); el.style.transform = t0; el._hudBase = { left: r0.left, top: r0.top, right: r0.right, bottom: r0.bottom }; } catch (er) {}
    HUD_EDIT.drag = { key, el, sx: e.clientX, sy: e.clientY, ox: o.dx || 0, oy: o.dy || 0, moved: false, pid: e.pointerId, nx: o.dx || 0, ny: o.dy || 0 };
    try { el.setPointerCapture(e.pointerId); } catch (er) {}
    el.classList.add('dragging');
    try { if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate(10); } catch (er) {} // 가벼운 햅틱 틱
  };
  /* v9.9 (#42199/#42213): 전투 버튼 길게 누르기 = 배치 편집 진입 트리거 완전 제거!
     배치 편집은 오직 설정(더보기 → 전체 메뉴) → '버튼 배치 편집' 버튼으로만 연다.
     편집 중에는 자유 드래그 대신 '탭 → 선택 → ↑↓←→ 12px 넛지 / 크기 ±' 로만 옮긴다. */
  $$('.hud-drag').forEach(el => {
    const key = el.getAttribute('data-hud');
    el.addEventListener('pointerdown', (e) => {
      if (!HUD_EDIT.active) return;
      if (e.target.closest('#hudEditBar')) return;
      e.preventDefault(); e.stopPropagation();
      UI.hudEditSelect && UI.hudEditSelect(key);
    }, true);
  });
  window.addEventListener('pointermove', (ev) => {
    const dg = HUD_EDIT.drag; if (!dg || ev.pointerId !== dg.pid) return;
    let dx = dg.ox + (ev.clientX - dg.sx), dy = dg.oy + (ev.clientY - dg.sy);
    // v9.5 (#39749): 뷰포트 안이면 어디든 자유 — 버튼 자체가 화면 밖으로 나가지 않게만 제한
    const hb = dg.el._hudBase;
    if (hb) { const Wd = window.innerWidth, Hd = window.innerHeight; dx = Math.max(6 - hb.left, Math.min(Wd - 6 - hb.right, dx)); dy = Math.max(6 - hb.top, Math.min(Hd - 6 - hb.bottom, dy)); }
    // 스냅: 원위치 14px 이내면 0으로, 그 외 4px 그리드
    if (Math.abs(dx) < 14 && Math.abs(dg.ox) < 2) dx = 0; else dx = Math.round(dx / 4) * 4;
    if (Math.abs(dy) < 14 && Math.abs(dg.oy) < 2) dy = 0; else dy = Math.round(dy / 4) * 4;
    dg.nx = dx; dg.ny = dy; dg.moved = true;
    dg.el.style.transform = 'translate(' + Math.round(dx) + 'px,' + Math.round(dy) + 'px)';
    const g1 = $('#hudSnapGuides'); if (g1) g1.classList.toggle('snapped', dx === 0 || dy === 0);
    ev.preventDefault();
  });
  const endDrag = (ev) => {
    const dg = HUD_EDIT.drag; if (!dg || (ev && ev.pointerId != null && ev.pointerId !== dg.pid)) return;
    dg.el.classList.remove('dragging'); UI.saveHudLayout(dg.key, dg.nx || 0, dg.ny || 0); HUD_EDIT.drag = null;
    const g1 = $('#hudSnapGuides'); if (g1) g1.classList.remove('snapped');
    UI._hudRectsDirty = true; try { Sfx().uiDrop && Sfx().uiDrop(); } catch (e) {}
  };
  window.addEventListener('pointerup', endDrag); window.addEventListener('pointercancel', endDrag); window.addEventListener('blur', () => endDrag(null));
  window.addEventListener('lostpointercapture', endDrag);
  document.addEventListener('click', (e) => { if (HUD_EDIT.active && !(e.target && e.target.closest && e.target.closest('#hudEditBar'))) { e.stopPropagation(); e.preventDefault(); } }, true);
  // (확장 훅) 이전 initHudDrag 가 이미 붙인 리스너들은 반복 등록해도 안전 (HUD_EDIT.drag 가드)
};
$('#hudEditReset') && $('#hudEditReset').addEventListener('click', () => { sfxClick(); UI.resetHudLayout(); UI._hudRectsDirty = true; });
$('#hudEditDone') && $('#hudEditDone').addEventListener('click', () => { sfxClick(); UI.exitHudEdit(); });

/* ====================================================================== 10) HUD 라벨 ↔ HUD 겹침 시 자동 숨김 (z-index 5 · 포인터 통과) */
let _hudRectsCache = null, _hudRectsAt = 0;
UI._hudRectsDirty = true;
UI._hudRects = function(){
  const now = performance.now();
  if (!UI._hudRectsDirty && _hudRectsCache && now - _hudRectsAt < 350) return _hudRectsCache;
  const out = []; const add = (sel, pad) => { const el = $(sel); if (!el) return; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return; const b = el.getBoundingClientRect(); if (b.width < 2 || b.height < 2) return; const p = pad || 0; out.push({ x: b.left - p, y: b.top - p, r: b.right + p, b: b.bottom + p }); };
  add('#hudTL', 6); add('#hudTR', 6); add('#hudMenu.open', 4); add('#heroHud', 4);
  add('#joyBase', 6); add('#actionCluster', 6);
  $$('#actionCluster .v9-act').forEach(el => { const b = el.getBoundingClientRect(); if (b.width > 2 && b.height > 2) out.push({ x: b.left - 4, y: b.top - 4, r: b.right + 4, b: b.bottom + 4 }); });
  add('#hudEditBar', 4); add('#poke.on', 4); add('#cafePetCard.on', 4);
  _hudRectsCache = out; _hudRectsAt = now; UI._hudRectsDirty = false; return out;
};
const _rawUpdateLabels = UI.updateLabels;
let _labelAuditT = 0;
UI.updateLabels = function(){
  _rawUpdateLabels();
  const now = performance.now(); if (now - _labelAuditT < 90) return; _labelAuditT = now;
  const rects = UI._hudRects(); const Wd = window.innerWidth, Hd = window.innerHeight;
  const layer = $('#poiLayer'); if (!layer) return;
  const els = layer.children;
  for (let i = 0; i < els.length; i++) {
    const el = els[i]; if (!el) continue;
    if (el.style.opacity === '0') continue;
    let hide = false;
    const m = /translate\(([\d.\-]+)px, ?([\d.\-]+)px\)/.exec(el.style.transform || '');
    let cx = null, cy = null;
    if (m) { cx = +m[1]; cy = +m[2]; } else { const b = el.getBoundingClientRect(); if (b.width < 2) continue; cx = b.left + b.width / 2; cy = b.top + b.height / 2; }
    const bw = el.offsetWidth || 80, bh = el.offsetHeight || 22; const x1 = cx - bw / 2, x2 = cx + bw / 2, y1 = cy - bh / 2, y2 = cy + bh / 2;
    if (y1 < 54 || x1 < 4 || x2 > Wd - 4) hide = true; // 상단/좌우 안전 여백
    if (!hide) for (let k = 0; k < rects.length; k++) { const r = rects[k]; if (!(x2 < r.x || x1 > r.r || y2 < r.y || y1 > r.b)) { hide = true; break; } }
    if (hide) { el.style.opacity = '0'; el.classList.add('hud-hidden'); } else el.classList.remove('hud-hidden');
  }
};

/* ====================================================================== 11) 아레나: 수동 공격/기술 게이지 UI · 기권 확인 · 승리/패배 VFX */
const AUI = UI.arcade;
const _origRenderArenaBattle = UI.renderArenaBattle;
UI.renderArenaBattle = function(full){
  _origRenderArenaBattle.apply(this, arguments);
  UI.updateArenaSkillUI();
};
UI.updateArenaSkillUI = function(){
  const Ar = W.arena; if (!Ar) return;
  const g = clamp(Ar.skillGauge || 0, 0, 1); const btn = $('#arenaSkill'); const fill = $('#arenaSkillFill'); const pct = $('#arenaSkillPct');
  if (fill) { const w = Math.round(g * 100) + '%'; if (fill.style.width !== w) fill.style.width = w; }
  if (pct) { const t = Math.round(g * 100) + '%'; if (pct.textContent !== t) pct.textContent = t; }
  if (btn) {
    const ready = g >= 0.999 && Ar.state === 'fight';
    if (btn.classList.contains('ready') !== ready) btn.classList.toggle('ready', ready);
    btn.disabled = !ready;
    btn.setAttribute('data-gauge', Math.round(g * 100));
    btn.style.setProperty('--gds-cd', Math.round((1 - g) * 100) + '%'); /* v122(#59909): 링 대신 아이콘 위 반투명 부채꼴 */
  }
  const atk = $('#arenaAttack'); if (atk) atk.disabled = !(Ar.state === 'fight' && Ar.playerFighter && !Ar.playerFighter.ko);
  const rfill = $('#arenaRushFill'); if (rfill) { const rf = Ar.rushCd > 0 ? clamp(1 - Ar.rushCd / 3.2, 0, 1) : 1; const w = Math.round(rf * 100) + '%'; if (rfill.style.width !== w) rfill.style.width = w; }
  const rb = $('#arenaRush'); if (rb) rb.classList.toggle('ready', Ar.rushCd <= 0 && Ar.state === 'fight');
  /* v116(감사 1 #3): 회피 버튼도 쿨다운 중 비활성 + 남은 초 표시 */
  const dash = $('#arenaDash');
  if (dash) {
    const dReady = Ar.state === 'fight' && !(Ar.dashCd > 0) && !!(Ar.playerFighter && !Ar.playerFighter.ko);
    if (dash.classList.contains('ready') !== dReady) dash.classList.toggle('ready', dReady);
    dash.disabled = !dReady;
  }
  const dashCdEl = $('#arenaDashCd');
  if (dashCdEl) {
    const dtxt = (Ar.dashCd > 0) ? ((Math.ceil(Ar.dashCd * 10) / 10).toFixed(1) + 's') : '준비!';
    if (dashCdEl.textContent !== dtxt) dashCdEl.textContent = dtxt;
  }
};
UI.arenaWinFx = function(res){
  const fx = $('#arenaVictoryFx'); if (!fx) return;
  const cf = $('#avfConfetti'); if (cf) { cf.innerHTML = ''; for (let i = 0; i < 46; i++) { const s = document.createElement('i'); s.style.left = (Math.random() * 100) + '%'; s.style.background = ['#ffd45e', '#ff8ad0', '#8fd3ff', '#8ce690', '#ffe033', '#ff5e4d'][i % 6]; s.style.animationDelay = (Math.random() * 0.6).toFixed(2) + 's'; s.style.setProperty('--dx', (Math.random() * 180 - 90).toFixed(0) + 'px'); cf.appendChild(s); } }
  fx.classList.remove('on'); void fx.offsetWidth; fx.classList.add('on');
  setTimeout(() => fx.classList.remove('on'), 3200);
  try { Sfx().victory && Sfx().victory(); Sfx().jingleWin && Sfx().jingleWin(); } catch (e) {}
  haptic([18, 40, 30]);
};
UI.arenaDefeatFx = function(res){
  const fx = $('#arenaDefeatFx'); if (!fx) return;
  fx.classList.remove('on'); void fx.offsetWidth; fx.classList.add('on');
  setTimeout(() => fx.classList.remove('on'), 2400);
  try { Sfx().defeat && Sfx().defeat(); } catch (e) {}
  haptic(40);
};

UI.exitArena = function(){ if (D.app && D.app.exitArena) return D.app.exitArena(); if (W.arenaClear) return W.arenaClear(); };

/* 기권 확인 */
UI.requestArenaExit = function(){
  const st = W.arena && W.arena.state;
  if ((st === 'fight' || st === 'vs') && D.app.mode === 'arena') {
    const p = $('#arenaForfeit'); if (p) { p.classList.add('open'); p.setAttribute('aria-hidden', 'false'); }
    nav.push('arenaForfeit', () => UI._rawCloseForfeit());
    try { Sfx().open && Sfx().open(); } catch (e) {}
    return 'confirm';
  }
  if (UI.exitArena) UI.exitArena(); else if (D.app && D.app.exitArena) D.app.exitArena(); else if (W.arenaClear) W.arenaClear();
  return 'exit';
};
UI._rawCloseForfeit = function(){ const p = $('#arenaForfeit'); if (p) { p.classList.remove('open'); p.setAttribute('aria-hidden', 'true'); } };
UI.closeForfeit = function(silent){ if (!silent && nav.requestClose('arenaForfeit')) return; UI._rawCloseForfeit(); };
UI.forfeitArena = function(){
  // 확인 모달 닫고 기권 처리
  UI._rawCloseForfeit(); nav.drop('arenaForfeit');
  nav.safeBack();
  const r = W.arenaForfeit ? W.arenaForfeit() : { ok: false };
  if (!r || !r.ok) { UI.exitArena && D.app.exitArena && D.app.exitArena(); return r; }
  UI.arenaDefeatFx(r.result);
  UI.refreshHud();
  setTimeout(() => { try { nav.drop('arenaBattle'); if (UI.exitArena) UI.exitArena(); else if (D.app && D.app.exitArena) D.app.exitArena(); } catch (e) {} }, 1150);
  return r;
};
$('#forfeitStay') && $('#forfeitStay').addEventListener('click', () => { sfxClick(); UI.closeForfeit(); });
$('#forfeitQuit') && $('#forfeitQuit').addEventListener('click', () => { sfxClick(); UI.forfeitArena(); });
$('#arenaForfeit') && $('#arenaForfeit').addEventListener('pointerdown', (e) => { if (e.target === $('#arenaForfeit')) UI.closeForfeit(); });

// 아레나 버튼: 공격! · 기술!
const _arenaHaptic = (ms) => haptic(ms);
function arenaBtnTap(el, fn){ if (!el) return; el.addEventListener('click', (e) => { e.preventDefault(); try { Sfx().unlock && Sfx().unlock(); } catch (er) {} fn(el, e); }); }
arenaBtnTap($('#arenaAttack'), () => { const r = W.arenaAttack && W.arenaAttack(); if (r && r.ok) { try { Sfx().uiClick && Sfx().uiClick(); } catch (e) {} _arenaHaptic(r.hit ? 16 : 6); } UI.updateArenaSkillUI(); });
arenaBtnTap($('#arenaSkill'), () => { const r = W.arenaSkill && W.arenaSkill(); if (r && r.ok) { UI.toast('★ ' + r.name + '!', 'good'); _arenaHaptic(30); } else if (r && r.reason === 'gauge') { UI.toast('기술 게이지 ' + Math.round((r.gauge || 0) * 100) + '% — 공격으로 채우세요!', 'warn'); } UI.updateArenaSkillUI(); });
// 기존 회피/간식/교체/응원 돌진 버튼에도 햅틱
['#arenaDash', '#arenaHeal', '#arenaSwap', '#arenaRush'].forEach(s => { const el = $(s); if (el) el.addEventListener('click', () => _arenaHaptic(12)); });
// 아레나 카메라 터치 (canvas 위에서만 · 버튼/조이스틱과 별개 pointerId)
(function initArenaCamTouch(){
  const cv = W.canvas; if (!cv) return;
  const ptrs = new Map(); let pinch0 = 0;
  cv.addEventListener('pointerdown', (e) => {
    if (D.app.mode !== 'arena') return;
    if (e.target && e.target.closest && e.target.closest('button')) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2) { const a = Array.from(ptrs.values()); pinch0 = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); }
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
  });
  cv.addEventListener('pointermove', (e) => {
    if (D.app.mode !== 'arena') return;
    const p = ptrs.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (ptrs.size >= 2) { const a = Array.from(ptrs.values()); const d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); if (pinch0 > 10 && d > 10) { W.arenaZoom && W.arenaZoom(pinch0 / d); pinch0 = d; } }
    else if (Math.abs(dx) + Math.abs(dy) > 0.5) { W.arenaOrbitCam && W.arenaOrbitCam(dx, dy); }
    e.preventDefault();
  });
  const up = (e) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = 0; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', (e) => { if (D.app.mode !== 'arena') return; e.preventDefault(); W.arenaZoom && W.arenaZoom(1 + Math.sign(e.deltaY) * 0.08); }, { passive: false });
})();

/* ====================================================================== 12) 5클래스 캐릭터 선택 화면 (3D 회전 미리보기 · 스킨/의상 색) */
let creatorPreview = null, creatorPreviewKey = null, creatorCls = 'knight', creatorTint = 0, creatorOpts = null, creatorBaseName = null;
let creatorNameResult = null;
function creatorCheckName(raw){
  const input=String(raw??'').trim(), name=D.cleanPlayerName(input,true);
  if(!name||name!==input)return {ok:false,name,scope:'invalid',message:'1~10자 이름을 입력하세요. 사용할 수 없는 문자는 제외해 주세요.'};
  const key=n=>String(n??'').trim().normalize('NFKC').toLowerCase();
  const mp = W.multiplayer;
  const connections = ['hosting','joined'].includes(mp?.status)
    ? (mp.conns || []).filter(c => c.open) : [];
  const names = connections.map(c => mp.peers?.[c.peer]?.name).filter(Boolean);
  if (names.some(other => key(other) === key(name))) {
    /* v131: 공용 방(WSS 포함)에 같은 이름의 친구가 있어도 생성을 막지 않는다 — 큐비 → 큐비2 · 큐비3 … 자동 구분 */
    const alt = (D.ensureUniqueName ? D.ensureUniqueName(name, names) : name) || name;
    const uniq = key(alt) === key(name) ? (name + '2') : alt;
    return {ok:true,name:uniq,requested:name,auto:true,scope:'duplicate',message:'「' + name + '」 이름의 친구가 있어 「' + uniq + '」(으)로 자동 구분할게요.'};
  }
  if (!names.length) {
    return {ok:true,name,scope:'offline',message:'이름 형식만 확인했어요. 전체 이용자와 비교하지 않아요.'};
  }
  return {ok:true,name,scope:'room',message:`연결된 친구 ${names.length}명과 이름이 달라요. 전체 이용자와 비교하지 않아요.`};
}
function creatorShowNameCheck(result){
  creatorNameResult=result;
  const invalid = result?.scope === 'invalid';
  $('#crNameInput')?.setAttribute('aria-invalid', String(invalid));
  const nameBox = $('#creatorScr .cr-name'); if (nameBox) nameBox.classList.toggle('invalid', invalid);
  const status=$('#crNameStatus');if(status){status.textContent=result?.message||'';status.dataset.state=result?.scope||'';}
}
/* v131: 자동 구분된 이름이 결과에 있으면 입력칸에도 반영 — 이후 crStart 가 바뀐 이름으로 저장한다 */
function creatorApplyAutoName(result){
  try {
    if (!result || !result.auto || !result.name) return;
    const ni = $('#crNameInput'); if (ni && ni.value.trim() !== result.name) { ni.value = result.name; ni._touched = true; }
  } catch (e) {}
}
/* v54(#49992): 모험가 선택 스크롤 — 섹션(.cr-classes/#crMore/.cr-colors/.cr-name) 시작선에 맞춰 올려
   스탯 라벨 같은 글자 줄이 시트 상단 경계에 반쯤 잘리지 않게 한다 */
function creatorReveal(el){
  try {
    const panel = $('#creatorScr .cr-options'); if (!panel || !el) return;
    const pr = panel.getBoundingClientRect(), er = el.getBoundingClientRect();
    const pad = 14;
    if (er.top >= pr.top + pad - 1 && er.bottom <= pr.bottom - 4) return;
    const sec = el.closest('.cr-classes, #crMore, .cr-colors, .cr-name') || el;
    const sr = sec.getBoundingClientRect();
    let target = panel.scrollTop + (sr.top - pr.top) - pad;
    if (sr.height > panel.clientHeight - pad - 8) target = panel.scrollTop + (er.top - pr.top) - pad;
    target = Math.max(0, Math.min(panel.scrollHeight - panel.clientHeight, Math.round(target)));
    panel.scrollTop = target;
  } catch (e) {}
}
/* v54(#50028): 모험가 선택 화면 전용 토스트 — #hud 는 타이틀/선택 중 hidden 이라 별도 표시 */
let _crToastEl = null, _crToastT = null;
function creatorToast(msg){
  try {
    const host = $('#creatorScr'); if (!host) return;
    if (!_crToastEl || !host.contains(_crToastEl)) { _crToastEl = document.createElement('div'); _crToastEl.id = 'crToast'; _crToastEl.className = 'cr-toast'; _crToastEl.setAttribute('role', 'alert'); host.appendChild(_crToastEl); }
    _crToastEl.textContent = msg; _crToastEl.classList.remove('on'); void _crToastEl.offsetWidth; _crToastEl.classList.add('on');
    clearTimeout(_crToastT); _crToastT = setTimeout(() => { try { _crToastEl.classList.remove('on'); } catch (e) {} }, 2400);
  } catch (e) {}
}
/* v54(#50028): 이름이 비었거나 금칙어일 때 — 입력창 흔들림 + 붉은 링 + 토스트 */
function creatorNameFailFx(result){
  try {
    const box = $('#creatorScr .cr-name'), input = $('#crNameInput');
    if (box) { box.classList.add('invalid'); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); }
    try { input?.focus({ preventScroll: true }); } catch (e) { input?.focus(); }
    try { window.GameAudio && window.GameAudio.err && window.GameAudio.err(); } catch (e) {}
    const msg = (result && result.message) || '이름을 다시 확인해 주세요.';
    creatorToast(msg);
    try { UI.toast && UI.toast(msg, 'warn'); } catch (e) {}
    try { setTimeout(() => { box && box.classList.remove('shake'); }, 520); } catch (e) {}
    creatorReveal($('#crNameStatus') || box);
  } catch (e) {}
}
function creatorRunNameCheck(){
  const result = creatorCheckName($('#crNameInput')?.value);
  creatorShowNameCheck(result);
  creatorApplyAutoName(result);
  if (result?.auto) creatorReveal($('#crNameStatus'));
  else if (!result.ok) creatorNameFailFx(result); else creatorReveal($('#crNameStatus'));
  return result;
}
const CREATOR_GUARD_MS = 450; let creatorOpenedAt = 0; UI._creatorOpenedAt = 0;
const creatorGuard = () => performance.now() - UI._creatorOpenedAt < CREATOR_GUARD_MS;
// v85: 캐릭터 선택 무기 아이콘 — 단색 선 SVG 제거, 12클래스 3D WebP 무기(D.COMBAT_ART.attack)로 통일
const crWeaponIcon=c=>{const _wa=(D.equipIconSrc?D.equipIconSrc(c.cls+'_w0'):((D.COMBAT_ART&&D.COMBAT_ART[c.cls]&&D.COMBAT_ART[c.cls].attack)?(D.COMBAT_ART[c.cls].attack+'?v=171'):''));return _wa?'<img class="cr-wpn-3d" src="'+_wa+'" alt="" draggable="false">':(UI.icon?UI.icon(c.icon||'sword'):'');};
/* v54(#49984): 12클래스 전부 3D 컬러 메달리온 아트 (기존 스타터 3 + 신규 9) — 단색 선 SVG 금지 */
const CR_CLASS_ART = Object.assign({}, D.STARTER_PORTRAITS || {}, {
  barbarian:'assets/artpack/survival-aqua/typhoon_axes.webp',
  rogue:'assets/artpack/survival-aqua/dagger.webp',
  paladin:'assets/artpack/survival-aqua/celestial_sword.webp',
  ninja:'assets/artpack/survival-aqua/thousand_daggers.webp',
  witch:'assets/artpack/survival-aqua/hellfire_meteor.webp',
  blackknight:'assets/artpack/survival-aqua/sword.webp',
  vampire:'assets/artpack/survival-aqua/gauntlet.webp',
  druid:'assets/artpack/survival-aqua/starlight_bow.webp',
  cleric:'assets/artpack/survival-aqua/sanctuary_barrier.webp'
});
/* v54(#49984): 첫 생성(New Game)부터 12클래스 전부 선택 가능 — 변경권 규칙은 기존 그대로 */
function creatorChoices(){const all=(D.HERO_ORDER&&D.HERO_ORDER.length?D.HERO_ORDER:[...D.STARTER_CLASSES]).filter(k=>D.HERO_CLASSES[k]);return all.length?all:[...D.STARTER_CLASSES];}
UI.creatorState = function(){ return { open: !!($('#creatorScr') && $('#creatorScr').classList.contains('open')), cls: creatorCls, tint: creatorTint, name: ($('#crNameInput') || {}).value || '', openedAgo: UI._creatorOpenedAt ? Math.round(performance.now() - UI._creatorOpenedAt) : -1, mode: creatorOpts ? creatorOpts.mode : null, nickname:creatorNameResult, hasPreview: !!creatorPreview, cards: $$('#crClasses .cr-card').map(e => ({ cls: e.getAttribute('data-cr-cls'), on: e.classList.contains('on'), text: e.textContent.replace(/\s+/g, ' ').trim().slice(0, 60) })), colors: $$('#crColors .cr-color').length, startText: ($('#crStart') || {}).textContent || '' }; };
// Read-only draft. Commit remains the only point that changes saves or consumes tickets.
function creatorDraft(){
  const g = D.game, h = g.hero || {}, tk = g.shop || {};
  const ni = $('#crNameInput'), oldName = creatorBaseName || D.playerName();
  const nextName = D.cleanPlayerName(ni ? ni.value : oldName, false);
  const isNew = !g.creatorDone;
  const clsChanged = creatorCls !== (h.cls || 'knight') || creatorTint !== (h.tint | 0);
  const nameChanged = nextName !== oldName;
  const missing = !isNew && (clsChanged && !(tk.clsChange > 0) ? 'cls' : nameChanged && !(tk.nameChange > 0) ? 'name' : '');
  return { isNew, clsChanged, nameChanged, nextName, tk, missing };
}
function creatorPreviewRender(){
  const status = $('#crPreviewStatus');
  const model = W.ASSETS?.heroes?.[creatorCls];
  const key = creatorCls + ':' + creatorTint;
  let message = '';
  if (!creatorPreview || !creatorPreview.available?.()) message = '3D 미리보기를 사용할 수 없어요. 직업 설정은 계속할 수 있어요.';
  else if (!model) message = '선택한 직업 모델을 불러오는 중입니다.';
  else if (key !== creatorPreviewKey) {
    try {
      creatorPreview.resize();
      creatorPreview.setChar(creatorCls, creatorTint);
      creatorPreviewKey = creatorPreview.hero() ? key : null;
    } catch (e) { creatorPreviewKey = null; }
  }
  if (!message && creatorPreviewKey !== key) message = '모델 미리보기를 표시하지 못했어요.';
  if (status) { status.hidden = !message; status.textContent = message; }
  const canvas=$('#creatorCanvas'); if(canvas)canvas.style.visibility=message?'hidden':'visible';
  const hero = !message && creatorPreview?.hero();
  for (const id of ['crAttack']) { const el = $('#'+id); if (el) el.disabled = !hero || (id === 'crAttack' && !hero.acts?.Attack); }
}
function creatorRender(){
  if (!creatorOpts) return;
  const c = D.HERO_CLASSES[creatorCls] || D.HERO_CLASSES.knight;
  const set = (id, value) => { const el = $('#'+id); if (el && el.textContent !== String(value)) el.textContent = value; };
  set('crClsName',c.ko); set('crClsRole',c.role); set('crClassDesc',c.desc); set('crAttack',(['mage','witch','druid','cleric'].includes(creatorCls))?'마법 시전':creatorCls==='ranger'?'석궁 발사':'검 휘두르기');
  set('crWeaponBadge','시작 장비 · '+c.weapon); set('crSkillBadge',c.skill); set('crSkillDesc',c.skillDesc);
  set('crStatAtk',c.atk); set('crStatCd',c.cd+'초'); set('crStatRange',c.range+'m');
  set('crTintName',D.HERO_TINTS[creatorTint].ko);
  const ico = $('#crClsIco'); if (ico && ico.dataset.cls !== creatorCls) { ico.innerHTML = CR_CLASS_ART[creatorCls] ? '<img src="' + CR_CLASS_ART[creatorCls] + '" alt="" draggable="false">' : crWeaponIcon(c); ico.dataset.cls=creatorCls; }
  const cls = $('#crClasses');
  const choices=creatorChoices(); if (cls && cls.dataset.roster !== choices.join(',')) { cls.dataset.roster=choices.join(','); cls.innerHTML = choices.map(k => { const d = D.HERO_CLASSES[k]; const art = CR_CLASS_ART[k] || D.STARTER_PORTRAITS?.[k]; return '<button type="button" class="cr-card" data-cr-cls="' + k + '" style="--hc:' + d.color + '">' + '<span class="cr-medallion">' + (art ? '<img class="cr-portrait" src="'+art+'" alt="" draggable="false">' : '<i class="cr-card-ico" aria-hidden="true">' + crWeaponIcon(d) + '</i>') + '</span><b>' + d.ko + '</b><small>' + d.role.split(' · ')[0] + '</small></button>'; }).join(''); }
  const cols = $('#crColors');
  if (cols && cols.children.length !== D.HERO_TINTS.length) cols.innerHTML = D.HERO_TINTS.map((t, i) => '<button type="button" class="cr-color" data-cr-tint="' + i + '" aria-label="' + t.ko + '" title="'+t.ko+'"' + (t.hex == null ? '' : ' style="background:#' + t.hex.toString(16).padStart(6, '0') + '"') + '><span>' + (t.hex == null ? '기본' : '') + '</span></button>').join('');
  for (const button of $$('#crClasses .cr-card, #crColors .cr-color')) {
    const active = button.hasAttribute('data-cr-cls') ? button.dataset.crCls === creatorCls : Number(button.dataset.crTint) === creatorTint;
    button.classList.toggle('on',active); button.setAttribute('aria-pressed',String(active));
  }
  const ni = $('#crNameInput'); if (ni && !ni._touched) ni.value = D.playerName();
  const d = creatorDraft();
  set('crTitle',d.isNew?'모험가 선택':'모험가 설정');
  const hint = $('#crNameHint');
  if (hint) { set('crNameHint',d.isNew?'':d.nameChanged?'닉네임 변경권 1장 사용':'이름 그대로'); hint.className='cr-name-hint'+(d.isNew||d.nameChanged&&d.tk.nameChange>0?' free':d.nameChanged?' need-ticket':''); }
  const tb = $('#crTickets');
  if (tb) {
    const label = (name, amount, changed) => '<span class="'+(changed?(amount>0?'ok':'miss'):'')+'">'+name+' '+(Number(amount)||0)+'장'+(changed?' · 1장 사용':' · 유지')+'</span>';
    const html = d.isNew?'':label('클래스 변경권',d.tk.clsChange,d.clsChanged)+label('닉네임 변경권',d.tk.nameChange,d.nameChanged);
    if (tb.innerHTML !== html) tb.innerHTML=html;
  }
  set('crStart',d.isNew?'모험 시작':d.missing?'상점에서 변경권 구매':d.clsChanged||d.nameChanged?'변경 확정':'변경 없이 닫기');
  const closeB = $('#crClose'); if(closeB)closeB.setAttribute('aria-label',d.isNew?'시작 화면으로':'닫기');
  creatorPreviewRender();
}
UI.refreshCreatorRender = creatorRender;
$('#crAttack')?.addEventListener('click',()=>{creatorPreview?.demoAttack();});
$('#crClasses') && $('#crClasses').addEventListener('click', (e) => {
  const b = e.target.closest('[data-cr-cls]'); if (!b) return; sfxClick(); const id=b.getAttribute('data-cr-cls'); if(creatorChoices().includes(id))creatorCls=id; creatorRender();
});
$('#crColors') && $('#crColors').addEventListener('click', (e) => {
  const b = e.target.closest('[data-cr-tint]'); if (!b) return; sfxClick(); const idx=Number(b.getAttribute('data-cr-tint')); if(D.HERO_TINTS[idx])creatorTint=idx; creatorRender();
});
$('#crRandomColor')?.addEventListener('click',()=>{if(!creatorOpts)return;sfxClick();const pool=D.HERO_TINTS.map((_,i)=>i).filter(i=>i!==0&&i!==creatorTint);if(pool.length)creatorTint=pool[Math.floor(Math.random()*pool.length)];creatorRender();});
function creatorRawClose(){
  if (creatorGuard()) return null;   // v9.3: 여는 순간의 고스트 클릭/탭으로 바로 닫히지 않게 450ms 가드
  const m = $('#creatorScr'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); m.inert=true; }
  document.body.classList.remove('creator-open');
  if (D.Front) D.Front.modal(false);
  if (creatorPreview) { try { creatorPreview.dispose(); } catch (e) {} creatorPreview = null; }
  creatorPreviewKey=null;
  const o = creatorOpts; creatorOpts = null; return o;
}
/* v9.9 (#41784): 캐릭터 선택 스테이지 360° 드래그 회전 (포인터 캡처 + 관성 + 자동 회전 복귀) */
(function initCreatorDrag(){
  const cv = document.getElementById('creatorCanvas'); const stage = cv && cv.parentElement; if (!stage) return;
  let dragId = null, lastX = 0, lastT = 0, vel = 0;
  const prev = (e) => e && e.preventDefault && e.preventDefault();
  stage.addEventListener('pointerdown', (e) => { if (e.target && e.target.closest && e.target.closest('button')) return; if (!creatorPreview) return; dragId = e.pointerId; lastX = e.clientX; lastT = performance.now(); vel = 0; try { stage.setPointerCapture(e.pointerId); } catch (er) {} prev(e); });
  stage.addEventListener('pointermove', (e) => { if (dragId !== e.pointerId || !creatorPreview) return; const now = performance.now(); const dx = e.clientX - lastX; lastX = e.clientX; const dt = Math.max(8, now - lastT); lastT = now; const d = dx * 0.013; creatorPreview.dragBy(d); vel = d / (dt / 1000); prev(e); });
  const end = (e) => { if (dragId !== e.pointerId) return; dragId = null; if (creatorPreview && creatorPreview.release) creatorPreview.release(Math.max(-12, Math.min(12, vel))); };
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end); stage.addEventListener('pointerleave', end);
})();
UI.creatorPreview = function(){ return creatorPreview; };
UI.creatorPreviewInfo = function(){ try { return creatorPreview && creatorPreview.info ? creatorPreview.info() : null; } catch (e) { return null; } };
UI.creatorPreviewPose = function(a){ try { return creatorPreview && creatorPreview.pose ? creatorPreview.pose(a) : null; } catch (e) { return null; } };
UI.creatorPreviewFlush = function(n){ try { return creatorPreview && creatorPreview.flush ? creatorPreview.flush(n) : null; } catch (e) { return null; } };
UI.creatorPreviewSpin = function(){ try { return creatorPreview && creatorPreview.spin ? creatorPreview.spin() : null; } catch (e) { return null; } };
UI.openCreator = function(opts){
  creatorOpts = Object.assign({ mode: 'new' }, opts || {});
  creatorShowNameCheck(null);
  const h = D.game.hero || {}; creatorCls = creatorChoices().includes(h.cls) ? h.cls : 'knight'; creatorTint = D.HERO_TINTS[h.tint] ? h.tint | 0 : 0;
  const m = $('#creatorScr'); if (!m) return;
  m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); m.inert=false; document.body.classList.add('creator-open');
  const more=$('#crMore');if(more)more.open=true;
  if (D.Front) D.Front.modal(true);
  creatorBaseName = D.playerName ? D.playerName() : (D.DEFAULT_PLAYER_NAME || '큐비');
  const _ni0 = $('#crNameInput'); if (_ni0) _ni0._touched = false;
  UI._creatorOpenedAt = performance.now(); creatorOpenedAt = UI._creatorOpenedAt;
  creatorPreviewKey=null; const cv = $('#creatorCanvas'); if (cv && !creatorPreview && W.createCreatorPreview) { try { creatorPreview = W.createCreatorPreview(cv); } catch (e) { creatorPreview = null; } }
  /* v54(#49984): 선택창이 열리면 미로딩 클래스 GLB 전부 즉시 로드 시작 → 완료 콜백이 미리보기 갱신 */
  try { if (D.V96 && D.V96.api && D.V96.api.preloadHeroes) D.V96.api.preloadHeroes(); } catch (e) {}
  creatorRender();
  for (const panel of m.querySelectorAll('.cr-body, .cr-options')) panel.scrollTop = 0;
  $('#crClose')?.focus({preventScroll:true});
  nav.push('creator', () => { creatorRawClose(); });
  try { Sfx().open && Sfx().open(); } catch (e) {}
};
UI.closeCreator = function(silent){ if (creatorGuard()) return; if (!silent && nav.requestClose('creator')) return; creatorRawClose(); };
$('#crClose') && $('#crClose').addEventListener('click', () => { if (creatorGuard()) return; sfxClick(); UI.closeCreator(); });
$('#crNameInput') && $('#crNameInput').addEventListener('input', () => { const el = $('#crNameInput'); el._touched = true; creatorShowNameCheck(null); creatorRender(); });
$('#crNameCheck')?.addEventListener('click',()=>{if(creatorOpts)creatorRunNameCheck();});
UI.openNoTicketPrompt = function(kind){
  try {
    let m = $('#v99NoTicket'); if (!m) { m = document.createElement('div'); m.id = 'v99NoTicket'; m.className = 'v9-modal v96-modal open v99-notk'; document.body.appendChild(m); }
    const what = kind === 'name' ? '닉네임' : '클래스';
    m.innerHTML = '<div class="v96-sheet notk-sheet" role="dialog" aria-label="변경권 안내">' +
      '<div class="notk-ico">' + (UI.icon ? UI.icon('ticket') : '') + '</div>' +
      '<b class="notk-title">' + what + ' 변경권이 없어요!</b>' +
      '<p class="notk-text">상점에서 구매할까요?</p>' +
      '<div class="notk-btns"><button type="button" class="v9-btn" data-notk-close="1">닫기</button><button type="button" class="v9-btn solid alt" data-notk-shop="1">상점으로 가기<svg class="v162-gl v162-gl-aright" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>' +
      '</div>';
    m.classList.add('open'); m.setAttribute('aria-hidden', 'false');
  } catch (e) {}
};
document.addEventListener('click', (e) => {
  const m = e.target && e.target.closest && e.target.closest('#v99NoTicket'); if (!m) return;
  if (e.target.closest('[data-notk-close]')) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); return; }
  if (e.target.closest('[data-notk-shop]')) {
    m.classList.remove('open'); m.setAttribute('aria-hidden', 'true');
    try { const o = creatorRawClose(); nav.drop('creator'); } catch (er) {}
    try { if (W.openShop) W.openShop('ticket'); else if (UI.openShop) UI.openShop('ticket'); } catch (er) {}
  }
});
$('#crStart') && $('#crStart').addEventListener('click', () => {
  if (creatorGuard() || !creatorOpts) return;   // Guard stale/double clicks
  sfxClick();
  const g = D.game;
  const draft = creatorDraft();
  const isNew = draft.isNew, _clsCh = draft.clsChanged, _nameCh = draft.nameChanged;
  const ni0=$('#crNameInput');
  if (isNew || _nameCh || (ni0 && ni0.value.trim()!==draft.nextName)) {
    const current=creatorCheckName(ni0?.value);
    /* v54(#50003~#50018 · #50028): 이름이 유효하면 `이름 확인`을 누르지 않아도 자동 통과 — 빈 칸·금칙어만 막고 토스트+흔들림 */
    if (!current.ok) {
      creatorShowNameCheck(current);
      creatorNameFailFx(current);
      return;
    }
    creatorShowNameCheck(current);
    creatorApplyAutoName(current);
    const checked=creatorNameResult;
    if (!(checked?.ok && checked.name === current.name)) creatorShowNameCheck(current);
  }
  if(!isNew && !_clsCh && !_nameCh){ UI.closeCreator(); return; }
  /* v9.8-C Rule #17: 첫 생성 on New Game 무료 · 시작 후에는 변경권 소모 */
  if (!isNew) {
    g.shop = g.shop || (D.v96DefaultShop ? D.v96DefaultShop() : { clsChange: 0, nameChange: 0 });
    if ((_clsCh && (g.shop.clsChange || 0) <= 0) || (_nameCh && (g.shop.nameChange || 0) <= 0)) {
      /* v9.9 (#42249): 변경권 0장 → 친절한 확인 → [상점으로 가기 →] 로 변경권 상점 직행 */
      try { Sfx().err && Sfx().err(); } catch (e) {}
      UI.openNoTicketPrompt && UI.openNoTicketPrompt(_clsCh && (g.shop.clsChange || 0) <= 0 ? 'cls' : 'name');
      return;
    }
    if (_clsCh) g.shop.clsChange = (g.shop.clsChange || 0) - 1;
    if (_nameCh) g.shop.nameChange = (g.shop.nameChange || 0) - 1;
  }
  /* v54(#49984): 선택한 클래스 3D 모델이 아직 없으면 knight로 폴백 저장하지 않고 로딩을 기다린다 */
  if (!(W.ASSETS && W.ASSETS.heroes && W.ASSETS.heroes[creatorCls])) {
    try { if (D.V96 && D.V96.api && D.V96.api.preloadHeroes) D.V96.api.preloadHeroes(); } catch (e) {}
    try { creatorPreviewRender(); } catch (e) {}
    creatorToast((D.HERO_CLASSES[creatorCls] ? D.HERO_CLASSES[creatorCls].ko : '모험가') + ' 모델을 불러오는 중이에요! 잠시 후 다시 눌러 주세요.');
    return;
  }
  g.hero = g.hero || {cls:'knight',gearLv:1};
  g.hero.cls = creatorCls; g.hero.tint = creatorTint | 0;
  if (isNew) g.creatorDone = true;
  if (ni0 && D.setPlayerName) D.setPlayerName((creatorNameResult && creatorNameResult.auto && creatorNameResult.name) ? creatorNameResult.name : draft.nextName);
  D.save();
  if (W.setHeroClass) { try { W.setHeroClass(creatorCls); } catch (e) {} }
  else if (W.refreshFieldHero) { try { W.refreshFieldHero(); } catch (e) {} }
  const c = D.HERO_CLASSES[creatorCls];
  const o = creatorRawClose();
  nav.drop('creator'); nav.safeBack();
  UI.toast(c.ko + ' 모험가 확정! 무기 · ' + c.weapon + ' / 스킬 · ' + c.skill + (!isNew && (_clsCh || _nameCh) ? ((_clsCh ? ' · 클래스 변경권 -1' : '') + (_nameCh ? ' · 닉네임 변경권 -1' : '')) : ''), 'good');
  try { Sfx().uiConfirm && Sfx().uiConfirm(); Sfx().confirm && Sfx().confirm(); } catch (e) {}
  if (o && typeof o.onDone === 'function') { try { o.onDone(creatorCls, creatorTint); } catch (e) {} }
});

/* ====================================================================== 13) 온보딩 목표 갱신 & 초기화 */
const _origAdvanceStory = D.advanceStory;
D.advanceStory = function(stepId){
  const r = _origAdvanceStory.apply(this, arguments);
  if (r) { try { UI.refreshInfoChips(); UI.refreshHud(); const q = $('#questLine'); if (q) { q.classList.remove('flash'); void q.offsetWidth; q.classList.add('flash'); } } catch (e) {} }
  return r;
};

/* ====================================================================== 14) 초기화 */
UI.initV92 = function(){
  nav.init();
  UI.applyChips(); UI.applyHandSwap(); UI.updateHeroStatus();
  // 4Hz 부드러운 상태 갱신 (DOM 은 변경분만)
  setInterval(() => { try { if (D.app && (D.app.mode === 'field' || D.app.mode === 'dungeon')) UI.updateHeroStatus(); } catch (e) {} }, 250);
  // 1Hz 정보 칩
  setInterval(() => { try { if (D.app && D.app.mode === 'field') UI.refreshInfoChips(); } catch (e) {} }, 1000);
  // 아레나 게이지 UI (전투 중 10Hz)
  setInterval(() => { try { if (D.app && D.app.mode === 'arena') UI.updateArenaSkillUI(); } catch (e) {} }, 100);
  // 리사이즈 시 HUD 사각형 캐시 갱신
  window.addEventListener('resize', () => { UI._hudRectsDirty = true; if (UI._joyRest) { try { UI._joyRest(); } catch (e) {} } });
  window.addEventListener('orientationchange', () => { UI._hudRectsDirty = true; });
  // 메뉴/설정의 '모험가 변경' → 새 5클래스 캐릭터 선택 화면
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest && t.closest('#optHudEdit')) {
      e.preventDefault(); e.stopPropagation();
      if ($('#menuModal') && $('#menuModal').classList.contains('open')) { UI.closeMenu(true); nav.drop('menu'); try { history.replaceState({ cplHome: true, cplDepth: nav.stack.length }, '', location.href); } catch (er) {} }
      UI.enterHudEdit();
      return;
    }
    if (t.closest && (t.closest('#optHero') || t.closest('#bagHeroBtn'))) {
      e.preventDefault(); e.stopPropagation();
      if ($('#menuModal') && $('#menuModal').classList.contains('open')) { UI.closeMenu(true); nav.drop('menu'); try { history.replaceState({ cplHome: true, cplDepth: nav.stack.length }, '', location.href); } catch (er) {} }
      if ($('#bagModal') && $('#bagModal').classList.contains('open')) { UI.closeBag(true); nav.drop('bag'); }
      UI.openCreator({ mode: 'switch' });
    }
  }, true);
  // #btnHudMenu 토글 외 바깥 탭 → 드로어 닫기
  document.addEventListener('pointerdown', (e) => {
    const m = $('#hudMenu'); if (!m || !m.classList.contains('open')) return;
    if (e.target.closest('#hudMenu') || e.target.closest('#btnHudMenu')) return;
    UI.closeHudMenu();
  }, true);
};

window.__CPL_V92_API = {
  navState(){ return UI.nav.state(); },
  historyBack(){ return (UI.nav.safeBack && UI.nav.safeBack()) ? UI.nav.state() : UI.nav.state(); },
  pushTrap(){ UI.nav.trap(); return UI.nav.state(); },
  hudMenuState(){ const m = $('#hudMenu'); return { open: !!(m && m.classList.contains('open')), items: $$('#hudMenu .hm-item').map(e => e.textContent.replace(/\s+/g, ' ').trim()) }; },
  openHudMenu(){ UI.openHudMenu(); return true; }, closeHudMenu(){ UI.closeHudMenu(); return true; },
  chipsState(){ const c = UI.chipsCollapsed(); const vis = (s) => { const el = $(s); if (!el) return null; const cs = getComputedStyle(el); const b = el.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && b.width > 1 && b.height > 1 ? { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) } : null; };
    return { collapsed: c, toggle: vis('#chipsToggle'), quest: vis('#questLine'), vip: vis('#vipChip'), event: vis('#eventChip'), rail: $$('#infoRail .v9-railbtn').filter(e => { const b = e.getBoundingClientRect(); return b.width > 1 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle($('#infoRail')).display !== 'none'; }).length, objective: ($('#questText') || {}).textContent || '', vipText: ($('#vipChipText') || {}).textContent || '', eventText: ($('#eventChipText') || {}).textContent || '' }; },
  setChipsCollapsed(v){ UI.setChipsCollapsed(v); return UI.chipsCollapsed(); },
  heroStatus(){ const cs = (s) => { const el = $(s); if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
    return { lv: ($('#heroLv') || {}).textContent, cls: ($('#heroClsName') || {}).textContent, hp: ($('#heroHpNum') || {}).textContent, hpFill: ($('#heroHpFill') || {}).style.width, xpFill: ($('#heroXpFill') || {}).style.width, rect: cs('#heroHud'), petRingHp: ($('#petRingHp') || {}).style.width, hero: D.game.hero }; },
  petStatusState(){ const m = $('#petStatusModal'); return { open: !!(m && m.classList.contains('open')), uid: UI.petStatusUid || null, name: ($('#petNameInput') || {}).value || null, title: ($('#petStatusBody b') || {}).textContent || '' }; },
  openPetStatus(uid){ return UI.openPetStatus(uid); }, closePetStatus(){ UI.closePetStatus(); return true; },
  gachaState(){ return { open: !!($('#gachaModal') && $('#gachaModal').classList.contains('open')), tickets: D.game.arcade.tickets || 0, busy: UI._gacha.busy, revealed: UI._gacha.revealed, total: UI._gacha.results.length, results: UI._gacha.results.map(r => ({ rarity: r.rarity, label: r.label })), cards: $$('#gachaReveal .gacha-card').length, shown: $$('#gachaReveal .gacha-card.on').length, pulls: (D.game.gacha || {}).pulls || 0, skipDisabled: ($('#gachaSkip') || {}).disabled }; },
  openGacha(){ UI.openGacha(); return true; }, closeGacha(){ UI.closeGacha(); return true; }, addTickets(n){ D.game.arcade.tickets = (D.game.arcade.tickets || 0) + (n || 0); D.save(); if ($('#gachaModal') && $('#gachaModal').classList.contains('open')) UI.closeGacha(true), UI.openGacha(); return D.game.arcade.tickets; },
  hudEditState(){ return { active: UI.hudEdit.active, swap: !!(D.game.hudPrefs && D.game.hudPrefs.handSwap), barVisible: !!($('#hudEditBar') && getComputedStyle($('#hudEditBar')).display !== 'none'), barButtons: $$('#hudEditBar button').map(e => e.textContent), guides: getComputedStyle($('#hudSnapGuides')).display, handles: $$('.hud-drag').filter(e => { const cs = getComputedStyle(e, '::after'); return cs.content && cs.content !== 'none'; }).length }; },
  enterHudEdit(){ UI.enterHudEdit(); return true; }, exitHudEdit(){ UI.exitHudEdit(); return true; }, toggleHandSwap(){ UI.toggleHandSwap(); return !!(D.game.hudPrefs && D.game.hudPrefs.handSwap); },
  creatorState(){ return UI.creatorState(); }, openCreator(o){ UI.openCreator(o || {}); return true; },
  arenaExtras(){ const Ar = W.arena; return { skillGauge: +(Ar.skillGauge || 0).toFixed(3), skillReady: (Ar.skillGauge || 0) >= 0.999, skillCount: Ar.skillCount || 0, lastSkill: Ar.lastSkillName || null, lastArch: Ar.lastSkillArch || null, hitCombo: Ar.hitCombo || 0, cam: W.arenaCamInfo ? W.arenaCamInfo() : null, forfeit: !!(Ar.result && Ar.result.forfeit), state: Ar.state, streak: D.game.streak || 0, bestStreak: D.game.bestStreak || 0,
    dom: { attack: !!document.querySelector('#arenaAttack'), skillDisabled: !!($('#arenaSkill') || {}).disabled, skillReadyClass: !!($('#arenaSkill') && $('#arenaSkill').classList.contains('ready')), skillFill: ($('#arenaSkillFill') || {}).style.width || '', skillPct: ($('#arenaSkillPct') || {}).textContent || '', forfeitOpen: !!($('#arenaForfeit') && $('#arenaForfeit').classList.contains('open')), winFx: !!($('#arenaVictoryFx') && $('#arenaVictoryFx').classList.contains('on')), loseFx: !!($('#arenaDefeatFx') && $('#arenaDefeatFx').classList.contains('on')), winEmblem: ($('#arenaVictoryFx .avf-emblem') || {}).textContent || '', loseStamp: ($('#arenaDefeatFx .avf-stamp') || {}).textContent || '' } }; },
  arenaAttack(){ return W.arenaAttack ? W.arenaAttack() : null; }, arenaSkill(){ return W.arenaSkill ? W.arenaSkill() : null; }, arenaForfeit(){ return W.arenaForfeit ? W.arenaForfeit() : null; },
  arenaOrbitCam(dx, dy){ return W.arenaOrbitCam ? W.arenaOrbitCam(dx, dy) : null; }, arenaZoom(f){ return W.arenaZoom ? W.arenaZoom(f) : null; },
  arenaBtnRects(){ const out = {}; ['#arenaAttack', '#arenaSkill', '#arenaDash', '#arenaHeal', '#arenaSwap', '#arenaRush', '#arenaExit', '#joyBase', '#arenaTeamP', '#arenaTeamE', '#arenaRound'].forEach(s => { const el = $(s); if (!el) return; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return; const b = el.getBoundingClientRect(); if (b.width < 1) return; out[s] = { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; }); return out; },
  hudRects(){ const out = {}; ['#hudTL', '#hudTR', '#hudBottom', '#joyBase', '#actionCluster', '#btnAttack', '#btnSkill', '#btnDodge', '#btnJump', '#btnContext', '#mapBtn', '#zoneChip', '#questLine', '#vipChip', '#eventChip', '#heroHud', '#coinChip', '#petRing', '#btnArcade', '#btnArena', '#btnCafe', '#btnBag', '#btnMenu', '#btnHudMenu', '#poke', '#infoRail', '#chipsToggle'].forEach(s => { const el = $(s); if (!el) return; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return; const b = el.getBoundingClientRect(); if (b.width < 1 || b.height < 1) return; out[s] = { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; }); return out; },
  labelAudit(){ const out = []; const layer = $('#poiLayer'); if (!layer) return out; for (const el of layer.children) { if (el.style.opacity === '0') continue; const b = el.getBoundingClientRect(); if (b.width < 2) continue; out.push({ text: el.textContent.slice(0, 20), x: Math.round(b.x), y: Math.round(b.y), r: Math.round(b.right), b: Math.round(b.bottom), hidden: el.classList.contains('hud-hidden') }); } return out; },
  floatCount(){ return { floats: UI._floats.length, bubbles: UI._bubbles.length }; },
  bgmInfo(){ try { return Sfx().bgmInfo ? Sfx().bgmInfo() : null; } catch (e) { return null; } },
  bgmSongs(){ try { return Sfx().bgmSongs ? Sfx().bgmSongs() : null; } catch (e) { return null; } },
  petName(uid){ const e = D.petByUid(+uid) || D.leader(); return e ? D.petName(e) : null; },
  fieldActions(){ const Fd = W.field; return { combo: Fd.combo || 0, comboT: +(Fd.comboT || 0).toFixed(2), atkCount: Fd.atkCount || 0, skillCd: +(Fd.skillCd || 0).toFixed(2), skillName: Fd.skillName || null, dodgeCd: +(Fd.dodgeCd || 0).toFixed(2), dodgeT: +(Fd.dodgeT || 0).toFixed(2), hitstop: +(Fd.hitstop || 0).toFixed(3), slashes: (Fd._slashes || []).length, heroCur: Fd.hero ? Fd.hero.cur : null, heroScale: Fd.hero ? [Fd.hero.group.scale.x, Fd.hero.group.scale.y] : null, heroPos: Fd.hero ? [+Fd.hero.group.position.x.toFixed(2), +Fd.hero.group.position.z.toFixed(2)] : null, floats: UI._floats.length, guide: W.guideInfo ? W.guideInfo() : null, guidePulse: Fd.guidePulseT != null, heroLv: (D.game.hero || {}).lvl || 1, heroXp: (D.game.hero || {}).xp || 0, emoteCount: (UI._emotes || []).length, player: { x: +Fd.player.x.toFixed(2), z: +Fd.player.z.toFixed(2), y: +Fd.player.y.toFixed(2), jumping: !!Fd.player.jumping } }; },
  heroRigInfo(){ const Fd = W.field; if (!Fd || !Fd.hero) return null; const h = Fd.hero; let visibleWeaponNodes = []; try { h.model.traverse(o => { if (o.name && /(1h_|2h_|offhand|knife|sword|axe|dagger|crossbow|bow|staff|wand|shield|mug|arrow|quiver|blade|club|weapon|hammer)/i.test(o.name) && o.visible && o.name !== 'handslot.r' && o.name !== 'handslot.l') visibleWeaponNodes.push(o.name); }); } catch (e) {} return { cls: h.cls, hasBoneR: !!h.boneR, hasBoneL: !!h.boneL, propParent: h.prop && h.prop.parent ? (h.prop.parent.name || h.prop.parent.type) : null, propGrandParent: h.prop && h.prop.parent && h.prop.parent.parent ? (h.prop.parent.parent.name || '') : '', shieldParent: h.shieldProp && h.shieldProp.parent ? (h.shieldProp.parent.name || h.shieldProp.parent.type) : null, visibleBuiltinWeapons: visibleWeaponNodes, groupChildren: h.group.children.length }; },
  dungeonActions(){ return { skillCd: W.dungeon?.skillCd || 0, dodgeCd: W.dungeon?.dodgeCd || 0, state: W.dungeonState ? W.dungeonState().state : null }; }
};

/* v54(#49867·43289): 여기어때 잘난체(Jalnan) 워밍업 — document.fonts.ready 보장 (플로팅·#comboHud·캔버스 텍스트 공통) */
(function warmJalnan(){
  try {
    if (!document.fonts || !document.fonts.load) return;
    const ping = () => { try { document.fonts.load("400 16px 'Jalnan'"); document.fonts.load("800 16px 'Jalnan'"); } catch (e) {} };
    ping();
    if (document.fonts.ready && document.fonts.ready.then) document.fonts.ready.then(() => { document.documentElement.classList.add('jalnan-ready'); ping(); });
    window.addEventListener('load', ping);
  } catch (e) {}
})();

})(window.CPL);
