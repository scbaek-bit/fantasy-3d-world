/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v9.7 — 라이브 클로즈업 타이틀 (펫 10+마리가 넓찍한 3열 무대에서 간격 있게 + 로고를 가리지 않는 배틀 말풍선 + FX.boom 퍼프) */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI, V96 = D.V96;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const BANTER = ['내 간식!!', '덤벼!', '오늘도 대박!', '나 먼저 출발!', '주인 언제 눌러?', '꺄아 신난다!', '한 판 붙자!', '이리 와 봐!', '내가 최고야!'];
let bT = 0.35, fxT = 1.2, bi = 0, formed = false, formKey = '';
const _v = () => (window.THREE ? (W._v97 || (W._v97 = new window.THREE.Vector3())) : null);
function screenOf(T, x, y, z){
  const v = _v(); if (!v || !T || !T.cam) return null;
  v.set(x, y, z).project(T.cam);
  return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight, z: v.z };
}
function liveBubbles(){ return (UI._bubbles || []).filter(b => b && b.el && document.body.contains(b.el) && b.t < b.dur - 0.1); }
function canBubbleAt(T, x, y, z){
  const p = screenOf(T, x, y, z); if (!p || p.z >= 1) return false;
  const Wd = window.innerWidth, Hd = window.innerHeight;
  if (p.x < 46 || p.x > Wd - 46) return false;
  if (p.y < Hd * 0.315) return false; // 로고(상단 27%)를 절대 가리지 않는다
  const live = liveBubbles(); if (live.length >= 3) return false;
  for (const b of live) { const q = screenOf(T, b.x, b.y, b.z); if (q && Math.hypot(q.x - p.x, q.y - p.y) < 86) return false; }
  for (const e of (UI._emotes || [])) { if (!e || e.t > e.dur - 0.1) continue; const q = screenOf(T, e.x, e.y, e.z); if (q && Math.abs(q.x - p.x) < 54 && Math.abs(q.y - p.y) < 70) return false; }
  return true;
}
/* 3열 무대 배치: 넓게 펼쳐 겹침 0 · 카메라 쪽/대각선으로 장난스럽게 */
function applyFormation(T){
  const asp = window.innerWidth / window.innerHeight;
  const key = Math.round(asp * 100) + 'x' + T.pets.length; if (formKey === key) return; formKey = key;
  const n = T.pets.length; if (!n) return;
  const big = [], small = [];
  T.pets.forEach((p, i) => ((p.pet && p.pet.height >= 0.70) || i < 5 ? big : small).push(p));
  const land = asp > 1.15;
  const kx = land ? clamp(asp / 0.62, 1.15, 2.4) : 1;
  const rows = [
    { arr: big, z: 0.95, spread: land ? 0.80 : 0.77 },
    { arr: small.slice(4), z: 1.64, spread: land ? 0.82 : 0.81 },
    { arr: small.slice(0, 4), z: 2.36, spread: land ? 0.88 : 0.87 }
  ];
  const total = big.length + small.length;
  if (total <= 11) { rows[1].arr = small.slice(2, 6); rows[2].arr = small.slice(0, 2); rows[0].arr = big.concat(small.slice(6)); }
  rows.forEach((r, ri) => {
    r.n = r.arr.length;
    r.arr.forEach((p, j) => {
      const c = j - (r.n - 1) / 2;
      p.x = c * r.spread * kx; p.z = r.z;
      p.rx = 0.05 + (j % 2) * 0.04; p.rz = 0.05;
      p.hop = 0.12 + (j % 3) * 0.03;
      p.ry = (j % 2 ? 0.34 : -0.34) + (ri === 1 ? 0.04 : 0);
      p.spar = false;
    });
  });
  try { (UI._bubbles || []).forEach(b => { try { b.el.remove(); } catch (e) {} }); if (UI._bubbles) UI._bubbles.length = 0; } catch (e) {}
  formed = true;
}
/* 말풍선/이모트 스마트 가드 (로고 가림·겹침 방지) */
const _tb = W.titleBubble;
W.titleBubble = function(text, x, y, z){
  try { const T = W.title; if (!T || !T.cam) return; if (!canBubbleAt(T, x, y, z)) return; } catch (e) {}
  if (typeof _tb === 'function') { try { return _tb.apply(W, arguments); } catch (e) {} }
};
const _te = W.titleEmote;
W.titleEmote = function(kind, x, y, z){
  try {
    const T = W.title; if (!T || !T.cam) return; const p = screenOf(T, x, y, z); if (!p || p.z >= 1 || p.y < window.innerHeight * 0.30) return;
    for (const b of liveBubbles()) { const q = screenOf(T, b.x, b.y, b.z); if (q && Math.abs(q.x - p.x) < 56 && q.y - p.y > 0 && q.y - p.y < 82) return; }
  } catch (e) {}
  if (typeof _te === 'function') { try { return _te.apply(W, arguments); } catch (e) {} }
};
/* 잠깐 졸던 펫도 무대에서는 항상 신나게 */
const _updateTitle = W.updateTitle;
W.updateTitle = function(dt){
  _updateTitle.apply(this, arguments);
  try {
    const T = W.title; if (!T || !T.cam || !T.scene) return;
    if (D.app.mode !== 'title' || (V96.cut && V96.cut.active)) return;
    if (!formed || formKey !== (Math.round(window.innerWidth / window.innerHeight * 100) + 'x' + T.pets.length)) applyFormation(T);
    const t = T.t; const asp = window.innerWidth / window.innerHeight; const land = asp > 1.15;
    T.cam.fov = land ? 40 : 46; T.cam.aspect = asp; T.cam.updateProjectionMatrix();
    if (land) { T.cam.position.set(Math.sin(t * 0.5) * 0.22, 3.22 + Math.sin(t * 0.9) * 0.06, 6.85 + Math.cos(t * 0.4) * 0.12); T.cam.lookAt(0.02 + Math.sin(t * 0.3) * 0.06, 0.62, 1.62); }
    else { T.cam.position.set(Math.sin(t * 0.45) * 0.16, 6.35 + Math.sin(t * 0.9) * 0.05, 10.6 + Math.cos(t * 0.4) * 0.10); T.cam.lookAt(0, 0.95, 1.60); }
    // 배틀 밴트 말풍선 (읽기 좋게 · 로고/서로 겹침 0)
    bT -= dt;
    if (bT <= 0 && T.pets && T.pets.length) {
      bT = 1.35 + Math.random() * 0.65;
      if (liveBubbles().length < 3) {
        for (let k = 0; k < 6; k++) {
          const p = T.pets[(Math.random() * T.pets.length) | 0]; const gp = p.pet.group.position;
          const bx = gp.x + (Math.random() < 0.5 ? -0.10 : 0.10), by = (p.pet.height || 0.7) + 0.34, bz = gp.z;
          if (canBubbleAt(T, bx, by, bz)) {
            try { W.titleBubble(BANTER[bi++ % BANTER.length], bx, by, bz); } catch (e) {}
            try { W.titleEmote(['star', 'music', 'heart', 'anger', 'exclamation'][bi % 5], gp.x + (bx < gp.x ? 0.34 : -0.34), (p.pet.height || 0.7) + 0.08, gp.z); } catch (e) {}
            break;
          }
        }
      }
    }
    fxT -= dt;
    if (fxT <= 0) {
      fxT = 1.9 + Math.random() * 1.0;
      try {
        if (D.FX && D.FX.boom) { const p = T.pets[(Math.random() * T.pets.length) | 0]; const gp = p.pet.group.position; D.FX.boomAt({ x: gp.x, y: 0.35, z: gp.z }, T.cam, { intensity: 0.5, sound: false, shake: false, kind: 'star', spread: 0.45 }); }
      } catch (e) {}
    }
  } catch (e) {}
};
/* emoteLayer 가 #hud(.hidden) 안에 있어 타이틀에서 말풍선이 안 보이던 문제 → body 로 이동 */
function hoistEmoteLayer(){ try { const el = document.getElementById('emoteLayer'); if (el && el.parentNode && el.parentNode.id === 'hud') document.body.appendChild(el); } catch (e) {} }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hoistEmoteLayer); else hoistEmoteLayer();
setTimeout(hoistEmoteLayer, 1200);
V96.api = V96.api || {};
V96.api.titleInfo = function(){ const T = W.title; return { mode: D.app.mode, cam: T && T.cam ? T.cam.position.toArray().map(v => +v.toFixed(2)) : null, fov: T && T.cam ? +T.cam.fov.toFixed(1) : null, pets: T && T.pets ? T.pets.length : 0, bubbles: (UI._bubbles || []).length, banter: (UI._bubbles || []).map(b => (b.el && b.el.textContent) || '').filter(Boolean).slice(0, 6), formation: formed ? T.pets.slice().map(p => ({ k: p.key, x: +p.x.toFixed(2), z: +p.z.toFixed(2) })) : null }; };
setTimeout(() => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} }, 0);
window.addEventListener('DOMContentLoaded', () => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} });

})(window.CPL);
