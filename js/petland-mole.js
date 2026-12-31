/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.5 — 오락실 신작 「펫 두더지 팡!」 (Whac-A-Mole fever arcade standard)
   3×3 / 3×4 3D 두더지 굴 · 텔레그래프 흔들림 · 해골/황금 팡팡 펫/폭탄 해골 · 망치 강타 VFX · 피버 콤보 바(×2/×3) · 30단계 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const $ = (s) => document.querySelector(s);
const Sfx = () => window.GameAudio || {};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const FEVER_FULL = 16;         // 참고: bobob — 노멀 1칸, 황금 3칸(여기선 2칸), 16~20칸이면 피버
const FEVER_TIME = 6;          // 피버 6초 (점수 ×2 · 폭탄 등장 중단)
const HEARTS = 3;
const BASE_PTS = { skel: 10, gold: 30, bomb: 0 };
const GOLD_KEYS = ['chick', 'bee', 'cat', 'dog', 'bunny', 'fox', 'panda', 'koala', 'penguin', 'hamster'];

/* ---------------- 상태 ---------------- */
const ML = W.arcade.ml = W.arcade.ml || { active: false };
ML.holes = []; ML.fx = null;
let _boardBound = null;

function vibrate(ms){ try { if (D.game.settings.vibration !== false && navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }
function fmt(sec){ sec = Math.max(0, sec); const m = Math.floor(sec / 60), s = Math.floor(sec % 60); return m + ':' + String(s).padStart(2, '0'); }
function petPortrait(){ const keys = GOLD_KEYS.filter(k => D.PETS && D.PETS[k]); const k = keys[(Math.random() * keys.length) | 0] || 'chick'; return W.portrait ? W.portrait(k) : ''; }
/* v9.9 (#42026): 두더지 팡! 코믹 아트 팩 — mole-hole / mole-skel / mole-skel-hit / mole-gold-pet / mole-bomb / mole-mallet (220px PNG) */
const MGQ = (function(){ try { const b = (D.V96 && D.V96.MG_BASE) || ''; const q = b.indexOf('?'); return q >= 0 ? b.slice(q) : '?v=37'; } catch (e) { return '?v=37'; } })();
const MG = (n) => 'assets/minigames/' + n + MGQ;
const HIT_WORDS = ['아야!', '으악!', '으앙~', '헤헤!', '따끔!'];

/* ---------------- SVG 크리처 ---------------- */
const SVG_SKEL = '<svg viewBox="0 0 80 92" aria-hidden="true">' +
  '<ellipse cx="40" cy="86" rx="24" ry="5" fill="rgba(0,0,0,.22)"/>' +
  '<path d="M18 44c0-16 10-28 22-28s22 12 22 28c0 9-3 15-8 19v8c0 4-4 7-9 7H35c-5 0-9-3-9-7v-8c-5-4-8-10-8-19z" fill="#f4eedd" stroke="#3a2a1c" stroke-width="3.4" stroke-linejoin="round"/>' +
  '<path d="M24 34l12 2-12 5zM56 34l-12 2 12 5z" fill="#3a2a1c"/>' +
  '<circle cx="31" cy="46" r="6.2" fill="#2a1c12"/><circle cx="49" cy="46" r="6.2" fill="#2a1c12"/>' +
  '<circle cx="32.6" cy="44.2" r="1.8" fill="#ffd45e"/><circle cx="50.6" cy="44.2" r="1.8" fill="#ffd45e"/>' +
  '<path d="M34 61h12M40 57v7M31 70l4 4 5-4 5 4 4-4" fill="none" stroke="#3a2a1c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<path d="M20 20c4-6 10-9 20-9s16 3 20 9" fill="none" stroke="#c98a3a" stroke-width="5" stroke-linecap="round"/>' +
  '</svg>';
const SVG_BOMB = '<svg viewBox="0 0 80 92" aria-hidden="true">' +
  '<ellipse cx="40" cy="86" rx="24" ry="5" fill="rgba(0,0,0,.22)"/>' +
  '<path d="M20 42c0-15 9-26 20-26s20 11 20 26c0 11-5 18-11 22H31c-6-4-11-11-11-22z" fill="#3a2f4a" stroke="#160f20" stroke-width="3.4" stroke-linejoin="round"/>' +
  '<path d="M28 34l11 3-11 4zM52 34l-11 3 11 4z" fill="#ff5a3c"/>' +
  '<circle cx="31" cy="46" r="5.6" fill="#160f20"/><circle cx="49" cy="46" r="5.6" fill="#160f20"/>' +
  '<circle cx="32.4" cy="45" r="2.1" fill="#ff5a3c"/><circle cx="50.4" cy="45" r="2.1" fill="#ff5a3c"/>' +
  '<path d="M32 66h16M35 66v5M40 66v6M45 66v5" fill="none" stroke="#c9b8e0" stroke-width="3" stroke-linecap="round"/>' +
  '<path d="M40 17c2-7 8-9 13-8" fill="none" stroke="#8a6a3a" stroke-width="4" stroke-linecap="round"/>' +
  '<circle cx="55" cy="9" r="5" fill="#ffe033" stroke="#ff5a3c" stroke-width="2.4"/><circle cx="55" cy="9" r="9" fill="rgba(255,200,60,.35)"/>' +
  '</svg>';
const SVG_MALLET = '<svg viewBox="0 0 64 64" aria-hidden="true"><g transform="rotate(-32 32 32)"><rect x="12" y="6" width="32" height="20" rx="6" fill="#d79a5b" stroke="#3a2210" stroke-width="3.4"/><rect x="12" y="6" width="32" height="7" rx="3" fill="#f0c08a"/><rect x="42" y="11" width="8" height="12" rx="2.5" fill="#ffd45e" stroke="#3a2210" stroke-width="3"/><rect x="25" y="25" width="7" height="34" rx="3.2" fill="#b9773c" stroke="#3a2210" stroke-width="3.2"/></g></svg>';
const SVG_STAR = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 3l5.6 13.4L44 18l-11 9.6L36.4 43 24 35.4 11.6 43 15 27.6 4 18l14.4-1.6z" fill="#ffe033" stroke="#3a2210" stroke-width="3" stroke-linejoin="round"/></svg>';

/* ---------------- 보드 빌드 ---------------- */
function buildBoard(){
  const board = $('#moleBoard'); if (!board) return;
  if (_boardBound === board && ML.boardStage === ML.stage) return;
  _boardBound = board; ML.boardStage = ML.stage;
  const cfg = ML.cfg; board.style.setProperty('--cols', cfg.cols || 3);
  board.className = 'mk-board' + (cfg.holes === 12 ? ' n12' : ' n9');
  let html = '';
  for (let i = 0; i < cfg.holes; i++) {
    html += '<button type="button" class="mole-hole" data-hole="' + i + '" aria-label="두더지 굴 ' + (i + 1) + '">' +
      '<img class="mole-burrow" src="' + MG('mole-hole.png') + '" alt="" draggable="false">' +
      '<span class="mole-window">' +
        '<span class="mole-crit skel"><img class="mk-skel-img" src="' + MG('mole-skel.png') + '" alt="" draggable="false"><img class="mk-bonk-img" src="' + MG('mole-skel-hit.png') + '" alt="" draggable="false"></span>' +
        '<span class="mole-crit bomb"><img src="' + MG('mole-bomb.png') + '" alt="" draggable="false"></span>' +
      '</span>' +
      '<img class="mole-lipimg" src="' + MG('mole-hole.png') + '" alt="" draggable="false">' +
      '<span class="mole-crumb c1"></span><span class="mole-crumb c2"></span><span class="mole-crumb c3"></span>' +
      '</button>';
  }
  board.innerHTML = html;
  ML.holeEls = Array.from(board.querySelectorAll('.mole-hole'));
  ML.holeEls.forEach((el, i) => {
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); W.moleTap(i); });
  });
  if (!ML.fx) { ML.fx = $('#moleFx'); }
}
function setHoleClass(i, cls, type){
  const el = ML.holeEls && ML.holeEls[i]; if (!el) return;
  el.classList.remove('tele', 'up', 'down', 'type-skel', 'type-gold', 'type-bomb', 'bonked');
  if (cls) el.classList.add(cls);
  if (type) el.classList.add('type-' + type);
  if (type === 'gold') {
    const w = el.querySelector('.mole-window');
    if (w && !w.querySelector('.mole-crit.gold')) {
      const g = document.createElement('span'); g.className = 'mole-crit gold';
      g.innerHTML = '<img src="' + MG('mole-gold-pet.png') + '" alt="황금 팡팡 펫" draggable="false"><i class="gold-ring"></i>';
      w.appendChild(g);
    }
  }
}

