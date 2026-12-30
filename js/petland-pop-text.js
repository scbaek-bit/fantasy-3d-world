/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v10.4 · v123(#60153) — 이중 스티커 + 젤리 광택 POP 글씨 (#56363 · #56374 · photo-633d737b)
   ① 도톰한 흰색 스티커 테두리 → ② 두꺼운 검정 외곽선(글자끼리 한 덩어리로 연결) → ③ 맑은 캔디 원색 fill
   + 좌상단 흰 젤리 광택 점(큰 타원 + 작은 점) + 둥근 별 스티커 3개 · 0.6 → 1.25 → 0.94 → 1.0 탄성 팝
   v111(#43659): 별 스티커를 텍스트 박스 바깥 모서리(좌상·우상·우하)로 이동 + 0.78× 축소 + 텍스트 레이어 뒤(z-index 1 < 2) → 짧은 숫자(+3·!·×2)와 부제 가림 0%
   v123(#60153): 자간 +0.08em · 흰 .26em / 검정 .12em 외곽선(3패스 레이어링으로 글자끼리 덮임 0) · 동일 문구 360ms 쿨다운 · 근접 팝업 수직 오프셋
   공개 API: window.CPL_POP = { show(text, sub, kind, x, y), drawCanvas(ctx, text, x, y, opts) }
   kind: crit(골드) · dodge(민트) · boom(코랄) · combo(스카이) · levelup(라임/골드) */
(function(){
'use strict';
if (window.CPL_POP) return;

var FONT = "'Jalnan','YGJalnan','여기어때 잘난체','Jua','Noto Sans KR',sans-serif";
var KIND = {
  crit:    { c: '#FFD43B', hi: '#FFF6B0' },                 /* 골드 */
  dodge:   { c: '#38D9A9', hi: '#B4F5E4' },                 /* 민트 */
  boom:    { c: '#FF6B6B', hi: '#FFC9C9' },                 /* 코랄 */
  combo:   { c: '#74C0FC', hi: '#D0EBFF' },                 /* 스카이 */
  levelup: { c: '#A9E34B', hi: '#F7FFA8', lo: '#FFB01F' }   /* 라임/골드 */
};
var COLOR_ALT = { levelup: ['#A9E34B', '#FFD43B'] };
var STAR_PAL = [['#FF9CC4', '#FF3D86'], ['#FFD25E', '#FF8A1F'], ['#C4EE58', '#6FBF2A']];
var STAR_D = (function(){
  var pts = [];
  for (var i = 0; i < 10; i++) {
    var a = -Math.PI / 2 + i * Math.PI / 5, rad = (i % 2 === 0) ? 40 : 22;
    pts.push((50 + Math.cos(a) * rad).toFixed(1) + ' ' + (50 + Math.sin(a) * rad).toFixed(1));
  }
  return 'M' + pts.join(' L') + ' Z';
})();
var uid = 0, active = [];

var CSS = [
  '#cplPopLayer{position:fixed;inset:0;pointer-events:none;z-index:2147483000;overflow:hidden;contain:layout style;}',
  '#cplPopLayer,#cplPopLayer *{box-sizing:border-box;}',
  '#cplPopLayer .cplpop{position:absolute;left:0;top:0;transform:translate(-50%,-50%);pointer-events:none;will-change:transform,opacity;font-family:\'Jalnan\',\'YGJalnan\',\'여기어때 잘난체\',\'Jua\',\'Noto Sans KR\',sans-serif;}',
  '#cplPopLayer .cplpop.cplp-out{animation:cplpRise .42s cubic-bezier(.3,.55,.35,1) forwards;}',
  '@keyframes cplpPop{0%{transform:scale(.6);opacity:0}45%{transform:scale(1.25);opacity:1}72%{transform:scale(.94);opacity:1}100%{transform:scale(1);opacity:1}}',
  '@keyframes cplpRise{0%{transform:translate(-50%,-50%);opacity:1}100%{transform:translate(-50%,calc(-50% - 32px));opacity:0}}',
  '#cplPopLayer .cplp-in{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.06em;transform-origin:50% 55%;animation:cplpPop .18s cubic-bezier(.34,1.56,.64,1) both;}',
  '#cplPopLayer .cplp-main{position:relative;display:inline-flex;align-items:flex-end;justify-content:center;isolation:isolate;line-height:1;white-space:nowrap;font-size:1em;}',
  '#cplPopLayer .cplp-ch{position:relative;display:inline-block;line-height:1;font-weight:900;color:var(--c,#74C0FC);letter-spacing:.08em;margin:0;}',
  '#cplPopLayer .cplp-ch::before,#cplPopLayer .cplp-ch::after{content:attr(data-ch);position:absolute;left:0;top:0;color:transparent;pointer-events:none;font-weight:900;line-height:1;letter-spacing:0;}',
  '#cplPopLayer .cplp-ch::before{-webkit-text-stroke:.26em #FFFFFF;z-index:-2;}',
  '#cplPopLayer .cplp-ch::after{-webkit-text-stroke:.12em #18181b;z-index:-1;}',
  '#cplPopLayer .cplp-sp{display:inline-block;width:.34em;height:1em;}',
  '#cplPopLayer .cplp-gloss{position:absolute;display:block;background:#fff;border-radius:50%;pointer-events:none;opacity:.96;}',
  '#cplPopLayer .cplp-gloss.g-lg{left:15%;top:9%;width:.125em;height:.09em;transform:rotate(-30deg);}',
  '#cplPopLayer .cplp-gloss.g-sm{left:4%;top:36%;width:.062em;height:.062em;}',
  '#cplPopLayer .cplp-gloss.g-tiny{right:12%;top:13%;width:.052em;height:.052em;}',
  '#cplPopLayer .cplp-star{position:absolute;z-index:-4;display:block;line-height:0;pointer-events:none;filter:drop-shadow(0 .05em .05em rgba(17,17,17,.22));}',
  '#cplPopLayer .cplp-star svg{display:block;width:100%;height:100%;overflow:visible;}',
  '#cplPopLayer .cplp-star.st1{left:-.56em;top:-.44em;width:.655em;height:.655em;transform:rotate(-16deg);}',
  '#cplPopLayer .cplp-star.st2{right:-.52em;top:-.42em;width:.577em;height:.577em;transform:rotate(12deg);}',
  '#cplPopLayer .cplp-star.st3{right:-.76em;bottom:-.42em;width:.718em;height:.718em;transform:rotate(17deg);}',
  '#cplPopLayer .cplp-sub{position:relative;z-index:3;margin-top:.02em;display:inline-block;padding:.16em .62em;border-radius:999px;background:#18181b;color:#fff;border:2px solid #fff;font-size:.4em;font-weight:900;line-height:1.15;letter-spacing:.02em;white-space:nowrap;box-shadow:0 .12em .3em rgba(0,0,0,.28);}'
].join('\n');

function inject(){
  try {
    if (document.getElementById('cplPopStyle')) return;
    var head = document.head || document.getElementsByTagName('head')[0]; if (!head) return;
    var st = document.createElement('style'); st.id = 'cplPopStyle'; st.textContent = CSS; head.appendChild(st);
  } catch (e) {}
}
function ensureLayer(){
  try {
    var l = document.getElementById('cplPopLayer');
    if (!l) { l = document.createElement('div'); l.id = 'cplPopLayer'; l.setAttribute('aria-hidden', 'true'); document.body.appendChild(l); }
    return l;
  } catch (e) { return null; }
}
function starSvg(i){
  var pal = STAR_PAL[i % 3], gid = 'cplpSg' + (++uid);
  return '<svg viewBox="-10 -10 120 120" aria-hidden="true">' +
    '<defs><linearGradient id="' + gid + '" x1="0.08" y1="0" x2="0.72" y2="1">' +
    '<stop offset="0" stop-color="' + pal[0] + '"/><stop offset="1" stop-color="' + pal[1] + '"/></linearGradient></defs>' +
    '<path d="' + STAR_D + '" fill="#fff" stroke="#fff" stroke-width="24" stroke-linejoin="round"/>' +
    '<path d="' + STAR_D + '" fill="#18181b" stroke="#18181b" stroke-width="13" stroke-linejoin="round"/>' +
    '<path d="' + STAR_D + '" fill="url(#' + gid + ')" stroke="url(#' + gid + ')" stroke-width="6" stroke-linejoin="round"/>' +
    '<ellipse cx="37" cy="37" rx="9" ry="4.6" fill="rgba(255,255,255,.9)" transform="rotate(-32 37 37)"/>' +
    '</svg>';
}
function pickSize(text){
  var vw = (typeof window !== 'undefined' && window.innerWidth) || 390;
  var s = Math.round(vw * 0.088); s = Math.max(24, Math.min(46, s));
  var n = String(text || '').length;
  if (n > 8) s = Math.round(s * Math.max(0.6, 1 - (n - 8) * 0.05));
  if (n > 16) s = Math.round(s * 0.82);
  return Math.max(18, s);
}
function charColor(kind, i){
  var K = KIND[kind] || KIND.combo;
  if (COLOR_ALT[kind]) return COLOR_ALT[kind][i % COLOR_ALT[kind].length];
  return K.c;
}

/* ---------------- DOM: show(text, sub, kind, x, y) ---------------- */
function show(text, sub, kind, x, y){
  if (text == null || text === '') return null;
  inject();
  var layer = ensureLayer(); if (!layer) return null;
  var k = KIND[kind] ? kind : 'combo';
  var s = String(text), fs = pickSize(s);
  var el = document.createElement('div');
  el.className = 'cplpop'; el.setAttribute('data-kind', k); el.setAttribute('aria-hidden', 'true');
  var inn = document.createElement('div'); inn.className = 'cplp-in'; inn.style.fontSize = fs + 'px';
  var main = document.createElement('div'); main.className = 'cplp-main';
  for (var i = 0; i < s.length; i++) {
    var ch = s.charAt(i);
    if (ch === ' ') { var sp = document.createElement('span'); sp.className = 'cplp-sp'; main.appendChild(sp); continue; }
    var cs = document.createElement('span'); cs.className = 'cplp-ch'; cs.setAttribute('data-ch', ch); cs.textContent = ch;
    cs.style.setProperty('--c', charColor(k, i));
    if (i === 0) { var g0 = document.createElement('i'); g0.className = 'cplp-gloss g-lg'; var g1 = document.createElement('i'); g1.className = 'cplp-gloss g-sm'; cs.appendChild(g0); cs.appendChild(g1); }
    else if (i % 2 === 1) { var g2 = document.createElement('i'); g2.className = 'cplp-gloss g-tiny'; cs.appendChild(g2); }
    else { var g3 = document.createElement('i'); g3.className = 'cplp-gloss g-lg'; cs.appendChild(g3); }
    main.appendChild(cs);
  }
  for (var st = 0; st < 3; st++) { var ss = document.createElement('span'); ss.className = 'cplp-star st' + (st + 1); ss.innerHTML = starSvg(st); main.appendChild(ss); }
  inn.appendChild(main);
  if (sub) { var su = document.createElement('div'); su.className = 'cplp-sub'; su.textContent = String(sub); inn.appendChild(su); }
  el.appendChild(inn);
  el.style.visibility = 'hidden'; layer.appendChild(el);
  var vw = window.innerWidth || 390, vh = window.innerHeight || 700;
  var w = el.offsetWidth || (fs * 6), h = el.offsetHeight || (fs * 1.6);
  var px = (x == null || isNaN(x)) ? vw / 2 : +x;
  var py = (y == null || isNaN(y)) ? vh * 0.44 : +y;
  /* v111(#43659): 별 스티커가 박스 바깥으로 돌출(≈.75em)해도 화면 밖에서 잘리지 않게 여백 확보 */
  var pad = Math.max(6, Math.round(fs * 0.6));
  var hw = Math.min(w, vw) / 2 + pad, hh = Math.min(h, vh) / 2 + pad;
  px = Math.max(hw, Math.min(vw - hw, px)); py = Math.max(hh, Math.min(vh - hh, py));
  /* v123(#60153): 같은 순간·근접 좌표 팝업 겹침 방지 — 동일 문구 중복은 360ms 쿨다운으로 스킵, 다른 문구는 수직 오프셋으로 분리 */
  var tnow = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  var i, o, rec, tries, hit, up, dn;
  active = active.filter(function(e){ return e.parentNode; });
  for (i = 0; i < active.length; i++) {
    o = active[i];
    if (!o._pop || tnow - o._pop.t > 360) continue;
    if (o._pop.text === s && o._pop.kind === k && Math.abs(px - o._pop.x) < fs * 1.6 && Math.abs(py - o._pop.y) < fs * 1.6) { try { el.remove(); } catch (e) {} return o; }
  }
  for (tries = 0; tries < 3; tries++) {
    hit = null;
    for (i = 0; i < active.length; i++) {
      o = active[i]; rec = o._pop; if (!rec || tnow - rec.t > 360) continue;
      if (Math.abs(px - rec.x) < (w + rec.w) / 2 * 0.66 && Math.abs(py - rec.y) < (h + rec.h) / 2 * 0.78) { hit = rec; break; }
    }
    if (!hit) break;
    up = py - (h + hit.h) / 2 * 0.94 - 4;
    if (up >= hh) py = up; else { dn = py + (h + hit.h) / 2 * 0.94 + 4; py = Math.min(vh - hh, dn); }
    py = Math.max(hh, Math.min(vh - hh, py));
  }
  el.style.left = px.toFixed(1) + 'px'; el.style.top = py.toFixed(1) + 'px'; el.style.visibility = '';
  el._pop = { t: tnow, x: px, y: py, w: w, h: h, text: s, kind: k };
  active.push(el); while (active.length > 4) { try { active.shift().remove(); } catch (e) {} }
  setTimeout(function(){ try { el.classList.add('cplp-out'); } catch (e) {} }, 400);
  setTimeout(function(){ try { el.remove(); } catch (e) {} var ix = active.indexOf(el); if (ix >= 0) active.splice(ix, 1); }, 860);
  return el;
}

/* ---------------- Canvas: drawCanvas(ctx, text, x, y, opts) ---------------- */
function drawStar(ctx, cx, cy, R, rot, pal){
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
  ctx.beginPath();
  for (var i = 0; i < 10; i++) {
    var a = -Math.PI / 2 + i * Math.PI / 5, rr = (i % 2 === 0) ? R : R * 0.54;
    var px = Math.cos(a) * rr, py = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.lineWidth = R * 0.46; ctx.strokeStyle = '#FFFFFF'; ctx.stroke();
  ctx.lineWidth = R * 0.26; ctx.strokeStyle = '#18181b'; ctx.stroke();
  var g = ctx.createLinearGradient(0, -R, 0, R); g.addColorStop(0, pal[0]); g.addColorStop(1, pal[1]);
  ctx.fillStyle = g; ctx.strokeStyle = g; ctx.lineWidth = R * 0.12; ctx.stroke(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-R * 0.26, -R * 0.34, R * 0.20, R * 0.10, -0.55, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.88)'; ctx.fill();
  ctx.restore();
}
/* v123(#60153): Canvas 스티커 글씨도 같은 규칙 — 글자별 자간 +0.08em 수동 배치 · 흰 .26em / 검정 .12em ·
   흰 테두리(전 글자) → 검정 테두리(전 글자) → 채우기(전 글자) 3패스로 그려 인접 글자 테두리가 서로 덮지 않게 */
var TRACK = 0.08;
function trackedLayout(ctx, text, size, track){
  var str = String(text), arr = [], w = [], acc = 0, i;
  for (i = 0; i < str.length; i++) { var ch = str.charAt(i); var cw = ctx.measureText(ch).width; arr.push(ch); w.push(cw); acc += cw + (i < str.length - 1 ? size * track : 0); }
  return { arr: arr, w: w, total: acc, gap: size * track };
}
function drawStickerText(ctx, text, cx, cy, size, kind, opts){
  opts = opts || {};
  var K = KIND[kind] || KIND.combo;
  var track = opts.track == null ? TRACK : opts.track;
  ctx.save();
  ctx.font = (opts.weight || 900) + ' ' + size + 'px ' + FONT;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.miterLimit = 2;
  var L = trackedLayout(ctx, text, size, track), xs = [], acc = cx - L.total / 2, i;
  for (i = 0; i < L.arr.length; i++) { xs.push(acc); acc += L.w[i] + L.gap; }
  function pass(fn){ for (var j = 0; j < L.arr.length; j++) fn(L.arr[j], xs[j], L.w[j], j); }
  ctx.lineWidth = size * 0.26; ctx.strokeStyle = '#FFFFFF'; pass(function(ch, x){ ctx.strokeText(ch, x, cy); });
  ctx.lineWidth = size * 0.12; ctx.strokeStyle = '#18181B'; pass(function(ch, x){ ctx.strokeText(ch, x, cy); });
  var g = ctx.createLinearGradient(0, cy - size * 0.55, 0, cy + size * 0.55);
  if (kind === 'levelup') { g.addColorStop(0, '#F7FFA8'); g.addColorStop(0.45, '#FFD43B'); g.addColorStop(1, '#A9E34B'); }
  else { g.addColorStop(0, K.hi); g.addColorStop(0.45, K.c); g.addColorStop(1, K.c); }
  ctx.fillStyle = g; pass(function(ch, x){ ctx.fillText(ch, x, cy); });
  if (opts.gloss !== false) {
    pass(function(ch, x, w, idx){
      if (ch === ' ' || ch === '\u00a0') return;
      ctx.fillStyle = '#FFFFFF';
      if (idx === 0) {
        ctx.beginPath(); ctx.ellipse(x + w * 0.30, cy - size * 0.24, size * 0.085, size * 0.055, -0.52, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x + w * 0.20, cy - size * 0.02, size * 0.034, 0, Math.PI * 2); ctx.fill();
      } else if (idx % 2 === 1) {
        ctx.beginPath(); ctx.arc(x + w * 0.28, cy - size * 0.27, size * 0.036, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.beginPath(); ctx.ellipse(x + w * 0.30, cy - size * 0.25, size * 0.065, size * 0.042, -0.52, 0, Math.PI * 2); ctx.fill();
      }
    });
  }
  ctx.restore();
}
function drawCanvas(ctx, text, x, y, opts){
  if (!ctx || text == null) return;
  opts = opts || {};
  var kind = KIND[opts.kind] ? opts.kind : 'combo';
  var size = opts.size || 40;
  var scale = opts.scale == null ? 1 : opts.scale;
  var alpha = opts.alpha == null ? 1 : opts.alpha;
  var t = String(text);
  ctx.save();
  try { ctx.globalAlpha = Math.max(0, Math.min(1, (ctx.globalAlpha == null ? 1 : ctx.globalAlpha) * alpha)); } catch (e) {}
  ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.font = (opts.weight || 900) + ' ' + size + 'px ' + FONT;
  var total = 0; try { total = trackedLayout(ctx, t, size, TRACK).total || 0; } catch (e) {}
  if (!total) total = t.length * size * 0.62;
  if (opts.stars !== false) {
    /* v111(#43659): 별 스티커 = 텍스트 박스 바깥 모서리(좌상·우상·우하) · 0.78× 축소 · 글자보다 먼저(뒤에) 그림 → 글자 가림 0% */
    var R = size * 0.40;
    drawStar(ctx, -total / 2 - R * 0.80, -size * 0.36, R * 0.56, -0.30, STAR_PAL[0]);
    drawStar(ctx, total / 2 + R * 0.66, -size * 0.34, R * 0.47, 0.24, STAR_PAL[1]);
    drawStar(ctx, total / 2 + R * 0.88, size * 0.36, R * 0.66, 0.30, STAR_PAL[2]);
  }
  drawStickerText(ctx, t, 0, 0, size, kind, opts);
  if (opts.sub) drawStickerText(ctx, String(opts.sub), 0, size * 0.95, Math.max(10, Math.round(size * 0.42)), 'combo', { weight: 900, gloss: false });
  ctx.restore();
}

window.CPL_POP = { show: show, drawCanvas: drawCanvas, KINDS: KIND, font: FONT };
try { inject(); if (document.readyState === 'loading' && document.addEventListener) document.addEventListener('DOMContentLoaded', inject); } catch (e) {}
})();
