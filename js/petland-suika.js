/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.5 — 오락실 신작 「펫 수박게임」 (Suika Game standard)
   캔버스 2D · 고정 서브스텝 원형 물리(8회 위치 보정 + 단일 속도 임펄스) · 합체 연쇄 콤보 · 스쿼시/스트레치 · 가산 합체 버스트 VFX · 위험선 2초 룰 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const $ = (s) => document.querySelector(s);
const Sfx = () => window.GameAudio || {};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;

/* ---------------- 논리 캔버스 / 상자 좌표 ---------------- */
const CW = 420, CH = 600;
const IX0 = 60, IX1 = 360;          // v10.1: 더 좁아진 유리 상자 (펫 구슬 대비 비율↑ → 5번째 낙하 전후 연쇄 합체!)
const ITOP = 104, IFL = 570;        // 내부 천장(입구) / 바닥
const DANGER_Y = 134;               // 위험선 (상단 입구 + 30)
const DROP_Y = 60;                  // 현재 구슬 대기 높이
const GRAVITY = 1180;               // 참고: dev.to suika 엔진(1120), kookjd7759 GAME_SPEED 1.3 배율
const E_FRUIT = 0.11, E_WALL = 0.06; // kookjd7759: FRUIT_RESTITUTION 0.11 · WORLD_RESTITUTION 0.06
const MU = 0.32;                    // 접선 마찰 (kookjd7759 static/dynamic 0.68/0.52 보다 약간 낮게 → 부드러운 굴러감)
const REST_V = 45;                  // 이 속도 이하의 정지는 튐 0 (dev.to 휴면 임계값)
const DANGER_LIMIT = 2.0;           // 위험선 체류 2초 → 게임 오버 (suika.games 1.0~1.5s · kookjd7759 2.5s 절충)
const DANGER_RED = 0.5;             // 0.5초 후 위험선 적색 (kookjd7759 DANGER_LINE_RED_DELAY_SECONDS)
const DROP_CD = 0.5;                // 드롭 간 최소 간격

/* 11단계 진화 사슬: 병아리 → 꿀벌 → 코알라 → 고양이 → 강아지 → 토끼 → 여우 → 판다 → 호랑이 → 북극곰 → 왕관 사자 */
const TIERS = [
  { key: 'chick', ko: '병아리',   r: 15,  color: '#ffd45e', light: '#fff2b8', dark: '#c9932a', pts: 0 },
  { key: 'bee',   ko: '꿀벌',     r: 19,  color: '#ffb347', light: '#ffe0a0', dark: '#c9781a', pts: 2 },
  { key: 'koala', ko: '코알라',   r: 24,  color: '#b8c4d6', light: '#e6edf7', dark: '#6f7f96', pts: 4 },
  { key: 'cat',   ko: '고양이',   r: 30,  color: '#9fb6e8', light: '#dbe7ff', dark: '#5d76b8', pts: 8 },
  { key: 'dog',   ko: '강아지',   r: 37,  color: '#f0c48a', light: '#ffe9c8', dark: '#b47c3c', pts: 14 },
  { key: 'bunny', ko: '토끼',     r: 45,  color: '#f7c9db', light: '#ffe9f1', dark: '#c47b98', pts: 22 },
  { key: 'fox',   ko: '여우',     r: 55,  color: '#ff9a55', light: '#ffd0a8', dark: '#c45e22', pts: 34 },
  { key: 'panda', ko: '판다',     r: 66,  color: '#e9eef5', light: '#ffffff', dark: '#9aa6b8', pts: 50 },
  { key: 'tiger', ko: '호랑이',   r: 78,  color: '#ffc04d', light: '#ffe7a8', dark: '#c4861e', pts: 72 },
  { key: 'polar', ko: '북극곰',   r: 91,  color: '#bfe4ff', light: '#eef8ff', dark: '#6f9fc8', pts: 100 },
  { key: 'lion',  ko: '왕관 사자', r: 105, color: '#ffe08a', light: '#fff6cc', dark: '#c9962e', pts: 140 }
];
const MAX_TIER = TIERS.length - 1;
const DOUBLE_LION_BONUS = 400;

/* ---------------- 상태 ---------------- */
const SK = W.arcade.sk = W.arcade.sk || { active: false, orbs: [], fx: null };
SK.orbs = []; SK.parts = []; SK.rings = []; SK.texts = []; SK.imgs = {};
for (let i = 0; i < 220; i++) SK.parts.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 3, color: '#fff', drag: 2.2, grav: 260, star: false });
let _uid = 1;
let bgPat = null, bgPatCtx = null, _dpr = 0, _cw = 0, _ch = 0, _scale = 1, _offX = 0, _offY = 0;
let canvasEl = null, boundCanvas = null;