/* ---------------- VFX ---------------- */
/* v9.9: 코믹 피격 반응 — 말풍선(아야!/으악!/으앙~/헤헤!/따끔!) + FX.boom 퍼프 + 별 */
function comicHit(i, kind){
  const fx = ML.fx; const c = holeCenter(i); if (!fx || !c) return;
  const b = document.createElement('span'); b.className = 'mk-say ' + (kind || 'hit'); b.textContent = HIT_WORDS[(Math.random() * HIT_WORDS.length) | 0];
  b.style.left = c.x + 'px'; b.style.top = (c.y - c.h * 0.30) + 'px'; fx.appendChild(b);
  setTimeout(() => { try { b.remove(); } catch (e) {} }, 820);
  try { const FXb = D.FX || window.FX; const fr = fx.getBoundingClientRect(); if (FXb && FXb.boom) FXb.boom({ x: fr.left + c.x, y: fr.top + c.y - 8, intensity: kind === 'gold' ? 1.3 : kind === 'bomb' ? 0.9 : 1.05, color: kind === 'gold' ? '#FFD75E' : '#FFF3C4', kind: 'star', sound: false, haptic: false, shake: false, spread: 0.7 }); } catch (e) {}
  /* v10.1(36478): 밝은 충격파 링 + 별 버스트 + Jalnan 아야!/+점수 팝 */
  try {
    const ring = document.createElement('i'); ring.className = 'mk-ring ' + (kind || 'hit'); ring.style.left = c.x + 'px'; ring.style.top = c.y + 'px'; fx.appendChild(ring); setTimeout(() => { try { ring.remove(); } catch (e) {} }, 420);
    for (let k = 0; k < 6; k++) { const st = document.createElement('i'); st.className = 'mk-star' + (kind === 'gold' ? ' gold' : ''); st.style.left = (c.x + (Math.random() - 0.5) * 30) + 'px'; st.style.top = (c.y + 6) + 'px'; st.style.setProperty('--dx', ((Math.random() - 0.5) * 90).toFixed(0) + 'px'); st.style.setProperty('--dy', (-30 - Math.random() * 60).toFixed(0) + 'px'); fx.appendChild(st); setTimeout(() => { try { st.remove(); } catch (e) {} }, 520); }
  } catch (e) {}
}
/* v10.8(#45692): 빈 굴 헛스윙 — 먼지 퍼프 + '헛!' 팝 + boing */
function fxWhiff(i){
  const fx = ML.fx; const c = holeCenter(i); if (!fx || !c) return;
  ML.whiffs = (ML.whiffs || 0) + 1;
  try {
    const w = document.createElement('span'); w.className = 'mk-pop scare'; w.textContent = '헛!'; w.style.left = c.x + 'px'; w.style.top = (c.y - 10) + 'px'; fx.appendChild(w); setTimeout(() => { try { w.remove(); } catch (e) {} }, 640);
    const d = document.createElement('i'); d.className = 'mk-dust'; d.style.left = c.x + 'px'; d.style.top = (c.y + 10) + 'px'; fx.appendChild(d); setTimeout(() => { try { d.remove(); } catch (e) {} }, 440);
  } catch (e) {}
  try { Sfx().moleWhiff && Sfx().moleWhiff(); } catch (e) {}
  try { ML.holeEls && ML.holeEls[i] && ML.holeEls[i].classList.add('whiff'); setTimeout(() => { try { ML.holeEls[i].classList.remove('whiff'); } catch (e) {} }, 200); } catch (e) {}
}
function holeCenter(i){
  const el = ML.holeEls && ML.holeEls[i]; const fx = ML.fx; if (!el || !fx) return null;
  const b = el.getBoundingClientRect(), f = fx.getBoundingClientRect();
  return { x: b.left - f.left + b.width / 2, y: b.top - f.top + b.height * 0.42, w: b.width, h: b.height };
}
function fxBurst(i, kind, pts){
  const fx = ML.fx; const c = holeCenter(i); if (!fx || !c) return;
  // 망치 강타 (v10.1: 104px 스냅 스윙)
  let m = fx.querySelector('.mk-mallet'); if (!m) { m = document.createElement('div'); m.className = 'mk-mallet'; fx.appendChild(m); }
  m.style.left = c.x + 'px'; m.style.top = c.y + 'px'; m.innerHTML = '<img class="mk-mallet-img" src="' + MG('mole-mallet.png') + '" alt="" draggable="false">';
  m.classList.remove('swing'); void m.offsetWidth; m.classList.add('swing');
  // 별 충격
  const b = document.createElement('i'); b.className = 'mk-burst ' + kind;
  b.style.left = c.x + 'px'; b.style.top = c.y + 'px'; b.innerHTML = SVG_STAR;
  fx.appendChild(b); setTimeout(() => { try { b.remove(); } catch (e) {} }, 460);
  // 점수 팝
  if (pts != null) {
    const p = document.createElement('span'); p.className = 'mk-pop ' + kind; p.textContent = pts;
    p.style.left = c.x + 'px'; p.style.top = (c.y - 18) + 'px'; fx.appendChild(p);
    setTimeout(() => { try { p.remove(); } catch (e) {} }, 760);
  }
}
function fxBanner(text, cls){
  const fx = ML.fx; if (!fx) return;
  const old = fx.querySelector('.mk-banner'); if (old) try { old.remove(); } catch (e) {}
  const b = document.createElement('div'); b.className = 'mk-banner ' + (cls || ''); b.textContent = text; fx.appendChild(b);
  setTimeout(() => { try { b.remove(); } catch (e) {} }, 780);
}
function fxFlash(kind){
  const fx = ML.fx; if (!fx) return;
  const f = document.createElement('i'); f.className = 'mk-flash ' + kind; fx.appendChild(f);
  setTimeout(() => { try { f.remove(); } catch (e) {} }, 260);
}

