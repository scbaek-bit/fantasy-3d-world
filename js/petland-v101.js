/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v10.1 — petland-v101.js
   ① 동화풍 단일 UI 배선 보조 (월드맵 핀 · 오락실 로드맵 · 결과 카드 아이템 PNG)
   ② 전면 스테이지 로드맵 (S자 길 · 점프하는 펫 · 10/30/50 보물상자)
   ③ ← 나가기 → 오락실 허브 라우팅 통일 · 블럭 블라스트 문구 정리
   ④ 서바이벌: 조합표 접기 · 무기 아이콘↔3D 투사체 매칭 · 황금 코인/보석
   ⑤ 레이디얼 스킬 선택기 · NPC 말풍선 초상화 칩 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI, V96 = D.V96;
const AUI = UI && UI.arcade;
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const Q = '?v=55';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const V101 = D.V101 = D.V101 || {};
V101.VERSION = '10.8.0';
try { D.VERSION = '10.8.0'; } catch (e) {}

/* ================================================================ 1) ← 나가기 → 오락실 허브 라우팅 통일 */
/* One pause menu for the five hub games. Preserve the aquarium's settlement handler. */
(function arcadeMenu(){
  const tips = {
    match3:'두 간식의 위치를 바꿔 목표를 채우세요. 특수 간식끼리 바꾸면 함께 터져요.',
    tileking:'트레이에 같은 타일 3개를 나란히 모으세요. 올리기로 최대 5개를 잠시 보관할 수 있어요.',
    rush:'좌우로 움직여 파란 게이트를 통과하세요. 보스의 돌진 예고가 보이면 보스 앞에 화력을 모으세요.',
    survival:'드래그로 이동하고 공격은 자동으로 맡기세요. 바닥의 젬을 모으면 새 능력을 고를 수 있어요.',
    aqua:'작은 물고기를 먹고 성장하세요. 초록 이름=먹이 · 빨강 이름=천적! 나가면 지금까지의 기록을 정산해요.'
  };
  const menu = document.createElement('dialog');
  menu.id = 'arcadePause';
  menu.setAttribute('aria-labelledby','pauseTitle');
  menu.innerHTML = '<small></small><h2 id="pauseTitle">잠시 쉬는 중</h2><p></p>' +
    '<button type="button" autofocus>계속하기</button><button type="button" class="leave">오락실로 나가기</button>';
  document.body.appendChild(menu);
  const selector = '#arcadeQuitBtn,#rushExit,#svExit,#m3Exit,#aquaHud [data-v96-exit],#tileHud [data-v96-exit]';
  const play = $('#arcadePlay');
  let pending = null;
  function promptExit(button){
    const ar = W.arcade, id = ar.active;
    if (!tips[id] || !play.classList.contains('show') || menu.open || ar.lastResult || $('#arcadeResult.show')) return;
    if (id === 'aqua' && $('#aquaRoomBtn.on')) return;
    if (id === 'survival' && ar.sv.paused) return;
    if (id === 'match3' && ar.m3.busy) {
      if (!ar.m3.over) pending = button;
      return;
    }
    pending = null;
    ar.paused = true;
    menu.querySelector('small').textContent = D.ARCADE_GAMES[id].ko;
    menu.querySelector('p').textContent = tips[id];
    menu.querySelector('.leave').textContent = id === 'aqua' ? '정산하고 나가기' : '이번 판 종료하기';
    menu.showModal();
  }
  function resume(){
    pending = null;
    if (!menu.open) return;
    W.arcade.paused = false;
    menu.close();
  }
  AUI.resumeArcade = resume;
  AUI.checkPendingPause = () => {
    if (pending) promptExit(pending);
  };
  menu.querySelector('button').onclick = resume;
  menu.oncancel = e => { e.preventDefault(); resume(); };
  menu.querySelector('.leave').onclick = () => {
    const aqua = W.arcade.active === 'aqua';
    resume();
    if (aqua) {
      const button = $('#aquaHud [data-v96-exit]');
      settling = true;
      try { button.click(); } finally { settling = false; }
    } else AUI.exitGameToHub();
  };
  let settling = false;
  const route = e => {
    const button = e.target.closest?.(selector + ',#pdExit,#suikaExit,#moleExit');
    if (!button || settling) return;
    const id = W.arcade.active;
    if (id === 'aqua' && $('#aquaRoomBtn.on')) return;
    e.stopImmediatePropagation();
    if (e.type !== 'click') return;
    e.preventDefault();
    if (tips[id]) promptExit(button);
    else AUI.exitGameToHub();
  };
  document.addEventListener('pointerdown', route, true);
  document.addEventListener('click', route, true);
  document.addEventListener('keydown', e => {
    if (e.code !== 'Escape' || !play.classList.contains('show') || !tips[W.arcade.active]) return;
    if (!menu.open && ($('#arcadeResult.show') || $('#aquaRoomModal[aria-hidden="false"]') || $('#aquaRoomBtn.on'))) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (!e.repeat) menu.open ? resume() : promptExit(play);
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) promptExit(play);
  });
})();

/* ================================================================ 2) 월드맵 핀 (동화풍 pin-parchment / pin-gold / pin-flag) */
try {
  const _openWM = AUI.openWorldMap;
  AUI.openWorldMap = function(){
    const r = _openWM.apply(this, arguments);
    try {
      const pins = $('#worldMapPins'); if (!pins) return r;
      pins.classList.add('v101-wm');
      pins.querySelectorAll('.wm-pin').forEach(b => {
        const id = b.getAttribute('data-wm-go');
        const flag = ['dungeon', 'citadel', 'ruins', 'lake'].indexOf(id) >= 0;
        const gold = ['plaza', 'arcade', 'cafe', 'arena'].indexOf(id) >= 0;
        b.classList.add(flag ? 'v101-pin-flag' : gold ? 'v101-pin-gold' : 'v101-pin-parch');
      });
    } catch (e) {}
    return r;
  };
} catch (e) {}

