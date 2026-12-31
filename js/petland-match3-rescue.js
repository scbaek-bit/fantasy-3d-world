/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.6 — 스위트 팡팡! 「구출 스테이지」 (매 5스테이지)
   용암이 차오르기 전에! 로켓·폭탄·무지개 간식 버스트로 철창에 갇힌 펫 친구를 구출하라! */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const V96 = D.V96;
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const _m3Stage = D.match3Stage;
D.match3Stage = function(n){
  const s = _m3Stage(n);
  s.rescue = (n % 5 === 0);
  if (s.rescue) { s.rescueCages = 2 + (n >= 15 ? 1 : 0) + (n >= 25 ? 1 : 0); s.lavaStep = 15 + Math.min(8, Math.floor(n / 5) * 1.5); }
  return s;
};

let _timer = null;
function ensureUi(M3){
  const hud = $('#match3Hud'); if (!hud) return null;
  let panel = $('#m3Rescue');
  if (!panel) {
    panel = document.createElement('div'); panel.id = 'm3Rescue'; panel.className = 'm3-rescue';
    panel.innerHTML = '<div class="mr-lava"><span>🌋</span><div class="mr-lbar"><i></i></div><em>0%</em></div><div class="mr-cage"><span>🐾</span><b>구출 0/0</b></div><div class="mr-tip">특수 간식(로켓·폭탄·무지개) 버스트 or 철창 옆 매치로 구출!</div>';
    const fever = $('#m3FeverBar'); if (fever && fever.parentNode) fever.parentNode.insertBefore(panel, fever); else hud.appendChild(panel);
  }
  let lava = $('#m3LavaOverlay'); const wrap = $('.m3-wrap');
  if (!lava && wrap) { lava = document.createElement('div'); lava.id = 'm3LavaOverlay'; lava.className = 'm3-lava'; lava.innerHTML = '<i></i>'; wrap.appendChild(lava); }
  return panel;
}
function ensureCages(M3){
  const board = $('#m3Board'); if (!board || !M3.rescue) return;
  M3.rescue.cages.forEach((cg, i) => {
    const cell = board.children[cg.idx]; if (!cell) return;
    let el = cell.querySelector('.m3-cage'); if (!el) { el = document.createElement('div'); el.className = 'm3-cage'; el.innerHTML = '<span class="mc-icon">🐾</span><div class="mc-hp"><i></i><i></i><i></i></div>'; cell.appendChild(el); }
    el.classList.toggle('freed', !!cg.freed); el.setAttribute('data-cg', i);
    el.querySelectorAll('.mc-hp i').forEach((p, k) => p.classList.toggle('on', k < cg.hp));
  });
}
function syncUi(M3){
  const panel = $('#m3Rescue'); if (!panel || !M3.rescue) return;
  const R = M3.rescue; const pct = Math.round(clamp(R.lava / R.max, 0, 1) * 100);
  const bar = panel.querySelector('.mr-lbar i'); if (bar) bar.style.width = pct + '%';
  const em = panel.querySelector('.mr-lbar em'); if (em) em.textContent = pct + '%';
  const cb = panel.querySelector('.mr-cage b'); if (cb) cb.textContent = '구출 ' + R.freed + '/' + R.need;
  panel.classList.toggle('hot', pct >= 70); panel.classList.toggle('done', R.freed >= R.need);
  const lv = $('#m3LavaOverlay'); if (lv) { lv.style.setProperty('--lava', pct + '%'); lv.classList.toggle('hot', pct >= 70); lv.classList.toggle('done', R.freed >= R.need); }
  if (R.freed >= R.need) { const tip = panel.querySelector('.mr-tip'); if (tip) tip.textContent = '🎉 펫 구출 완료! 남은 목표 간식만 채우면 클리어!'; }
  ensureCages(M3);
}
function banner(text, cls){
  try {
    const fx = document.querySelector('.m3-wrap .m3-fx') || (function(){ const w = document.querySelector('.m3-wrap'); if (!w) return null; const f = document.createElement('div'); f.className = 'm3-fx'; w.appendChild(f); return f; })();
    if (!fx) return; const old = fx.querySelector('.m3-banner'); if (old) try { old.remove(); } catch (e) {}
    const el = document.createElement('div'); el.className = 'm3-banner ' + (cls || ''); el.textContent = text; fx.appendChild(el); setTimeout(() => { try { el.remove(); } catch (e) {} }, 1000);
  } catch (e) {}
}