/* ---------------- 시작 / 정지 ---------------- */
W.startMole = function(stage){
  stage = clamp(Math.round(stage || 1), 1, 30);
  const cfg = D.moleStage(stage);
  ML.active = true; ML.stage = stage; ML.cfg = cfg;
  ML.score = 0; ML.target = cfg.target; ML.time = 0; ML.duration = cfg.duration;
  ML.hearts = HEARTS; ML.combo = 0; ML.maxCombo = 0; ML.fever = 0; ML.feverT = 0;
  ML.hits = 0; ML.misses = 0; ML.bombs = 0; ML.over = false; ML.won = false; ML.result = null;
  ML.spawnT = 0.22; ML.shake = 0; ML.hitstop = 0; ML.perfects = 0; ML.feverCount = 0;
  ML.holes = [];
  for (let i = 0; i < cfg.holes; i++) ML.holes.push({ state: 'idle', type: null, t: 0, upDur: 0, hit: false });
  ML.fx = $('#moleFx');
  if (ML.fx) { ML.fx.innerHTML = ''; }
  buildBoard();
  ML.holeEls && ML.holeEls.forEach((el) => { el.classList.remove('tele', 'up', 'down', 'type-skel', 'type-gold', 'type-bomb', 'bonked'); });
  const st = $('#moleStageWrap'); if (st) st.classList.remove('fever', 'shake');
  updateHud(true);
  try { Sfx().annStart && Sfx().annStart(); } catch (e) {}
  return { ok: true, stage, target: cfg.target, holes: cfg.holes, duration: cfg.duration };
};
W.stopMole = function(){
  ML.active = false;
  if (ML.fx) ML.fx.innerHTML = '';
  const st = $('#moleStageWrap'); if (st) st.classList.remove('fever', 'shake');
  ML.holeEls && ML.holeEls.forEach((el) => el.classList.remove('tele', 'up', 'down', 'type-skel', 'type-gold', 'type-bomb', 'bonked'));
};
W.moleUiSync = function(){ buildBoard(); updateHud(true); };

