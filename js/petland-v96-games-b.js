/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v9.6 — 신규 미니게임 B
   5) 펫 헬릭스 점프  6) 펫 정리 하우스  7) 펫 타일 킹 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const V96 = D.V96;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const P = V96.palette;
const RT = V96.rt;
function inRect(px, py, x, y, w, h){ return px >= x && px <= x + w && py >= y && py <= y + h; }

/* ================================================================ 5) 펫 헬릭스 점프 */
const HX = { G: null };
D.helixStage = function(n){
  n = clamp(Math.round(n || 1), 1, 30);
  const layers = 12 + Math.min(10, Math.floor(n / 3));
  return { n, layers, target: layers, time: 42, speed: 0.28 + Math.min(0.45, n * 0.015), seed: 11100 + n * 71 };
};
function helixStart(stage){
  const cfg = D.helixStage(stage);
  const root = V96.mkHud('helixHud', '펫 헬릭스 점프', '좌우로 드래그해 타워를 돌리고 틈새로 쿵—!', '');
  const W_ = 420, H_ = 560;
  const cv = V96.mountCanvas(root, W_, H_);
  const G = HX.G = { id: 'helix', active: true, t: 0, stage, cfg, root, cv, W: W_, H: H_, over: false, won: false, score: 0, time: cfg.time, rot: 0, rotV: 0, floorPx: 70, floors: [], depth: 0, passed: 0, chain: 0, bestChain: 0, slam: 0, feverT: 0, dragging: false, lastX: 0, ball: { off: 0, vy: 0, fall: 0 }, parts: [], pops: [], res: null };
  for (let i = 0; i < cfg.layers; i++) G.floors.push({ gap: Math.random() * TAU, y: 120 + i * G.floorPx, passed: false, hue: i % 5, hit: 0 });
  if (G.floors[0]) G.floors[0].gap = 0; // 첫 층은 정면 틈새 → 시작 즉시 한 번은 통과 (튜토리얼 감각)
  G.camY = 0; // world scroll
  root.querySelector('.v96-goal').textContent = '/ ' + cfg.layers + '층';
  root.querySelector('.v96-subhead').innerHTML = '<div class="v96-hintbar"><b>드래그로 타워 회전!</b><span class="v96-combo-lbl">틈새에 공을 맞추면 쿵— 통과!</span></div>';
  root.querySelector('.v96-foot').innerHTML = '<span>3층 연속 통과 = FIRE SLAM 피버! 빨간 막힌 층에 3번 튕기면 추락!</span>';
  RT.active = 'helix'; RT.onDown = (x, y) => { G.dragging = true; G.lastX = x; G.tapSide = x < 210 ? -1 : 1; }; RT.onMove = (x, y) => { if (!G.dragging) return; G.rot += (x - G.lastX) * 0.02; G.lastX = x; }; RT.onUp = (x, y) => { G.dragging = false; };
  V96.bindTap(cv, W_, H_, () => {});
  V96.fitCanvas(cv, W_, H_); setTimeout(() => V96.fitCanvas(cv, W_, H_), 60);
  V96.startLoop('helix', G, (dt) => helixStep(dt));
}
function helixFloorScreenY(G, f){ return f.y - G.ball.fall; }
function helixStep(dt){
  const G = HX.G; if (!G || !G.active) return;
  if (!G.over) {
    G.time -= dt; if (G.time <= 0) { G.time = 0; V96.end('helix', G, { win: G.passed >= Math.ceil(G.cfg.layers * 0.8), stage: G.stage, stars: G.passed >= G.cfg.layers ? 3 : G.passed >= Math.ceil(G.cfg.layers * 0.8) ? 2 : 1, coins: 28 + G.stage * 7 + G.passed * 3, xp: 18 + G.stage * 3, score: G.score, maxCombo: G.bestChain }); }
    if (!G.dragging) G.rot += G.cfg.speed * dt * 0.55;
    if (G.feverT > 0) { G.feverT = Math.max(0, G.feverT - dt); if (G.feverT === 0) V96.fever(G.root, false); }
    // 공 낙하
    G.ball.vy += 980 * dt; G.ball.fall += G.ball.vy * dt;
    const cx = 210, R = 132, gapHalf = 34;
    const ballScreen = 150;
    for (let i = 0; i < G.floors.length; i++) {
      const f = G.floors[i]; if (f.passed) continue;
      const fy = helixFloorScreenY(G, f);
      // 공이 층 높이를 지나가는 순간
      if (G.ball.fall + ballScreen >= fy && G.ball.fall + ballScreen - G.ball.vy * dt < fy + 30) {
        if (fy < ballScreen - 80) continue;
        const gx = cx + Math.sin(f.gap + G.rot) * R;
        if (Math.abs(gx - cx) <= gapHalf + 10) {
          f.passed = true; f.bounceN = 0; G.passed++; G.chain++; G.bestChain = Math.max(G.bestChain, G.chain);
          const mult = G.feverT > 0 ? 2 : 1; const pts = (20 + G.chain * 6) * mult; G.score += pts;
          G.pops.push({ x: cx, y: ballScreen, text: '+' + pts, c: '#fff7a0', t: 0 });
          V96.sfx('pop', Math.min(5, G.chain)); V96.haptic(8);
          if (G.chain >= 3) {
            G.slam = 1; G.feverT = Math.max(G.feverT, 4.5); G.score += 40 * mult;
            for (let k = 0; k < 16; k++) G.parts.push({ x: cx + rnd(-30, 30), y: ballScreen + rnd(-10, 20), vx: rnd(-140, 140), vy: rnd(-220, -40), life: 0.6, max: 0.6, c: ['#ff8000', '#ffc83d', '#ff3d9c'][k % 3], r: rnd(3, 6) });
            V96.fever(G.root, true, 'FIRE SLAM! 3층 연속 통과 ×2'); G.chain = 0;
          }
          if (G.passed >= G.cfg.layers) { V96.end('helix', G, { win: true, stage: G.stage, stars: G.time >= G.cfg.time * 0.5 ? 3 : G.time >= G.cfg.time * 0.25 ? 2 : 1, coins: 32 + G.stage * 7 + G.bestChain * 4, xp: 18 + G.stage * 3, score: G.score, maxCombo: G.bestChain }); return; }
        } else {
          // 막힌 층 → 튕김 (콤보 리셋 · 같은 층에 계속 막히면 10번 후 추락)
          G.ball.vy = -560; G.chain = 0; f.hit = 0.45; f.bounceN = (f.bounceN || 0) + 1; G.bounces = (G.bounces || 0) + 1;
          V96.sfx('err'); V96.haptic(16);
          if (f.bounceN >= 10) { V96.end('helix', G, { win: false, stage: G.stage, stars: 0, coins: 10 + G.stage * 2, xp: 8 + G.stage, score: G.score, maxCombo: G.bestChain }); return; }
        }
      }
    }
  }
  G.slam = Math.max(0, G.slam - dt * 2);
  for (const f of G.floors) f.hit = Math.max(0, f.hit - dt);
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 380 * dt; } G.parts = G.parts.filter(p => p.life > 0);
  for (const q of G.pops) q.t += dt; G.pops = G.pops.filter(q => q.t < 0.7);
  helixDraw();
  const sc = G.root.querySelector('.v96-score'); if (sc.textContent !== String(G.score)) sc.textContent = G.score;
  const tag = G.root.querySelector('.v96-tag'); const tt = Math.ceil(G.time) + '초 · ' + G.passed + '층' + (G.feverT > 0 ? ' · FEVER ×2' : ''); if (tag.textContent !== tt) tag.textContent = tt;
  const cl = G.root.querySelector('.v96-combo-lbl'); const ct = G.chain >= 1 ? '연속 통과 ×' + G.chain + '!' : '틈새에 공을 맞춰 통과!'; if (cl.textContent !== ct) cl.textContent = ct;
}
const HX_COL = ['#3de0ff', '#ffc83d', '#ff3d9c', '#3ddf5a', '#ff8000'];
function helixDraw(){
  const G = HX.G; if (!G) return; const x = V96.ctxOf(G.cv, G.W, G.H);
  /* v10.0: 3D 원근 타원 도넛 디스크 · 음영 기둥 · 빨간 위험 쐐기 · 광택 공 + 페인트 스플래터 + helix-bg.jpg */
  if (!V96.drawBg(x, 'v100/helix-bg', G.W, G.H, 0.08)) V96.backdrop(x, G.W, G.H, ['#ff5cb8', '#5c1e9e'], G.t);
  const cx = 210, R = 132, ballScreen = 150, ryK = 0.30, thick = 22;
  // 기둥 (원통 음영)
  const px0 = cx - 30, px1 = cx + 30;
  const pg = x.createLinearGradient(px0, 0, px1, 0);
  pg.addColorStop(0, '#1c1040'); pg.addColorStop(0.28, '#4a2a9a'); pg.addColorStop(0.5, '#8a6ae8'); pg.addColorStop(0.72, '#4a2a9a'); pg.addColorStop(1, '#1c1040');
  x.fillStyle = pg; x.fillRect(px0, 0, px1 - px0, G.H);
  // 기둥 하이라이트 띠 + 링 장식
  x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(px0 + 10, 0, 5, G.H);
  for (let sy = ((G.ball.fall * 0.55) % 90 + 90) % 90 - 90; sy < G.H; sy += 90) { x.fillStyle = 'rgba(20,10,50,.35)'; x.fillRect(px0, sy, px1 - px0, 5); x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(px0, sy + 5, px1 - px0, 2); }
  const rows = G.floors.map((f, i) => ({ f, i, sy: helixFloorScreenY(G, f) })).filter(o => o.sy > -70 && o.sy < G.H + 70).sort((a, b) => a.sy - b.sy);
  const drawDisc = (o, front) => {
    const f = o.f, sy = o.sy; const col = f.passed ? '#6f6a92' : HX_COL[f.hue];
    const gapA = f.gap + G.rot; // 화면상 틈새 각도 (0 = 오른쪽)
    x.save(); if (f.hit > 0) x.translate(Math.sin(G.t * 90) * 5 * f.hit, 0);
  // 위험 쐐기 (빨간색): 막힌 구간을 위에서 반투명하게
    if (!f.passed) { x.beginPath(); x.ellipse(cx, sy, R, R * ryK, 0, 0, TAU); x.lineWidth = thick + 8; x.strokeStyle = 'rgba(255,60,60,.14)'; x.stroke(); }
    // 도넛 링: 뒤쪽 반원(π..2π)은 어둡게, 앞쪽 반원(0..π)은 밝게. 틈새(gapHalf)만 비움
    const gapHalf = 0.30;
    const segs = (a0, a1) => { // gapA 중심 ±gapHalf 제외
      const out = []; let s0 = a0, s1 = a1;
      // gap interval [gapA-gapHalf, gapA+gapHalf] 정규화 비교
      for (let k = -2; k <= 2; k++) {
        const g0 = gapA - gapHalf + k * TAU, g1 = gapA + gapHalf + k * TAU;
        if (g1 <= s0 || g0 >= s1) continue;
        if (g0 > s0) out.push([s0, Math.min(s1, g0)]);
        s0 = Math.max(s0, g1);
      }
      if (s0 < s1) out.push([s0, s1]);
      return out;
    };
    const halfs = front ? [[0, Math.PI]] : [[Math.PI, TAU]];
    for (const [a0, a1] of halfs) {
      for (const [b0, b1] of segs(a0, a1)) {
        if (b1 - b0 < 0.02) continue;
        // 밑면(두께)
        x.beginPath(); x.ellipse(cx, sy + (front ? 12 : -3), R, R * ryK, 0, b0, b1);
        x.lineWidth = thick; x.strokeStyle = f.passed ? '#3f3a5f' : (front ? 'rgba(20,12,48,.55)' : 'rgba(20,12,48,.38)'); x.lineCap = 'butt'; x.stroke();
        // 윗면
        x.beginPath(); x.ellipse(cx, sy, R, R * ryK, 0, b0, b1);
        x.lineWidth = thick - 4; x.strokeStyle = col; x.lineCap = 'round'; x.stroke();
        // 글로시 하이라이트
        x.beginPath(); x.ellipse(cx, sy - (front ? 5 : 1), R, R * ryK, 0, b0, b1);
        x.lineWidth = 5; x.strokeStyle = front ? 'rgba(255,255,255,.42)' : 'rgba(255,255,255,.14)'; x.lineCap = 'round'; x.stroke();
        // 잉크 테두리
        x.beginPath(); x.ellipse(cx, sy, R, R * ryK, 0, b0, b1); x.lineWidth = thick - 4 + 6; x.strokeStyle = 'rgba(26,16,52,.0)'; x.stroke();
      }
    }
    // 틈새 글로우 (앞쪽)
    if (front && !f.passed) { const gx = cx + Math.cos(gapA) * R, gy = sy + Math.sin(gapA) * R * ryK; const gg = x.createRadialGradient(gx, gy, 2, gx, gy, 42); gg.addColorStop(0, 'rgba(255,255,255,.65)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gg; x.beginPath(); x.arc(gx, gy, 42, 0, TAU); x.fill(); }
    x.restore();
  };
  // 뒤쪽 반원 먼저(위→아래) → 앞쪽 반원(아래→위)
  for (const o of rows) drawDisc(o, false);
  for (const o of rows.slice().reverse()) drawDisc(o, true);
  // 통과 스플래터 데칼
  for (const o of rows) { const f = o.f; if (!f.passed) continue; const gx = cx + Math.cos(f.gap + G.rot) * R, gy = o.sy + Math.sin(f.gap + G.rot) * R * ryK; x.save(); x.globalAlpha = 0.55; x.fillStyle = '#ffe14a'; for (let k = 0; k < 4; k++) { const a = k * 1.6 + o.i; x.beginPath(); x.ellipse(gx + Math.cos(a) * (8 + k * 4), gy + Math.sin(a) * (4 + k * 2), 7 - k, 4 - k * 0.5, a, 0, TAU); x.fill(); } x.restore(); }
  // 공 (광택 큐브 펫 오브) — 3D 구체 음영
  const bs = ballScreen;
  x.save();
  if (G.feverT > 0) { for (let k = 1; k <= 4; k++) { x.globalAlpha = 0.32 - k * 0.06; x.fillStyle = '#ff8000'; x.beginPath(); x.arc(cx, bs - k * 20, 28 - k * 4, 0, TAU); x.fill(); } x.globalAlpha = 1; }
  const bg2 = x.createRadialGradient(cx - 12, bs - 14, 4, cx, bs, 32);
  bg2.addColorStop(0, '#fffbe0'); bg2.addColorStop(0.35, G.feverT > 0 ? '#ffb03a' : '#ffe14a'); bg2.addColorStop(1, G.feverT > 0 ? '#a84a00' : '#b07a00');
  x.beginPath(); x.arc(cx, bs, 29, 0, TAU); x.fillStyle = bg2; x.fill(); x.lineWidth = 4; x.strokeStyle = P.ink; x.stroke();
  x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.ellipse(cx - 11, bs - 13, 8, 5, -0.6, 0, TAU); x.fill();
  x.fillStyle = P.ink; x.beginPath(); x.arc(cx - 10, bs - 3, 5, 0, TAU); x.fill(); x.beginPath(); x.arc(cx + 10, bs - 3, 5, 0, TAU); x.fill();
  x.strokeStyle = P.ink; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.arc(cx, bs + 5, 9, 0.15, Math.PI - 0.15); x.stroke();
  x.restore();
  // 파티클 · 팝
  for (const p of G.parts) { x.globalAlpha = clamp(p.life / p.max, 0, 1); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, TAU); x.fill(); } x.globalAlpha = 1;
  for (const q of G.pops) { x.globalAlpha = clamp(1 - q.t / 0.7, 0, 1); x.font = '800 24px Jalnan, sans-serif'; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = P.ink; x.strokeText(q.text, q.x, q.y - 40 - q.t * 50); x.fillStyle = q.c; x.fillText(q.text, q.x, q.y - 40 - q.t * 50); x.globalAlpha = 1; }
  x.globalAlpha = 0.85; x.font = '800 20px Jalnan, sans-serif'; x.textAlign = 'center'; x.lineWidth = 5; x.strokeStyle = P.ink; x.strokeText('◀ 드래그 ▶', cx, G.H - 18); x.fillStyle = '#fff'; x.fillText('◀ 드래그 ▶', cx, G.H - 18); x.globalAlpha = 1;
}
W.startV96_helix = helixStart;
W.helixState = function(){ const G = HX.G; if (!G) return null; return { active: !!G.active, stage: G.stage, score: G.score, time: +G.time.toFixed(1), passed: G.passed, layers: G.cfg.layers, rot: +G.rot.toFixed(2), chain: G.chain, bestChain: G.bestChain, feverT: +G.feverT.toFixed(1), over: G.over, won: G.won, ballFall: +G.ball.fall.toFixed(1), floors: G.floors.map(f => ({ passed: f.passed, y: f.y, gap: +f.gap.toFixed(2) })) }; };
W.stopV96_helix = function(){ if (HX.G) { HX.G.active = false; HX.G._raf && cancelAnimationFrame(HX.G._raf); } };

/* ================================================================ 6) 펫 정리 하우스 */
const TD = { G: null };
const TD_CATS = [
  { id: 'toy',   ko: '장난감', color: '#ff3d9c', light: '#ffa8d0', dark: '#a8135e', icon: 'toy' },
  { id: 'snack', ko: '간식',   color: '#ff8000', light: '#ffc98a', dark: '#a84a00', icon: 'cookie' },
  { id: 'cloth', ko: '양말',   color: '#3de0ff', light: '#c0f6ff', dark: '#0e88a8', icon: 'sock' }
];
D.tidyStage = function(n){
  n = clamp(Math.round(n || 1), 1, 30);
  const need = 5, cats = 3, total = need * cats;
  return { n, need, cats, total, time: 60 + Math.max(0, 20 - n), seed: 12100 + n * 83, trayMax: 7 };
};
function tidyStart(stage){
  const cfg = D.tidyStage(stage);
  try { V96.bgImg('tidy-bg'); } catch (e) {}
  const root = V96.mkHud('tidyHud', '펫 정리 하우스', '어질러진 방을 3개 수납함(0/5)에 차곡차곡!', '');
  const W_ = 420, H_ = 560;
  const cv = V96.mountCanvas(root, W_, H_);
  const items = []; for (let c = 0; c < cfg.cats; c++) for (let k = 0; k < cfg.need; k++) items.push(c);
  for (let i = items.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = items[i]; items[i] = items[j]; items[j] = t; }
  const G = TD.G = { id: 'tidy', active: true, t: 0, stage, cfg, root, cv, W: W_, H: H_, over: false, won: false, score: 0, time: cfg.time, items: [], tray: [], boxes: [0, 0, 0], flies: [], trails: [], pops: [], parts: [], trayMax: cfg.trayMax, helpLeft: 3, res: null };
  const slots = 28; const cx = 210, cy = 210;
  for (let i = 0; i < items.length; i++) { const a = (i / items.length) * TAU * 3 + rnd(-0.2, 0.2); const r = 26 + (i % 4) * 22 + rnd(-6, 6); const pool = TD_POOL[items[i]] || TD_SPR; G.items.push({ id: i, cat: items[i], spr: pool[(i + ((Math.random() * pool.length) | 0)) % pool.length], x: cx + Math.cos(a) * r * 1.35, y: cy + Math.sin(a) * r * 0.82, r: 21, wob: Math.random() * 6, gone: false }); }
  root.querySelector('.v96-goal').textContent = '/ ' + cfg.total;
  const sub = root.querySelector('.v96-subhead');
  sub.innerHTML = '<div class="v96-boxrow"></div>';
  root.querySelector('.v96-foot').innerHTML = '<button type="button" class="v96-helper" data-tidy-help="1">빼내기 <em>3</em></button><span>아이템을 탭하면 트레이로! 같은 종류 3개가 모이면 반짝 궤적으로 수납함에 쏙 · 트레이 7칸이 꽉 차면 실패</span>';
  sub.querySelector('[data-tidy-help]') && root.querySelector('.v96-foot').querySelector('[data-tidy-help]').addEventListener('click', () => tidyHelp());
  sub.querySelector('.v96-boxrow').innerHTML = TD_CATS.map((c, i) => '<div class="v96-tbox" data-cat="' + i + '" style="--fc:' + c.color + '"><i></i><b>' + c.ko + '</b><em>0/' + cfg.need + '</em></div>').join('');
  RT.active = 'tidy'; RT.onDown = (x, y) => tidyTap(x, y); RT.onMove = null; RT.onUp = null;
  V96.bindTap(cv, W_, H_, () => {});
  V96.fitCanvas(cv, W_, H_); setTimeout(() => V96.fitCanvas(cv, W_, H_), 60);
  V96.startLoop('tidy', G, (dt) => tidyStep(dt));
}
function tidyTrayRects(G){ const n = G.trayMax; const w = 48, gap = 4; const x0 = (420 - (n * w + (n - 1) * gap)) / 2; const y = 452; return Array.from({ length: n }, (_, i) => ({ x: x0 + i * (w + gap), y, w, h: 48 })); }
function tidyBoxRects(){ return TD_CATS.map((_, i) => ({ x: 18 + i * 132, y: 364, w: 120, h: 70 })); }
function tidyHelp(){
  const G = TD.G; if (!G || !G.active || G.over) return;
  if (G.helpLeft <= 0 || !G.tray.length) { V96.sfx('err'); return; }
  const it = G.tray.pop(); G.helpLeft--;
  const back = G.items.find(q => q.gone); // 가장 최근에 사라진 아이템 재활용
  const slot = { id: 'h' + (G._hid = (G._hid || 0) + 1), cat: it.cat, x: 210 + rnd(-60, 60), y: 210 + rnd(-40, 40), r: 21, wob: 0, gone: false };
  G.items.push(slot); G.trayIds = G.trayIds || [];
  G.trayEntries = G.trayEntries || []; G.trayEntries = G.trayEntries.filter(e => e.cat !== it.cat || G.trayEntries.length >= 0);
  // 트레이 엔트리 동기화: tray 배열을 카테고리 배열로 유지하고, entry는 나중에 제거
  rebuildTrayEntries(G);
  V96.sfx('cancel'); V96.haptic(8);
  const hb = G.root.querySelector('[data-tidy-help] em'); if (hb) hb.textContent = G.helpLeft;
  G.pops.push({ x: 210, y: 250, text: '빼냈어요!', c: '#fff', t: 0 });
}
function rebuildTrayEntries(G){
  // tray: [{cat,...}] 그대로 유지하되, 각 원소는 아이템 참조
}
function tidyTap(x, y){
  const G = TD.G; if (!G || !G.active || G.over) return;
  // 겹친 아이템 중 맨 위(가장 나중에 그려진, 인덱스 큰) 것
  for (let i = G.items.length - 1; i >= 0; i--) {
    const it = G.items[i]; if (it.gone) continue;
    if (Math.hypot(x - it.x, y - it.y) <= it.r + 4) { tidyPick(it); return; }
  }
}
function tidyPick(it){
  const G = TD.G; if (G.tray.length >= G.trayMax) { V96.sfx('err'); return; }
  it.gone = true; G.tray.push(it);
  // 핑크 스파클 곡선 궤적: 아이템 → 트레이 슬롯
  const tr = tidyTrayRects(G)[G.tray.length - 1];
  const tx = tr.x + tr.w / 2, ty = tr.y + tr.h / 2;
  const midX = (it.x + tx) / 2 + (tx > it.x ? 60 : -60), midY = Math.min(it.y, ty) - 70;
  G.trails.push({ x0: it.x, y0: it.y, cx: midX, cy: midY, x1: tx, y1: ty, t: 0, cat: it.cat, spr: it.spr, dur: 0.34 });
  V96.sfx('pop', 1); V96.haptic(8);
  const n = G.tray.length; const last3 = G.tray.slice(-3); const c0 = last3[0].cat;
  if (last3.length === 3 && last3.every(e => e.cat === c0)) {
    // 매치 → 수납함으로
    setTimeout(() => {
      if (!G.active || G.over) return;
      G.tray.splice(G.tray.length - 3, 3); G.boxes[c0]++;
      const br = tidyBoxRects()[c0]; const bx = br.x + br.w / 2, by = br.y + 20;
      for (const e of last3) G.trails.push({ x0: 210, y0: 476, cx: 210, cy: 360, x1: bx, y1: by, t: 0, cat: c0, spr: e.spr, dur: 0.3 });
      G.score += 60; G.popBox = { i: c0, t: 0.5 };
      V96.sfx('chime'); V96.haptic(16); V96.confetti(G.root, 14);
      for (let k = 0; k < 10; k++) G.parts.push({ x: bx, y: by, vx: rnd(-120, 120), vy: rnd(-180, -30), life: 0.7, max: 0.7, c: TD_CATS[c0].color, r: rnd(2, 5) });
      tidySync(G);
      if (G.boxes.every(b => b >= G.cfg.need)) { G.score += Math.round(G.time) * 4; V96.end('tidy', G, { win: true, stage: G.stage, stars: G.time >= G.cfg.time * 0.5 ? 3 : G.time >= G.cfg.time * 0.25 ? 2 : 1, coins: 32 + G.stage * 7 + Math.round(G.score / 8), xp: 18 + G.stage * 3, score: G.score, maxCombo: 0 }); }
    }, 190);
  } else if (G.tray.length >= G.trayMax) {
    // 트레이 꽉 참 → 실패
    V96.end('tidy', G, { win: false, stage: G.stage, stars: 0, coins: 10 + G.stage * 2, xp: 8 + G.stage, score: G.score, maxCombo: 0 });
  }
  tidySync(G);
}
function tidySync(G){
  const root = G.root;
  const sc = root.querySelector('.v96-score'); const v = G.boxes[0] + G.boxes[1] + G.boxes[2]; if (sc.textContent !== String(v)) sc.textContent = v;
  const tag = root.querySelector('.v96-tag'); const tt = Math.ceil(G.time) + '초 · 트레이 ' + G.tray.length + '/' + G.trayMax; if (tag.textContent !== tt) tag.textContent = tt;
  root.querySelectorAll('.v96-tbox').forEach(el => { const i = +el.getAttribute('data-cat'); el.querySelector('em').textContent = G.boxes[i] + '/' + G.cfg.need; el.classList.toggle('full', G.boxes[i] >= G.cfg.need); });
  const hb = root.querySelector('[data-tidy-help] em'); if (hb) hb.textContent = G.helpLeft;
  const hbtn = root.querySelector('[data-tidy-help]'); if (hbtn) hbtn.classList.toggle('off', G.helpLeft <= 0 || !G.tray.length);
}
function tidyStep(dt){
  const G = TD.G; if (!G || !G.active) return;
  if (!G.over) { G.time -= dt; if (G.time <= 0) { G.time = 0; V96.end('tidy', G, { win: false, stage: G.stage, stars: 0, coins: 10 + G.stage * 2, xp: 8 + G.stage, score: G.score, maxCombo: 0 }); } }
  for (const tr of G.trails) tr.t += dt; G.trails = G.trails.filter(t => t.t < t.dur + 0.35);
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt; } G.parts = G.parts.filter(p => p.life > 0);
  for (const q of G.pops) q.t += dt; G.pops = G.pops.filter(q => q.t < 0.8);
  if (G.popBox) { G.popBox.t -= dt; if (G.popBox.t <= 0) G.popBox = null; }
  tidyDraw();
  tidySync(G);
}
const TD_SPR = ['tidy-toy', 'tidy-snack', 'tidy-sock'];
/* v10.0: 27종 정리 소품 풀 (기존 15 + v100-extra 12) */
const TD_POOL = [
  ['tidy-toy', 'tidy-duck', 'tidy-robot', 'v100-extra/tidy-drum', 'v100-extra/tidy-kite', 'v100-extra/tidy-pillow', 'tidy-crayon', 'tidy-camera', 'v100-extra/tidy-clock'],
  ['tidy-snack', 'tidy-donut', 'tidy-apple', 'tidy-milk', 'tidy-mug', 'v100-extra/tidy-apple-juice'],
  ['tidy-sock', 'tidy-cap', 'tidy-slipper', 'tidy-yarn', 'v100-extra/tidy-umbrella', 'v100-extra/tidy-brush', 'v100-extra/tidy-glasses', 'v100-extra/tidy-socks-stripe', 'v100-extra/tidy-scissors', 'tidy-book', 'v100-extra/tidy-notebook', 'v100-extra/tidy-watering']
];
TD_POOL.forEach(p => p.forEach(n => { try { V96.mgImg(n); } catch (e) {} }));
function tdIcon(x, cx, cy, r, cat, alpha, spr){
  const C = TD_CATS[cat];
  // v10.0: 소품별 스프라이트 우선, 없으면 카테고리 대표 스프라이트
  const _nm = spr || TD_SPR[cat];
  if (_nm && V96.mgDraw(x, _nm, cx, cy, r * 2.3, r * 2.4, alpha == null ? 1 : alpha)) return;
  x.save(); x.globalAlpha = alpha == null ? 1 : alpha;
  if (cat === 0) { // 곰돌이 장난감
    x.fillStyle = C.color; x.strokeStyle = P.ink; x.lineWidth = 3;
    x.beginPath(); x.arc(cx - r * 0.55, cy - r * 0.55, r * 0.32, 0, TAU); x.fill(); x.stroke(); x.beginPath(); x.arc(cx + r * 0.55, cy - r * 0.55, r * 0.32, 0, TAU); x.fill(); x.stroke();
    x.beginPath(); x.arc(cx, cy, r * 0.78, 0, TAU); x.fill(); x.stroke();
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(cx, cy + r * 0.22, r * 0.36, r * 0.28, 0, 0, TAU); x.fill();
    x.fillStyle = P.ink; x.beginPath(); x.arc(cx - r * 0.26, cy - r * 0.1, r * 0.1, 0, TAU); x.fill(); x.beginPath(); x.arc(cx + r * 0.26, cy - r * 0.1, r * 0.1, 0, TAU); x.fill(); x.beginPath(); x.arc(cx, cy + r * 0.16, r * 0.1, 0, TAU); x.fill();
  } else if (cat === 1) { // 쿠키 간식
    V96.glossy(x, cx - r * 0.82, cy - r * 0.82, r * 1.64, r * 1.64, r * 0.5, C.color, C.light, C.dark);
    x.fillStyle = P.ink; for (const [dx, dy] of [[-0.34, -0.28], [0.26, -0.34], [0.1, 0.18], [-0.32, 0.3], [0.42, 0.22]]) { x.beginPath(); x.arc(cx + dx * r, cy + dy * r, r * 0.13, 0, TAU); x.fill(); }
  } else { // 양말
    x.fillStyle = C.color; x.strokeStyle = P.ink; x.lineWidth = 3; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(cx - r * 0.3, cy - r * 0.8); x.lineTo(cx + r * 0.28, cy - r * 0.8); x.lineTo(cx + r * 0.28, cy + r * 0.15); x.quadraticCurveTo(cx + r * 0.85, cy + r * 0.25, cx + r * 0.8, cy + r * 0.7); x.lineTo(cx - r * 0.2, cy + r * 0.7); x.lineTo(cx - r * 0.3, cy - r * 0.1); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#fff'; x.fillRect(cx - r * 0.3, cy - r * 0.8, r * 0.58, r * 0.28);
  }
  x.restore();
}
function tidyDraw(){
  const G = TD.G; if (!G) return; const x = V96.ctxOf(G.cv, G.W, G.H);
  if (V96.drawBg(x, 'tidy-bg', G.W, G.H, 0.10)) {
    // v9.8: 사전 제작 고해상도 방 배경(tidy-bg.jpg) — 수납함·트레이·아이템은 그대로 위에 그림
  } else {
  // 방 배경 (따뜻한 크림 + 오크)
  const g = x.createLinearGradient(0, 0, 0, G.H); g.addColorStop(0, '#fff2d0'); g.addColorStop(0.6, '#ffe1a8'); g.addColorStop(1, '#e2a45e'); x.fillStyle = g; x.fillRect(0, 0, G.W, G.H);
  // 벽 줄무늬 + 창문
  x.globalAlpha = 0.18; x.strokeStyle = '#fff'; x.lineWidth = 10; for (let i = 0; i < 14; i++) { x.beginPath(); x.moveTo(i * 34, 0); x.lineTo(i * 34 + 120, 330); x.stroke(); } x.globalAlpha = 1;
  V96.rr(x, 296, 24, 104, 96, 14); x.fillStyle = '#3de0ff'; x.fill(); x.lineWidth = 5; x.strokeStyle = '#a86a2a'; x.stroke(); x.beginPath(); x.moveTo(348, 24); x.lineTo(348, 120); x.moveTo(296, 72); x.lineTo(400, 72); x.stroke();
  // 바닥 매트
  V96.rr(x, 26, 168, 368, 250, 26); x.fillStyle = '#ffb95a'; x.fill(); x.lineWidth = 5; x.strokeStyle = '#a86a2a'; x.stroke();
  V96.rr(x, 42, 182, 336, 222, 20); x.fillStyle = '#ffd98a'; x.fill();
  }
  // 수납함 3개
  const br = tidyBoxRects();
  for (let i = 0; i < 3; i++) {
    const r = br[i]; const C = TD_CATS[i]; const full = G.boxes[i] >= G.cfg.need; const pop = G.popBox && G.popBox.i === i ? G.popBox.t : 0;
    x.save(); if (pop > 0) { x.translate(r.x + r.w / 2, r.y + r.h / 2); x.scale(1 + pop * 0.12, 1 + pop * 0.12); x.translate(-(r.x + r.w / 2), -(r.y + r.h / 2)); }
    V96.glossy(x, r.x, r.y, r.w, r.h, 16, full ? '#ffe14a' : '#fff8e8', '#ffffff', '#b07a2a');
    x.fillStyle = C.color; V96.rr(x, r.x + 8, r.y + 8, 26, 26, 8); x.fill(); x.lineWidth = 3; x.strokeStyle = P.ink; x.stroke();
    tdIcon(x, r.x + 21, r.y + 21, 11, i, 1);
    x.fillStyle = P.ink; x.font = '800 15px Jua, sans-serif'; x.textAlign = 'left'; x.fillText(C.ko, r.x + 40, r.y + 27);
    x.font = '800 17px Fredoka, sans-serif'; x.fillStyle = full ? '#b05a00' : C.dark; x.fillText(G.boxes[i] + '/' + G.cfg.need, r.x + 14, r.y + 60);
    // 진행 점
    for (let k = 0; k < G.cfg.need; k++) { x.beginPath(); x.arc(r.x + 70 + k * 9, r.y + 54, 3.4, 0, TAU); x.fillStyle = k < G.boxes[i] ? C.color : 'rgba(26,28,32,.18)'; x.fill(); }
    x.restore();
  }
  // 아이템 더미
  for (const it of G.items) { if (it.gone) continue; const by = Math.sin(G.t * 2.4 + it.wob) * 2; x.save(); V96.rr(x, it.x - it.r, it.y - it.r + by + 3, it.r * 2, it.r * 2, 12); x.fillStyle = 'rgba(26,28,32,.22)'; x.fill(); x.restore(); tdIcon(x, it.x, it.y + by, it.r * 0.92, it.cat, 1, it.spr); }
  // 트레이
  const tr = tidyTrayRects(G);
  for (let i = 0; i < tr.length; i++) { const r = tr[i]; V96.rr(x, r.x, r.y, r.w, r.h, 12); x.fillStyle = '#fff8e8'; x.fill(); x.lineWidth = 3; x.strokeStyle = i < G.tray.length ? TD_CATS[G.tray[i].cat].color : '#a86a2a'; x.stroke(); }
  for (let i = 0; i < G.tray.length; i++) { const r = tr[i]; tdIcon(x, r.x + 24, r.y + 24, 18, G.tray[i].cat, 1, G.tray[i].spr); }
  // 핑크 스파클 곡선 궤적
  for (const t of G.trails) {
    const u = clamp(t.t / t.dur, 0, 1); const a = clamp(1 - (t.t - t.dur) / 0.35, 0, 1); if (t.t > t.dur + 0.35) continue;
    x.save(); x.globalAlpha = a * 0.9; x.strokeStyle = '#ff3d9c'; x.lineWidth = 6; x.lineCap = 'round'; x.setLineDash([10, 9]); x.lineDashOffset = -t.t * 160;
    x.beginPath(); x.moveTo(t.x0, t.y0); x.quadraticCurveTo(t.cx, t.cy, t.x0 + (t.x1 - t.x0) * u, t.y0 + (t.y1 - t.y0) * u + Math.sin(u * Math.PI) * (t.cy - (t.y0 + t.y1) / 2) * 0.0); x.stroke(); x.setLineDash([]);
    // 반짝 별
    for (let k = 0; k < 3; k++) { const uu = clamp(u - k * 0.12, 0, 1); const bx = (1 - uu) * (1 - uu) * t.x0 + 2 * (1 - uu) * uu * t.cx + uu * uu * t.x1; const by = (1 - uu) * (1 - uu) * t.y0 + 2 * (1 - uu) * uu * t.cy + uu * uu * t.y1; x.fillStyle = k === 0 ? '#fff' : '#ff9ed0'; x.globalAlpha = a * (1 - k * 0.25); x.beginPath(); x.arc(bx, by, 5 - k, 0, TAU); x.fill(); }
    tx: if (u < 1) { const bx = (1 - u) * (1 - u) * t.x0 + 2 * (1 - u) * u * t.cx + u * u * t.x1; const by = (1 - u) * (1 - u) * t.y0 + 2 * (1 - u) * u * t.cy + u * u * t.y1; tdIcon(x, bx, by, 19, t.cat, a, t.spr); }
    x.restore();
  }
  // 파티클 · 팝
  for (const p of G.parts) { x.globalAlpha = clamp(p.life / p.max, 0, 1); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, TAU); x.fill(); } x.globalAlpha = 1;
  for (const q of G.pops) { x.globalAlpha = clamp(1 - q.t / 0.8, 0, 1); x.font = '800 22px Jua, sans-serif'; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = P.ink; x.strokeText(q.text, q.x, q.y - q.t * 34); x.fillStyle = q.c; x.fillText(q.text, q.x, q.y - q.t * 34); x.globalAlpha = 1; }
}
W.startV96_tidy = tidyStart;
W.tidyState = function(){ const G = TD.G; if (!G) return null; return { active: !!G.active, stage: G.stage, score: G.score, time: +G.time.toFixed(1), over: G.over, won: G.won, boxes: G.boxes.slice(), tray: G.tray.map(e => e.cat), trayMax: G.trayMax, helpLeft: G.helpLeft, need: G.cfg.need, items: G.items.filter(i => !i.gone).map(i => ({ x: Math.round(i.x), y: Math.round(i.y), cat: i.cat })) }; };
W.stopV96_tidy = function(){ if (TD.G) { TD.G.active = false; TD.G._raf && cancelAnimationFrame(TD.G._raf); } };