function tierKey(t){ return TIERS[t].key; }
/* v9.9 (#41994): 수박게임 전용 아트 팩 — suika-0..10.png (광택 펫-과일 오브) + suika-bg.jpg (햇살 과수원) */
function suikaUrl(name, ext){ try { return (D.V96 && D.V96.mgUrl) ? D.V96.mgUrl(name, ext) : ('assets/minigames/' + name + ext); } catch (e) { return 'assets/minigames/' + name + ext; } }
// Only exact identity matches: leave the koala, polar bear and crown lion on original art.
const SU14_ART=Object.freeze({chick:'lemon_chick',bee:'orange_bee',cat:'strawberry_cat',dog:'peach_dog',bunny:'grape_rabbit',fox:'apple_fox',panda:'pineapple_panda',tiger:'melon_tiger'});
function su14Url(T,i){return SU14_ART[T.key]?suikaUrl('p114/suika/'+SU14_ART[T.key],'.webp'):suikaUrl('suika-'+i,'.png');}
function ensureImgs(){
  TIERS.forEach((T, i) => {
    if (SK.imgs[T.key]) return;
    const original=suikaUrl('suika-'+i,'.png'), url=su14Url(T,i);
    const el = new Image(); const rec = { el, ready: false, url, newArt:url!==original };
    el.onerror=()=>{if(rec.newArt){rec.newArt=false;rec.url=original;el.src=original;}};
    el.onload = () => { rec.ready = true; };
    if (url) el.src = url;
    SK.imgs[T.key] = rec;
  });
  if (!SK.bgImg) { const bi = new Image(); const brec = { el: bi, ready: false }; bi.onload = () => { brec.ready = true; }; bi.src = suikaUrl('suika-bg', '.jpg'); SK.bgImg = brec; }
}
function vibrate(ms){ try { if (D.game.settings.vibration !== false && navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

/* ---------------- 사운드 헬퍼 ---------------- */
function sfxDrop(){ try { Sfx().suikaDrop && Sfx().suikaDrop(); } catch (e) {} }
function sfxMerge(tier, combo){ try { Sfx().suikaMerge ? Sfx().suikaMerge(tier, combo) : (Sfx().m3Pop && Sfx().m3Pop(combo, tier)); } catch (e) {} }
function sfxBoom(){ try { Sfx().suikaBoom && Sfx().suikaBoom(); } catch (e) {} }
function sfxSteady(){ try { Sfx().suikaSteady && Sfx().suikaSteady(); } catch (e) {} }

/* ---------------- 오브 생성 / 스폰 풀 ---------------- */
function makeOrb(tier, x, y, vx, vy){
  const T = TIERS[tier];
  return { id: _uid++, tier, x, y, vx: vx || 0, vy: vy || 0, r: T.r, inv: 1 / (T.r * T.r), age: 0, sq: 0, sqV: 0, popT: 0, dead: false, hitT: 0 };
}
/* v10.1: 구체 미션 목표 — 「코알라 2마리 만들기!」 처럼 만들 펫과 마릿수가 명확 */
function suikaMission(stage){
  const tier = stage <= 3 ? 2 : stage <= 6 ? 3 : stage <= 10 ? 4 : stage <= 15 ? 5 : stage <= 22 ? 6 : 7;
  const need = stage <= 6 ? 2 : 3;
  return { tier, need, got: 0, ko: TIERS[tier].ko };
}
function randTier(){
  const maxT = SK.cfg ? SK.cfg.spawnMax : 4; const w = [];
  for (let i = 0; i < maxT; i++) w.push(1 / (1 + i * 0.72));
  let sum = 0; for (const x of w) sum += x;
  let r = Math.random() * sum;
  for (let i = 0; i < maxT; i++) { r -= w[i]; if (r <= 0) return i; }
  return 0;
}

/* ---------------- VFX ---------------- */
function spawnPart(x, y, color, opt){
  opt = opt || {};
  for (let i = 0; i < SK.parts.length; i++) {
    const p = SK.parts[i]; if (p.active) continue;
    const a = opt.ang != null ? opt.ang + (Math.random() - 0.5) * (opt.spread || TAU) : Math.random() * TAU;
    const sp = (opt.speed || 190) * (0.45 + Math.random() * 0.75);
    p.active = true; p.x = x; p.y = y; p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp - (opt.up || 40);
    p.life = p.max = (opt.life || 0.5) * (0.7 + Math.random() * 0.5);
    p.size = (opt.size || 4.2) * (0.6 + Math.random() * 0.8);
    p.color = color; p.drag = opt.drag != null ? opt.drag : 2.4; p.grav = opt.grav != null ? opt.grav : 300;
    p.star = !!opt.star && Math.random() < 0.55;
    return;
  }
}
function burstAt(x, y, tier){
  const T = TIERS[tier];
  const n = 12 + Math.min(10, tier * 2);
  for (let i = 0; i < n; i++) spawnPart(x, y, i % 3 === 0 ? '#ffffff' : T.light, { speed: 210 + tier * 14, life: 0.52, size: 4 + tier * 0.25, star: tier >= 4, up: 70 });
  for (let i = 0; i < 6; i++) spawnPart(x, y, T.color, { speed: 120 + tier * 8, life: 0.42, size: 4.6, grav: 140 });
  addRing(x, y, T.color, 14 + tier * 3, T.r * (1.5 + Math.min(0.9, tier * 0.08)), 0.42, 4 + Math.min(3, tier * 0.3));
  if (tier >= 6) addRing(x, y, '#ffffff', 8, T.r * 1.15, 0.3, 3);
}
function addRing(x, y, color, r0, r1, life, width){
  if (SK.rings.length > 14) SK.rings.shift();
  SK.rings.push({ x, y, color, r0, r1, life, max: life, width: width || 4 });
}
function addText(x, y, text, color, size, life){
  if (SK.texts.length > 16) SK.texts.shift();
  SK.texts.push({ x: clamp(x, 46, CW - 46), y, text, color: color || '#fff', size: size || 22, life: life || 0.95, max: life || 0.95 });
}
function addTrauma(v){ SK.trauma = Math.min(1, (SK.trauma || 0) + v); }

/* ---------------- 시작 / 정지 ---------------- */
W.startSuika = function(stage){
  stage = clamp(Math.round(stage || 1), 1, 30);
  const cfg = D.suikaStage(stage);
  SK.active = true; SK.stage = stage; SK.cfg = cfg;
  SK.score = 0; SK.combo = 0; SK.comboT = 0; SK.maxCombo = 0; SK.drops = 0; SK.merges = 0; SK.bestTier = 0;
  SK.orbs = []; SK.rings = []; SK.texts = []; SK.parts.forEach(p => { p.active = false; });
  SK.over = false; SK.won = false; SK.result = null; SK.dangerT = 0; SK.trauma = 0; SK.shakeT = 0;
  SK.dropCd = 0.35; SK.aimX = CW / 2; SK.dragging = false; SK.t = 0; SK.time = 0; SK.hitstop = 0; SK.flash = 0;
  SK.current = { tier: randTier() }; SK.next = { tier: randTier() };
  SK.mission = suikaMission(stage);
  try { const st = $('#suikaStage'); if (st && st.parentNode && !$('#v101SuikaMission')) { const sp = document.createElement('span'); sp.id = 'v101SuikaMission'; sp.className = 'sk-mission v101-sk-mission'; st.parentNode.insertBefore(sp, st.nextSibling); } } catch (e) {}
  SK.finishAt = 0; SK.dangerWarned = false;
  ensureImgs();
  syncCanvas(); renderChain(); updateHud(true);
  try { Sfx().annStart && Sfx().annStart(); } catch (e) {}
  return { ok: true, stage, target: cfg.target, star2: cfg.star2, star3: cfg.star3 };
};
W.stopSuika = function(){
  SK.active = false; SK.dragging = false;
  SK.orbs = [];
};
W.suikaUiSync = function(){ syncCanvas(); renderChain(); updateHud(true); };

/* ---------------- 입력 ---------------- */
function canvasPos(e){
  const c = canvasEl; if (!c) return null;
  const b = c.getBoundingClientRect();
  const px = (e.clientX - b.left) * (_cw / Math.max(1, b.width));
  const py = (e.clientY - b.top) * (_ch / Math.max(1, b.height));
  return { x: (px - _offX) / _scale, y: (py - _offY) / _scale };
}
function clampAimX(x){
  const r = SK.current ? TIERS[SK.current.tier].r : 15;
  return clamp(x, IX0 + r + 3, IX1 - r - 3);
}
function bindCanvas(){
  const c = $('#suikaCanvas'); canvasEl = c;
  if (!c || boundCanvas === c) return;
  boundCanvas = c;
  c.addEventListener('pointerdown', (e) => {
    if (!SK.active || SK.over) return;
    const p = canvasPos(e); if (!p) return;
    SK.aimX = clampAimX(p.x); SK.dragging = true;
    try { c.setPointerCapture(e.pointerId); } catch (er) {}
    e.preventDefault();
  });
  c.addEventListener('pointermove', (e) => {
    if (!SK.active || !SK.dragging) return;
    const p = canvasPos(e); if (!p) return;
    SK.aimX = clampAimX(p.x);
    e.preventDefault();
  });
  const up = (e) => {
    if (!SK.active || !SK.dragging) return;
    SK.dragging = false;
    const p = canvasPos(e); if (p && p.y > 0 && p.y < CH) SK.aimX = clampAimX(p.x);
    drop();
  };
  c.addEventListener('pointerup', up);
  c.addEventListener('pointercancel', () => { SK.dragging = false; });
  // 키보드: ←/→ 이동, Space/Enter 드롭
  window.addEventListener('keydown', (e) => {
    if (!SK.active || W.arcade.active !== 'suika' || SK.over) return;
    if (e.code === 'ArrowLeft') { SK.aimX = clampAimX(SK.aimX - 16); e.preventDefault(); }
    else if (e.code === 'ArrowRight') { SK.aimX = clampAimX(SK.aimX + 16); e.preventDefault(); }
    else if (e.code === 'Space' || e.code === 'Enter') { drop(); e.preventDefault(); }
  });
}
document.addEventListener('click', (e) => {
  const t = e.target; if (!t || !t.closest) return;
  if (t.closest('#suikaExit')) { try { Sfx().click && Sfx().click(); } catch (er) {} if (UI.arcade && UI.arcade.exitGameToField) UI.arcade.exitGameToField(); }
});

function drop(){
  if (!SK.active || SK.over || SK.dropCd > 0 || !SK.current) return false;
  const tier = SK.current.tier; const r = TIERS[tier].r;
  const x = clamp(SK.aimX, IX0 + r + 2, IX1 - r - 2);
  const o = makeOrb(tier, x, DROP_Y, 0, 40); o.age = 0;
  SK.orbs.push(o);
  SK.drops++;
  SK.current = { tier: SK.next.tier }; SK.next = { tier: randTier() };
  SK.dropCd = DROP_CD;
  SK.aimX = clampAimX(x);
  sfxDrop(); vibrate(6);
  updateHud(true);
  return true;
}
/* 테스트/검증용: 논리 x 좌표에 즉시 드롭 */
W.suikaDropAt = function(lx){
  if (!SK.active || SK.over) return { ok: false };
  if (SK.dropCd > 0) SK.dropCd = 0;
  SK.aimX = clampAimX(lx); return { ok: drop(), tier: SK.orbs.length ? SK.orbs[SK.orbs.length - 1].tier : -1 };
};

/* ---------------- 물리 (고정 서브스텝) ---------------- */
function physicsStep(h){
  const orbs = SK.orbs;
  // 1) 적분
  for (let i = 0; i < orbs.length; i++) {
    const o = orbs[i]; if (o.dead) continue;
    o.age += h; o.hitT = Math.max(0, (o.hitT || 0) - h);
    o.vy += GRAVITY * h; o.vx *= 0.9993; o.vy *= 0.999;
    o.x += o.vx * h; o.y += o.vy * h;
    // 스쿼시/스트레치 스프링 (stiffness 220, damping 20 → 15% 이내)
    o.sqV += (-240 * o.sq - 18 * o.sqV) * h; o.sq += o.sqV * h; o.sq = clamp(o.sq, -0.24, 0.24);
    if (o.popT > 0) o.popT = Math.max(0, o.popT - h);
  }
  const merges = [];
  const ITER = 5;
  for (let iter = 0; iter < ITER; iter++) {
    // 2) 원-원 충돌: 위치 보정(모든 iter) + 속도 임펄스(iter 0만) — dev.to 8-pass Baumgarte 방식
    for (let i = 0; i < orbs.length; i++) {
      const a = orbs[i]; if (a.dead) continue;
      for (let j = i + 1; j < orbs.length; j++) {
        const b = orbs[j]; if (b.dead) continue;
        const dx = b.x - a.x, dy = b.y - a.y; const min = a.r + b.r;
        if (dx > min || dx < -min || dy > min || dy < -min) continue; // AABB 빠른 거름
        const d2 = dx * dx + dy * dy; if (d2 >= min * min) continue;
        let d = Math.sqrt(d2); let nx, ny;
        if (d < 0.001) { nx = 0; ny = -1; d = 0.001; } else { nx = dx / d; ny = dy / d; }
        const pen = min - d;
        if (iter === 0 && a.tier === b.tier && a.age > 0.03 && b.age > 0.03) merges.push([a, b]);
        // 위치 보정 85% · 슬롭 0.08
        const corr = Math.max(0, pen - 0.08) * 0.85; const invSum = a.inv + b.inv;
        const ca = corr * (a.inv / invSum), cb = corr * (b.inv / invSum);
        a.x -= nx * ca; a.y -= ny * ca; b.x += nx * cb; b.y += ny * cb;
        if (iter === 0) {
          const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
          const vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            const e = Math.abs(vn) > REST_V ? E_FRUIT : 0;
            const jImp = -(1 + e) * vn / invSum;
            a.vx -= jImp * nx * a.inv; a.vy -= jImp * ny * a.inv;
            b.vx += jImp * nx * b.inv; b.vy += jImp * ny * b.inv;
            // 접선 마찰
            const tx = -ny, ty = nx; const vt = rvx * tx + rvy * ty;
            let jt = -vt / invSum; const maxF = MU * Math.abs(jImp);
            jt = clamp(jt, -maxF, maxF);
            a.vx -= jt * tx * a.inv; a.vy -= jt * ty * a.inv;
            b.vx += jt * tx * b.inv; b.vy += jt * ty * b.inv;
            // 임팩트 스쿼시 + 먼지
            const imp = Math.abs(vn);
            if (imp > 120) {
              a.sqV -= Math.min(0.75, imp * 0.001); b.sqV -= Math.min(0.75, imp * 0.001);
              if (imp > 320 && (a.hitT <= 0 || b.hitT <= 0)) { a.hitT = 0.12; b.hitT = 0.12; dust((a.x + b.x) / 2, (a.y + b.y) / 2, pen); }
            }
          }
        }
      }
    }
    // 3) 벽 / 바닥
    for (let i = 0; i < orbs.length; i++) {
      const o = orbs[i]; if (o.dead) continue;
      if (o.x - o.r < IX0) {
        o.x = IX0 + o.r; if (o.vx < 0) { if (iter === 0) wallImpact(o, Math.abs(o.vx)); o.vx = Math.abs(o.vx) > REST_V ? -o.vx * 0.10 : 0; o.vy *= 0.95; }
      } else if (o.x + o.r > IX1) {
        o.x = IX1 - o.r; if (o.vx > 0) { if (iter === 0) wallImpact(o, Math.abs(o.vx)); o.vx = Math.abs(o.vx) > REST_V ? -o.vx * 0.10 : 0; o.vy *= 0.95; }
      }
      if (o.y + o.r > IFL) {
        o.y = IFL - o.r; if (o.vy > 0) { if (iter === 0) { wallImpact(o, o.vy); if (o.vy > 380) dust(o.x, IFL - 2, 5); } o.vy = o.vy > REST_V ? -o.vy * E_WALL : 0; o.vx *= 0.93; }
      }
    }
  }
  // 4) 정지 임계값 (미세 진동 제거)
  for (let i = 0; i < orbs.length; i++) {
    const o = orbs[i]; if (o.dead) continue;
    if (Math.abs(o.vx) < 2.2) o.vx = 0;
    if (Math.abs(o.vy) < 2.2) o.vy = 0;
  }
  // 5) 합체 처리 (같은 tier 접촉 → 한 단계 위로)
  if (merges.length) {
    for (let k = 0; k < merges.length; k++) {
      const pair = merges[k]; const a = pair[0], b = pair[1];
      if (a.dead || b.dead) continue;
      a.dead = true; b.dead = true;
      doMerge(a, b);
    }
  }
  // 6) dead 제거
  for (let i = orbs.length - 1; i >= 0; i--) if (orbs[i].dead) orbs.splice(i, 1);
}
function wallImpact(o, imp){
  if (imp > 160) o.sqV -= Math.min(0.5, imp * 0.0007);
}
function dust(x, y, n){
  for (let i = 0; i < Math.min(5, Math.max(2, n | 0)); i++) spawnPart(x + (Math.random() - 0.5) * 14, y, 'rgba(255,244,224,.85)', { speed: 60, life: 0.34, size: 3.4, grav: -20, up: 20 });
}

/* ---------------- 합체 ---------------- */
function doMerge(a, b){
  const tier = a.tier;
  const mx = (a.x * a.r + b.x * b.r) / (a.r + b.r);
  const my = (a.y * a.r + b.y * b.r) / (a.r + b.r);
  const nvx = (a.vx * 0.5 + b.vx * 0.5) * 0.55, nvy = (a.vy * 0.5 + b.vy * 0.5) * 0.55;
  SK.merges++;
  SK.combo = SK.comboT > 0 ? SK.combo + 1 : 1;
  SK.comboT = 1.6;
  SK.maxCombo = Math.max(SK.maxCombo, SK.combo);
  const mult = 1 + Math.min(1.0, (SK.combo - 1) * 0.2);

  if (tier >= MAX_TIER) {
    // 왕관 사자 2마리 합체 → 상자에서 사라짐 (수박 2개 포프 · 대량 보너스)
    const gain = Math.round(DOUBLE_LION_BONUS * mult);
    SK.score += gain;
    burstAt(mx, my, MAX_TIER); burstAt(mx, my, MAX_TIER);
    addRing(mx, my, '#fff3b0', 20, 260, 0.7, 8); addRing(mx, my, '#ffd45e', 10, 180, 0.5, 5);
    addText(mx, my - 28, '더블 라이온! +' + gain, '#ffe033', 30, 1.3);
    addText(mx, my + 14, SK.combo >= 2 ? '콤보 ×' + SK.combo + ' (' + mult.toFixed(1) + '배)' : 'LEGEND!', '#fff', 20, 1.1);
    addTrauma(0.85); SK.flash = 0.55; sfxBoom(); vibrate(46);
    for (let i = 0; i < 26; i++) spawnPart(mx, my, i % 2 ? '#fff3b0' : '#ffd45e', { speed: 360, life: 0.8, size: 6, star: true, up: 90 });
    finishIfGoal(); updateHud(true);
    return;
  }

  const nt = tier + 1; const T = TIERS[nt];
  const n = makeOrb(nt, mx, my, nvx, nvy);
  n.age = 0.5; // 새 구슬은 즉시 위험선 판정에 포함 (단, born 이후 0.4s 안정)
  n.popT = 0.24; n.sq = -0.14; n.sqV = 0.75;
  if (SK.mission && nt === SK.mission.tier) { SK.mission.got++; addText(mx, (my - 70 < 128 ? my + 74 : my - 70), '미션! ' + SK.mission.ko + ' ' + SK.mission.got + '/' + SK.mission.need, '#fff7a0', 22, 1.1); }
  // 상자 경계 보정
  n.x = clamp(n.x, IX0 + n.r, IX1 - n.r); n.y = Math.min(n.y, IFL - n.r);
  SK.orbs.push(n);
  SK.bestTier = Math.max(SK.bestTier, nt);

  const gain = Math.round(T.pts * mult);
  SK.score += gain;
  burstAt(mx, my, nt);
  addText(mx, my - 12, '+' + gain, '#fff7d0', 20 + Math.min(8, nt), 0.9);
  if (SK.combo >= 2) { addText(mx, my - 36, '×' + SK.combo + (SK.combo >= 3 ? ' CHAIN!' : ' COMBO!'), '#ffe033', SK.combo >= 3 ? 28 : 23, 1.0); }
  addTrauma(Math.min(0.55, 0.16 + nt * 0.035));
  SK.shakeT = Math.max(SK.shakeT, 0.12);
  sfxMerge(nt, SK.combo); vibrate(nt >= 5 ? 22 : 10);
  if (nt === 9) addText(mx, my - 58, '북극곰 탄생!', '#bfe4ff', 24, 1.0);
  if (nt === MAX_TIER) { addText(mx, my - 60, '왕관 사자 진화!!', '#ffe033', 28, 1.2); sfxBoom(); addTrauma(0.6); SK.flash = 0.35; vibrate(40); }
  finishIfGoal();
  updateHud(true);
}

/* ---------------- 종료 ---------------- */
function finishIfGoal(){
  if (SK.over || !SK.cfg) return false;
  if (SK.score >= SK.cfg.target || (SK.mission && SK.mission.got >= SK.mission.need)) { win(); return true; }
  return false;
}
function win(){
  if (SK.over) return;
  SK.over = true; SK.won = true;
  const cfg = SK.cfg; const st = SK.stage;
  const missionDone = !!(SK.mission && SK.mission.got >= SK.mission.need);
  const stars = (missionDone && SK.score >= cfg.star2) || SK.score >= cfg.star3 ? 3 : (missionDone || SK.score >= cfg.star2) ? 2 : 1;
  const coins = Math.round(30 + st * 8 + stars * 10 + Math.min(60, Math.floor(SK.score / 40)));
  const res = D.arcadeResult('suika', { win: true, stage: st, stars, coins, xp: 18 + st * 3, score: SK.score, maxCombo: SK.maxCombo });
  SK.result = res; W.arcade.lastResult = res;
  try { Sfx().pdWin && Sfx().pdWin(); } catch (e) {}
  addText(CW / 2, 250, 'STAGE CLEAR!', '#ffe033', 36, 1.4);
  for (let i = 0; i < 30; i++) spawnPart(CW / 2 + (Math.random() - 0.5) * 260, 220 + Math.random() * 160, i % 3 === 0 ? '#ffe033' : i % 3 === 1 ? '#ff8ad0' : '#63d8ff', { speed: 320, life: 1.0, size: 6, star: true, up: 120 });
  const runStage = st;
  SK._endT = setTimeout(() => {
    if (SK.active && SK.stage === runStage && typeof W.onArcadeEnd === 'function') { try { W.onArcadeEnd('suika', res); } catch (e) {} }
  }, 520);
  updateHud(true);
}
function lose(){
  if (SK.over) return;
  SK.over = true; SK.won = false;
  const st = SK.stage;
  const res = D.arcadeResult('suika', { win: false, stage: st, stars: 0, coins: Math.round(8 + st * 2), xp: 8 + st, score: SK.score, maxCombo: SK.maxCombo });
  res.bonus = SK.score >= SK.cfg.target * 0.8 ? '한 끗 차이! 다시 도전하면 충분해요' : null;
  SK.result = res; W.arcade.lastResult = res;
  addText(CW / 2, 250, 'GAME OVER', '#ff7a6a', 36, 1.4);
  addTrauma(0.8); sfxSteady();
  try { Sfx().defeat && Sfx().defeat(); } catch (e) {}
  const runStage = st;
  SK._endT = setTimeout(() => {
    if (SK.active && SK.stage === runStage && typeof W.onArcadeEnd === 'function') { try { W.onArcadeEnd('suika', res); } catch (e) {} }
  }, 560);
  updateHud(true);
}

/* ---------------- HUD (DOM) ---------------- */
function renderChain(){
  const el = $('#suikaChain'); if (!el) return;
  const html = TIERS.map((T, i) => '<span class="sk-node' + (i === MAX_TIER ? ' crown' : '') + '" title="' + T.ko + '"><img src="' + su14Url(T,i) + '" alt="' + T.ko + '"></span>').join('<i class="sk-arrow" aria-hidden="true"><svg class="v162-gl v162-gl-right" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 5.5L16 12l-6.5 6.5"/></svg></i>');
  if (el.getAttribute('data-h') !== html) { el.innerHTML = html; el.setAttribute('data-h', html); }
}
function setTxt(id, v){ const e = $(id); if (e && e.textContent !== String(v)) e.textContent = v; }
function updateHud(force){
  if (!SK.cfg) return;
  setTxt('#suikaStage', 'STAGE ' + SK.stage);
  const ms = $('#v101SuikaMission'); if (ms && SK.mission) { const mt = '🎯 ' + SK.mission.ko + ' ' + Math.min(SK.mission.need, SK.mission.got) + '/' + SK.mission.need + '마리!'; if (ms.textContent !== mt) ms.textContent = mt; ms.classList.toggle('done', SK.mission.got >= SK.mission.need); }
  setTxt('#suikaScore', SK.score);
  setTxt('#suikaGoal', '/ ' + SK.cfg.target);
  const fill = $('#suikaGoalFill'); if (fill) { const pct = clamp(SK.score / SK.cfg.target * 100, 0, 100); const w = pct.toFixed(1) + '%'; if (fill.style.width !== w) fill.style.width = w; fill.classList.toggle('near', pct >= 75); }
  const cb = $('#suikaCombo'); if (cb) { const on = SK.combo >= 2 && SK.comboT > 0 && !SK.over; cb.classList.toggle('on', on); setTxt('#suikaCombo', on ? '콤보 ×' + SK.combo : ''); }
  const st = $('#suikaStars'); if (st) { const s = SK.score >= SK.cfg.star3 ? 3 : SK.score >= SK.cfg.star2 ? 2 : SK.score >= SK.cfg.target ? 1 : 0; if (st.getAttribute('data-s') !== String(s)) { st.setAttribute('data-s', s); st.innerHTML = [0, 1, 2].map(i => '<i class="' + (i < s ? 'on' : '') + '">★</i>').join(''); } }
  const dt = $('#suikaDropInfo'); if (dt) setTxt('#suikaDropInfo', '낙하 ' + SK.drops);
}

/* ---------------- 프레임 업데이트 ---------------- */
W.updateSuika = function(dt){
  if (!SK.active) return;
  dt = clamp(dt || 0.016, 0, 0.05);
  bindCanvas(); ensureImgs();
  SK.t += dt; SK.time += dt;
  updateHud(false);
  // 히트스톱 (30~60ms)
  if (SK.hitstop > 0) { SK.hitstop = Math.max(0, SK.hitstop - dt); }
  else if (!SK.over) {
    if (SK.comboT > 0) { SK.comboT -= dt; if (SK.comboT <= 0) { SK.combo = 0; } }
    if (SK.dropCd > 0) SK.dropCd = Math.max(0, SK.dropCd - dt);
    // 고정 서브스텝 (최대 4)
    const sub = Math.max(1, Math.min(4, Math.ceil(dt / 0.0125)));
    const h = dt / sub;
    for (let s = 0; s < sub; s++) physicsStep(h);
    // 위험선 체류
    let breach = false;
    for (const o of SK.orbs) { if (o.age > 0.55 && o.y - o.r < DANGER_Y) { breach = true; break; } }
    if (breach) {
      SK.dangerT += dt;
      if (SK.dangerT > DANGER_RED && !SK.dangerWarned) { SK.dangerWarned = true; sfxSteady(); }
      if (SK.dangerT >= DANGER_LIMIT) lose();
    } else { SK.dangerT = 0; SK.dangerWarned = false; }
  }
  // 트라우마 감쇠 · 플래시
  SK.trauma = Math.max(0, (SK.trauma || 0) - dt * 1.8);
  SK.flash = Math.max(0, (SK.flash || 0) - dt * 2.6);
  SK.shakeT = Math.max(0, (SK.shakeT || 0) - dt);
  // 파티클 / 링 / 텍스트
  for (const p of SK.parts) {
    if (!p.active) continue;
    p.life -= dt; if (p.life <= 0) { p.active = false; continue; }
    const damp = Math.exp(-p.drag * dt); p.vx *= damp; p.vy = p.vy * damp + p.grav * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
  for (let i = SK.rings.length - 1; i >= 0; i--) { const r = SK.rings[i]; r.life -= dt; if (r.life <= 0) SK.rings.splice(i, 1); }
  for (let i = SK.texts.length - 1; i >= 0; i--) { const tx = SK.texts[i]; tx.life -= dt; tx.y -= 34 * dt; if (tx.life <= 0) SK.texts.splice(i, 1); }
  draw();
};

/* ---------------- 캔버스 동기화 ---------------- */
function syncCanvas(){
  const c = $('#suikaCanvas'); if (!c) { canvasEl = null; return; }
  canvasEl = c;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cw = Math.max(1, Math.round(c.clientWidth * dpr)), ch = Math.max(1, Math.round(c.clientHeight * dpr));
  if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; _dpr = dpr; }
  _cw = c.width; _ch = c.height;
  _scale = Math.min(_cw / CW, _ch / CH);
  _offX = (_cw - _scale * CW) / 2; _offY = (_ch - _scale * CH) / 2;
}
function makeBgPattern(){
  const pc = document.createElement('canvas'); pc.width = 28; pc.height = 28; const x = pc.getContext('2d');
  x.fillStyle = '#fff3dc'; x.fillRect(0, 0, 28, 28);
  x.fillStyle = 'rgba(214,160,90,.20)'; x.beginPath(); x.arc(14, 14, 2.2, 0, TAU); x.fill();
  x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.arc(7, 7, 1.4, 0, TAU); x.fill();
  bgPatCtx = pc;
}
function roundRect(ctx, x, y, w, h, r){
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

/* ---------------- 렌더 ---------------- */
function drawDropCloud(ctx, x, y, r, cd){
  const s = Math.max(0.8, Math.min(1.15, r / 26));
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // 집게 팔 (작은 claw)
  ctx.strokeStyle = '#b07a45'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-10, 6); ctx.quadraticCurveTo(-14, 16, -9, 22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, 6); ctx.quadraticCurveTo(14, 16, 9, 22); ctx.stroke();
  // 구름 몸통
  ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = '#b07a45'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-30, 4); ctx.bezierCurveTo(-40, -18, -14, -26, -4, -16); ctx.bezierCurveTo(2, -30, 30, -26, 26, -8); ctx.bezierCurveTo(42, -4, 38, 12, 26, 10); ctx.bezierCurveTo(20, 18, -20, 18, -30, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
  // 얼굴
  ctx.fillStyle = '#4A3321'; const blink = cd > 0.6 && cd < 0.8;
  if (blink) { ctx.lineWidth = 3; ctx.strokeStyle = '#4A3321'; ctx.beginPath(); ctx.moveTo(-12, -6); ctx.lineTo(-4, -6); ctx.moveTo(4, -6); ctx.lineTo(12, -6); ctx.stroke(); }
  else { ctx.beginPath(); ctx.arc(-8, -6, 3.2, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(8, -6, 3.2, 0, TAU); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,140,150,.55)'; ctx.beginPath(); ctx.arc(-16, 0, 3.4, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(16, 0, 3.4, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#4A3321'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(0, 1, 4, 0.15, Math.PI - 0.15); ctx.stroke();
  ctx.restore();
}
function drawOrb(ctx, o, tier, alpha){
  const T = TIERS[tier];
  const pop = o.popT > 0 ? 1 + 0.44 * Math.sin(Math.PI * (1 - o.popT / 0.24)) : 1;
  const sx = (1 - o.sq * 0.85) * pop, sy = (1 + o.sq * 0.85) * pop;
  const r = tier === (o.tier != null ? o.tier : -1) ? o.r : T.r;
  ctx.save(); ctx.translate(o.x, o.y); ctx.scale(sx, sy);
  if (alpha != null) ctx.globalAlpha = alpha;
  const artImg = SK.imgs[T.key];
  if (artImg && artImg.ready) {
    // v9.9: 전용 광택 오브 PNG (suika-0..10.png) — 베이스 원 없이 그대로 그려 입체감·광택을 살린다
    ctx.beginPath(); ctx.ellipse(0, T.r * 0.9, T.r * 0.7, T.r * 0.19, 0, 0, TAU); ctx.fillStyle = 'rgba(70,40,14,.16)'; ctx.fill();
    if(artImg.newArt){ctx.save();ctx.beginPath();ctx.arc(0,0,r,0,TAU);const fill=ctx.createRadialGradient(-r*.3,-r*.4,r*.12,0,0,r);fill.addColorStop(0,T.light);fill.addColorStop(1,T.dark);ctx.fillStyle=fill;ctx.fill();ctx.clip();const d=r*2.02;ctx.drawImage(artImg.el,-d/2,-d/2,d,d);ctx.restore();ctx.beginPath();ctx.arc(0,0,r-.4,0,TAU);ctx.strokeStyle='rgba(255,255,255,.44)';ctx.lineWidth=1;ctx.stroke();}
    else { const d2=T.r*2.18;ctx.drawImage(artImg.el,-d2/2,-d2/2,d2,d2); }
    if (tier === MAX_TIER) { const tw = 0.5 + 0.5 * Math.sin(SK.t * 6); ctx.strokeStyle = 'rgba(255,224,80,' + (0.45 + tw * 0.4).toFixed(2) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, T.r + 4 + tw * 2, 0, TAU); ctx.stroke(); }
    ctx.restore(); return;
  }
  // 구슬 베이스 (광택 있는 젤리)
  ctx.beginPath(); ctx.arc(0, 0, T.r, 0, TAU);
  const g = ctx.createRadialGradient(-T.r * 0.36, -T.r * 0.42, T.r * 0.08, 0, 0, T.r * 1.06);
  g.addColorStop(0, T.light); g.addColorStop(0.5, T.color); g.addColorStop(1, T.dark);
  ctx.fillStyle = g; ctx.fill();
  // 펫 포트레이트 (3D 스냅샷) — 원 안에 꽉 차게
  const img = SK.imgs[T.key];
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, T.r - 0.5, 0, TAU); ctx.clip();
  if (img && img.ready) { ctx.drawImage(img.el, -T.r * 0.88, -T.r * 0.92, T.r * 1.76, T.r * 1.76); }
  // 구면 음영 (아래쪽 어둡게 + 림 라이트)
  const sh = ctx.createRadialGradient(-T.r * 0.3, -T.r * 0.36, T.r * 0.35, 0, 0, T.r * 1.12);
  sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.68, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(62,32,10,.30)');
  ctx.fillStyle = sh; ctx.fillRect(-T.r, -T.r, T.r * 2, T.r * 2);
  // 유리 글로시 하이라이트
  ctx.beginPath(); ctx.ellipse(-T.r * 0.38, -T.r * 0.5, T.r * 0.36, T.r * 0.19, -0.55, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,.66)'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(T.r * 0.42, T.r * 0.46, T.r * 0.2, T.r * 0.09, -0.6, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,.26)'; ctx.fill();
  ctx.restore();
  // 테두리 링
  ctx.lineWidth = Math.max(2, T.r * 0.06); ctx.strokeStyle = 'rgba(70,42,20,.58)'; ctx.beginPath(); ctx.arc(0, 0, T.r, 0, TAU); ctx.stroke();
  ctx.lineWidth = Math.max(1.2, T.r * 0.032); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(0, 0, T.r - ctx.lineWidth * 0.5 - 1.5, -2.5, -1.05); ctx.stroke();
  if (tier === MAX_TIER) { // 왕관 사자 반짝임
    const tw = 0.5 + 0.5 * Math.sin(SK.t * 6);
    ctx.strokeStyle = 'rgba(255,224,80,' + (0.45 + tw * 0.4).toFixed(2) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, T.r + 4 + tw * 2, 0, TAU); ctx.stroke();
  }
  ctx.restore();
}