/* ================================================================ 3) 오락실 허브: 로드맵 버튼 주입 + 결과 카드 장식 */
try {
  const V98 = D.V98;
  if (V98 && typeof V98.rowHtml === 'function') {
    const _row = V98.rowHtml;
    V98.rowHtml = function(gid){
      let h = _row.apply(this, arguments);
      try {
        if (h && h.indexOf('data-v101-roadmap') < 0) {
          h = h.replace('<button type="button" class="arc-toggle-stages v98-more"', '<button type="button" class="v101-rm-btn" data-v101-roadmap="' + gid + '">' + UI.icon('map') + '<span>로드맵</span></button><button type="button" class="arc-toggle-stages v98-more"');
        }
      } catch (e) {}
      return h;
    };
  }
} catch (e) {}
try {
  const _showResult = AUI.showResult;
  AUI.showResult = function(res, gameId){
    const r = _showResult.apply(this, arguments);
    try {
      const el = $('#arcadeResult'); if (!el) return r;
      const gid = (res && res.gameId) || gameId;
      el.querySelectorAll('.saga-map').forEach(n => { try { n.remove(); } catch (e) {} });
      const chipIco = (sel, src) => { el.querySelectorAll(sel).forEach(ch => { if (ch.querySelector('img.v101-chip-ico')) return; ch.insertAdjacentHTML('afterbegin', '<img class="v101-chip-ico" src="' + src + Q + '" alt="" draggable="false">'); }); };
      chipIco('.res-chips .chip.coin', 'assets/minigames/v100-extra/item-coin-bag.png');
      chipIco('.res-chips .chip.candy', 'assets/minigames/v100-extra/item-evo-candy.png');
      el.querySelectorAll('.res-grants .grant-chip, .res-chips .chip').forEach(ch => {
        if (ch.querySelector('img.v101-chip-ico')) return; const t = ch.textContent || '';
        let src = null; if (/진화 사탕|사탕/.test(t)) src = 'assets/minigames/v100-extra/item-evo-candy.png'; else if (/티켓/.test(t)) src = 'assets/minigames/v100-extra/item-arcade-ticket.png'; else if (/코인/.test(t)) src = 'assets/minigames/v100-extra/item-coin-bag.png'; else if (/보석/.test(t)) src = 'assets/minigames/v100-extra/item-gem-pack.png';
        if (src) ch.insertAdjacentHTML('afterbegin', '<img class="v101-chip-ico" src="' + src + Q + '" alt="" draggable="false">');
      });
      const card = el.querySelector('.res-card'); if (card) card.classList.add('v101-res');
      const btns = el.querySelector('.res-btns');
      if (btns && gid !== 'aqua' && !btns.querySelector('[data-v101-res-roadmap]')) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'v9-btn v101-res-rm'; b.setAttribute('data-v101-res-roadmap', gid); b.innerHTML = UI.icon('map') + '로드맵';
        const hub = btns.querySelector('[data-res-hub]'); if (hub) btns.insertBefore(b, hub); else btns.appendChild(b);
      }
    } catch (e) {}
    return r;
  };
} catch (e) {}