/* ---------------- 입력 (탭) ---------------- */
W.moleTap = function(i){
  if (!ML.active || ML.over) return { ok: false };
  const h = ML.holes[i]; if (!h) return { ok: false };
  if (h.state === 'tele') {
    // 아직 올라오기 전에 치면 겁먹고 도망 → 콤보 초기화 (해는 없음)
    h.state = 'down'; h.t = 0; h.hit = true; resetCombo();
    setHoleClass(i, 'down', h.type);
    fxBurst(i, 'scare', null);
    try { Sfx().moleScare && Sfx().moleScare(); } catch (e) {}
    updateHud(true);
    return { ok: true, result: 'scare', combo: ML.combo };
  }
  if (h.state !== 'up' || h.hit) {
    /* v10.8(#45692): 빈 굴 헛스윙 피드백 — 헛! + 먼지 퍼프 + boing (연타 중 과다 재생 방지 0.16s) */
    const now = performance.now(); if (!h._whiffAt || now - h._whiffAt > 160) { h._whiffAt = now; fxWhiff(i); }
    return { ok: false, result: 'empty', whiff: true };
  }
  h.hit = true;
  const reaction = h.t;
  if (h.type === 'bomb') {
    ML.hearts = Math.max(0, ML.hearts - 1); ML.bombs++;
    ML.score = Math.max(0, ML.score - 20);
    resetCombo(); ML.fever = 0; ML.feverT = 0;
    const st = $('#moleStageWrap'); if (st) { st.classList.remove('fever'); }
    h.state = 'down'; h.t = 0; setHoleClass(i, 'down', 'bomb'); ML.holeEls[i].classList.add('bonked');
    fxBurst(i, 'bomb', -20); comicHit(i, 'bomb'); fxFlash('bad'); fxBanner('폭탄! 콤보 리셋', 'bad');
    ML.shake = 0.4; ML.hitstop = 0.06;
    try { Sfx().moleBomb && Sfx().moleBomb(); } catch (e) {}
    vibrate(46);
    updateHud(true);
    if (ML.hearts <= 0) { finish(false, 'heart'); }
    return { ok: true, result: 'bomb', hearts: ML.hearts, score: ML.score };
  }
  // 해골 / 황금 팡팡 펫
  ML.combo++; ML.maxCombo = Math.max(ML.maxCombo, ML.combo);
  const mult = ML.combo >= 10 ? 3 : ML.combo >= 5 ? 2 : 1;
  let pts = BASE_PTS[h.type] * mult * (ML.feverT > 0 ? 2 : 1);
  if (h.type === 'gold' && reaction < 0.22) { pts += 5; ML.perfects++; }
  if (reaction < 0.14) { pts += 5; ML.perfects++; }
  ML.score += pts; ML.hits++;
  if (h.type === 'gold') { ML.fever = Math.min(FEVER_FULL, ML.fever + 2); } else if (ML.feverT <= 0) ML.fever = Math.min(FEVER_FULL, ML.fever + 1);
  if (ML.fever >= FEVER_FULL && ML.feverT <= 0) {
    ML.feverT = FEVER_TIME; ML.fever = 0; ML.feverCount++;
    fxBanner('FEVER!! ×2 점수!', 'fever'); fxFlash('gold');
    const st = $('#moleStageWrap'); if (st) st.classList.add('fever');
    try { Sfx().moleFever && Sfx().moleFever(); } catch (e) {}
    vibrate(26);
  }
  h.state = 'down'; h.t = 0; setHoleClass(i, 'down', h.type); ML.holeEls[i].classList.add('bonked');
  if (ML.combo === 5) fxBanner('콤보 ×2!', 'good');
  if (ML.combo === 10) fxBanner('콤보 ×3!', 'hot');
  const burn = ML.combo >= 10 ? 'hot' : h.type === 'gold' ? 'gold' : '';
  fxBurst(i, burn || 'hit', '+' + pts);
  comicHit(i, h.type === 'gold' ? 'gold' : (burn === 'hot' ? 'hot' : 'hit'));
  ML.hitstop = 0.03;
  try { Sfx().moleBonk && Sfx().moleBonk(h.type === 'gold', ML.combo); } catch (e) {}
  if (ML.combo >= 2) { try { const A = window.GameAudio || {}; if (A.gemChime) A.gemChime(ML.combo); else if (A.coin) A.coin(); } catch (e) {} } /* v10.1: 콤보 상승 차임 */
  vibrate(h.type === 'gold' ? 20 : 10);
  updateHud(true);
  if (ML.score >= ML.target) finish(true, 'goal');
  return { ok: true, result: h.type, pts, combo: ML.combo, mult, score: ML.score };
};
function resetCombo(){ if (ML.combo >= 5) fxBanner('콤보 끊김!', 'bad'); ML.combo = 0; }