/* ================================================================ 7) 펫 타일 킹 (Triple Match) */
const TK = { G: null };
const TK_TYPES = [
  { ko: '딸기 케이크', c: '#ffb86b', l: '#ffe2c0', d: '#a8642a', face: 'dog' }, { ko: '고양이', c: '#b79cff', l: '#e4d8ff', d: '#5a3fb8', face: 'cat' },
  { ko: '노란 방울', c: '#ffd84a', l: '#fff3b0', d: '#b08a00', face: 'chick' }, { ko: '물고기', c: '#ffffff', l: '#ffffff', d: '#8a94a8', face: 'panda' },
  { ko: '별 사탕', c: '#5fe07a', l: '#c0ffcf', d: '#238b3e', face: 'frog' }, { ko: '딸기 도넛', c: '#ff8a5c', l: '#ffd0b8', d: '#a8481a', face: 'fox' },
  { ko: '토끼', c: '#ff9ed0', l: '#ffd8ec', d: '#a83a78', face: 'bunny' }, { ko: '곰', c: '#c98a4b', l: '#f0cfa0', d: '#7a4a1a', face: 'bear' }
];
D.tileKingStage = function(n){
  n = clamp(Math.round(n || 1), 1, 30);
  const types = n <= 4 ? 5 : n <= 10 ? 7 : n <= 20 ? 9 : 12; const groups = 8 + Math.min(8, Math.floor(n / 4)) + 6; // v10.0: 24종 풀에서 스테이지별 종류 확대
  return { n, types, tiles: groups * 3, time: 70 + Math.max(0, 20 - n), seed: 13100 + n * 97 };
};
function tkTileSize(){ return 46; }
function tkLayout(G, tile){
  // 레이어별 오프셋 — 위층일수록 비스듬히 겹침
  return { x: 34 + tile.c * 56 + tile.l * 22, y: 44 + tile.r * 56 + tile.l * 22, w: 46, h: 46 };
}
function tkOverlap(a, b){ return !(a.x + a.w <= b.x + 2 || b.x + b.w <= a.x + 2 || a.y + a.h <= b.y + 2 || b.y + b.h <= a.y + 2); }
function tkRecompute(G){
  for (let i = 0; i < G.tiles.length; i++) {
    const t = G.tiles[i]; if (t.gone) { t.free = false; continue; }
    const ra = tkLayout(G, t); let free = true;
    for (let j = 0; j < G.tiles.length; j++) { const o = G.tiles[j]; if (o.gone || o.l <= t.l) continue; const rb = tkLayout(G, o); if (tkOverlap(ra, rb)) { free = false; break; } }
    t.free = free;
  }
}
function tkBuild(G){
  const cfg = G.cfg; const counts = []; const gN = cfg.tiles / 3;
  for (let i = 0; i < gN; i++) { const ty = i % cfg.types; counts.push(ty, ty, ty); }
  for (let i = counts.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = counts[i]; counts[i] = counts[j]; counts[j] = t; }
  // 레이어별 배치: 3층 (2층 맨 위 소수, 1층 중간, 0층 바닥)
  const cellsByLayer = [
    [[0, 0], [0, 2], [0, 4], [1, 1], [1, 3], [2, 0], [2, 2], [2, 4], [3, 1], [3, 3], [4, 0], [4, 2], [4, 4]],   // layer 0 (5×5 격자)
    [[0, 1], [0, 3], [1, 0], [1, 2], [1, 4], [2, 1], [2, 3], [3, 0], [3, 2], [3, 4], [4, 1], [4, 3]],
    [[0, 2], [1, 1], [1, 3], [2, 2], [2, 4], [3, 1], [3, 3], [4, 2]]
  ];
  const n = counts.length; const tiles = [];
  let need1 = Math.round(n * 0.28), need2 = Math.round(n * 0.24), need0 = n - need1 - need2;
  const pick = (arr, k) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = a[i]; a[i] = a[j]; a[j] = t; } return a.slice(0, Math.min(k, a.length)); };
  let ci = 0;
  [2, 1, 0].forEach((l, li) => { const k = l === 2 ? need2 : l === 1 ? need1 : need0; const cells = pick(cellsByLayer[l], k); cells.forEach(([r, c]) => { if (ci >= n) return; tiles.push({ id: ci, type: counts[ci], l, r, c, gone: false, free: false, pop: 0 }); ci++; }); });
  // 남은 타일이 있으면 layer0 추가 셀에 배치
  let extra = 0; while (ci < n) { const r = extra % 5, c = (extra * 2 + 1) % 5; const dup = tiles.some(t => t.l === 0 && t.r === r && t.c === c); if (!dup) { tiles.push({ id: ci, type: counts[ci], l: 0, r, c, gone: false, free: false, pop: 0 }); ci++; } extra++; if (extra > 40) break; }
  G.tiles = tiles; tkRecompute(G);
}
function tileStart(stage){
  const cfg = D.tileKingStage(stage);
  try { V96.bgImg('tileking-bg'); } catch (e) {}
  const root = V96.mkHud('tileHud', '펫 타일 킹', '겹겹이 쌓인 젤리 타일 — 3개 모아 매치!', '');
  const W_ = 420, H_ = 560;
  const cv = V96.mountCanvas(root, W_, H_);
  const G = TK.G = { id: 'tileking', active: true, t: 0, stage, cfg, root, cv, W: W_, H: H_, over: false, won: false, score: 0, time: cfg.time, tiles: [], tray: [], items: { undo: 3, wand: 1, shuffle: 1 }, history: [], combo: 0, bestCombo: 0, fly: [], pops: [], parts: [], res: null };
  tkBuild(G);
  root.querySelector('.v96-goal').textContent = '/ ' + G.tiles.length;
  root.querySelector('.v96-subhead').innerHTML = '<div class="v96-tkitems">' +
    '<button type="button" class="v96-tkbtn undo" data-tk-item="undo">↩ 되돌리기<i>3</i></button>' +
    '<button type="button" class="v96-tkbtn wand" data-tk-item="wand">✦ 마법봉<i>1</i></button>' +
    '<button type="button" class="v96-tkbtn shuffle" data-tk-item="shuffle">⇄ 섞기<i>1</i></button></div>';
  root.querySelector('.v96-foot').innerHTML = '<span>맨 위 밝은 타일만 탭할 수 있어요 · 같은 타일 3개가 트레이에서 만나면 팡! · 7칸이 가득 차면 실패</span>';
  root.querySelectorAll('[data-tk-item]').forEach(b => b.addEventListener('click', () => tkItem(b.getAttribute('data-tk-item'))));
  RT.active = 'tileking'; RT.onDown = (x, y) => tileTap(x, y); RT.onMove = null; RT.onUp = null;
  V96.bindTap(cv, W_, H_, () => {});
  V96.fitCanvas(cv, W_, H_); setTimeout(() => V96.fitCanvas(cv, W_, H_), 60);
  V96.startLoop('tileking', G, (dt) => tileStep(dt));
  tkSync(G);
}
function tkTrayRects(){ const w = 48, gap = 6; const x0 = (420 - (7 * w + 6 * gap)) / 2; return Array.from({ length: 7 }, (_, i) => ({ x: x0 + i * (w + gap), y: 454, w, h: 48 })); }
function tkSync(G){
  const root = G.root; const cleared = G.tiles.filter(t => t.gone).length;
  const sc = root.querySelector('.v96-score'); if (sc.textContent !== String(G.score)) sc.textContent = G.score;
  const tag = root.querySelector('.v96-tag'); const tt = Math.ceil(G.time) + '초 · 남은 타일 ' + (G.tiles.length - cleared); if (tag.textContent !== tt) tag.textContent = tt;
  root.querySelectorAll('[data-tk-item]').forEach(b => { const k = b.getAttribute('data-tk-item'); b.querySelector('i').textContent = G.items[k]; b.classList.toggle('off', G.items[k] <= 0); });
}
function tkItem(kind){
  const G = TK.G; if (!G || !G.active || G.over) return;
  if (G.items[kind] <= 0) { V96.sfx('err'); return; }
  if (kind === 'undo') {
    const last = G.history.pop(); if (!last) { V96.sfx('err'); return; }
    const idx = G.tray.lastIndexOf(last.trayEntry); if (idx >= 0) G.tray.splice(idx, 1); if (G.trayEntries) G.trayEntries.splice(idx, 1);
    last.tile.gone = false; last.tile.pop = 0.4; G.items.undo--; tkRecompute(G); V96.sfx('cancel'); V96.haptic(8); V96.banner(G.root, '되돌리기!', '');
  } else if (kind === 'wand') {
    // 트레이에서 가장 많은 같은 타입 3개 제거(없으면 3개 모두 반짝 제거)
    const cnt = {}; G.tray.forEach(t => cnt[t] = (cnt[t] || 0) + 1);
    let best = -1, bn = 0; Object.keys(cnt).forEach(k => { if (cnt[k] > bn) { bn = cnt[k]; best = +k; } });
    let removed = 0;
    if (bn >= 3) { for (let i = G.tray.length - 1; i >= 0 && removed < 3; i--) { if (G.tray[i] === best) { G.tray.splice(i, 1); removed++; } } }
    else { removed = Math.min(3, G.tray.length); G.tray.splice(0, removed); }
    if (!removed) { V96.sfx('err'); return; }
    G.items.wand--; G.score += 80 * removed; V96.sfx('boom'); V96.confetti(G.root, 24); V96.banner(G.root, '마법봉 발동!', 'fever');
    for (let k = 0; k < 12; k++) G.parts.push({ x: 210, y: 478, vx: rnd(-160, 160), vy: rnd(-220, -40), life: 0.7, max: 0.7, c: ['#ffe14a', '#ff3d9c', '#3de0ff'][k % 3], r: rnd(2, 5) });
  } else if (kind === 'shuffle') {
    const alive = G.tiles.filter(t => !t.gone); const types = alive.map(t => t.type);
    for (let i = types.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = types[i]; types[i] = types[j]; types[j] = t; }
    alive.forEach((t, i) => { t.type = types[i]; t.pop = 0.4; });
    G.items.shuffle--; V96.sfx('flip'); V96.haptic(10); V96.banner(G.root, '타일 섞기!', '');
  }
  tkSync(G);
  if (G.tray.length >= 7) tkLoseCheck(G);
}
function tkLoseCheck(G){
  if (G.tray.length >= 7) { V96.end('tileking', G, { win: false, stage: G.stage, stars: 0, coins: 10 + G.stage * 2, xp: 8 + G.stage, score: G.score, maxCombo: G.bestCombo }); return true; }
  return false;
}
function tileTap(x, y){
  const G = TK.G; if (!G || !G.active || G.over) return;
  // 무대 영역(타일)에서 무료 타일 중 가장 위층(높은 l) 선택
  let hit = null;
  for (const t of G.tiles) { if (t.gone || !t.free) continue; const r = tkLayout(G, t); if (inRect(x, y, r.x, r.y, r.w, r.h)) { if (!hit || t.l > hit.l) hit = t; } }
  if (!hit) return;
  if (G.tray.length >= 7) return;
  hit.gone = true; G.tray.push(hit.type); G.history.push({ tile: hit, trayEntry: hit.type });
  const r0 = tkLayout(G, hit); G.fly.push({ type: hit.type, x0: r0.x + 23, y0: r0.y + 23, x1: tkTrayRects()[G.tray.length - 1].x + 24, y1: 478, t: 0 });
  tkRecompute(G); G.score += 10; V96.sfx('flip'); V96.haptic(6);
  // 3매치 확인
  const cnt = {}; G.tray.forEach(t => cnt[t] = (cnt[t] || 0) + 1); const mk = Object.keys(cnt).find(k => cnt[k] >= 3);
  if (mk != null) {
    const ty = +mk; let rm = 0; for (let i = G.tray.length - 1; i >= 0 && rm < 3; i--) { if (G.tray[i] === ty) { G.tray.splice(i, 1); rm++; } }
    G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo); G.score += 60 + G.combo * 15;
    V96.sfx('pop', Math.min(4, G.combo + 1)); V96.haptic(16); V96.confetti(G.root, 18);
    if (G.combo >= 3) V96.banner(G.root, 'TRIPLE COMBO ×' + G.combo + '!', 'fever');
    for (let k = 0; k < 14; k++) G.parts.push({ x: 210, y: 478, vx: rnd(-150, 150), vy: rnd(-220, -40), life: 0.7, max: 0.7, c: TK_TYPES[ty].c, r: rnd(2, 5) });
    // history 무효화(매치로 사라진 타일)
    G.history = G.history.filter(h => !h.tile.gone || G.tray.includes(h.trayEntry));
  } else G.combo = 0;
  tkSync(G);
  const left = G.tiles.filter(t => !t.gone).length;
  if (left === 0) {
    G.score += G.items.undo * 30 + Math.round(G.time) * 5;
    V96.end('tileking', G, { win: true, stage: G.stage, stars: G.time >= G.cfg.time * 0.5 ? 3 : G.time >= G.cfg.time * 0.25 ? 2 : 1, coins: 34 + G.stage * 7 + Math.round(G.score / 8), xp: 18 + G.stage * 3, score: G.score, maxCombo: G.bestCombo });
    return;
  }
  if (G.tray.length >= 7) tkLoseCheck(G);
  // 모든 무료 타일이 사라졌는데 남았으면? (없어야 함) — 안전장치
  if (left > 0 && !G.tiles.some(t => !t.gone && t.free)) { V96.end('tileking', G, { win: false, stage: G.stage, stars: 0, coins: 10 + G.stage * 2, xp: 8 + G.stage, score: G.score, maxCombo: G.bestCombo }); }
}
function tileStep(dt){
  const G = TK.G; if (!G || !G.active) return;
  if (!G.over) { G.time -= dt; if (G.time <= 0) { G.time = 0; V96.end('tileking', G, { win: false, stage: G.stage, stars: 0, coins: 10 + G.stage * 2, xp: 8 + G.stage, score: G.score, maxCombo: G.bestCombo }); } }
  for (const f of G.fly) f.t += dt; G.fly = G.fly.filter(f => f.t < 0.28);
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 340 * dt; } G.parts = G.parts.filter(p => p.life > 0);
  for (const t of G.tiles) if (t.pop > 0) t.pop = Math.max(0, t.pop - dt * 2);
  tileDraw();
  const sc = G.root.querySelector('.v96-score'); if (sc.textContent !== String(G.score)) sc.textContent = G.score;
}
/* v10.0: 24종 타일 — 기존 12 + v100-extra 12 (cherry/shell/key/crown/mushroom/acorn/feather/compass/potion/gem/clover/snowflake) */
const TK_SPR = ['tile-cake', 'tile-cat', 'tile-bell', 'tile-fish', 'tile-star', 'tile-donut', 'tile-teacup', 'tile-macaron', 'tile-butterfly', 'tile-lantern', 'tile-moonflower', 'tile-ribbon',
  'v100-extra/tile-cherry', 'v100-extra/tile-shell', 'v100-extra/tile-key', 'v100-extra/tile-crown', 'v100-extra/tile-mushroom', 'v100-extra/tile-acorn', 'v100-extra/tile-feather', 'v100-extra/tile-compass', 'v100-extra/tile-potion', 'v100-extra/tile-gem', 'v100-extra/tile-clover', 'v100-extra/tile-snowflake'];