/* ================================================================ 4) S자 동화풍 스테이지 로드맵 (전체 화면) */
let RM_GID = null;
function ensureRoadmap(){
  let m = document.getElementById('v101Roadmap'); if (m) return m;
  m = document.createElement('div'); m.id = 'v101Roadmap'; m.className = 'v9-modal v101-rm-modal'; m.setAttribute('aria-hidden', 'true');
  m.innerHTML = '<div class="v9-sheet glass v101-rm-sheet" role="dialog" aria-label="스테이지 로드맵">' +
    '<div class="sheet-head v101-rm-head"><button type="button" class="v9-back" data-v101-rm-close="1">← 닫기</button><div class="sheet-title"><b>스테이지 로드맵</b><span id="v101RmSub"></span></div><span class="sheet-band"></span></div>' +
    '<div id="v101RmBody" class="v101-rm-body"></div></div>';
  document.body.appendChild(m);
  m.addEventListener('click', (e) => {
    if (e.target === m || e.target.closest('[data-v101-rm-close]')) { closeRoadmap(); return; }
    const node = e.target.closest('[data-rm-stage]');
    if (node) {
      const n = +node.getAttribute('data-rm-stage'); const gid = RM_GID; if (!gid || node.classList.contains('lock')) return;
      closeRoadmap(); try { AUI.closeHub && AUI.closeHub(true); } catch (er) {}
      try { AUI.hideResult && AUI.hideResult(); } catch (er) {}
      try { AUI.startFromHub(gid, n, { mode: 'quick', hot: AUI.hubMode && AUI.hubMode.hotMode }); } catch (er) {}
    }
  });
  return m;
}
function closeRoadmap(){ const m = document.getElementById('v101Roadmap'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); } RM_GID = null; }
function roadmapHtml(gid){
  const def = D.ARCADE_GAMES[gid] || { ko: '오락실', counterKo: '클리어' };
  const meta = (D.V98 && D.V98.META && D.V98.META[gid]) || { short: def.ko, tag: '미니게임' };
  const ag = (D.game.arcade.games[gid] || { stars: {} }); const stars = ag.stars || {};
  const starVals = Object.keys(stars).map(k => (+stars[k] || 0));
  const starTotal = starVals.reduce((a, b) => a + b, 0);
  const clearedStages = Object.keys(stars).filter(k => (stars[k] || 0) > 0).map(k => +k);
  const clearedN = clearedStages.length;
  const totalClears = D.arcadeCounter ? D.arcadeCounter(gid) : clearedN;
  const best = clamp(ag.best || 0, 0, 30);
  const maxCleared = clearedN ? Math.max.apply(null, clearedStages) : 0;
  const unlockedMax = Math.min(30, Math.max(1, maxCleared + 1));
  const curStage = Math.max(1, Math.min(30, best || 1));
  const nextStage = best >= 30 ? 30 : Math.min(unlockedMax, best + 1);
  const COLS = 5, ROWS = 6, VW = 360, VH = 664;
  const pos = (n) => { const i = n - 1; const row = Math.floor(i / COLS), col = i % COLS; const cc = row % 2 === 0 ? col : COLS - 1 - col; return { x: 42 + cc * 69, y: 54 + row * 104 }; };
  const pts = []; for (let n = 1; n <= 30; n++) pts.push(Object.assign({ n }, pos(n)));
  const pathTo = (count) => {
    let dd = 'M' + pts[0].x + ' ' + pts[0].y;
    for (let i = 1; i < count; i++) {
      const a = pts[i - 1], b = pts[i]; const sameRow = Math.abs(a.y - b.y) < 1;
      dd += sameRow ? ' L' + b.x + ' ' + b.y : ' C' + a.x + ' ' + ((a.y + b.y) / 2) + ' ' + b.x + ' ' + ((a.y + b.y) / 2) + ' ' + b.x + ' ' + b.y;
    }
    return dd;
  };
  const d = pathTo(pts.length);
  /* v45(41708): 갈색 단순 원/네모 → 투명 글라스 노드 + 보유 3D 컬러 아이콘(보물상자) · "클리어" 겹침 0 · 타이틀 한 줄 */
  let svg = '<svg class="v101-rm-svg" viewBox="0 0 ' + VW + ' ' + VH + '" role="img" aria-label="스테이지 로드맵 30단계">';
  svg += '<defs>' +
    '<radialGradient id="v101RmGlow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#7FE3D6" stop-opacity=".62"/><stop offset="100%" stop-color="#7FE3D6" stop-opacity="0"/></radialGradient>' +
    '<filter id="v101RmSoft" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="2.4" stdDeviation="2.4" flood-color="#1d3a3a" flood-opacity=".20"/></filter>' +
    '<clipPath id="v101RmPetClip"><circle r="15.5"/></clipPath></defs>';
  /* 은은한 물방울 장식 */
  for (let i = 0; i < 14; i++) {
    const bx = ((i * 97 + 31) % 318) + 18, by = ((i * 137 + 41) % 604) + 26, br = 3.5 + (i % 4) * 2.6;
    svg += '<circle cx="' + bx + '" cy="' + by + '" r="' + br + '" fill="rgba(255,255,255,.34)" stroke="rgba(16,147,134,.16)" stroke-width="1.5"/>';
  }
  /* 길 — 유리 트랙 + 틸 점선 (클리어 진행 구간은 실선 틸) */
  svg += '<path d="' + d + '" fill="none" stroke="rgba(16,147,134,.30)" stroke-width="25" stroke-linecap="round" stroke-linejoin="round"/>';
  svg += '<path d="' + d + '" fill="none" stroke="rgba(255,255,255,.95)" stroke-width="18.5" stroke-linecap="round" stroke-linejoin="round"/>';
  svg += '<path d="' + d + '" fill="none" stroke="rgba(16,147,134,.26)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>';
  svg += '<path d="' + d + '" fill="none" stroke="rgba(13,122,112,.82)" stroke-width="3.6" stroke-dasharray="0.6 12" stroke-linecap="round" stroke-linejoin="round"/>';
  if (maxCleared >= 2) svg += '<path d="' + pathTo(maxCleared) + '" fill="none" stroke="#109386" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" opacity=".88"/>';
  /* 보물상자 (10 / 30 / 50회 클리어 마일스톤) — 실제 3D 컬러 아이콘 + 유리 라벨 칩 (노드 위 행간 중앙 · 겹침 0) */
  const chests = [
    { n: 10, th: 10, icon: 'assets/artpack/milestones/forest_chest.webp' },
    { n: 20, th: 30, icon: 'assets/artpack/milestones/desert_chest.webp' },
    { n: 30, th: 50, icon: 'assets/artpack/milestones/sky_chest.webp' }
  ];
  const LOCK_ICON = 'assets/items/p1/wooden-chest.webp';
  chests.forEach(ch => {
    const p = pos(ch.n); const done = totalClears >= ch.th;
    const cx = p.x, cy = p.y - 52;
    svg += '<g class="v101-rm-chest' + (done ? ' done' : '') + '" data-th="' + ch.th + '" transform="translate(' + cx + ',' + cy + ')">' +
      (done ? '<circle r="24" fill="url(#v101RmGlow)"/>' : '') +
      '<image href="' + (done ? ch.icon : LOCK_ICON) + '?v=55" x="-17" y="-23" width="34" height="34" preserveAspectRatio="xMidYMid meet"' + (done ? '' : ' opacity=".70"') + ' style="filter:drop-shadow(0 2px 2px rgba(25,45,45,.24))"/>' +
      '<rect x="-24" y="11" width="48" height="14.5" rx="7.25" fill="rgba(255,255,255,.84)" stroke="rgba(255,255,255,.95)" stroke-width="1"/>' +
      '<text y="21.6" text-anchor="middle" font-size="9.2" font-weight="800" fill="' + (done ? '#0D7A70' : '#6E787C') + '" font-family="var(--cln-font)">' + ch.th + ' 클리어</text></g>';
  });
  /* 노드 — 투명 글라스 원 */
  pts.forEach(p => {
    const st = Math.min(3, stars[p.n] || 0); const done = st > 0; const lock = p.n > unlockedMax; const cur = p.n === curStage && !lock;
    const r = cur ? 20 : 17.5;
    svg += '<g class="v101-rm-node' + (done ? ' done' : '') + (lock ? ' lock' : '') + (cur ? ' cur' : '') + '" data-rm-stage="' + p.n + '" transform="translate(' + p.x + ',' + p.y + ')" role="button" aria-label="스테이지 ' + p.n + '">';
    if (cur) svg += '<circle r="26" fill="url(#v101RmGlow)"/><circle r="23.5" fill="none" stroke="#109386" stroke-width="2.4" stroke-dasharray="4.5 4.5" opacity=".92"><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="8s" repeatCount="indefinite"/></circle>';
    if (done) svg += '<circle r="' + (r + 4) + '" fill="none" stroke="rgba(16,147,134,.34)" stroke-width="2"/>';
    svg += '<circle r="' + r + '" fill="' + (done ? 'rgba(255,255,255,.96)' : lock ? 'rgba(255,255,255,.68)' : 'rgba(255,255,255,.92)') + '" stroke="' + (cur ? '#0D7A70' : done ? 'rgba(13,122,112,.80)' : lock ? 'rgba(16,147,134,.34)' : 'rgba(16,147,134,.60)') + '" stroke-width="' + (cur ? 2.8 : 1.8) + '" filter="url(#v101RmSoft)"/>';
    svg += '<text y="5.2" text-anchor="middle" font-size="' + (cur ? 15 : 13.2) + '" font-weight="800" fill="' + (lock ? '#647277' : '#232B2E') + '" font-family="var(--cln-font)">' + p.n + '</text>';
    if (done) { for (let k = 0; k < 3; k++) svg += '<path d="M0 -5 L1.5 -1.5 L5.3 -1.5 L2.2 0.9 L3.3 4.4 L0 2.2 L-3.3 4.4 L-2.2 0.9 L-5.3 -1.5 L-1.5 -1.5 Z" transform="translate(' + ((k - 1) * 11.5) + ',' + (r + 11.5) + ') scale(.68)" fill="' + (k < st ? '#FFB938' : '#D5CFC5') + '" stroke="rgba(255,255,255,.92)" stroke-width="1.6" stroke-linejoin="round"/>'; }
    svg += '</g>';
  });
  /* 점프하는 펫 아바타 */
  let purl = ''; try { const lk = D.leader ? D.leader() : null; purl = (lk && W.portrait) ? W.portrait(lk.key) : ''; } catch (e) {}
  const p0 = pos(nextStage); const petStart = pos(Math.max(1, nextStage - 1));
  svg += '<g class="v101-rm-pet" id="v101RmPet" style="transform:translate(' + petStart.x + 'px,' + (petStart.y - 26) + 'px)" data-tx="' + p0.x + '" data-ty="' + (p0.y - 26) + '">' +
    '<g class="v101-rm-pet-in"><circle r="18" fill="rgba(255,255,255,.94)" stroke="#0D7A70" stroke-width="2.4" filter="url(#v101RmSoft)"/>' +
    (purl ? '<image href="' + purl + '" x="-15" y="-15" width="30" height="30" clip-path="url(#v101RmPetClip)" preserveAspectRatio="xMidYMid slice"/>' : '<text y="5" text-anchor="middle" font-size="15" fill="#232B2E">★</text>') +
    '<path d="M-6 -15 L-8.5 -23 L-2.5 -19 L0 -25 L2.5 -19 L8.5 -23 L6 -15 Z" fill="#FFD75E" stroke="#0D7A70" stroke-width="2" stroke-linejoin="round"/></g></g>';
  svg += '</svg>';
  /* v46(?v=46): 상단 요약 알약 — 빈 흰 점(선 svg) → 실제 보유 3D 컬러 아이콘 (별·트로피·사탕) */
  const RM_ICO = { star: 'assets/artpack/suika/star.webp', trophy: 'assets/artpack/milestones/grand_trophy.webp', candy: 'assets/artpack/mechanics/candy.webp' };
  const rico = (k) => '<span class="ico rm-ic rm-ic-' + k + '" aria-hidden="true"><img src="' + RM_ICO[k] + Q + '" alt="" draggable="false"></span>';
  const body = '<div class="v101-rm-top">' +
    '<div class="v101-rm-badge"><b>' + esc(meta.short || def.ko) + '</b><span>스테이지 ' + curStage + ' 도전 중</span></div>' +
    '<div class="v101-rm-stats"><span>' + rico('star') + ' <b>' + starTotal + '</b>/90</span><span>' + rico('trophy') + ' 최고 <b>' + best + '</b>단계</span><span>' + rico('candy') + ' ' + esc(def.counterKo || '클리어') + ' <b>' + totalClears + '</b></span></div></div>' +
    '<div class="v101-rm-map">' + svg + '</div>' +
    '<div class="v101-rm-foot"><button type="button" class="v101-rm-play" data-rm-go="' + nextStage + '" data-rm-stage="' + nextStage + '">' + UI.icon('gamepad') + ' 스테이지 ' + nextStage + ' 플레이!</button></div>';
  return { html: body, next: nextStage, petFrom: petStart, petTo: p0 };
}
function openRoadmap(gid){
  if (!gid || !D.game || !D.game.arcade) return;
  RM_GID = gid;
  const m = ensureRoadmap();
  try {
    const out = roadmapHtml(gid);
    const sub = $('#v101RmSub'); if (sub) sub.textContent = (D.ARCADE_GAMES[gid] ? D.ARCADE_GAMES[gid].ko : '') + ' · 30단계 여정';
    const body = $('#v101RmBody'); if (body) body.innerHTML = out.html;
    m.classList.add('open'); m.setAttribute('aria-hidden', 'false');
    try { if (window.GameAudio && GameAudio.open) GameAudio.open(); } catch (er) {}
    setTimeout(() => {
      try {
        const pet = document.getElementById('v101RmPet'); if (!pet) return;
        pet.style.transform = 'translate(' + out.petTo.x + 'px,' + out.petTo.y + 'px)';
        pet.classList.add('hop');
        const map = m.querySelector('.v101-rm-map'); if (map) { const r = map.getBoundingClientRect(); map.scrollTop = Math.max(0, out.petTo.y / 664 * map.scrollHeight - r.height * 0.45); }
      } catch (er) {}
    }, 320);
  } catch (e) { console.error('[v101 roadmap]', e); }
  /* S자 미니맵 보정: 노드줄 위치를 로드맵 스크롤에 맞춤 */
}
V101.openRoadmap = openRoadmap;
document.addEventListener('click', (e) => {
  try {
    const hb = e.target.closest && e.target.closest('[data-v101-roadmap]');
    if (hb) { e.preventDefault(); e.stopPropagation(); openRoadmap(hb.getAttribute('data-v101-roadmap')); return; }
    const rb = e.target.closest && e.target.closest('[data-v101-res-roadmap]');
    if (rb) { e.preventDefault(); e.stopPropagation(); openRoadmap(rb.getAttribute('data-v101-res-roadmap')); return; }
  } catch (er) {}
}, true);