/* ---------------- 종료 ---------------- */
function finish(won, why){
  if (ML.over) return;
  ML.over = true; ML.won = !!won;
  const st = ML.stage; const cfg = ML.cfg;
  let stars = 0;
  if (won) stars = ML.score >= cfg.star3 ? 3 : ML.score >= cfg.star2 ? 2 : 1;
  const coins = won ? Math.round(30 + st * 8 + stars * 10 + Math.min(60, Math.floor(ML.score / 50))) : Math.round(8 + st * 2);
  const res = D.arcadeResult('mole', { win: !!won, stage: st, stars: won ? stars : 0, coins, xp: won ? 18 + st * 3 : 8 + st, score: ML.score, maxCombo: ML.maxCombo });
  if (!won && why === 'time' && ML.score >= cfg.target * 0.8) res.bonus = '한 끗 차이! 다시 도전하면 충분해요';
  ML.result = res; W.arcade.lastResult = res;
  ML.holes.forEach((h, i) => { if (h.state === 'up' || h.state === 'tele') { h.state = 'idle'; setHoleClass(i, null, null); } });
  if (won) {
    fxBanner('STAGE CLEAR!', 'good');
    try { Sfx().pdWin && Sfx().pdWin(); } catch (e) {}
  } else {
    fxBanner('GAME OVER', 'bad'); fxFlash('bad');
    try { Sfx().defeat && Sfx().defeat(); } catch (e) {}
  }
  updateHud(true);
  ML._endT = setTimeout(() => {
    if (ML.active && ML.stage === st && !ML._ended) { ML._ended = true; if (typeof W.onArcadeEnd === 'function') { try { W.onArcadeEnd('mole', res); } catch (e) {} } }
  }, won ? 480 : 560);
}
W.moleDebug = {
  timeLeft(sec){ if (ML.active) ML.time = Math.max(0, ML.duration - (sec == null ? 1 : sec)); return ML.time; },
  forceSpawn(i, type){ const cfg = ML.cfg; if (!ML.active || ML.over) return null; const h = ML.holes[i]; if (!h) return null; h.type = type || 'skel'; h.state = 'up'; h.t = 0; h.hit = false; h.upDur = 99; h.teleT = 0; setHoleClass(i, 'up', h.type); return { i, type: h.type }; },
  setHearts(n){ ML.hearts = clamp(n | 0, 0, HEARTS); updateHud(true); return ML.hearts; },
  forceFever(v){ ML.fever = v == null ? FEVER_FULL : v; return ML.fever; },
  state(){ return { active: !!ML.active, stage: ML.stage || 0, score: ML.score || 0, target: ML.target || 0, time: +(ML.time || 0).toFixed(1), duration: ML.duration || 0, hearts: ML.hearts == null ? 3 : ML.hearts, combo: ML.combo || 0, maxCombo: ML.maxCombo || 0, fever: ML.fever || 0, feverT: +(ML.feverT || 0).toFixed(1), hits: ML.hits || 0, misses: ML.misses || 0, bombs: ML.bombs || 0, over: !!ML.over, won: !!ML.won, holes: (ML.holes || []).map(h => ({ state: h.state, type: h.type, t: +(h.t || 0).toFixed(2), hit: !!h.hit })), result: ML.result || null }; }
};