W.m3RescueInit = function(M3, st){
  W.m3RescueClear();
  if (!st || !st.rescue) { M3.rescue = null; return; }
  const N = (M3.grid && Math.sqrt(M3.grid.length)) || 6;
  const need = st.rescueCages || 2;
  const picks = [[Math.floor(N / 2) - 1, Math.floor(N / 2) - 1], [Math.floor(N / 2), Math.floor(N / 2)], [Math.floor(N / 2) - 1, Math.floor(N / 2) + 1 >= N ? N - 2 : Math.floor(N / 2) + 1], [Math.floor(N / 2) + 1 >= N ? N - 2 : Math.floor(N / 2) + 1, Math.floor(N / 2) - 1]];
  const cages = []; for (let i = 0; i < need; i++) { const [r, c] = picks[i % picks.length]; cages.push({ idx: clamp(r, 0, N - 1) * N + clamp(c, 0, N - 1), hp: 3, max: 3, freed: false }); }
  M3.rescue = { need, freed: 0, lava: 0, max: 100, step: st.lavaStep || 15, cages, done: false, hits: 0 };
  try { ensureUi(M3); syncUi(M3); } catch (e) {}
  clearInterval(_timer); _timer = setInterval(() => { try { if (!M3.active || !M3.rescue) { clearInterval(_timer); _timer = null; return; } syncUi(M3); } catch (e) {} }, 260);
  try { V96.sfx('flip'); setTimeout(() => { try { V96.sfx('chime'); } catch (e) {} }, 220); banner('구출 스테이지! 용암이 차오른다!', 'rescue'); } catch (e) {}
};
W.m3RescueClear = function(){
  clearInterval(_timer); _timer = null;
  const p = $('#m3Rescue'); if (p) try { p.remove(); } catch (e) {}
  const lv = $('#m3LavaOverlay'); if (lv) try { lv.remove(); } catch (e) {}
  document.querySelectorAll('#m3Board .m3-cage').forEach(e => { try { e.remove(); } catch (er) {} });
};
W.m3RescueHit = function(M3, clearArr, creates){
  const R = M3 && M3.rescue; if (!R) return;
  const N = Math.sqrt(M3.grid.length) | 0;
  const special = (creates && creates.length > 0) || (clearArr && clearArr.length >= 5);
  let targets = [];
  if (special) targets = R.cages.filter(c => !c.freed);
  else if (clearArr && clearArr.length) {
    for (const cg of R.cages) {
      if (cg.freed) continue; const cr = (cg.idx / N) | 0, cc = cg.idx % N;
      if (clearArr.some(i => Math.abs(((i / N) | 0) - cr) <= 1 && Math.abs((i % N) - cc) <= 1)) { targets.push(cg); break; }
    }
  }
  if (!targets.length) return;
  for (const cg of targets) {
    if (cg.freed) continue;
    cg.hp -= special ? 2 : 1; R.hits++;
    if (cg.hp <= 0) {
      cg.freed = true; cg.hp = 0; R.freed++;
      try { V96.sfx('boom'); V96.sfx('chime'); V96.haptic([14, 24, 16]); V96.confetti(document.body, 30); } catch (e) {}
      banner(R.freed >= R.need ? '구출 성공! 🎉' : '철창 파괴! ' + R.freed + '/' + R.need, 'rescue');
      const cell = $('#m3Board') && document.getElementById('m3Board').children[cg.idx];
      if (cell) { cell.classList.remove('m3-cage-burst'); void cell.offsetWidth; cell.classList.add('m3-cage-burst'); }
    } else { try { V96.sfx('pop', 2); V96.haptic(10); } catch (e) {} banner('쾅! 철창 내구도 ' + cg.hp + '/' + cg.max, 'good'); }
  }
  try { syncUi(M3); } catch (e) {}
};
W.m3RescueMove = function(M3){
  const R = M3 && M3.rescue; if (!R || R.done) return null;
  R.lava = Math.min(R.max, R.lava + R.step);
  try { syncUi(M3); } catch (e) {}
  if (R.lava >= R.max) return { lose: true };
  if (R.lava >= R.max * 0.7) banner('용암이 끓어오른다!', 'rescue');
  return { lava: R.lava };
};
W.m3RescueWin = function(M3){
  const R = M3 && M3.rescue; if (!R) return;
  R.done = true; try { V96.confetti(document.body, 50); V96.sfx('win'); syncUi(M3); } catch (e) {}
  banner('구출 대성공! 보너스 +' + (500 + R.need * 250), 'fever');
};

/* 상태에 구출 정보 포함 */
const _m3State = W.match3State;
W.match3State = function(){
  const s = _m3State();
  try { const M3 = W.arcade.m3; s.rescue = M3 && M3.rescue ? { need: M3.rescue.need, freed: M3.rescue.freed, lava: Math.round(M3.rescue.lava), max: M3.rescue.max, done: !!M3.rescue.done, cages: M3.rescue.cages.map(c => ({ idx: c.idx, hp: c.hp, freed: c.freed })) } : null; } catch (e) { s.rescue = null; }
  return s;
};
const _m3Hud = W.match3Hud;
W.match3Hud = function(){ const h = _m3Hud(); try { const M3 = W.arcade.m3; if (h && M3 && M3.rescue) h.rescue = { need: M3.rescue.need, freed: M3.rescue.freed, lava: Math.round(M3.rescue.lava) }; } catch (e) {} return h; };

})(window.CPL);