/* ================================================================ 5) 블럭 블라스트 문구 정리 (잘림 제목 · 중복 힌트 3줄 → 1줄) */
try {
  const _bbStart = W.startV96_blockblast;
  if (_bbStart) {
    W.startV96_blockblast = function(){
      const r = _bbStart.apply(this, arguments);
      try {
        const root = $('#blockHud'); if (root) {
          const tb = root.querySelector('.v96-title b'); if (tb) tb.textContent = '블럭 블라스트';
          const ts = root.querySelector('.v96-title span'); if (ts) ts.textContent = '8×8 보석 블록 퍼즐';
          const sh = root.querySelector('.v96-subhead .v96-hintbar b'); if (sh) sh.textContent = '블록을 골라 보드에 놓기!';
          const ft = root.querySelector('.v96-foot span'); if (ft) ft.textContent = '한 줄 가득 = 폭발! · 동시에 2줄 = 레인보우 블래스트!';
        }
      } catch (e) {}
      return r;
    };
  }
  if (D.V98 && D.V98.META && D.V98.META.blockblast) D.V98.META.blockblast.short = '블럭 블라스트';
} catch (e) {}

/* ================================================================ 6) 펫 서바이벌 — 조합식/버프 (v10.5: arcade-ui.evoStrip 이 초슬림 조합식+더보기 소유) */

