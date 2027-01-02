/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.6 — 신규 미니게임 B
   5) 펫 헬릭스 점프  6) 펫 정리 하우스  7) 타일 트리오! */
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
  const W_ = 420, H_ = 518;
  const cv = V96.mountCanvas(root, W_, H_);
  const G = HX.G = { id: 'helix', active: true, t: 0, stage, cfg, root, cv, W: W_, H: H_, over: false, won: false, score: 0, time: cfg.time, rot: 0, rotV: 0, floorPx: 70, floors: [], depth: 0, passed: 0, chain: 0, bestChain: 0, slam: 0, feverT: 0, dragging: false, lastX: 0, ball: { off: 0, vy: 0, fall: 0 }, parts: [], pops: [], shards: [], res: null };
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
          V96.sfx(G.chain>=3?'action:helixSlam':'action:helixPass', G.chain); V96.haptic(8);
          if (G.chain >= 3) {
            G.slam = 1; G.feverT = Math.max(G.feverT, 4.5); G.score += 40 * mult;
            for (let k = 0; k < 16; k++) G.parts.push({ x: cx + rnd(-30, 30), y: ballScreen + rnd(-10, 20), vx: rnd(-140, 140), vy: rnd(-220, -40), life: 0.6, max: 0.6, c: ['#ff8000', '#ffc83d', '#ff3d9c'][k % 3], r: rnd(3, 6) });
            /* v10.1: FIRE SLAM — 부서져 날아가는 쐐기 조각들 */
            for (let k = 0; k < 16; k++) { const sa = k / 16 * TAU; G.shards.push({ x: cx + Math.cos(sa) * 98, y: ballScreen + Math.sin(sa) * 16, vx: Math.cos(sa) * rnd(130, 280), vy: rnd(-300, -70), rot: sa, vr: rnd(-9, 9), s: rnd(12, 24), c: HX_COL[G.floors[Math.max(0, k % G.floors.length)].hue], life: 0.9, max: 0.9 }); }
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
  for (const sh of G.shards) { sh.life -= dt; sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.vy += 520 * dt; sh.rot += sh.vr * dt; } G.shards = G.shards.filter(sh => sh.life > 0);
  helixDraw();
  const sc = G.root.querySelector('.v96-score'); if (sc.textContent !== String(G.score)) sc.textContent = G.score;
  const tag = G.root.querySelector('.v96-tag'); const tt = Math.ceil(G.time) + '초 · ' + G.passed + '층' + (G.feverT > 0 ? ' · FEVER ×2' : ''); if (tag.textContent !== tt) tag.textContent = tt;
  const cl = G.root.querySelector('.v96-combo-lbl'); const ct = G.chain >= 1 ? '연속 통과 ×' + G.chain + '!' : '틈새에 공을 맞춰 통과!'; if (cl.textContent !== ct) cl.textContent = ct;
}
const HX_COL = ['#3de0ff', '#ffc83d', '#ff3d9c', '#3ddf5a', '#ff8000'];
function helixDraw(){
  const G = HX.G; if (!G) return; const x = V96.ctxOf(G.cv, G.W, G.H); x.clearRect(0, 0, G.W, G.H); /* v10.2: 투명 캔버스 — 배경 제거 후 매 프레임 잔상 없이 지움 */
  /* v10.0: 3D 원근 타원 도넛 디스크 · 음영 기둥 · 빨간 위험 쐐기 · 광택 공 + 페인트 스플래터 + helix-bg.jpg */
  /* v10.2: 배경은 .v96-screen 풀블리드 CSS 아트(helix-bg) — 캔버스는 투명하게 게임 요소만 그림 */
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
  /* v10.1(43308): 꽉 찬 두께감 있는 3D 파이 쐐기 디스크 — 위험 쐐기(코랄빛 발광) · 또렷한 낙하 틈새 */
  const RIN = 30; /* 기둥 반지름 */
  const drawDisc = (o, front) => {
    const f = o.f, sy = o.sy; const isRed = f.hue === 4;
    const col = f.passed ? '#7b749c' : HX_COL[f.hue];
    const gapA = f.gap + G.rot;
    const gapHalf = 0.34;
    x.save(); if (f.hit > 0) x.translate(Math.sin(G.t * 90) * 5 * f.hit, 0);
    const segs = (a0, a1) => {
      const out = []; let s0 = a0, s1 = a1;
      for (let k = -2; k <= 2; k++) {
        const g0 = gapA - gapHalf + k * TAU, g1 = gapA + gapHalf + k * TAU;
        if (g1 <= s0 || g0 >= s1) continue;
        if (g0 > s0) out.push([s0, Math.min(s1, g0)]);
        s0 = Math.max(s0, g1);
      }
      if (s0 < s1) out.push([s0, s1]);
      return out;
    };
    const wedge = (yo, fillOrCol, a0, a1) => {
      x.beginPath();
      x.ellipse(cx, sy + yo, R, R * ryK, 0, a0, a1);
      x.ellipse(cx, sy + yo, RIN, RIN * ryK, 0, a1, a0, true);
      x.closePath();
      if (fillOrCol instanceof CanvasGradient) x.fillStyle = fillOrCol; else x.fillStyle = fillOrCol;
      x.fill();
    };
    const halfs = front ? [[0, Math.PI]] : [[Math.PI, TAU]];
    const thickPx = front ? 15 : 8;
    const sideCol = f.passed ? '#2f2a4c' : isRed ? '#7a1612' : 'rgba(20,12,48,.82)';
    for (const [a0, a1] of halfs) {
      for (const [b0, b1] of segs(a0, a1)) {
        if (b1 - b0 < 0.02) continue;
        /* 1) 옆면 두께 (아래로 밀어 그린 단면) */
        wedge(thickPx, sideCol, b0, b1);
        wedge(thickPx * 0.55, f.passed ? '#464064' : isRed ? '#b62a20' : 'rgba(44,28,96,.92)', b0, b1);
        /* 2) 윗면 — 그라디언트 광택 */
        const tg = x.createLinearGradient(cx, sy - R * ryK, cx, sy + R * ryK);
        tg.addColorStop(0, col); tg.addColorStop(0.45, col); tg.addColorStop(1, 'rgba(20,10,50,.42)');
        wedge(0, col, b0, b1);
        wedge(0, tg, b0, b1);
        /* 3) 윗면 왼쪽 하이라이트 반사 */
        x.save(); x.globalAlpha = front ? 0.42 : 0.18;
        const hl = x.createLinearGradient(cx - R, 0, cx + R, 0); hl.addColorStop(0, 'rgba(255,255,255,.9)'); hl.addColorStop(0.5, 'rgba(255,255,255,0)'); hl.addColorStop(1, 'rgba(255,255,255,.25)');
        wedge(0, hl, b0, b1); x.restore();
        /* 4) 베벨 테두리 — 바깥 호 밝게 · 안쪽 어둡게 · 쐐기 양끝 라인 */
        x.beginPath(); x.ellipse(cx, sy, R, R * ryK, 0, b0, b1); x.lineWidth = 3.2; x.strokeStyle = isRed && !f.passed ? 'rgba(255,140,120,.95)' : 'rgba(255,255,255,.78)'; x.stroke();
        x.beginPath(); x.ellipse(cx, sy, RIN, RIN * ryK, 0, b0, b1); x.lineWidth = 2.6; x.strokeStyle = 'rgba(24,14,52,.6)'; x.stroke();
        const pt = (a, r) => [cx + Math.cos(a) * r, sy + Math.sin(a) * r * ryK];
        for (const bb of [b0, b1]) { const pA = pt(bb, RIN), pB = pt(bb, R); x.beginPath(); x.moveTo(pA[0], pA[1]); x.lineTo(pB[0], pB[1]); x.lineWidth = 3; x.strokeStyle = 'rgba(24,14,52,.55)'; x.stroke(); }
        /* 5) 위험 쐐기(코랄빛 발광) — 막힌 곳은 붉게 빛나며 "여긴 통과 불가" 표시 */
        if (!f.passed && (isRed || front)) {
          const pu = 0.55 + 0.35 * Math.sin(G.t * 7 + o.i);
          x.save(); x.globalAlpha = pu * (isRed ? 0.95 : 0.4); x.strokeStyle = '#FF5A4A'; x.lineWidth = 5; x.shadowColor = '#FF4A3A'; x.shadowBlur = 14;
          x.beginPath(); x.ellipse(cx, sy, R - 3, R * ryK - 2, 0, b0 + 0.03, b1 - 0.03); x.stroke(); x.restore();
        }
      }
    }
    /* 틈새 글로우 (앞쪽) */
    if (front && !f.passed) { const gx = cx + Math.cos(gapA) * R, gy = sy + Math.sin(gapA) * R * ryK; const gg = x.createRadialGradient(gx, gy, 2, gx, gy, 46); gg.addColorStop(0, 'rgba(255,255,255,.7)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gg; x.beginPath(); x.arc(gx, gy, 46, 0, TAU); x.fill(); }
    x.restore();
  };
  // 뒤쪽 반원 먼저(위→아래) → 앞쪽 반원(아래→위)
  for (const o of rows) drawDisc(o, false);
  for (const o of rows.slice().reverse()) drawDisc(o, true);
  // 통과 스플래터 데칼
  for (const o of rows) { const f = o.f; if (!f.passed) continue; const gx = cx + Math.cos(f.gap + G.rot) * R, gy = o.sy + Math.sin(f.gap + G.rot) * R * ryK; x.save(); x.globalAlpha = 0.8; for (let k = 0; k < 6; k++) { const a = k * 1.15 + o.i * 0.7; x.fillStyle = [HX_COL[f.hue], '#fff3b0', '#ff9ed0'][k % 3]; x.beginPath(); x.ellipse(gx + Math.cos(a) * (7 + k * 4.5), gy + Math.sin(a) * (3.5 + k * 2.2), 8 - k * 0.9, 4.5 - k * 0.4, a, 0, TAU); x.fill(); } x.restore(); }
  /* v10.1: FIRE SLAM 쐐기 파편 (부서진 조각이 튀어 오르며 회전) */
  for (const sh of G.shards) { const a = clamp(sh.life / sh.max, 0, 1); x.save(); x.globalAlpha = a; x.translate(sh.x, sh.y); x.rotate(sh.rot); x.fillStyle = sh.c; x.strokeStyle = 'rgba(24,14,52,.7)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(-sh.s, sh.s * 0.4); x.lineTo(sh.s, sh.s * 0.25); x.lineTo(-sh.s * 0.2, -sh.s * 0.55); x.closePath(); x.fill(); x.stroke(); x.restore(); }
  // 공 (광택 팡팡 펫 오브) — 3D 구체 음영
  const bs = ballScreen;
  x.save();
  if (G.feverT > 0) { for (let k = 1; k <= 4; k++) { x.globalAlpha = 0.32 - k * 0.06; x.fillStyle = '#ff8000'; x.beginPath(); x.arc(cx, bs - k * 20, 28 - k * 4, 0, TAU); x.fill(); } x.globalAlpha = 1; }
  /* v10.1: 밋밋한 노란 웃음 공 → 광택 팡팡 펫(수박게임 꿀벌/병아리 오브) + 스쿼시-바운스 */
  const _orbIm = V96.mgImg(G.feverT > 0 ? 'suika-5' : 'suika-1');
  const sqz = clamp(1 - Math.abs(G.ball.vy || 0) / 2600, 0.80, 1.06);
  const wobble = Math.sin(G.t * 5) * 0.06; const tilt = clamp((G.rotV || 0) * 0.05, -0.3, 0.3);
  if (_orbIm && _orbIm.complete && _orbIm.naturalWidth) {
    x.save(); x.translate(cx, bs); x.rotate(wobble + tilt);
    x.beginPath(); x.ellipse(0, 30, 22, 6, 0, 0, TAU); x.fillStyle = 'rgba(20,10,40,.35)'; x.fill();
    x.scale(1 / sqz, sqz * 1.0 + 0.02); x.drawImage(_orbIm, -38, -38, 76, 76); x.restore();
    // 통통 튄 뒤 잔상 스파클
    if (Math.abs(G.ball.vy || 0) > 420 && Math.random() < 0.5) G.parts.push({ x: cx + rnd(-24, 24), y: bs + rnd(8, 26), vx: rnd(-30, 30), vy: rnd(-20, 20), life: 0.3, max: 0.3, c: '#fff3b0', r: 3 });
  } else {
    const bg2 = x.createRadialGradient(cx - 12, bs - 14, 4, cx, bs, 32);
    bg2.addColorStop(0, '#fffbe0'); bg2.addColorStop(0.35, G.feverT > 0 ? '#ffb03a' : '#ffe14a'); bg2.addColorStop(1, G.feverT > 0 ? '#a84a00' : '#b07a00');
    x.beginPath(); x.arc(cx, bs, 29, 0, TAU); x.fillStyle = bg2; x.fill(); x.lineWidth = 4; x.strokeStyle = P.ink; x.stroke();
    x.fillStyle = P.ink; x.beginPath(); x.arc(cx - 10, bs - 3, 5, 0, TAU); x.fill(); x.beginPath(); x.arc(cx + 10, bs - 3, 5, 0, TAU); x.fill();
    x.strokeStyle = P.ink; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.arc(cx, bs + 5, 9, 0.15, Math.PI - 0.15); x.stroke();
  }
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
  /* v10.1(43322): 100% 풀 수 있는 3개 세트 생성 — Stage1 6세트=18개 · Stage2 8세트=24개 · Stage3+ 10세트=30개 */
  /* v10.8(#45163): 2~3층 겹침 쌓기 도입 — 스테이지1은 1~2층, 2부터 2~3층 */
  n = clamp(Math.round(n || 1), 1, 30);
  const sets = n <= 1 ? 6 : n <= 2 ? 8 : 10;
  return { n, sets, need: sets, cats: sets, total: sets * 3, time: 60 + Math.max(0, 20 - n), seed: 12100 + n * 83, trayMax: 7, stackDepth: n <= 1 ? 2 : 3, stacked: true };
};
function tidyStart(stage){
  const cfg = D.tidyStage(stage);
  try { V96.bgImg('tidy-bg'); } catch (e) {}
  const root = V96.mkHud('tidyHud', '펫 정리 하우스', '똑같은 물건 3개를 트레이에 모아 팡!', '');
  const W_ = 420, H_ = 518;
  const cv = V96.mountCanvas(root, W_, H_);
  /* v10.1(43322): 100% 풀림 보장 — K개 서로 다른 소품을 뽑아 각각 "정확히 3개"씩만 생성 */
  const allSpr = [].concat.apply([], TD_POOL);
  let _sd = (cfg.seed | 0) || 1; const rndS = () => { _sd = (_sd * 1103515245 + 12345) & 0x7fffffff; return _sd / 0x7fffffff; };
  const idxs = allSpr.map((_, i) => i); const chosen = [];
  while (chosen.length < cfg.sets && idxs.length) { chosen.push(idxs.splice((rndS() * idxs.length) | 0, 1)[0]); }
  const items = []; chosen.forEach((si) => { const spr = allSpr[si]; const cat = Math.max(0, TD_POOL.findIndex(pl => pl.indexOf(spr) >= 0)); for (let k = 0; k < 3; k++) items.push({ spr, cat: cat < 0 ? 0 : cat }); });
  for (let i = items.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = items[i]; items[i] = items[j]; items[j] = t; }
  /* 생성 검증: 모든 스프라이트 개수가 3의 배수(정확히 3) */
  const _cnt = {}; items.forEach(it => { _cnt[it.spr] = (_cnt[it.spr] | 0) + 1; });
  const _triCheck = Object.keys(_cnt).every(k2 => _cnt[k2] % 3 === 0 && _cnt[k2] === 3);
  const G = TD.G = { id: 'tidy', active: true, t: 0, stage, cfg, root, cv, W: W_, H: H_, over: false, won: false, score: 0, time: cfg.time, items: [], tray: [], boxes: [0, 0, 0], setsDone: 0, triCheck: _triCheck, sets: cfg.sets, flies: [], trails: [], pops: [], parts: [], trayMax: cfg.trayMax, helpLeft: 3, res: null, raiseSlots: [], raiseFree: 1, raiseCost: 24, raiseUsed: 0, layered: true, maxLayer: 0, raiseT: 0 };
  /* v10.8(#45163): 2~3층 겹침 쌓기 — 물건을 더미(스택)로 놓는다. 위에 놓인 것을 먼저 치워야 아래 물건이 열린다(어둡게 딤 + 잠금) */
  {
    const rest = items.slice(); const piles = [];
    while (rest.length) {
      let sz = 1; const r3 = Math.random();
      if (rest.length >= 3 && cfg.stackDepth >= 3 && r3 < 0.52) sz = 3;
      else if (rest.length >= 2 && r3 < 0.86) sz = 2;
      piles.push(rest.splice(0, sz));
    }
    const placed = [];
    for (const pile of piles) {
      let px, py, tries = 0;
      do { px = rnd(74, 322); py = rnd(322, 412); tries++; } while (tries < 60 && placed.some(q => Math.hypot(q.x - px, q.y - py) < 58));
      placed.push({ x: px, y: py });
      const k = pile.length;
      for (let j = 0; j < k; j++) {
        const layer = k - 1 - j; /* 0 = 맨 위(바로 집기 가능) · 위로 갈수록 숫자 작아짐 */
        G.items.push({ id: G.items.length, cat: pile[j].cat, spr: pile[j].spr, x: px + j * 5.5, y: py + j * 6.5, r: 19.5, rot: rnd(-0.4, 0.4), wob: Math.random() * 6, gone: false, layer: layer, free: layer === 0, shakeT: 0 });
        if (layer > G.maxLayer) G.maxLayer = layer;
      }
    }
    tidyRecomputeFree(G);
  }
  root.querySelector('.v96-goal').textContent = '/ ' + cfg.sets + '세트';
  const sub = root.querySelector('.v96-subhead');
  sub.innerHTML = '<div class="v96-boxrow"><div class="v101-tidy-sets"><b>완성</b><em>0 / ' + cfg.sets + '</em></div><span class="v101-tidy-rule">겹친 물건은 위에 걸 먼저 치워야 열려요!</span></div>';
  root.querySelector('.v96-foot').innerHTML = '<button type="button" class="v96-helper" data-tidy-raise="1">⬆ 올리기 <em>무료</em></button><button type="button" class="v96-helper" data-tidy-help="1">빼내기 <em>3</em></button><span>물건을 탭하면 트레이로! 똑같은 물건 3개가 모이면 수납함에 쏙 · 트레이 7칸이 꽉 차면 실패</span>';
  root.querySelector('.v96-foot').querySelector('[data-tidy-help]').addEventListener('click', () => tidyHelp());
  root.querySelector('.v96-foot').querySelector('[data-tidy-raise]').addEventListener('click', () => tidyRaiseToggle());
  RT.active = 'tidy'; RT.onDown = (x, y) => tidyTap(x, y); RT.onMove = null; RT.onUp = null;
  V96.bindTap(cv, W_, H_, () => {});
  V96.fitCanvas(cv, W_, H_); setTimeout(() => V96.fitCanvas(cv, W_, H_), 60);
  V96.startLoop('tidy', G, (dt) => tidyStep(dt));
}
function tidyTrayRects(G){ const n = G.trayMax; const w = 48, gap = 4; const x0 = (420 - (n * w + (n - 1) * gap)) / 2; const y = 452; return Array.from({ length: n }, (_, i) => ({ x: x0 + i * (w + gap), y, w, h: 48 })); }
/* v10.8(#45163): 트레이 위 임시 보관 3칸 — 위로 올리기 */
function tidyRaiseRects(G){ const n = 3, w = 46, gap = 6; const x0 = (420 - (n * w + (n - 1) * gap)) / 2; return Array.from({ length: n }, (_, i) => ({ x: x0 + i * (w + gap), y: 402, w, h: 46 })); }
function tidyRecomputeFree(G){
  const alive = G.items.filter(i => !i.gone);
  for (const it of alive) {
    let free = true, by = null;
    for (const o of alive) { if (o === it) continue; if ((o.layer || 0) < (it.layer || 0) && Math.hypot(o.x - it.x, o.y - it.y) < 30) { free = false; by = o; break; } }
    it.free = free; it.by = by;
  }
}
function tidyReject(it){
  const G = TD.G; it.shakeT = 0.34; V96.sfx('err'); V96.haptic(12);
  G.pops.push({ x: it.x, y: it.y - 18, text: '위에 거 먼저!', c: '#FFE9A0', t: 0 });
}
function tidyRaiseToggle(){
  const G = TD.G; if (!G || !G.active || G.over) return;
  if (G.raiseSlots.length) {
    if (G.tray.length + G.raiseSlots.length > G.trayMax) { V96.sfx('err'); G.pops.push({ x: 210, y: 388, text: '트레이 자리 부족!', c: '#FFB4A8', t: 0 }); return; }
    G.tray = G.raiseSlots.concat(G.tray); G.raiseSlots = []; G.raiseT = 0.26;
    V96.sfx('action:tidyPick'); V96.haptic(8); V96.banner(G.root, '다시 내렸어요!', ''); tidySync(G); return;
  }
  if (!G.tray.length) { V96.sfx('err'); return; }
  if (G.raiseFree <= 0) {
    if ((D.game.coins || 0) < G.raiseCost) { V96.sfx('err'); V96.banner(G.root, '코인 부족! (필요 ' + G.raiseCost + ')', 'warn'); return; }
    D.game.coins -= G.raiseCost; try { D.save(); } catch (e) {}
  } else G.raiseFree--;
  let take = 0; while (take < TK_RAISE_MAX && take < G.tray.length && !(G.trayPend && G.trayPend[take])) take++;
  if (!take) { V96.sfx('err'); return; }
  G.raiseSlots = G.tray.splice(0, take); if (G.trayPend) { G.trayPend.splice(0, take); G.trayTok.splice(0, take); G.trayPop.splice(0, take); }
  G.raiseT = 0.3; G.raiseUsed++;
  V96.sfx('select'); V96.haptic(8); V96.banner(G.root, '위로 올리기!', ''); G.pops.push({ x: 210, y: 388, text: '쏙!', c: '#FFE887', t: 0 });
  tidySync(G);
}
function tidyBoxRects(){ return [{ x: 25, y: 200, w: 96, h: 72 }]; } /* v10.1: 수납함 하나 (좌측 바닥) */
function tidyHelp(){
  const G = TD.G; if (!G || !G.active || G.over) return;
  if (G.helpLeft <= 0 || !G.tray.length) { V96.sfx('err'); return; }
  const it = G.tray.pop(); G.helpLeft--;
  const back = G.items.find(q => q.gone); // 가장 최근에 사라진 아이템 재활용
  const slot = { id: 'h' + (G._hid = (G._hid || 0) + 1), cat: it.cat, spr: it.spr, x: 210 + rnd(-70, 70), y: 345 + rnd(-20, 40), r: 19.5, rot: rnd(-0.4, 0.4), wob: 0, gone: false, layer: 0, free: true };
  G.items.push(slot); tidyRecomputeFree(G); G.trayIds = G.trayIds || [];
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
  /* v10.8: 임시 보관 3칸 쪽을 탭하면 다시 내리기 */
  { const rr = tidyRaiseRects(G); for (let i = 0; i < rr.length; i++) { const r = rr[i]; if (inRect(x, y, r.x, r.y, r.w, r.h)) { if (G.raiseSlots.length) tidyRaiseToggle(); return; } } }
  // 가장 위 층(작은 layer) 물건 우선 탭 · 막힌 물건은 거절
  let best = null;
  for (const it of G.items) {
    if (it.gone) continue;
    if (Math.hypot(x - it.x, y - it.y) <= it.r + 4) { if (!best || (it.layer || 0) < (best.layer || 0) || ((it.layer || 0) === (best.layer || 0) && it.y > best.y)) best = it; }
  }
  if (!best) return;
  if (!best.free) { tidyReject(best); return; }
  tidyPick(best);
}
function tidyPick(it){
  const G = TD.G; if (G.tray.length >= G.trayMax) { V96.sfx('err'); return; }
  it.gone = true; G.tray.push(it); tidyRecomputeFree(G);
  // 핑크 스파클 곡선 궤적: 아이템 → 트레이 슬롯
  const tr = tidyTrayRects(G)[G.tray.length - 1];
  const tx = tr.x + tr.w / 2, ty = tr.y + tr.h / 2;
  const midX = (it.x + tx) / 2 + (tx > it.x ? 60 : -60), midY = Math.min(it.y, ty) - 70;
  G.trails.push({ x0: it.x, y0: it.y, cx: midX, cy: midY, x1: tx, y1: ty, t: 0, cat: it.cat, spr: it.spr, dur: 0.34 });
  V96.sfx('action:tidyPick'); V96.haptic(8);
  const same = G.tray.filter(e => e.spr === it.spr);
  if (same.length >= 3) {
    const c0 = it.cat; const last3 = same.slice(0, 3);
    // 매치 → 수납함으로
    setTimeout(() => {
      if (!G.active || G.over) return;
      for (const e of last3) { const k = G.tray.indexOf(e); if (k >= 0) G.tray.splice(k, 1); }
      G.setsDone++; G.boxes[c0]++;
      const br = tidyBoxRects()[0];
      /* v10.3: 수납함 '배지 중심'이 아니라 배지 오른쪽·약간 아래 옆지점으로 — 날아가는 스프라이트가 1/6 글자를 가리지 않는다 */
      const bx = br.x + br.w + 26, by = br.y + br.h - 8;
      for (let e2 = 0; e2 < last3.length; e2++) G.trails.push({ x0: 210 - (e2 - 1) * 16, y0: 476, cx: 198 - e2 * 14, cy: 398 - e2 * 10, x1: bx, y1: by, t: e2 * 0.05, cat: c0, spr: last3[e2].spr, dur: 0.32 });
      G.score += 60; G.popBox = { i: c0, t: 0.5 };
      V96.sfx('action:tidySet'); V96.haptic(16); V96.confetti(G.root, 14);
      for (let k = 0; k < 10; k++) G.parts.push({ x: bx, y: by, vx: rnd(-120, 120), vy: rnd(-180, -30), life: 0.7, max: 0.7, c: TD_CATS[c0].color, r: rnd(2, 5) });
      tidySync(G);
      if (G.setsDone >= G.cfg.sets) { G.score += Math.round(G.time) * 4; V96.end('tidy', G, { win: true, stage: G.stage, stars: G.time >= G.cfg.time * 0.5 ? 3 : G.time >= G.cfg.time * 0.25 ? 2 : 1, coins: 32 + G.stage * 7 + Math.round(G.score / 8), xp: 18 + G.stage * 3, score: G.score, maxCombo: 0 }); }
    }, 190);
  } else if (G.tray.length >= G.trayMax) {
    // 트레이 꽉 참 → 실패
    V96.end('tidy', G, { win: false, stage: G.stage, stars: 0, coins: 10 + G.stage * 2, xp: 8 + G.stage, score: G.score, maxCombo: 0 });
  }
  tidySync(G);
}
function tidySync(G){
  const root = G.root;
  const sc = root.querySelector('.v96-score'); const v = G.setsDone; if (sc.textContent !== String(v)) sc.textContent = v;
  const tag = root.querySelector('.v96-tag'); const tt = Math.ceil(G.time) + '초 · 트레이 ' + G.tray.length + '/' + G.trayMax; if (tag.textContent !== tt) tag.textContent = tt;
  const syc = root.querySelector('.v101-tidy-sets em'); if (syc) syc.textContent = G.setsDone + ' / ' + G.cfg.sets;
  const syw = root.querySelector('.v101-tidy-sets'); if (syw) syw.classList.toggle('done', G.setsDone >= G.cfg.sets);
  const hb = root.querySelector('[data-tidy-help] em'); if (hb) hb.textContent = G.helpLeft;
  const hbtn = root.querySelector('[data-tidy-help]'); if (hbtn) hbtn.classList.toggle('off', G.helpLeft <= 0 || !G.tray.length);
  const rb = root.querySelector('[data-tidy-raise] em'); if (rb) rb.textContent = G.raiseSlots.length ? '내리기' : (G.raiseFree > 0 ? '무료' : String(G.raiseCost));
  const rbtn = root.querySelector('[data-tidy-raise]'); if (rbtn) rbtn.classList.toggle('off', !G.raiseSlots.length && !G.tray.length);
}
function tidyStep(dt){
  const G = TD.G; if (!G || !G.active) return;
  if (!G.over) { G.time -= dt; if (G.time <= 0) { G.time = 0; V96.end('tidy', G, { win: false, stage: G.stage, stars: 0, coins: 10 + G.stage * 2, xp: 8 + G.stage, score: G.score, maxCombo: 0 }); } }
  for (const tr of G.trails) tr.t += dt; G.trails = G.trails.filter(t => t.t < t.dur + 0.35);
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt; } G.parts = G.parts.filter(p => p.life > 0);
  for (const q of G.pops) q.t += dt; G.pops = G.pops.filter(q => q.t < 0.8);
  if (G.raiseT > 0) G.raiseT = Math.max(0, G.raiseT - dt);
  for (const it of G.items) { if (it.shakeT > 0) it.shakeT = Math.max(0, it.shakeT - dt); }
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
  const G = TD.G; if (!G) return; const x = V96.ctxOf(G.cv, G.W, G.H); x.clearRect(0, 0, G.W, G.H); /* v10.2: 투명 캔버스 — 매 프레임 지움 */
  /* v10.2: 배경은 .v96-screen 풀블리드 CSS 아트(tidy-bg) — 캔버스는 투명하게 수납함·트레이·아이템만 그림 */
  // 수납함 하나 (따뜻한 나무 상자) — 완성 세트가 여기로 쌓인다
  { const r = tidyBoxRects()[0]; const pop = G.popBox ? G.popBox.t : 0; const done = G.setsDone >= G.cfg.sets;
    x.save(); if (pop > 0) { x.translate(r.x + r.w / 2, r.y + r.h / 2); x.scale(1 + pop * 0.12, 1 + pop * 0.12); x.translate(-(r.x + r.w / 2), -(r.y + r.h / 2)); }
    x.fillStyle = 'rgba(74,51,33,.28)'; x.beginPath(); x.ellipse(r.x + r.w / 2 + 2, r.y + r.h + 4, r.w * 0.46, 8, 0, 0, TAU); x.fill();
    V96.glossy(x, r.x, r.y, r.w, r.h, 14, done ? '#FFE39A' : '#E7B978', '#FFF1D6', '#8A5A2A');
    x.lineWidth = 3; x.strokeStyle = '#4A3321'; V96.rr(x, r.x, r.y, r.w, r.h, 14); x.stroke();
    x.strokeStyle = 'rgba(74,51,33,.45)'; x.lineWidth = 2; x.beginPath(); x.moveTo(r.x + 6, r.y + r.h * 0.46); x.lineTo(r.x + r.w - 6, r.y + r.h * 0.46); x.stroke();
    x.fillStyle = '#4A3321'; x.font = "700 13px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.fillText('수납함', r.x + r.w / 2, r.y + 26);
    x.font = "700 16px 'Jalnan', sans-serif"; x.fillStyle = done ? '#B5561A' : '#4A3321'; x.fillText(G.setsDone + ' / ' + G.cfg.sets, r.x + r.w / 2, r.y + r.h - 12);
    x.restore(); }
  // 아이템 더미 — 아래층(깊은 layer) 먼저 → 위층 순서로 그림 (v10.8: 겹침 쌓기, 막힌 물건은 어둡게 딤 + 잠금) */
  const _sorted = G.items.filter(it => !it.gone).sort((a, b) => (b.layer || 0) - (a.layer || 0) || a.y - b.y);
  for (const it of _sorted) {
    const by = Math.sin(G.t * 1.6 + it.wob) * 0.7;
    const locked = it.free === false;
    x.save(); x.globalAlpha = 0.30; x.fillStyle = '#4A3321'; x.beginPath(); x.ellipse(it.x + 3, it.y + it.r * 0.72, it.r * 0.92, it.r * 0.34, 0, 0, TAU); x.fill(); x.restore();
    x.save();
    if (it.shakeT > 0) x.translate(Math.sin(G.t * 70) * 5 * it.shakeT, 0);
    x.translate(it.x, it.y + by); x.rotate(it.rot || 0);
    if (locked) {
      x.globalAlpha = 0.52; tdIcon(x, 0, 0, it.r * 0.96, it.cat, 1, it.spr);
      x.globalAlpha = 1; x.fillStyle = 'rgba(26,18,10,.55)'; x.beginPath(); x.arc(0, 0, it.r * 0.92, 0, TAU); x.fill();
      /* 잠금 배지 */
      x.fillStyle = '#FFD75E'; x.strokeStyle = '#4A3321'; x.lineWidth = 2;
      V96.rr(x, -7, -2, 14, 12, 3); x.fill(); x.stroke();
      x.beginPath(); x.arc(0, -3, 5, Math.PI, 0); x.lineWidth = 2.6; x.strokeStyle = '#FFD75E'; x.stroke();
    } else {
      tdIcon(x, 0, 0, it.r * 0.96, it.cat, 1, it.spr);
    }
    x.restore();
  }
  /* v10.8: 트레이 위 임시 보관 3칸 */
  { const rs = tidyRaiseRects(G); for (let i = 0; i < 3; i++) { const r = rs[i]; V96.rr(x, r.x, r.y, r.w, r.h, 12); x.fillStyle = i < G.raiseSlots.length ? '#fff8e8' : 'rgba(255,248,232,.35)'; x.fill(); x.save(); x.setLineDash([5, 4]); x.lineWidth = 2.6; x.strokeStyle = i < G.raiseSlots.length ? TD_CATS[G.raiseSlots[i].cat].color : 'rgba(168,106,42,.75)'; x.stroke(); x.restore(); if (i < G.raiseSlots.length) tdIcon(x, r.x + 23, r.y + 23, 17.5, G.raiseSlots[i].cat, 1, G.raiseSlots[i].spr); else if (i === 1 && !G.raiseSlots.length) { x.save(); x.fillStyle = 'rgba(122,78,38,.8)'; x.font = "700 10px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('임시 3칸', r.x + r.w / 2, r.y + r.h / 2); x.restore(); } } }
  // 트레이
  const tr = tidyTrayRects(G);
  for (let i = 0; i < tr.length; i++) { const r = tr[i]; V96.rr(x, r.x, r.y, r.w, r.h, 12); x.fillStyle = '#fff8e8'; x.fill(); x.lineWidth = 3; x.strokeStyle = i < G.tray.length ? TD_CATS[G.tray[i].cat].color : '#a86a2a'; x.stroke(); }
  for (let i = 0; i < G.tray.length; i++) { const r = tr[i]; tdIcon(x, r.x + 24, r.y + 24, 18, G.tray[i].cat, 1, G.tray[i].spr); }
  // v10.3: 핑크 점선 아크 → 부드러운 글로우 스파클 궤적 (진짜 베지어 부분곡선 · 수납함 배지 위를 지나지 않음)
  const tdBez = (t, u) => { const v = 1 - u; return { x: v * v * t.x0 + 2 * v * u * t.cx + u * u * t.x1, y: v * v * t.y0 + 2 * v * u * t.cy + u * u * t.y1 }; };
  for (const t of G.trails) {
    const u = clamp(t.t / t.dur, 0, 1); const a = clamp(1 - (t.t - t.dur) / 0.35, 0, 1); if (a <= 0) continue;
    const end = tdBez(t, u); const c1 = { x: t.x0 + (t.cx - t.x0) * u, y: t.y0 + (t.cy - t.y0) * u };
    x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
    // 1) 은은한 웜 글로우 궤적 (점선 없음 · 부드러운 2겹)
    if (u > 0.02) {
      x.globalAlpha = a * 0.38; x.strokeStyle = '#FFD9A0'; x.lineWidth = 9;
      x.beginPath(); x.moveTo(t.x0, t.y0); x.quadraticCurveTo(c1.x, c1.y, end.x, end.y); x.stroke();
      x.globalAlpha = a * 0.85; x.strokeStyle = '#FFF6DC'; x.lineWidth = 2.6; x.stroke();
    }
    // 2) 꼬리를 따라 흩어지는 반짝 스파클 (별가루)
    for (let k = 0; k < 6; k++) {
      const uu = u - k * 0.13; if (uu <= 0) break;
      const p = tdBez(t, uu); const tw2 = 0.65 + 0.35 * Math.sin(G.t * 20 + k * 1.9 + t.y0);
      const rr = (5.4 - k * 0.62) * tw2; if (rr <= 0.5) continue;
      x.globalAlpha = a * (1 - k * 0.14);
      x.fillStyle = k === 0 ? '#FFFFFF' : (k % 2 ? '#FFE28A' : '#FFC2DD');
      x.beginPath(); for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4 - Math.PI / 2; const rad = i % 2 === 0 ? rr : rr * 0.34; const px = p.x + Math.cos(an) * rad, py = p.y + Math.sin(an) * rad; if (i === 0) x.moveTo(px, py); else x.lineTo(px, py); } x.closePath(); x.fill();
    }
    x.restore();
    // 3) 궤적을 따라 날아가는 아이템 (끝에 가까울수록 살짝 작게)
    if (u < 1) { const fp = tdBez(t, u); tdIcon(x, fp.x, fp.y, 19 - 3.4 * u, t.cat, a, t.spr); }
  }
  // 파티클 · 팝
  for (const p of G.parts) { x.globalAlpha = clamp(p.life / p.max, 0, 1); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, TAU); x.fill(); } x.globalAlpha = 1;
  for (const q of G.pops) { x.globalAlpha = clamp(1 - q.t / 0.8, 0, 1); x.font = '800 22px Jalnan, sans-serif'; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = P.ink; x.strokeText(q.text, q.x, q.y - q.t * 34); x.fillStyle = q.c; x.fillText(q.text, q.x, q.y - q.t * 34); x.globalAlpha = 1; }
}
W.startV96_tidy = tidyStart;
W.tidyState = function(){ const G = TD.G; if (!G) return null; const its = G.items.filter(i => !i.gone); const cnt = {}; its.forEach(i => { cnt[i.spr] = (cnt[i.spr] | 0) + 1; }); return { active: !!G.active, stage: G.stage, score: G.score, time: +G.time.toFixed(1), over: G.over, won: G.won, boxes: G.boxes.slice(), setsDone: G.setsDone, sets: G.cfg.sets, triCheck: G.triCheck, tray: G.tray.map(e => ({ cat: e.cat, spr: e.spr })), trayMax: G.trayMax, helpLeft: G.helpLeft, need: G.cfg.need, itemCounts: cnt, items: its.map(i => ({ x: Math.round(i.x), y: Math.round(i.y), r: i.r, cat: i.cat, spr: i.spr, rot: +(i.rot || 0).toFixed(2), layer: i.layer || 0, free: i.free !== false })), layered: !!G.layered, maxLayer: G.maxLayer || 0, layers: its.reduce((o, i) => { const L = i.layer || 0; o[L] = (o[L] || 0) + 1; return o; }, {}), lockedCount: its.filter(i => i.free === false).length, freeCount: its.filter(i => i.free !== false).length, raise: { slots: G.raiseSlots.length, slotsSpr: G.raiseSlots.map(e => e.spr), freeLeft: G.raiseFree, cost: G.raiseCost, used: G.raiseUsed || 0, rects: tidyRaiseRects(G) }, allOnRug: its.every(i => i.y >= 300 && i.y <= 450 && i.x >= 55 && i.x <= 365) }; };
W.stopV96_tidy = function(){ if (TD.G) { TD.G.active = false; TD.G._raf && cancelAnimationFrame(TD.G._raf); } };

/* ================================================================ 7) 타일 트리오! (Triple Match) */
const TK = { G: null };
const TK_TYPES = [
  { ko: '딸기 케이크', c: '#ffb86b', l: '#ffe2c0', d: '#a8642a', face: 'dog' }, { ko: '고양이', c: '#b79cff', l: '#e4d8ff', d: '#5a3fb8', face: 'cat' },
  { ko: '노란 방울', c: '#ffd84a', l: '#fff3b0', d: '#b08a00', face: 'chick' }, { ko: '물고기', c: '#ffffff', l: '#ffffff', d: '#8a94a8', face: 'panda' },
  { ko: '별 사탕', c: '#5fe07a', l: '#c0ffcf', d: '#238b3e', face: 'frog' }, { ko: '딸기 도넛', c: '#ff8a5c', l: '#ffd0b8', d: '#a8481a', face: 'fox' },
  { ko: '토끼', c: '#ff9ed0', l: '#ffd8ec', d: '#a83a78', face: 'bunny' }, { ko: '곰', c: '#c98a4b', l: '#f0cfa0', d: '#7a4a1a', face: 'bear' }
];
D.tileKingStage = function(n){
  n = Math.max(1, Math.round(n || 1)); /* v84: 무한 단계 */
  const over = Math.max(0, n - 30); /* v84: 31+ 완만 스케일 */
  const types = n <= 4 ? 5 : n <= 10 ? 7 : n <= 20 ? 9 : 12; const groups = 8 + Math.min(8, Math.floor(Math.min(n, 32) / 4)) + 6 + Math.min(6, Math.floor(over / 5)); // v10.0: 24종 풀에서 스테이지별 종류 확대
  /* v10.9(?v=40): 1스테이지부터 연속 순서 매치 — 트레이 안에 [A][A][A] 나란히 붙어야만 터짐 (#46331) */
  const hard = n >= 5; /* v10.9: 5스테이지부터 4층 스택 + 가려진 ? 블라인드 타일 */
  return { n, types, tiles: groups * 3, time: Math.max(50, 70 + Math.max(0, 20 - n) - Math.floor(over / 4)), seed: 13100 + n * 97, seq: true, layers: hard ? 4 : 3, blind: hard };
};
function tkTileSize(){ return 46; }
/* v66(#52272·43375): 타일 트리오! 화면 꽉 채우기 — ① 상단 보드 확대 + 좌우 꽉 차게
   ② 임시 5칸 + 7칸 트레이(1.16×)는 하단 도구 바 바로 위에 고정 — 보드/트레이 사이 빈 구멍 0
   ③ (v151 폐지) 남는 세로 높이를 행 간격(rowStep 56~80)으로 늘이던 방식 → 오밀조밀 48 고정·바닥 정렬로 교체
   v67(#52419): 보드가 ←/▾ 버튼과 임시 5칸에 너무 붙던 문제 — 안전창(topSafe/botLoose)은 그대로 유지 */
/* v151(#44093·#66704): 타일 트리오! 리뉴얼 — ① 5×5 오밀조밀(같은 층 48 간격·홀수 층 반칸 23 지그재그 겹침)
   ② 하단 두 트레이(임시 5칸·7칸) 공용 슬롯 상자 1종(44×40·r11·간격 4) 100% 통일
   ③ 타일 더미를 트레이 위에 바닥 정렬 → 위쪽 달빛 광장(달·아치·폭포) 여백 확보
   ④ 정지 프레임 재드로우 0(더티/애니메이션 게이팅) · 타일 캔버스 DPR 상한 1.5 · 베이크 스프라이트 유지 */
const TK_TILE = 46;        /* 타일 한 변(논리 px) */
const TK_STEP = 48;        /* 같은 층 이웃 타일 간격 = 타일 46 + 숨 2 — 오밀조밀 */
const TK_HALF = 23;        /* 홀수 층 반칸(0.5 타일) 오프셋 — 층별 지그재그 겹침 */
const TK_BOARD_W = 4 * TK_STEP + TK_TILE + TK_HALF; /* 261 논리 px — 더미 한 변(5×5 + 반칸 오프셋) */
const TK_KMAX = 1.42;      /* 더미 최대 확대율 — 좌우 여백 ≥ 24 논리 px(420-24=396 / 261 ≈ 1.517 상한) */
const TK_DPR_CAP = 2;      /* v170(44543): 타일 화질 뿌옇음 — v151 상한 1.5 → 2 (Math.min(devicePixelRatio||1, 2) 와 동일 · 420 논리폭 × 2 = 840px 백업 스토어) */
const TK_SLOT_W = 44;      /* v151: 두 트레이 공용 슬롯 상자 — 가로 44 */
const TK_SLOT_H = 40;      /* v151: 두 트레이 공용 슬롯 상자 — 세로 40 (7칸·5칸 100% 동일) */
const TK_SLOT_GAP = 4;     /* v151: 두 트레이 공용 슬롯 간격 4 */
const TK_SLOT_R = 11;      /* v151: 두 트레이 공용 모서리 반지름 11 */
const TK_TRAY_Y = 454;     /* 7칸 트레이 상단(논리 y) */
const TK_TRAY_BLOCK_H = TK_TRAY_Y + TK_SLOT_H; /* 494 — 트레이 블록 바닥(ty 계산 기준) */
const TK_KT = 1.16;        /* 하단 트레이(임시 5칸 + 7칸) 균일 확대율 */
const TK_TRAY_BOT = 6;     /* v111(#57317): 하단 여백 압축 — 트레이 바닥 ↔ 캔버스 하단 6 논리px(≈4.8 CSS px, 구 8) */
const TK_RAISE_Y = 397;    /* v151: 임시 5칸 상단(논리 y) — 슬롯 40 높이 · 7칸 트레이(454)와 17 논리px 간격 */
const TK_FLY_DUR = 0.155;  /* v79(#54063·43453): 타일 비행·매치 대기 0.28s → 0.155s (1.8× 빠르게, 연타 즉각 반응) */
const TK_SAFE_TOP = 8;     /* v96(#43582): ←/▾ 버튼 아래 여백 8px — 보드 확대 여유 확보 */
const TK_SAFE_BOT = 10;    /* v96(#43582): 타일 아래 글로우 끝 ↔ 임시 5칸 위 최소 호흡 여백(CSS px) */
const TK_GLOW_PAD = 6;     /* v96(#43582): 타일 아래 글로우 여백 설계값(보드 확대 여유 확보) */
const TK_BTN_BOT = 88;     /* ←/▾ 버튼 하단 기본값(CSS px — 실측 불가 시 폴백) */
const TK_CV_TOP = 11.5;    /* 캔버스 상단 기본값(CSS px — 실측 불가 시 폴백) */
const TK_PULSE_W = 4.4;    /* v144: 트레이 6/7 위험 테두리 경고 펄스 각속도 — 0.7Hz(2π×0.7≈4.4 rad/s) 부드러운 호흡 */
const TK_COMBO_TIER_COL = ['#FFF8EC', '#F4B63F', '#FFB020', '#FF6B3D']; /* v144: +COMBO! 배지 테두리 단계색 (1~4+) */
/* v151(#66704): 4각 반짝 별(스파크·플레어) 경로 — 평면 원형 링 대신 쓰는 공용 조각. 호출부가 fill()/stroke() 결정 */
function tkSpark4(x, cx, cy, r, rot){
  const ir = r * 0.34; const a0 = rot || 0;
  x.beginPath();
  for (let i = 0; i < 8; i++) { const an = a0 + i * Math.PI / 4; const rad = (i & 1) ? ir : r; const px = cx + Math.cos(an) * rad, py = cy + Math.sin(an) * rad; if (i === 0) x.moveTo(px, py); else x.lineTo(px, py); }
  x.closePath();
}
function tkCanvasH(){
  const st = document.querySelector('#tileHud .v96-stage'); if (!st) return 788;
  const sw = st.clientWidth - 6, sh = st.clientHeight - 6; if (sw < 10 || sh < 10) return 788;
  return Math.max(560, Math.round(420 * sh / sw));
}
function tkMeasure(G, H){
  /* v67(#52419): 캔버스·←/▾ 버튼의 실제 CSS 위치 — 레이아웃이 바뀌면(첫 페인트·전환·리사이즈) tkXf 가 다시 계산하도록 서명으로 돌려준다
     v155: 가로모드(1열 그리드)처럼 캔버스가 ←/▾ 버튼과 가로로 겹치지 않으면 그 버튼 높이를 topSafe 에 반영하지 않는다
     — 보드가 버튼과 실제로 가로로 겹칠 때(세로 모드·좁은 캔버스)만 btnBot 을 올린다 */
  let sc = 0.866, cvTop = TK_CV_TOP, btnBot = 0, cr = null;
  try { cr = G.cv.getBoundingClientRect(); if (cr.height > 20) { sc = cr.height / H; cvTop = cr.top; } } catch (e) {}
  try {
    const qm = document.querySelector('#v59Hud .v59-more'), qb = document.querySelector('#v59Hud .v59-back');
    const rb = qb && qb.getBoundingClientRect(), rm = qm && qm.getBoundingClientRect();
    const hits = (r) => !!(r && r.height > 8 && (!cr || cr.width < 20 || (r.right > cr.left + 2 && r.left < cr.right - 2)));
    if (rb && hits(rb)) btnBot = Math.max(btnBot, rb.bottom);
    if (rm && hits(rm)) btnBot = Math.max(btnBot, rm.bottom);
    /* v160: 타일 트리오 상단 DOM 밴드(FEVER 바·경고 알약, 고정 52px) — 보드가 그 밑에서 시작하도록 실측에 포함 */
    const qt = document.querySelector('#v160TkTop'); const rt = qt && qt.getBoundingClientRect();
    if (rt && rt.height > 8 && hits(rt)) btnBot = Math.max(btnBot, rt.bottom);
  } catch (e) {}
  return { sc: sc, cvTop: cvTop, btnBot: btnBot };
}
function tkXf(){
  const G = TK.G; const H = (G && G.H) || 788; const L = (G && G.cfg && G.cfg.layers >= 4) ? 4 : 3;
  if (G && !G._meas && G.cv) G._meas = tkMeasure(G, H); /* v94(#55196): 매 프레임 getBoundingClientRect 측정 제거 — 레이아웃이 바뀔 때만 실측 */
  const m = (G && G._meas) || { sc: 0.866, cvTop: TK_CV_TOP, btnBot: TK_BTN_BOT };
  if (G && G._geom && G._geom.H === H && G._geom.L === L && Math.abs(G._geom.m.sc - m.sc) < 1e-4 && Math.abs(G._geom.m.cvTop - m.cvTop) < 0.6 && Math.abs(G._geom.m.btnBot - m.btnBot) < 0.6) return G._geom;
  const Kt = TK_KT;
  const ty = (H - TK_TRAY_BOT) - Kt * TK_TRAY_BLOCK_H, tx = (420 - 420 * Kt) / 2;
  const raiseTop = ty + Kt * TK_RAISE_Y;                            /* 임시 5칸 상단 */
  const sc = m.sc, cvTop = m.cvTop, btnBot = m.btnBot;
  const topSafe = Math.max(70, (btnBot + TK_SAFE_TOP - cvTop) / sc); /* 논리 y: 보드 최상단(타일 윗변) */
  const botLooseOf = (k) => Math.max(topSafe + 80, raiseTop - (TK_SAFE_BOT + 2) / sc - TK_GLOW_PAD * k);
  /* v151(#44093): 더미 크기는 5×5 오밀조밀 고정(TK_BOARD_W) — 세로로 늘려 채우지 않는다.
     가로·최대 확대율 상한(TK_KMAX) 안에서 정사각 K 하나(타일 1:1 유지) · 세로가 모자랄 때만 축소. */
  let K = Math.min(TK_KMAX, (420 - 24) / TK_BOARD_W);
  for (let i = 0; i < 3; i++) { const av = botLooseOf(K) - topSafe; if (av >= K * TK_BOARD_W) break; K = Math.max(0.8, av / TK_BOARD_W); }
  const botLoose = botLooseOf(K);
  const boardW = K * TK_BOARD_W, boardH = boardW;
  const boardTop = Math.max(topSafe, botLoose - boardH);            /* 트레이 위에 바닥 정렬 — 남는 위쪽은 달빛 광장 여백 */
  const ox = (420 - boardW) / 2, oy = boardTop;
  const o = { H: H, L: L, K: K, Kx: K, Ky: K, Kt: Kt, ox: ox, oy: oy, tx: tx, ty: ty, rowStep: TK_STEP, trayBottom: H - TK_TRAY_BOT, boardTop: boardTop, boardBottom: boardTop + boardH, m: { sc: sc, cvTop: cvTop, btnBot: btnBot } };
  if (G) G._geom = o;
  return o;
}
function tkTrayCy(){ const g = tkXf(); return g.ty + g.Kt * (TK_TRAY_Y + TK_SLOT_H / 2); }       /* 논리 y: 7칸 트레이 한가운데(474) */
function tkRaisePopY(){ const g = tkXf(); return g.ty + g.Kt * (TK_RAISE_Y - 4); }    /* 논리 y: 임시 5칸 위쪽 */
/* v170 병렬 2 (#70537): 트레이 탄성 재정렬 — 3매치로 3칸이 빠지면 뒤 타일들이 빈 자리로 스프링처럼 미끄러져 온다 */
function tkTrayShiftApply(G, preToks){
  if (!G || !preToks || !G.trayTok) return 0;
  const step = TK_SLOT_W + TK_SLOT_GAP; const sh = G.trayShift || (G.trayShift = []); const vl = G.trayVel || (G.trayVel = []);
  let moved = 0;
  for (let j = 0; j < G.trayTok.length; j++) {
    const oi = preToks.indexOf(G.trayTok[j]);
    const d = (oi >= 0 && oi !== j) ? (oi - j) * step : 0;   /* 오른쪽 타일은 + (왼쪽으로) · 왼쪽 타일은 - (오른쪽으로) */
    if (d) moved++;
    sh[j] = (sh[j] || 0) + d; vl[j] = 0;
  }
  sh.length = G.trayTok.length; vl.length = G.trayTok.length;
  if (moved) G.trayReorderFx = (G.trayReorderFx || 0) + 1;
  return moved;
}
function tkTrayShiftStep(G, dt){
  const sh = G.trayShift; if (!sh || !sh.length) return false;
  const vl = G.trayVel || (G.trayVel = []);
  let live = false;
  for (let i = 0; i < sh.length; i++) {
    let s = sh[i] || 0, v = vl[i] || 0;
    if (Math.abs(s) < 0.05 && Math.abs(v) < 0.6) { sh[i] = 0; vl[i] = 0; continue; }
    v += (-280 * s - 17 * v) * dt; s += v * dt;   /* k=280 · c=17 → 감쇠비 0.51, 살짝 넘쳤다가 제자리 */
    sh[i] = s; vl[i] = v; live = true;
  }
  return live;
}
function tkRelayout(G){
  if (!G || !G.cv) return;
  const nh = tkCanvasH();
  G._geom = null; G._dirty = true; /* v67(#52419): 캔버스·버튼 실측 위치가 바뀌면(리사이즈·첫 페인트) 안전창도 다시 계산 */
  if (nh !== G.H) { G.H = nh; try { G.cv.style.aspectRatio = G.W + ' / ' + G.H; } catch (e) {} try { tkRecompute(G); } catch (e) {} }
  V96.fitCanvas(G.cv, G.W, G.H);
  G._meas = tkMeasure(G, G.H); /* v94: 실측 캐시 갱신 */
}
function tkLayout(G, tile){
  /* v151(#44093): 같은 층은 48 간격(타일 46 + 숨 2) 오밀조밀 · 홀수 층은 반칸(23) 딱 겹침 —
     좌표는 보드 원점(0,0) 기준이고 ox/oy·K 변환이 화면 안에 아래 바닥 정렬로 놓는다 */
  const off = (tile.l & 1) ? TK_HALF : 0;
  return { x: tile.c * TK_STEP + off, y: tile.r * TK_STEP + off, w: TK_TILE, h: TK_TILE };
}
function tkOverlap(a, b){ return !(a.x + a.w <= b.x + 2 || b.x + b.w <= a.x + 2 || a.y + a.h <= b.y + 2 || b.y + b.h <= a.y + 2); }
function tkRecompute(G){
  let revealed = 0;
  for (let i = 0; i < G.tiles.length; i++) {
    const t = G.tiles[i]; if (t.gone) { t.free = false; continue; }
    const ra = tkLayout(G, t); let free = true;
    for (let j = 0; j < G.tiles.length; j++) { const o = G.tiles[j]; if (o.gone || o.l <= t.l) continue; const rb = tkLayout(G, o); if (tkOverlap(ra, rb)) { free = false; break; } }
    t.free = free;
    /* v10.9: 가려져 있던 ? 블라인드 타일은 위가 비워져 자유(free)가 되는 순간 뒤집혀 앞면 공개 + 톡! */
    if (free && t.blind) { t.blind = false; t.revealT = 0.34; t.pop = 0.5; revealed++; }
  }
  if (revealed) G._revealedN = (G._revealedN || 0) + revealed;
}
function tkBuild(G){
  const cfg = G.cfg; const rng = D._rng(cfg.seed);
  const shuffle = arr => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = (rng() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const n = cfg.tiles;
  const L = cfg.layers || 3; /* v10.9: 5스테이지+ 4층 스택 */
  const layers = [];
  if (L >= 4) {
    const l0 = Math.min(25, Math.ceil(n * 0.28)); layers.push(l0);
    const l1 = Math.min(25, Math.ceil((n - l0) * 0.30)); layers.push(l1);
    const l2 = Math.min(25, Math.ceil((n - l0 - l1) * 0.38)); layers.push(l2);
    layers.push(Math.max(0, n - l0 - l1 - l2));
  } else {
    layers.push(Math.min(25, Math.ceil(n * 0.40)), 0, 0);
    layers[1] = Math.min(25, Math.ceil((n - layers[0]) * 0.60));
    layers[2] = n - layers[0] - layers[1];
  }
  const cells = Array.from({length:25}, (_, i) => [Math.floor(i/5), i%5]);
  /* v151(#44093): 오밀조밀 — 가운데부터 채우는 중심 우선 순서(약간의 난수 지터)로 각 층의 칸을 고른다.
     위층일수록 가운데에 몰려 피라미드처럼 촘촘하고, 빈 칸은 가장자리로만 생긴다 */
  const centerOrder = () => cells.map(c => ({ r: c[0], c: c[1], d: (c[0] - 2) * (c[0] - 2) + (c[1] - 2) * (c[1] - 2) + rng() * 1.6 })).sort((a, b) => a.d - b.d).map(o => [o.r, o.c]);
  const groups = shuffle(Array.from({length: n / 3}, (_, i) => i % cfg.types));
  // Build a legal top-to-bottom removal order.
  const counts = [];
  if (cfg.seq) {
    /* v10.8: 연속 순서 매치 — 해법 순서가 [A][A][A][B][B][B]… 로 이어지게 3개씩 묶어 배치 */
    for (let i = 0; i < groups.length; i++) counts.push(groups[i], groups[i], groups[i]);
  } else {
    // Interleave pairs of triples: A,B,A,B,A,B needs at most five tray slots, so a seven-slot solution exists.
    for (let i = 0; i < groups.length; i += 2) {
      const a = groups[i], b = groups[i+1];
      if (b === undefined) counts.push(a,a,a); else counts.push(a,b,a,b,a,b);
    }
  }
  const tiles = [];
  for (let l = L - 1; l >= 0; l--) {
    for (const [r,c] of centerOrder().slice(0,layers[l])) {
      const id = tiles.length;
      tiles.push({id, type:counts[id], l, r, c, gone:false, free:false, pop:0, blind:false, revealT:0});
    }
  }
  G.tiles = tiles; G._order = tiles.slice().sort((a, b) => a.l - b.l || a.r - b.r || a.c - b.c); tkRecompute(G);
  /* v10.9: 5스테이지+ — 가려진 아래층 타일 일부를 뒤집힌 ? 블라인드 타일로 (자유가 되면 자동 공개) */
  if (cfg.blind) {
    for (const t of tiles) { if (t.l < L - 1 && !t.free && rng() < 0.6) { t.blind = true; t.revealT = 0; } }
  }
  /* v89: 황금 보물 타일 — 판마다 랜덤 1세트(같은 타입 3개)가 황금 테두리 + 반짝이로 출현 */
  G.goldIds = []; G.goldType = -1;
  try {
    const nTri = Math.floor(tiles.length / 3);
    let picked = null;
    if (nTri >= 1) {
      const gi = (rng() * nTri) | 0;
      const ids = [gi * 3, gi * 3 + 1, gi * 3 + 2].filter(i => tiles[i]);
      if (ids.length === 3 && tiles[ids[0]].type === tiles[ids[1]].type && tiles[ids[1]].type === tiles[ids[2]].type) picked = ids.map(i => tiles[i]);
    }
    if (!picked) {
      const byT = {}; tiles.forEach(t => (byT[t.type] = byT[t.type] || []).push(t));
      const ks = Object.keys(byT).filter(k => byT[k].length >= 3);
      if (ks.length) { const k = ks[(rng() * ks.length) | 0]; picked = byT[k].slice(0, 3); }
    }
    if (picked) { picked.forEach(t => { t.gold = true; t.blind = false; }); G.goldIds = picked.map(t => t.id); G.goldType = picked[0].type; }
  } catch (e) {}
}
/* v89: 트레이 슬롯별 황금 여부 배열을 트레이 길이에 맞춘다 */
function tkGoldArr(G){
  if (!G) return [];
  if (!Array.isArray(G.trayGold)) G.trayGold = [];
  if (!Array.isArray(G.raiseGold)) G.raiseGold = [];
  while (G.trayGold.length < G.tray.length) G.trayGold.push(false);
  if (G.trayGold.length > G.tray.length) G.trayGold.length = G.tray.length;
  return G.trayGold;
}
/* v79(?v=79): 타일 트리오! 하단 도구 4종 — 정적 3D WebP 실재 경로(assets/ui/tileking-tools/) + 누락/빈 칸 방어 폴백(data-fb) */
const TK_TOOL_ART = {
  undo: { src: 'assets/ui/tileking-tools/tk-undo.webp?v=54', fb: 'assets/artpack/boosters-a/puzzle_undo.webp?v=54' },
  wand: { src: 'assets/ui/tileking-tools/tk-wand.webp?v=54', fb: 'assets/items/p1-tiers/rare-wand.webp?v=54' },
  shuffle: { src: 'assets/ui/tileking-tools/tk-shuffle.webp?v=54', fb: 'assets/artpack/boosters-b/tile_shuffle.webp?v=54' },
  raise: { src: 'assets/ui/tileking-tools/tk-raise.webp?v=54', fb: 'assets/artpack/mechanics/arrow_up.webp?v=54' }
};
function tkToolIconHtml(kind){
  const a = TK_TOOL_ART[kind]; if (!a) return '';
  return '<img class="tk-img" src="' + a.src + '" data-fb="' + a.fb + '" data-fb-kind="' + kind + '" alt="" draggable="false">';
}
/* 1차: 원본 로드 실패 → data-fb 대체 3D WebP 로 교체 · 2차: 둘 다 실패해도 빈 칸이 되지 않게 색 배지(.tk-ico-fallback) */
function tkGuardToolIcons(root){
  if (!root) return;
  root.querySelectorAll('.v96-tkbtn img.tk-img').forEach(img => {
    if (img._tkGuarded) return; img._tkGuarded = true;
    const a = TK_TOOL_ART[img.getAttribute('data-fb-kind') || ''] || {};
    const ico = img.parentElement;
    const deadFallback = () => { img.setAttribute('data-fb-state', 'dead'); img.style.display = 'none'; if (ico) ico.classList.add('tk-ico-fallback'); };
    const toFallback = () => {
      if (img.getAttribute('data-fb-state') === 'fb' || img.getAttribute('data-fb-state') === 'dead') { deadFallback(); return; }
      if (a.fb) { img.setAttribute('data-fb-state', 'fb'); img.src = a.fb; return; }
      deadFallback();
    };
    img.addEventListener('error', toFallback);
    img.addEventListener('load', () => { if (img.naturalWidth > 0 && ico) ico.classList.remove('tk-ico-fallback'); });
    if (img.complete && img.naturalWidth === 0) toFallback();
  });
}
/* v79: 5판 단위 챕터(1~5 · 6~10 · 11~15 · 16~20 · 21~25 · 26~30) — 배경/조명 톤 로테이션 */
const TK_CHAPTER_NAMES = ['보랏빛 정원', '노을 산책로', '민트 숲길', '황금 성채', '별빛 계단', '홍련 신전'];
function tkChapterOf(stage){ return ((Math.floor((Math.max(1, Math.round(stage || 1)) - 1) / 5) % 6) + 6) % 6; } /* v84: 31+ 도 5판 단위 6바이옴 무한 순환 */
function tileStart(stage){
  try { tkEnsurePopText(); } catch (e) {}
  try { injectV104TileKingStyle(); } catch (e) {}
  const cfg = D.tileKingStage(stage);
  const tkCh = tkChapterOf(stage);
  try { const apEl = document.getElementById('arcadePlay'); if (apEl) apEl.setAttribute('data-tkch', String(tkCh)); } catch (e) {}
  try { V96.bgImg('tileking-bg'); } catch (e) {}
  const root = V96.mkHud('tileHud', '타일 트리오!', '겹겹이 쌓인 젤리 타일 — 3개 모아 매치!', '');
  try { root.setAttribute('data-tkch', String(tkCh)); } catch (e) {}
  const W_ = 420, H_ = tkCanvasH();
  const cv = V96.mountCanvas(root, W_, H_);
  const G = TK.G = { id: 'tileking', active: true, t: 0, stage, cfg, chapter: tkCh, root, cv, W: W_, H: H_, over: false, won: false, score: 0, time: cfg.time, tiles: [], tray: [], items: { undo: 3, wand: 1, shuffle: 1, raise: 1 }, history: [], combo: 0, bestCombo: 0, fly: [], pops: [], parts: [], res: null, seq: !!cfg.seq, raiseSlots: [], raiseToks: [], raiseFree: 1, raiseCost: 20, raiseUsed: 0, raiseT: 0, trayPend: [], trayTok: [], trayPop: [], _tokSeq: 0,
    /* v82: 연쇄 콤보 윈도우·피버 게이지·도구 발동 플래시·콤보 배지 */ comboT: 0, feverT: 0, feverPts: 0, feverN: 0, toolFx: null, toolUse: 0, lastTool: null, comboFx: null,
    /* v89: 황금 보물 타일(3개 세트) · 5의 배수 보너스 판 */ trayGold: [], raiseGold: [], goldIds: [], goldType: -1, goldDone: 0, goldMatched: 0, goldCoins: 0, lastGoldTool: null, goldFx: null, bonusStage: (stage % 5 === 0), bonusCoins: 0,
    /* v144: 3매치 합체 비행·도구 슬롯 피드백·섞기 스윕·되돌리기 고스트 비행 */ trayMatchFx: null, toolSlotFx: null, shuffleFx: null, undoFly: null };
  tkBuild(G);
  if (TK.observer) TK.observer.disconnect();
  TK.observer = new ResizeObserver(() => {
    if (G.active) tkRelayout(G);
  });
  TK.observer.observe(cv.parentElement);
  root.querySelector('.v96-goal').textContent = '점';
  root.querySelector('.v96-title span').textContent = stage + '단계 · ' + (G.seq ? '연속 매치' : '자유 매치') + ' · ' + TK_CHAPTER_NAMES[tkCh] + (G.bonusStage ? ' · 보너스 판 ×2!' : '');
  /* v50(#48580·41760): 도구 4종을 상단(헤더와 겹침·배지 잘림)에서 7칸 트레이 바로 아래(엄지 닿는 하단)로 이동 + 선명한 컬러 SVG 아이콘 */
  root.querySelector('.v96-subhead').innerHTML = '';
  /* v52(#11): 단색 선 SVG → 3D 글로시 컬러 게임 그래픽 아이콘 4종 (하늘 U턴 · 보라/황금 마법봉 · 주황/노랑 셔플 · 민트 위로 화살표) */
  const _tkIco = {
    undo: tkToolIconHtml('undo'),
    wand: tkToolIconHtml('wand'),
    shuffle: tkToolIconHtml('shuffle'),
    raise: tkToolIconHtml('raise')
  };
  root.querySelector('.v96-foot').innerHTML =
    '<div class="v96-tkitems">' +
      '<button type="button" class="v96-tkbtn undo" data-tk-item="undo" aria-label="되돌리기"><span class="tk-ico" aria-hidden="true">' + _tkIco.undo + '</span><i>3</i></button>' +
      '<button type="button" class="v96-tkbtn wand" data-tk-item="wand" aria-label="마법봉"><span class="tk-ico" aria-hidden="true">' + _tkIco.wand + '</span><i>1</i></button>' +
      '<button type="button" class="v96-tkbtn shuffle" data-tk-item="shuffle" aria-label="섞기"><span class="tk-ico" aria-hidden="true">' + _tkIco.shuffle + '</span><i>1</i></button>' +
      '<button type="button" class="v96-tkbtn raise" data-tk-item="raise" aria-label="올리기"><span class="tk-ico" aria-hidden="true">' + _tkIco.raise + '</span><i>1</i></button>' +
    '</div>';
  tkGuardToolIcons(root);
  /* v94(#55196): 한 줄 안내 — 블라인드 판은 ? 안내만, 일반 판은 황금 안내만(둘 다 붙이면 말줄임으로 잘림)
     v104(#56495): 실기기 「황금 3=보둘」 잘림 → 한 줄 말줄임 0 짧은 문구
     v113(#57602): 맨 아래 안내 바·빈칸 큰 바 완전 삭제 — 팁은 최초 1회 토스트로만 안내 */
  G.tip = G.cfg.blind ? '?는 위 비우면 열림 · 같은 3개' : (G.seq ? '같은 3개 모으기 · 황금=보너스' : '같은 3개 모으기 · 순서 자유');
  /* v127: 시작 직후 보드 중앙을 가리던 1회성 팁 토스트 제거 — 안내는 캔버스 빈칸·경고 배지와 도구 아이콘이 담당 */
  root.querySelectorAll('[data-tk-item]').forEach(b => b.addEventListener('click', () => tkItem(b.getAttribute('data-tk-item'))));
  RT.active = 'tileking'; RT.onDown = (x, y) => { const yy = y * G.H / (cv._tkTapH || G.H); tileTap(x, yy); }; RT.onMove = null; RT.onUp = null;
  cv._tkTapH = H_;
  V96.bindTap(cv, W_, H_, () => {});
  V96.fitCanvas(cv, W_, H_); G._meas = tkMeasure(G, G.H); setTimeout(() => { if (G.active) tkRelayout(G); }, 60);
  V96.startLoop('tileking', G, (dt) => tileStep(dt));
  tkSync(G);
  if (G.bonusStage) { try { V96.banner(G.root, '보너스 판! 클리어 코인 ×2', 'fever'); V96.confetti(G.root, 30, ['#FFE066', '#FFF3A8', '#FFB23A', '#FFFFFF']); } catch (e) {} }
}
function tkTrayRects(){ /* v66: 트레이 블록 설계 좌표(420폭 기준) — 그릴 때·히트 판정 모두 트레이 변환(균일 Kt)을 거친다
  v151(#44093): 임시 5칸과 같은 공용 슬롯 상자(44×40·r11·간격 4) — 두 줄 크기 100% 동일 */ const w = TK_SLOT_W, gap = TK_SLOT_GAP; const x0 = (420 - (7 * w + 6 * gap)) / 2; return Array.from({ length: 7 }, (_, i) => ({ x: x0 + i * (w + gap), y: TK_TRAY_Y, w: w, h: TK_SLOT_H })); }
/* v10.8(#45153): 트레이 위 임시 보관 — v10.9(?v=40): 3칸 → 5칸 확장 (420px 캔버스에 가지런히) */
const TK_RAISE_MAX = 5;
function tkRaiseRects(){ /* v151(#44093): 7칸 트레이와 공용 슬롯 상자(44×40·r11·간격 4) — 가로·세로·모서리 완전 통일 */ const w = TK_SLOT_W, gap = TK_SLOT_GAP; const x0 = (420 - (TK_RAISE_MAX * w + (TK_RAISE_MAX - 1) * gap)) / 2; return Array.from({ length: TK_RAISE_MAX }, (_, i) => ({ x: x0 + i * (w + gap), y: TK_RAISE_Y, w: w, h: TK_SLOT_H })); }
/* v82: 도구 4종(되돌리기·마법봉·섞기·올리기) 발동 쥬스 — 전용 토스트 + 컬러 섬광/확산 링(toolFx) + 색종이 + 파티클 + 효과음 */
const TK_TOOL_STYLE = {
  undo:    { label: '되돌리기!',   cols: ['#7FE0FF', '#B8F0FF', '#FFFFFF'],       sfx: 'cancel', conf: 14, n: 16 },
  wand:    { label: '마법봉 발동!', cols: ['#FFE14A', '#FF3D9C', '#3DE0FF', '#C58BFF'], sfx: 'boom',   conf: 32, n: 26 },
  shuffle: { label: '타일 섞기!',  cols: ['#FFD45E', '#FFF3A8', '#FF9A3C'],       sfx: 'flip',   conf: 22, n: 20 },
  raise:   { label: '위로 올리기!', cols: ['#8BE8BC', '#C9FFE3', '#37E07A'],       sfx: 'select', conf: 16, n: 16 }
};
function tkToolJuice(G, kind, opt){
  const st = TK_TOOL_STYLE[kind]; if (!st || !G) return;
  opt = opt || {};
  G.toolFx = { kind: kind, t: 0, dur: 0.62 }; G.toolUse = (G.toolUse || 0) + 1; G.lastTool = kind;
  try { V96.banner(G.root, opt.label || st.label, 'tk-tool tk-' + kind); } catch (e) {}
  try { V96.confetti(G.root, Math.min(14, st.conf), ['#FCFAF7', '#1E5B52', '#F4B63F']); } catch (e) {}
  try {
    const cx = opt.x != null ? opt.x : 210, cy = opt.y != null ? opt.y : tkTrayCy();
    for (let k = 0; k < Math.min(14, st.n); k++) { const a = (k / Math.min(14, st.n)) * TAU + Math.random() * 0.45; const sp = 70 + Math.random() * (kind === 'wand' ? 240 : 150); G.parts.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 90, grav: kind === 'raise' ? 110 : 340, life: 0.75, max: 0.75, c: ['#1E5B52', '#F4B63F', '#FCFAF7'][k % 3], r: rnd(2.2, 5.0) }); }
  } catch (e) {}
  try { V96.sfx(st.sfx); } catch (e) {}
}
function tkRaiseToggle(){
  const G = TK.G; if (!G || !G.active || G.over) return;
  if (G.raiseSlots.length) {
    /* 다시 내리기: 트레이 앞쪽으로 복원 */
    if (G.tray.length + G.raiseSlots.length > 7) { V96.sfx('err'); G.pops.push({ x: 210, y: tkRaisePopY(), text: '트레이 자리 부족!', c: '#E84545', t: 0, dur: 0.8 }); return; }
    { tkGoldArr(G); const _n = G.raiseSlots.length;
      /* v127: 내려온 타일에 새 토큰을 붙여 trayTok/trayPend/trayPop 길이를 트레이와 1:1 유지 + 되돌리기 기록 토큰 갱신 */
      const _rtoks = G.raiseToks || []; const _newToks = []; for (let i = 0; i < _n; i++) _newToks.push(++G._tokSeq);
      if (_rtoks.length) { for (const h of G.history) { const k2 = _rtoks.indexOf(h.tok); if (k2 >= 0) h.tok = _newToks[k2]; } }
      G.tray = G.raiseSlots.concat(G.tray); G.raiseSlots = []; G.trayGold = (G.raiseGold || []).slice(0, _n).concat(G.trayGold); while (G.trayGold.length < G.tray.length) G.trayGold.push(false); G.raiseGold = [];
      const _pend = G.trayPend || []; const _pop = G.trayPop || []; const _tok = G.trayTok || [];
      G.trayPend = new Array(_n).fill(false).concat(_pend); G.trayTok = _newToks.concat(_tok); G.trayPop = new Array(_n).fill(0.7).concat(_pop); G.raiseToks = [];
      /* v144: 다시 내리기 — 내려앉은 트레이 슬롯 위로 위쪽 꺾쇠 피드백 */
      try { G.toolSlotFx = { kind: 'raise', t: 0, dur: 0.42, slots: Array.from({ length: _n }, function(_, _i){ return _i; }), area: 'tray' }; } catch (e) {} }
    G.raiseT = 0.26;
    V96.sfx('action:tilePick'); V96.haptic(8); tkToolJuice(G, 'raise', { label: '다시 내렸어요!', x: 210, y: tkRaisePopY() }); tkSync(G); return;
  }
  if (!G.tray.length) { V96.sfx('err'); return; }
  if (G.items.raise <= 0) {
    if ((D.game.coins || 0) < G.raiseCost) { V96.sfx('err'); V96.banner(G.root, '코인 부족! (필요 ' + G.raiseCost + ')', 'warn'); return; }
    D.game.coins -= G.raiseCost; try { D.save(); } catch (e) {}
  } else G.items.raise--;
  const take = Math.min(TK_RAISE_MAX, G.tray.length);
  tkGoldArr(G); G.raiseSlots = G.tray.splice(0, take); G.raiseGold = G.trayGold.splice(0, take); G.raiseT = 0.3; G.raiseUsed++;
  /* v127: 올린 타일의 토큰·대기열도 함께 분리 (트레이 배열과 길이 1:1 유지) */
  G.raiseToks = (G.trayTok || []).splice(0, take); (G.trayPend || []).splice(0, take); (G.trayPop || []).splice(0, take);
  /* v144: 올리기 — 올라간 임시 보관 슬롯에 상승 꺾쇠 피드백 */
  try { G.toolSlotFx = { kind: 'raise', t: 0, dur: 0.42, slots: Array.from({ length: take }, function(_, _i){ return _i; }), area: 'raise' }; } catch (e) {}
  V96.haptic(8); tkToolJuice(G, 'raise', { x: 210, y: tkRaisePopY() }); G.pops.push({ x: 210, y: tkRaisePopY(), text: '쏙!', c: '#0F766E', t: 0, dur: 0.6 });
  tkSync(G);
}
function tkSync(G){
  G._dirty = true; /* v151: 상태 변화 = 다음 프레임 1회만 캔버스 재드로우 */
  const root = G.root; const cleared = G.tiles.filter(t => t.gone).length;
  const free = 7 - G.tray.length;
  const foot = root.querySelector('.v96-foot');
  const tipEl = foot.querySelector('.tk-tip'), slotEl = foot.querySelector('.tk-slots');
  const tip = free <= 2 ? '빈칸 부족! 같은 3개 모으기' : G.tip;
  /* v50(#48595): 텍스트 줄바꿈으로 하단 바 높이가 변해 보드가 위로 튀던 문제 — 한 줄 고정(textContent 변경만) */
  if (tipEl && tipEl.textContent !== tip) tipEl.textContent = tip;
  const slots = '빈칸 ' + free;
  if (slotEl && slotEl.textContent !== slots) slotEl.textContent = slots;
  foot.classList.toggle('tight', free <= 2);
  /* v127: 트레이 5~6칸 사용(빈칸 2·1) 경고 상태를 DOM에도 표기 */
  root.classList.toggle('tk-warn', free <= 2);
  root.classList.toggle('tk-danger', free <= 1);
  root.classList.toggle('urgent', G.time <= 10);
  const sc = root.querySelector('.v96-score'); if (sc.textContent !== String(G.score)) sc.textContent = G.score;
  const tag = root.querySelector('.v96-tag'); const tt = Math.ceil(G.time) + '초 · 남은 타일 ' + (G.tiles.length - cleared) + (G.feverT > 0 ? ' · FEVER ×2' : ''); if (tag.textContent !== tt) tag.textContent = tt;
  root.querySelectorAll('[data-tk-item]').forEach(b => {
    const k = b.getAttribute('data-tk-item'); const iEl = b.querySelector('i'); if (!iEl) return;
    if (k === 'raise') {
      const lbl = b.querySelector('.tk-raise-lbl'); if (lbl) lbl.textContent = G.raiseSlots.length ? '내리기' : G.items.raise ? '올리기' : G.raiseCost + '코인';
      iEl.textContent = G.raiseSlots.length ? String(G.raiseSlots.length) : String(G.items.raise);
      b.classList.toggle('on', G.raiseSlots.length > 0);
      iEl.hidden = !G.raiseSlots.length && !G.items.raise;
      b.disabled = !G.raiseSlots.length && (!G.tray.length || (!G.items.raise && (D.game.coins || 0) < G.raiseCost));
      b.classList.toggle('off', b.disabled);
      return;
    }
    iEl.textContent = G.items[k];
    b.disabled = !G.items[k] || (k === 'undo' && !G.history.length) || (k === 'wand' && !G.tray.length);
    b.classList.toggle('off', b.disabled);
  });
}
function tkItem(kind){
  const G = TK.G; if (!G || !G.active || G.over) return;
  if (kind === 'raise') { tkRaiseToggle(); return; }
  if (G.items[kind] <= 0) { V96.sfx('err'); return; }
  if (kind === 'undo') {
    /* v127: 되돌리기는 '지금 트레이(또는 임시 보관)에 실제로 남아 있는' 마지막 타일만 복원한다.
       마법봉·매치로 이미 사라진 기록을 되살리거나 같은 색의 다른 타일을 지우던 예외 방어 */
    let last = null, idx = -1, ri = -1;
    while (G.history.length) {
      const h = G.history[G.history.length - 1];
      let i = -1; if (h.tok != null && G.trayTok) i = G.trayTok.indexOf(h.tok);
      if (i >= 0) { last = G.history.pop(); idx = i; break; }
      const r = G.raiseSlots ? G.raiseSlots.lastIndexOf(h.trayEntry) : -1;
      if (r >= 0) { last = G.history.pop(); ri = r; break; }
      G.history.pop(); /* 이미 트레이·보관에서 사라진 기록은 버린다 */
    }
    if (!last) { V96.sfx('err'); tkSync(G); return; }
    tkGoldArr(G);
    /* v144: 되돌리기 시각 피드백 — 비워진 트레이 슬롯 딥틸 링 + 타일이 보드 제자리로 날아가는 고스트 비행 */
    try {
      const _tr0 = tkTrayRects(); const _xf0 = tkXf(); const _slotIdx = ri >= 0 ? ri : idx;
      const _rslot = ri >= 0 ? tkRaiseRects()[ri] : _tr0[idx];
      if (ri >= 0 ? G.raiseSlots[ri] != null : idx >= 0) G.toolSlotFx = { kind: 'undo', t: 0, dur: 0.42, slots: [_slotIdx], area: ri >= 0 ? 'raise' : 'tray' };
      if (_rslot && last.tile) {
        const _lr = tkLayout(G, last.tile);
        G.undoFly = { t: 0, dur: 0.34, type: last.trayEntry, x0: _xf0.tx + _xf0.Kt * (_rslot.x + _rslot.w / 2), y0: _xf0.ty + _xf0.Kt * (_rslot.y + _rslot.h / 2), x1: _xf0.ox + _xf0.Kx * (_lr.x + 23), y1: _xf0.oy + _xf0.Ky * (_lr.y + 23) };
      }
    } catch (e) {}
    if (idx >= 0) { if (G.trayPend && G.trayPend[idx]) { const _tk0 = G.trayTok[idx]; G.fly = G.fly.filter(f => f.tok !== _tk0); }
      G.tray.splice(idx, 1); G.trayGold.splice(idx, 1); if (G.trayPend) { G.trayPend.splice(idx, 1); G.trayTok.splice(idx, 1); G.trayPop.splice(idx, 1); } }
    else if (ri >= 0) { G.raiseSlots.splice(ri, 1); if (G.raiseToks) G.raiseToks.splice(ri, 1); if (G.raiseGold && ri < G.raiseGold.length) G.raiseGold.splice(ri, 1); }
    last.tile.gone = false; last.tile.pop = 0.4; G.items.undo--; tkRecompute(G); V96.haptic(8); tkToolJuice(G, 'undo', { x: 210, y: tkTrayCy() });
  } else if (kind === 'wand') {
    // 트레이에서 가장 많은 같은 타입 3개 제거(없으면 3개 모두 반짝 제거)
    const cnt = {}; G.tray.forEach(t => cnt[t] = (cnt[t] || 0) + 1);
    let best = -1, bn = 0; Object.keys(cnt).forEach(k => { if (cnt[k] > bn) { bn = cnt[k]; best = +k; } });
    let removed = 0; const _rmToks = []; const _rmSlots = [];
    tkGoldArr(G);
    /* v127: 지운 타일의 토큰을 전부 기록(착지 여부 무관) — 비행 취소·되돌리기 기록 정리 공용 */
    const _rmAt = (i) => { _rmSlots.push(i); if (G.trayTok) _rmToks.push(G.trayTok[i]); if (G.trayPend) { G.trayPend.splice(i, 1); G.trayTok.splice(i, 1); G.trayPop.splice(i, 1); } G.tray.splice(i, 1); G.trayGold.splice(i, 1); };
    if (bn >= 3) { for (let i = G.tray.length - 1; i >= 0 && removed < 3; i--) { if (G.tray[i] === best) { _rmAt(i); removed++; } } }
    else { removed = Math.min(3, G.tray.length); for (let k0 = 0; k0 < removed; k0++) _rmAt(0); }
    if (!removed) { V96.sfx('err'); return; }
    /* v144: 마법봉(유도 자석) 발동 — 비워진 슬롯 3칸에 허니 스파크가 튄다 */
    try { G.toolSlotFx = { kind: 'wand', t: 0, dur: 0.46, slots: _rmSlots.slice(), area: 'tray' }; } catch (e) {}
    if (_rmToks.length) G.fly = G.fly.filter(f => _rmToks.indexOf(f.tok) < 0);
    /* v127: 마법봉으로 지운 타일의 되돌리기 기록 제거 — 유령 타일 복원 방지 */
    if (_rmToks.length) G.history = G.history.filter(h => !(h.tok != null && _rmToks.indexOf(h.tok) >= 0));
    G.items.wand--; G.score += 80 * removed; tkToolJuice(G, 'wand', { x: 210, y: tkTrayCy() });
  } else if (kind === 'shuffle') {
    const alive = G.tiles.filter(t => !t.gone); const types = alive.map(t => t.type);
    for (let i = types.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = types[i]; types[i] = types[j]; types[j] = t; }
    alive.forEach((t, i) => { t.type = types[i]; t.pop = 0.4; });
    /* v89: 섞기 후에도 황금 보물 타일은 같은 타입 3개 세트 유지 — 새 세트 재지정 */
    alive.forEach(t => { t.gold = false; });
    G.goldIds = []; G.goldType = -1;
    { const byT = {}; alive.forEach(t => (byT[t.type] = byT[t.type] || []).push(t)); const ks = Object.keys(byT).filter(k => byT[k].length >= 3);
      if (ks.length) { const k = ks[(Math.random() * ks.length) | 0]; const pick = byT[k].slice(0, 3); pick.forEach(t => { t.gold = true; t.blind = false; }); G.goldIds = pick.map(t => t.id); G.goldType = +k; } }
    G.items.shuffle--; V96.haptic(10);
    /* v144: 섞기 — 보드를 가로지르는 빛 스윕 + 트레이 슬롯 사선 글린트 */
    try { G.toolSlotFx = { kind: 'shuffle', t: 0, dur: 0.42, slots: G.tray.map(function(_, _i){ return _i; }), area: 'tray' }; G.shuffleFx = { t: 0, dur: 0.36 }; } catch (e) {}
    tkToolJuice(G, 'shuffle', { x: 210, y: 230 });
  }
  tkSync(G);
  if (G.tray.length >= 7) tkLoseCheck(G);
}
function tkLoseCheck(G){
  if (G.tray.length >= 7) { V96.end('tileking', G, { win: false, stage: G.stage, stars: 0, coins: 10 + G.stage * 2, xp: 8 + G.stage, score: G.score, maxCombo: G.bestCombo }); return true; }
  return false;
}
function tileTap(lx, ly){
  const G = TK.G; if (!G || !G.active || G.over) return;
  const xf = tkXf();
  /* v66: 임시 보관 5칸 탭 → 다시 내리기 (트레이 블록 변환으로 역산) */
  { const rx = (lx - xf.tx) / xf.Kt, ry = (ly - xf.ty) / xf.Kt; const rr = tkRaiseRects(); for (let i = 0; i < rr.length; i++) { const r = rr[i]; if (inRect(rx, ry, r.x, r.y, r.w, r.h)) { if (G.raiseSlots.length) tkRaiseToggle(); return; } } }
  /* v66: 보드 타일 — 보드 변환(Kx·Ky)으로 역산해 1:1 히트 판정 */
  const bx = (lx - xf.ox) / xf.Kx, by = (ly - xf.oy) / xf.Ky;
  // v10.1: 탭 지점에서 가장 위층(l 최대) 타일을 찾는다 — 가려진 타일이면 사라지지 않고 톡! 거절
  let top = null;
  for (const t of G.tiles) { if (t.gone) continue; const r = tkLayout(G, t); if (inRect(bx, by, r.x, r.y, r.w, r.h)) { if (!top || t.l > top.l || (t.l === top.l && t.r >= top.r)) top = t; } }
  if (!top) return;
  if (!top.free) {
    top.shakeT = 0.34; G.rejects = (G.rejects || 0) + 1;
    V96.sfx('err'); V96.haptic(14);
    { const tr0 = tkLayout(G, top); G.pops.push({ x: xf.ox + xf.Kx * (tr0.x + 23), y: xf.oy + xf.Ky * (tr0.y + 6), text: '톡!', c: '#1E5B52', t: 0, dur: 0.55 }); }
    try { bjTok(); } catch (e) {}
    return;
  }
  let hit = top;
  if (G.tray.length >= 7) return;
  hit.gone = true;
  /* v52(#12): 클릭 즉시 트레이에 그리지 않는다 — 슬롯은 'pending(예약)'만, 비행 도착 순간 pop-in 등장 */
  const _tok = ++G._tokSeq;
  tkGoldArr(G); G.tray.push(hit.type); G.trayGold.push(!!hit.gold); G.trayPend.push(true); G.trayTok.push(_tok); G.trayPop.push(0);
  G.history.push({ tile: hit, trayEntry: hit.type, tok: _tok });
  const r0 = tkLayout(G, hit); const _slotR = tkTrayRects()[G.tray.length - 1]; G.fly.push({ type: hit.type, gold: !!hit.gold, x0: xf.ox + xf.Kx * (r0.x + 23), y0: xf.oy + xf.Ky * (r0.y + 23), x1: xf.tx + xf.Kt * (_slotR.x + _slotR.w / 2), y1: xf.ty + xf.Kt * (_slotR.y + _slotR.h / 2), t: 0, dur: TK_FLY_DUR, tok: _tok, pc: 0 });
  G.tapPops = (G.tapPops || 0) + 1; /* v104(#56344): 타일 클릭 팝 탄성 카운트 */
  /* v170(#70537): 입체 들림 — 탭한 자리에서 작은 톡 파티클이 튀고, 비행 타일이 들려 올라가며 바닥 그림자가 따라온다 */
  G.lifts = (G.lifts || 0) + 1;
  try { for (let _k = 0; _k < 6; _k++) { const _a = (_k / 6) * TAU + Math.random() * 0.5; const _sp = 26 + Math.random() * 60; G.parts.push({ x: xf.ox + xf.Kx * (r0.x + 23), y: xf.oy + xf.Ky * (r0.y + 23), vx: Math.cos(_a) * _sp, vy: Math.sin(_a) * _sp - 36, grav: 200, life: 0.3, max: 0.3, c: ['#1E5B52', '#F4B63F', '#FCFAF7'][_k % 3], r: rnd(1.8, 3.4) }); } } catch (e) {}
  tkRecompute(G); G.score += 10; V96.sfx('action:tilePick'); V96.haptic(6);
  if (G._revealedN > 0) { G._revealedN = 0; try { V96.sfx('flip'); } catch (e) {} }
  /* 3매치 판정·승패 체크는 비행이 모두 도착한 뒤 tkResolveTray(G) 에서만 (연타 시 슬롯 꼬임 0) */
  tkSync(G);
}
/* v52(#12): 날아온 타일이 정확히 도착한 순간 트레이 타일을 pop-in 노출 + 3매치/승패 판정 */
function tkFlyLand(G, f){
  if (!G || !G.active || !f) return;
  if (f.tok != null && G.trayTok) { const idx = G.trayTok.indexOf(f.tok); if (idx >= 0) { G.trayPend[idx] = false; G.trayPop[idx] = 1; try { V96.haptic(4); } catch (e) {} } }
  tkResolveTray(G);
}
/* v104(#56344·#56363): 이중 스티커 POP 글씨 연결 — petland-pop-text.js 가 있으면 사용 */
function tkEnsurePopText(){
  if (window.CPL_POP || window.__cplPopReq) return;
  window.__cplPopReq = 1;
  try {
    const sc = document.querySelector('script[src*="petland-v96-games-b.js"]');
    const q = sc && sc.src.indexOf('?') >= 0 ? sc.src.slice(sc.src.indexOf('?')) : '';
    const el = document.createElement('script'); el.async = true; el.src = 'js/petland-pop-text.js' + q; (document.head || document.documentElement).appendChild(el);
  } catch (e) {}
}
function tkPop(text, sub, kind){
  try {
    const P = window.CPL_POP; const G = TK.G;
    if (!P || typeof P.show !== 'function' || !G || !G.cv) return false;
    const cr = G.cv.getBoundingClientRect();
    P.show(text, sub || '', kind || 'combo', cr.left + cr.width / 2, cr.top + cr.height * 0.36);
    return true;
  } catch (e) { return false; }
}
/* ---------------- v104(#56495 · 43639): 타일 트리오! 실기기 피드백 — 보드 매트 제거 · 도구 4종 불투명 #FAF8F4 통일 ---------------- */
const V104_TK_CSS = [
  'html.v104tk body #arcadePlay[data-game="tileking"] #tileHud .v96-stage,',
  'html.v104tk body #arcadePlay.v59[data-game="tileking"] #tileHud .v96-stage { background: transparent !important; background-image: none !important; border: 0 !important; box-shadow: none !important; border-radius: 0 !important; }',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn,',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn.undo,',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn.wand,',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn.shuffle,',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn.raise { flex: 0 0 46px !important; width: 46px !important; min-width: 46px !important; max-width: 46px !important; height: 46px !important; min-height: 46px !important; max-height: 46px !important; padding: 0 !important; border-radius: 50% !important; background: rgba(252, 250, 247, .66) !important; background-image: none !important; border: 0 !important; opacity: 1 !important; filter: none !important; box-shadow: 0 3px 10px rgba(8, 10, 24, .24), inset 0 1px 0 rgba(255, 255, 255, .60) !important; gap: 0 !important; }',
  /* v113(#57585·#57602·#57612): Tile Master 식 — 거대 흰 사각 박스 완전 삭제 → 44~46px 원형 아이콘 부스터 4개(차분한 반투명 1톤) + 우상단 작은 숫자 배지 + 한글 라벨 제거 */
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-foot { flex-direction: row !important; justify-content: center !important; align-items: center !important; gap: 0 !important; }',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-foot .v96-tkitems { display: flex !important; justify-content: center !important; align-items: center !important; gap: 14px !important; width: 100% !important; padding: 0 !important; box-sizing: border-box !important; }',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn.off { opacity: .58 !important; filter: none !important; }',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn.on { background: #1E5B52 !important; background-image: none !important; border: 0 !important; box-shadow: 0 3px 10px rgba(8, 10, 24, .28), inset 0 0 0 2px rgba(255, 255, 255, .55) !important; }',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn.on .tk-ico img.tk-img { filter: drop-shadow(0 1px 2px rgba(0, 0, 0, .45)) brightness(1.12) !important; }',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn .tk-lbl,',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn .tk-raise-lbl { display: none !important; }',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn .tk-ico { width: 28px !important; height: 28px !important; }',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn .tk-ico img.tk-img { width: 28px !important; height: 28px !important; object-fit: contain !important; filter: drop-shadow(0 1px 2px rgba(0, 0, 0, .50)) brightness(1.12) !important; }',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn i { top: -2px !important; right: -2px !important; background: #1E5B52 !important; border: 1.5px solid rgba(255, 255, 255, .92) !important; color: #FCFAF7 !important; font: 900 10px/1 \'Jalnan\', sans-serif !important; min-width: 17px !important; height: 17px !important; line-height: 14px !important; padding: 0 4px !important; box-sizing: border-box !important; }',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-tkbtn.on i { background: #FCFAF7 !important; color: #1E5B52 !important; border-color: #1E5B52 !important; }',
  'html.v104tk body #arcadePlay #tileHud .v96-foot .tk-footline, html.v104tk body #arcadePlay.v59 #tileHud .v96-foot .tk-footline { display: none !important; }',
  /* v111(#57317): 하단 과다 여백 압축 — 화면 하단 58px → 8px, 안내줄↔도구 8px, 도구↔보드 8px (하단부터 10/8px 촘촘 스택) */
  'html.v104tk body #arcadePlay.v59[data-game="tileking"] #tileHud .v96-screen,',
  'html.v104tk body #arcadePlay[data-game="tileking"] #tileHud .v96-screen { padding: calc(var(--v59-top) + 8px) 9px max(8px, env(safe-area-inset-bottom, 0px)) !important; gap: 8px !important; }',
  'html.v104tk body #arcadePlay.v59 #tileHud .v96-foot, html.v104tk body #arcadePlay #tileHud .v96-foot { gap: 8px !important; }',
  /* v111(#57317): 밝은 크림/흰 알약 안 글씨(점수·타일) 드롭섀도우 제거 — 선명한 딥틸 #1E5B52 · 다크 #1A2B29 (밤하늘 타이머 01:13 만 미세 그림자 유지) */
  'html.v104tk body #arcadePlay.v59 #v59Hud[data-game="tileking"] .v59-chip { text-shadow: none !important; }',
  'html.v104tk body #arcadePlay.v59 #v59Hud[data-game="tileking"] .v59-chip em { color: #1A2B29 !important; text-shadow: none !important; }',
  'html.v104tk body #arcadePlay.v59 #v59Hud[data-game="tileking"] .v59-chip b { color: #1E5B52 !important; text-shadow: none !important; }',
  'html.v104tk body #arcadePlay.v59 #v59Hud[data-game="tileking"] .v59-lv { text-shadow: none !important; }',
  'html.v104tk body #arcadePlay.v59 #v59Hud[data-game="tileking"] .v59-center span { color: #5A4326 !important; text-shadow: none !important; }', /* v155: 크림 배경에서 흰 글씨로 묻히던 세로 부제를 가로와 같은 #5A4326 로 */
  'html.v104tk body #arcadePlay.v59 #v59Hud[data-game="tileking"] .v59-center b,',
  'html.v104tk body #arcadePlay.v59 #v59Hud[data-game="tileking"] .v59-center b.low { text-shadow: 0 1px 2px rgba(8, 12, 30, .55) !important; }',
  /* ================= v151(#44093): 타일 트리오! 리뉴얼 CSS =================
     ① 두 트레이(5칸·7칸) 공용 슬롯 상자 토큰 — JS TK_SLOT_W/H/R/GAP 과 1:1 (가로 44 · 세로 40 · r11 · 간격 4)
     ② 44093: 배경에 묻혀 보이던 하단 부스터 4종 → 밝은 웜크림 46px 원 + 딥틸 배지로 시인성 회복
        (v120 슬림 32px rgba(16,24,32,.30) 을 ID 3중 반복 셀렉터로 정확히 이긴다) */
  'html.v104tk body #arcadePlay.v59 #tileHud { --tk-slot-w: 44px; --tk-slot-h: 40px; --tk-slot-r: 11px; --tk-slot-gap: 4px; }',
  'html body #arcadePlay#arcadePlay#arcadePlay.v59 #tileHud#tileHud#tileHud .v96-tkitems { gap: 14px !important; }',
  'html body #arcadePlay#arcadePlay#arcadePlay.v59 #tileHud#tileHud#tileHud .v96-tkbtn { flex: 0 0 46px !important; width: 46px !important; min-width: 46px !important; max-width: 46px !important; height: 46px !important; min-height: 46px !important; max-height: 46px !important; border-radius: 50% !important; border: 0 !important; background: #FFF8EC !important; background-image: linear-gradient(180deg, #FFFDF8 0%, #F7E9D2 100%) !important; box-shadow: 0 3px 10px rgba(8, 10, 36, .46), inset 0 1px 0 rgba(255, 255, 255, .95), inset 0 -2px 0 rgba(30, 91, 82, .16) !important; opacity: 1 !important; filter: none !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }',
  'html body #arcadePlay#arcadePlay#arcadePlay.v59 #tileHud#tileHud#tileHud .v96-tkbtn.v96-tkbtn .tk-ico { width: 28px !important; height: 28px !important; flex: 0 0 28px !important; }',
  'html body #arcadePlay#arcadePlay#arcadePlay.v59 #tileHud#tileHud#tileHud .v96-tkbtn.v96-tkbtn .tk-ico img.tk-img { width: 28px !important; height: 28px !important; filter: drop-shadow(0 1px 1.5px rgba(12, 22, 34, .42)) !important; }',
  'html body #arcadePlay#arcadePlay#arcadePlay.v59 #tileHud#tileHud#tileHud .v96-tkbtn.v96-tkbtn i { top: -4px !important; right: -5px !important; min-width: 18px !important; height: 18px !important; min-height: 18px !important; padding: 0 4px !important; border-radius: 999px !important; background: #1E5B52 !important; color: #FFF8EC !important; border: 1.5px solid #FFF8EC !important; box-shadow: 0 2px 5px rgba(8, 10, 36, .35) !important; font: 900 10.5px/15px \'Jalnan\', sans-serif !important; }',
  'html body #arcadePlay#arcadePlay#arcadePlay.v59 #tileHud#tileHud#tileHud .v96-tkbtn.on { background: #1E5B52 !important; background-image: none !important; }',
  'html body #arcadePlay#arcadePlay#arcadePlay.v59 #tileHud#tileHud#tileHud .v96-tkbtn.on i { background: #FFF8EC !important; color: #1E5B52 !important; border-color: #1E5B52 !important; }',
  'html body #arcadePlay#arcadePlay#arcadePlay.v59 #tileHud#tileHud#tileHud .v96-tkbtn.off { opacity: .42 !important; filter: none !important; }',
  'html body #arcadePlay#arcadePlay#arcadePlay.v59 #tileHud#tileHud#tileHud .v96-tkbtn:active { background: #F3E2C8 !important; box-shadow: 0 1px 4px rgba(8, 10, 36, .40), inset 0 1px 0 rgba(255, 255, 255, .9) !important; }'
].join('\n');
function injectV104TileKingStyle(){
  try {
    document.documentElement.classList.add('v104tk');
    if (document.getElementById('v104TileKingStyle')) return;
    const st = document.createElement('style'); st.id = 'v104TileKingStyle'; st.textContent = V104_TK_CSS;
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
}
function tkResolveTray(G){
  if (!G || !G.active || G.over) return;
  if (G.trayPend && G.trayPend.some(Boolean)) return; /* 아직 날아오는 타일이 있으면 대기 (안전) */
  // 3매치 확인 — v10.8(#45153): 3스테이지부터 '연속 순서 매치' (트레이 안에 인접 [A][A][A] 나란히 붙어야 팡!)
  let matchedTy = -1, matchedAt = -1;
  if (G.seq) {
    for (let i = 0; i <= G.tray.length - 3; i++) { if (G.tray[i] === G.tray[i + 1] && G.tray[i + 1] === G.tray[i + 2]) { matchedTy = G.tray[i]; matchedAt = i; break; } }
  } else {
    const cnt = {}; G.tray.forEach(t => cnt[t] = (cnt[t] || 0) + 1); const mk = Object.keys(cnt).find(k => cnt[k] >= 3); if (mk != null) matchedTy = +mk;
  }
  if (matchedTy >= 0) {
    const ty = matchedTy; tkGoldArr(G); let _goldN = 0; const _mSlots = []; /* v144: 합체 비행이 시작될 트레이 슬롯 기록 */
    const _preToks = G.trayTok ? G.trayTok.slice() : null; /* v170: 빠지기 전 토큰 순서 → 남은 타일 탄성 재정렬 오프셋 계산용 */
    if (G.seq) { for (let _gi = matchedAt; _gi < matchedAt + 3; _gi++) { if (G.trayGold[_gi]) _goldN++; _mSlots.push(_gi); } G.tray.splice(matchedAt, 3); G.trayGold.splice(matchedAt, 3); if (G.trayPend) { G.trayPend.splice(matchedAt, 3); G.trayTok.splice(matchedAt, 3); G.trayPop.splice(matchedAt, 3); } }
    else { let rm = 0; for (let i = G.tray.length - 1; i >= 0 && rm < 3; i--) { if (G.tray[i] === ty) { if (G.trayGold[i]) _goldN++; _mSlots.push(i); G.tray.splice(i, 1); G.trayGold.splice(i, 1); if (G.trayPend) { G.trayPend.splice(i, 1); G.trayTok.splice(i, 1); G.trayPop.splice(i, 1); } rm++; } } _mSlots.sort(function(a, b){ return a - b; }); }
    /* v144: 3매치 순간 — 트레이 3장이 가운데 슬롯으로 날아가 합체 스파크 (합체 연출 시작) */
    G.trayMatchFx = { t: 0, dur: 0.44, slots: _mSlots.slice(), type: ty, goldN: _goldN, combo: (G.combo || 0) + 1 };
    /* v170(#70537): 3개 합체 — 트레이 중앙 반짝 스파크 파티클 + 남은 타일 탄성 재정렬 시작 */
    try {
      tkTrayShiftApply(G, _preToks);
      const _spx = 210, _spy = tkTrayCy();
      for (let _k = 0; _k < 10; _k++) { const _a = (_k / 10) * TAU + Math.random() * 0.3, _sp = 60 + Math.random() * 150; G.parts.push({ x: _spx, y: _spy, vx: Math.cos(_a) * _sp, vy: Math.sin(_a) * _sp - 60, grav: 260, life: 0.5, max: 0.5, c: ['#FFE066', '#FFF8EC', '#F4B63F'][_k % 3], r: rnd(2.2, 4.4) }); }
    } catch (e) {}
    /* v82: 연쇄 3매칭 콤보·피버 손맛 — 3초 콤보 윈도우 · 2/3/4콤보 배너 상승 · 콤보 게이지 100%에서 5초 점수 ×2 피버 */
    /* v104(#56344): 연속 제거 콤보 유지 3.5초 · 5연속마다 셔플 무료 +1 + 보너스 점수 */
    G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo); G.comboT = 3.5;
    /* v162: 3연속 매치 체인 — 7슬롯 트레이 위를 왼쪽→오른쪽으로 훑는 부드러운 반짝임(0.72s) 동반 */
    if (G.combo >= 3) G.trayShimmerFx = { t: 0, dur: 0.72, n: G.combo, slots: [0, 1, 2, 3, 4, 5, 6] };
    const _fMul = G.feverT > 0 ? 2 : 1; const _gain = (60 + G.combo * 15) * _fMul; G.score += _gain;
    if (G.combo % 5 === 0) {
      const _mBonus = 150 + G.combo * 30; G.score += _mBonus;
      G.items.shuffle = (G.items.shuffle || 0) + 1; G.comboMile = (G.comboMile || 0) + 1;
      G.comboMilestone = { n: G.combo, bonus: _mBonus };
      const _mPop = tkPop('콤보 ×' + G.combo + '!', '셔플 +1 · +' + _mBonus, 'levelup');
      if (!_mPop) { try { V96.banner(G.root, G.combo + '연속 콤보! 셔플 +1 · 보너스 +' + _mBonus, 'fever'); } catch (e) {} }
      try { V96.sfx('jingle'); V96.haptic([16, 26, 16]); V96.confetti(G.root, 14, ['#FCFAF7', '#1E5B52', '#F4B63F']); } catch (e) {}
    }
    /* v89: 황금 보물 타일 보너스 — 세트(3개) 매칭 시 보너스 코인 + 도구 1회 랜덤 충전 + 피버 게이지 +35%! */
    if (_goldN >= 3) {
      G.goldDone = (G.goldDone || 0) + 1; G.goldMatched = (G.goldMatched || 0) + 3;
      const _gCoins = 30; G.goldCoins = (G.goldCoins || 0) + _gCoins; G.score += 150;
      try { if (D.game) { D.game.coins = (D.game.coins || 0) + _gCoins; if (D.save) D.save(); } } catch (e) {}
      const _tkKeys = ['undo', 'wand', 'shuffle', 'raise']; const _tkGot = _tkKeys[(Math.random() * _tkKeys.length) | 0];
      G.items[_tkGot] = (G.items[_tkGot] || 0) + 1; G.lastGoldTool = _tkGot;
      G.feverPts = Math.min(100, (G.feverPts || 0) + 35);
      G.goldFx = { t: 0, dur: 1.05, tool: _tkGot, coins: _gCoins };
      V96.banner(G.root, '황금 보물 완성! 코인 +30 · ' + ({ undo: '되돌리기', wand: '마법봉', shuffle: '섞기', raise: '올리기' }[_tkGot]) + ' +1', 'fever');
      try { V96.confetti(G.root, 14, ['#FCFAF7', '#1E5B52', '#F4B63F']); V96.haptic([16, 26, 16]); V96.sfx('jingle'); } catch (e) {}
      try { const cr2 = G.cv.getBoundingClientRect(); D.FX.boom({ x: cr2.left + cr2.width / 2, y: cr2.top + cr2.height * 0.62, intensity: 1.9, text: '보물 +30', color: '#FFE066', sound: 'fever', spread: 1.25 }); } catch (e) {}
    } else if (_goldN > 0) {
      const _gpc = _goldN * 8; G.goldCoins = (G.goldCoins || 0) + _gpc; G.score += _gpc * 2;
      try { if (D.game) { D.game.coins = (D.game.coins || 0) + _gpc; if (D.save) D.save(); } } catch (e) {}
      G.feverPts = Math.min(100, (G.feverPts || 0) + _goldN * 8);
      try { V96.banner(G.root, '황금 타일 ×' + _goldN + ' · 코인 +' + _gpc, ''); } catch (e) {}
    }
    G.comboFx = { t: 0, dur: 0.95, n: G.combo, gain: _gain, col: TK_TYPES[ty].c, fever: G.feverT > 0 };
    V96.sfx('action:tileMatch', G.combo+1); V96.haptic(G.combo >= 3 ? [14, 22, 16] : 16); V96.confetti(G.root, Math.min(14, 8 + G.combo * 2), ['#FCFAF7', '#1E5B52', '#F4B63F']); /* v94: DESIGN-RULES 1톤 · 콘페티 ≤14 */
    /* v144: 오디오 연동 — 기존 GameAudio.m3Combo 만 안전 호출 (3콤보 이상 계단식 화음 · audio.js 무접촉) */
    try { const _GA = window.GameAudio; if (_GA && G.combo >= 3 && typeof _GA.m3Combo === 'function') _GA.m3Combo(Math.min(8, G.combo)); } catch (e) {}
    try { const tr0 = tkTrayRects(); const xf = tkXf(); const lx = xf.tx + xf.Kt * (tr0[3].x + tr0[3].w / 2), ly = tkTrayCy(); const cr = G.cv.getBoundingClientRect(); D.FX.boom({ x: (cr.left + lx / G.W * cr.width), y: (cr.top + ly / G.H * cr.height), intensity: G.combo >= 4 ? 1.8 : G.combo >= 2 ? 1.4 : 1.0, text: '', color: G.feverT > 0 ? '#FFE066' : TK_TYPES[ty].c, sound: 'boom', spread: G.combo >= 2 ? 1.0 : 0.8, shake: false }); /* v144: 팝업 문구는 캔버스 +COMBO! 배지가 단독 표시 — 중복 '매치!' 스티커 제거(합체 스파크 가림 0) */ } catch (e) {}
    if (G.combo >= 4) V96.banner(G.root, 'FEVER COMBO ×' + G.combo + '!', 'fever');
    else if (G.combo === 3) V96.banner(G.root, 'TRIPLE COMBO ×3!', 'fever');
    else if (G.combo === 2) V96.banner(G.root, 'DOUBLE COMBO ×2!', '');
    G.feverPts = (G.feverPts || 0) + 28 + G.combo * 9;
    if (G.feverPts >= 100 && !(G.feverT > 0)) { G.feverPts = 0; G.feverT = 5.0; G.feverN = (G.feverN || 0) + 1; G.score += 50; try { V96.fever(G.root, true, '연쇄 콤보 피버! 점수 ×2 · 5초'); } catch (e) {} G.toolFx = { kind: 'fever', t: 0, dur: 0.7 }; G.comboFx = { t: 0, dur: 0.95, n: G.combo, gain: _gain, col: TK_TYPES[ty].c, fever: true }; }
    for (let k = 0; k < (G.combo >= 3 ? 16 : 10); k++) G.parts.push({ x: 210, y: tkTrayCy(), vx: rnd(-170, 170), vy: rnd(-240, -40), life: 0.75, max: 0.75, c: ['#1E5B52', '#F4B63F', '#FCFAF7'][k % 3], r: rnd(2, 5.0) }); /* v94: 1톤 파티클 */
    // history 무효화(매치로 사라진 타일)
    G.history = G.history.filter(h => !h.tile.gone || G.tray.includes(h.trayEntry) || G.raiseSlots.includes(h.trayEntry));
  } else if (G.combo > 0 && (G.comboT || 0) <= 0) { G.combo = 0; }
  tkSync(G);
  const left = G.tiles.filter(t => !t.gone).length;
  if (left === 0) {
    G.score += G.items.undo * 30 + Math.round(G.time) * 5;
    /* v89: 5의 배수(챕터 보스/보너스 판) 클리어 → 보상 코인 ×2 강조 + 팡파르! */
    let _winCoins = 34 + G.stage * 7 + Math.round(G.score / 8); const _bonus = (G.stage % 5 === 0);
    if (_bonus) {
      _winCoins *= 2; G.bonusCoins = _winCoins;
      try { V96.banner(G.root, '챕터 보너스! 코인 ×2', 'fever'); } catch (e) {}
      try { V96.confetti(G.root, 14, ['#FCFAF7', '#1E5B52', '#F4B63F']); V96.sfx('jingle'); V96.haptic([18, 30, 18]); } catch (e) {}
      try { D.FX.boom({ x: (window.innerWidth || 390) / 2, y: (window.innerHeight || 844) * 0.4, intensity: 2.0, text: 'COIN ×2!', color: '#FFE066', sound: 'fever', spread: 1.3 }); } catch (e) {}
    }
    V96.end('tileking', G, { win: true, stage: G.stage, stars: G.time >= G.cfg.time * 0.5 ? 3 : G.time >= G.cfg.time * 0.25 ? 2 : 1, coins: _winCoins, bonus: _bonus ? '챕터 보너스! 코인 ×2' : null, bonusCoins: _bonus ? 2 : 1, bonusStage: _bonus, xp: 18 + G.stage * 3 + (_bonus ? 12 : 0), score: G.score, maxCombo: G.bestCombo });
    return;
  }
  if (G.tray.length >= 7) tkLoseCheck(G);
  // 모든 무료 타일이 사라졌는데 남았으면? (없어야 함) — 안전장치
  if (left > 0 && !G.tiles.some(t => !t.gone && t.free)) { V96.end('tileking', G, { win: false, stage: G.stage, stars: 0, coins: 10 + G.stage * 2, xp: 8 + G.stage, score: G.score, maxCombo: G.bestCombo }); }
}
/* v151(#44093): 타일 트리오! 속도 — 턴제 퍼즐이라 정지 중에는 캔버스를 다시 그리지 않는다.
   비행·파티클·팝·도구/콤보/피버·합체·위험 펄스 같은 애니메이션이 있을 때만 매 프레임 재드로우,
   60fps 풀캔버스(630×~1000+) 클리어·42장 drawImage 반복을 없질어 CPU/GPU 체감을 크게 낮춘다. */
function tkAnimating(G){
  if (!G) return false;
  if (G.fly.length || G.parts.length || G.pops.length) return true;
  if (G.toolFx || G.comboFx || G.goldFx || G.trayMatchFx || G.trayShimmerFx || G.toolSlotFx || G.shuffleFx || G.undoFly) return true;
  if (G.trayPop) { for (let i = 0; i < G.trayPop.length; i++) if (G.trayPop[i] > 0) return true; }
  if (G.raiseT > 0 || G.feverT > 0) return true;
  if (7 - G.tray.length <= 2) return true; /* 빈칸 2칸 이하 — 트레이 경고 호흡 펄스가 계속 돈다 */
  for (let i = 0; i < G.tiles.length; i++) { const t = G.tiles[i]; if (t.pop > 0 || t.shakeT > 0 || t.revealT > 0) return true; }
  if (G.trayShift) { for (let i = 0; i < G.trayShift.length; i++) if (Math.abs(G.trayShift[i] || 0) > 0.05) return true; } /* v170: 탄성 재정렬 중에는 재드로우 */
  return false;
}
function tileStep(dt){
  const G = TK.G; if (!G || !G.active) return;
  if (!(dt > 0)) dt = 0.016; else if (dt > 0.05) dt = 0.05; /* v94(#55196): dt 클램프 <= 0.05s — 프레임 튐에도 비행 보간 일정 */
  if (!G.over) { G.time -= dt; if (G.time <= 0) { G.time = 0; V96.end('tileking', G, { win: false, stage: G.stage, stars: 0, coins: 10 + G.stage * 2, xp: 8 + G.stage, score: G.score, maxCombo: G.bestCombo }); } }
  const _landed = []; for (const f of G.fly) { f.t += dt; if (f.pc != null) f.pc += dt; } G.fly = G.fly.filter(f => { if (f.t >= (f.dur || TK_FLY_DUR)) { _landed.push(f); return false; } return true; });
  for (const f of _landed) { try { tkFlyLand(G, f); } catch (e) {} if (G.over) break; }
  if (G.trayPop) for (let i = 0; i < G.trayPop.length; i++) { if (G.trayPop[i] > 0) G.trayPop[i] = Math.max(0, G.trayPop[i] - dt * 7); }
  try { tkTrayShiftStep(G, dt); } catch (e) {} /* v170: 트레이 탄성 재정렬 스프링 */
  /* v82: 콤보 윈도우(3초) · 피버 타이머(5초) · 도구/콤보 플래시 타이머 */
  if (G.comboT > 0) { G.comboT -= dt; if (G.comboT <= 0) { G.comboT = 0; G.combo = 0; } }
  if (G.feverT > 0) { G.feverT = Math.max(0, G.feverT - dt); if (G.feverT === 0) { try { V96.fever(G.root, false); } catch (e) {} } }
  if (G.toolFx) { G.toolFx.t += dt; if (G.toolFx.t >= G.toolFx.dur) G.toolFx = null; }
  if (G.comboFx) { G.comboFx.t += dt; if (G.comboFx.t >= G.comboFx.dur) G.comboFx = null; }
  if (G.goldFx) { G.goldFx.t += dt; if (G.goldFx.t >= G.goldFx.dur) G.goldFx = null; }
  /* v144: 3매치 합체 비행 · 도구 슬롯 피드백 · 섞기 스윕 · 되돌리기 고스트 타이머 */
  for (const _fk of ['trayMatchFx', 'trayShimmerFx', 'toolSlotFx', 'shuffleFx', 'undoFly']) { const _fx = G[_fk]; if (_fx) { _fx.t += dt; if (_fx.t >= _fx.dur) G[_fk] = null; } }
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.grav != null ? p.grav : 340) * dt; } G.parts = G.parts.filter(p => p.life > 0);
  for (const t of G.tiles) { if (t.pop > 0) t.pop = Math.max(0, t.pop - dt * 2); if (t.shakeT > 0) t.shakeT = Math.max(0, t.shakeT - dt); if (t.revealT > 0) t.revealT = Math.max(0, t.revealT - dt); }
  if (G.raiseT > 0) G.raiseT = Math.max(0, G.raiseT - dt);
  for (const q of G.pops) q.t += dt; G.pops = G.pops.filter(q => q.t < q.dur);
  /* v151: 더티 · 애니메이션 · 직전 프레임 애니 중 하나면 1회 재드로우 — 정지 상태 재드로우 0 */
  const _anim = tkAnimating(G);
  if (_anim || G._wasAnim || G._dirty) { G._dirty = false; tileDraw(); }
  G._wasAnim = _anim;
  if (G.displaySecond !== Math.ceil(G.time)) { G.displaySecond = Math.ceil(G.time); tkSync(G); }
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
  V96.rr(x, cx - r, cy - r, r * 2, r * 2, r * 0.42); x.fillStyle = T.c; x.fill(); x.lineWidth = 1.6; x.strokeStyle = 'rgba(60,52,110,.3)'; x.stroke();
  V96.rr(x, cx - r * 0.78, cy - r * 0.8, r * 1.56, r * 0.42, r * 0.24); x.fillStyle = 'rgba(255,255,255,.55)'; x.fill();
  x.fillStyle = P.ink;
  x.beginPath(); x.arc(cx - r * 0.36, cy - r * 0.08, r * 0.13, 0, TAU); x.fill(); x.beginPath(); x.arc(cx + r * 0.36, cy - r * 0.08, r * 0.13, 0, TAU); x.fill();
  x.lineWidth = 2.6; x.strokeStyle = P.ink; x.lineCap = 'round'; x.beginPath(); x.arc(cx, cy + r * 0.12, r * 0.28, 0.15, Math.PI - 0.15); x.stroke();
  if (T.face === 'panda') { x.fillStyle = P.ink; x.beginPath(); x.ellipse(cx - r * 0.42, cy - r * 0.16, r * 0.24, r * 0.2, 0.4, 0, TAU); x.fill(); x.beginPath(); x.ellipse(cx + r * 0.42, cy - r * 0.16, r * 0.24, r * 0.2, -0.4, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(cx - r * 0.36, cy - r * 0.08, r * 0.08, 0, TAU); x.fill(); x.beginPath(); x.arc(cx + r * 0.36, cy - r * 0.08, r * 0.08, 0, TAU); x.fill(); }
  if (T.face === 'bunny') { x.fillStyle = T.c; x.strokeStyle = P.ink; x.lineWidth = 2.4; x.beginPath(); x.ellipse(cx - r * 0.3, cy - r * 0.95, r * 0.18, r * 0.42, -0.15, 0, TAU); x.fill(); x.stroke(); x.beginPath(); x.ellipse(cx + r * 0.3, cy - r * 0.95, r * 0.18, r * 0.42, 0.15, 0, TAU); x.fill(); x.stroke(); }
  if (T.face === 'frog') { x.fillStyle = T.c; x.strokeStyle = P.ink; x.lineWidth = 2.4; x.beginPath(); x.arc(cx - r * 0.42, cy - r * 0.72, r * 0.24, 0, TAU); x.fill(); x.stroke(); x.beginPath(); x.arc(cx + r * 0.42, cy - r * 0.72, r * 0.24, 0, TAU); x.fill(); x.stroke(); }
  if (T.face === 'cat' || T.face === 'fox') { x.fillStyle = T.c; x.strokeStyle = P.ink; x.lineWidth = 2.4; x.beginPath(); x.moveTo(cx - r * 0.7, cy - r * 0.5); x.lineTo(cx - r * 0.5, cy - r * 1.02); x.lineTo(cx - r * 0.18, cy - r * 0.72); x.closePath(); x.fill(); x.stroke(); x.beginPath(); x.moveTo(cx + r * 0.7, cy - r * 0.5); x.lineTo(cx + r * 0.5, cy - r * 1.02); x.lineTo(cx + r * 0.18, cy - r * 0.72); x.closePath(); x.fill(); x.stroke(); }
}
/* v94(?v=94, #55196): 타일·아이콘 오프스크린 1회 베이크 — 매 프레임 42장의 shadowBlur·베벨·이미지 draw 제거 → 60fps 매끈 */
const TK_BAKE_PAD = 10, TK_BAKE_B = 2, TK_BAKE_BOX = 46 + TK_BAKE_PAD * 2; /* 논리 66×66 (타일 46 + 그림자 여백 10) */
function tkBakeCv(w, h, draw){
  const c = document.createElement('canvas'); c.width = Math.round(w * TK_BAKE_B); c.height = Math.round(h * TK_BAKE_B);
  const x = c.getContext('2d'); x.setTransform(TK_BAKE_B, 0, 0, TK_BAKE_B, 0, 0); draw(x); return c;
}
/* v111(#57317): 가려진 타일 = 완전 불투명 + 진한 쿨그레이 딤 덮개 rgba(38,44,62,.42) + 그림자 축소(blur 6→2·alpha .26→.10)
   기존 globalAlpha 0.56 반투명은 뒤 밤하늘 성채가 비쳐 유령처럼 겹쳐 보였음(43661) → 타일 자체를 딤 처리해 '눌릴 수 없음'만 명확히 */
function tkBakeTileCv(ty, gold, dim){
  return tkBakeCv(TK_BAKE_BOX, TK_BAKE_BOX, function(x){
    const ox = TK_BAKE_PAD, oy = TK_BAKE_PAD;
    x.save(); x.shadowColor = dim ? 'rgba(30,58,52,.10)' : 'rgba(30,58,52,.26)'; x.shadowBlur = dim ? 2 : 6; x.shadowOffsetY = dim ? 1 : 2;
    V96.rr(x, ox, oy, 46, 46, 12); x.fillStyle = '#FFFDF9'; x.fill(); x.restore();
    V96.rr(x, ox, oy, 46, 46, 12); x.lineWidth = 1.4; x.strokeStyle = 'rgba(30,91,82,.22)'; x.stroke();
    V96.rr(x, ox + 4, oy + 4, 38, 14, 8); x.fillStyle = 'rgba(255,255,255,.80)'; x.fill();
    x.save(); x.lineWidth = 1; x.strokeStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.moveTo(ox + 12, oy + 2.2); x.lineTo(ox + 34, oy + 2.2); x.stroke(); x.restore();
    tkFace(x, ox + 23, oy + 24.5, 18.5, ty);
    if (gold) {
      x.save(); x.lineWidth = 2.2; x.strokeStyle = '#F4B63F'; V96.rr(x, ox + 1.2, oy + 1.2, 43.6, 43.6, 11); x.stroke();
      x.fillStyle = '#F4B63F'; x.beginPath(); x.moveTo(ox + 37, oy + 8); x.lineTo(ox + 39.2, oy + 10.2); x.lineTo(ox + 37, oy + 12.4); x.lineTo(ox + 34.8, oy + 10.2); x.closePath(); x.fill();
      x.restore();
    }
    if (dim) {
      x.save(); V96.rr(x, ox, oy, 46, 46, 12); x.fillStyle = 'rgba(38,44,62,.42)'; x.fill();
      x.lineWidth = 1.4; x.strokeStyle = 'rgba(26,43,41,.30)'; V96.rr(x, ox + .7, oy + .7, 44.6, 44.6, 11.3); x.stroke(); x.restore();
    }
  });
}
function tkBakeBlindCv(dim){
  return tkBakeCv(TK_BAKE_BOX, TK_BAKE_BOX, function(x){
    const ox = TK_BAKE_PAD, oy = TK_BAKE_PAD;
    x.save(); x.shadowColor = dim ? 'rgba(30,58,52,.12)' : 'rgba(30,58,52,.28)'; x.shadowBlur = dim ? 2 : 6; x.shadowOffsetY = dim ? 1 : 2;
    V96.rr(x, ox, oy, 46, 46, 12); x.fillStyle = '#1E5B52'; x.fill(); x.restore();
    V96.rr(x, ox + 4, oy + 4, 38, 14, 8); x.fillStyle = 'rgba(255,255,255,.14)'; x.fill();
    x.save(); x.fillStyle = '#FCFAF7'; x.font = "800 24px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('?', ox + 23, oy + 24.5); x.restore();
    if (dim) { x.save(); V96.rr(x, ox, oy, 46, 46, 12); x.fillStyle = 'rgba(38,44,62,.42)'; x.fill(); x.restore(); }
  });
}
function tkBakeFaceCv(r, ty){ return tkBakeCv(46, 46, function(x){ tkFace(x, 23, 23, r, ty); }); }
function tkBake(G){
  const NT = Math.max(1, Math.min(TK_TYPES.length, Math.max((G.cfg && G.cfg.types) || 5, 1)));
  const spr = { tile: [[], []], dim: [[], []], faceTray: [], faceRaise: [], faceFly: [], blind: null, blindDim: null };
  for (let ty = 0; ty < NT; ty++) { spr.tile[0].push(tkBakeTileCv(ty, false)); spr.tile[1].push(tkBakeTileCv(ty, true)); spr.dim[0].push(tkBakeTileCv(ty, false, true)); spr.dim[1].push(tkBakeTileCv(ty, true, true)); spr.faceTray.push(tkBakeFaceCv(17, ty)); spr.faceRaise.push(tkBakeFaceCv(17, ty)); spr.faceFly.push(tkBakeFaceCv(20, ty)); }
  spr.blind = tkBakeBlindCv(false); spr.blindDim = tkBakeBlindCv(true); G._spr = spr;
  /* 스프라이트 이미지가 아직 안 받아졌으면 로드되는 순간 한 번만 다시 베이크 */
  try {
    for (let ty = 0; ty < NT; ty++) { const nm = TK_SPR[ty % TK_SPR.length]; if (nm && !V96.mgReady(nm)) { const im = V96.mgImg(nm); if (im && !im._tkBakeHooked) { im._tkBakeHooked = true; im.addEventListener('load', function(){ if (TK.G) TK.G._spr = null; }); } } }
  } catch (e) {}
}
function tileDraw(){
  const G = TK.G; if (!G) return; const x = V96.ctxOf(G.cv, G.W, G.H, TK_DPR_CAP); x.clearRect(0, 0, G.W, G.H);
  /* v170(44543): ctxOf 가 dpr=Math.min(devicePixelRatio,2) 로 백업 스토어(width/height)를 잠그고 setTransform(dpr,0,0,dpr,0,0) 을 적용한다 — 확대 블러 0 */
  try { x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; } catch (e) {}
  if (!G._spr) tkBake(G); const spr = G._spr; const NT = spr.tile[0].length;
  /* v94(#55196): 피버 — 화면 전체 노란 덮개/발광 테두리 → 위·아래 가장자리 골드 틴트(≤0.16)만 */
  if (G.feverT > 0) {
    const _fp = 0.5 + 0.5 * Math.sin(G.t * 6); const _fa = (0.10 + 0.05 * _fp).toFixed(3);
    let fg = x.createLinearGradient(0, 0, 0, 84); fg.addColorStop(0, 'rgba(244,182,63,' + _fa + ')'); fg.addColorStop(1, 'rgba(244,182,63,0)'); x.fillStyle = fg; x.fillRect(0, 0, G.W, 84);
    fg = x.createLinearGradient(0, G.H - 110, 0, G.H); fg.addColorStop(0, 'rgba(244,182,63,0)'); fg.addColorStop(1, 'rgba(244,182,63,' + _fa + ')'); x.fillStyle = fg; x.fillRect(0, G.H - 110, G.W, 110);
  }
  /* v94: 보드·트레이 모두 베이크 스프라이트 drawImage 1회 — 히트 판정은 기존 tkXf 변환 그대로 */
  const xf = tkXf();
  x.save(); x.translate(xf.ox, xf.oy); x.scale(xf.Kx, xf.Ky);
  /* v151(#44093·#66704): 정지 화면 재드로우 0 — 정렬 순서는 1회 캐시(매 프레임 filter/sort 제거),
     평범한 타일은 save/restore 없이 drawImage 1회, 집을 수 있는 타일 글로우는 sin 진동 없는 고정 광 */
  if (!G._order) G._order = G.tiles.slice().sort((a, b) => a.l - b.l || a.r - b.r || a.c - b.c);
  const list = G._order;
  x.fillStyle = 'rgba(30,91,82,.16)';
  for (let _li = 0; _li < list.length; _li++) {
    const t = list[_li]; if (t.gone) continue;
    const r = tkLayout(G, t); const dim = !t.free; const tyi = t.type % NT;
    if (!dim) { x.globalAlpha = t.revealT > 0 ? Math.min(1, 0.36 + t.revealT * 1.4) : 0.36; x.beginPath(); x.ellipse(r.x + 23, r.y + 53, 23, 6, 0, 0, TAU); x.fill(); x.globalAlpha = 1; }
    /* v111: 눌린(가려진) 타일은 쿨그레이 딤 스프라이트 · 바로 집을 수 있는 최상단 타일은 100% 밝은 #FFFDF9 + 3D 그림자 유지 */
    const img = t.blind ? (dim ? spr.blindDim : spr.blind) : dim ? (t.gold ? spr.dim[1][tyi] : spr.dim[0][tyi]) : (t.gold ? spr.tile[1][tyi] : spr.tile[0][tyi]);
    if (!img) continue;
    if (t.shakeT > 0 || t.pop > 0 || t.revealT > 0) {
      x.save(); if (t.shakeT > 0) x.translate(Math.sin(G.t * 80) * 6 * t.shakeT, 0);
      if (t.pop > 0) { x.translate(r.x + 23, r.y + 23); x.scale(1 + t.pop * 0.22, 1 + t.pop * 0.22); x.translate(-(r.x + 23), -(r.y + 23)); }
      /* v10.9: 뒤집힘 공개 애니메이션 — 가로로 접혔다가 톡 튀며 앞면 공개 */
      if (t.revealT > 0) { const u = 1 - t.revealT / 0.34; let flipX = Math.abs(Math.cos(u * Math.PI)); if (flipX < 0.12) flipX = 0.12; x.translate(r.x + 23, r.y + 23); x.scale(flipX, 1 + Math.sin(u * Math.PI) * 0.12); x.translate(-(r.x + 23), -(r.y + 23)); }
      x.drawImage(img, r.x - TK_BAKE_PAD, r.y - TK_BAKE_PAD, TK_BAKE_BOX, TK_BAKE_BOX); x.restore();
    } else x.drawImage(img, r.x - TK_BAKE_PAD, r.y - TK_BAKE_PAD, TK_BAKE_BOX, TK_BAKE_BOX);
  }
  x.restore(); /* 보드 변환 끝 */
  x.save(); x.translate(xf.tx, xf.ty); x.scale(xf.Kt, xf.Kt); /* 하단 트레이 블록 */
  /* v94(#55196): 1톤(#FCFAF7·#1E5B52) 트레이 — 두꺼운 금테·보라 박스 제거, 얇은 딥틸 아웃라인 크림 슬롯
     v113(#57602): 슬림한 1줄 홈(groove) — 슬롯 높이 48→40, 빈 칸은 은은한 음각 홈 · 타일은 40px 로 살짝 줄여 중앙 보드에 70% 집중 */
  const tr = tkTrayRects();
  /* v127: 트레이 7칸 경고 — 5칸 사용(빈칸 2)=허니골드 테두리, 6칸 사용(빈칸 1)=레드 테두리 + 마지막 빈 슬롯 펄스 링 */
  /* v144: 위험 펄스 0.7Hz(TK_PULSE_W) — 정신 사납지 않게 진폭도 완만하게 */
  const _tfree = 7 - G.tray.length, _twarn = _tfree <= 2, _tdanger = _tfree <= 1, _tpulse = 0.5 + 0.5 * Math.sin(G.t * TK_PULSE_W);
  /* v162: 5/7 주의(빈칸 2) → 6/7 위험(빈칸 1) 단계 구분 — 주의 = 앰버 테두리·프레임(완만) / 위험 = 레드 테두리·프레임 + 2.4px 펄스 링 + 다이아 경고 */
  if (_tdanger) { x.save(); x.globalAlpha = 0.24 + 0.30 * _tpulse; V96.rr(x, tr[0].x - 4, tr[0].y - 4, (tr[6].x + tr[6].w) - tr[0].x + 8, tr[0].h + 8, 14); x.lineWidth = 2; x.strokeStyle = '#E84545'; x.stroke(); x.restore(); }
  else if (_twarn) { x.save(); x.globalAlpha = 0.50 + 0.22 * _tpulse; V96.rr(x, tr[0].x - 4, tr[0].y - 4, (tr[6].x + tr[6].w) - tr[0].x + 8, tr[0].h + 8, 14); x.lineWidth = 2; x.strokeStyle = '#F59E0B'; x.stroke(); x.restore(); }
  for (let i = 0; i < 7; i++) {
    const r = tr[i]; const _pend = i < G.tray.length && G.trayPend && G.trayPend[i]; const _row = i < G.tray.length && !_pend; const _empty = i >= G.tray.length;
    /* v151(#44093): 슬롯 상자 = r.x/r.y/44/40/모서리 11 — 임시 5칸과 가로·세로·모서리 100% 같은 상자 */
    V96.rr(x, r.x, r.y, r.w, r.h, TK_SLOT_R); x.fillStyle = _row ? '#FFF8EC' : (_empty ? (_tdanger ? 'rgba(232,69,69,.36)' : _twarn ? 'rgba(245,158,11,.26)' : 'rgba(255,248,236,.44)') : 'rgba(255,248,236,.44)'); x.fill();
    x.lineWidth = _row && _tdanger ? 2.6 : _row && _twarn ? 2.2 : _empty && _tdanger ? 2 : _empty && _twarn ? 1.8 : 1.3;
    x.strokeStyle = _row ? (_tdanger ? '#E84545' : _twarn ? '#F59E0B' : 'rgba(15,118,110,.42)') : (_empty ? (_tdanger ? '#E84545' : _twarn ? '#F59E0B' : 'rgba(255,248,236,.62)') : 'rgba(255,248,236,.62)');
    x.stroke();
    if (_tdanger && _empty) { x.save(); x.globalAlpha = 0.42 + 0.38 * _tpulse; V96.rr(x, r.x - 1.5, r.y - 1.5, r.w + 3, r.h + 3, 12); x.lineWidth = 2.4; x.strokeStyle = '#E84545'; x.stroke(); x.restore();
      /* v162: 마지막 빈 슬롯 중앙의 경고 다이아 — 6/7 위험을 한순간에 구분(평면 링 0) */
      x.save(); x.globalAlpha = 0.50 + 0.42 * _tpulse; x.fillStyle = '#E84545'; tkSpark4(x, r.x + r.w / 2, r.y + r.h / 2, 7.5 + 2.2 * _tpulse, 0); x.fill(); x.restore();
    }
    if (_pend) { x.save(); x.globalAlpha = 0.55; x.fillStyle = 'rgba(15,118,110,.22)'; tkSpark4(x, r.x + r.w / 2, r.y + r.h / 2, 5.5, 0); x.fill(); x.restore(); }
    if (_row) { const pv = G.trayPop ? (G.trayPop[i] || 0) : 0; const _tsh = G.trayShift ? (G.trayShift[i] || 0) : 0; x.save(); if (_tsh) x.translate(_tsh, 0); if (pv > 0) { const s2 = 1 + 0.20 * Math.sin(pv * Math.PI); x.translate(r.x + 22, r.y + 20); x.scale(s2, s2); x.translate(-(r.x + 22), -(r.y + 20)); } const fimg = spr.faceTray[G.tray[i] % NT]; if (fimg) x.drawImage(fimg, r.x + 2, r.y, 40, 40); x.restore(); if (G.trayGold && G.trayGold[i]) { x.save(); x.lineWidth = 2.2; x.strokeStyle = '#F4B63F'; V96.rr(x, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 10); x.stroke(); x.restore(); } }
  }
  /* v10.8: 트레이 위 임시 보관 5칸 (위로 올리기) — v151: 7칸 트레이와 같은 슬롯 상자(44×40·r11) */
  { const rs = tkRaiseRects(); for (let i = 0; i < rs.length; i++) { const r = rs[i]; const has = i < G.raiseSlots.length; x.save(); V96.rr(x, r.x, r.y, r.w, r.h, TK_SLOT_R); if (has) { x.fillStyle = '#FFFDF9'; x.fill(); x.lineWidth = 1.4; x.strokeStyle = 'rgba(30,91,82,.42)'; x.stroke(); } else { x.fillStyle = 'rgba(252,250,247,.52)'; x.fill(); x.setLineDash([4, 4]); x.lineWidth = 1.4; x.strokeStyle = 'rgba(30,91,82,.26)'; x.stroke(); } x.restore(); if (has) { const fimg = spr.faceRaise[G.raiseSlots[i] % NT]; if (fimg) x.drawImage(fimg, r.x + 2, r.y, 40, 40); } } }
  /* v162: 3연속 매치 체인 — 7슬롯 위를 왼쪽→오른쪽으로 부드럽게 훑는 크림/허니 글린트 + 작은 별 반짝임 (평면 링 0) */
  if (G.trayShimmerFx) {
    const shf = G.trayShimmerFx; const su = clamp(shf.t / shf.dur, 0, 1);
    const env = Math.sin(Math.min(1, su * 1.12) * Math.PI);
    const hot = shf.n >= 4 ? '#FFB020' : '#FFE066';
    for (let k = 0; k < 7; k++) {
      const r = tr[k]; if (!r) continue;
      const wave = clamp(1 - Math.abs((su * 1.6 - 0.2) - k * 0.15) * 2.6, 0, 1);
      if (wave <= 0.02) continue;
      x.save();
      x.globalAlpha = wave * env * 0.38;
      V96.rr(x, r.x + 1.5, r.y + 1.5, r.w - 3, r.h - 3, TK_SLOT_R - 1); x.fillStyle = '#FFF8EC'; x.fill();
      x.globalAlpha = wave * env * 0.92;
      x.fillStyle = hot;
      tkSpark4(x, r.x + r.w - 8, r.y + 7, 4 + 3.2 * wave, su * 2.2 + k * 0.5); x.fill();
      tkSpark4(x, r.x + 8, r.y + r.h - 8, 2.4 + 2.2 * wave, k * 0.7 + su * 1.6); x.fill();
      x.restore();
    }
  }
  /* v144: 3매치 합체 비행 — 터진 트레이 3장이 가운데 슬롯으로 날아가 합체 스파크 */
  if (G.trayMatchFx) {
    const mf = G.trayMatchFx; const u = clamp(mf.t / mf.dur, 0, 1);
    const mcx = tr[3].x + tr[3].w / 2, mcy = tr[3].y + tr[3].h / 2;
    const fimg = spr.faceTray[mf.type % NT];
    for (let k = 0; k < mf.slots.length; k++) {
      const r = tr[mf.slots[k]] || tr[3]; const sx0 = r.x + r.w / 2, sy0 = r.y + r.h / 2;
      const p = clamp((u - k * 0.05) / 0.52, 0, 1); const e = p * p * (3 - 2 * p);
      const cx = sx0 + (mcx - sx0) * e, cy = sy0 + (mcy - sy0) * e - Math.sin(p * Math.PI) * 10;
      const sc = 1 - 0.45 * e;
      if (fimg) { x.save(); x.globalAlpha = 1 - 0.2 * e; x.translate(cx, cy); x.rotate((k - 1) * 0.38 * e); x.scale(sc, sc); x.drawImage(fimg, -23, -23, 46, 46); x.restore(); }
    }
    const su = clamp((u - 0.42) / 0.58, 0, 1);
    if (su > 0) {
      /* v151(#66704): 평면 원형 링 제거 → 8방향 빛살 + 4각 별 플레어 + 튀는 별 스파크 폭발 */
      x.save(); x.globalAlpha = 1 - su; x.strokeStyle = '#FFE066'; x.lineWidth = 3; x.lineCap = 'round';
      for (let k = 0; k < 8; k++) { const ang = (k / 8) * TAU + 0.2; const r0 = 8 + 34 * su, r1 = r0 + 13 * (1 - su * 0.4); x.beginPath(); x.moveTo(mcx + Math.cos(ang) * r0, mcy + Math.sin(ang) * r0); x.lineTo(mcx + Math.cos(ang) * r1, mcy + Math.sin(ang) * r1); x.stroke(); }
      x.restore();
      x.save(); x.globalAlpha = (1 - su) * 0.95;
      x.fillStyle = '#FFF8EC'; tkSpark4(x, mcx, mcy, 26 * (1 - su * 0.35) + 6, su * 0.9); x.fill();
      x.fillStyle = '#FFE066';
      for (let k = 0; k < 6; k++) { const ang = (k / 6) * TAU + 0.5; const rr3 = 14 + 30 * su; tkSpark4(x, mcx + Math.cos(ang) * rr3, mcy + Math.sin(ang) * rr3, 7.5 * (1 - su * 0.5), ang + su * 2.2); x.fill(); }
      x.restore();
    }
  }
  /* v144: 도구 사용 시 짧은 슬롯 피드백 — 되돌리기 별 플레어 · 마법봉 별 스파크 · 섞기 사선 글린트 · 올리기 꺾쇠 */
  if (G.toolSlotFx) {
    const sf = G.toolSlotFx; const u = clamp(sf.t / sf.dur, 0, 1); const a = 1 - u;
    const rects2 = sf.area === 'raise' ? tkRaiseRects() : tkTrayRects();
    for (let _s = 0; _s < sf.slots.length; _s++) {
      const r = rects2[sf.slots[_s]]; if (!r) continue; const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      if (sf.kind === 'undo') { /* v151(#66704): 확대 원형 링 제거 → 4각 별 플레어(딥틸 2.6px 외곽) */ x.save(); x.globalAlpha = a; x.strokeStyle = '#1E5B52'; x.lineWidth = 2.6; tkSpark4(x, cx, cy, 12 + 14 * u, u * 1.2); x.stroke(); x.restore(); }
      else if (sf.kind === 'wand') { x.save(); x.globalAlpha = a; x.fillStyle = '#F4B63F'; for (let k = 0; k < 4; k++) { const ang = k * Math.PI / 2 + u * 2.2; const rr2 = 5 + 18 * u; tkSpark4(x, cx + Math.cos(ang) * rr2, cy + Math.sin(ang) * rr2, Math.max(2.4, 5.6 * (1 - u * 0.5)), ang + u * 1.5); x.fill(); } x.restore(); }
      else if (sf.kind === 'shuffle') { x.save(); x.globalAlpha = a * 0.9; x.strokeStyle = '#F59E0B'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(cx - 15 + 30 * u, cy - 16); x.lineTo(cx - 27 + 30 * u, cy + 16); x.stroke(); x.restore(); }
      else if (sf.kind === 'raise') { x.save(); x.globalAlpha = a; x.strokeStyle = '#1E5B52'; x.lineWidth = 2.6; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx - 9, cy + 5); x.lineTo(cx, cy - 5); x.lineTo(cx + 9, cy + 5); x.stroke(); x.restore(); }
    }
  }
  x.restore(); /* 트레이 변환 끝 */
  /* v113: 빈 칸 배지 — 트레이 위 우측 작은 표시(v127: 웜크림/딥틸 1톤, 경고 시 허니골드·레드)
     v160: MatchTileSkins 가 `빈칸 N` DOM 필(.v160-tk-free)로 그릴 때는 캔버스 배지를 건너뛴다 */
  if (!window.__TK_V160_DOM_FREE) { const _free = 7 - G.tray.length; const _pw = 58, _ph = 20, _px = 358, _py = G.H - 92;
    x.save(); V96.rr(x, _px, _py, _pw, _ph, 10); x.fillStyle = _free <= 1 ? '#E84545' : _free <= 2 ? '#F59E0B' : '#FFF8EC'; x.fill();
    x.lineWidth = 1.2; x.strokeStyle = _free <= 2 ? '#FFF8EC' : '#0F766E'; x.stroke();
    x.font = "800 12px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = _free <= 2 ? '#FFFFFF' : '#0F766E'; x.fillText('빈칸 ' + _free, _px + _pw / 2, _py + _ph / 2 + 0.5); x.restore(); }
  /* v127: 보드 위 빈 띠(세이프 탑 70 논리px 위)에 트레이 임박 경고 배지 — 보드 타일은 절대 가리지 않는다 */
  if (!window.__TK_V160_DOM_TOP) { const _free = 7 - G.tray.length;
    if (_free <= 2) {
      const _danger = _free <= 1; const _pulse = 0.5 + 0.5 * Math.sin(G.t * TK_PULSE_W);
      const _txt = _danger ? '마지막 한 칸! 다음 타일이면 꽉 참' : '빈칸 2칸! 같은 3개를 모으세요';
      x.save(); x.font = "800 14px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
      let _tw = 190; try { const _mw = x.measureText(_txt); if (_mw && _mw.width) _tw = Math.max(170, Math.min(400, Math.ceil(_mw.width) + 30)); } catch (e) {}
      const _bx = 210 - _tw / 2, _by = 14, _bh = 30;
      x.globalAlpha = _danger ? (0.84 + 0.16 * _pulse) : 1;
      V96.rr(x, _bx, _by, _tw, _bh, 15); x.fillStyle = _danger ? '#E84545' : '#F59E0B'; x.fill();
      x.lineWidth = _danger ? 2.6 : 1.8; x.strokeStyle = '#FFF8EC'; x.stroke();
      x.globalAlpha = 1; x.fillStyle = '#FFF8EC'; x.fillText(_txt, 210, _by + _bh / 2 + 0.5); x.restore();
    } }
  /* v144: 연속 매치 피버 바 — 매치가 이어질수록 차오르는 게이지 (보드 위 세이프 밴드 y 46..62, 타일 안 가림)
     v160: 세로 모드에서는 상단 DOM 밴드(#v160TkTop .v160-tk-fever)가 대신 그린다 (타이머·점수 칩과 겹침 0) */
  if (!window.__TK_V160_DOM_TOP) {
    const _fp = G.feverT > 0 ? clamp(G.feverT / 5, 0, 1) * 100 : clamp(G.feverPts || 0, 0, 100);
    if (_fp > 0.5 || G.feverT > 0) {
      const _bw = 196, _bh = 16, _bx = 210 - _bw / 2, _by = 46; /* y 46..62 — 경고 알약(14..44) 아래·보드 타일(>=70) 위 */
      x.save();
      V96.rr(x, _bx, _by, _bw, _bh, 8); x.fillStyle = '#FFF8EC'; x.fill();
      x.lineWidth = 1.6; x.strokeStyle = G.feverT > 0 ? '#F4B63F' : 'rgba(15,118,110,.55)'; x.stroke();
      const _fw = Math.max(6, (_bw - 4) * _fp / 100);
      V96.rr(x, _bx + 2, _by + 2, _fw, _bh - 4, 6); x.fillStyle = G.feverT > 0 ? '#F4B63F' : '#F59E0B'; x.fill();
      x.font = "800 10px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = G.feverT > 0 ? '#7A2E05' : '#0F766E';
      const _ftxt = G.feverT > 0 ? ('FEVER ×2  ' + G.feverT.toFixed(1) + '초') : ('FEVER ' + Math.round(_fp) + '%');
      x.fillText(_ftxt, 210, _by + _bh / 2 + 0.5);
      x.restore();
    }
  }
  /* v151(#66704): 도구 발동 — 평면 원형 링 폐지 → 사방으로 뻗는 빛살 + 4각 별 플레어 + 튀는 별 폭발 */
  if (G.toolFx) {
    const tf = G.toolFx; const u = clamp(tf.t / tf.dur, 0, 1); const col = tf.kind === 'wand' || tf.kind === 'shuffle' || tf.kind === 'fever' ? '#F4B63F' : '#1E5B52'; const cy0 = tf.kind === 'raise' ? tkRaisePopY() : tkTrayCy();
    const eo = 1 - Math.pow(1 - u, 2.4);
    x.save(); x.globalAlpha = 0.9 * (1 - u);
    x.strokeStyle = col; x.lineWidth = 3.2 * (1 - u * 0.6) + 0.8; x.lineCap = 'round';
    for (let k = 0; k < 8; k++) { const ang = (k / 8) * TAU + 0.25; const r0 = 26 + 150 * eo, r1 = r0 + 26 * (1 - u * 0.5) + 8; x.beginPath(); x.moveTo(210 + Math.cos(ang) * r0, cy0 + Math.sin(ang) * r0); x.lineTo(210 + Math.cos(ang) * r1, cy0 + Math.sin(ang) * r1); x.stroke(); }
    x.fillStyle = col; tkSpark4(x, 210, cy0, 46 * (1 - u * 0.45) + 8, u * 0.8); x.fill();
    x.fillStyle = '#FFF8EC'; tkSpark4(x, 210, cy0, 22 * (1 - u * 0.5) + 4, u * 0.8 + Math.PI / 4); x.fill();
    x.fillStyle = col;
    for (let k = 0; k < 10; k++) { const ang = (k / 10) * TAU + 0.1; const rr3 = 34 + 170 * eo; tkSpark4(x, 210 + Math.cos(ang) * rr3, cy0 + Math.sin(ang) * rr3, 9 * (1 - u * 0.55) + 2, ang + u * 3); x.fill(); }
    x.restore();
  }
  if (G.comboFx) {
    /* v144: 3매치 팝업 배지 — 딥틸 알약(+COMBO!) · 콤보가 오를수록 테두리가 허니골드→앰버→코랄로 뜨거워진다 */
    const cf = G.comboFx; const u = clamp(cf.t / cf.dur, 0, 1); const pop = u < 0.16 ? 0.62 + (u / 0.16) * 0.46 : 1.0 - Math.min(0.1, (u - 0.16) * 0.2); const y0 = tkTrayCy() - 108 - u * 30;
    const tier = cf.n >= 4 ? 4 : cf.n >= 3 ? 3 : cf.n >= 2 ? 2 : 1;
    const _main = '+COMBO!'; const _mul = cf.n >= 2 ? ('×' + cf.n) : '';
    x.save(); x.globalAlpha = clamp(1 - u * u, 0, 1); x.translate(210, y0); x.scale(pop, pop); x.textBaseline = 'middle';
    x.font = "800 17px 'Jalnan', sans-serif"; x.textAlign = 'left';
    const _wm = (x.measureText ? x.measureText(_main).width : 78), _wx = _mul ? ((x.measureText ? x.measureText(_mul).width : 22) + 6) : 0;
    const _bw = Math.ceil(_wm + _wx + 28), _bh = 30;
    V96.rr(x, -_bw / 2, -_bh / 2, _bw, _bh, 15); x.fillStyle = tier >= 2 ? '#0F766E' : '#1E5B52'; x.fill();
    x.lineWidth = tier >= 3 ? 2.6 : 2; x.strokeStyle = TK_COMBO_TIER_COL[tier - 1]; x.stroke();
    x.fillStyle = '#FFF8EC'; x.fillText(_main, -_bw / 2 + 14, 0.5);
    if (_mul) { x.fillStyle = '#FFE066'; x.fillText(_mul, -_bw / 2 + 14 + _wm + 6, 0.5); }
    x.restore();
    if (cf.gain) { x.save(); x.globalAlpha = clamp(1 - u, 0, 1); x.textAlign = 'center'; x.font = "800 14px 'Jalnan', sans-serif"; x.fillStyle = '#1A2B29'; x.fillText('+' + cf.gain, 210, y0 + 26 - u * 14); x.restore(); }
  }
  if (G.goldFx) {
    const gf = G.goldFx; const gu = clamp(gf.t / gf.dur, 0, 1); const gPop = gu < 0.18 ? 0.7 + (gu / 0.18) * 0.3 : 1.0 - Math.min(0.1, (gu - 0.18) * 0.3); const gy = 232 - gu * 22;
    x.save(); x.globalAlpha = clamp(1 - gu * gu, 0, 1); x.translate(210, gy); x.scale(gPop, gPop); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = "800 18px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#1E5B52'; x.fillText('황금 보물 +' + gf.coins, 0, 0); x.restore();
    if (gu < 0.7) { /* v151(#66704): 원형 링 폐지 → 황금 별 폭발(8방향 별 + 중심 플레어) */ const gu2 = gu / 0.7; x.save(); x.globalAlpha = (1 - gu2) * 0.85; x.fillStyle = '#F4B63F'; for (let k = 0; k < 8; k++) { const ang = (k / 8) * TAU + 0.3; const rr3 = 30 + 150 * gu2; tkSpark4(x, 210 + Math.cos(ang) * rr3, 300 + Math.sin(ang) * rr3, 10 * (1 - gu2 * 0.5) + 2, ang + gu2 * 2.5); x.fill(); } tkSpark4(x, 210, 300, 40 * (1 - gu2 * 0.4) + 8, gu2); x.fill(); x.restore(); }
  }
  /* v144: 섞기 — 보드를 가로지르는 웜크림 빛 스윕 */
  if (G.shuffleFx) {
    const sh = G.shuffleFx; const u = clamp(sh.t / sh.dur, 0, 1);
    const bx0 = xf.ox, bx1 = xf.ox + xf.K * 420, bTop = xf.boardTop, bBot = xf.boardBottom;
    const cx0 = bx0 + (bx1 - bx0) * (u * 1.35 - 0.2);
    x.save(); x.globalAlpha = Math.max(0, 0.34 * (1 - Math.abs(u - 0.5) * 1.5)); x.fillStyle = '#FFF8EC';
    x.beginPath(); x.moveTo(cx0 - 24, bTop); x.lineTo(cx0 + 22, bTop); x.lineTo(cx0 + 54, bBot); x.lineTo(cx0 + 8, bBot); x.closePath(); x.fill(); x.restore();
  }
  /* v144: 되돌리기 — 타일이 보드 제자리로 포물선 복귀하는 고스트 비행 */
  if (G.undoFly) {
    const uf = G.undoFly; const u = clamp(uf.t / uf.dur, 0, 1); const eu = 1 - Math.pow(1 - u, 3);
    const px = uf.x0 + (uf.x1 - uf.x0) * eu, py = uf.y0 + (uf.y1 - uf.y0) * eu - Math.sin(u * Math.PI) * 40 * xf.Kt;
    const fs2 = xf.Kt * (1.0 + 0.22 * Math.sin(u * Math.PI)); const uimg = uf.type != null ? spr.faceFly[uf.type % NT] : null;
    if (uimg) { x.save(); x.globalAlpha = 1 - u * 0.25; x.translate(px, py); x.rotate(-u * 0.9); x.scale(fs2, fs2); x.drawImage(uimg, -20, -20, 40, 40); x.restore(); }
  }
  /* v94(#55196): 날아가는 타일 — 베이크 스프라이트 + easeOutCubic 보간(60fps 매끈)
     v170(#70537): 입체 들림(첫 34% 구간 +16% 팽창 + 바닥 그림자) → 진짜 포물선 비행(정점=거리 비례) → 도착 시 납작하게 내려앉음 */
  for (const f of G.fly) {
    const _du = f.dur || TK_FLY_DUR; const u = clamp(f.t / _du, 0, 1); const _fi = (f.tok != null && G.trayTok) ? G.trayTok.indexOf(f.tok) : -1; let _tx = f.x1;
    if (_fi >= 0) { const _rr2 = tr[_fi]; if (_rr2) _tx = xf.tx + xf.Kt * (_rr2.x + _rr2.w / 2); }
    const eu = 1 - Math.pow(1 - u, 3);
    const _dx = _tx - f.x0, _dy = f.y1 - f.y0, _dist = Math.sqrt(_dx * _dx + _dy * _dy);
    const _apex = (18 + Math.min(78, _dist * 0.26)) * xf.Kt;         /* 포물선 정점 — 가까운 타일은 낮게, 먼 타일은 높게 */
    const _arc = 4 * u * (1 - u);                                    /* 0 → 1 → 0 정규 포물선(꼭짓점 u=0.5) */
    const px = f.x0 + _dx * eu, py = f.y0 + _dy * eu - _apex * _arc;
    const _lift = Math.max(0, 1 - u / 0.34);                          /* 입체 들림 구간 */
    x.save(); x.globalAlpha = 0.20 * (1 - u) * (0.45 + 0.55 * _lift); x.fillStyle = '#0B1F1A';   /* 들린 높이만큼 떨어져 흐려지는 바닥 그림자 */
    x.beginPath(); x.ellipse(px, f.y0 + _dy * eu + (10 + 10 * _lift) * xf.Kt, (15 - 4 * _lift) * xf.Kt, (4.6 - 1.2 * _lift) * xf.Kt, 0, 0, TAU); x.fill(); x.restore();
    x.save(); x.globalAlpha = 1 - u * 0.06; /* v104(#56344): 타일 클릭 순간 쫀득한 팝 탄성 1.0 → 1.14 → 1.0 (0.12초) */ const _tPop = f.pc != null ? Math.sin(clamp(f.pc / 0.12, 0, 1) * Math.PI) : 0; const fs = (1 + 0.08 * Math.sin(u * Math.PI) + 0.14 * _tPop + 0.16 * _lift) * xf.Kt;
    const _tilt = clamp(Math.atan2(_dy - _apex * 4 * (1 - 2 * u), _dx || 1), -0.5, 0.5) * 0.22 * Math.sin(u * Math.PI);   /* 궤적 접선 방향으로 살짝 기울기 */
    x.translate(px, py); x.rotate(_tilt); x.scale(fs, fs);
    const fimg = f.gold ? spr.tile[1][f.type % NT] : spr.tile[0][f.type % NT];
    if (fimg) x.drawImage(fimg, -TK_BAKE_PAD - 23, -TK_BAKE_PAD - 23, TK_BAKE_BOX, TK_BAKE_BOX);
    x.restore();
  }
  for (const p of G.parts) { x.globalAlpha = clamp(p.life / p.max, 0, 1); x.fillStyle = p.c; tkSpark4(x, p.x, p.y, p.r * xf.Kt * 1.7, p.life * 9 + (p.r || 1)); x.fill(); } x.globalAlpha = 1;
  for (const q of G.pops) { const u = q.t / q.dur; x.save(); x.globalAlpha = clamp(1 - u * u, 0, 1); x.font = "800 20px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.fillStyle = q.c || '#1E5B52'; x.fillText(q.text, q.x, q.y - u * 24); x.restore(); }
}
/* v10.1: 막힌 타일 '톡!' 둔탁 거절음 */
let _tkAC = null;
function bjTok(){ try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; if (!_tkAC) _tkAC = new AC(); const t0 = _tkAC.currentTime; const o = _tkAC.createOscillator(), g = _tkAC.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(180, t0); o.frequency.exponentialRampToValueAtTime(90, t0 + 0.09); g.gain.setValueAtTime(0.12, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12); o.connect(g); g.connect(_tkAC.destination); o.start(t0); o.stop(t0 + 0.14); } catch (e) {} }
try { injectV104TileKingStyle(); } catch (e) {}
W.startV96_tileking = tileStart;
W.tileState = function(){ const G = TK.G; if (!G) return null; return { active: !!G.active, stage: G.stage, chapter: G.chapter || 0, chapterName: TK_CHAPTER_NAMES[G.chapter || 0], score: G.score, time: +G.time.toFixed(1), over: G.over, won: G.won, combo: G.combo || 0, bestCombo: G.bestCombo || 0, comboT: +(G.comboT || 0).toFixed(2), feverT: +(G.feverT || 0).toFixed(2), feverPts: Math.round(G.feverPts || 0), feverN: G.feverN || 0, toolUse: G.toolUse || 0, lastTool: G.lastTool || null, toolFx: G.toolFx ? { kind: G.toolFx.kind, t: +G.toolFx.t.toFixed(2), dur: G.toolFx.dur } : null, comboFx: G.comboFx ? { n: G.comboFx.n, t: +G.comboFx.t.toFixed(2) } : null, trayShimmerFx: G.trayShimmerFx ? { t: +G.trayShimmerFx.t.toFixed(2), dur: G.trayShimmerFx.dur, n: G.trayShimmerFx.n } : null, comboMile: G.comboMile || 0, comboMilestone: G.comboMilestone || null, tapPops: G.tapPops || 0, parts: (G.parts || []).length, tray: G.tray.slice(), trayFree: 7 - G.tray.length, trayWarn: (7 - G.tray.length) <= 2, trayDanger: (7 - G.tray.length) <= 1, trayPending: (G.trayPend || []).map(function(b){ return !!b; }), trayPop: (G.trayPop || []).map(function(v){ return +(v || 0).toFixed(2); }), fly: (G.fly || []).map(function(f){ return { type: f.type, tok: f.tok, t: +(f.t || 0).toFixed(2), dur: f.dur || TK_FLY_DUR }; }), items: Object.assign({}, G.items), seq: !!G.seq, layers: G.cfg.layers || 3, blindMode: !!G.cfg.blind, goldIds: (G.goldIds || []).slice(), goldDone: G.goldDone || 0, goldMatched: G.goldMatched || 0, goldCoins: G.goldCoins || 0, lastGoldTool: G.lastGoldTool || null, goldFx: G.goldFx ? { t: +G.goldFx.t.toFixed(2), dur: G.goldFx.dur, tool: G.goldFx.tool, coins: G.goldFx.coins } : null, bonusStage: G.stage % 5 === 0, bonusCoins: G.bonusCoins || 0, trayGold: (G.trayGold || []).slice(), raiseGold: (G.raiseGold || []).slice(), raiseMax: TK_RAISE_MAX, raiseSlots: G.raiseSlots.slice(), raiseFree: G.raiseFree, raiseCost: G.raiseCost, raiseUsed: G.raiseUsed || 0, raiseRects: tkRaiseRects(), trayRects: tkTrayRects(), geom: (function(){ const g = tkXf(); return { Kx: +g.Kx.toFixed(3), Ky: +g.Ky.toFixed(3), Kt: +g.Kt.toFixed(3), ox: +g.ox.toFixed(2), oy: +g.oy.toFixed(2), tx: +g.tx.toFixed(2), ty: +g.ty.toFixed(2), rowStep: +g.rowStep.toFixed(2), H: g.H }; })(), flyDur: TK_FLY_DUR, trayShift: (G.trayShift || []).map(function(v){ return +(v || 0).toFixed(2); }), lifts: G.lifts || 0, trayReorderFx: G.trayReorderFx || 0, blindTotal: G.tiles.filter(t => t.blind || (t.blindSeen)).length, blindHidden: G.tiles.filter(t => t.blind).length, tiles: G.tiles.map(t => ({ id: t.id, l: t.l, r: t.r, c: t.c, gone: t.gone, free: t.free, type: t.type, blind: !!t.blind, gold: !!t.gold })), tileRects: G.tiles.filter(t => !t.gone && t.free).map(t => { const r = tkLayout(G, t); return { id: t.id, x: Math.round(r.x + 23), y: Math.round(r.y + 23), type: t.type, l: t.l, gold: !!t.gold }; }) }; };
W.stopV96_tileking = function(){ TK.observer?.disconnect(); if (TK.G) { TK.G.active = false; TK.G._raf && cancelAnimationFrame(TK.G._raf); } };

W.v96StopB = function(){ ['helix', 'tidy', 'tileking'].forEach(id => { const f = W['stopV96_' + id]; if (f) try { f(); } catch (e) {} }); };
V96.stoppers = (V96.stoppers || []).concat(['helix', 'tidy', 'tileking']);

})(window.CPL);
