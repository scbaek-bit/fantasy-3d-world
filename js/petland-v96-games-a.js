/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v9.6 — 신규 미니게임 A
   1) 펫 붕어빵 타이쿤  2) 펫 블럭 블라스트  3) 펫 애로우 이스케이프  4) 펫 포션 소트 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const V96 = D.V96;
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const P = V96.palette;

/* ================================================================ 공용 게임 런타임 */
const RT = V96.rt = { active: null, G: null, fitList: [] };
V96.mkHud = function(id, title, sub, extraHead){
  let root = document.getElementById(id); if (root) return root;
  root = document.createElement('div'); root.id = id; root.className = 'v96-hud arc-hud v96-theme-' + id;
  root.innerHTML =
    '<div class="v96-screen">' +
      '<div class="v96-head">' +
        '<button type="button" class="v96-exit" data-v96-exit="1">← 나가기</button>' +
        '<div class="v96-title"><b>' + title + '</b><span>' + sub + '</span></div>' +
        '<div class="v96-scorebox"><b class="v96-score">0</b><small class="v96-goal">/ 0</small><span class="v96-tag"></span></div>' +
      '</div>' +
      '<div class="v96-subhead">' + (extraHead || '') + '</div>' +
      '<div class="v96-stage"></div>' +
      '<div class="v96-foot"></div>' +
    '</div>';
  (document.getElementById('arcadePlay') || document.body).appendChild(root);
  root.querySelector('[data-v96-exit]').addEventListener('click', () => { try { UI.arcade.exitGameToHub(); } catch (e) {} });
  return root;
};
V96.mountCanvas = function(root, W_, H_, cls){
  const stage = root.querySelector('.v96-stage');
  let cv = stage.querySelector('canvas');
  if (!cv) { cv = document.createElement('canvas'); cv.className = 'v96-cv ' + (cls || ''); stage.appendChild(cv); }
  cv.style.aspectRatio = W_ + ' / ' + H_;
  cv._lw = W_; cv._lh = H_;
  return cv;
};
V96.fitCanvas = function(cv, W_, H_){
  const st = cv.parentElement; if (!st) return;
  const rw = st.clientWidth - 6, rh = st.clientHeight - 6; if (rw < 10 || rh < 10) return;
  const s = Math.min(rw / W_, rh / H_);
  cv.style.width = Math.max(60, Math.floor(W_ * s)) + 'px'; cv.style.height = Math.max(60, Math.floor(H_ * s)) + 'px';
};
V96.bindTap = function(cv, W_, H_, onDown, onMove, onUp){
  if (cv._v96bound) return; cv._v96bound = true;
  const pt = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W_, y: (e.clientY - r.top) / r.height * H_ }; };
  cv.addEventListener('pointerdown', (e) => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (er) {} const p = pt(e); if (RT.onDown) RT.onDown(p.x, p.y, e); });
  cv.addEventListener('pointermove', (e) => { if (RT.onMove) { const p = pt(e); RT.onMove(p.x, p.y, e); } });
  cv.addEventListener('pointerup', (e) => { if (RT.onUp) { const p = pt(e); RT.onUp(p.x, p.y, e); } });
  cv.addEventListener('pointercancel', (e) => { if (RT.onUp) { const p = pt(e); RT.onUp(p.x, p.y, e); } });
};
V96.ctxOf = function(cv, W_, H_){
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const pw = Math.round(W_ * dpr), ph = Math.round(H_ * dpr);
  if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); return x;
};
V96.startLoop = function(id, G, step){
  G._raf && cancelAnimationFrame(G._raf);
  RT.G = G; RT.active = id;
  let last = performance.now();
  const frame = (ts) => {
    if (!G.active || W.arcade.active !== id) { G._raf = null; return; }
    let dt = (ts - last) / 1000; last = ts; if (!(dt > 0)) dt = 0.016; if (dt > 0.05) dt = 0.05;
    G.t += dt;
    try { if (G._forceEnd && !G.over) { const a = G._forceEnd; G._forceEnd = null; V96.end(id, G, Object.assign({ win: true, stage: G.stage || 1, stars: 3, coins: 120, xp: 24, score: 999, maxCombo: 5 }, a)); } else step(dt); } catch (e) { console.error('[v96 ' + id + ']', e); }
    G._raf = requestAnimationFrame(frame);
  };
  G._raf = requestAnimationFrame(frame);
};
V96.end = function(id, G, r){
  if (G.over) return G.res || null;
  G.over = true;
  const res = D.arcadeResult(id, r) || {};
  G.res = res; G.won = !!r.win; W.arcade.lastResult = res;
  if (r.win) { V96.sfx('win'); V96.confetti(G.root || document.body, 44); } else V96.sfx('err');
  setTimeout(() => { try { if (typeof W.onArcadeEnd === 'function') W.onArcadeEnd(id, res); } catch (e) {} }, r.win ? 520 : 320);
  return res;
};
/* 공통 라운드 백드롭 (원색 버스트 + 물방울/별) */
V96.backdrop = function(x, W_, H_, pal, t){
  const g = x.createLinearGradient(0, 0, 0, H_); g.addColorStop(0, pal[0]); g.addColorStop(1, pal[1]); x.fillStyle = g; x.fillRect(0, 0, W_, H_);
  // 선버스트 레이
  x.save(); x.translate(W_ / 2, H_ * 0.42); x.globalAlpha = 0.16; x.fillStyle = '#ffffff';
  for (let i = 0; i < 12; i++) { x.rotate(TAU / 12 + (t || 0) * 0.04); x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, Math.max(W_, H_) * 0.9, -0.13, 0.13); x.closePath(); x.fill(); }
  x.restore();
  x.save(); x.globalAlpha = 0.12; x.fillStyle = '#ffffff';
  for (let i = 0; i < 16; i++) { const px = ((i * 97) % W_); const py = ((i * 151 + (t || 0) * 12 * (i % 3 + 1)) % H_); const r = 3 + (i % 4) * 2; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); }
  x.restore();
};
/* 공통 라운드 사각형 */
V96.rr = function(x, px, py, w, h, r){ if (!(w > 0) || !(h > 0)) return; r = Math.max(0, Math.min(r, w / 2, h / 2)); x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r); x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath(); };
/* 글로시 타일 (잉크 외곽 + 상단 하이라이트 + 하단 베벨) */
V96.glossy = function(x, px, py, w, h, r, base, light, dark){
  V96.rr(x, px, py + 3, w, h, r); x.fillStyle = dark || 'rgba(20,16,40,.45)'; x.fill();
  V96.rr(x, px, py, w, h, r); x.fillStyle = base; x.fill(); x.lineWidth = 3; x.strokeStyle = P.ink; x.stroke();
  V96.rr(x, px + 4, py + 4, w - 8, Math.max(4, h * 0.34), Math.max(2, r - 2)); x.fillStyle = light || 'rgba(255,255,255,.42)'; x.fill();
};
/* 원형 버튼 탭 판정 */

function v96ActiveCanvas(){
  const map = { bungeo: 'bungeoHud', blockblast: 'blockHud', arrow: 'arrowHud', potionsort: 'potionHud', helix: 'helixHud', tidy: 'tidyHud', tileking: 'tileHud' };
  const id = W.arcade && W.arcade.active; const hid = map[id];
  let cv = hid ? document.querySelector('#' + hid + ' .v96-cv') : null;
  if (!cv) cv = document.querySelector('.v96-hud.on .v96-cv');
  return cv;
}

function inRect(px, py, x, y, w, h){ return px >= x && px <= x + w && py >= y && py <= y + h; }