/* ================================================================ 7) 펫 서바이벌 — 무기 아이콘(MASTER-ARTPACK-08 survival-aqua) ↔ 3D 투사체 1:1 매칭 */
const V101_ARTPACK = {
  sword: 'assets/artpack/survival-aqua/sword.webp', axe: 'assets/artpack/survival-aqua/axe.webp', fireball: 'assets/artpack/survival-aqua/fireball.webp', dagger: 'assets/artpack/survival-aqua/dagger.webp', arrow: 'assets/artpack/survival-aqua/arrow.webp', aura: 'assets/artpack/survival-aqua/aura.webp',
  whip: 'assets/artpack/survival-aqua/whip.webp', lightning: 'assets/artpack/survival-aqua/lightning.webp', ice_lance: 'assets/artpack/survival-aqua/ice_lance.webp', boomerang: 'assets/artpack/survival-aqua/boomerang.webp',
  celestial_sword: 'assets/artpack/survival-aqua/celestial_sword.webp', typhoon_axes: 'assets/artpack/survival-aqua/typhoon_axes.webp', hellfire_meteor: 'assets/artpack/survival-aqua/hellfire_meteor.webp', thousand_daggers: 'assets/artpack/survival-aqua/thousand_daggers.webp', starlight_bow: 'assets/artpack/survival-aqua/starlight_bow.webp', sanctuary_barrier: 'assets/artpack/survival-aqua/sanctuary_barrier.webp',
  'food-golden': 'assets/minigames/bungeo-golden.png', 'food-spicy': 'assets/artpack/mechanics/burnt_pastry.webp', 'food-soup': 'assets/artpack/extras/tea.webp'
};
function v101Tex(name){
  const rel = V101_ARTPACK[name] || ('assets/minigames/' + name + '.png');
  try {
    if (!v101Tex._t) v101Tex._t = {};
    if (!v101Tex._t[name]) {
      const L = new THREE.TextureLoader(); const t = L.load(rel + Q); t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; v101Tex._t[name] = t;
    }
    return v101Tex._t[name];
  } catch (e) { return null; }
}
function v101SpritePool(S, key, n){
  S._v101 = S._v101 || {};
  if (!S._v101[key]) {
    const tex = v101Tex(key); const arr = [];
    for (let i = 0; i < n; i++) {
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, alphaTest: 0.04 });
      const sp = new THREE.Sprite(mat); sp.visible = false; sp.scale.set(1.1, 1.1, 1); S.scene.add(sp); arr.push(sp);
    }
    S._v101[key] = arr;
  }
  return S._v101[key];
}
function v101SurvivalVisuals(){
  const S = W.arcade && W.arcade.sv; if (!S || !S.scene || !S.cfg) return;
  const t = S.t; const P = S.player;
  /* 기존 3D 오브(운석·도끼·오라 구슬) → MASTER-ARTPACK-08 클레이 WebP 스프라이트로 교체 */
  if (S.boltPool) S.boltPool.forEach(q => { if (q.g.visible) q.g.visible = false; });
  if (S.axePool) S.axePool.forEach(q => { if (q.visible) q.visible = false; });
  if (S.spinOrbs) S.spinOrbs.forEach(q => { if (q.visible) q.visible = false; });
  if (!S.projectiles) return;
  const used = {};
  const take = (key, idx) => { used[key] = Math.max(used[key] || 0, idx + 1); return v101SpritePool(S, key, Math.max(12, idx + 1))[idx]; };
  const hideAllAfter = (key, n) => { const pool = S._v101 && S._v101[key]; if (pool) for (let i = n; i < pool.length; i++) if (pool[i].visible) pool[i].visible = false; };
  const counters = {};
  const next = (key) => { counters[key] = (counters[key] || 0); return counters[key]++; };
  const evolved = (wid) => !!(S.weapons || []).some(w => w.id === wid && w.evolved);
  for (const pr of S.projectiles) {
    if (pr.kind === 'bolt') {
      const key = evolved('bolt') ? 'hellfire_meteor' : 'fireball'; const i = next(key); const sp = take(key, i); if (!sp) continue;
      sp.visible = true; sp.position.set(pr.x, 0.95 + Math.sin(t * 12 + i) * 0.05, pr.z); const sc = pr.splash > 1.5 ? 1.5 : (pr.splash > 0 ? 1.05 : 0.8); sp.scale.set(sc, sc, sc);
      sp.material.color.setHex(0xffffff); sp.material.rotation = Math.sin(t * 6 + i) * 0.15;
    } else if (pr.kind === 'boom') {
      const isBoomerang = pr.sub === 'boomerang'; const key = isBoomerang ? 'boomerang' : (evolved('boom') ? 'typhoon_axes' : 'axe');
      const copies = isBoomerang ? 1 : 2;
      for (let k = 0; k < copies; k++) { const i = next(key); const sp = take(key, i); if (!sp) continue;
        const u = Math.min(1, pr.dist / Math.max(0.01, pr.maxD)); const arcY = Math.sin(u * Math.PI) * 1.35 + 0.45;
        sp.visible = true; const side = k ? 0.34 : -0.34; sp.position.set(pr.x + Math.cos(pr.ang) * side, arcY, pr.z - Math.sin(pr.ang) * side);
        const sc = isBoomerang ? 0.95 : (evolved('boom') ? 1.55 : 1.1); sp.scale.set(sc * (k ? -1 : 1), sc, sc);
        sp.material.rotation = (t * 14 + i) * (k ? -1 : 1); sp.material.color.setHex(0xffffff);
      }
    } else if (pr.kind === 'straight') {
      let key, sc; if (pr.sub === 'arrow') { key = evolved('arrow') ? 'starlight_bow' : 'arrow'; sc = evolved('arrow') ? 1.5 : 1.0; }
      else if (pr.sub === 'ice') { key = 'ice_lance'; sc = 1.15; }
      else { key = evolved('daggerfan') ? 'thousand_daggers' : 'dagger'; sc = evolved('daggerfan') ? 1.15 : 0.78; }
      const i = next(key); const sp = take(key, i); if (!sp) continue;
      const ang = Math.atan2(pr.vx, pr.vz);
      sp.visible = true; sp.position.set(pr.x, 0.86, pr.z); sp.scale.set(sc, sc, sc); sp.material.rotation = ang + Math.PI; sp.material.color.setHex(0xffffff);
    }
  }
  ['hellfire_meteor', 'fireball', 'typhoon_axes', 'axe', 'boomerang', 'starlight_bow', 'arrow', 'thousand_daggers', 'dagger', 'ice_lance'].forEach(k => hideAllAfter(k, counters[k] || 0));
  /* 달빛 오라 → aura / sanctuary_barrier 아이콘이 궤도 회전 */
  const aw = (S.weapons || []).find(q => q.id === 'aura');
  if (aw) {
    const ar = (W.SV_WEAPONS.aura.r[aw.lvl - 1] * (aw.evolved ? 1.6 : 1) * ((S.classMod && S.classMod.aura) || 1)) * 0.62;
    const key = aw.evolved ? 'sanctuary_barrier' : 'aura'; const n = 3 + (aw.evolved ? 2 : 0);
    for (let i = 0; i < 12; i++) { const sp = take(key, i); if (!sp) break; if (i >= n) { sp.visible = false; continue; } const a = t * 1.9 + i * (TAU / 5); sp.visible = true; sp.position.set(P.x + Math.cos(a) * ar, 0.72 + Math.sin(t * 4 + i) * 0.14, P.z + Math.sin(a) * ar); const sc = aw.evolved ? 1.15 : 0.8; sp.scale.set(sc, sc, sc); sp.material.color.setHex(0xffffff); sp.material.rotation = t * 2 + i; }
    hideAllAfter(key, n);
  }
  ['aura', 'sanctuary_barrier'].forEach(k => { if (!aw || (aw.evolved ? k !== 'sanctuary_barrier' : k !== 'aura')) hideAllAfter(k, counters[k] || 0); });
  /* 회전 성검 → 베기 동안 sword / celestial_sword 아이콘이 함께 회전 */
  const holyW = (S.weapons || []).find(q => q.id === 'holy');
  const swKey = holyW && holyW.evolved ? 'celestial_sword' : 'sword';
  const sword = take(swKey, 0);
  if (sword) {
    if (holyW && S.slashes && S.slashes.length) {
      const q = S.slashes[0]; const u = clamp(q.t / q.max, 0, 1); const rng = (W.SV_WEAPONS.holy.r[(holyW.lvl - 1)] || 3.4);
      sword.visible = true; const ang = P.face + (u - 0.5) * 2.2; sword.position.set(P.x + Math.sin(ang) * 1.5, 1.0, P.z + Math.cos(ang) * 1.5);
      const sc = holyW.evolved ? 1.5 : 1.05; sword.scale.set(sc, sc, sc); sword.material.rotation = -ang; sword.material.color.setHex(0xffffff);
    } else if (sword.visible) sword.visible = false;
  }
  hideAllAfter(swKey === 'sword' ? 'celestial_sword' : 'sword', 0);
  /* v10.5: 채찍 · 번개 사슬 · 신규 아이콘 이펙트 */
  const whipW = (S.weapons || []).find(q => q.id === 'whip');
  if (whipW && whipW.cdT > (W.SV_WEAPONS.whip.cd[Math.min(2, whipW.lvl - 1)] * 0.62)) {
    const i = next('whip'); const sp = take('whip', i);
    if (sp) { sp.visible = true; const rng = W.SV_WEAPONS.whip.r[Math.min(2, whipW.lvl - 1)]; sp.position.set(P.x + Math.sin(P.face) * rng * 0.55, 0.95, P.z + Math.cos(P.face) * rng * 0.55); const sc = 1.0 + 0.5 * (1 - whipW.cdT / (W.SV_WEAPONS.whip.cd[Math.min(2, whipW.lvl - 1)] || 1)); sp.scale.set(sc * 1.3, sc * 0.8, sc); sp.material.rotation = -P.face + Math.PI / 2 + Math.sin(t * 40) * 0.3; sp.material.color.setHex(0xffffff); }
  } else hideAllAfter('whip', 0);
  if (S.zaps && S.zaps.length) {
    for (let i = 0; i < S.zaps.length; i++) { const z = S.zaps[i]; const sp = take('lightning', i); if (!sp) break; sp.visible = true; sp.position.set(z.x, 1.15 + Math.sin(t * 20 + i) * 0.08, z.z); const sc = 0.9 + 0.5 * (1 - z.t / 0.24); sp.scale.set(sc, sc, sc); sp.material.rotation = (i * 1.7) % 6.28; sp.material.opacity = Math.min(1, z.t / 0.1); }
  }
  hideAllAfter('lightning', (S.zaps || []).length);
  if (S._v101 && S._v101.lightning) S._v101.lightning.forEach(sp => { if (sp.visible) sp.material.opacity = 1; });
  /* v10.5: 버프 음식 픽업 스프라이트 (황금 붕어빵 · 매운 구이 · 달빛 수프) */
  const foods = S.foods || [];
  ['golden', 'spicy', 'soup'].forEach((kind, ki) => {
    let cnt = 0; for (const f of foods) if (f.kind === kind) cnt++;
    for (let i = 0; i < cnt; i++) { const sp = take('food-' + kind, i); if (!sp) continue; sp.visible = true; sp.position.set(foods.filter(f => f.kind === kind)[i].x, 0.62 + Math.sin(t * 4 + i * 1.3) * 0.12, foods.filter(f => f.kind === kind)[i].z); const sc = 1.25 + 0.08 * Math.sin(t * 6 + i); sp.scale.set(sc, sc, sc); sp.material.color.setHex(0xffffff); sp.material.opacity = 1; sp.material.rotation = Math.sin(t * 3 + i) * 0.12; }
    hideAllAfter('food-' + kind, cnt);
  });
}
try {
  const _arcadeUpdate = W.updateArcade;
  W.updateArcade = function(dt, input){
    const r = _arcadeUpdate.apply(this, arguments);
    try { if (W.arcade && W.arcade.active === 'survival') v101SurvivalVisuals(); } catch (e) {}
    return r;
  };
} catch (e) {}
V101.svVisuals = v101SurvivalVisuals;