function draw(){
  const c = canvasEl; if (!c) return;
  ctx2: { const cc = c.getBoundingClientRect(); if (!cc.width || !cc.height) return; }
  syncIfNeeded(c);
  const ctx = c.getContext('2d');
  if (!ctx) return;
  // 배경 (전체 캔버스)
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (SK.bgImg && SK.bgImg.ready) {
    const bim = SK.bgImg.el; const ir = bim.naturalWidth / Math.max(1, bim.naturalHeight), cr = _cw / Math.max(1, _ch); let dw = _cw, dh = _ch;
    if (ir > cr) { dw = _ch * ir; } else { dh = _cw / ir; }
    ctx.drawImage(bim, (_cw - dw) / 2, (_ch - dh) / 2, dw, dh);
  } else { if (!bgPat) makeBgPattern(); bgPat = ctx.createPattern(bgPatCtx, 'repeat'); ctx.fillStyle = bgPat; ctx.fillRect(0, 0, _cw, _ch); }
  ctx.setTransform(_scale, 0, 0, _scale, _offX, _offY);
  // 화면 흔들림 (트라우마 제곱 · 최대 8px)
  const tr = (SK.trauma || 0) * (SK.trauma || 0);
  const shx = tr * 8 * Math.sin(SK.t * 61), shy = tr * 8 * Math.cos(SK.t * 53);
  ctx.save(); ctx.translate(shx, shy);

  /* ---- 상자 뒤판 (따뜻한 나무 프레임 + 유리) ---- */
  // 프레임 그림자
  ctx.save(); ctx.shadowColor = 'rgba(84,46,14,.38)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 10;
  roundRect(ctx, 8, 86, CW - 16, 500, 30);
  const wood = ctx.createLinearGradient(0, 86, 0, 586);
  wood.addColorStop(0, '#e0a565'); wood.addColorStop(0.45, '#c48246'); wood.addColorStop(1, '#96562a');
  ctx.fillStyle = wood; ctx.fill();
  ctx.restore();
  // 나무 결
  ctx.save(); roundRect(ctx, 8, 86, CW - 16, 500, 30); ctx.clip();
  ctx.strokeStyle = 'rgba(120,66,24,.22)'; ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) { const y = 96 + i * 72; ctx.beginPath(); ctx.moveTo(8, y); ctx.bezierCurveTo(120, y + 8, 290, y - 8, CW - 8, y + 3); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,228,186,.30)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(14, 104); ctx.bezierCurveTo(130, 96, 280, 112, CW - 14, 100); ctx.stroke();
  ctx.restore();
  // 안쪽 베벨
  roundRect(ctx, 22, 98, CW - 44, 476, 22); ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,232,196,.40)'; ctx.stroke();
  roundRect(ctx, 30, 102, CW - 60, 470, 18); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(74,40,12,.45)'; ctx.stroke();

  // 유리 내부
  ctx.save(); roundRect(ctx, IX0, ITOP, IX1 - IX0, IFL - ITOP, 14); ctx.clip();
  const inner = ctx.createLinearGradient(0, ITOP, 0, IFL);
  inner.addColorStop(0, 'rgba(255,253,248,0.94)'); inner.addColorStop(0.55, 'rgba(255,248,232,0.9)'); inner.addColorStop(1, 'rgba(255,238,200,0.92)');
  ctx.fillStyle = inner; ctx.fillRect(IX0, ITOP, IX1 - IX0, IFL - ITOP);
  // 내부 벽 판자 결
  ctx.strokeStyle = 'rgba(190,130,70,.16)'; ctx.lineWidth = 2;
  for (let i = 1; i < 6; i++) { const y = ITOP + i * 78; ctx.beginPath(); ctx.moveTo(IX0, y); ctx.lineTo(IX1, y); ctx.stroke(); }
  // 바닥 그림자
  const fl = ctx.createLinearGradient(0, IFL - 46, 0, IFL);
  fl.addColorStop(0, 'rgba(160,96,36,0)'); fl.addColorStop(1, 'rgba(160,96,36,.24)');
  ctx.fillStyle = fl; ctx.fillRect(IX0, IFL - 46, IX1 - IX0, 46);

  // 위험선 (점선)
  const dz = SK.dangerT || 0;
  const isRed = dz > DANGER_RED;
  ctx.save();
  ctx.setLineDash([9, 7]); ctx.lineDashOffset = -(SK.t * (isRed ? 46 : 12)) % 16;
  ctx.lineWidth = isRed ? 3.4 : 2.4;
  ctx.strokeStyle = isRed ? 'rgba(255,59,48,' + (0.75 + 0.25 * Math.sin(SK.t * 16)).toFixed(2) + ')' : 'rgba(224,90,58,.55)';
  if (isRed) { ctx.shadowColor = '#ff3b30'; ctx.shadowBlur = 10; }
  ctx.beginPath(); ctx.moveTo(IX0 + 6, DANGER_Y); ctx.lineTo(IX1 - 6, DANGER_Y); ctx.stroke();
  ctx.restore();
  if (isRed) {
    ctx.save(); ctx.font = '700 17px Jalnan, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
    ctx.lineWidth = 4; ctx.strokeStyle = '#fff3dc'; ctx.strokeText('위험!', IX1 - 10, DANGER_Y - 3); ctx.fillStyle = '#ff3b30'; ctx.fillText('위험!', IX1 - 10, DANGER_Y - 3);
    // 남은 시간 게이지
    const left = clamp(1 - dz / DANGER_LIMIT, 0, 1);
    ctx.fillStyle = 'rgba(255,59,48,.22)'; roundRect(ctx, IX1 - 96, DANGER_Y + 5, 86, 8, 4); ctx.fill();
    ctx.fillStyle = '#ff3b30'; roundRect(ctx, IX1 - 96, DANGER_Y + 5, 86 * left, 8, 4); ctx.fill();
    ctx.restore();
  }

  // 구슬들
  for (const o of SK.orbs) drawOrb(ctx, o, o.tier);

  // 유리 글로시 반사 (구슬 위 살짝)
  ctx.save();
  ctx.globalAlpha = 0.10; ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(IX0 + 26, ITOP); ctx.lineTo(IX0 + 76, ITOP); ctx.lineTo(IX0 + 12, IFL); ctx.lineTo(IX0 - 38, IFL); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(IX0 + 104, ITOP); ctx.lineTo(IX0 + 122, ITOP); ctx.lineTo(IX0 + 58, IFL); ctx.lineTo(IX0 + 40, IFL); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore(); // 유리 클립 끝

  // 유리 테두리 하이라이트 (프레임 안쪽)
  roundRect(ctx, IX0 - 1, ITOP - 1, IX1 - IX0 + 2, IFL - ITOP + 2, 14); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.stroke();

  /* ---- 현재 드롭 구슬 + 가이드 ---- */
  if (!SK.over && SK.current) {
    const T = TIERS[SK.current.tier];
    const bob = Math.sin(SK.t * 3.2) * 2.4;
    const ax = clamp(SK.aimX, IX0 + T.r + 3, IX1 - T.r - 3);
    // 가이드 점선
    ctx.save(); ctx.globalAlpha = 0.34; ctx.setLineDash([4, 8]); ctx.lineWidth = 2.5; ctx.strokeStyle = '#c48246';
    ctx.beginPath(); ctx.moveTo(ax, DROP_Y + T.r + 4 + bob); ctx.lineTo(ax, IFL - 8); ctx.stroke(); ctx.restore();
    // 착지 예상 마커
    ctx.save(); ctx.globalAlpha = 0.30; ctx.strokeStyle = '#c48246'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(ax, IFL - 5, T.r * 0.9, T.r * 0.24, 0, 0, TAU); ctx.stroke(); ctx.restore();
    // v10.1: 구름 집게 마스코트 (머리 위에서 현재 구슬을 살짝 잡고 있음)
    drawDropCloud(ctx, ax, DROP_Y + bob - T.r - 14, T.r, SK.dropCd > 0 ? clamp(SK.dropCd / DROP_CD, 0, 1) : 0);
    // 현재 구슬
    const cur = { x: ax, y: DROP_Y + bob, r: T.r, tier: SK.current.tier, sq: 0, popT: 0 };
    drawOrb(ctx, cur, SK.current.tier);
    // 드롭 쿨다운 링
    if (SK.dropCd > 0) {
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(ax, DROP_Y + bob, T.r + 6, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - SK.dropCd / DROP_CD)); ctx.stroke(); ctx.restore();
    }
    // 다음 구슬 버블 (미리보기)
    const nx = 386, ny = 46, nr = 27;
    ctx.save();
    ctx.shadowColor = 'rgba(84,46,14,.35)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
    ctx.beginPath(); ctx.arc(nx, ny, nr, 0, TAU); ctx.fillStyle = '#fffaf0'; ctx.fill();
    ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.arc(nx, ny, nr - 3, 0, TAU); ctx.clip();
    const nT = TIERS[SK.next.tier]; const nimg = SK.imgs[nT.key];
    ctx.fillStyle = nT.light; ctx.fillRect(nx - nr, ny - nr, nr * 2, nr * 2);
    if (nimg && nimg.ready) ctx.drawImage(nimg.el, nx - nr * 0.86, ny - nr * 0.9, nr * 1.72, nr * 1.72);
    ctx.restore();
    ctx.lineWidth = 3.4; ctx.strokeStyle = '#c48246'; ctx.beginPath(); ctx.arc(nx, ny, nr, 0, TAU); ctx.stroke();
    ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(nx, ny, nr - 2.4, -2.4, -1.1); ctx.stroke();
    ctx.save(); ctx.font = '700 14px Jalnan, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = '#fff3dc'; ctx.strokeText('다음', nx, 11); ctx.fillStyle = '#8a5222'; ctx.fillText('다음', nx, 11);
    ctx.restore();
  }

  /* ---- 합체 VFX: 가산 버스트 + 링 + 플로팅 텍스트 ---- */
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const p of SK.parts) {
    if (!p.active) continue;
    const u = p.life / p.max; const a = Math.max(0, Math.min(1, u * 1.4));
    ctx.globalAlpha = a; ctx.fillStyle = p.color;
    if (p.star) {
      const s = p.size * (0.7 + u * 0.8); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate((1 - u) * 3);
      ctx.beginPath(); for (let k = 0; k < 4; k++) { const ang = k * Math.PI / 2; const rr = k % 2 === 0 ? s * 1.8 : s * 0.62; ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); ctx.lineTo(Math.cos(ang + Math.PI / 4) * s * 0.5, Math.sin(ang + Math.PI / 4) * s * 0.5); } ctx.closePath(); ctx.fill(); ctx.restore();
    } else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.5 + u * 0.6), 0, TAU); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
  for (const r of SK.rings) {
    const u = 1 - r.life / r.max; const rad = r.r0 + (r.r1 - r.r0) * (1 - (1 - u) * (1 - u));
    ctx.globalAlpha = Math.max(0, 1 - u); ctx.strokeStyle = r.color; ctx.lineWidth = Math.max(1, r.width * (1 - u * 0.6));
    ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, TAU); ctx.stroke();
  }
  ctx.restore();

  // 플로팅 스코어 텍스트
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const t of SK.texts) {
    const u = t.life / t.max; const a = Math.max(0, Math.min(1, u * 2.2)); const pop = 1 + 0.25 * Math.max(0, 1 - (1 - u) * 6);
    ctx.globalAlpha = a; ctx.font = '800 ' + Math.round(t.size * pop) + 'px Jalnan, sans-serif';
    ctx.lineWidth = Math.max(4, t.size * 0.24); ctx.strokeStyle = '#3a1f0c'; ctx.lineJoin = 'round'; ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.color; ctx.fillText(t.text, t.x, t.y);
  }
  ctx.restore();

  ctx.restore(); // 화면 흔들림 끝

  // 붉은 플래시 (위험/라이온)
  if (SK.flash > 0.01) {
    ctx.save(); ctx.globalAlpha = Math.min(0.45, SK.flash); ctx.fillStyle = '#ff5a3c'; ctx.fillRect(0, 0, CW, CH); ctx.restore();
  }
}