TK_SPR.forEach(n => { try { V96.mgImg(n); } catch (e) {} });
const TK_EXT = [
  { ko: '체리', c: '#ff5a6a', l: '#ffb8c0', d: '#a81a2a' }, { ko: '조개', c: '#ffb3d1', l: '#ffe0ee', d: '#b05a80' }, { ko: '열쇠', c: '#ffd45e', l: '#fff2b0', d: '#a87a10' }, { ko: '왕관', c: '#ffe14a', l: '#fff8c0', d: '#b09000' },
  { ko: '버섯', c: '#ff6a4a', l: '#ffb8a0', d: '#a82a10' }, { ko: '도토리', c: '#b47a3a', l: '#e6c08a', d: '#6a4010' }, { ko: '깃털', c: '#8fd0ff', l: '#d8f0ff', d: '#2a78b0' }, { ko: '나침반', c: '#c9a25a', l: '#f0d8a8', d: '#7a5a20' },
  { ko: '포션', c: '#c06cff', l: '#e8c8ff', d: '#6a2aa8' }, { ko: '보석', c: '#3de0ff', l: '#c0f6ff', d: '#0e88a8' }, { ko: '클로버', c: '#5fe07a', l: '#c0ffcf', d: '#238b3e' }, { ko: '눈꽃', c: '#bfe8ff', l: '#f0faff', d: '#5a9ac0' }
];
TK_EXT.forEach((e, i) => { TK_TYPES.push(Object.assign({ face: 'x' + i }, e)); });
function tkFace(x, cx, cy, r, ty){
  const _nm = TK_SPR[ty % TK_SPR.length]; const _T24 = TK_TYPES[ty % TK_TYPES.length];
  // v9.7: 6종 글로시 일러스트 타일 페이스 스프라이트
  if (_nm && V96.mgDraw(x, _nm, cx, cy, r * 2.06, r * 2.06, 1)) return;
  const T = _T24;
  V96.rr(x, cx - r, cy - r, r * 2, r * 2, r * 0.42); x.fillStyle = T.c; x.fill(); x.lineWidth = 3; x.strokeStyle = P.ink; x.stroke();
  V96.rr(x, cx - r * 0.78, cy - r * 0.8, r * 1.56, r * 0.42, r * 0.24); x.fillStyle = 'rgba(255,255,255,.55)'; x.fill();
  x.fillStyle = P.ink;
  x.beginPath(); x.arc(cx - r * 0.36, cy - r * 0.08, r * 0.13, 0, TAU); x.fill(); x.beginPath(); x.arc(cx + r * 0.36, cy - r * 0.08, r * 0.13, 0, TAU); x.fill();
  x.lineWidth = 2.6; x.strokeStyle = P.ink; x.lineCap = 'round'; x.beginPath(); x.arc(cx, cy + r * 0.12, r * 0.28, 0.15, Math.PI - 0.15); x.stroke();
  if (T.face === 'panda') { x.fillStyle = P.ink; x.beginPath(); x.ellipse(cx - r * 0.42, cy - r * 0.16, r * 0.24, r * 0.2, 0.4, 0, TAU); x.fill(); x.beginPath(); x.ellipse(cx + r * 0.42, cy - r * 0.16, r * 0.24, r * 0.2, -0.4, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(cx - r * 0.36, cy - r * 0.08, r * 0.08, 0, TAU); x.fill(); x.beginPath(); x.arc(cx + r * 0.36, cy - r * 0.08, r * 0.08, 0, TAU); x.fill(); }
  if (T.face === 'bunny') { x.fillStyle = T.c; x.strokeStyle = P.ink; x.lineWidth = 2.4; x.beginPath(); x.ellipse(cx - r * 0.3, cy - r * 0.95, r * 0.18, r * 0.42, -0.15, 0, TAU); x.fill(); x.stroke(); x.beginPath(); x.ellipse(cx + r * 0.3, cy - r * 0.95, r * 0.18, r * 0.42, 0.15, 0, TAU); x.fill(); x.stroke(); }
  if (T.face === 'frog') { x.fillStyle = T.c; x.strokeStyle = P.ink; x.lineWidth = 2.4; x.beginPath(); x.arc(cx - r * 0.42, cy - r * 0.72, r * 0.24, 0, TAU); x.fill(); x.stroke(); x.beginPath(); x.arc(cx + r * 0.42, cy - r * 0.72, r * 0.24, 0, TAU); x.fill(); x.stroke(); }
  if (T.face === 'cat' || T.face === 'fox') { x.fillStyle = T.c; x.strokeStyle = P.ink; x.lineWidth = 2.4; x.beginPath(); x.moveTo(cx - r * 0.7, cy - r * 0.5); x.lineTo(cx - r * 0.5, cy - r * 1.02); x.lineTo(cx - r * 0.18, cy - r * 0.72); x.closePath(); x.fill(); x.stroke(); x.beginPath(); x.moveTo(cx + r * 0.7, cy - r * 0.5); x.lineTo(cx + r * 0.5, cy - r * 1.02); x.lineTo(cx + r * 0.18, cy - r * 0.72); x.closePath(); x.fill(); x.stroke(); }
}
function tileDraw(){
  const G = TK.G; if (!G) return; const x = V96.ctxOf(G.cv, G.W, G.H);
  if (!V96.drawBg(x, 'tileking-bg', G.W, G.H, 0.16)) V96.backdrop(x, G.W, G.H, ['#3a1e8e', '#140a3a'], G.t);
  // 보드 영역 프레임
  V96.rr(x, 18, 26, 384, 340, 24); x.fillStyle = 'rgba(10,6,40,.55)'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#ffc83d'; x.stroke();
  // 아래층 → 위층 순 (낮은 l 먼저, затем l 순; 같은 l끼리 위→아래)
  const list = G.tiles.filter(t => !t.gone).sort((a, b) => a.l - b.l || a.r - b.r || a.c - b.c);
  for (const t of list) {
    const r = tkLayout(G, t); const dim = !t.free; const T = TK_TYPES[t.type % TK_TYPES.length];
    x.save(); x.globalAlpha = dim ? 0.72 : 1;
    if (t.pop > 0) { x.translate(r.x + 23, r.y + 23); x.scale(1 + t.pop * 0.25, 1 + t.pop * 0.25); x.translate(-(r.x + 23), -(r.y + 23)); }
    // 흰 젤리 타일 베벨
    V96.rr(x, r.x, r.y + 5, r.w, r.h, 12); x.fillStyle = 'rgba(10,6,40,.55)'; x.fill();
    V96.rr(x, r.x, r.y, r.w, r.h, 12); x.fillStyle = dim ? '#b9b4cc' : '#ffffff'; x.fill(); x.lineWidth = 3.5; x.strokeStyle = P.ink; x.stroke();
    V96.rr(x, r.x + 4, r.y + 4, r.w - 8, r.h * 0.32, 8); x.fillStyle = dim ? 'rgba(255,255,255,.25)' : 'rgba(255,255,255,.85)'; x.fill();
    x.globalAlpha = dim ? 0.55 : 1; tkFace(x, r.x + 23, r.y + 25, 16, t.type);
    x.restore();
  }
  // 트레이
  const tr = tkTrayRects();
  for (let i = 0; i < 7; i++) { const r = tr[i]; V96.rr(x, r.x, r.y, r.w, r.h, 12); x.fillStyle = i < G.tray.length ? '#ffffff' : '#2a1a6e'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#ffc83d'; x.stroke(); if (i < G.tray.length) tkFace(x, r.x + 24, r.y + 24, 17, G.tray[i]); }
  // 날아가는 타일
  for (const f of G.fly) { const u = clamp(f.t / 0.28, 0, 1); const px = f.x0 + (f.x1 - f.x0) * u, py = f.y0 + (f.y1 - f.y0) * u - Math.sin(u * Math.PI) * 70; x.save(); x.globalAlpha = 1 - u * 0.15; V96.rr(x, px - 23, py - 23, 46, 46, 12); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 3; x.strokeStyle = P.ink; x.stroke(); tkFace(x, px, py, 20, f.type); x.restore(); }
  for (const p of G.parts) { x.globalAlpha = clamp(p.life / p.max, 0, 1); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, TAU); x.fill(); } x.globalAlpha = 1;
}
W.startV96_tileking = tileStart;
W.tileState = function(){ const G = TK.G; if (!G) return null; return { active: !!G.active, stage: G.stage, score: G.score, time: +G.time.toFixed(1), over: G.over, won: G.won, tray: G.tray.slice(), items: Object.assign({}, G.items), tiles: G.tiles.map(t => ({ l: t.l, r: t.r, c: t.c, gone: t.gone, free: t.free, type: t.type })), tileRects: G.tiles.filter(t => !t.gone && t.free).map(t => { const r = tkLayout(G, t); return { x: Math.round(r.x + 23), y: Math.round(r.y + 23), type: t.type, l: t.l }; }) }; };
W.stopV96_tileking = function(){ if (TK.G) { TK.G.active = false; TK.G._raf && cancelAnimationFrame(TK.G._raf); } };

W.v96StopB = function(){ ['helix', 'tidy', 'tileking'].forEach(id => { const f = W['stopV96_' + id]; if (f) try { f(); } catch (e) {} }); };
V96.stoppers = (V96.stoppers || []).concat(['helix', 'tidy', 'tileking']);

})(window.CPL);
