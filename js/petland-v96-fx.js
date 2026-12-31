/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.6 — FX.boom() + Kenney Particle Pack (Calinou, CC0, 512×512 스무스 파티클)
   미니게임·전투·가챠·피버의 모든 '팡!' 순간을 위한 공용 고해상도 2D 오버레이 폭발 헬퍼 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const V96 = D.V96;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;
const BASE = 'assets/kenney/particles/';
const SPRITES = ['star_01', 'star_03', 'star_05', 'star_06', 'star_08', 'circle_01', 'circle_03', 'flare_01', 'light_01', 'magic_01', 'magic_02', 'spark_01', 'spark_02', 'spark_04', 'smoke_03', 'flame_02', 'twirl_01', 'window_01', 'trace_01', 'slash_01'];
const IMG = {}; let loaded = 0;
SPRITES.forEach(n => { const im = new Image(); im.onload = () => { loaded++; }; im.src = BASE + n + '.png'; IMG[n] = im; });

/* 3D 씬에도 같은 Kenney 512 스프라이트를 실제 THREE.Texture로 주입 (v9.5 절차 텍스처 대체) */
function injectThree(){
  try {
    if (!window.THREE || !W.ASSETS) return;
    const loader = new THREE.TextureLoader();
    W.ASSETS.vfx = W.ASSETS.vfx || {};
    SPRITES.forEach(n => {
      if (W.ASSETS.vfx[n] && W.ASSETS.vfx[n].isTexture && W.ASSETS.vfx[n]._kp) return;
      loader.load(BASE + n + '.png', (tex) => { try { tex.encoding = THREE.sRGBEncoding; tex._kp = true; W.ASSETS.vfx[n] = tex; } catch (e) {} }, undefined, () => {});
    });
  } catch (e) {}
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { injectThree(); setTimeout(injectThree, 1800); });
else { injectThree(); setTimeout(injectThree, 1800); }

/* ---------------- 2D 오버레이 파티클 엔진 ---------------- */
const FX = D.FX = window.FX = { parts: [], texts: [], rings: [] };
let cv = null, ctx = null, raf = null, dpr = 1;
/* v144: 모바일 60fps — 풀스크린 2D 오버레이 캔버스 DPR 상한을 모바일 1.5 / 데스크톱 2 로 나눈다.
   2.0 → 1.5 면 픽셀 수 1.78배 감소(오버드로우 44% 절감). */
const DPR_CAP_MOBILE = 1.5, DPR_CAP_DESKTOP = 2;
/* v149: 저사양/저FPS 오버레이 FX 풀 상한 — quality low/ultra · particleScale ≤ 0.5 · 자동 FPS < 42 면
   파티클 풀 240→120 · 텍스트 풀 24→12 (50% 캡). boom 1회 생성량도 최대 50% — 플래시·최소 스파크는 유지해 타격감 보존. */