/* ---------------- HUD ---------------- */
function setTxt(id, v){ const e = $(id); if (e && e.textContent !== String(v)) e.textContent = v; }
function updateHud(force){
  if (!ML.cfg) return;
  setTxt('#moleStage', 'STAGE ' + ML.stage + (ML.cfg.holes === 12 ? ' · 3×4' : ' · 3×3'));
  setTxt('#moleScore', ML.score);
  setTxt('#moleGoal', '/ ' + ML.target);
  const left = Math.max(0, ML.duration - ML.time);
  setTxt('#moleTimer', fmt(left));
  const tf = $('#moleTimerFill'); if (tf) { const w = clamp(left / ML.duration * 100, 0, 100).toFixed(1) + '%'; if (tf.style.width !== w) tf.style.width = w; tf.classList.toggle('low', left <= 8); }
  const sf = $('#moleGoalFill'); if (sf) { const w = clamp(ML.score / Math.max(1, ML.target) * 100, 0, 100).toFixed(1) + '%'; if (sf.style.width !== w) sf.style.width = w; }
  // 하트
  const hs = $('#moleHearts'); if (hs) { const key = String(ML.hearts); if (hs.getAttribute('data-h') !== key) { hs.setAttribute('data-h', key); hs.innerHTML = [0, 1, 2].map(i => '<i class="' + (i < ML.hearts ? 'on' : '') + '">♥</i>').join(''); } }
  // 콤보 배지
  const cb = $('#moleCombo'); if (cb) { const on = ML.combo >= 2 && !ML.over; cb.classList.toggle('on', on); cb.classList.toggle('x2', ML.combo >= 5 && ML.combo < 10); cb.classList.toggle('x3', ML.combo >= 10); setTxt('#moleCombo', on ? '콤보 ×' + ML.combo + (ML.combo >= 10 ? '  ×3!' : ML.combo >= 5 ? '  ×2!' : '') : ''); }
  // 피버 게이지
  const ff = $('#moleFeverFill'); const fl = $('#moleFeverLabel');
  if (ff) { const pct = ML.feverT > 0 ? (ML.feverT / FEVER_TIME * 100) : (ML.fever / FEVER_FULL * 100); const w = clamp(pct, 0, 100).toFixed(1) + '%'; if (ff.style.width !== w) ff.style.width = w; }
  const fb = $('#moleFeverBar'); if (fb) { fb.classList.toggle('on', ML.feverT > 0); fb.classList.toggle('ready', ML.fever >= FEVER_FULL && ML.feverT <= 0); }
  if (fl) { const txt = ML.feverT > 0 ? 'FEVER ×2! ' + ML.feverT.toFixed(1) + '초' : (ML.fever >= FEVER_FULL ? 'FEVER 준비 완료!' : '피버 ' + ML.fever + ' / ' + FEVER_FULL); if (fl.textContent !== txt) fl.textContent = txt; }
}