function syncIfNeeded(c){
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cw = Math.max(1, Math.round(c.clientWidth * dpr)), ch = Math.max(1, Math.round(c.clientHeight * dpr));
  if (c.width !== cw || c.height !== ch || _cw !== cw || _ch !== ch) {
    c.width = cw; c.height = ch; _dpr = dpr; _cw = cw; _ch = ch;
    _scale = Math.min(_cw / CW, _ch / CH); _offX = (_cw - _scale * CW) / 2; _offY = (_ch - _scale * CH) / 2;
  }
}

/* ---------------- 검증용 상태 · 디버그 ---------------- */
W.suikaHud = function(){
  if (!SK.active && !SK.cfg) return null;
  return { stage: SK.stage, score: SK.score, target: SK.cfg ? SK.cfg.target : 0, combo: SK.combo, maxCombo: SK.maxCombo, drops: SK.drops, merges: SK.merges, over: SK.over, won: SK.won, dangerT: +(SK.dangerT || 0).toFixed(2) };
};
W.suikaState = function(){
  return {
    active: !!SK.active, stage: SK.stage, target: SK.cfg ? SK.cfg.target : 0, star2: SK.cfg ? SK.cfg.star2 : 0, star3: SK.cfg ? SK.cfg.star3 : 0,
    score: SK.score, combo: SK.combo, maxCombo: SK.maxCombo, drops: SK.drops, merges: SK.merges, bestTier: SK.bestTier,
    over: !!SK.over, won: !!SK.won, dangerT: +(SK.dangerT || 0).toFixed(2), dropCd: +(SK.dropCd || 0).toFixed(2),
    current: SK.current ? SK.current.tier : -1, next: SK.next ? SK.next.tier : -1, aimX: Math.round(SK.aimX),
    orbs: SK.orbs.map(o => ({ tier: o.tier, x: Math.round(o.x), y: Math.round(o.y), r: o.r, vx: Math.round(o.vx), vy: Math.round(o.vy), age: +o.age.toFixed(2) })),
    mission: SK.mission ? { tier: SK.mission.tier, ko: SK.mission.ko, need: SK.mission.need, got: SK.mission.got } : null, box: { ix0: IX0, ix1: IX1 },
    result: SK.result || null, time: +(SK.time || 0).toFixed(1),
    canvas: canvasEl ? { w: canvasEl.width, h: canvasEl.height, cw: canvasEl.clientWidth, ch: canvasEl.clientHeight } : null
  };
};
W.suikaDebug = {
  spawn(tier, x, y, vx, vy){ if (!SK.active) return null; const o = makeOrb(clamp(tier, 0, MAX_TIER), x, y, vx || 0, vy || 0); o.age = 1.0; SK.orbs.push(o); return SK.orbs.length - 1; },
  clear(){ SK.orbs = []; return 0; },
  setScore(v){ SK.score = Math.max(0, v || 0); finishIfGoal(); updateHud(true); return SK.score; },
  setAim(x){ SK.aimX = clampAimX(x); return SK.aimX; },
  forceDropCd(v){ SK.dropCd = v || 0; return SK.dropCd; },
  lastOrb(){ const o = SK.orbs[SK.orbs.length - 1]; return o ? { tier: o.tier, x: o.x, y: o.y, r: o.r } : null; }
};

})(window.CPL);