/* ================================================================ 1) 펫 붕어빵 타이쿤 */
const BF = { G: null };
const BF_FILL = [
  { id: 'bean',    ko: '팥',      color: '#b23a2a', light: '#e8735c', emoji: '●' },
  { id: 'custard', ko: '커스터드', color: '#ffc83d', light: '#fff0a8', emoji: '◆' },
  { id: 'cheese',  ko: '치즈',     color: '#ff9a1f', light: '#ffd58a', emoji: '★' }
];
D.bungeoStage = function(n){
  n = clamp(Math.round(n || 1), 1, 30);
  return { n, molds: n <= 6 ? 4 : 6, time: 46 - Math.min(10, Math.floor(n * 0.25)), goal: 70 + n * 16, vipNeed: 2 + Math.floor(n / 6), seed: 7000 + n * 41 };
};
function bungeoStart(stage){
  const cfg = D.bungeoStage(stage);
  const root = V96.mkHud('bungeoHud', '펫 붕어빵 타이쿤', '반죽 → 소 → 뒤집기 타이밍!', '');
  const W_ = 420, H_ = 560;
  const cv = V96.mountCanvas(root, W_, H_);
  const G = BF.G = { id: 'bungeo', active: true, t: 0, stage, cfg, root, cv, W: W_, H: H_, over: false, won: false, score: 0, time: cfg.time, combo: 0, bestCombo: 0, feverT: 0, feverN: 0, fillIdx: 0, orderDone: 0, molds: [], parts: [], pops: [], res: null, goldenN: 0, burntN: 0 };
  for (let i = 0; i < cfg.molds; i++) G.molds.push({ st: 'empty', t: 0, flipAt: 0, doneAt: 0, fill: null, wob: 0, pop: 0 });
  root.querySelector('.v96-goal').textContent = '/ ' + cfg.goal;
  // 서브헤드: 소 선택 칩 + VIP 주문
  const sub = root.querySelector('.v96-subhead');
  const vipFill = BF_FILL[(stage * 7) % 3];
  G.vip = { fill: vipFill, need: cfg.vipNeed, got: 0 };
  sub.innerHTML = '<div class="v96-fills">' + BF_FILL.map((f, i) => '<button type="button" class="v96-fill' + (i === 0 ? ' on' : '') + '" data-fill="' + i + '" style="--fc:' + f.color + '"><i></i>' + f.ko + '</button>').join('') + '</div>' +
    '<div class="v96-vip" style="--fc:' + vipFill.color + '"><b>VIP 주문</b><span>' + vipFill.ko + ' 붕어빵 <em>' + G.vip.got + '/' + G.vip.need + '</em></span></div>';
  sub.querySelectorAll('[data-fill]').forEach(b => b.addEventListener('click', () => { G.fillIdx = +b.getAttribute('data-fill'); sub.querySelectorAll('[data-fill]').forEach(q => q.classList.toggle('on', q === b)); V96.sfx('select'); }));
  root.querySelector('.v96-foot').innerHTML = '<span>① 틀을 탭해 반죽 붓기 → ② 노란 링 안에서 탭해 뒤집기! ③ 골든 타이밍 = +보너스</span>';
  // 6개 그리드(2×2 / 2×3) 좌표
  // v9.7: 4틀은 일러스트 붕어빵 팬(bungeo-mold-cut.png) 캐비티에 정확히 정렬, 6틀(7스테이지+)은 캐비티 크롭 타일 2×3
  const cols = 2, rows = cfg.molds / 2;
  if (cfg.molds <= 4) {
    const pan = { x: 20, y: 54, w: 380, h: 380 * 640 / 550 };
    const sc = pan.w / 550; const cav = [[158, 165], [395, 165], [158, 340], [395, 340]];
    G.pan = pan; G.grid = { cols, rows, gw: 380, gh: 340, gx: 20, gy: 54, pan: true };
    G.moldRect = (i) => { const c = cav[i % 4]; const cx = pan.x + c[0] * sc, cy = pan.y + c[1] * sc; return { x: cx - 82, y: cy - 56, w: 164, h: 112, cx, cy }; };
  } else {
    const gx = 22, gy = 54, gw = 376, gh = 444, cw = gw / cols, ch = gh / rows;
    G.grid = { cols, rows, gw, gh, gx, gy, pan: false };
    G.moldRect = (i) => { const r = (i / cols) | 0, c = i % cols; const cx = gx + c * cw + cw / 2, cy = gy + r * ch + ch / 2; return { x: gx + c * cw + 8, y: gy + r * ch + 8, w: cw - 16, h: ch - 16, cx, cy }; };
  }
  RT.active = 'bungeo'; RT.onDown = (x, y) => bungeoTap(x, y); RT.onMove = null; RT.onUp = null;
  V96.bindTap(cv, W_, H_, () => {});
  V96.fitCanvas(cv, W_, H_); setTimeout(() => V96.fitCanvas(cv, W_, H_), 60);
  V96.startLoop('bungeo', G, (dt) => bungeoStep(dt));
}
function bungeoTap(x, y){
  const G = BF.G; if (!G || !G.active || G.over) return;
  for (let i = 0; i < G.molds.length; i++) { const r = G.moldRect(i); if (inRect(x, y, r.x, r.y, r.w, r.h)) { bungeoMoldTap(i); return; } }
}
function bungeoMoldTap(i){
  const G = BF.G; if (!G || G.over) return; const m = G.molds[i]; if (!m) return;
  const feverOn = G.feverT > 0;
  if (m.st === 'empty') {
    m.st = 'cooking'; m.t = 0; m.fill = G.fillIdx; m.flipAt = (feverOn ? 1.5 : 2.0) + Math.random() * 0.7; m.doneAt = m.flipAt + (feverOn ? 1.5 : 1.8); m.wob = 1; V96.sfx('pop', 1); V96.haptic(8); G.pops.push({ i, text: '반죽!', c: '#fff' });
  } else if (m.st === 'cooking') {
    const e = m.t;
    if (e >= m.flipAt - 0.55 && e <= m.flipAt + 0.65) {
      m.st = 'flipped'; m.t = 0; m.doneAt = 1.05; m.golden = (e >= m.flipAt - 0.2 && e <= m.flipAt + 0.22); m.wob = 1; m.flipT = 0.28;
      V96.sfx('flip'); V96.sfx('pop', 2); V96.haptic(14);
      G.pops.push({ i, text: m.golden ? 'GOLDEN!' : '뒤집기!', c: m.golden ? '#ffe14a' : '#fff' });
    } else if (e < m.flipAt - 0.55) { V96.sfx('err'); G.pops.push({ i, text: '아직 익지 않았어!', c: '#fff' }); }
    else { bungeoBurn(i); }
  } else if (m.st === 'burnt') {
    m.st = 'empty'; m.t = 0; V96.sfx('cancel'); G.pops.push({ i, text: '비웠어요', c: '#fff' });
  }
}
function bungeoBurn(i){
  const G = BF.G; const m = G.molds[i]; m.st = 'burnt'; m.t = 0; m.wob = 1; G.combo = 0; G.burntN++;
  V96.sfx('err'); G.pops.push({ i, text: '탔어요!', c: '#ffd0c0' });
}
function bungeoCollect(i){
  const G = BF.G; const m = G.molds[i]; m.st = 'empty'; m.t = 0;
  const mult = (G.feverT > 0 ? 2 : 1) * (m.golden ? 2 : 1);
  const best = m.golden || (m.flipAt);
  let pts = (m.golden ? 34 : 22) * mult;
  if (G.vip.fill.id === BF_FILL[m.fill].id) { G.vip.got++; pts += 14; if (G.vip.got >= G.vip.need) { G.vip.got = 0; pts += 40; G.pops.push({ i, text: 'VIP 주문 완성!', c: '#ffe14a' }); V96.sfx('chime'); V96.confetti(G.root, 24); G.orderDone++; } }
  G.score += pts; G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo); if (m.golden) G.goldenN++;
  G.pops.push({ i, text: '+' + pts, c: '#fff7c0' });
  V96.sfx('coin'); V96.haptic(10);
  for (let k = 0; k < 12; k++) G.parts.push({ x: G.moldRect(i).cx, y: G.moldRect(i).cy, vx: rnd(-90, 90), vy: rnd(-160, -30), life: 0.7, max: 0.7, c: ['#ffc83d', '#fff3b0', '#ff8000'][k % 3], r: rnd(2, 5) });
  if (G.combo > 0 && G.combo % 5 === 0 && G.feverT <= 0) { G.feverT = 6.5; G.feverN++; V96.fever(G.root, true, '붕어빵 러시 ×2 · 뒤집기 창 넓어짐!'); }
}
function bungeoStep(dt){
  const G = BF.G; if (!G || !G.active) return;
  if (!G.over) {
    G.time -= dt; if (G.time <= 0) { G.time = 0; V96.end('bungeo', G, { win: G.score >= G.cfg.goal, stage: G.stage, stars: G.score >= G.cfg.goal * 1.5 ? 3 : G.score >= G.cfg.goal * 1.25 ? 2 : G.score >= G.cfg.goal ? 1 : 0, coins: 28 + G.stage * 7 + Math.round(G.score / 5), xp: 18 + G.stage * 3, score: G.score, maxCombo: G.bestCombo }); }
  }
  if (G.feverT > 0) { G.feverT = Math.max(0, G.feverT - dt); if (G.feverT === 0) V96.fever(G.root, false); }
  for (let i = 0; i < G.molds.length; i++) {
    const m = G.molds[i]; m.t += dt; m.wob *= Math.max(0, 1 - dt *6); m.pop = Math.max(0, m.pop - dt); if (m.flipT > 0) m.flipT = Math.max(0, m.flipT - dt);
    if (m.st === 'cooking' && m.t > m.flipAt + 0.65) bungeoBurn(i);
    else if (m.st === 'flipped') { if (m.t >= m.doneAt) { m.pop = 1; bungeoCollect(i); } }
    else if (m.st === 'burnt' && m.t > 1.5) { m.st = 'empty'; m.t = 0; }
  }
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt; }
  G.parts = G.parts.filter(p => p.life > 0);
  for (const q of G.pops) q.t = (q.t || 0) + dt; G.pops = G.pops.filter(q => q.t < 0.9);
  bungeoDraw(); bungeoSync();
}
function bungeoSync(){
  const G = BF.G; if (!G) return; const root = G.root;
  const sc = root.querySelector('.v96-score'); if (sc.textContent !== String(G.score)) sc.textContent = G.score;
  const tag = root.querySelector('.v96-tag'); const txt = Math.ceil(G.time) + '초' + (G.feverT > 0 ? ' · FEVER ×2 ' + G.feverT.toFixed(1) + '초' : '') + (G.combo >= 2 ? ' · 콤보 ×' + G.combo : '');
  if (tag.textContent !== txt) tag.textContent = txt;
  const vip = root.querySelector('.v96-vip em'); if (vip) vip.textContent = G.vip.got + '/' + G.vip.need;
}
function bungeoDraw(){
  const G = BF.G; if (!G) return; const x = V96.ctxOf(G.cv, G.W, G.H);
  V96.backdrop(x, G.W, G.H, ['#ffb02e', '#ff6a1a'], G.t);
  // 타이머 바
  V96.rr(x, 20, 18, 380, 16, 8); x.fillStyle = 'rgba(26,28,32,.55)'; x.fill();
  V96.rr(x, 22, 20, Math.max(0, 376 * (G.time / G.cfg.time)), 12, 6); x.fillStyle = G.time < 10 ? '#ff3d3d' : '#ffe14a'; x.fill();
  // v9.7: 일러스트 캐스트아이언 붕어빵 팬 (4틀 전체 이미지 / 6틀은 캐비티 크롭 타일)
  const gr = G.grid;
  if (gr.pan) {
    const pan = G.pan;
    x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 16; x.shadowOffsetY = 8;
    const okPan = V96.mgDraw(x, 'bungeo-mold-cut', pan.x + pan.w / 2, pan.y + pan.h / 2, pan.w, pan.h);
    x.restore();
    if (!okPan) { V96.rr(x, gr.gx, gr.gy, gr.gw, gr.gh, 24); x.fillStyle = '#3a2a24'; x.fill(); x.lineWidth = 5; x.strokeStyle = P.ink; x.stroke(); }
  } else {
    const src = [[36, 76, 238, 176], [278, 76, 238, 176], [36, 252, 238, 176], [278, 252, 238, 176]];
    for (let i = 0; i < G.molds.length; i++) {
      const r = G.moldRect(i); const q = src[i % 4];
      const ok = V96.mgDrawCrop(x, 'bungeo-mold-cut', q[0], q[1], q[2], q[3], r.cx, r.cy, r.w + 6, r.h + 6);
      if (!ok) { V96.rr(x, r.x, r.y, r.w, r.h, 16); x.fillStyle = '#3a2a24'; x.fill(); x.lineWidth = 3; x.strokeStyle = P.ink; x.stroke(); }
    }
  }
  for (let i = 0; i < G.molds.length; i++) bungeoDrawMold(x, G, i);
  // 파티클
  for (const p of G.parts) { x.globalAlpha = clamp(p.life / p.max, 0, 1); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, TAU); x.fill(); }
  x.globalAlpha = 1;
  for (const q of G.pops) { const r = G.moldRect(q.i); const a = clamp(1 - q.t / 0.9, 0, 1); x.globalAlpha = a; x.font = '800 22px Fredoka, Jua, sans-serif'; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = P.ink; x.strokeText(q.text, r.cx, r.cy - 16 - q.t * 36); x.fillStyle = q.c; x.fillText(q.text, r.cx, r.cy - 16 - q.t * 36); }
  x.globalAlpha = 1;
}
function bungeoDrawMold(x, G, i){
  const m = G.molds[i]; const r = G.moldRect(i); const cx = r.cx, cy = r.cy;
  const R = Math.min(62, r.w * 0.34);
  const fu = m.flipT > 0 ? m.flipT / 0.28 : 0, fs = Math.sin(Math.min(1, fu) * Math.PI);
  const popS = m.pop > 0 ? 1 + 0.24 * Math.sin(Math.min(1, m.pop) * Math.PI) : 1;
  x.save();
  if (m.wob > 0.02) { x.translate(cx, cy); x.rotate(Math.sin(G.t * 47) * 0.05 * m.wob); x.translate(-cx, -cy); }
  if (fs > 0.01 || popS !== 1) { x.translate(cx, cy); x.scale((1 + 0.16 * fs) * popS, (1 - 0.42 * fs) * popS); x.translate(-cx, -cy); }
  const pw = r.w * 0.90, ph = r.h * 0.95;
  if (m.st === 'cooking') {
    // 반죽 → 소가 스며드는 중 (뒤집기 창에서 노란 링)
    const ws = 1 + 0.03 * Math.sin(G.t * 20);
    V96.mgDraw(x, 'bungeo-raw', cx, cy, pw * ws, ph * ws, 0.97);
    const fillC = (BF_FILL[m.fill] || BF_FILL[0]).color;
    x.save(); x.globalAlpha = clamp(m.t / (m.flipAt || 2) * 0.55, 0.10, 0.45); x.fillStyle = fillC; x.beginPath(); x.ellipse(cx - 4, cy + 2, pw * 0.20, ph * 0.17, 0, 0, TAU); x.fill(); x.restore();
  } else if (m.st === 'flipped') {
    if (m.golden) { x.save(); x.shadowColor = '#ffd23a'; x.shadowBlur = 20; V96.mgDraw(x, 'bungeo-golden', cx, cy, pw, ph); x.restore(); }
    else V96.mgDraw(x, 'bungeo-golden', cx, cy, pw, ph);
  } else if (m.st === 'burnt') {
    V96.mgDraw(x, 'bungeo-burnt', cx, cy, pw, ph);
  }
  x.restore();
  // 조리 게이지 / 뒤집기 링
  if (m.st === 'cooking') {
    const p = clamp(m.t / m.flipAt, 0, 1.35);
    x.lineWidth = 7; x.strokeStyle = 'rgba(26,28,32,.55)'; x.beginPath(); x.arc(cx, cy, R, -Math.PI / 2, Math.PI * 1.5); x.stroke();
    x.strokeStyle = p >= 0.84 && p <= 1.32 ? '#ffe14a' : '#ff8000'; x.beginPath(); x.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.min(1, p) * TAU); x.stroke();
    if (p > 0.84 && p < 1.34) { x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, R + 7, -Math.PI / 2, -Math.PI / 2 + TAU); x.stroke(); x.font = '800 18px Jua, sans-serif'; x.textAlign = 'center'; x.lineWidth = 5; x.strokeStyle = P.ink; x.strokeText('뒤집기!', cx, cy + R + 16); x.fillStyle = '#ffe14a'; x.fillText('뒤집기!', cx, cy + R + 16); }
  } else if (m.st === 'burnt') {
    for (let k = 0; k < 3; k++) { x.globalAlpha = 0.5 - k * 0.12; x.fillStyle = '#ddd'; x.beginPath(); x.arc(cx + (k - 1) * 16, cy - R - k * 12 - (G.t * 30 % 20), 9 + k * 3, 0, TAU); x.fill(); } x.globalAlpha = 1;
  } else if (m.st === 'flipped') {
    const p = clamp(m.t / m.doneAt, 0, 1); x.strokeStyle = '#ffe14a'; x.lineWidth = 7; x.beginPath(); x.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + p * TAU); x.stroke();
    if (m.golden) { x.font = '800 16px Fredoka, sans-serif'; x.textAlign = 'center'; x.lineWidth = 5; x.strokeStyle = P.ink; x.strokeText('GOLDEN', cx, cy - R - 4); x.fillStyle = '#ffe14a'; x.fillText('GOLDEN', cx, cy - R - 4); }
  }
  // v9.7 (#41243) 뒤집기/꺼내기 메탈릭 스냅 반짝 링
  if (fs > 0.05) {
    x.save(); x.globalAlpha = fs * 0.8; x.strokeStyle = '#ffffff'; x.lineWidth = 5; x.beginPath(); x.arc(cx, cy, R + 12 + (1 - fu) * 22, 0, TAU); x.stroke();
    x.strokeStyle = '#ffe14a'; x.lineWidth = 2.5; x.beginPath(); x.arc(cx, cy, R + 18 + (1 - fu) * 24, 0, TAU); x.stroke(); x.restore();
  }
  if (m.pop > 0.05) {
    x.save(); x.globalAlpha = Math.min(1, m.pop) * 0.8;
    for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + i; const rr2 = R + 20 + (1 - Math.min(1, m.pop)) * 26; x.fillStyle = k % 2 ? '#fff6a8' : '#ffc83d'; x.beginPath(); x.arc(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2, 4.5 * Math.min(1, m.pop) + 1, 0, TAU); x.fill(); }
    x.restore();
  }
  // v9.7 (#41243) 지글지글 반죽 기포 + 피어오르는 따뜻한 김 (골든 임박 시 풍성, 거의 탐 → 짙은 연기 경고)
  if (m.st === 'cooking') {
    const p = m.t / (m.flipAt || 2);
    for (let k = 0; k < 8; k++) {
      const a2 = k * 0.785 + m.t * 0.9;
      const bx = cx + Math.cos(a2) * (pw * 0.34 + Math.sin(G.t * 5 + k) * 3);
      const by = cy + Math.sin(a2 * 1.3) * (ph * 0.32) + 2;
      const br = 2.0 + (Math.sin(G.t * 16 + k * 2.3) + 1) * 2.2;
      x.save(); x.globalAlpha = 0.8; x.fillStyle = '#fffbe8'; x.strokeStyle = 'rgba(150,90,30,.55)'; x.lineWidth = 1.2;
      x.beginPath(); x.arc(bx, by, br, 0, TAU); x.fill(); x.stroke(); x.restore();
    }
    const nearBurn = p > 1.04; const heat = p > 0.72 ? 1.35 : 1.0; const nW = nearBurn ? 6 : (p > 0.72 ? 6 : 4);
    for (let k = 0; k < nW; k++) {
      const u = ((G.t * (0.42 + k * 0.05) + k * 0.21 + i * 0.17) % 1);
      const wx = cx + Math.sin(u * 5.2 + k * 2.1 + i * 1.3) * (8 + u * 16);
      const wy = cy - r.h * 0.18 - u * (46 + Math.min(1.3, p) * 26);
      const rad = 7 + u * 13;
      const a = (1 - u) * (nearBurn ? 0.58 : 0.42) * heat * Math.min(1, u * 6);
      const grd = x.createRadialGradient(wx, wy, 1, wx, wy, rad);
      if (nearBurn) { grd.addColorStop(0, 'rgba(60,42,34,' + a.toFixed(3) + ')'); grd.addColorStop(1, 'rgba(60,42,34,0)'); }
      else { grd.addColorStop(0, 'rgba(255,247,230,' + a.toFixed(3) + ')'); grd.addColorStop(1, 'rgba(255,247,230,0)'); }
      x.fillStyle = grd; x.beginPath(); x.arc(wx, wy, rad, 0, TAU); x.fill();
    }
  } else if (m.st === 'flipped') {
    for (let k = 0; k < 3; k++) {
      const u = ((G.t * 0.5 + k * 0.33 + i * 0.2) % 1);
      const wx = cx + Math.sin(u * 4 + k * 2 + i) * (10 + u * 14), wy = cy - r.h * 0.16 - u * 44, rad = 6 + u * 12, a = (1 - u) * 0.26 * Math.min(1, u * 6);
      const grd = x.createRadialGradient(wx, wy, 1, wx, wy, rad); grd.addColorStop(0, 'rgba(255,247,230,' + a.toFixed(3) + ')'); grd.addColorStop(1, 'rgba(255,247,230,0)');
      x.fillStyle = grd; x.beginPath(); x.arc(wx, wy, rad, 0, TAU); x.fill();
    }
  }
}
W.startV96_bungeo = bungeoStart;
W.bungeoState = function(){ const G = BF.G; if (!G) return null; return { active: !!G.active, stage: G.stage, score: G.score, goal: G.cfg.goal, time: +G.time.toFixed(1), over: G.over, won: G.won, combo: G.combo, bestCombo: G.bestCombo, feverT: +G.feverT.toFixed(1), golden: G.goldenN, burnt: G.burntN, vip: { fill: G.vip.fill.id, got: G.vip.got, need: G.vip.need }, molds: G.molds.map(m => ({ st: m.st, fill: m.fill, golden: !!m.golden, t: +m.t.toFixed(2), flipAt: +((m.flipAt || 0)).toFixed(2) })), centers: G.molds.map((_, i) => G.moldRect(i)).map(r => ({ x: Math.round(r.cx), y: Math.round(r.cy) })), fillIdx: G.fillIdx }; };
W.stopV96_bungeo = function(){ if (BF.G) { BF.G.active = false; BF.G._raf && cancelAnimationFrame(BF.G._raf); } };