/* ---------------- 업데이트 ---------------- */
function pickType(){
  const c = ML.cfg;
  if (ML.feverT > 0) return Math.random() < 0.22 ? 'gold' : 'skel';   // 피버 중엔 폭탄 등장 중단
  const r = Math.random();
  if (r < c.bombChance) return 'bomb';
  if (r < c.bombChance + c.goldChance) return 'gold';
  return 'skel';
}
W.updateMole = function(dt){
  if (!ML.active || !ML.cfg) return;
  dt = clamp(dt || 0.016, 0, 0.05);
  if (ML.over) { updateHud(false); return; }
  // 히트스톱 (30~60ms)
  if (ML.hitstop > 0) { ML.hitstop = Math.max(0, ML.hitstop - dt); return; }
  ML.time += dt;
  if (ML.feverT > 0) {
    ML.feverT = Math.max(0, ML.feverT - dt);
    if (ML.feverT <= 0) { const st = $('#moleStageWrap'); if (st) st.classList.remove('fever'); }
  }
  if (ML.shake > 0) { ML.shake = Math.max(0, ML.shake - dt); const st = $('#moleStageWrap'); if (st) st.classList.toggle('shake', ML.shake > 0.02); }
  const cfg = ML.cfg;
  // 스폰 스케줄
  ML.spawnT -= dt;
  if (ML.spawnT <= 0) {
    const activeN = ML.holes.filter(h => h.state === 'tele' || h.state === 'up').length;
    if (activeN < cfg.maxUp) {
      const idle = []; ML.holes.forEach((h, i) => { if (h.state === 'idle') idle.push(i); });
      if (idle.length) {
        const i = idle[(Math.random() * idle.length) | 0]; const h = ML.holes[i];
        h.type = pickType(); h.state = 'tele'; h.t = cfg.telegraph; h.teleT = cfg.telegraph; h.hit = false;
        setHoleClass(i, 'tele', h.type);
      }
    }
    ML.spawnT = cfg.spawnEvery * (ML.feverT > 0 ? 0.62 : 1) * (0.82 + Math.random() * 0.36);
  }
  // 굴 상태 머신
  for (let i = 0; i < ML.holes.length; i++) {
    const h = ML.holes[i];
    if (h.state === 'tele') {
      h.t -= dt;
      if (h.t <= 0) { h.state = 'up'; h.t = 0; h.upDur = cfg.upTime * (h.type === 'bomb' ? 1.35 : h.type === 'gold' ? 0.76 : 1); setHoleClass(i, 'up', h.type); }
      else if (h.teleT - h.t > 0.22 && ML.holeEls[i]) ML.holeEls[i].classList.add('tele2');
    } else if (h.state === 'up') {
      h.t += dt;
      if (h.t >= h.upDur) {
        // 안 쳤으면 도망 → 콤보 리셋 (해는 없음)
        if (!h.hit) { ML.misses++; if (h.type !== 'bomb') resetCombo(); }
        h.state = 'down'; h.t = 0; setHoleClass(i, 'down', h.type);
      }
    } else if (h.state === 'down') {
      /* v10.8: 피격 띠리리 모션(0.26s)이 끝날 때까지 유지 */
      h.t += dt; if (h.t >= 0.25) { h.state = 'idle'; h.type = null; setHoleClass(i, null, null); }
    }
  }
  // 시간 초과
  if (ML.time >= ML.duration) { finish(ML.score >= ML.target, 'time'); }
  updateHud(false);
};

