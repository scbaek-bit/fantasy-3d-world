/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.0 — UI (HUD · 도감 · 결투장 · 카페 · 온보딩) */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W;
const UI = D.UI = {};
/* v90(?v=90): querySelector 캐시 — 매 프레임 호출 GC 절감 (연결 끊긴 노드만 재조회) */
const _elCache = new Map();
const $ = (s) => { let e = _elCache.get(s); if (e && e.isConnected) return e; e = document.querySelector(s); if (e) _elCache.set(s, e); else _elCache.delete(s); return e; };
const $$ = (s) => Array.from(document.querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ICON = {
  paw: '<svg viewBox="0 0 24 24" fill="currentColor"><ellipse cx="6.2" cy="10" rx="2.1" ry="2.6"/><ellipse cx="17.8" cy="10" rx="2.1" ry="2.6"/><ellipse cx="9.6" cy="5.8" rx="2" ry="2.5"/><ellipse cx="14.4" cy="5.8" rx="2" ry="2.5"/><path d="M12 11.6c3 0 5.6 2.3 5.6 4.6 0 1.6-1.3 2.6-2.9 2.6-1.1 0-1.8-.5-2.7-.5s-1.6.5-2.7.5c-1.6 0-2.9-1-2.9-2.6 0-2.3 2.6-4.6 5.6-4.6z"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5A2.5 2.5 0 0 1 4 20.5z"/></svg>',
  sword: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4.5L20 3l-1.5 5.5L9 18l-3-3z"/><path d="M5 14l5 5M3 21l3.5-3.5"/></svg>',
  cup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 9.5h1.8a2.2 2.2 0 0 1 0 4.4H16"/><path d="M4 21h13"/><path d="M8 3.5c0 1-.8 1.2-.8 2.2M12 3.5c0 1-.8 1.2-.8 2.2"/></svg>',
  bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l1 12H4z"/><path d="M8.5 8V6a3.5 3.5 0 0 1 7 0v2"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8"/></svg>',
  coin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v9M9.5 10h3.8a1.8 1.8 0 0 1 0 3.6H9.5"/></svg>',
  snack: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 15c0-4 3-8 7-8s7 4 7 8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z"/><path d="M9 9.5c1-1.5 2-2 3-2.5"/><circle cx="10" cy="12.5" r=".8" fill="currentColor"/><circle cx="14.5" cy="13" r=".8" fill="currentColor"/></svg>',
  jump: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V6M6.5 11.5L12 6l5.5 5.5"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  sound: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11"/></svg>',
  mute: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.5s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.9c0 5.4-7.5 10-7.5 10z"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11.5L12 4l8 7.5"/><path d="M6 10v9.5h12V10"/><path d="M10 19.5v-5h4v5"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.2 6.3 6.3 2.2-6.3 2.2L12 19.5l-2.2-6.3L3.5 11l6.3-2.2z"/></svg>',
  crown: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 18l-1-9 5 4 4-7 4 7 5-4-1 9z"/><rect x="4" y="19" width="16" height="2.4" rx="1"/></svg>',
  /* v162(#68762·#68772): 닫기 × — 폰트 문자 금지 · 균일 2.4px 인라인 SVG (카페 도크 cd-close/pc-close 가 그대로 사용) */
  close: '<svg class="v162-gl v162-gl-close" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>'
};
UI.ICON = ICON;
/* v162(#68762·#68772) 영구 규칙 — 기능성 폰트 기호(< > ‹ › « » ⌄ ⌃ ▴ ▾ ▲ ▼ × ✕ ✖ ← →) 금지.
   버튼·탭·아코디언·닫기·정렬·네비의 기호는 전부 이 균일 2.4px 스트로크 인라인 SVG 로 통일한다.
   (게임 데이터 문자열 — 수학식 · Lv.3 + Lv.2 · 데미지 숫자 · 대사/채팅 · 주석/테스트 단언 — 은 건드리지 않는다) */
const GLYPH = {
  close:      ICON.close,
  chevDown:   '<svg class="v162-gl v162-gl-down" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 9L12 15.5 18.5 9"/></svg>',
  chevUp:     '<svg class="v162-gl v162-gl-up" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 15L12 8.5 18.5 15"/></svg>',
  chevLeft:   '<svg class="v162-gl v162-gl-left" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg>',
  chevRight:  '<svg class="v162-gl v162-gl-right" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 5.5L16 12l-6.5 6.5"/></svg>',
  arrowLeft:  '<svg class="v162-gl v162-gl-aleft" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  arrowRight: '<svg class="v162-gl v162-gl-aright" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  arrowUp:    '<svg class="v162-gl v162-gl-aup" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  arrowDown:  '<svg class="v162-gl v162-gl-adown" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
  play:       '<svg class="v162-gl v162-gl-play" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5.5l10 6.5-10 6.5z"/></svg>'
};
UI.GLYPH = GLYPH;
UI.glyph = function(name){ return GLYPH[name] || ''; }; // 기능성 기호 → 인라인 SVG
UI.PLACEHOLDER_PORTRAIT = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3446"/><g fill="#8b97ab" transform="translate(18 16) scale(1.15)"><ellipse cx="6" cy="16" rx="4.5" ry="5.5"/><ellipse cx="22" cy="16" rx="4.5" ry="5.5"/><ellipse cx="11" cy="8" rx="4.2" ry="5.2"/><ellipse cx="17" cy="8" rx="4.2" ry="5.2"/><path d="M14 16c5 0 9.5 4 9.5 8 0 3-2.4 4.6-5 4.6-1.8 0-2.8-.8-4.5-.8s-2.7.8-4.5.8c-2.6 0-5-1.6-5-4.6 0-4 4.5-8 9.5-8z"/></g></svg>');

/* ---------------------------------------------------------------
   v127(펫 상태·동행 N/M) — 공유 계산 헬퍼 (DOM 비의존 순수 함수)
   · 동행 상한 3마리 = petland-data.js 파티 규칙(g.party 최대 3)과 동일
   · ATK / HP / SPD = D.petAtk · D.petMaxHp · D.petSpeed 그대로 사용
---------------------------------------------------------------- */
UI.PARTY_MAX = 3;
UI.fmtSpd = function(v){ const n = Number(v); return (isFinite(n) ? n : 1).toFixed(2) + '×'; };
UI.petCoreStats = function(ent){
  if (!ent || !D.PETS || !D.PETS[ent.key]) return { atk: 0, hp: 0, spd: 0 };
  const atk = D.petAtk ? D.petAtk(ent) : 0;
  const hp = D.petMaxHp ? D.petMaxHp(ent) : 0;
  const spd = D.petSpeed ? D.petSpeed(ent) : 1;
  return { atk: Math.round(atk), hp: Math.round(hp), spd: Math.round(spd * 100) / 100 };
};
UI.statDelta = function(before, after){
  const a = before || { atk: 0, hp: 0, spd: 0 }, b = after || { atk: 0, hp: 0, spd: 0 };
  return { atk: Math.round(b.atk || 0) - Math.round(a.atk || 0), hp: Math.round(b.hp || 0) - Math.round(a.hp || 0), spd: Math.round(((b.spd || 0) - (a.spd || 0)) * 100) / 100 };
};
UI.statDeltaText = function(delta, opts){
  if (!delta) return '';
  const ko = !!(opts && opts.ko);
  const signed = (n, digits) => (n > 0 ? '+' : n < 0 ? '-' : '') + (digits != null ? Math.abs(n).toFixed(digits) : String(Math.abs(n)));
  const parts = [];
  if (delta.atk) parts.push((ko ? '공격 ' : 'ATK ') + signed(delta.atk));
  if (delta.hp) parts.push((ko ? '체력 ' : 'HP ') + signed(delta.hp));
  if (delta.spd) parts.push((ko ? '속도 ' : 'SPD ') + signed(delta.spd, 2));
  return parts.join(' · ');
};
UI.evoStage = function(ent){
  const lv = (ent && ent.lvl) || 1;
  if (!D.petTierOf) return 0;
  return D.petTierOf(lv) | 0;
};
UI.partySummary = function(g){
  g = g || D.game || {};
  const raw = Array.isArray(g.party) ? g.party : [];
  const party = raw.filter(uid => !D.petByUid || !!D.petByUid(uid));
  const max = UI.PARTY_MAX;
  const count = Math.min(max, party.length);
  return { count: count, max: max, free: Math.max(0, max - count), full: count >= max, leaderUid: party[0] || null, party: party.slice(0, max), text: '동행 ' + count + '/' + max + '마리' };
};

/* ------------------------------------------------------------------ 토스트 */
UI.toast = function(text, cls, opts){
  const layer = $('#toastLayer'); if (!layer) return;
  opts = opts || {}; /* v114(#57835): 선택 수명 옵션 — 게임 시작 1회성 팁(tip-brief)은 1.5초 뒤 자동 페이드 */
  // v9.5 (#39724): 토스트는 항상 '가장 최신 1개'만 깔끔하게 — 이전 토스트는 즉시 교체 (세로 겹침 0)
  while (layer.firstChild) layer.removeChild(layer.firstChild);
  const clsS = String(cls || '');
  const compact = /\bskip-note\b/.test(clsS); /* v104(#56600·#56617): 상단 1줄 컴팩트 안내 + 작은 3D 아이콘 */
  try { layer.classList.toggle('has-cmp', compact); } catch (e) {}
  const el = document.createElement('div'); el.className = 'v9-toast ' + clsS;
  if (compact) {
    const ic = document.createElement('img'); ic.className = 'vt-ico'; ic.src = 'assets/artpack/milestones/compass.webp?v=106'; ic.alt = ''; ic.draggable = false;
    const tx = document.createElement('span'); tx.className = 'vt-tx'; tx.textContent = text;
    el.appendChild(ic); el.appendChild(tx);
  } else el.textContent = text;
  layer.appendChild(el);
  UI._toastEl = el;
  requestAnimationFrame(() => el.classList.add('on'));
  const _dur = (opts && opts.duration > 0) ? opts.duration : 2600;
  /* v146(#65295): 새 토스트가 뜨면 이전 토스트의 숨김 타이머는 무효 — 화면에는 항상 최신 1개만 */
  const _seq = (UI._toastSeq = (UI._toastSeq || 0) + 1);
  setTimeout(() => {
    if (_seq !== UI._toastSeq || el !== UI._toastEl) return;
    el.classList.remove('on');
    setTimeout(() => {
      try { el.remove(); } catch (e) {}
      if (compact && _seq === UI._toastSeq) try { layer.classList.remove('has-cmp'); } catch (e) {}
    }, 320);
  }, _dur);
};


/* v91(?v=92) — 디자인 헌법(docs/DESIGN-RULES.md): 상단 배지 우선순위 큐 — 동시 2개 겹침 금지(1개만 노출) */
UI.alert = {
  cur: null, wait: {}, timer: null,
  _run(req){ try { req.show(); } catch (e) {} },
  _hide(req){ try { if (req && req.hide) req.hide(); } catch (e) {} },
  _top(){ let b = null; for (const k in this.wait) { const r = this.wait[k]; if (r && (!b || r.prio > b.prio)) b = r; } return b; },
  _arm(req){
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    if (req && req.dur) { const self = this; this.timer = setTimeout(() => { if (self.cur === req) self.next(); }, req.dur); }
  },
  next(){
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    const old = this.cur; this.cur = null;
    if (old) this._hide(old);
    const nx = this._top(); if (!nx) return;
    delete this.wait[nx.id];
    this.cur = nx; this._run(nx); this._arm(nx);
  },
  show(id, prio, showFn, hideFn, dur){
    const req = { id: id, prio: prio || 0, show: showFn, hide: hideFn, dur: dur || 0 };
    if (this.cur && this.cur.id === id) {
      this.cur.prio = req.prio; this.cur.show = showFn; this.cur.hide = hideFn;
      if (req.dur) { this.cur.dur = req.dur; this._arm(this.cur); }
      this._run(req); return true;
    }
    if (!this.cur || req.prio > this.cur.prio) {
      if (this.cur) { this._hide(this.cur); this.wait[this.cur.id] = this.cur; }
      if (this.timer) { clearTimeout(this.timer); this.timer = null; }
      this.cur = req; this._run(req); this._arm(req); return true;
    }
    this.wait[id] = req; return false;
  },
  clear(id){
    if (this.wait[id]) delete this.wait[id];
    if (this.cur && this.cur.id === id) this.next();
  }
};

/* ------------------------------------------------------------------ 말풍선 (3D 포트레이트 대사) */
UI.poke = function(o){
  const el = $('#poke'); if (!el) return;
  const img = $('#pokeImg'); const key = o.key || (D.leader() && D.leader().key) || 'dog';
  if (img) { img.src = W.portrait(key); img.alt = D.PETS[key] ? D.PETS[key].ko : '친구'; }
  $('#pokeName').textContent = o.name || (D.PETS[key] ? D.PETS[key].ko : '친구');
  $('#pokeTitle').textContent = o.title || '';
  $('#pokeText').textContent = o.text || '';
  const btn = $('#pokeNext'); btn.textContent = o.btn || '알겠어!';
  /* v104(#56600): 대사 카드가 뜨면 머리 위 플로팅 힌트를 즉시 숨김 — 동시 노출(겹침) 0 */
  try { if (W.fairyHide) W.fairyHide(); } catch (e) {}
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); el.setAttribute('aria-hidden', 'false');
  UI._pokeClose = () => { el.classList.remove('on'); el.setAttribute('aria-hidden', 'true'); if (typeof o.onClose === 'function') o.onClose(); };
};
UI.closePoke = function(){ if (UI._pokeClose) { const f = UI._pokeClose; UI._pokeClose = null; f(); } };