/* ================================================================ 2) 펫 블럭 블라스트 (8×8) */
const BB = { G: null };
const BB_COLS = [
  { c: '#1f8bff', l: '#8fd0ff', d: '#0e4ea8' }, { c: '#ff3d9c', l: '#ffa8d0', d: '#a8135e' }, { c: '#3ddf5a', l: '#a8ffb8', d: '#178a2c' },
  { c: '#ffc83d', l: '#fff2a8', d: '#b07a00' }, { c: '#9c3de8', l: '#d6a8ff', d: '#5a1a94' }, { c: '#ff8000', l: '#ffc98a', d: '#a84a00' }, { c: '#3de0ff', l: '#c0f6ff', d: '#0e88a8' }
];
/* v9.7: Kenney Puzzle Pack 2 보석 블럭 스프라이트 (색 인덱스 1..7 → 6종 PNG + 사이언 폴백) */
const BB_SPR = [null, 'block-blue', 'block-pink', 'block-green', 'block-yellow', 'block-red', 'block-orange', 'block-blue'];
function bbBlockImg(x, v, px, py, w, h, alpha){
  const name = BB_SPR[v];
  if (name && V96.mgDraw(x, name, px + w / 2, py + h / 2, w, h, alpha == null ? 1 : alpha)) return true;
  const C = BB_COLS[v - 1]; V96.glossy(x, px, py, w, h, Math.min(9, w * 0.22), C.c, C.l, C.d); return false;
}
const BB_SHAPES = [
  { w: 1, h: 1, cells: [[0, 0]] }, { w: 2, h: 1, cells: [[0, 0], [0, 1]] }, { w: 3, h: 1, cells: [[0, 0], [0, 1], [0, 2]] },
  { w: 4, h: 1, cells: [[0, 0], [0, 1], [0, 2], [0, 3]] }, { w: 1, h: 2, cells: [[0, 0], [1, 0]] }, { w: 1, h: 3, cells: [[0, 0], [1, 0], [2, 0]] },
  { w: 1, h: 4, cells: [[0, 0], [1, 0], [2, 0], [3, 0]] }, { w: 2, h: 2, cells: [[0, 0], [0, 1], [1, 0], [1, 1]] },
  { w: 3, h: 2, cells: [[0, 0], [0, 1], [0, 2], [1, 1]] }, { w: 2, h: 2, cells: [[0, 0], [0, 1], [1, 1]] },
  { w: 2, h: 2, cells: [[0, 1], [1, 0], [1, 1]] }, { w: 3, h: 2, cells: [[0, 0], [1, 0], [1, 1], [1, 2]] },
  { w: 2, h: 3, cells: [[0, 1], [1, 0], [1, 1], [2, 0]] }, { w: 3, h: 1, cells: [[0, 0], [0, 1], [0, 2]] }, { w: 2, h: 3, cells: [[0, 0], [0, 1], [1, 0], [2, 0]] }
];
D.blockStage = function(n){
  n = clamp(Math.round(n || 1), 1, 30);
  return { n, goal: 2200 + n * 520, seed: 8100 + n * 29 };
};
function bbNewShapes(G){
  const out = []; for (let i = 0; i < 3; i++) { const s = BB_SHAPES[(Math.random() * BB_SHAPES.length) | 0]; out.push({ shape: s, color: 1 + ((Math.random() * BB_COLS.length) | 0) }); } return out;
}
function blockStart(stage){
  const cfg = D.blockStage(stage);
  const root = V96.mkHud('blockHud', '펫 블럭 블라스트', '8×8 로열 블루 보드 · 한 줄 가득 = 콤보 폭발!', '');
  const W_ = 420, H_ = 600;
  const cv = V96.mountCanvas(root, W_, H_);
  const G = BB.G = { id: 'blockblast', active: true, t: 0, stage, cfg, root, cv, W: W_, H: H_, over: false, won: false, score: 0, grid: new Array(64).fill(0), tray: bbNewShapes(), sel: -1, combo: 0, bestCombo: 0, lines: 0, clears: 0, flash: [], pops: [], parts: [], res: null, placed: 0, allClearN: 0, shake: 0 };
  G.cell = 42; G.gx = 42; G.gy = 30;
  root.querySelector('.v96-goal').textContent = '/ ' + cfg.goal;
  root.querySelector('.v96-subhead').innerHTML = '<div class="v96-hintbar"><b>① 아래 블럭 선택 → ② 보드에 탭!</b><span class="v96-combo-lbl"></span></div>';
  root.querySelector('.v96-foot').innerHTML = '<span>가로·세로 한 줄을 가득 채우면 네온 글로우와 함께 폭발 · 동시에 2줄 = 레인보우 블래스트!</span>';
  RT.active = 'blockblast'; RT.onDown = (x, y) => blockTap(x, y); RT.onMove = null; RT.onUp = null;
  V96.bindTap(cv, W_, H_, () => {});
  V96.fitCanvas(cv, W_, H_); setTimeout(() => V96.fitCanvas(cv, W_, H_), 60);
  V96.startLoop('blockblast', G, (dt) => blockStep(dt));
}
function bbTrayRects(G){ const y = 388; const slot = 128; const x0 = (420 - slot * 3) / 2; return G.tray.map((_, i) => ({ x: x0 + i * slot + 6, y, w: slot - 12, h: 150, cx: x0 + i * slot + slot / 2, cy: y + 75 })); }
function bbCanPlace(G, shape, aR, aC){
  if (aR < 0 || aC < 0 || aR + shape.h > 8 || aC + shape.w > 8) return false;
  for (const [r, c] of shape.cells) if (G.grid[(aR + r) * 8 + (aC + c)]) return false;
  return true;
}
function bbAnyFit(G){
  return G.tray.some(t => { if (!t) return false; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (bbCanPlace(G, t.shape, r, c)) return true; return false; });
}
function bbPreviewLines(G, shape, aR, aC){
  const tmp = G.grid.slice(); for (const [r, c] of shape.cells) tmp[(aR + r) * 8 + (aC + c)] = 1;
  const rows = [], cols = [];
  for (let r = 0; r < 8; r++) { let full = true; for (let c = 0; c < 8; c++) if (!tmp[r * 8 + c]) { full = false; break; } if (full) rows.push(r); }
  for (let c = 0; c < 8; c++) { let full = true; for (let r = 0; r < 8; r++) if (!tmp[r * 8 + c]) { full = false; break; } if (full) cols.push(c); }
  return { rows, cols };
}
function blockTap(x, y){
  const G = BB.G; if (!G || !G.active || G.over) return;
  const tr = bbTrayRects(G);
  for (let i = 0; i < 3; i++) if (G.tray[i] && inRect(x, y, tr[i].x, tr[i].y, tr[i].w, tr[i].h)) { G.sel = G.sel === i ? -1 : i; V96.sfx('select'); V96.haptic(6); return; }
  if (G.sel < 0 || !G.tray[G.sel]) return;
  const c = Math.floor((x - G.gx) / G.cell), r = Math.floor((y - G.gy) / G.cell);
  if (r < 0 || r >= 8 || c < 0 || c >= 8) return;
  const sh = G.tray[G.sel].shape;
  // (r,c)를 덮도록 놓을 수 있는 가장 중앙에 가까운 앵커 선택
  let best = null, bestD = 1e9;
  for (let dr = 0; dr < sh.h; dr++) for (let dc = 0; dc < sh.w; dc++) {
    if (!sh.cells.some(q => q[0] === dr && q[1] === dc)) continue;
    const aR = r - dr, aC = c - dc;
    if (!bbCanPlace(G, sh, aR, aC)) continue;
    const d = Math.abs((aR + (sh.h - 1) / 2) - r) + Math.abs((aC + (sh.w - 1) / 2) - c);
    if (d < bestD) { bestD = d; best = { aR, aC }; }
  }
  if (!best) { G.shake = 0.5; V96.sfx('err'); V96.haptic(20); return; }
  bbPlace(G, G.sel, best.aR, best.aC);
}
function bbPlace(G, ti, aR, aC){
  const t = G.tray[ti]; const col = t.color; const sh = t.shape;
  for (const [r, c] of sh.cells) { G.grid[(aR + r) * 8 + (aC + c)] = col; G.pops.push({ r: aR + r, c: aC + c, t: 0 }); }
  G.tray[ti] = null; G.sel = -1; G.placed++; V96.sfx('flip'); V96.haptic(10);
  G.score += sh.cells.length * 12;
  const rows = [], cols = [];
  for (let r = 0; r < 8; r++) { let full = true; for (let c = 0; c < 8; c++) if (!G.grid[r * 8 + c]) { full = false; break; } if (full) rows.push(r); }
  for (let c = 0; c < 8; c++) { let full = true; for (let r = 0; r < 8; r++) if (!G.grid[r * 8 + c]) { full = false; break; } if (full) cols.push(c); }
  const nLines = rows.length + cols.length;
  if (nLines > 0) {
    G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo); G.lines += nLines; G.clears++;
    const mult = G.combo + (nLines - 1) * 0.5; const gain = Math.round((nLines * 120 + nLines * nLines * 30) * mult);
    G.score += gain;
    for (const r of rows) for (let c = 0; c < 8; c++) { const i = r * 8 + c; if (G.grid[i]) { G.flash.push({ r, c, t: 0.32 }); bbBurst(G, r, c, BB_COLS[G.grid[i] - 1].c); } G.grid[i] = 0; }
    for (const c of cols) for (let r = 0; r < 8; r++) { const i = r * 8 + c; if (G.grid[i]) { G.flash.push({ r, c, t: 0.32 }); bbBurst(G, r, c, BB_COLS[G.grid[i] - 1].c); } G.grid[i] = 0; }
    G.shake = 0.45 + Math.min(0.4, nLines * 0.12);
    V96.haptic(24); if (nLines >= 2) { V96.sfx('boom'); V96.confetti(G.root, 30); V96.banner(G.root, nLines >= 3 ? 'RAINBOW COMBO ×' + G.combo + '!' : 'DOUBLE BLAST!', 'fever'); } else { V96.sfx('pop', 3); V96.banner(G.root, 'BLAST! ×' + G.combo, ''); }
    G.comboPulse = 0.7;
  } else { G.combo = 0; }
  // 올클리어
  if (G.grid.every(v => !v)) { G.allClearN++; G.score += 500; V96.confetti(G.root, 60); V96.sfx('fever'); V96.banner(G.root, 'ALL CLEAR! +500', 'fever'); }
  // 트레이 리필
  if (G.tray.every(x => !x)) G.tray = bbNewShapes(G);
  if (G.score >= G.cfg.goal) { V96.end('blockblast', G, { win: true, stage: G.stage, stars: G.score >= G.cfg.goal * 1.35 ? 3 : G.score >= G.cfg.goal * 1.15 ? 2 : 1, coins: 30 + G.stage * 7 + Math.round(G.score / 60), xp: 18 + G.stage * 3, score: G.score, maxCombo: G.bestCombo }); return; }
  if (!bbAnyFit(G)) { V96.end('blockblast', G, { win: false, stage: G.stage, stars: 0, coins: 10 + G.stage * 2, xp: 8 + G.stage, score: G.score, maxCombo: G.bestCombo }); return; }
  if (G.tray.every(x => !x)) G.tray = bbNewShapes(G);
}
function bbBurst(G, r, c, col){ const cx = G.gx + c * G.cell + G.cell / 2, cy = G.gy + r * G.cell + G.cell / 2; for (let k = 0; k < 6; k++) G.parts.push({ x: cx, y: cy, vx: rnd(-120, 120), vy: rnd(-160, 40), life: 0.6, max: 0.6, c: col, r: rnd(2, 5) }); }
function blockStep(dt){
  const G = BB.G; if (!G || !G.active) return;
  G.shake = Math.max(0, G.shake - dt); G.comboPulse = Math.max(0, (G.comboPulse || 0) - dt);
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; } G.parts = G.parts.filter(p => p.life > 0);
  for (const f of G.flash) f.t -= dt; G.flash = G.flash.filter(f => f.t > 0);
  for (const p of G.pops) p.t += dt; G.pops = G.pops.filter(p => p.t < 0.28);
  blockDraw();
  const sc = G.root.querySelector('.v96-score'); if (sc.textContent !== String(G.score)) sc.textContent = G.score;
  const cl = G.root.querySelector('.v96-combo-lbl'); const ct = G.combo >= 2 ? '콤보 ×' + G.combo : (G.combo === 1 ? '콤보 시작!' : '블럭을 놓아 보세요'); if (cl.textContent !== ct) cl.textContent = ct;
  const tag = G.root.querySelector('.v96-tag'); const tt = '배치 ' + G.placed + ' · 줄 ' + G.lines; if (tag.textContent !== tt) tag.textContent = tt;
}
function blockDraw(){
  const G = BB.G; if (!G) return; const x = V96.ctxOf(G.cv, G.W, G.H);
  V96.backdrop(x, G.W, G.H, ['#1a3f9c', '#0d1e5c'], G.t);
  x.save(); if (G.shake > 0) x.translate(Math.sin(G.t * 70) * 5 * G.shake, Math.cos(G.t * 60) * 3 * G.shake);
  const cell = G.cell, gx = G.gx, gy = G.gy;
  // 보드 프레임 (로열 블루 네온)
  V96.rr(x, gx - 12, gy - 12, 8 * cell + 24, 8 * cell + 24, 24); x.fillStyle = '#08143c'; x.fill(); x.lineWidth = 5; x.strokeStyle = '#3de0ff'; x.shadowColor = '#3de0ff'; x.shadowBlur = 18; x.stroke(); x.shadowBlur = 0;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const px = gx + c * cell, py = gy + r * cell;
    V96.rr(x, px + 2, py + 2, cell - 4, cell - 4, 8); x.fillStyle = ((r + c) % 2 ? '#12307a' : '#163a8e'); x.fill();
    const v = G.grid[r * 8 + c];
    if (v) { const sc = 1 + (G.pops.some(p => p.r === r && p.c === c) ? 0.12 : 0); x.save(); x.translate(px + cell / 2, py + cell / 2); x.scale(sc, sc); bbBlockImg(x, v, -cell / 2 + 1, -cell / 2 + 1, cell - 2, cell - 2, 1); x.restore(); }
  }
  // 선택 블럭 미리보기 글로우 (같은 줄 완성 라인 하이라이트)
  if (G.sel >= 0 && G.tray[G.sel]) {
    const sh = G.tray[G.sel].shape; const C = BB_COLS[G.tray[G.sel].color - 1];
    // 가능한 배치의 완성 줄 미리보기: 가장 좋은 앵커 하나
    let best = null, bestN = -1;
    for (let r = 0; r <= 8 - sh.h; r++) for (let c = 0; c <= 8 - sh.w; c++) { if (!bbCanPlace(G, sh, r, c)) continue; const pv = bbPreviewLines(G, sh, r, c); const n = pv.rows.length + pv.cols.length; if (n > bestN) { bestN = n; best = { r, c, pv }; } }
    if (best) {
      for (const r of best.pv.rows) { V96.rr(x, gx + 2, gy + r * cell + 2, 8 * cell - 4, cell - 4, 8); x.fillStyle = 'rgba(61,224,255,.28)'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#3de0ff'; x.stroke(); }
      for (const c of best.pv.cols) { V96.rr(x, gx + c * cell + 2, gy + 2, cell - 4, 8 * cell - 4, 8); x.fillStyle = 'rgba(61,224,255,.28)'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#3de0ff'; x.stroke(); }
      for (const [rr, cc] of sh.cells) bbBlockImg(x, G.tray[G.sel].color, gx + (best.c + cc) * cell + 2, gy + (best.r + rr) * cell + 2, cell - 4, cell - 4, 0.42);
    }
  }
  // 우주 배경 별
  x.globalAlpha = 0.5; for (let i = 0; i < 18; i++) { const sx = (i * 53 + 20) % 420, sy = (i * 37 + 6) % 600; x.fillStyle = ['#3de0ff', '#ff3d9c', '#ffc83d', '#fff'][i % 4]; x.beginPath(); x.arc(sx, sy, 1.5 + (i % 2), 0, TAU); x.fill(); } x.globalAlpha = 1;
  // 트레이
  const tr = bbTrayRects(G);
  for (let i = 0; i < 3; i++) {
    const t = G.tray[i]; const r = tr[i];
    V96.rr(x, r.x, r.y, r.w, r.h, 18); x.fillStyle = G.sel === i ? '#2a5fd0' : '#0d2466'; x.fill(); x.lineWidth = 4; x.strokeStyle = G.sel === i ? '#ffc83d' : '#3de0ff'; x.stroke();
    if (!t) continue;
    const sz = 26; const sh = t.shape;
    const ox = r.cx - sh.w * sz / 2, oy = r.cy - sh.h * sz / 2 - 6;
    for (const [rr, cc] of sh.cells) bbBlockImg(x, t.color, ox + cc * sz + 1, oy + rr * sz + 1, sz - 2, sz - 2, 1);
  }
  // 파티클/플래시
  for (const f of G.flash) { const px = gx + f.c * cell, py = gy + f.r * cell; V96.rr(x, px + 1, py + 1, cell - 2, cell - 2, 8); x.fillStyle = 'rgba(255,255,255,' + clamp(f.t / 0.32, 0, 1) * 0.85 + ')'; x.fill(); }
  for (const p of G.parts) { x.globalAlpha = clamp(p.life / p.max, 0, 1); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, TAU); x.fill(); } x.globalAlpha = 1;
  x.restore();
}
W.startV96_blockblast = blockStart;
W.blockState = function(){ const G = BB.G; if (!G) return null; return { active: !!G.active, stage: G.stage, score: G.score, goal: G.cfg.goal, over: G.over, won: G.won, combo: G.combo, lines: G.lines, placed: G.placed, allClear: G.allClearN, sel: G.sel, grid: G.grid.slice(), tray: G.tray.map(t => t ? { w: t.shape.w, h: t.shape.h, cells: t.shape.cells, color: t.color } : null), board: { gx: G.gx, gy: G.gy, cell: G.cell }, trayRects: bbTrayRects(G).map(r => ({ x: Math.round(r.cx), y: Math.round(r.cy) })) }; };
W.stopV96_blockblast = function(){ if (BB.G) { BB.G.active = false; BB.G._raf && cancelAnimationFrame(BB.G._raf); } };