const FX_CAP_PARTS = 240, FX_CAP_TEXTS = 24;
const FX_CAP_PARTS_LOW = 120, FX_CAP_TEXTS_LOW = 12;
function lowFxMode(){
  try {
    if (W && (W.quality === 'low' || W.quality === 'ultra')) return true;
    if (W && W.particleScale != null && W.particleScale <= 0.5) return true;
    if (W && W.autoFps != null && W.autoFps > 0 && W.autoFps < 42) return true;
    if (W && W.lowFps === true) return true;
  } catch (e) {}
  return false;
}
function partCap(){ return lowFxMode() ? FX_CAP_PARTS_LOW : FX_CAP_PARTS; }
function textCap(){ return lowFxMode() ? FX_CAP_TEXTS_LOW : FX_CAP_TEXTS; }
function pushPart(p){ if (FX.parts.length >= partCap()) FX.parts.shift(); FX.parts.push(p); }
function pushText(t){ if (FX.texts.length >= textCap()) FX.texts.shift(); FX.texts.push(t); }
function overlayDprCap(){
  try {
    const mobile = !!(W && W.isMobile) || !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || (window.innerWidth || 0) < 900;
    return mobile ? DPR_CAP_MOBILE : DPR_CAP_DESKTOP;
  } catch (e) { return DPR_CAP_DESKTOP; }
}
function layer(){
  if (cv && document.body.contains(cv)) return;
  cv = document.createElement('canvas'); cv.id = 'fxBoomLayer'; cv.className = 'fx-boom-layer'; cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  const fit = () => { dpr = Math.min(overlayDprCap(), window.devicePixelRatio || 1); cv.width = Math.round(window.innerWidth * dpr); cv.height = Math.round(window.innerHeight * dpr); cv.style.width = window.innerWidth + 'px'; cv.style.height = window.innerHeight + 'px'; };
  fit(); window.addEventListener('resize', fit);
}
function ensureLoop(){
  if (raf) return; let last = performance.now();
  const step = (ts) => {
    raf = null;
    /* v149: 백그라운드 탭 — 오버레이 rAF 정지(불필요 연산 0). 복귀 시 visibilitychange 가 재개 */
    if (typeof document !== 'undefined' && document.hidden) return;
    const dt = Math.min(0.05, (ts - last) / 1000); last = ts;
    if (!ctx) { const c = document.getElementById('fxBoomLayer'); if (c) ctx = c.getContext('2d'); }
    if (!ctx) { raf = null; return; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    const alive = [];
    /* v143: 2D 평면 충격파 링(ctx.arc stroke) 폐지 — 링은 그리지 않고 FX.rings 는 호환용 빈 배열로 유지 */
    // 스프라이트/색종이 파티클
    for (const p of FX.parts) {
      if (p.kind !== 'sprite' && p.kind !== 'confetti') continue;
      p.t += dt; if (p.t >= p.dur) continue; alive.push(p);
      const u = p.t / p.dur; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt; p.vx *= (1 - p.drag * dt); p.rot += p.vr * dt;
      const sc = p.flash ? p.size * (0.55 + u * 1.15) : p.size * (p.pop ? (0.5 + Math.min(1, u * 5) * 0.8) : 1) * (1 - u * 0.55);
      ctx.save(); ctx.globalAlpha = clamp((1 - u) * 1.5, 0, 1); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      if (p.kind === 'confetti') { ctx.fillStyle = p.color; ctx.fillRect(-sc / 2, -sc / 4, sc, sc / 2); }
      else { const im = IMG[p.sprite]; if (im && im.complete && im.naturalWidth) { ctx.shadowColor = p.color; ctx.shadowBlur = 14; ctx.drawImage(im, -sc / 2, -sc / 2, sc, sc); if (p.color && p.tint) { ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = 0.35 * (1 - u); ctx.fillStyle = p.color; ctx.fillRect(-sc / 2, -sc / 2, sc, sc); } } else { ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(0, 0, sc * 0.3, 0, TAU); ctx.fill(); } }
      ctx.restore();
    }
    // 팝업 텍스트 (Jalnan, 외곽선 + 바운스)
    for (const tx of FX.texts) {
      tx.t += dt; if (tx.t >= tx.dur) continue; alive.push(tx);
      const u = tx.t / tx.dur; const pop = u < 0.18 ? 0.6 + (u / 0.18) * 0.65 : 1.25 - Math.min(0.25, (u - 0.18) * 0.6);
      /* v50(#48547): 팝업 글씨가 화면 좌우 48px 밖으로 잘리지 않게 클램프 + 크기 상한 */
      const _fs = Math.max(12, Math.min(40, tx.size || 30));
      ctx.save(); ctx.globalAlpha = clamp((1 - u) * 1.8, 0, 1);
      ctx.font = '400 ' + _fs + 'px \'Jalnan\', \'yg-jalnan\', \'Jua\', sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const _tw = Math.min(window.innerWidth - 96, ctx.measureText(tx.text).width * pop);
      const _px = Math.max(48 + _tw / 2, Math.min(window.innerWidth - 48 - _tw / 2, tx.x));
      const _py = Math.max(44, tx.y - u * 46);
      ctx.translate(_px, _py); ctx.scale(pop, pop); ctx.rotate(tx.rot || 0);
      /* v123(#60153): Canvas 팝업 글씨 자간 +0.07em 수동 배치 + 외곽선 슬림화(.26em→.18em) — 글자끼리 겹침 0 */
      var _t = String(tx.text), _n = _t.length, _gap = _fs * 0.07, _cw = [], _xs = [], _ws = 0, _i;
      for (_i = 0; _i < _n; _i++) { var _w = ctx.measureText(_t.charAt(_i)).width; _cw.push(_w); _ws += _w + (_i < _n - 1 ? _gap : 0); }
      var _cx0 = -_ws / 2; ctx.textAlign = 'left';
      for (_i = 0; _i < _n; _i++) { _xs.push(_cx0); _cx0 += _cw[_i] + _gap; }
      ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3.5, _fs * 0.18); ctx.strokeStyle = '#241407';
      for (_i = 0; _i < _n; _i++) ctx.strokeText(_t.charAt(_i), _xs[_i], 0);
      ctx.shadowColor = 'rgba(10,12,8,.42)'; ctx.shadowBlur = Math.max(3, _fs * 0.16); ctx.shadowOffsetY = Math.max(2, _fs * 0.09);
      ctx.fillStyle = tx.color || '#FFC83D';
      for (_i = 0; _i < _n; _i++) ctx.fillText(_t.charAt(_i), _xs[_i], 0);
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.restore();
    }
    FX.parts = alive.filter(q => q.t < q.dur && (q.kind === 'sprite' || q.kind === 'confetti')); FX.rings = alive.filter(q => q.kind === 'ring'); FX.texts = alive.filter(q => q.kind === 'text');
    if (FX.parts.length || FX.rings.length || FX.texts.length) raf = requestAnimationFrame(step);
    else { ctx.clearRect(0, 0, window.innerWidth, window.innerHeight); raf = null; }
  };
  raf = requestAnimationFrame(step);
}
/* v149: 탭 복귀 시 미완 파티클이 있으면 오버레이 루프 재개 */
try {
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', function(){ if (!document.hidden && (FX.parts.length || FX.texts.length)) ensureLoop(); });
  }
} catch (e) {}
const PALETTE = ['#FFC83D', '#FF3D9C', '#3DE0FF', '#3DAD4A', '#FF8000', '#9C3DE8', '#E8232E', '#FFF8E8'];
/* v144: 진단용 — 오버레이 캔버스 DPR 상한/실값(테스트·실측) */
FX._overlayDprCap = overlayDprCap;
FX._overlayDpr = function(){ return dpr; };
/* v149: 진단용 — 저사양 오버레이 풀 상한 */
FX._lowFxMode = lowFxMode;
FX._caps = function(){ return { low: lowFxMode(), parts: partCap(), texts: textCap(), maxParts: FX_CAP_PARTS, maxTexts: FX_CAP_TEXTS }; };
function microShake(ms){
  try {
    const targets = [document.querySelector('#arcadePlay .v96-stage'), document.querySelector('#arcadePlay .v9-arcade-stage'), document.body];
    const el = targets.find(t => t && t.offsetWidth); if (!el) return;
    el.classList.remove('fx-shake'); void el.offsetWidth; el.classList.add('fx-shake');
    clearTimeout(el._fxShakeT); el._fxShakeT = setTimeout(() => { try { el.classList.remove('fx-shake'); } catch (e) {} }, ms || 180);
  } catch (e) {}
}
FX.boom = function(o){
  o = o || {};
  try {
    layer();
    const x = o.x != null ? o.x : window.innerWidth / 2, y = o.y != null ? o.y : window.innerHeight * 0.45;
    const inten = clamp(o.intensity || 1, 0.5, 3);
    const col = o.color || PALETTE[(Math.random() * PALETTE.length) | 0];
    const _lowFx = lowFxMode();
    const _psRaw = (W && W.particleScale != null) ? W.particleScale : 1; /* v106: 그래픽 등급별 파티클 0.5× / 0.8× / 1.0× */
    const _ps = _lowFx ? Math.min(_psRaw, 0.5) : _psRaw; /* v149: 저사양/저FPS → 생성량 최대 50% 캡 */
    const n = Math.max(_lowFx ? 3 : 4, Math.floor((12 + 10 * inten) * _ps));
    // v143: 2D 충격파 링 2겹(캔버스 원호 stroke) 폐지 — 대신 별 스프라이트 임팩트 플래시 + 스파크 방사 버스트 (링 0)
    // (v82: o.tag — 아쿠아 레벨업 버스트처럼 결과 모달과 겹치면 안 되는 효과를 골라서 자동 정리)
    const _tag = o.tag || null;
    if (_ps > 0.01) {
      pushPart({ kind: 'sprite', flash: true, sprite: 'flare_01', x, y, vx: 0, vy: 0, grav: 0, drag: 0, size: (64 + 44 * inten) * Math.max(0.6, _ps), rot: Math.random() * TAU, vr: 0, dur: 0.2, t: 0, color: col, pop: false, tint: true, tag: _tag });
      const _sn = Math.max(_lowFx ? 3 : 4, Math.floor((6 + 5 * inten) * _ps));
      for (let k = 0; k < _sn; k++) {
        const ka = (k / _sn) * TAU + 0.25, kr = (22 + 26 * inten) * 0.45;
        pushPart({ kind: 'sprite', sprite: k % 2 ? 'spark_01' : 'spark_02', x: x + Math.cos(ka) * kr, y: y + Math.sin(ka) * kr, vx: Math.cos(ka) * (150 + 95 * inten), vy: Math.sin(ka) * (150 + 95 * inten) - 18, grav: 70, drag: 2.6, size: 16 + 10 * inten, rot: ka, vr: (Math.random() - 0.5) * 8, dur: 0.26 + Math.random() * 0.08, t: 0, color: k % 2 ? col : '#FFF8E8', pop: true, tint: k % 2 === 0, tag: _tag });
      }
    }
    const sprites = o.kind === 'star' ? ['star_01', 'star_03', 'star_05', 'star_06'] : o.kind === 'flare' ? ['flare_01', 'light_01', 'spark_01', 'spark_02'] : ['star_01', 'star_03', 'spark_01', 'spark_02', 'spark_04', 'magic_01'];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + Math.random() * 0.5; const sp = (120 + Math.random() * 240) * inten * (o.spread || 1);
      pushPart({ kind: 'sprite', sprite: sprites[i % sprites.length], x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, grav: 260, drag: 1.6, size: (16 + Math.random() * 22) * (0.7 + inten * 0.35), rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 9, dur: 0.5 + Math.random() * 0.35, t: 0, color: i % 3 === 0 ? col : PALETTE[i % PALETTE.length], pop: true, tint: i % 3 === 0, tag: _tag });
    }
    for (let i = 0; i < Math.max(_lowFx ? 1 : 2, Math.floor(8 * inten * _ps)); i++) { const a = Math.random() * TAU; const sp = (60 + Math.random() * 160) * inten; pushPart({ kind: 'confetti', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120, grav: 420, drag: 1.2, size: 8 + Math.random() * 8, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 14, dur: 0.75 + Math.random() * 0.3, t: 0, color: PALETTE[i % 6], tag: _tag }); }
    if (o.text) pushText({ kind: 'text', text: String(o.text), x, y: y - 26, size: o.size || Math.round(30 * Math.min(1.5, 0.9 + inten * 0.22)), color: o.textColor || col, rot: (Math.random() - 0.5) * 0.16, dur: 0.85, t: 0, tag: _tag });
    ensureLoop();
    if (o.sound !== false) { try { V96.sfx(o.sound || 'pop', Math.min(4, Math.round(inten))); } catch (e) {} }
    if (o.haptic !== false) { try { V96.haptic(Math.round(10 + inten * 8)); } catch (e) {} }
    if (o.shake !== false) microShake(o.shakeMs || 180);
    if (o.hitstop) { try { document.body.classList.add('fx-hitstop'); setTimeout(() => { document.body.classList.remove('fx-hitstop'); }, o.hitstop); } catch (e) {} }
  } catch (e) {}
};
/* 3D 월드 좌표 → 화면 좌표 변환 후 발동 */
FX.boomAt = function(vec3, cam, o){
  try {
    if (!vec3 || !cam || !window.THREE) return FX.boom(o);
    const v = new THREE.Vector3(vec3.x, vec3.y, vec3.z).project(cam);
    const x = (v.x * 0.5 + 0.5) * window.innerWidth, y = (-v.y * 0.5 + 0.5) * window.innerHeight;
    if (v.z > 1 || x < -40 || x > window.innerWidth + 40) return;
    FX.boom(Object.assign({}, o || {}, { x, y }));
  } catch (e) {}
};
V96.fxBoom = FX.boom;
/* v82: 태그가 붙은 FX만 즉시 정리 — 아쿠아 'Lv.N' 레벨업 버스트가 결과 모달·HUD 위에 남지 않게 */
FX.clearTag = function(tag){
  if (!tag) return 0; let n = 0;
  try {
    const k = (q) => !!(q && q.tag === tag);
    const n0 = FX.rings.length + FX.parts.length + FX.texts.length;
    FX.rings = FX.rings.filter(q => !k(q)); FX.parts = FX.parts.filter(q => !k(q)); FX.texts = FX.texts.filter(q => !k(q));
    n = n0 - (FX.rings.length + FX.parts.length + FX.texts.length);
    if (!FX.rings.length && !FX.parts.length && !FX.texts.length) { try { if (ctx) ctx.clearRect(0, 0, window.innerWidth, window.innerHeight); } catch (e) {} }
  } catch (e) {}
  return n;
};