/* ------------------------------------------------------------------ HUD */
UI.refreshHud = function(){
  const g = D.game; const cnt = D.codexCount();
  const cc = $('#codexCount'); if (cc) cc.textContent = cnt + '/' + D.PET_TOTAL;
  const cb = $('#codexBar'); if (cb) cb.style.width = Math.round(cnt / D.PET_TOTAL * 100) + '%';
  const coin = $('#coinCount'); if (coin) coin.textContent = g.coins;
  const sn = $('#snackCount'); if (sn) sn.textContent = g.snacks;
  const st = D.currentStory();
  const qt = $('#questText'); if (qt) qt.textContent = st ? st.short : '도감 ' + D.PET_KEYS.length + '/' + D.PET_KEYS.length + ' 완성! 팡팡 펫 월드 마스터!';
  const ql = $('#questLine'); if (ql) ql.classList.toggle('done', !st);
  const lead = D.leader();
  const img0 = $('#petRingImg'); const lv0 = $('#petRingLv'); const arc0 = $('#petHpArc'); const ring0 = $('#petRing');
  if (lead) {
    if (img0) { const u = W.portrait(lead.key); if (img0.getAttribute('src') !== u) img0.src = u; }
    if (lv0) lv0.textContent = 'Lv.' + lead.lvl;
    if (arc0) { const r = 28, C = 2 * Math.PI * r; const ratio = clamp(lead.xp / D.xpNeed(lead.lvl), 0.04, 1); arc0.setAttribute('stroke-dasharray', (C * ratio).toFixed(1) + ' ' + C.toFixed(1)); arc0.setAttribute('stroke', D.AURA[lead.aura || 'none'].tier ? D.AURA[lead.aura].hex : D.RARITY[D.PETS[lead.key].rarity].color); }
    if (ring0) ring0.setAttribute('data-rarity', D.PETS[lead.key].rarity);
  } else {
    if (img0 && img0.getAttribute('src') !== UI.PLACEHOLDER_PORTRAIT) img0.src = UI.PLACEHOLDER_PORTRAIT;
    if (lv0) lv0.textContent = '—';
    if (arc0) arc0.setAttribute('stroke-dasharray', '0 176');
    if (ring0) ring0.removeAttribute('data-rarity');
  }
  UI.updateContextLabel();
  try {
    if (UI.arcade && UI.arcade.updateZoneChip) UI.arcade.updateZoneChip();
    const hot = D.arcadeHotInfo(); const hb = $('#arcadeHotBadge'); if (hb) hb.classList.toggle('on', hot.active);
    const st2 = D.currentStory(); const bc = $('#btnCafe'); if (bc) bc.classList.toggle('pulse', !!(st2 && st2.id === 'cafe')); else if (st2 && st2.id === 'cafe') { const b2 = $('#btnCafe'); if (b2) b2.classList.add('pulse'); }
    const bA = $('#btnArcade'); if (bA) bA.classList.toggle('pulse', !st2 || g.story.done);
  } catch (e) {}
};
function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }

UI.updateContextLabel = function(){
  const btn = $('#btnContext'); if (!btn) return;
  const mode = D.app && D.app.mode;
  if (mode !== 'field') { btn.classList.remove('show'); return; }
  const ctx = W.findContext();
  if (!ctx) { btn.classList.remove('show'); btn._ctxKey = null; return; }
  let txt = '', ico = 'door', type = ctx.type;
  if (ctx.type === 'wild') { txt = (ctx.name ? (ctx.name + ' · 간식') : '간식 주기'); ico = 'snack'; }
  else if (ctx.type === 'cafe') { txt = '들어가기'; ico = 'door'; }
  else if (ctx.type === 'arena') { txt = '도전!'; ico = 'sword'; }
  else if (ctx.type === 'arcade') { txt = '오락실 입장!'; ico = 'gamepad'; }
  else if (ctx.type === 'dungeon') { txt = '던이 입장!'; ico = 'door'; txt = '던전 입장!'; }
  const key = type + ':' + txt;
  if (btn._ctxKey !== key) { btn._ctxKey = key; btn.setAttribute('data-type', type); btn.innerHTML = (UI.icon ? UI.icon(ico) : '') + '<span id="ctxLabel">' + txt + '</span>'; btn.classList.remove('bounce'); void btn.offsetWidth; btn.classList.add('bounce'); }
  btn.classList.add('show');
};