/* ================================================================ 3) 펫 애로우 이스케이프 */
const AW = { G: null };
const AW_DIRS = [{ id: 'up', dr: -1, dc: 0, ko: '위', c: '#3de0ff', l: '#c0f6ff', d: '#0e88a8' }, { id: 'right', dr: 0, dc: 1, ko: '오른쪽', c: '#ff8000', l: '#ffc98a', d: '#a84a00' }, { id: 'down', dr: 1, dc: 0, ko: '아래', c: '#ff3d9c', l: '#ffa8d0', d: '#a8135e' }, { id: 'left', dr: 0, dc: -1, ko: '왼쪽', c: '#3ddf5a', l: '#a8ffb8', d: '#178a2c' }];
D.arrowStage = function(n){
  n = clamp(Math.round(n || 1), 1, 30);
  const size = n <= 4 ? 5 : n <= 10 ? 6 : n <= 18 ? 7 : 8;
  return { n, size, seed: 9100 + n * 53, par: size * size * 2 };
};
function awGen(size){
  // 역순 구성: 마지막에 놓인(먼저 탈출하는) 블록부터 — 자신의 진행 방향 경로가 비어 있을 때만 배치
  const grid = new Array(size * size).fill(null); const empties = [];
  for (let i = 0; i < size * size; i++) empties.push(i);
  for (let i = empties.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = empties[i]; empties[i] = empties[j]; empties[j] = t; }
  const cells = empties.slice(0, Math.round(size * size * (size <= 6 ? 0.62 : 0.54)));
  const order = [];
  // place in order: empties; for each candidate cell check direction path free among already placed
  const placedSet = new Set();
  for (const idx of cells) {
    const r = (idx / size) | 0, c = idx % size; const dirs = [];
    for (let d = 0; d < 4; d++) {
      const dir = AW_DIRS[d]; let ok = true, rr = r + dir.dr, cc = c + dir.dc;
      while (rr >= 0 && rr < size && cc >= 0 && cc < size) { if (grid[rr * size + cc]) { ok = false; break; } rr += dir.dr; cc += dir.dc; }
      if (ok) dirs.push(d);
    }
    if (!dirs.length) continue;
    const d = dirs[(Math.random() * dirs.length) | 0];
    grid[idx] = { dir: d, hue: (Math.random() * 6) | 0, fly: null }; placedSet.add(idx);
  }
  // 비어버린 칸은 다시 채움(실패 시 두 번 시도)
  if (placedSet.size < Math.round(size * size * 0.4)) return awGen(size);
  return { grid, size, total: placedSet.size };
}
function arrowStart(stage){
  const cfg = D.arrowStage(stage);
  const root = V96.mkHud('arrowHud', '펫 애로우 이스케이프', '화살표 방향이 막혀 있지 않으면 쌩— 탈출!', '');
  const W_ = 420, H_ = 560;
  const cv = V96.mountCanvas(root, W_, H_);
  const gen = awGen(cfg.size);
  const G = AW.G = { id: 'arrow', active: true, t: 0, stage, cfg, root, cv, W: W_, H: H_, over: false, won: false, score: 0, grid: gen.grid, size: gen.size, total: gen.total, left: gen.total, chain: 0, bestChain: 0, taps: 0, misses: 0, flying: [], parts: [], pops: [], shake: null, res: null };
  G.board = { x: (420 - 364) / 2, y: 60, cell: Math.floor(364 / G.size), pad: 6 }; G.board.size = G.board.cell * G.size;
  root.querySelector('.v96-goal').textContent = '/ ' + G.total;
  root.querySelector('.v96-subhead').innerHTML = '<div class="v96-hintbar"><b>탭 = 탈출!</b><span class="v96-combo-lbl">연쇄 탈출 콤보를 노려 보세요</span></div>';
  root.querySelector('.v96-foot').innerHTML = '<span>진행 방향으로 다른 블럭이 없어야 날아가요 · 막혀 있으면 흔들! 길을 먼저 뚫어 주세요</span>';
  RT.active = 'arrow'; RT.onDown = (x, y) => arrowTap(x, y); RT.onMove = null; RT.onUp = null;
  V96.bindTap(cv, W_, H_, () => {});
  V96.fitCanvas(cv, W_, H_); setTimeout(() => V96.fitCanvas(cv, W_, H_), 60);
  V96.startLoop('arrow', G, (dt) => arrowStep(dt));
}
function arrowTap(x, y){
  const G = AW.G; if (!G || !G.active || G.over) return;
  const b = G.board; const c = Math.floor((x - b.x) / b.cell), r = Math.floor((y - b.y) / b.cell);
  if (r < 0 || r >= G.size || c < 0 || c >= G.size) return;
  const i = r * G.size + c; const cell = G.grid[i]; if (!cell || cell.fly) return;
  G.taps++;
  const dir = AW_DIRS[cell.dir]; let rr = r + dir.dr, cc = c + dir.dc; let blocked = false;
  while (rr >= 0 && rr < G.size && cc >= 0 && cc < G.size) { if (G.grid[rr * G.size + cc]) { blocked = true; break; } rr += dir.dr; cc += dir.dc; }
  if (blocked) { G.misses++; G.chain = 0; G.shake = { i, t: 0.35 }; V96.sfx('err'); V96.haptic(18); G.pops.push({ x: b.x + c * b.cell + b.cell / 2, y: b.y + r * b.cell + 10, text: '막혔어!', c: '#ffd0c0', t: 0 }); return; }
  G.grid[i] = null; G.left--; G.chain++; G.bestChain = Math.max(G.bestChain, G.chain);
  const pts = 10 + (G.chain - 1) * 6; G.score += pts;
  G.flying.push({ x: b.x + c * b.cell + b.cell / 2, y: b.y + r * b.cell + b.cell / 2, dir: cell.dir, hue: cell.hue, t: 0, pts });
  V96.sfx('pop', Math.min(4, G.chain)); V96.haptic(8 + Math.min(12, G.chain * 2));
  for (let k = 0; k < 6; k++) G.parts.push({ x: b.x + c * b.cell + b.cell / 2, y: b.y + r * b.cell + b.cell / 2, vx: rnd(-90, 90) - dir.dc * 140, vy: rnd(-90, 90) - dir.dr * 140, life: 0.5, max: 0.5, c: dir.c, r: rnd(2, 4) });
  if (G.chain >= 3) { V96.banner(G.root, 'CHAIN ×' + G.chain + '!', G.chain >= 6 ? 'fever' : ''); if (G.chain >= 5) V96.confetti(G.root, 20); }
  if (G.left <= 0) {
    V96.end('arrow', G, { win: true, stage: G.stage, stars: G.misses === 0 ? 3 : G.misses <= 2 ? 2 : 1, coins: 30 + G.stage * 7 + G.bestChain * 4, xp: 18 + G.stage * 3, score: G.score + G.cfg.par, maxCombo: G.bestChain });
  }
}
function arrowStep(dt){
  const G = AW.G; if (!G || !G.active) return; G.t += dt;
  for (const f of G.flying) f.t += dt; G.flying = G.flying.filter(f => f.t < 0.5);
  if (G.shake) G.shake.t -= dt; if (G.shake && G.shake.t <= 0) G.shake = null;
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; } G.parts = G.parts.filter(p => p.life > 0);
  for (const p of G.pops) p.t += dt; G.pops = G.pops.filter(p => p.t < 0.8);
  arrowDraw();
  const sc = G.root.querySelector('.v96-score'); if (sc.textContent !== String(G.score)) sc.textContent = G.score;
  const tag = G.root.querySelector('.v96-tag'); const tt = '남은 블럭 ' + G.left + (G.chain >= 2 ? ' · 콤보 ×' + G.chain : ''); if (tag.textContent !== tt) tag.textContent = tt;
  const cl = G.root.querySelector('.v96-combo-lbl'); const ct = G.bestChain >= 2 ? '최고 연쇄 ×' + G.bestChain : '연쇄 탈출 콤보를 노려 보세요'; if (cl.textContent !== ct) cl.textContent = ct;
}
function awArrow(x, cx, cy, sz, dirIdx){
  const dir = AW_DIRS[dirIdx]; x.save(); x.translate(cx, cy); x.rotate(Math.atan2(dir.dr, dir.dc));
  x.fillStyle = '#fff'; x.strokeStyle = P.ink; x.lineWidth = 3; x.lineJoin = 'round';
  const s = sz * 0.3; x.beginPath(); x.moveTo(s, 0); x.lineTo(-s * 0.55, -s * 0.8); x.lineTo(-s * 0.2, 0); x.lineTo(-s * 0.55, s * 0.8); x.closePath(); x.fill(); x.stroke();
  x.restore();
}
function arrowDraw(){
  const G = AW.G; if (!G) return; const x = V96.ctxOf(G.cv, G.W, G.H);
  V96.backdrop(x, G.W, G.H, ['#2fd07a', '#0b7a46'], G.t);
  const b = G.board; const cell = b.cell;
  x.save(); if (G.shake) x.translate(Math.sin(G.t * 80) * 6, 0);
  V96.rr(x, b.x - 10, b.y - 10, b.size + 20, b.size + 20, 24); x.fillStyle = '#064a2c'; x.fill(); x.lineWidth = 5; x.strokeStyle = '#1a1c20'; x.stroke();
  for (let r = 0; r < G.size; r++) for (let c = 0; c < G.size; c++) {
    const px = b.x + c * cell, py = b.y + r * cell;
    V96.rr(x, px + 2, py + 2, cell - 4, cell - 4, 10); x.fillStyle = ((r + c) % 2 ? '#0f8a52' : '#0c7d49'); x.fill();
    const ce = G.grid[r * G.size + c]; if (!ce) continue;
    const dir = AW_DIRS[ce.dir]; const wob = G.shake && G.shake.i === r * G.size + c ? Math.sin(G.shake.t * 90) * 5 : 0;
    x.save(); x.translate(wob, 0);
    V96.glossy(x, px + 5, py + 5, cell - 10, cell - 10, 12, dir.c, dir.l, dir.d);
    awArrow(x, px + cell / 2, py + cell / 2, cell * 0.86, ce.dir);
    x.restore();
  }
  for (const f of G.flying) {
    const dir = AW_DIRS[f.dir]; const dist = f.t * 620; const px = f.x + dir.dc * dist, py = f.y + dir.dr * dist; const a = clamp(1 - f.t / 0.5, 0, 1);
    x.globalAlpha = a; x.fillStyle = dir.c; x.beginPath(); x.arc(px, py, cell * 0.32, 0, TAU); x.fill();
    for (let k = 1; k <= 3; k++) { x.globalAlpha = a * (0.4 - k * 0.1); x.beginPath(); x.arc(px - dir.dc * k * 18, py - dir.dr * k * 18, cell * (0.28 - k * 0.05), 0, TAU); x.fill(); }
    x.globalAlpha = a; x.font = '800 20px Fredoka, sans-serif'; x.textAlign = 'center'; x.lineWidth = 5; x.strokeStyle = P.ink; x.strokeText('+' + f.pts, px, py - 20); x.fillStyle = '#fff'; x.fillText('+' + f.pts, px, py - 20);
    x.globalAlpha = 1;
  }
  for (const p of G.parts) { x.globalAlpha = clamp(p.life / p.max, 0, 1); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, TAU); x.fill(); } x.globalAlpha = 1;
  for (const q of G.pops) { x.globalAlpha = clamp(1 - q.t / 0.8, 0, 1); x.font = '800 22px Jua, sans-serif'; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = P.ink; x.strokeText(q.text, q.x, q.y - q.t * 30); x.fillStyle = q.c; x.fillText(q.text, q.x, q.y - q.t * 30); x.globalAlpha = 1; }
  x.restore();
}
W.startV96_arrow = arrowStart;
W.arrowState = function(){ const G = AW.G; if (!G) return null; return { active: !!G.active, stage: G.stage, size: G.size, score: G.score, left: G.left, total: G.total, chain: G.chain, bestChain: G.bestChain, taps: G.taps, misses: G.misses, over: G.over, won: G.won, grid: G.grid.map(c => c ? { dir: c.dir } : null), board: G.board }; };
W.stopV96_arrow = function(){ if (AW.G) { AW.G.active = false; AW.G._raf && cancelAnimationFrame(AW.G._raf); } };

