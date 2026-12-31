/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v10.4 · v123(#60153) · v127(#61353) — 웜톤 1톤 이중 스티커 + 젤리 광택 POP 글씨
   v127(#61353): 순검정·네온 형광 제거 → 웜브라운 외곽선(#5A4634 / #4A3728) + 웜크림 내부링(#FFF8EC) + 웜 팔레트 채움 1톤 통일
     ① 도톰한 웜브라운 외곽선(.26em #5A4634, 글자끼리 한 덩어리로 연결) → ② 웜크림 내부링(.12em #FFF8EC) → ③ 웜 그라데이션 fill
     kind: hit(웜크림 #FFF8EC — 일반 데미지) · crit(허니골드 #FCD34D→#F59E0B) · combo(딥틸 #14B8A6→#0F766E)
           · dodge(소프트민트 #5EEAD4→#0F766E — 회복/버프) · boom(소프트코랄 #FB7185→#E05A47 — 피격/경고) · levelup(허니골드↔딥틸 교차)
   + 좌상단 젤리 광택 점(큰 타원 + 작은 점) + 둥근 별 스티커 3개 · 0.6 → 1.25 → 0.94 → 1.0 탄성 팝
   v111(#43659): 별 스티커를 텍스트 박스 바깥 모서리(좌상·우상·우하)로 이동 + 0.78× 축소 + 텍스트 레이어 뒤(z-index 1 < 2) → 짧은 숫자(+3·!·×2)와 부제 가림 0%
   v123(#60153): 자간 +0.08em · 흰 .26em / 검정 .12em 외곽선(3패스 레이어링으로 글자끼리 덮임 0) · 동일 문구 360ms 쿨다운 · 근접 팝업 수직 오프셋
   공개 API: window.CPL_POP = { show(text, sub, kind, x, y), drawCanvas(ctx, text, x, y, opts), KINDS, font }
   kind: hit(웜크림) · crit(허니골드) · combo(딥틸) · dodge(소프트민트/회복) · boom(소프트코랄) · levelup(허니골드/딥틸) */
(function(){
'use strict';
if (window.CPL_POP) return;

var FONT = "'Jalnan','YGJalnan','여기어때 잘난체','Jua','Noto Sans KR',sans-serif";
/* v127(#61353): 웜톤 1톤 팔레트 — 팝업 텍스트에 쓰는 색은 전부 이 12색 안에서만 고른다 */
var OUTER = '#5A4634';      /* 웜브라운 외곽선 */
var OUTER_D = '#4A3728';    /* 웜브라운 딥 — 부제 글씨·그림자 */
var CREAM = '#FFF8EC';      /* 웜크림 내부링 · 일반 데미지 채움 */
var GLOSS = '#FFFDF6';      /* 웜 화이트 젤리 광택 */
var KIND = {
  hit:    { hi: '#FFF8EC', c: '#FFF8EC', lo: '#F3E3C8' }, /* 일반 데미지 — 웜크림 */
  crit:   { hi: '#FCD34D', c: '#FCD34D', lo: '#F59E0B' }, /* 크리티컬 — 허니골드 */
  combo:  { hi: '#14B8A6', c: '#14B8A6', lo: '#0F766E' }, /* 콤보 — 딥틸 */
  dodge:  { hi: '#5EEAD4', c: '#5EEAD4', lo: '#0F766E' }, /* 회복/버프 — 소프트민트→딥틸 */
  boom:   { hi: '#FB7185', c: '#FB7185', lo: '#E05A47' }, /* 피격/경고 — 소프트코랄 */
  levelup:{ hi: '#FCD34D', c: '#FCD34D', lo: '#F59E0B' }  /* 축하 — 허니골드(↔딥틸 교차) */
};
var COLOR_ALT = { levelup: [['#FCD34D', '#F59E0B'], ['#14B8A6', '#0F766E']] };
var STAR_PAL = [['#FCD34D', '#F59E0B'], ['#5EEAD4', '#0F766E'], ['#FB7185', '#E05A47']];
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
  '#cplPopLayer .cplp-main{position:relative;display:inline-flex;align-items:flex-end;justify-content:center;isolation:isolate;line-height:1;white-space:nowrap;font-size:1em;filter:drop-shadow(0 .06em .08em rgba(74,55,40,.30));}',
  '#cplPopLayer .cplp-ch{position:relative;display:inline-block;line-height:1;font-weight:900;color:var(--c,#FFF8EC);letter-spacing:.08em;margin:0;}',
  '@supports ((-webkit-background-clip:text) or (background-clip:text)){#cplPopLayer .cplp-ch{background-image:linear-gradient(180deg,var(--g0,#FFF8EC) 0%,var(--g1,#F3E3C8) 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;}}',
  '#cplPopLayer .cplp-ch::before,#cplPopLayer .cplp-ch::after{content:attr(data-ch);position:absolute;left:0;top:0;color:transparent;pointer-events:none;font-weight:900;line-height:1;letter-spacing:0;}',
  '#cplPopLayer .cplp-ch::before{-webkit-text-stroke:.26em #5A4634;z-index:-2;}',
  '#cplPopLayer .cplp-ch::after{-webkit-text-stroke:.12em #FFF8EC;z-index:-1;}',
  '#cplPopLayer .cplp-sp{display:inline-block;width:.34em;height:1em;}',
  '#cplPopLayer .cplp-gloss{position:absolute;display:block;background:#FFFDF6;border-radius:50%;pointer-events:none;opacity:.94;}',
  '#cplPopLayer .cplp-gloss.g-lg{left:15%;top:9%;width:.125em;height:.09em;transform:rotate(-30deg);}',
  '#cplPopLayer .cplp-gloss.g-sm{left:4%;top:36%;width:.062em;height:.062em;}',
  '#cplPopLayer .cplp-gloss.g-tiny{right:12%;top:13%;width:.052em;height:.052em;}',
  '#cplPopLayer .cplp-star{position:absolute;z-index:-4;display:block;line-height:0;pointer-events:none;filter:drop-shadow(0 .05em .05em rgba(74,55,40,.26));}',
  '#cplPopLayer .cplp-star svg{display:block;width:100%;height:100%;overflow:visible;}',
  '#cplPopLayer .cplp-star.st1{left:-.56em;top:-.44em;width:.655em;height:.655em;transform:rotate(-16deg);}',
  '#cplPopLayer .cplp-star.st2{right:-.52em;top:-.42em;width:.577em;height:.577em;transform:rotate(12deg);}',
  '#cplPopLayer .cplp-star.st3{right:-.76em;bottom:-.42em;width:.718em;height:.718em;transform:rotate(17deg);}',
  '#cplPopLayer .cplp-sub{position:relative;z-index:3;margin-top:.02em;display:inline-block;padding:.16em .62em;border-radius:999px;background:#FFF8EC;color:#4A3728;border:2px solid #5A4634;font-size:.4em;font-weight:900;line-height:1.15;letter-spacing:.02em;white-space:nowrap;box-shadow:0 .12em .3em rgba(74,55,40,.28);}'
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
    '<path d="' + STAR_D + '" fill="#5A4634" stroke="#5A4634" stroke-width="24" stroke-linejoin="round"/>' +
    '<path d="' + STAR_D + '" fill="#FFF8EC" stroke="#FFF8EC" stroke-width="13" stroke-linejoin="round"/>' +
    '<path d="' + STAR_D + '" fill="url(#' + gid + ')" stroke="url(#' + gid + ')" stroke-width="6" stroke-linejoin="round"/>' +
    '<ellipse cx="37" cy="37" rx="9" ry="4.6" fill="#FFFDF6" transform="rotate(-32 37 37)"/>' +
    '</svg>';
}
/* v142: kind 별 크기 위계 — crit(강타) > levelup > combo > boom > hit > dodge(회복·버프) */
var KIND_SCALE = { hit: 1.0, crit: 1.12, combo: 1.08, dodge: 0.96, boom: 1.04, levelup: 1.16 };
function pickSize(text, kind){
  var vw = (typeof window !== 'undefined' && window.innerWidth) || 390;
  var s = Math.round(vw * 0.088); s = Math.max(24, Math.min(46, s));
  s = Math.round(s * (KIND_SCALE[kind] || 1));
  var n = String(text || '').length;
  if (n > 8) s = Math.round(s * Math.max(0.6, 1 - (n - 8) * 0.05));
  if (n > 16) s = Math.round(s * 0.82);
  return Math.max(18, s);
}
/* v127(#61353): kind 별 채움 [위, 아래] — 허니골드·딥틸·소프트민트·소프트코랄·웜크림 */
function fillPair(kind, i){
  var K = KIND[kind] || KIND.hit;
  if (COLOR_ALT[kind]) return COLOR_ALT[kind][i % COLOR_ALT[kind].length];
  return [K.hi, K.lo || K.hi];
}
function charColor(kind, i){
  return fillPair(kind, i)[0];
}

/* ---------------- DOM: show(text, sub, kind, x, y) ---------------- */
function show(text, sub, kind, x, y){
  if (text == null || text === '') return null;
  inject();
  var layer = ensureLayer(); if (!layer) return null;
  var k = KIND[kind] ? kind : 'hit';
  var s = String(text), fs = pickSize(s, k);
  var el = document.createElement('div');
  el.className = 'cplpop'; el.setAttribute('data-kind', k); el.setAttribute('aria-hidden', 'true');
  var inn = document.createElement('div'); inn.className = 'cplp-in'; inn.style.fontSize = fs + 'px';
  var main = document.createElement('div'); main.className = 'cplp-main';
  for (var i = 0; i < s.length; i++) {
    var ch = s.charAt(i);
    if (ch === ' ') { var sp = document.createElement('span'); sp.className = 'cplp-sp'; main.appendChild(sp); continue; }
    var cs = document.createElement('span'); cs.className = 'cplp-ch'; cs.setAttribute('data-ch', ch); cs.textContent = ch;
    var gp = fillPair(k, i);
    cs.style.setProperty('--c', gp[0]);
    cs.style.setProperty('--g0', gp[0]);
    cs.style.setProperty('--g1', gp[1]);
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
  /* v142: 위·아래로 피할 자리가 없으면(화면 끝) 좌우로 미세 분산 — 네 번째 이후 팝이 뭉개지지 않게 */
  if (tries === 3) {
    hit = null;
    for (i = 0; i < active.length; i++) {
      o = active[i]; rec = o._pop; if (!rec || tnow - rec.t > 360) continue;
      if (Math.abs(px - rec.x) < (w + rec.w) / 2 * 0.66 && Math.abs(py - rec.y) < (h + rec.h) / 2 * 0.78) { hit = rec; break; }
    }
    if (hit) {
      var altX = (uid % 2 === 0) ? 1 : -1, sxStep = (w + hit.w) / 2 * 0.72;
      var mx = px + altX * sxStep;
      px = (mx >= hw && mx <= vw - hw) ? mx : Math.max(hw, Math.min(vw - hw, px - altX * sxStep));
    }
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
  ctx.lineWidth = R * 0.46; ctx.strokeStyle = OUTER; ctx.stroke();
  ctx.lineWidth = R * 0.26; ctx.strokeStyle = CREAM; ctx.stroke();
  var g = ctx.createLinearGradient(0, -R, 0, R); g.addColorStop(0, pal[0]); g.addColorStop(1, pal[1]);
  ctx.fillStyle = g; ctx.strokeStyle = g; ctx.lineWidth = R * 0.12; ctx.stroke(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-R * 0.26, -R * 0.34, R * 0.20, R * 0.10, -0.55, 0, Math.PI * 2); ctx.fillStyle = GLOSS; ctx.fill();
  ctx.restore();
}
/* v123(#60153): Canvas 스티커 글씨도 같은 규칙 — 글자별 자간 +0.08em 수동 배치 · 3패스 레이어링
   v127(#61353): 뒤 웜브라운 외곽선(.26em #5A4634) → 웜크림 내부링(.12em #FFF8EC) → 웜 그라데이션 채우기 */
var TRACK = 0.08;
function trackedLayout(ctx, text, size, track){
  var str = String(text), arr = [], w = [], acc = 0, i;
  for (i = 0; i < str.length; i++) { var ch = str.charAt(i); var cw = ctx.measureText(ch).width; arr.push(ch); w.push(cw); acc += cw + (i < str.length - 1 ? size * track : 0); }
  return { arr: arr, w: w, total: acc, gap: size * track };
}
function drawStickerText(ctx, text, cx, cy, size, kind, opts){
  opts = opts || {};
  var track = opts.track == null ? TRACK : opts.track;
  ctx.save();
  ctx.font = (opts.weight || 900) + ' ' + size + 'px ' + FONT;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.miterLimit = 2;
  var L = trackedLayout(ctx, text, size, track), xs = [], acc = cx - L.total / 2, i;
  for (i = 0; i < L.arr.length; i++) { xs.push(acc); acc += L.w[i] + L.gap; }
  function pass(fn){ for (var j = 0; j < L.arr.length; j++) fn(L.arr[j], xs[j], L.w[j], j); }
  ctx.lineWidth = size * 0.26; ctx.strokeStyle = OUTER; pass(function(ch, x){ ctx.strokeText(ch, x, cy); });
  ctx.lineWidth = size * 0.12; ctx.strokeStyle = CREAM; pass(function(ch, x){ ctx.strokeText(ch, x, cy); });
  pass(function(ch, x, w, idx){
    var gp = fillPair(kind, idx);
    var g = ctx.createLinearGradient(0, cy - size * 0.55, 0, cy + size * 0.55);
    g.addColorStop(0, gp[0]); g.addColorStop(1, gp[1]);
    ctx.fillStyle = g; ctx.fillText(ch, x, cy);
  });
  if (opts.gloss !== false) {
    pass(function(ch, x, w, idx){
      if (ch === ' ' || ch === '\u00a0') return;
      ctx.fillStyle = GLOSS;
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
  var kind = KIND[opts.kind] ? opts.kind : 'hit';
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