/* 월드 라벨 (POI · 야생 펫) */
const POIS = [
  { x: -13.1, z: -5.3, y: 3.3, text: '내 카페', cls: 'cafe door', ico: 'cup' },
  { x: 14.2, z: 4.6, y: 3.4, text: '결투장', cls: 'arena door', ico: 'sword' },
  { x: 6.4, z: -4.6, y: 2.7, text: '오락실', cls: 'arcade door', ico: 'gamepad' },
  { x: 43.0, z: -20.8, y: 4.6, text: '고대 던전', cls: 'dungeon door', ico: 'door' },
  { x: -30, z: 24, y: 2.2, text: '달빛 연못', cls: 'zone', ico: '' },
  { x: -36, z: -34, y: 3.4, text: '속삭임 숲', cls: 'zone', ico: '' },
  { x: 30, z: -26, y: 3.4, text: '햇살 들판', cls: 'zone', ico: '' },
  { x: 34, z: 32, y: 2.8, text: '고대 유적', cls: 'zone', ico: '' }
];
UI.initLabels = function(){
  const layer = $('#poiLayer'); if (!layer) return;
  layer.innerHTML = '';
  UI._poiEls = POIS.map(p => { const el = document.createElement('div'); el.className = 'poi-label ' + p.cls; el.innerHTML = (p.ico && UI.icon ? UI.icon(p.ico) : '') + '<span>' + p.text + '</span>'; layer.appendChild(el); return { el, p }; });
  UI._wildEls = [];
  UI._poiIcons = {};
};
UI.updateLabels = function(){
  if (!W.field.cam) return;
  const cam = W.field.cam; const Wd = window.innerWidth, Hd = window.innerHeight;
  const v = UI._v3 || (UI._v3 = new THREE.Vector3());
  /* v167 F5: 좁은 화면(360×640)에서 3D 야생 라벨이 미션 칩(#flMini)·대화 카드(#poke) 위를 덮지 않게 — 표시 중인 HUD 사각형과 교차하면 라벨을 숨긴다 */
  const _blocked = [];
  const _addBlocked = (sel) => { try { const b = document.querySelector(sel); if (!b) return; const cs = getComputedStyle(b); if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') <= 0.05) return; const r = b.getBoundingClientRect(); if (r.width > 1 && r.height > 1) _blocked.push(r); } catch (e) {} };
  _addBlocked('#flMini'); _addBlocked('#poke');
  const place = (el, x, y, z, maxD, avoid) => {
    v.set(x, y, z); const d = Math.hypot(x - W.field.player.x, z - W.field.player.z);
    v.project(cam);
    const md = maxD || 18;
    if (v.z > 1 || v.z < -1 || Math.abs(v.x) > 1.15 || Math.abs(v.y) > 1.15 || d > md) { el.style.opacity = '0'; return false; }
    const px = (v.x * 0.5 + 0.5) * Wd, py = (-v.y * 0.5 + 0.5) * Hd;
    if (avoid && _blocked.length) {
      const bw = el.offsetWidth || 64, bh = el.offsetHeight || 18;
      const l = px - bw / 2, t = py - bh / 2;
      for (let bi = 0; bi < _blocked.length; bi++) { const r = _blocked[bi]; if (l < r.right + 2 && l + bw > r.left - 2 && t < r.bottom + 2 && t + bh > r.top - 2) { el.style.opacity = '0'; return false; } }
    }
    el.style.opacity = String(Math.max(0.45, Math.min(1, 1.3 - d / md)).toFixed(2));
    el.style.transform = 'translate(-50%,-50%) translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px)';
    return true;
  };
  (UI._poiEls || []).forEach(({ el, p }) => { const vis = place(el, p.x, p.y, p.z, p.cls.indexOf('door') >= 0 ? 34 : 26); if (vis) el.classList.toggle('near', Math.hypot(p.x - W.field.player.x, p.z - W.field.player.z) < 4.2); });
  const wilds = W.field.wild.filter(w => w.pet.group.visible);
  const layer = $('#poiLayer');
  // 단 하나의 가장 가까운 야생 친구만 '간식 주기!' 프롬프트 (나머지는 조용한 이름표)
  let nearest = null, nearD = 3.0;
  for (const w of wilds) { const d = Math.hypot(w.x - W.field.player.x, w.z - W.field.player.z); if (d < nearD) { nearD = d; nearest = w; } }
  while (UI._wildEls.length < wilds.length) { const el = document.createElement('div'); el.className = 'wild-label'; layer.appendChild(el); UI._wildEls.push(el); }
  for (let i = 0; i < UI._wildEls.length; i++) {
    const el = UI._wildEls[i];
    if (i >= wilds.length) { el.style.opacity = '0'; continue; }
    const w = wilds[i];
    const d = Math.hypot(w.x - W.field.player.x, w.z - W.field.player.z);
    if (d > 13) { el.style.opacity = '0'; continue; }
    const active = (w === nearest) || (W.field.ctx && W.field.ctx.type === 'wild' && W.field.ctx.key === w.key && d < 3.0);
    const txt = active ? w.def.ko + ' · 간식 주기!' : w.def.ko;
    if (el.textContent !== txt) el.textContent = txt;
    el.classList.toggle('near', active);
    place(el, w.x, 1.35, w.z, 13, true);
  }
};

/* ------------------------------------------------------------------ 도감 모달 */
UI.codexSel = null;
UI.openCodex = function(sel){
  UI.codexSel = sel || UI.codexSel || (D.leader() ? D.leader().key : 'dog');
  UI.renderCodex();
  $('#codexModal').classList.add('open'); $('#codexModal').setAttribute('aria-hidden', 'false');
  try { window.GameAudio && window.GameAudio.click && window.GameAudio.click(); } catch (e) {}
};
UI.closeCodex = function(){ $('#codexModal').classList.remove('open'); $('#codexModal').setAttribute('aria-hidden', 'true'); };
UI.renderCodex = function(){
  const g = D.game; const cnt = D.codexCount();
  const sub = $('#codexSub'); if (sub) sub.textContent = cnt + ' / ' + D.PET_TOTAL;
  // 마일스톤 바
  const ms = $('#codexMilestones'); if (ms) {
    ms.innerHTML = D.MILESTONES.map(m => {
      const on = cnt >= m.at; const next = !on && D.MILESTONES.find(x => cnt < x.at) === m;
      /* v162(#68762·#68772): 단계 목록 화살표 → 폰트 → → 인라인 SVG */
      return '<div class="ms-item ' + (on ? 'on' : next ? 'next' : '') + '"><span class="ms-at">도감 ' + m.at + '/' + D.PET_TOTAL + '</span><span class="ms-arrow">' + GLYPH.arrowRight + '</span><b>' + esc(m.text) + '</b><i class="ms-mark">' + (on ? ICON.check : ICON.lock) + '</i></div>';
    }).join('');
  }
  // 4×6 그리드
  const grid = $('#codexGrid'); if (!grid) return;
  grid.innerHTML = D.PET_KEYS.map((k, i) => {
    const def = D.PETS[k]; const own = g.captured.filter(c => c.key === k);
    const has = own.length > 0; const ent = has ? own[0] : null;
    const rar = D.RARITY[def.rarity];
    const url = W.portrait(k);
    if (has) {
      const au = D.AURA[ent.aura || 'none'];
      const inParty = g.party.includes(ent.uid);
      return '<button type="button" class="cx-cell has r-' + def.rarity + (UI.codexSel === k ? ' sel' : '') + '" data-key="' + k + '">' +
        '<span class="cx-no">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<span class="cx-pic"><img src="' + url + '" alt="' + esc(def.ko) + '"><i class="cx-aura" style="background:' + au.hex + '"></i></span>' +
        '<span class="cx-rar" style="color:' + rar.color + '">' + rar.ko + '</span>' +
        '<span class="cx-name">' + esc(def.ko) + '</span>' +
        '<span class="cx-meta">Lv.' + ent.lvl + (au.tier ? ' · ' + au.ko.replace(' 오라', '') : '') + (inParty ? ' · 파티' : '') + '</span>' +
        '</button>';
    }
    return '<button type="button" class="cx-cell locked' + (UI.codexSel === k ? ' sel' : '') + '" data-key="' + k + '">' +
      '<span class="cx-no">' + String(i + 1).padStart(2, '0') + '</span>' +
      '<span class="cx-pic"><img class="sil" src="' + url + '" alt="미발견 실루엣"></span>' +
      '<span class="cx-name">???</span>' +
      '<span class="cx-meta hint">' + esc(def.hint) + '</span>' +
      '<i class="cx-lock">' + ICON.lock + '</i>' +
      '</button>';
  }).join('');
  // 상세 패널
  const k = UI.codexSel || D.PET_KEYS[0]; const def = D.PETS[k];
  const det = $('#codexDetail'); if (!det) return;
  const own = g.captured.filter(c => c.key === k); const has = own.length > 0; const ent = has ? own[0] : null;
  const rar = D.RARITY[def.rarity]; const el = D.ELEM[def.elem];
  const url = W.portrait(k);
  if (has) {
    const au = D.AURA[ent.aura || 'none']; const need = D.xpNeed(ent.lvl);
    const isLeader = g.party[0] === ent.uid; const inParty = g.party.includes(ent.uid);
    det.innerHTML = '<div class="cd-hero"><img src="' + url + '" alt="' + esc(def.ko) + '"><div class="cd-hero-info"><b>' + esc(def.ko) + '</b><span class="cd-rar" style="color:' + rar.color + '">' + rar.ko + ' · ' + esc(def.role) + '</span><span class="cd-elem" style="color:' + el.hex + '">' + el.ko + ' 속성</span></div></div>' +
      '<div class="cd-row"><span>레벨</span><b>Lv.' + ent.lvl + '</b></div><div class="cd-xp"><i style="width:' + Math.min(100, Math.round(ent.xp / need * 100)) + '%"></i></div><div class="cd-sub">XP ' + ent.xp + ' / ' + need + '</div>' +
      '<div class="cd-row"><span>오라 등급</span><b style="color:' + au.hex + '">' + au.ko + ' (Tier ' + au.tier + ')</b></div>' +
      '<div class="cd-row"><span>체력</span><b>' + D.petMaxHp(ent) + '</b></div><div class="cd-row"><span>공격</span><b>' + D.petAtk(ent) + '</b></div>' +
      '<div class="cd-hint">' + esc(def.hint) + '</div>' +
      '<div class="cd-btns"><button type="button" class="cd-btn' + (isLeader ? ' on' : '') + '" id="cdLeader">' + (UI.icon ? UI.icon('star') : '') + (isLeader ? '대표 펫' : '대표 펫 지정') + '</button>' +
      '<button type="button" class="cd-btn' + (inParty ? ' on' : '') + '" id="cdParty">' + (UI.icon ? UI.icon('paw') : '') + (inParty ? '파티 편성됨' : '파티 편성') + '</button>' +
      '<button type="button" class="cd-btn" id="cdTreat"' + (g.treats <= 0 ? ' disabled' : '') + '>' + (UI.icon ? UI.icon('candy') : '') + '진화 사탕 · ' + g.treats + '</button>' +
      ((g.evoGold || 0) > 0 ? '<button type="button" class="cd-btn gold" id="cdGoldTreat">' + (UI.icon ? UI.icon('gold_candy') : '') + '황금 진화 사탕 · ' + g.evoGold + '</button>' : '') + '</div>';
  } else {
    det.innerHTML = '<div class="cd-hero locked"><img class="sil" src="' + url + '" alt="미발견 실루엣"><div class="cd-hero-info"><b>???</b><span class="cd-rar">아직 만나지 못한 친구</span><span class="cd-elem">' + def.role + ' · ' + el.ko + ' 속성</span></div></div>' +
      '<div class="cd-hint big">' + ICON.lock + ' 획득 힌트<br><b>' + esc(def.hint) + '</b></div>' +
      '<div class="cd-sub">' + (def.acquire.type === 'wild' ? '광장 밖을 걸어 다니며 찾아보세요! 간식을 주면 친구가 돼요.' : def.acquire.type === 'cup' ? '결투장에서 해당 컵을 우승하면 새 친구로 합류해요.' : def.acquire.type === 'dino' ? '설원 수호자(서리 골렘) · 던전 보스 보상 · 신비한 펫 알 · 희귀 스폰으로 만나요!' : '카페 매력도를 높이면 놀러 옵니다!') + '</div>';
  }
};
UI.codexClick = function(key){ UI.codexSel = key; UI.renderCodex(); try { window.GameAudio && window.GameAudio.click && window.GameAudio.click(); } catch (e) {} };

/* ------------------------------------------------------------------ 가방 모달 */
UI.openBag = function(){ UI.renderBag(); $('#bagModal').classList.add('open'); $('#bagModal').setAttribute('aria-hidden', 'false'); };
UI.closeBag = function(){ $('#bagModal').classList.remove('open'); $('#bagModal').setAttribute('aria-hidden', 'true'); };
UI.renderBag = function(){
  const g = D.game; const body = $('#bagBody'); if (!body) return;
  const partyHtml = g.party.map((uid, i) => { const e = D.petByUid(uid); if (!e) return ''; const d = D.PETS[e.key]; return '<div class="bag-pet on"><img src="' + W.portrait(e.key) + '"><b>' + esc(d.ko) + '</b><small>' + (i === 0 ? '대표' : '파티') + ' · Lv.' + e.lvl + '</small></div>'; }).join('');
  const restHtml = g.captured.filter(c => !g.party.includes(c.uid)).map(e => { const d = D.PETS[e.key]; return '<button type="button" class="bag-pet" data-bag-party="' + e.uid + '"><img src="' + W.portrait(e.key) + '"><b>' + esc(d.ko) + '</b><small>Lv.' + e.lvl + ' · 편성</small></button>'; }).join('') || '<div class="bag-empty">다른 친구들은 도감에서 파티에 넣을 수 있어요.</div>';
  const hg = W.heroGear ? W.heroGear() : null;
  /* v127: 장착 무기·갑옷 교체 즉시 스탯 변화(+N / -N) — 직전 가방 렌더 스냅샷과 비교 */
  let heroDeltaHtml = '';
  if (hg) {
    try {
      const st = W.equipState ? W.equipState() : null;
      const cur = st && st.stats ? { atk: Math.round(st.stats.atk || 0), hp: Math.round(st.stats.hp || 0), spd: Math.round((st.stats.spd || 0) * 100) / 100 }
        : { atk: Math.round(hg.atk || 0), hp: Math.round(hg.hpMax || 0), spd: Math.round((hg.spd || 0) * 100) / 100 };
      const snap = UI._bagHeroSnap;
      if (snap && (snap.atk !== cur.atk || snap.hp !== cur.hp || snap.spd !== cur.spd)) {
        const dtxt = UI.statDeltaText(UI.statDelta(snap, cur));
        if (dtxt) heroDeltaHtml = ' <em class="bag-hero-delta" style="font-style:normal;font-weight:800;font-size:11px;color:#0D7A70;background:#E6F5F3;border-radius:8px;padding:1px 6px;margin-left:4px;white-space:nowrap">' + esc(dtxt) + '</em>';
      }
      UI._bagHeroSnap = cur;
    } catch (e) {}
  }
  /* v70(#52749): 가방 맨 위 낡은 철검 녹색 선 SVG → 3D 무기 아이콘 + 원터치 최적 장착 버튼 */
  /* v132: 가방 모험가 헤더 무기 아이콘 — 장착 무기의 티어별 치비 아이콘 1:1 (D.equipIcon)로 통일.
     v131까지는 hg.icon 5키 매핑이라 신규 7클래스(성기사·닌자·마녀·흑기사·드루이드·사제)가 엉뚱한 무기를 보여 줬다. */
  const _hcls = (g.hero && g.hero.cls) || 'knight';
  const _weq = (hg && hg.equipWeapon) || (_hcls + '_w0');
  let wpn3d = D.equipIconSrc ? D.equipIconSrc(_weq) : ('assets/icons/chibi/128/' + (D.equipIcon ? D.equipIcon(_weq) : 'sword') + '.png?v=172');
  /* v124: 등급별 3D 무기 webp → 모험가 클래스 무기 치비 PNG 1종으로 통일 (그림체 100% 일치) */
  const heroHtml = hg ? '<div class="bag-sec"><h4>모험가 · 장비</h4><div class="bag-hero"><span class="bh-ico"><img class="bh-wpn-3d" src="' + wpn3d + '" alt="" draggable="false"></span><div class="bh-info"><b>' + hg.ko + ' <em>Lv.' + hg.gearLv + '</em></b><small>' + esc(hg.weapon) + ' · ATK <b>' + hg.atk + '</b>' + heroDeltaHtml + ' · 사거리 ' + hg.range + 'm</small></div><div class="bh-btns"><button type="button" class="v9-btn small solid" id="bagAutoEquipBtn">' + (UI.icon ? UI.icon('spark') : '') + '최적 장착</button><button type="button" class="v9-btn small" id="bagHeroBtn">' + (UI.icon ? UI.icon('swap') : '') + '변경</button></div></div></div>' : '';
  const a = g.arcade || {};
  body.innerHTML = heroHtml +
    '<div class="bag-sec"><h4>파티 (최대 3)</h4><div class="bag-party">' + partyHtml + '</div></div>' +
    '<div class="bag-sec"><h4>보유 친구 ' + g.captured.length + '마리</h4><div class="bag-pets">' + restHtml + '</div></div>' +
    '<div class="bag-sec"><h4>아이템</h4><div class="bag-items">' +
      '<div class="bag-item">' + (UI.icon ? UI.icon('snack') : ICON.snack) + '<b>간식</b><span>' + g.snacks + '</span></div>' +
      '<div class="bag-item">' + (UI.icon ? UI.icon('candy') : ICON.spark) + '<b>진화 사탕</b><span>' + g.treats + '</span></div>' +
      '<div class="bag-item">' + (UI.icon ? UI.icon('gold_candy') : ICON.spark) + '<b>황금 진화 사탕</b><span>' + (g.evoGold || 0) + '</span></div>' +
      D.DISH_ORDER.map(id => { const d = D.DISHES[id]; const dc = { golden: 'burger_gold', spicy: 'spicy_grill', moon: 'soup_bowl' }[id]; return '<div class="bag-item">' + (dc && UI.icon ? UI.icon(dc) : (W.assetThumb ? '<img class="bag-thumb" src="' + W.assetThumb('dish:' + id) + '" alt="">' : '<i class="bag-dot" style="background:' + d.hex + '"></i>')) + '<b>' + d.ko + '</b><span>' + (g.dishes[id] || 0) + '</span></div>'; }).join('') +
      '<div class="bag-item">' + (UI.icon ? UI.icon('ticket') : '') + '<b>뽑기권</b><span>' + (a.tickets || 0) + '</span></div>' +
      '<div class="bag-item">' + (UI.icon ? UI.icon('wave') : '') + '<b>버프 티켓</b><span>' + (a.buffTickets || 0) + '</span></div>' +
      '<div class="bag-item">' + (UI.icon ? UI.icon('aura') : '') + '<b>전설 오라 조각</b><span>' + (a.shards || 0) + '</span></div>' +
    '</div></div>' +
    '<div class="bag-sec"><h4>결투장 트로피</h4><div class="bag-trophies">' + D.CUPS.map(c => '<div class="bag-trophy cup-' + c.id + (g.trophies[c.id] ? ' on' : '') + '"><i class="bag-trophy-ico"><img src="assets/icons/chibi/128/trophy.png?v=172" alt="" draggable="false"></i><b>' + c.ko + '</b><small>' + (g.trophies[c.id] ? '우승 ' + (g.cupsWon[c.id] || 1) + '회' : '미획득') + '</small></div>').join('') + '</div></div>';
};

/* ------------------------------------------------------------------ 설정 모달 */
UI.openMenu = function(){ UI.renderMenu(); $('#menuModal').classList.add('open'); $('#menuModal').setAttribute('aria-hidden', 'false'); };
UI.closeMenu = function(){ $('#menuModal').classList.remove('open'); $('#menuModal').setAttribute('aria-hidden', 'true'); };
UI.renderMenu = function(){
  const g = D.game; const body = $('#menuBody'); if (!body) return;
  body.innerHTML =
    '<div class="opt-row"><span>소리</span><button type="button" id="optMute" class="mbtn">' + (g.settings.muted ? '소리 꺼짐 · 켜기' : '소리 켜짐 · 끄기') + '</button></div>' +
    '<div class="opt-row"><span>HUD 배치</span><button type="button" id="optHudReset" class="mbtn">HUD 기본 정렬</button></div>' +
    '<div class="opt-row"><span>조작 안내</span><div class="opt-guide">왼쪽 아래를 드래그해 걸어 다녀요. 가까이 가면 아래 버튼이 상황에 맞게 바뀌어요.<br>HUD(왼쪽 위·오른쪽 위)를 1초(1000ms) 길게 누르면 배치 편집 — 점선 박스를 화면 안 아무 곳이나 자유롭게 드래그할 수 있어요.</div></div>' +
    '<div class="opt-row"><span>세이브</span><div class="opt-sub">저장 키 <code>' + D.SAVE_KEY + '</code> · v' + D.VERSION + '</div></div>' +
    '<div class="opt-row"><span>처음부터 다시 시작</span><button type="button" id="optReset" class="mbtn danger">처음부터 다시 시작</button></div>';
};
UI.confirmResetOpen = function(){ $('#resetConfirm').classList.add('open'); };
UI.confirmResetClose = function(){ $('#resetConfirm').classList.remove('open'); };

/* ------------------------------------------------------------------ 결투장 UI */
UI.openLadder = function(){
  const g = D.game;
  const el = $('#cupList'); if (!el) return;
  const cnt = D.codexCount();
  el.innerHTML = D.CUPS.map(c => {
    const locked = !D.cupUnlocked(c.id); const won = !!g.trophies[c.id];
    const petKey = c.reward.pet;
    return '<div class="cup-card' + (locked ? ' locked' : '') + (won ? ' won' : '') + '" data-cup="' + c.id + '">' +
      '<div class="cup-left"><span class="cup-mode">' + c.mode + ':' + c.mode + '</span><b>' + c.ko + '</b><small>' + (locked ? '도감 ' + c.needCodex + '/' + D.PET_KEYS.length + ' 해금' : (won ? '우승 완료 · 재도전 가능' : (c.note || '도전 가능'))) + '</small>' +
      '<span class="cup-rivals">' + c.rival.map(r => '<i class="cr-pet"><img src="' + W.portrait(r.key) + '" alt=""><em>' + D.PETS[r.key].ko + ' Lv.' + r.lvl + '</em></i>').join('') + '</span></div>' +
      '<div class="cup-mid"><div class="cup-chips"><span class="ac-chip pet"><img src="' + W.portrait(petKey) + '" alt=""><b>' + D.PETS[petKey].ko + '</b></span><span class="ac-chip">' + UI.icon('coin') + c.reward.coins + '</span><span class="ac-chip">' + UI.icon('candy') + c.reward.treats + '</span></div><span class="cup-rival">' + UI.icon('users') + (c.trainer ? c.trainer.name : '조련사') + '</span></div>' +
      '<button type="button" class="cup-go" data-cup-go="' + c.id + '"' + (locked ? ' disabled' : '') + '>' + UI.icon(locked ? 'lock' : 'sword') + (locked ? '잠김' : '도전!') + '</button>' +
      '</div>';
  }).join('');
  const tp = $('#arenaTeamPreview'); if (tp) tp.innerHTML = (g.party || []).map(uid => { const e = D.petByUid(uid); if (!e) return ''; return '<div class="atp-pet"><img src="' + W.portrait(e.key) + '"><b>' + esc(D.PETS[e.key].ko) + '</b><small>Lv.' + e.lvl + ' · 체력 ' + D.petMaxHp(e) + ' · 공격 ' + D.petAtk(e) + '</small></div>'; }).join('') || '<div class="bag-empty">파티에 펫이 없어요!</div>';
  const lsh = $('#arenaLadderStreak'); if (lsh) { const stl = g.streak || 0; lsh.textContent = stl > 0 ? ('현재 연승 ×' + stl + ' · 다음 승리 코인 ×' + Math.min(3, stl + 1)) : '연승을 쌓으면 코인과 희귀 친구 확률이 올라요!'; lsh.classList.toggle('hot', stl >= 2); }
  $('#arenaLadder').classList.add('show');
  $('#arenaBattle').classList.remove('show');
  $('#arenaResult').classList.remove('show');
  $('#arenaUI').classList.remove('result', 'battle'); $('#arenaUI').classList.add('show', 'ladder'); $('#arenaUI').setAttribute('aria-hidden', 'false');
};
UI.closeArenaUI = function(){ try { UI._arenaResWait = false; clearTimeout(UI._arenaResTimer); if (W.arena) { W.arena.resultShown = false; W.arena.winLift = 0; W.arena.winSeq = null; } } catch (e) {} $('#arenaUI').classList.remove('show', 'ladder', 'battle', 'result'); $('#arenaUI').setAttribute('aria-hidden', 'true'); };
UI.showArenaBattle = function(){
  /* v163: 새 판 — 승리 연출 상태·대기 타이머 초기화 */
  try { clearTimeout(UI._arenaResTimer); UI._arenaResWait = false; if (W.arena) { W.arena.resultShown = false; W.arena.winLift = 0; } } catch (e) {}
  $('#arenaUI').classList.add('show'); $('#arenaUI').setAttribute('aria-hidden', 'false');
  $('#arenaUI').classList.remove('ladder', 'result'); $('#arenaUI').classList.add('battle');
  $('#arenaLadder').classList.remove('show'); $('#arenaBattle').classList.add('show'); $('#arenaResult').classList.remove('show');
  const cup = W.arena.cup;
  const tr = $('#arenaTrainer');
  if (tr && cup && cup.trainer) tr.innerHTML = '<span class="at-who">' + esc(cup.trainer.name) + '</span><span class="at-line">“' + esc(cup.trainer.line) + '”</span>';
  UI.renderArenaBattle(true);
};
UI.renderArenaBattle = function(full){
  const Ar = W.arena; const cup = Ar.cup; if (!cup) return;
  const rd = $('#arenaRound'); if (rd) rd.textContent = 'ROUND ' + Ar.round + ' · ' + cup.ko + (Ar.mode === 3 ? ' · 3:3' : ' · 1:1');
  const mk = (f, idx) => {
    const url = W.portrait(f.key); const pct = Math.max(0, Math.round(f.hp / f.maxHp * 100));
    const el2 = D.ELEM[D.PETS[f.key].elem] || D.ELEM.leaf;
    const pl2 = f.side === 'p' ? D.leader() : (Ar.cup && Ar.cup.rival[0]);
    const adv = f.side === 'e' && Ar.playerFighter ? D.elemHint(Ar.playerFighter.elem, D.PETS[f.key].elem) : '';
    return '<div class="af-card' + (f.ko ? ' ko' : '') + (f.focus ? ' focus' : '') + (f.isPlayer ? ' player' : '') + '" data-fidx="' + idx + '">' +
      '<img src="' + url + '" alt="' + esc(f.name) + '">' +
      '<div class="af-info"><div class="af-top"><b>' + esc(f.name) + '</b><small class="af-el" style="color:' + el2.hex + '">' + el2.ko + (adv && adv !== '보통' ? ' · ' + adv : '') + '</small></div>' +
      '<div class="af-hp"><i class="af-hp-fill" data-side="' + f.side + '" data-fidx="' + idx + '" style="width:' + pct + '%"></i></div>' +
      '</div></div>';
  };
  const pList = Ar.fighters.filter(f => f.side === 'p'); const eList = Ar.fighters.filter(f => f.side === 'e');
  const pEl = $('#arenaTeamP'); const eEl = $('#arenaTeamE');
  if (full) { if (pEl) pEl.innerHTML = pList.map(f => mk(f, Ar.fighters.indexOf(f))).join(''); if (eEl) eEl.innerHTML = eList.map(f => mk(f, Ar.fighters.indexOf(f))).join(''); }
  // 매 프레임: HP 바 갱신
  Ar.fighters.forEach((f, idx) => {
    const bar = document.querySelector('.af-hp-fill[data-fidx="' + idx + '"]'); if (bar) bar.style.width = Math.max(0, Math.round(f.hp / f.maxHp * 100)) + '%';
    const card = document.querySelector('.af-card[data-fidx="' + idx + '"]'); if (card) card.classList.toggle('ko', f.ko);
  });
  const stEl = $('#arenaStreak'); if (stEl) { const st = D.game.streak || 0; const m = Math.min(3, Math.max(1, st + 1)); stEl.textContent = st > 0 ? ('연승 ×' + st + ' → 승리 시 ×' + m) : '연승 도전 ×1'; stEl.classList.toggle('hot', st >= 2); }
  const rb = $('#arenaRushCd'); if (rb) { const att = Ar.fighters.find(f => f.side === 'p' && !f.ko); const sig = att ? D.signatureOf(att.ent) : null; rb.textContent = Ar.rushCd > 0 ? Ar.rushCd.toFixed(1) + 's' : (sig && sig.unlocked ? sig.name + '!' : '준비!'); }
  /* v119: 간식·교체 = 본게임 세로 퀵슬롯(아이콘 + 우하단 ×N 배지)과 1:1 — 글자 알약 제거 */
  const hc = $('#arenaHealCnt'); if (hc) hc.textContent = '×' + Ar.heals;
  const sb = $('#arenaSwapCnt'); if (sb) sb.textContent = Ar.bench.length ? Ar.bench.length + ' 대기' : (Ar.mode === 3 ? '없음' : '없음');
  const bR = $('#arenaRush'); if (bR) { bR.disabled = Ar.rushCd > 0 || Ar.state !== 'fight'; bR.classList.toggle('ready', Ar.rushCd <= 0 && Ar.state === 'fight'); }
  const bH = $('#arenaHeal'); if (bH) { bH.disabled = Ar.heals <= 0 || Ar.state !== 'fight'; }
  const bS = $('#arenaSwap'); if (bS) { bS.disabled = Ar.swapCd > 0 || Ar.state !== 'fight' || !Ar.bench.length; const hint = $('#arenaSwapHint'); if (hint) { let adv = false; if (Ar.bench.length && Ar.fighters.some(f => f.side === 'e' && !f.ko)) { const foes = Ar.fighters.filter(f => f.side === 'e' && !f.ko); adv = Ar.bench.map(D.petByUid).filter(Boolean).some(e => foes.some(fo => D.elemVs(D.PETS[e.key].elem, D.PETS[fo.key].elem) > 1.05)); } hint.textContent = '×' + Ar.bench.length; /* v119: 수량 배지 ×N — 유리 여부는 배지 색(adv)으로만 */ hint.classList.toggle('adv', adv); } }
};
/* v163(#44259): 승리 연출(줌·점프/빙글·3D 폭죽·팡파르) 1.4초 — petland-world.js ARENA_WIN_SEQ_DUR(1.4s) 와 1:1 */
UI.ARENA_WIN_SEQ_MS = 1400;
/* v167 F3: 저프레임(dt 0.05 클램프)에서 1.4초 게임-시간 연출이 벽시계 setTimeout(1400ms) 모달에 잘리던 문제 —
   winSeq.t >= dur 완료를 40ms 폴링으로 기다리고, 안전 최대 2800ms(벽시계)에만 강제로 연다. */
UI.ARENA_WIN_SAFE_MS = 2800;
UI.ARENA_WIN_POLL_MS = 40;
/* v163(#44259): 결과 카드 «새 친구 합류!» 썸네일 — 이름과 1:1 인 종 아트.
   원인: 여우(fox)의 3D 모델이 v121 몬스터 매핑에서 날개 몹(flying/alpaking)으로 바뀌어 W.portrait('fox') 가
   «여우» 옆에 날개 몹을 그렸다 → 도감·카페 VIP 가 쓰는 진짜 여우 아트(apple_fox)를 썸네일로 쓴다. 없으면 3D 포트레이트. */
UI.PET_JOIN_ART = { fox: 'assets/artpack/suika/apple_fox.webp?v=172' };
UI.petJoinArt = function(key){ return (key && UI.PET_JOIN_ART[key]) || ''; };
UI.showArenaResult = function(res, st, _now){
  const Ar = W.arena; const cup = D.CUP_BY_ID[res.cup];
  const el = $('#arenaResult'); if (!el) return;
  /* v9.8-C: '승리! / VICTORY' 풀스크린 연출이 보이는 동안만 기다렸다가 결과 카드를 띄워 3줄 겹침을 원천 차단.
     v163(#44259): 승리는 승리 연출 시퀀스(1.4초)가 끝난 뒤에 카드 — 패배는 기존 1050ms 유지 */
  const vfx = ($('#arenaVictoryFx') && $('#arenaVictoryFx').classList.contains('on')) ? $('#arenaVictoryFx') : (($('#arenaDefeatFx') && $('#arenaDefeatFx').classList.contains('on')) ? $('#arenaDefeatFx') : null);
  const waitMs = (res && res.win) ? UI.ARENA_WIN_SEQ_MS : 1050;
  if (!_now && (vfx || (res && res.win)) && !UI._arenaResWait) {
    UI._arenaResWait = true; clearTimeout(UI._arenaResTimer);
    if (res && res.win) {
      /* v167 F3: 벽시계 1400ms 고정 대신 winSeq 진행도(t >= dur) 완료에 맞춰 결과 카드를 연다.
         저프레임에서 게임 시간(dt 클램프)이 느려도 2단 점프·폭죽 4회 연출을 끝까지 본 뒤 모달 → 중도 이탈(idle)이면 취소. */
      const t0 = Date.now();
      const waitWinSeq = () => {
        try {
          const A2 = W.arena;
          if (A2 && A2.state === 'idle') { UI._arenaResWait = false; UI._arenaResTimer = null; return; }
          const sq = A2 && A2.winSeq;
          if (A2 && A2.state === 'win' && sq && sq.dur) {
            const tt = +sq.t || 0, dur = +sq.dur || 1.4;
            if (tt < dur - 0.001 && Date.now() - t0 < (UI.ARENA_WIN_SAFE_MS || 2800)) {
              UI._arenaResTimer = setTimeout(waitWinSeq, UI.ARENA_WIN_POLL_MS || 40);
              return;
            }
          }
        } catch (e) {}
        UI._arenaResWait = false; UI._arenaResTimer = null;
        try { UI.showArenaResult(res, st, true); } catch (e) {}
      };
      UI._arenaResTimer = setTimeout(waitWinSeq, waitMs);
      return;
    }
    UI._arenaResTimer = setTimeout(() => { UI._arenaResWait = false; try { UI.showArenaResult(res, st, true); } catch (e) {} }, waitMs);
    return;
  }
  const ic = UI.icon || (() => '');
  /* v87: 결투장 결과 모달 — 선 SVG 아이콘 → 3D 글로시 WebP/PNG 일관 통일 */
  const I3 = { coin: 'assets/icons/chibi/128/coin.png', candy: 'assets/icons/chibi/128/evo_candy.png', bolt: 'assets/icons/chibi/128/lightning_rod.png', target: 'assets/artpack/milestones/compass.webp', spark: 'assets/artpack/suika/star.webp', sword: 'assets/icons/chibi/128/sword.png', trophy: 'assets/icons/chibi/128/trophy.png', replay: 'assets/artpack/boosters-b/reverse.webp', home: 'assets/artpack/milestones/portal.webp' };
  const chip = (name, txt) => '<span class="chip ' + name + '"><img class="chip-ic-img" src="' + (I3[name] || I3.spark) + '?v=87" alt="" draggable="false">' + esc(txt) + '</span>';
  const fighters = (res.fighters || (st && st.fighters) || []);
  const hpRows = fighters.filter(f => f.side === 'p').map(f => '<div class="res-hp"><img src="' + W.portrait(f.key) + '" alt=""><div class="rh-bar"><i style="width:' + Math.max(0, Math.round(f.hp / f.maxHp * 100)) + '%"></i></div><small>' + Math.round(f.hp) + '/' + f.maxHp + '</small></div>').join('');
  let inner = '';
  if (res.win) {
    const petKey = res.petKey || (cup && cup.reward.pet);
    /* v163(#44259): 썸네일은 이름과 1:1 인 종 아트 우선(여우 = apple_fox) → 없으면 3D 포트레이트 */
    const joinImg = (k) => UI.petJoinArt(k) || W.portrait(k);
    const petHtml = petKey ? '<div class="res-pet"><img src="' + joinImg(petKey) + '" alt="' + esc(D.PETS[petKey].ko) + '"><b>' + D.PETS[petKey].ko + '</b><small>' + (res.dupPet ? '이미 도감에 있음 · 사탕 +1' : (res.first ? '새 친구 합류!' : '다시 만난 친구')) + '</small></div>' : '';
    const bonusHtml = res.bonusPet ? '<div class="res-pet bonus"><img src="' + joinImg(res.bonusPet) + '" alt="' + esc(D.PETS[res.bonusPet].ko) + '"><b>' + D.PETS[res.bonusPet].ko + '</b><small>연승 희귀 보너스!</small></div>' : '';
    inner = '<div class="res-emblem"><i class="res-halo"></i><img class="res-emblem-img" src="' + I3.trophy + '?v=87" alt="" draggable="false"></div>' +
      '<span class="res-kicker">' + cup.ko + ' 우승!' + (res.streakMult > 1 ? ' · <em>연승 ×' + res.streakMult + '</em>' : '') + (res.cup === 'master' ? ' · <em>보스 격파!</em>' : '') + '</span>' +
      '<h3 class="res-title">' + (res.first ? '트로피 획득!' : '재도전 승리!') + '</h3>' +
      '<div class="res-chips">' + chip('coin', '+' + res.coins) + chip('candy', '+' + res.treats) + (res.perfectCount ? chip('bolt', 'PERFECT ×' + res.perfectCount) : '') + chip('target', '희귀 ' + Math.round((res.rareOdds || 0.1) * 100) + '% · 다음 ×' + Math.min(3, (res.streak || 1) + 1)) + '</div>' +
      (petHtml || bonusHtml ? '<div class="res-pets">' + petHtml + bonusHtml + '</div>' : '') +
      (hpRows ? '<div class="res-hps">' + hpRows + '</div>' : '') +
      '<div class="res-btns"><button type="button" class="v9-btn solid" id="arenaAgain">한 번 더</button><button type="button" class="v9-btn" id="arenaBack">광장으로</button></div>';
  } else {
    inner = '<div class="res-emblem lose"><i class="res-halo"></i><img class="res-emblem-img" src="assets/artpack/boosters-a/revival_feather.webp?v=87" alt="" draggable="false"></div>' +
      '<span class="res-kicker">' + cup.ko + '</span><h3 class="res-title">아쉬워요!</h3>' +
      '<div class="res-chips">' + (res.streakBroken ? chip('spark', '연승 ' + res.hadStreak + ' 끊김') : '') + (res.perfectCount ? chip('bolt', 'PERFECT ×' + res.perfectCount) : '') + chip('target', '회피 ' + (res.dashCount || 0) + '회') + '</div>' +
      (hpRows ? '<div class="res-hps">' + hpRows + '</div>' : '') +
      '<p class="res-sub">요리를 먹여 레벨을 올리고, 텔레그래프에 응원 돌진으로 완벽 반격해 보세요!</p>' +
      '<div class="res-btns"><button type="button" class="v9-btn solid" id="arenaAgain">다시 도전</button><button type="button" class="v9-btn" id="arenaBack">광장으로</button></div>';
  }
  el.innerHTML = '<div class="res-card ' + (res.win ? 'win' : 'lose') + '">' + inner + '</div>';
  el.classList.add('show'); el.setAttribute('aria-hidden', 'false');
  const au = $('#arenaUI'); if (au) au.classList.add('result');
  /* v163(#44259): 결과 카드가 뜬 순간 — 카메라가 승리 펫을 카드 위 여백으로 밀어 올린다(petland-world.js updateArena) */
  try { if (Ar) Ar.resultShown = true; } catch (e) {}
};

/* 진화 연출: 번쩍 플래시 + 몸집 점프 */
UI.evoFlash = function(){
  const el = $('#evoFlash'); if (!el) return;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  setTimeout(() => el.classList.remove('on'), 620);
};

/* ------------------------------------------------------------------ 카페 UI */
UI.cafeTarget = null;
UI.enterCafeUI = function(){
  const g = D.game; if (!UI.cafeTarget || !D.petByUid(UI.cafeTarget)) UI.cafeTarget = g.party[0] || (g.captured[0] && g.captured[0].uid);
  UI.renderFurnBar(); UI.updateCafeHud();
  $('#cafeUI').classList.add('show'); $('#cafeUI').setAttribute('aria-hidden', 'false');
};
UI.exitCafeUI = function(){ $('#cafeUI').classList.remove('show'); $('#cafeUI').setAttribute('aria-hidden', 'true'); };
UI.updateCafeHud = function(){
  const g = D.game;
  const c = $('#cafeCharm'); if (c) c.textContent = D.charm();
  const v = $('#cafeVisitors'); if (v) v.textContent = W.cafe.visitors ? W.cafe.visitors.length : 0;
  const t = $('#cafeTips'); if (t) t.textContent = g.tipsCollected || 0;
  const nxt = D.MILESTONES.filter(m => m.at > D.codexCount())[0];
  // 매력도 다음 돌파 표시
  const nx = [25, 50, 80].find(x => D.charm() < x);
  const nEl = $('#cafeNext'); if (nEl) nEl.textContent = nx ? ('다음 손님 ' + nx + ' · 팁 ' + (5.4 / (1 + D.charm() / 50)).toFixed(1) + '초마다') : '모든 손님이 놀러 와요!';
  // 요리 대상
  const ent = D.petByUid(UI.cafeTarget) || D.leader();
  if (!ent) { const img = $('#feedPortrait'); if (img) img.src = UI.PLACEHOLDER_PORTRAIT; const nm = $('#feedName'); if (nm) nm.textContent = '친구 없음'; }
  if (ent) {
    const img = $('#feedPortrait'); if (img) img.src = W.portrait(ent.key);
    const nm = $('#feedName'); if (nm) nm.textContent = D.PETS[ent.key].ko + ' Lv.' + ent.lvl;
    const au = $('#feedAura'); if (au) { au.textContent = D.AURA[ent.aura || 'none'].ko; au.style.color = D.AURA[ent.aura || 'none'].hex; }
  }
  D.DISH_ORDER.forEach(id => {
    const b = document.querySelector('[data-dish-btn="' + id + '"]'); if (!b) return;
    const cnt = g.dishes[id] || 0; const small = b.querySelector('small'); if (small) small.textContent = '보유 ' + cnt;
    b.disabled = cnt <= 0;
  });
};
UI.renderFurnBar = function(){
  const bar = $('#furnBar'); if (!bar) return;
  const g = D.game;
  bar.innerHTML = D.FURNITURE.map(f => {
    const owned = g.furniture[f.id]; const n = owned ? owned.n : 0; const lv = owned ? owned.lv : 1;
    const locked = D.furnLocked(f.id); const act = D.furnNextAction(f.id);
    let costTxt = '—', state = '놓기';
    if (locked) { costTxt = '도감 ' + f.lockedCodex + '/' + D.PET_KEYS.length; state = '잠김'; }
    else if (act === 'place') { costTxt = (n ? Math.round(f.cost * (1 + 0.25 * n)) : f.cost) + ' 코인'; state = n ? '추가 배치' : '놓기'; }
    else if (act === 'upgrade') { costTxt = Math.round(f.cost * 1.4 * lv) + ' 코인'; state = '업그레이드 Lv.' + lv + '→' + (lv + 1); }
    else { costTxt = '최대'; state = '완성 Lv.' + lv; }
    return '<button type="button" class="furn-item' + (locked ? ' locked' : '') + (act ? '' : ' maxed') + '" data-furn="' + f.id + '">' +
      '<span class="fi-top"><b>' + esc(f.ko) + '</b><i>+' + f.charm + '</i></span>' +
      '<span class="fi-sub">' + (n ? '보유 ' + n + '/' + f.max + ' · Lv.' + lv : '미보유') + '</span>' +
      '<span class="fi-cost">' + state + ' · ' + costTxt + '</span></button>';
  }).join('');
};
UI.cafeClickFurn = function(id){
  const r = D.placeFurniture(id);
  if (!r.ok) {
    if (r.reason === 'coins') UI.toast('코인이 부족해요! (필요 ' + r.cost + ')', 'warn');
    else if (r.reason === 'locked') { const _f = D.FURN_BY_ID[id]; UI.toast('도감 ' + ((_f && _f.lockedCodex) || 6) + '/' + D.PET_KEYS.length + '를 모으면 해금돼요!', 'warn'); }
    else UI.toast('더 이상 놓을 수 없어요.', 'warn');
    return r;
  }
  W.rebuildCafeFurniture(r.id);
  try { window.GameAudio && window.GameAudio.craft && window.GameAudio.craft(); } catch (e) {}
  const grants = D.checkCharmGrants();
  UI.renderFurnBar(); UI.updateCafeHud(); UI.refreshHud();
  // 손님 수 변하면 다시 구성
  W.spawnCafePets();
  UI.toast((r.action === 'place' ? '가구를 놓았어요! ' : '가구 업그레이드! ') + '매력도 ' + r.charm, 'good');
  grants.forEach(e => { if (e && !e.dup) { UI.toast('매력도 보상! 「' + D.PETS[e.key].ko + '」가 놀러 왔어요!', 'good'); UI.poke({ key: e.key, title: '새 친구 방문!', text: D.PETS[e.key].ko + '가 카페 냄새를 맡고 찾아왔어요! 이제 도감과 파티에서 만날 수 있어요.' }); } });
  return r;
};
UI.feedClick = function(dishId){
  const uid = UI.cafeTarget || (D.leader() && D.leader().uid);
  if (!uid || !D.petByUid(uid)) { UI.toast('먼저 광장에서 첫 친구를 만들어요!', 'warn'); return { ok: false }; }
  const r = W.cafeFeed(uid, dishId);
  if (!r.ok) { UI.toast(r.reason === 'empty' ? '요리가 다 떨어졌어요! 결투장 보상으로 모아 보세요.' : '지금은 먹일 수 없어요.', 'warn'); return r; }
  const dish = D.DISHES[dishId]; const ent = D.petByUid(uid);
  const evo = r.evo || {};
  try { window.GameAudio && window.GameAudio.harvest && window.GameAudio.harvest(); } catch (e) {}
  const evolvedNow = !!(r.evolved || evo.lvTierUp || evo.moveUnlocked);
  if (r.evolved) UI.toast('진화! ' + D.PETS[ent.key].ko + '에게 ' + D.AURA[r.aura].ko + '가 피어났어요!', 'good');
  else if (evo.lvTierUp) UI.toast('진화! ' + D.PETS[ent.key].ko + ' Lv.' + r.lvl + ' · 몸집과 기운이 커졌어요!', 'good');
  else UI.toast(dish.ko + ' 냠냠! XP +' + dish.xp + (r.ups ? ' · Lv.' + r.lvl + ' 달성!' : ''), 'good');
  if (evo.moveUnlocked) setTimeout(() => UI.toast('필살기 해금! 「' + evo.moveName + '」 — 결투장 응원 돌진이 강화돼요!', 'good'), 700);
  if (evolvedNow) {
    UI.evoFlash();
    try { window.GameAudio && window.GameAudio.forgeSuccess && window.GameAudio.forgeSuccess(); } catch (e) {}
    const cp = W.cafe.pets.find(x => x.uid === uid);
    if (cp) { cp.evoT = 1.4; cp.evoScale = 1.6; cp.flipT = 0.95; cp.flipY = 0; cp.auraPulse = 1.6; }
    if (W.cafe.fx) { W.cafe.fx.ring(cp ? cp.x : 0, cp ? cp.z : 0, { color: D.AURA[ent.aura || 'none'].color, r0: 0.3, r1: 3.0, life: 0.7 }); }
    if (D.advanceStory('cafe')) D.pendingPoke = { key: ent.key, title: '팡팡 펫 월드 모험 완성!', text: '첫 친구 · 첫 결투 · 내 카페 꾸미기까지 해냈어요! 이제 도감 ' + D.PET_KEYS.length + '/' + D.PET_KEYS.length + '와 연승 기록에 도전해 봐요!' };
  }
  UI.updateCafeHud(); UI.refreshHud();
  return r;
};
UI.cafeCycleTarget = function(){
  const g = D.game; const ids = g.captured.map(c => c.uid); if (!ids.length) return;
  const i = ids.indexOf(UI.cafeTarget); UI.cafeTarget = ids[(i + 1) % ids.length]; UI.updateCafeHud();
};

/* ------------------------------------------------------------------ HUD 드래그 편집 (길게 누르기) */
const HUD_EDIT = UI.hudEdit = { active: false, drag: null, press: null };
UI.ori = function(){ return window.innerHeight >= window.innerWidth ? 'portrait' : 'landscape'; };
UI.applyHudLayout = function(){
  const g = D.game; const lay = (g.hudLayout && g.hudLayout[UI.ori()]) || {};
  $$('.hud-drag').forEach(el => {
    const k = el.getAttribute('data-hud'); const o = lay[k] || { dx: 0, dy: 0 };
    el.style.transform = (o.dx || o.dy) ? 'translate(' + o.dx + 'px,' + o.dy + 'px)' : '';
  });
};
UI.saveHudLayout = function(k, dx, dy){
  const g = D.game; const o = UI.ori();
  if (!g.hudLayout[o]) g.hudLayout[o] = {};
  if (!dx && !dy) delete g.hudLayout[o][k]; else g.hudLayout[o][k] = { dx: Math.round(dx), dy: Math.round(dy) };
  D.save();
};
UI.resetHudLayout = function(){
  const g = D.game; g.hudLayout[UI.ori()] = {}; D.save();
  $$('.hud-drag').forEach(el => { el.style.transform = ''; });
  UI.toast('HUD를 기본 위치로 정리했어요.', 'good');
};
UI.enterHudEdit = function(){ HUD_EDIT.active = true; document.body.classList.add('hud-edit'); };
UI.exitHudEdit = function(){ HUD_EDIT.active = false; document.body.classList.remove('hud-edit'); HUD_EDIT.drag = null; HUD_EDIT.press = null; };
UI.initHudDrag = function(){
  $$('.hud-drag').forEach(el => {
    const key = el.getAttribute('data-hud');
    el.addEventListener('pointerdown', (e) => {
      if (!document.body.classList.contains('mode-field')) return;
      const start = { x: e.clientX, y: e.clientY };
      const rect = el.getBoundingClientRect();
      const o = ((D.game.hudLayout[UI.ori()] || {})[key]) || { dx: 0, dy: 0 };
      HUD_EDIT.press = setTimeout(() => {
        HUD_EDIT.press = null; UI.enterHudEdit();
        try { const t0 = el.style.transform; el.style.transform = ''; const r0 = el.getBoundingClientRect(); el.style.transform = t0; el._hudBase = { left: r0.left, top: r0.top, right: r0.right, bottom: r0.bottom }; } catch (er) {}
        try { if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate(10); } catch (er) {}
        HUD_EDIT.drag = { key, el, sx: e.clientX, sy: e.clientY, ox: o.dx || 0, oy: o.dy || 0, moved: false, pid: e.pointerId };
        try { el.setPointerCapture(e.pointerId); } catch (er) {}
        el.classList.add('dragging');
      }, 1000);
      const cancel = (ev) => {
        if (ev && ev.pointerId !== e.pointerId) return;
        if (HUD_EDIT.press) { clearTimeout(HUD_EDIT.press); HUD_EDIT.press = null; }
        if (HUD_EDIT.drag && HUD_EDIT.drag.el === el) {
          el.classList.remove('dragging');
          UI.saveHudLayout(key, HUD_EDIT.drag.nx || 0, HUD_EDIT.drag.ny || 0);
          HUD_EDIT.drag = null;
        }
      };
      const move = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        if (HUD_EDIT.press && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 10) { clearTimeout(HUD_EDIT.press); HUD_EDIT.press = null; }
        if (HUD_EDIT.drag && HUD_EDIT.drag.el === el) {
          let dx = HUD_EDIT.drag.ox + (ev.clientX - HUD_EDIT.drag.sx), dy = HUD_EDIT.drag.oy + (ev.clientY - HUD_EDIT.drag.sy);
          const hb = el._hudBase; if (hb) { const Wd = window.innerWidth, Hd = window.innerHeight; dx = Math.max(6 - hb.left, Math.min(Wd - 6 - hb.right, dx)); dy = Math.max(6 - hb.top, Math.min(Hd - 6 - hb.bottom, dy)); }
          HUD_EDIT.drag.nx = dx; HUD_EDIT.drag.ny = dy; HUD_EDIT.drag.moved = true;
          el.style.transform = 'translate(' + Math.round(dx) + 'px,' + Math.round(dy) + 'px)';
          ev.preventDefault();
        }
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', cancel, { once: true });
      window.addEventListener('pointercancel', cancel, { once: true });
    });
  });
  // 편집 모드에서 버튼 클릭 차단
  document.addEventListener('click', (e) => { if (HUD_EDIT.active && !(e.target && e.target.closest && e.target.closest('#hudEditBar'))) { e.stopPropagation(); e.preventDefault(); } }, true);
};

})(window.CPL);