/* ================================================================ 8) 레이디얼 스킬 선택기 (스킬 버튼 → 부채꼴 팬아웃) */
(function initRadialSkill(){
  const btn = $('#btnSkill'); if (!btn) return;
  let wrap = null, open = false;
  const close = () => { open = false; if (wrap) {wrap.classList.remove('on', 'fan');wrap.setAttribute('aria-hidden','true');} }; /* v10.2: fan 도 제거해야 부채꼴이 닫힘 */
  function itemHtml(kind, label, sub, iconHtml){
    return '<button type="button" class="v101-rad-item ' + kind + '" data-v101-rad="' + kind + '"><i class="v101-rad-ico">' + iconHtml + '</i><b>' + esc(label) + '</b><small>' + esc(sub) + '</small></button>';
  }
  function openRadial(){
    try {
      const app = D.app; if (!app || (app.mode !== 'field' && app.mode !== 'dungeon')) return;
      const g = W.heroGear ? W.heroGear() : (D.HERO_CLASSES && D.HERO_CLASSES[D.game.hero.cls]) || { skill: '스킬', ko: '모험가' };
      if (!wrap) { wrap = document.createElement('div'); wrap.id = 'v101Radial'; wrap.className = 'v101-radial'; wrap.setAttribute('aria-hidden', 'true'); document.body.appendChild(wrap); }
      const r = btn.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      wrap.style.left = cx + 'px'; wrap.style.top = cy + 'px';
      let leader = null; try { leader = D.leader(); } catch (e) {}
      let sig = null; try { sig = leader && D.signatureOf ? D.signatureOf(leader) : null; } catch (e) {}
      const sigName = sig ? sig.name : '필살기'; const sigOk = !!(sig && sig.unlocked);
      const purl = leader && W.portrait ? W.portrait(leader.key) : '';
      wrap.innerHTML =
        itemHtml('class', g.skill || '클래스 스킬', g.ko + ' · 쿨다운', '<span class="ico">' + (UI.ICON[g.icon] || UI.ICON.sword || '') + '</span>') +
        itemHtml('pet', sigName, sigOk ? '대표 펫 필살기!' : '진화 Lv.5 해금', purl ? '<img src="' + purl + '" alt="">' : '<span class="ico">' + (UI.ICON.paw || '') + '</span>') +
        '<button type="button" class="v101-rad-close" aria-label="닫기">✕</button>';
      wrap.querySelectorAll('.v101-rad-item').forEach((b, i) => { b.style.setProperty('--ang', (i === 0 ? -125 : -55) + 'deg'); b.classList.toggle('off', b.getAttribute('data-v101-rad') === 'pet' && !sigOk); });
      /* v10.2: ✕ 닫기 버튼 실제 동작 (v10.1 누락) */
      const cb0 = wrap.querySelector('.v101-rad-close'); if (cb0) cb0.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); close(); });
      wrap.classList.add('on'); wrap.setAttribute('aria-hidden', 'false'); open = true;
      requestAnimationFrame(() => wrap.classList.add('fan'));
      try { if (window.GameAudio && GameAudio.uiOpen) GameAudio.uiOpen(); } catch (er) {}
    } catch (e) { console.error('[v101 radial]', e); }
  }
  function fire(kind){
    const app = D.app; if (!app) return;
    if (kind === 'class') {
      if (app.mode === 'field') { const r = W.heroFieldSkill && W.heroFieldSkill(); if (r && !r.ok && r.reason === 'cd') UI.toast('스킬 쿨다운 ' + r.cd + '초!', 'warn'); else if(r?.reason==='attack_busy')UI.toast('공격 동작 중이에요','warn'); }
      else if (app.mode === 'dungeon') { const r = W.dungeonForceSkill && W.dungeonForceSkill(); if (r && !r.ok && r.reason === 'cd') UI.toast('스킬 쿨다운 ' + r.cd + '초!', 'warn'); }
    } else if (kind === 'pet') {
      try {
        const leader = D.leader(); const sig = leader && D.signatureOf ? D.signatureOf(leader) : null;
        if (!sig || !sig.unlocked) { UI.toast('필살기는 진화 Lv.5에 해금돼요!', 'warn'); return; }
        const Fd = W.field; const px = (Fd && Fd.player) ? Fd.player.x : 0, pz = (Fd && Fd.player) ? Fd.player.z : 0;
        try { const p = Fd && Fd.party && Fd.party[0]; if (p && p.pet && W.petMotion) W.petMotion(p.pet, 'slam'); } catch (e) {}
        try { if (Fd && Fd.fx) { Fd.fx.ring(px, pz, { color: 0xffd75e, r0: 0.4, r1: 4.2, life: 0.5, opacity: 0.85 }); Fd.fx.burst(px, 1.1, pz, { color: 0xffd75e, count: 16, speed: 2.8, up: 2.4, size: 0.3, life: 0.5 }); } } catch (e) {}
        try { D.FX.boom({ x: window.innerWidth / 2, y: window.innerHeight * 0.52, intensity: 1.2, text: sig.name + '!', color: '#FFD75E', sound: 'chime', haptic: false, shake: false }); } catch (e) {}
        UI.toast('「' + (leader ? D.PETS[leader.key].ko : '펫') + '」 필살기 「' + sig.name + '」 발동!', 'good');
      } catch (e) {}
    }
  }
  let hold=null,long=false,held=null;
  const cancel=()=>{if(hold!==null)clearTimeout(hold);hold=null;held=null;};
  btn.addEventListener('pointerdown',(e)=>{
    if(!['field','dungeon'].includes(D.app?.mode))return;
    e.preventDefault();e.stopImmediatePropagation();cancel();
    if(open){close();long=true;return;}
    held=e.pointerId;long=false;try{btn.setPointerCapture(e.pointerId);}catch(er){}
    hold=setTimeout(()=>{hold=null;long=true;openRadial();},400);
  },true);
  btn.addEventListener('pointerup',e=>{if(held!==e.pointerId)return;e.preventDefault();e.stopImmediatePropagation();cancel();if(!long)fire('class');},true);
  btn.addEventListener('pointercancel',cancel,true);
  btn.addEventListener('lostpointercapture',cancel,true);
  btn.addEventListener('contextmenu',e=>e.preventDefault());
  btn.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();if(e.detail===0)fire('class');},true);
  document.addEventListener('pointerdown', (e) => {
    if (!open) return;
    if (wrap && wrap.contains(e.target)) return;
    close();
  }, true);
  document.addEventListener('click', (e) => {
    if (!open || !wrap) return;
    const it = e.target.closest('[data-v101-rad]'); if (!it) return;
    e.preventDefault(); e.stopPropagation();
    if (it.classList.contains('off')) { close(); return; }
    fire(it.getAttribute('data-v101-rad')); close();
  }, true);
})();