/* ================================================================ 4) 펫 포션 소트 */
const PT = { G: null };
const PT_COLORS = [
  { c: '#ff3d9c', l: '#ffa8d0', d: '#a8135e', ko: '딸기' }, { c: '#3de0ff', l: '#c0f6ff', d: '#0e88a8', ko: '소다' }, { c: '#ffc83d', l: '#fff2a8', d: '#b07a00', ko: '레몬' },
  { c: '#3ddf5a', l: '#a8ffb8', d: '#178a2c', ko: '민트' }, { c: '#9c3de8', l: '#d6a8ff', d: '#5a1a94', ko: '포도' }, { c: '#ff8000', l: '#ffc98a', d: '#a84a00', ko: '오렌지' }, { c: '#e8232e', l: '#ff9a9a', d: '#8a0a12', ko: '체리' }
];
D.potionStage = function(n){
  n = clamp(Math.round(n || 1), 1, 30);
  const colors = n <= 3 ? 4 : n <= 10 ? 5 : n <= 20 ? 6 : 7;
  const tubes = colors + 2;
  return { n, colors, tubes, cap: 4, moves: 34 + Math.floor((30 - n) / 2), seed: 10100 + n * 61 };
};
function ptGen(colors, tubes, cap){
  for (let attempt = 0; attempt < 60; attempt++) {
    const balls = []; for (let c = 0; c < colors; c++) for (let k = 0; k < cap; k++) balls.push(c);
    for (let i = balls.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = balls[i]; balls[i] = balls[j]; balls[j] = t; }
    const arr = []; for (let t = 0; t < tubes; t++) arr.push(t < colors ? balls.slice(t * cap, (t + 1) * cap) : []);
    // 이미 완성된 관/4개 연속 같은색 방지
    const done = arr.filter(a => a.length === cap && a.every(v => v === a[0])).length;
    if (done > 0) continue;
    if (arr.some(a => a.length >= 3 && a[a.length - 1] === a[a.length - 2] && a[a.length - 2] === a[a.length - 3])) continue;
    return arr;
  }
  const balls = []; for (let c = 0; c < colors; c++) for (let k = 0; k < cap; k++) balls.push(c);
  const arr = []; for (let t = 0; t < tubes; t++) arr.push(t < colors ? balls.slice(t * cap, (t + 1) * cap) : []); return arr;
}
function potionStart(stage){
  const cfg = D.potionStage(stage);
  const root = V96.mkHud('potionHud', '펫 포션 소트', '같은 색 포션끼리 부어 정렬 · 가득 차면 뽕!', '');
  const W_ = 420, H_ = 560;
  const cv = V96.mountCanvas(root, W_, H_);
  const G = PT.G = { id: 'potionsort', active: true, t: 0, stage, cfg, root, cv, W: W_, H: H_, over: false, won: false, score: 0, tubes: ptGen(cfg.colors, cfg.tubes, cfg.cap), sel: -1, moves: cfg.moves, doneTubes: 0, combo: 0, bestCombo: 0, pops: [], parts: [], cork: [], shakeT: 0, res: null };
  root.querySelector('.v96-goal').textContent = '/ ' + cfg.colors;
  root.querySelector('.v96-subhead').innerHTML = '<div class="v96-hintbar"><b>① 관 선택 → ② 부을 관 선택!</b><span class="v96-combo-lbl"></span></div>';
  root.querySelector('.v96-foot').innerHTML = '<span>같은 색이 위에 있거나 빈 관에만 부을 수 있어요 · 한 관을 같은 색 4개로 채우면 코르크가 뿅!</span>';
  RT.active = 'potionsort'; RT.onDown = (x, y) => potionTap(x, y); RT.onMove = null; RT.onUp = null;
  V96.bindTap(cv, W_, H_, () => {});
  V96.fitCanvas(cv, W_, H_); setTimeout(() => V96.fitCanvas(cv, W_, H_), 60);
  V96.startLoop('potionsort', G, (dt) => potionStep(dt));
}
function ptLayout(G){
  const n = G.cfg.tubes; const perRow = n <= 6 ? 3 : 4; const rows = Math.ceil(n / perRow);
  const cw = 388 / perRow, tw = Math.min(88, cw - 20), th = 168, gapY = 30; const out = [];
  for (let i = 0; i < n; i++) { const r = (i / perRow) | 0, c = i % perRow; const inRow = Math.min(perRow, n - r * perRow); const rowW = inRow * cw; const x0 = (420 - rowW) / 2; out.push({ x: x0 + c * cw + (cw - tw) / 2, y: 70 + r * (th + gapY) + (rows === 1 ? 90 : 0), w: tw, h: th, cx: x0 + c * cw + cw / 2 }); }
  return out;
}
function ptTopRun(tube){ if (!tube.length) return 0; const c = tube[tube.length - 1]; let n = 1; for (let i = tube.length - 2; i >= 0; i--) { if (tube[i] === c) n++; else break; } return n; }
function ptComplete(tube, cap){ return tube.length === cap && tube.every(v => v === tube[0]); }
function potionTap(x, y){
  const G = PT.G; if (!G || !G.active || G.over) return;
  const L = ptLayout(G); let hit = -1;
  for (let i = 0; i < L.length; i++) if (inRect(x, y, L[i].x - 6, L[i].y - 10, L[i].w + 12, L[i].h + 20)) { hit = i; break; }
  if (hit < 0) return;
  const cap = G.cfg.cap;
  if (G.sel < 0) { const t = G.tubes[hit]; if (!t.length || ptComplete(t, cap)) { V96.sfx('err'); return; } G.sel = hit; V96.sfx('select'); V96.haptic(6); return; }
  if (G.sel === hit) { G.sel = -1; V96.sfx('cancel'); return; }
  const a = G.tubes[G.sel], b = G.tubes[hit];
  if (ptComplete(b, cap)) { V96.sfx('err'); G.sel = hit; return; }
  const col = a[a.length - 1]; const run = ptTopRun(a);
  if (b.length && b[b.length - 1] !== col) { V96.sfx('err'); G.shakeT = 0.3; G.shakeIdx = hit; G.sel = hit; V96.haptic(16); return; }
  const space = cap - b.length; const mv = Math.min(run, space);
  if (mv <= 0) { G.sel = hit; return; }
  for (let k = 0; k < mv; k++) b.push(a.pop());
  G.moves--; G.sel = -1;
  V96.sfx('flip'); V96.haptic(8);
  if (ptComplete(b, cap)) {
    G.doneTubes++; G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo); G.score += 120 + G.combo * 30;
    G.cork.push({ i: hit, t: 0 }); V96.sfx('boom'); V96.sfx('chime'); V96.haptic(20);
    for (let k = 0; k < 18; k++) G.parts.push({ x: L[hit].cx, y: L[hit].y - 6, vx: rnd(-140, 140), vy: rnd(-260, -60), life: 0.8, max: 0.8, c: PT_COLORS[col].c, r: rnd(2, 5) });
    V96.banner(G.root, 'POP! ' + PT_COLORS[col].ko + ' 완성!', 'fever');
  } else { G.combo = 0; }
  const allDone = G.tubes.every(t => !t.length || ptComplete(t, cap));
  if (allDone || G.doneTubes >= G.cfg.colors) {
    G.score += G.moves * 12;
    V96.end('potionsort', G, { win: true, stage: G.stage, stars: G.moves >= G.cfg.moves * 0.45 ? 3 : G.moves >= G.cfg.moves * 0.2 ? 2 : 1, coins: 30 + G.stage * 7 + Math.round(G.score / 8), xp: 18 + G.stage * 3, score: G.score, maxCombo: G.bestCombo });
    return;
  }
  if (G.moves <= 0) { V96.end('potionsort', G, { win: false, stage: G.stage, stars: 0, coins: 10 + G.stage * 2, xp: 8 + G.stage, score: G.score, maxCombo: G.bestCombo }); }
}
function potionStep(dt){
  const G = PT.G; if (!G || !G.active) return; G.t += dt;
  G.shakeT = Math.max(0, G.shakeT - dt);
  for (const c of G.cork) c.t += dt; G.cork = G.cork.filter(c => c.t < 0.9);
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; } G.parts = G.parts.filter(p => p.life > 0);
  potionDraw();
  const sc = G.root.querySelector('.v96-score'); const v = G.score + G.doneTubes * 100; if (sc.textContent !== String(v)) sc.textContent = v;
  const tag = G.root.querySelector('.v96-tag'); const tt = '이동 ' + G.moves + ' · 완성 ' + G.doneTubes + '/' + G.cfg.colors; if (tag.textContent !== tt) tag.textContent = tt;
  const cl = G.root.querySelector('.v96-combo-lbl'); const ct = G.bestCombo >= 2 ? '최고 연속 완성 ×' + G.bestCombo : '같은 색 포션을 모아 보세요'; if (cl.textContent !== ct) cl.textContent = ct;
}
function potionDraw(){
  const G = PT.G; if (!G) return; const x = V96.ctxOf(G.cv, G.W, G.H);
  V96.backdrop(x, G.W, G.H, ['#7b2fe0', '#2a0e6e'], G.t);
  const L = ptLayout(G); const cap = G.cfg.cap;
  for (let i = 0; i < L.length; i++) {
    const r = L[i]; const tube = G.tubes[i]; const done = ptComplete(tube, cap);
    x.save(); if (G.sel === i) { x.translate(0, -14); } if (G.shakeT > 0 && G.shakeIdx === i) x.translate(Math.sin(G.t * 90) * 5, 0);
    // 유리관
    V96.rr(x, r.x, r.y, r.w, r.h, 22); x.fillStyle = 'rgba(255,255,255,.16)'; x.fill(); x.lineWidth = 4; x.strokeStyle = done ? '#ffe14a' : '#ffffff'; x.stroke();
    // 포션 층
    const unit = (r.h - 16) / cap;
    for (let k = 0; k < tube.length; k++) {
      const C = PT_COLORS[tube[k] % PT_COLORS.length]; const py = r.y + r.h - 8 - (k + 1) * unit;
      V96.rr(x, r.x + 6, py + 2, r.w - 12, unit - 3, 10); x.fillStyle = C.c; x.fill(); x.lineWidth = 2.5; x.strokeStyle = P.ink; x.stroke();
      V96.rr(x, r.x + 11, py + 5, r.w * 0.22, Math.max(4, unit * 0.36), 6); x.fillStyle = C.l; x.globalAlpha = 0.7; x.fill(); x.globalAlpha = 1;
    }
    // 유리 하이라이트
    x.globalAlpha = 0.5; V96.rr(x, r.x + 9, r.y + 10, 8, r.h - 30, 5); x.fillStyle = '#fff'; x.fill(); x.globalAlpha = 1;
    // 코르크
    V96.rr(x, r.cx - r.w * 0.3, r.y - 12, r.w * 0.6, 16, 6); x.fillStyle = '#c98a4b'; x.fill(); x.lineWidth = 3; x.strokeStyle = P.ink; x.stroke();
    if (done) { x.font = '800 22px Fredoka, sans-serif'; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = P.ink; x.strokeText('★', r.cx, r.y + r.h / 2 + 8); x.fillStyle = '#ffe14a'; x.fillText('★', r.cx, r.y + r.h / 2 + 8); }
    if (G.sel === i) { x.font = '800 15px Jua, sans-serif'; x.textAlign = 'center'; x.lineWidth = 5; x.strokeStyle = P.ink; x.strokeText('선택!', r.cx, r.y + r.h + 18); x.fillStyle = '#ffe14a'; x.fillText('선택!', r.cx, r.y + r.h + 18); }
    x.restore();
  }
  for (const c of G.cork) { const r = L[c.i]; const a = clamp(1 - c.t / 0.9, 0, 1); for (let k = 0; k < 8; k++) { const ang = k / 8 * TAU; const d = 20 + c.t * 120; x.globalAlpha = a; V96.rr(x, r.cx + Math.cos(ang) * d - 5, r.y - 20 + Math.sin(ang) * d - 5 + c.t * c.t * 200, 10, 10, 3); x.fillStyle = ['#ffe14a', '#ff3d9c', '#3de0ff', '#fff'][k % 4]; x.fill(); } x.globalAlpha = 1; }
  for (const p of G.parts) { x.globalAlpha = clamp(p.life / p.max, 0, 1); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, TAU); x.fill(); } x.globalAlpha = 1;
}
W.startV96_potionsort = potionStart;
W.potionState = function(){ const G = PT.G; if (!G) return null; return { active: !!G.active, stage: G.stage, score: G.score, moves: G.moves, colors: G.cfg.colors, cap: G.cfg.cap, sel: G.sel, done: G.doneTubes, over: G.over, won: G.won, tubes: G.tubes.map(t => t.slice()), centers: ptLayout(G).map(r => ({ x: Math.round(r.cx), y: Math.round(r.y + r.h / 2) })) }; };
W.stopV96_potionsort = function(){ if (PT.G) { PT.G.active = false; PT.G._raf && cancelAnimationFrame(PT.G._raf); } };