/* 승리 순간 자동 폭발 (모든 미니게임 결과) */
const _end = V96.end;
V96.end = function(id, G, r){
  const out = _end.apply(this, arguments);
  try { if (r && r.win) { FX.boom({ x: window.innerWidth / 2, y: window.innerHeight * 0.42, intensity: r.stars >= 3 ? 1.8 : 1.2, text: r.stars >= 3 ? 'PERFECT!' : 'BOOM!', color: r.stars >= 3 ? '#FFC83D' : '#3DE0FF', sound: 'fever', spread: 1.2 }); } } catch (e) {}
  return out;
};
/* 가챠 석회광선 브레이크 */
const _gp = V96.gachaPull;
if (_gp) V96.gachaPull = function(n, pay){ const r = _gp.apply(this, arguments); try { const m = document.querySelector('#gachaModal'); if (m && m.classList.contains('open')) FX.boom({ x: window.innerWidth / 2, y: window.innerHeight * 0.4, intensity: 1.4, color: '#FF3D9C', sound: 'chime' }); } catch (e) {} return r; };

/* 필드 전투 타격 시 붐 (실제 타격 순간만) */
(function(){
  const _atk = W.heroFieldAttack;
  if (_atk) W.heroFieldAttack = function(){ const r = _atk.apply(this, arguments); try { if (r && r.hit) { const Fd = W.field; if (Fd && Fd.player && Fd.cam) FX.boomAt({ x: Fd.player.x, y: 1.2, z: Fd.player.z - 0.8 }, Fd.cam, { intensity: r.crit ? 1.5 : 0.9, text: r.crit ? 'CRIT!' : null, sound: 'pop', shake: true, shakeMs: 120, spread: 0.7 }); } } catch (e) {} return r; };
})();

Object.assign(V96.api, { fxBoom(o){ FX.boom(Object.assign({ x: window.innerWidth / 2, y: window.innerHeight / 2 }, o || {})); return { parts: FX.parts.length, rings: FX.rings.length, texts: FX.texts.length, layer: !!document.getElementById('fxBoomLayer') }; }, fxState(){ return { loaded: loaded, total: SPRITES.length, layer: !!document.getElementById('fxBoomLayer'), parts: FX.parts.length, rings: FX.rings.length, texts: FX.texts.length }; } });
setTimeout(() => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} }, 0);
window.addEventListener('DOMContentLoaded', () => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} });

})(window.CPL);