/* ================================================================ 9) NPC·카페 말풍선 초상화 칩 (원형 portrait-ring) */
try {
  const _bubbleAt = UI.bubbleAt;
  if (_bubbleAt) {
    UI.bubbleAt = function(text, x, y, z, cam, dur){
      const r = _bubbleAt.apply(this, arguments);
      try {
        /* v51(#48935): 던전 몹 말풍선에는 대표 펫 초상화 칩을 붙이지 않는다 */
        if (D.app && D.app.mode === 'dungeon') return r;
        const layer = $('#emoteLayer'); const el = layer && layer.lastElementChild;
        if (el && el.classList.contains('bubble3d') && !el.querySelector('.v101-say-chip')) {
          let purl = ''; try { const lk = D.leader(); purl = lk && W.portrait ? W.portrait(lk.key) : ''; } catch (e) {}
          el.insertAdjacentHTML('afterbegin', '<i class="v101-say-chip">' + (purl ? '<img src="' + purl + '" alt="">' : '') + '</i>');
          el.classList.add('v101-say');
        }
      } catch (e) {}
      return r;
    };
  }
} catch (e) {}

/* ================================================================ 10) v10.1: 테트리스 HUD 표시 목록 확장 */
try {
  const V96 = D.V96;
  if (V96) {
    const HUD_IDS = ['rushHud', 'petdokuHud', 'survivalHud', 'match3Hud', 'suikaHud', 'moleHud', 'bungeoHud', 'blockHud', 'arrowHud', 'potionHud', 'helixHud', 'tidyHud', 'tileHud', 'tetrisHud'];
    V96.visibleHud = function(id){ HUD_IDS.forEach(h => { const e = document.getElementById(h); if (e) e.classList.toggle('on', h === id); }); };
    const _showUI = UI.arcade && UI.arcade.showGameUI;
    if (UI.arcade && typeof _showUI === 'function') {
      UI.arcade.showGameUI = function(gameId){
        _showUI.apply(this, arguments);
        try { const hm = { blockblast: 'blockHud', potionsort: 'potionHud', tileking: 'tileHud', tetris: 'tetrisHud' }; V96.visibleHud(hm[gameId] || (gameId + 'Hud')); } catch (e) {}
        try { const rr = document.querySelector('#v101Radial'); if (rr && rr.classList.contains('on')) { rr.classList.remove('on', 'fan'); rr.setAttribute('aria-hidden', 'true'); } } catch (e) {}
      };
    }
  }
} catch (e) {}

