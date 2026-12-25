/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v9.6 — 라이브 클로즈업 타이틀 (펫 10+마리가 렌즈 바로 앞 3열 무대에서 난리법석 + 코믹 배틀 말풍선 + FX.boom 퍼프) */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI, V96 = D.V96;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const BANTER = ['내 간식!!', '덤벼!', '오늘도 대박!', '나 먼저 출발!', '주인 언제 눌러?', '꺄아 신난다!', '한 판 붙자!', '이리 와 봐!', '내가 최고야!'];
let bT = 0.25, fxT = 1.2, bi = 0, formed = false, formKey = '';
/* 3열 컴팩트 무대 배치: 앞줄(작은 펫 4) → 가운데 5 → 뒷줄(큰 펫 5) */
function applyFormation(T){
  const asp = window.innerWidth / window.innerHeight;
  const key = Math.round(asp * 100) + 'x' + T.pets.length; if (formKey === key) return; formKey = key;
  const n = T.pets.length; if (!n) return;
  // 작은 펫(인덱스 5+)을 앞줄로, 큰 펫(0~4)은 뒷줄로
  const order = []; const big = [], small = [];
  T.pets.forEach((p, i) => ((p.pet && p.pet.height >= 0.70) || i < 5 ? big : small).push(p));
  const kx = clamp(asp / 0.46, 1, 2.3);
  const rows = [
    { arr: big, z: 0.95, spread: 0.40, n: big.length },
    { arr: small.slice(4), z: 1.72, spread: 0.38, n: Math.max(0, small.length - 4) },
    { arr: small.slice(0, 4), z: 2.48, spread: 0.42, n: Math.min(4, small.length) }
  ];
  // 펫이 10마리 이하면 가운데 줄로 합치기
  const total = big.length + small.length;
  if (total <= 11) { rows[1].arr = small.slice(2, 6); rows[1].n = rows[1].arr.length; rows[2].arr = small.slice(0, 2); rows[2].n = rows[2].arr.length; rows[0].arr = big.concat(small.slice(6)); rows[0].n = rows[0].arr.length; }
  rows.forEach(r => { r.arr.forEach((p, j) => { const c = (j - (r.n - 1) / 2); p.x = c * r.spread * kx; p.z = r.z; p.rx = 0.09 + (j % 2) * 0.03; p.rz = 0.06; p.hop = 0.13 + (j % 3) * 0.03; p.ry = (j % 2 ? 0.12 : -0.12); p.spar = true; p.pair = (p.pair != null && r.arr[(j + 1) % r.n]) ? T.pets.indexOf(r.arr[(j + 1) % r.n]) : p.pair; }); });
  try { (UI._bubbles || []).forEach(b => { try { b.el.remove(); } catch (e) {} }); if (UI._bubbles) UI._bubbles.length = 0; } catch (e) {}
  formed = true;
}
/* 잠깐 졸던 펫도 무대에서는 항상 신나게 */
const _updateTitle = W.updateTitle;
W.updateTitle = function(dt){
  _updateTitle.apply(this, arguments);
  try {
    const T = W.title; if (!T || !T.cam || !T.scene) return;
    if (D.app.mode !== 'title' || (V96.cut && V96.cut.active)) return;
    if (!formed || formKey !== (Math.round(window.innerWidth / window.innerHeight * 100) + 'x' + T.pets.length)) applyFormation(T);
    const t = T.t; const asp = window.innerWidth / window.innerHeight; const portrait = asp < 1;
    // 카메라: 낮고 생생한 클로즈업 — 3열 펫 무대가 화면을 가득 채움
    T.cam.fov = portrait ? 46 : 40; T.cam.aspect = asp; T.cam.updateProjectionMatrix();
    T.cam.position.set(Math.sin(t * 0.5) * 0.22, 3.22 + Math.sin(t * 0.9) * 0.06, 6.85 + Math.cos(t * 0.4) * 0.12);
    T.cam.lookAt(0.02 + Math.sin(t * 0.3) * 0.06, 0.62, 1.62);
    // 배틀 밴트 말풍선 (1.15초 간격 · 읽기 좋게 · 로고 아래쪽에만)
    bT -= dt;
    if (bT <= 0 && T.pets && T.pets.length) {
      bT = 1.05 + Math.random() * 0.55;
      const live = (UI._bubbles || []).filter(b => b && b.el && document.body.contains(b.el) && b.t < 1.0).length;
      const p = T.pets[(Math.random() * Math.min(10, T.pets.length)) | 0]; const gp = p.pet.group.position;
      if (live < 4) {
        try { W.titleBubble(BANTER[bi++ % BANTER.length], gp.x, (p.pet.height || 0.7) + 0.30, gp.z); } catch (e) {}
        try { W.titleEmote(['star', 'music', 'heart', 'anger', 'exclamation'][bi % 5], gp.x, (p.pet.height || 0.7) + 0.15, gp.z); } catch (e) {}
      }
    }
    fxT -= dt;
    if (fxT <= 0) {
      fxT = 1.7 + Math.random() * 0.9;
      try {
        if (D.FX && D.FX.boom) { const p = T.pets[(Math.random() * Math.min(10, T.pets.length)) | 0]; const gp = p.pet.group.position; D.FX.boomAt({ x: gp.x, y: 0.35, z: gp.z }, T.cam, { intensity: 0.55, sound: false, shake: false, kind: 'star', spread: 0.55 }); }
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