/* -------- API: 논리 좌표 탭/드래그 (테스트 · 접근성) -------- */
Object.assign(V96.api, {
  v96Tap(x, y){
    const cv = v96ActiveCanvas(); if (!cv) return false;
    const r = cv.getBoundingClientRect(); const cx = r.left + x / (cv._lw || 420) * r.width, cy = r.top + y / (cv._lh || 560) * r.height;
    try { cv.dispatchEvent(new PointerEvent('pointerdown', { clientX: cx, clientY: cy, bubbles: true, pointerId: 11, pointerType: 'touch', isPrimary: true })); cv.dispatchEvent(new PointerEvent('pointerup', { clientX: cx, clientY: cy, bubbles: true, pointerId: 11, pointerType: 'touch', isPrimary: true })); } catch (e) { return false; }
    return true;
  },
  v96Drag(x0, y0, x1, y1){
    const cv = v96ActiveCanvas(); if (!cv) return false;
    const r = cv.getBoundingClientRect(); const P = (x, y) => ({ clientX: r.left + x / (cv._lw || 420) * r.width, clientY: r.top + y / (cv._lh || 560) * r.height });
    try {
      cv.dispatchEvent(new PointerEvent('pointerdown', Object.assign(P(x0, y0), { bubbles: true, pointerId: 12, pointerType: 'touch', isPrimary: true })));
      for (let i = 1; i <= 6; i++) cv.dispatchEvent(new PointerEvent('pointermove', Object.assign(P(x0 + (x1 - x0) * i / 6, y0 + (y1 - y0) * i / 6), { bubbles: true, pointerId: 12, pointerType: 'touch', isPrimary: true })));
      cv.dispatchEvent(new PointerEvent('pointerup', Object.assign(P(x1, y1), { bubbles: true, pointerId: 12, pointerType: 'touch', isPrimary: true })));
    } catch (e) { return false; }
    return true;
  }
});


Object.assign(V96.api, {
  v96Finish(res){ const G = RT.G; if (!G || !G.active) return false; G._forceEnd = res || { win: true, stars: 3 }; return true; },
  v96Active(){ return RT.active; }
});

/* -------- 스톱퍼 & 업데이트 훅 등록 (v96-core 가 W.arcadeStart 를 감싸므로 여기서는 개별 stop 만 노출) -------- */
W.v96StopA = function(){ ['bungeo', 'blockblast', 'arrow', 'potionsort'].forEach(id => { const f = W['stopV96_' + id]; if (f) try { f(); } catch (e) {} }); };
V96.stoppers = (V96.stoppers || []).concat(['bungeo', 'blockblast', 'arrow', 'potionsort']);

})(window.CPL);