/* ================================================================ 11) (43230) 매치-3 — 목표·점수 한 줄 flex + FEVER 바는 아래 흐름에 (겹침 0) */
(function(){
  const hud = document.getElementById('match3Hud'); if (!hud) return;
  const goals = hud.querySelector('#m3Goals'), score = hud.querySelector('.m3-scorebar'), fever = hud.querySelector('#m3FeverBar'), wrap = hud.querySelector('.m3-wrap');
  if (!goals || !score || !wrap) return;
  let row = document.getElementById('v101M3Row');
  if (!row) { row = document.createElement('div'); row.id = 'v101M3Row'; hud.insertBefore(row, goals); }
  if (goals.parentNode !== row) row.appendChild(goals);
  if (score.parentNode !== row) row.appendChild(score);
  if (fever && fever.previousElementSibling !== row) hud.insertBefore(fever, wrap);
})();

/* ================================================================ 12) (#43210) 결투장 공격·기술·회피 — 버튼별 독립 pointerId 로 pointerdown 즉시 발동 (이동 중에도 OK) */
(function(){
  const W = D.W, UIa = D.UI, D0 = D;
  const buzz = (ms) => { try { if (D0.game && D0.game.settings && D0.game.settings.vibration === false) return; if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };
  const click = () => { try { if (window.GameAudio && GameAudio.uiClick) GameAudio.uiClick(); } catch (e) {} };
  const bind = (sel, fn) => {
    const el = document.querySelector(sel); if (!el || el.__v101pt) return; el.__v101pt = true;
    el.addEventListener('pointerdown', (e) => {
      if (el.disabled) return;
      if (e.button != null && e.button !== 0) return;
      el.__v101t = performance.now(); el.__v101pid = e.pointerId || 1;
      try { e.preventDefault(); } catch (er) {}
      try { fn(el, e); } catch (er) { console.warn('[v101 arena btn]', sel, er); }
    }, { passive: false });
    /* 같은 탭에서 이어지는 click 은 중복 발동 금지 (450ms) */
    el.addEventListener('click', (e) => {
      if (performance.now() - (el.__v101t || 0) < 450) { try { e.preventDefault(); e.stopImmediatePropagation(); } catch (er) {} }
    }, true);
  };
  bind('#arenaAttack', () => { const r = W.arenaAttack && W.arenaAttack(); if (r && r.ok) { click(); buzz(r.hit ? 16 : 6); } UIa.updateArenaSkillUI && UIa.updateArenaSkillUI(); });
  bind('#arenaSkill', () => { const r = W.arenaSkill && W.arenaSkill(); if (r && r.ok) { UIa.toast && UIa.toast('★ ' + r.name + '!', 'good'); buzz(30); } else if (r && r.reason === 'gauge') { UIa.toast && UIa.toast('기술 게이지 ' + Math.round((r.gauge || 0) * 100) + '% — 공격으로 채우세요!', 'warn'); } UIa.updateArenaSkillUI && UIa.updateArenaSkillUI(); });
  bind('#arenaRush', () => { const r = W.arenaRush && W.arenaRush(); if (r && r.ok) { click(); buzz(12); if (r.perfect) UIa.toast && UIa.toast('PERFECT COUNTER! 2× 피해!', 'good'); } });
  bind('#arenaDash', () => { if (W.arenaDash && W.arenaDash()) { click(); buzz(12); } });
  bind('#arenaHeal', () => { if (W.arenaHeal && W.arenaHeal()) { click(); buzz(12); } });
  bind('#arenaSwap', () => { if (W.arenaSwap && W.arenaSwap()) { UIa.renderArenaBattle && UIa.renderArenaBattle(true); click(); buzz(12); } });
})();

})(window.CPL);