W.moleHud = function(){
  if (!ML.active && !ML.cfg) return null;
  return { stage: ML.stage, score: ML.score, target: ML.target, time: +ML.time.toFixed(1), duration: ML.duration, hearts: ML.hearts, combo: ML.combo, maxCombo: ML.maxCombo, fever: ML.fever, feverT: +ML.feverT.toFixed(1), over: ML.over, won: ML.won };
};
W.moleState = function(){
  const s = W.moleDebug.state();
  return Object.assign(s, { active: !!ML.active, star2: ML.cfg ? ML.cfg.star2 : 0, star3: ML.cfg ? ML.cfg.star3 : 0, whiffs: ML.whiffs || 0, holes: (ML.holes || []).map((h, i) => ({ state: h.state, type: h.type, t: +(h.t || 0).toFixed(2), hit: !!h.hit })), holeRects: ML.holeEls && ML.active ? ML.holeEls.map(el => { const b = el.getBoundingClientRect(); return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2), w: Math.round(b.width) }; }) : [] });
};

document.addEventListener('click', (e) => {
  const t = e.target; if (!t || !t.closest) return;
  if (t.closest('#moleExit')) { try { Sfx().click && Sfx().click(); } catch (er) {} if (UI.arcade && UI.arcade.exitGameToField) UI.arcade.exitGameToField(); }
});

})(window.CPL);
