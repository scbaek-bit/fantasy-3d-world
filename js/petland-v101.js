/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v10.1 — petland-v101.js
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
    if (id === 'aqua' && $('#aquaRoomModal.open')) return; /* v103: 자동 공용 방(.on)은 일시정지·정산을 막지 않는다 */
    if (id === 'survival' && ar.sv.paused) return;
    if (id === 'match3' && ar.m3.busy) {
      if (!ar.m3.over) pending = button;
      return;
    }
    pending = null;
    ar.paused = true;
    menu.querySelector('small').textContent = D.ARCADE_GAMES[id].ko;
    menu.querySelector('p').textContent = tips[id];
    { const lvb = menu.querySelector('.leave'); lvb.textContent = id === 'aqua' ? '정산하고 나가기' : '이번 판 종료하기'; lvb.setAttribute('data-aqua', id === 'aqua' ? '1' : '0'); }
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
    if (id === 'aqua' && $('#aquaRoomModal.open')) return; /* v103: 자동 공용 방(.on)은 일시정지·정산을 막지 않는다 */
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
    if (!menu.open && ($('#arcadeResult.show') || $('#aquaRoomModal[aria-hidden="false"]') || $('#aquaRoomModal.open'))) return;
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
          h = h.replace('<button type="button" class="arc-toggle-stages v98-more"', '<button type="button" class="v101-rm-btn" data-v101-roadmap="' + gid + '">' + UI.icon('map') + '<span>미니게임 단계</span></button><button type="button" class="arc-toggle-stages v98-more"');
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
      chipIco('.res-chips .chip.coin', 'assets/icons/chibi/128/coin.png');
      chipIco('.res-chips .chip.candy', 'assets/icons/chibi/128/evo_candy.png');
      el.querySelectorAll('.res-grants .grant-chip, .res-chips .chip').forEach(ch => {
        if (ch.querySelector('img.v101-chip-ico')) return; const t = ch.textContent || '';
        let src = null; if (/진화 사탕|사탕/.test(t)) src = 'assets/icons/chibi/128/evo_candy.png'; else if (/티켓/.test(t)) src = 'assets/icons/chibi/128/arcade_ticket.png'; else if (/코인/.test(t)) src = 'assets/icons/chibi/128/coin.png'; else if (/보석/.test(t)) src = 'assets/icons/chibi/128/gem.png';
        if (src) ch.insertAdjacentHTML('afterbegin', '<img class="v101-chip-ico" src="' + src + Q + '" alt="" draggable="false">');
      });
      const card = el.querySelector('.res-card'); if (card) card.classList.add('v101-res');
      const btns = el.querySelector('.res-btns');
      if (btns && gid !== 'aqua' && !btns.querySelector('[data-v101-res-roadmap]')) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'v9-btn v101-res-rm'; b.setAttribute('data-v101-res-roadmap', gid); b.innerHTML = '미니게임 단계'; /* v85: 선 SVG 제거 — 결과 버튼 ::before 3D 지도 아이콘 */
        const hub = btns.querySelector('[data-res-hub]'); if (hub) btns.insertBefore(b, hub); else btns.appendChild(b);
      }
    } catch (e) {}
    return r;
  };
} catch (e) {}

/* ================================================================ 4) S자 동화풍 스테이지 로드맵 (v117 재설계 · 전체 화면)
   #58251: ?v=114 티저 축소에 그친 보완 — Candy Crush · Royal Match 문법으로
   ① 게임 테마 1:1 일러스트 챕터 배경(6챕터, 배경 세로 크롭 이동) ② 매끄러운 S자 곡선 점선 길(Catmull-Rom)
   ③ 원형 스테이지 노드(완료 = 황금 링 + 별 3개 / 현재 = 펄스 링 + 글로우 / 잠김 = 자물쇠) ④ 길 밖 여백 소품(노드·숫자 겹침 0)
   좌표계: viewBox 0 0 360 VH, 6챕터 × 5단계 = 30단계. 순수 기하 함수(V101.rm)는 Node 테스트에서 겹침 0 을 검증한다. */
let RM_GID = null;
const RMV = D.V117RM = D.V117RM || {};
RMV.GEO = { W: 360, PADX: 8, BW: 344, TOP: 86, DY: 38, CHGAP: 92, AMP: 112, CX: 180, R: 18, RCUR: 21, BTOP: 78, BBOT: 38, PROP: 46, NPCH: 5, NCH: 6, LABEL_FS: 11, RANGE_FS: 9.5 };
RMV.CHEST_ICON = { 10: 'forest_chest.webp', 30: 'grand_trophy.webp', 50: 'puzzle_crown.webp' };
RMV.theme = function(gid){
  const T = (D.V98 && D.V98.THEMES && D.V98.THEMES[gid]) || null;
  if (T) return T;
  return { ko: (D.ARCADE_GAMES[gid] ? D.ARCADE_GAMES[gid].ko : '오락실'), place: '', deep: '#14532D', accent: '#2F9E58', bg: 'assets/artpack/backgrounds/arcade_lobby.webp', icon: '', props: [], pool: ['assets/artpack/map-props/forest_shrine.webp', 'assets/artpack/map-props/forest_tree.webp', 'assets/artpack/map-props/forest_mushroom.webp', 'assets/artpack/map-props/forest_cottage.webp'], chapters: ['첫 장', '둘째 장', '셋째 장', '넷째 장', '다섯째 장', '여섯째 장'] };
};
const r1 = (v) => Math.round(v * 10) / 10;
/* v120(#59465) → v126(#60482): 챕터별 바이옴(배경 일러스트·팔레트) — 게임별 전용 세트(V98.BIOMES_BY_GAME[gid])를 우선 읽는다.
   미지원 gid 만 구 공용 V98.BIOMES 로 폴백한다. */
RMV.biome = function(ch, gid){
  const i = Math.max(0, Math.min(5, +ch || 0));
  const byGame = (gid && D.V98 && D.V98.BIOMES_BY_GAME && D.V98.BIOMES_BY_GAME[gid]) || null;
  const B = byGame || (D.V98 && D.V98.BIOMES) || [];
  return B[i] || { id: 'ch' + (i + 1), ko: (i + 1) + '장', bg: '', deep: '#14532D', ring: '#2F9E58', soft: '#B9E6A0', chip: '#EEF8E2', seam: '#8FD27F', dot: '#4E9A3A', glow: '#FFF1A8', motif: 'bubble' };
};
RMV.tw = function(s, fs){ let w = 0; for (const ch of String(s)) w += ch === ' ' ? fs * 0.3 : (ch === '·' ? fs * 0.45 : (/[0-9]/.test(ch) ? fs * 0.6 : fs * 0.98)); return w; };
/* S자 곡선: 노드 k(0..29)는 코사인 한 주기(6노드)를 정확히 반복한다 → x = 68 ↔ 292, 연속 노드 최소거리 67.7 */
RMV.nodeX = function(k){ return RMV.GEO.CX - RMV.GEO.AMP * Math.cos(2 * Math.PI * (k / 6)); };
RMV.nodeY = function(k){ const G = RMV.GEO; const ch = Math.floor(k / G.NPCH), j = k % G.NPCH; return G.TOP + ch * (G.NPCH * G.DY + G.CHGAP) + j * G.DY; };
/* Catmull-Rom → cubic Bezier (a..b 노드 구간만, 앞뒤 이웃 노드 문맥은 전체 pts 에서 가져와 전체 곡선과 정확히 일치) */
RMV.pathRange = function(pts, a, b){
  a = Math.max(0, a | 0); b = Math.min(pts.length - 1, b | 0);
  if (b <= a) return '';
  let d = 'M' + r1(pts[a].x) + ' ' + r1(pts[a].y);
  for (let i = a; i < b; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || pts[i + 1];
    d += ' C' + r1(p1.x + (p2.x - p0.x) / 6) + ' ' + r1(p1.y + (p2.y - p0.y) / 6) + ' ' + r1(p2.x - (p3.x - p1.x) / 6) + ' ' + r1(p2.y - (p3.y - p1.y) / 6) + ' ' + r1(p2.x) + ' ' + r1(p2.y);
  }
  return d;
};
/* Catmull-Rom → cubic Bezier (count 개 노드까지) */
RMV.pathD = function(pts, count){
  count = Math.min(count || pts.length, pts.length);
  if (count < 2) return '';
  let d = 'M' + r1(pts[0].x) + ' ' + r1(pts[0].y);
  for (let i = 0; i < count - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || pts[i + 1];
    d += ' C' + r1(p1.x + (p2.x - p0.x) / 6) + ' ' + r1(p1.y + (p2.y - p0.y) / 6) + ' ' + r1(p2.x - (p3.x - p1.x) / 6) + ' ' + r1(p2.y - (p3.y - p1.y) / 6) + ' ' + r1(p2.x) + ' ' + r1(p2.y);
  }
  return d;
};
RMV.sample = function(pts){
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || pts[i + 1];
    for (let s = 0; s < 8; s++) {
      const t = s / 8, t2 = t * t, t3 = t2 * t;
      out.push({
        x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3)
      });
    }
  }
  out.push({ x: pts[pts.length - 1].x, y: pts[pts.length - 1].y });
  return out;
};
RMV.distSeg = function(px, py, a, b){
  const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy;
  if (!L) return Math.hypot(px - a.x, py - a.y);
  let t = ((px - a.x) * dx + (py - a.y) * dy) / L; t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
};
RMV.distPoly = function(poly, px, py, pad){
  let m = 1e9; pad = pad || 48;
  for (let i = 0; i < poly.length - 1; i++) {
    const a = poly[i], b = poly[i + 1];
    if ((a.y < py - pad && b.y < py - pad) || (a.y > py + pad && b.y > py + pad)) continue;
    const d = RMV.distSeg(px, py, a, b); if (d < m) m = d;
  }
  return m;
};
RMV.chapters = function(gid){
  const G = RMV.GEO, out = [];
  for (let i = 0; i < G.NCH; i++) {
    const y1 = RMV.nodeY(i * G.NPCH), y5 = RMV.nodeY(i * G.NPCH + 4);
    const top = y1 - G.BTOP, bottom = y5 + G.BBOT;
    const BM = RMV.biome(i, gid);
    const label = (i + 1) + '장 · ' + BM.ko;
    const range = (i * G.NPCH + 1) + '~' + (i * G.NPCH + 5);
    const tw1 = RMV.tw(label, G.LABEL_FS), tw2 = RMV.tw(range, G.RANGE_FS);
    const labelW = 10 + tw1 + 5 + tw2 + 10;
    const chest = (i === 1 || i === 3 || i === 5) ? { th: i === 1 ? 10 : i === 3 ? 30 : 50, x: G.W - 12 - 70, y: top + 8, w: 70, h: 24 } : null;
    out.push({ i: i, top: top, bottom: bottom, h: bottom - top, label: label, range: range, tw1: tw1, labelX: 16, labelY: top + 8, labelW: labelW, chest: chest, biome: BM, props: [] });
  }
  return out;
};
/* 길 밖 여백 소품 배치: 노드(반지름+12)·점선 길(반폭 12+여유)·챕터 칩·다른 소품과 모두 겹치지 않는 자리를 결정적으로 고른다 */
RMV._propCache = RMV._propCache || {};
RMV.placeProps = function(gid, chapters, nodes, poly, marker){
  const G = RMV.GEO, TH = RMV.theme(gid), PS = G.PROP, PR = PS / 2, pool = TH.pool || [];
  const blocked = nodes.map(n => ({ x: n.x, y: n.y }));
  chapters.forEach((c, ci) => {
    const local = blocked.filter(n => n.y >= c.top - 12 && n.y <= c.bottom + 12);
    const picked = [];
    for (let s = 0; s < 2; s++) {
      let best = null;
      for (let y = c.top + 44 + PR; y <= c.bottom - 8 - PR; y += 3) {
        for (let x = 24 + PR; x <= G.W - 24 - PR; x += 4) {
          let clr = 1e9;
          for (let k = 0; k < local.length; k++) { const n = local[k]; const d = Math.hypot(x - n.x, y - n.y) - (G.R + 12) - PR; if (d < clr) clr = d; }
          const dp = RMV.distPoly(poly, x, y, 44) - 12 - PR; if (dp < clr) clr = dp;
          for (let k = 0; k < picked.length; k++) { const p = picked[k]; const d = Math.hypot(x - p.x, y - p.y) - PS; if (d < clr) clr = d; }
          if (!(x + PR < c.labelX - 8 || x - PR > c.labelX + c.labelW + 8 || y + PR < c.labelY - 6 || y - PR > c.labelY + 30)) clr = Math.min(clr, -1);
          if (c.chest) { const ch = c.chest; if (!(x + PR < ch.x - 4 || x - PR > ch.x + ch.w + 4 || y + PR < ch.y - 4 || y - PR > ch.y + ch.h + 4)) clr = Math.min(clr, -1); }
          /* v126: 주인공 마커 핀·현재 태그와도 겹치지 않게 */
          if (marker) { const dm = Math.hypot(x - marker.x, y - marker.y) - (PR + RMV.HERO.R + 4); if (dm < clr) clr = dm; const hb = { x0: marker.x - RMV.HERO.TAG_W / 2, x1: marker.x + RMV.HERO.TAG_W / 2, y0: marker.y + RMV.HERO.TAG_Y0, y1: marker.y + RMV.HERO.TAG_Y1 }; const dt = RMV.boxDist(hb, x, y) - PR - 3; if (dt < clr) clr = dt; }
          if (!best || clr > best.clr) best = { clr: clr, x: x, y: y };
        }
      }
      if (best && best.clr > 2) picked.push({ x: best.x, y: best.y, src: pool[(ci * 2 + s) % pool.length] });
    }
    c.props = picked.map(p => ({ src: p.src, x: p.x, y: p.y, size: PS }));
  });
  return chapters;
};
/* ================================================================ v126 주인공 마커(현재 단계 노드 위 둥근 핀)
   #60497·#60499 승철님 "각 게임에 주인공이 거기에 올라와 있어야지"
   — 현재 클래스 초상화(assets/heroes/portrait/<cls>.webp)를 둥근 핀에 담고, 노드 숫자·별·잠금·점선 길·
     챕터 라벨 칩·상자·소품과 절대 겹치지 않는 오프셋을 결정적으로 고른다. */
/* v139: 주인공 마커가 지도 카드(둥근 모서리 20px · overflow hidden) 밖으로 잘리지 않도록
   태그·핀 박스의 카드 안쪽 안전 여백(뷰박스 단위) — 어느 노드(1~30단계)에서도 100% 카드 안쪽. */
RMV.HERO = { R: 14.5, TAG_W: 32, TAG_H: 15, TAG_Y0: -28.5, TAG_Y1: -13.5, SAFE: { side: 12, top: 8, bottom: 8 } };
RMV.boxDist = function(bx, px, py){
  const dx = Math.max(bx.x0 - px, 0, px - bx.x1), dy = Math.max(bx.y0 - py, 0, py - bx.y1);
  return Math.hypot(dx, dy);
};
RMV.boxGap = function(a, b){ return Math.max(a.x0 - b.x1, b.x0 - a.x1, a.y0 - b.y1, b.y0 - a.y1); };
RMV.heroBox = function(mx, my){ const H = RMV.HERO; return { x0: mx - H.TAG_W / 2, x1: mx + H.TAG_W / 2, y0: my + H.TAG_Y0, y1: my + H.TAG_Y1 }; };
RMV.heroClear = function(mx, my, nodes, chaps, poly){
  const H = RMV.HERO; const box = RMV.heroBox(mx, my); let clr = 1e9;
  const put = (d) => { if (d < clr) clr = d; };
  nodes.forEach(n => {
    put(Math.hypot(mx - n.x, my - n.y) - H.R - n.r - (n.cur ? 7 : 2)); /* 현재 노드 펄스 링(r≈27) 밖으로 */
    put(RMV.boxDist(box, n.x, n.y) - n.r - 2);                           /* 태그 ↔ 노드 숫자 원 */
    if (n.done) {
      const sb = { x0: n.x - 17, x1: n.x + 17, y0: n.y + 16, y1: n.y + 44 };
      put(RMV.boxDist(sb, mx, my) - H.R - 2);
      put(RMV.boxGap(box, sb) - 2);
    }
  });
  let dp = 1e9, db = 1e9;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]; const d = Math.hypot(mx - p.x, my - p.y); if (d < dp) dp = d;
    const d2 = RMV.boxDist(box, p.x, p.y); if (d2 < db) db = d2;
  }
  put(dp - H.R - 12.5); /* 점선 길 리본(반폭 11.5) 밖 */
  put(db - 12.5);
  chaps.forEach(c => {
    const lb = { x0: c.labelX - 2, x1: c.labelX + c.labelW + 2, y0: c.labelY - 2, y1: c.labelY + 30 };
    put(RMV.boxDist(lb, mx, my) - H.R - 2);
    put(RMV.boxGap(box, lb) - 2);
    if (c.chest) {
      const ch = c.chest, cb = { x0: ch.x - 2, x1: ch.x + ch.w + 2, y0: ch.y - 2, y1: ch.y + ch.h + 2 };
      put(RMV.boxDist(cb, mx, my) - H.R - 2);
      put(RMV.boxGap(box, cb) - 2);
    }
  });
  /* v139: 카드(지도) 가장자리 안전 여백 — 태그 박스·핀 원이 둥근 카드 밖으로 잘리지 않는다.
     (1장 1단계처럼 왼쪽 끝 노드는 안전 여백이 없으면 태그 x0=8 로 카드 테두리에 붙었다.) */
  const SW = RMV.GEO.W, SF = H.SAFE;
  put(box.x0 - SF.side);
  put((SW - SF.side) - box.x1);
  put(box.y0 - SF.top);
  const SVH = chaps.length ? chaps[chaps.length - 1].bottom + 14 : 0;
  if (SVH) put((SVH - SF.bottom) - (my + H.R));
  return clr;
};
RMV.heroMarkerAt = function(gid, nodes, stage, chaps, poly){
  const idx = Math.max(0, Math.min(29, (+stage || 1) - 1));
  const p = nodes[idx]; const sx = p.x <= RMV.GEO.CX ? 1 : -1;
  /* 선호 순서: 노드 바로 위·안쪽(중앙) 방향 → 챕터 첫 노드는 라벨 칩을 피해 낮게 → 바깥쪽/먼 대안.
     앞에서부터 '겹침 없이(clearance ≥ 2.5) 붙어 있는' 첫 자리를 고른다 — 멀리 떠내려가지 않게. */
  const offs = [
    [0, -50], [sx * 10, -50], [-sx * 10, -50], [sx * 22, -42], [sx * 30, -36], [sx * 36, -28], [sx * 42, -18], [sx * 46, -8],
    [sx * 16, -46], [sx * 34, -46], [sx * 44, -30], [sx * 50, -16], [sx * 40, -40], [sx * 24, -52],
    [-sx * 30, -36], [-sx * 36, -28], [-sx * 42, -18], [-sx * 44, -8], [-sx * 44, -6], [-sx * 16, -46],
    [-sx * 46, -8], [-sx * 50, -16], [-sx * 34, -46], [-sx * 40, -40], [-sx * 24, -52], [-sx * 52, -28],
    [sx * 54, -10], [sx * 10, -58], [-sx * 10, -58], [sx * 50, -40],
    /* v139: 1장 1단계처럼 왼쪽 끝 노드가 카드 안전 여백에 막혀 후보가 모두 2.5 미만이던 자리 —
       노드 오른쪽 살짝 위(안쪽) 자리 (전 게임 공통, 겹침 0 · 안전 여백 46 이상) */
    [sx * 46, -4], [sx * 46, 2], [sx * 48, 4]
  ];
  const SW = RMV.GEO.W, SF = RMV.HERO.SAFE, HW = RMV.HERO.TAG_W / 2, HR = RMV.HERO.R;
  const SVH = chaps.length ? chaps[chaps.length - 1].bottom + 14 : 0;
  /* 최종 안전 클램프 — 어떤 경우에도 태그·핀이 카드 안쪽(안전 여백)을 벗어나지 않는다 */
  const clampCand = (c) => {
    const x = Math.max(SF.side + HW, Math.min(SW - SF.side - HW, c.x));
    let y = Math.max(SF.top - RMV.HERO.TAG_Y0, c.y);
    if (SVH) y = Math.min(SVH - SF.bottom - HR, y);
    return (x === c.x && y === c.y) ? c : { x: r1(x), y: r1(y), clr: c.clr, k: c.k };
  };
  let best = null;
  for (let k = 0; k < offs.length; k++) {
    const o = offs[k]; const mx = r1(p.x + o[0]), my = r1(p.y + o[1]);
    const c = RMV.heroClear(mx, my, nodes, chaps, poly);
    const cand = { x: mx, y: my, clr: c, k: k };
    if (c >= 2.5) return clampCand(cand);
    if (!best || c > best.clr + 0.001) best = cand;
  }
  return clampCand(best);
};

RMV.layout = function(gid, stars, best){
  const G = RMV.GEO;
  stars = stars || {};
  const clearedStages = Object.keys(stars).filter(k => (+k >= 1 && +k <= 30) && (stars[k] || 0) > 0).map(k => +k);
  const clearedN = clearedStages.length;
  const maxCleared = clearedN ? Math.max.apply(null, clearedStages) : 0;
  const bestReal = +best || 0;
  const best30 = Math.max(0, Math.min(30, bestReal));
  const unlockedMax = Math.min(30, Math.max(1, maxCleared + 1));
  const nextStage = bestReal >= 30 ? 30 : Math.min(unlockedMax, best30 + 1);
  const nodes = [];
  for (let k = 0; k < 30; k++) {
    const n = k + 1, st = Math.max(0, Math.min(3, +(stars[n] || 0)));
    const lock = n > unlockedMax, cur = !lock && !(st > 0) && n === nextStage;
    nodes.push({ n: n, x: r1(RMV.nodeX(k)), y: r1(RMV.nodeY(k)), ch: Math.floor(k / G.NPCH), j: k % G.NPCH, st: st, done: st > 0, lock: lock, cur: cur, r: cur ? G.RCUR : G.R });
  }
  const chapters = RMV.chapters(gid);
  const poly = RMV.sample(nodes.map(n => ({ x: n.x, y: n.y })));
  const heroMarker = RMV.heroMarkerAt(gid, nodes, nextStage, chapters, poly);
  const prevStage = Math.max(1, nextStage - 1);
  const heroFrom = prevStage === nextStage ? heroMarker : RMV.heroMarkerAt(gid, nodes, prevStage, chapters, poly);
  const ck = gid + '|' + chapters.map(c => c.labelW.toFixed(0)).join(',') + '|' + nextStage;
  if (RMV._propCache[ck]) {
    const cc = RMV._propCache[ck];
    chapters.forEach((c, i) => { c.props = cc[i].map(p => ({ src: p.src, x: p.x, y: p.y, size: p.size })); });
  } else {
    RMV.placeProps(gid, chapters, nodes, poly, heroMarker);
    RMV._propCache[ck] = chapters.map(c => c.props.map(p => ({ src: p.src, x: p.x, y: p.y, size: p.size })));
  }
  const VH = chapters[chapters.length - 1].bottom + 14;
  return { gid: gid, theme: RMV.theme(gid), VW: G.W, VH: VH, nodes: nodes, chapters: chapters, poly: poly, nextStage: nextStage, curStage: nextStage, heroMarker: heroMarker, heroFrom: heroFrom, best: best30, bestReal: bestReal, clearedN: clearedN, maxCleared: maxCleared, unlockedMax: unlockedMax, starTotal: Object.keys(stars).reduce((a, k) => (+k >= 1 && +k <= 30 ? a + Math.max(0, Math.min(3, +(stars[k] || 0))) : a), 0) };
};
RMV.CSS = [
'html body #v101Roadmap.v117-rm{ z-index:120!important; background:rgba(24,38,36,.56)!important; }',
'html body #v101Roadmap.v117-rm .v101-rm-sheet{ background:#FCFAF7!important; border:0!important; border-radius:26px!important; box-shadow:0 12px 36px rgba(10,30,28,.30)!important; }',
'html body #v101Roadmap.v117-rm .v101-rm-head{ background:#FCFAF7!important; border-bottom:1px solid #ECE7DF!important; }',
'html body #v101Roadmap.v117-rm .v101-rm-body{ padding:8px 10px 12px!important; gap:8px!important; }',
'html body #v101Roadmap.v117-rm .v101-rm-badge b{ color:#1E5B52!important; font-family:var(--cln-font)!important; font-size:18px!important; font-weight:900!important; }',
'html body #v101Roadmap.v117-rm .v101-rm-badge span{ color:#6E787C!important; font-family:var(--cln-font)!important; font-size:12px!important; font-weight:700!important; }',
'html body #v101Roadmap.v117-rm .v101-rm-stats span{ background:#F1EDE6!important; border:0!important; border-radius:999px!important; padding:4px 9px!important; color:#1E5B52!important; font-family:var(--cln-font)!important; font-size:11.5px!important; font-weight:800!important; }',
'html body #v101Roadmap.v117-rm .v101-rm-stats .rm-ic img{ width:14px!important; height:14px!important; object-fit:contain!important; display:block!important; }',
'html body #v101Roadmap.v117-rm .v101-rm-map{ border:0!important; border-radius:20px!important; background:#EDE5D6!important; box-shadow:inset 0 2px 8px rgba(20,44,40,.12)!important; padding:0!important; }',
'html body #v101Roadmap.v117-rm .v117-rm-svg{ display:block!important; width:100%!important; height:auto!important; }',
'html body #v101Roadmap.v117-rm .v117-rm-svg text{ font-family:var(--cln-font)!important; user-select:none!important; -webkit-user-select:none!important; }',
'html body #v101Roadmap.v117-rm .v117-rm-svg{ -webkit-tap-highlight-color:transparent!important; }',
'html body #v101Roadmap.v117-rm .v117-rm-node{ cursor:pointer!important; }',
'html body #v101Roadmap.v117-rm .v117-rm-node.lock{ cursor:default!important; }',
'html body #v101Roadmap.v117-rm .v117-rm-node.cur .v117-node-halo{ animation:v117RmHalo 1.5s ease-in-out infinite!important; }',
'html body #v101Roadmap.v117-rm .v117-rm-node.cur .v117-node-pulse{ animation:v117RmSpin 9s linear infinite!important; transform-origin:0 0!important; }',
'html body #v101Roadmap.v117-rm .v117-dotpath{ animation:v117RmDash 1.5s linear infinite!important; }',
'@keyframes v117RmDash{ to{ stroke-dashoffset:-22.2; } }',
'@keyframes v117RmHalo{ 0%,100%{ opacity:.6; } 50%{ opacity:1; } }',
'@keyframes v117RmSpin{ to{ transform:rotate(360deg); } }',
'html body #v101Roadmap.v117-rm .v117-rm-hero .v117-hero-bob{ animation:v117HeroBob 1.9s ease-in-out infinite!important; }',
'html body #v101Roadmap.v117-rm .v117-rm-hero .v117-hero-pulse{ animation:v117HeroPulse 1.8s ease-out infinite!important; transform-origin:0 0!important; }',
'html body #v101Roadmap.v117-rm .v117-rm-hero .v117-hero-pulse2{ animation-delay:.9s!important; }',
'@keyframes v117HeroBob{ 0%,100%{ transform:translateY(0px); } 50%{ transform:translateY(-2.4px); } }',
'@keyframes v117HeroPulse{ 0%{ transform:scale(.9); opacity:.9; } 72%{ transform:scale(1.55); opacity:0; } 100%{ transform:scale(1.55); opacity:0; } }',
'html body #v101Roadmap.v117-rm .v101-rm-foot{ padding:2px 2px 0!important; }',
'html body #v101Roadmap.v117-rm .v101-rm-play{ background:#109386!important; background-image:none!important; color:#fff!important; border:0!important; border-radius:16px!important; box-shadow:0 3px 0 #095C55!important; padding:13px 10px!important; font-family:var(--cln-font)!important; font-size:16.5px!important; font-weight:900!important; }',
'html body #v101Roadmap.v117-rm .v101-rm-play:active{ transform:translateY(2px)!important; box-shadow:0 0 0 #095C55!important; }',
'html body #v101Roadmap.v117-rm .v101-rm-play .ico svg{ width:18px!important; height:18px!important; }',
/* v135(#43832·#62597·#62618): 클리어 보상 1줄 · 누적 보상 띠 · 별 상자 보상 팝업 */
'html body #v101Roadmap.v117-rm .v101-rm-foot{ display:flex!important; flex-direction:column!important; gap:6px!important; padding:0 0 2px!important; }',
'html body #v101Roadmap.v117-rm .v101-rm-play{ width:100%!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-rw{ display:flex!important; align-items:center!important; justify-content:center!important; gap:5px!important; flex-wrap:nowrap!important; min-width:0!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-rw-lab{ flex:none!important; font-family:var(--cln-font)!important; font-size:11px!important; font-weight:900!important; color:#1E5B52!important; white-space:nowrap!important; letter-spacing:-.2px!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-chip{ flex:none!important; display:inline-flex!important; align-items:center!important; gap:3px!important; padding:5px 10px!important; line-height:1.3!important; word-break:keep-all!important; white-space:nowrap!important; background:#F1EDE6!important; border:0!important; border-radius:999px!important; font-family:var(--cln-font)!important; font-size:11px!important; font-weight:800!important; color:#1E5B52!important; box-sizing:border-box!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-chip img{ width:14px!important; height:14px!important; object-fit:contain!important; display:block!important; flex:none!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-chip.lead{ background:#0F766E!important; color:#FFFFFF!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-pity{ display:flex!important; flex-direction:column!important; gap:4px!important; padding:6px 10px 7px!important; background:#EEF6F2!important; border:0!important; border-radius:14px!important; box-sizing:border-box!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-pity-row{ display:flex!important; align-items:center!important; gap:6px!important; min-width:0!important; flex-wrap:nowrap!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-pity-lab{ flex:none!important; font-family:var(--cln-font)!important; font-size:11px!important; font-weight:900!important; color:#0F766E!important; white-space:nowrap!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-pity .v135-rm-chip{ background:#FFFFFF!important; color:#1E5B52!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-pity-rem{ flex:none!important; margin-left:auto!important; font-family:var(--cln-font)!important; font-size:11px!important; font-weight:900!important; color:#0F766E!important; white-space:nowrap!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-pity-bar{ height:4px!important; border-radius:999px!important; background:rgba(15,118,110,.14)!important; overflow:hidden!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-pity-bar i{ display:block!important; height:100%!important; border-radius:999px!important; background:#109386!important; }',
'html body #v101Roadmap.v117-rm .v117-rm-chest{ cursor:pointer!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop{ position:fixed!important; inset:0!important; z-index:9!important; display:none!important; align-items:center!important; justify-content:center!important; padding:24px!important; background:rgba(14,36,33,.46)!important; box-sizing:border-box!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop.on{ display:flex!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-card{ position:relative!important; width:min(88vw,330px)!important; background:#FCFAF7!important; border-radius:22px!important; box-shadow:0 14px 40px rgba(10,30,28,.32)!important; padding:16px 14px 12px!important; box-sizing:border-box!important; display:flex!important; flex-direction:column!important; gap:10px!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-x{ position:absolute!important; top:8px!important; right:8px!important; width:30px!important; height:30px!important; border:0!important; border-radius:999px!important; background:#F1EDE6!important; color:#1E5B52!important; font-family:var(--cln-font)!important; font-size:14px!important; font-weight:900!important; line-height:1!important; cursor:pointer!important; padding:0!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-head{ display:flex!important; flex-direction:column!important; gap:2px!important; padding-right:30px!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-head b{ font-family:var(--cln-font)!important; font-size:17px!important; font-weight:900!important; color:#1E5B52!important; line-height:1.2!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-head span{ font-family:var(--cln-font)!important; font-size:12px!important; font-weight:800!important; color:#0F766E!important; line-height:1.3!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-list{ display:flex!important; flex-direction:column!important; gap:6px!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-row{ display:flex!important; align-items:center!important; gap:8px!important; padding:7px 9px!important; border-radius:14px!important; background:#F4F0E9!important; box-sizing:border-box!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-row.sel{ background:#EEF6F2!important; box-shadow:inset 0 0 0 1.6px #109386!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-row.done{ background:#FFF6DE!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-chest{ width:30px!important; height:30px!important; object-fit:contain!important; display:block!important; flex:none!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-tx{ display:flex!important; flex-direction:column!important; gap:1px!important; min-width:0!important; flex:1 1 auto!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-tx b{ font-family:var(--cln-font)!important; font-size:12px!important; font-weight:900!important; color:#1E5B52!important; line-height:1.25!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-tx span{ font-family:var(--cln-font)!important; font-size:12.5px!important; font-weight:800!important; color:#3E4A4D!important; line-height:1.3!important; word-break:keep-all!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-st{ flex:none!important; font-style:normal!important; font-family:var(--cln-font)!important; font-size:11px!important; font-weight:900!important; color:#0F766E!important; white-space:nowrap!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-row.done .v135-rm-cpop-st{ color:#B45309!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-note{ margin:0!important; font-family:var(--cln-font)!important; font-size:11px!important; font-weight:700!important; color:#6E787C!important; line-height:1.4!important; word-break:keep-all!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-ok{ width:100%!important; border:0!important; border-radius:14px!important; background:#109386!important; color:#FFFFFF!important; font-family:var(--cln-font)!important; font-size:14.5px!important; font-weight:900!important; padding:10px 8px!important; cursor:pointer!important; box-shadow:0 3px 0 #095C55!important; }',
/* 좁은 화면(≤370) 또는 칩 4개(첫 클리어 보너스 포함)는 타이포를 한 단계 조여 1줄 고정 */
'html body #v101Roadmap.v117-rm .v135-rm-rw.many{ gap:4px!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-rw.many .v135-rm-rw-lab{ font-size:10px!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-rw.many .v135-rm-chip{ font-size:10px!important; padding:4px 7px!important; gap:2px!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-rw.many .v135-rm-chip img{ width:12px!important; height:12px!important; }',
'@media (max-width:370px){ html body #v101Roadmap.v117-rm .v135-rm-rw{ gap:4px!important; } html body #v101Roadmap.v117-rm .v135-rm-rw .v135-rm-rw-lab{ font-size:10px!important; } html body #v101Roadmap.v117-rm .v135-rm-rw .v135-rm-chip{ font-size:10px!important; padding:4px 7px!important; gap:2px!important; } html body #v101Roadmap.v117-rm .v135-rm-rw .v135-rm-chip img{ width:12px!important; height:12px!important; } html body #v101Roadmap.v117-rm .v135-rm-pity-lab, html body #v101Roadmap.v117-rm .v135-rm-pity-rem{ font-size:10px!important; } html body #v101Roadmap.v117-rm .v135-rm-pity .v135-rm-chip{ font-size:10px!important; padding:4px 7px!important; } }'
].join('\n');
/* v126: 게임별 고유 패턴 모티프 — 물방울/나뭇잎/깃발 마름모/스프링클/등불 (챕터 band 위에 은은하게) */
RMV.motifShapes = function(kind, col){
  const c = esc(col);
  if (kind === 'leaf') return '<g fill="' + c + '"><path d="M8 6 q5 4 0 12 q-5 -8 0 -12 z"/><path d="M30 26 q5 4 0 12 q-5 -8 0 -12 z" opacity=".75"/><circle cx="34" cy="10" r="2.2"/><circle cx="12" cy="34" r="1.8"/></g>';
  if (kind === 'diamond') return '<g fill="' + c + '"><path d="M10 4 l5 6 -5 6 -5 -6 z"/><path d="M32 22 l6 7 -6 7 -6 -7 z" opacity=".75"/><path d="M22 14 l3.4 4 -3.4 4 -3.4 -4 z"/></g>';
  if (kind === 'sprinkle') return '<g fill="' + c + '"><rect x="7" y="8" width="12" height="3.4" rx="1.7" transform="rotate(-24 13 10)"/><rect x="26" y="14" width="11" height="3.4" rx="1.7" transform="rotate(32 31 16)" opacity=".8"/><circle cx="14" cy="30" r="2.6"/><rect x="26" y="34" width="10" height="3.2" rx="1.6" transform="rotate(-14 31 36)" opacity=".7"/></g>';
  if (kind === 'lantern') return '<g fill="' + c + '"><path d="M10 8 l5 6 -5 6 -5 -6 z"/><circle cx="10" cy="14" r="1.8" fill="#FFF9E6"/><path d="M32 24 l6 7 -6 7 -6 -7 z" opacity=".75"/><circle cx="32" cy="31" r="2" fill="#FFF9E6"/><path d="M30 8 l1.2 2.8 2.8 1.2 -2.8 1.2 -1.2 2.8 -1.2 -2.8 -2.8 -1.2 2.8 -1.2 z"/></g>';
  return '<g fill="' + c + '"><circle cx="12" cy="12" r="4"/><circle cx="32" cy="20" r="2.6" opacity=".8"/><circle cx="16" cy="34" r="2.2"/><circle cx="34" cy="40" r="3.4" opacity=".7"/></g>';
};
RMV.installStyle = function(){
  try {
    if (document.getElementById('v117RmStyle')) return;
    const st = document.createElement('style'); st.id = 'v117RmStyle'; st.textContent = RMV.CSS;
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
};
RMV.installStyle();
V101.rm = RMV;

/* ================================================================ v135(#43832·#62597 · #62618 "뭐 줘야 깨고싶지 보이게 하라고")
   단계 지도 보상 안내 — 숫자는 전부 실제 정산 코드에서 확인한 값만 쓴다.
   · 클리어 보상 1줄 = petland-data.js D.arcadeResult(코인) + petland-v96-meta.js 4기둥(오락실 티켓 1+★ · 조각) + 게임별 진화 사탕/버프 티켓/희귀 펫
   · 10/30/50 별 상자 = D.ARCADE_GAMES[gid].pityRewards[idx] — D.grantPity 로 실제 지급(누적 천장과 같은 보상 · 먼저 달성한 쪽 1회)
   · 누적 보상 띠 = D.arcadeCounter(gid) · def.pity([10,30,50], survival=[10,25,50]) · ag.claimed */
const RW_IMG = {
  coin: 'assets/icons/chibi/128/coin.png', candy: 'assets/icons/chibi/128/evo_candy.png', ticket: 'assets/icons/chibi/128/arcade_ticket.png',
  gem: 'assets/icons/chibi/128/gem.png', buff: 'assets/icons/chibi/128/buff_ticket.png', paw: 'assets/icons/chibi/128/paw.png',
  shop: 'assets/icons/chibi/128/furniture_gift.png', box: 'assets/icons/chibi/128/gift_box.png', aura: 'assets/icons/chibi/128/aura_shard.png',
  crown: 'assets/icons/chibi/128/crown_rank.png', trophy: 'assets/icons/chibi/128/trophy.png', star: 'assets/icons/chibi/128/star_gold.png'
};
const RW_PITY_ICO = { candy: 'candy', arcadeTicket: 'ticket', ticket: 'ticket', trophy: 'trophy', crown: 'crown', shop: 'shop', box: 'box', aura: 'aura', coin: 'coin', gem: 'gem' };
RMV.rwImg = function(k){ const src = RW_IMG[k] || RW_IMG.star; return '<img src="' + src + '?v=174" alt="" draggable="false">'; };
RMV.pityIco = function(iconKey){ return RW_PITY_ICO[iconKey] || 'star'; };
RMV.shortRwLabel = function(label){ return String(label == null ? '' : label).replace(/\s*「[^」]*」\s*/g, ' ').replace(/\s+/g, ' ').trim(); };
RMV.CHEST_AT = [10, 30, 50];
RMV.starTotal = function(stars){ let t = 0; for (let n = 1; n <= 30; n++) t += Math.max(0, Math.min(3, +(stars && stars[n]) || 0)); return t; };
/* 현재 도전 단계(playNext)를 클리어했을 때 실제로 받는 보상 — 최소(1★)~최대(3★) 범위. */
RMV.clearReward = function(gid, stage){
  const n = Math.max(1, Math.round(+stage || 1));
  const rwStage = n <= 30 ? n : 30 + Math.floor((n - 30) * 0.5);
  const g = (D.game) || {}; const ag = ((((g.arcade || {}).games) || {})[gid]) || {};
  const chips = []; let lead = null;
  /* ① 코인 — 승리 정산식의 최소값(점수·핫타임 ×2·오락실 마스터 보너스는 더 붙는다) */
  let coins = 0;
  if (gid === 'tileking') coins = (34 + n * 7) * (n % 5 === 0 ? 2 : 1);            /* + round(score/8) · 5의 배수 판 보너스 ×2 */
  else if (gid === 'aqua') coins = 30 + n * 6;                                       /* + round(score/22) + floor(초/10)*2 */
  else if (gid === 'rush') coins = 28 + n * 7;                                       /* + round(분대*1.5 + 처치*0.4) + 보너스 */
  else if (gid === 'survival') coins = 32 + n * 8 + (20 + rwStage * 5);              /* + round(처치*0.35) + 생존 보너스 */
  else if (gid === 'match3') coins = 30 + n * 8 + 10;                               /* + 10*★ + min(60, score/400) */
  if (coins) chips.push({ k: 'coin', txt: '코인 ' + coins + '+', title: '점수 · 핫타임 ×2 · 오락실 마스터 보너스로 더 늘어요' });
  /* ② 게임별 확정 보상 */
  if (gid === 'tileking' || gid === 'aqua' || gid === 'match3') {
    const ten = n % 10 === 0 ? 2 : 0;
    chips.push({ k: 'candy', txt: '사탕 ' + (1 + ten) + '~' + (4 + ten), title: '진화 사탕 · 별 1개=1 · 2개=2 · 3개=4' + (ten ? ' · 10단계 보너스 +2' : '') });
  }
  if (gid === 'rush') chips.push({ k: 'buff', txt: '버프티켓 +1', title: '별 3개로 클리어하면 버프 티켓 +1' });
  if (gid === 'survival') chips.push({ k: 'paw', txt: '희귀 펫', title: '아직 없는 희귀 펫 확정 · 모두 있으면 진화 사탕 +3' });
  /* ③ 공통 4기둥 — 오락실 티켓 1+별 (2~4) · tileking/aqua 5·15·25단계 첫 클리어는 +15 */
  const firstBonus = ((gid === 'tileking' || gid === 'aqua') && [5, 15, 25].indexOf(n) >= 0 && !(ag.milestone && ag.milestone[n])) ? 15 : 0;
  chips.push({ k: 'ticket', txt: '티켓 ' + (2 + firstBonus) + '~' + (4 + firstBonus), title: firstBonus ? '5·15·25단계 첫 클리어 기념 오락실 티켓 +15 포함!' : '별 1개=2 · 2개=3 · 3개=4' });
  /* ④ match3 5·15·25단계 첫 클리어 — 한정 카페 가구 「펫 디저트 진열대」 */
  if (gid === 'match3' && [5, 15, 25].indexOf(n) >= 0 && !(g.furniture && g.furniture.treatstand && g.furniture.treatstand.n > 0)) {
    lead = { k: 'shop', txt: '한정 가구', title: '첫 클리어 한정 카페 가구 「펫 디저트 진열대」' };
  }
  return { lead: lead, chips: chips };
};
RMV.pityModel = function(gid){
  const def = D.ARCADE_GAMES[gid] || {}; const ag = ((((D.game || {}).arcade || {}).games || {})[gid]) || {};
  const ths = def.pity || []; const rws = def.pityRewards || []; const claimed = ag.claimed || {};
  let counter = 0; try { counter = D.arcadeCounter ? D.arcadeCounter(gid) : (ag.clears || 0); } catch (e) { counter = 0; }
  let nextIdx = -1; for (let i = 0; i < ths.length; i++) { const rw = rws[i]; if (rw && !claimed[rw.id]) { nextIdx = i; break; } }
  const prevTh = nextIdx > 0 ? ths[nextIdx - 1] : 0;
  const nextTh = nextIdx >= 0 ? ths[nextIdx] : null;
  return {
    ths: ths, rws: rws, claimed: claimed, counter: counter, nextIdx: nextIdx, nextTh: nextTh, rw: nextIdx >= 0 ? rws[nextIdx] : null, prevTh: prevTh,
    rem: nextIdx >= 0 ? Math.max(0, nextTh - counter) : 0,
    pct: nextIdx >= 0 ? Math.max(0, Math.min(1, (counter - prevTh) / Math.max(1, nextTh - prevTh))) * 100 : 100,
    counterKo: def.counterKo || '클리어'
  };
};
RMV.pityStripHtml = function(gid){
  const P = RMV.pityModel(gid);
  if (P.nextIdx < 0) {
    return '<div class="v135-rm-pity done" data-rm-pity="done"><div class="v135-rm-pity-row"><span class="v135-rm-pity-lab">누적 보상</span>' +
      '<span class="v135-rm-chip">' + RMV.rwImg('trophy') + '누적 ' + P.ths.join('·') + P.counterKo + ' 보상 모두 획득!</span><span class="v135-rm-pity-rem">완료</span></div>' +
      '<div class="v135-rm-pity-bar"><i style="width:100%"></i></div></div>';
  }
  const rw = P.rw || {};
  return '<div class="v135-rm-pity" data-rm-pity="' + P.nextTh + '"><div class="v135-rm-pity-row">' +
    '<span class="v135-rm-pity-lab">누적 보상</span>' +
    '<span class="v135-rm-chip">' + RMV.rwImg(RMV.pityIco(rw.icon)) + esc(P.nextTh + P.counterKo + ' · ' + RMV.shortRwLabel(rw.label || '')) + '</span>' +
    '<span class="v135-rm-pity-rem">' + P.rem + P.counterKo + ' 남음</span></div>' +
    '<div class="v135-rm-pity-bar"><i style="width:' + P.pct.toFixed(0) + '%"></i></div></div>';
};
RMV.starChests = function(gid){
  const def = D.ARCADE_GAMES[gid] || {}; const rws = def.pityRewards || [];
  const ag = ((((D.game || {}).arcade || {}).games || {})[gid]) || {};
  const total = RMV.starTotal(ag.stars || {}); const claimed = ag.claimed || {};
  return RMV.CHEST_AT.map(function(th, i){
    const rw = rws[i] || null; const got = !!(rw && claimed[rw.id]);
    return { th: th, i: i, rw: rw, claimed: got, done: got || total >= th, left: Math.max(0, th - total) };
  });
};
function chestPopHtml(gid, th){
  const def = D.ARCADE_GAMES[gid] || {};
  const list = RMV.starChests(gid);
  const sel = list.filter(function(x){ return x.th === th; })[0] || list[0];
  const counterKo = def.counterKo || '클리어';
  const ths = def.pity || RMV.CHEST_AT;
  let rows = '';
  list.forEach(function(x){
    const state = x.claimed ? 'done' : (x.left > 0 ? 'wait' : 'ready');
    const opened = x.done;
    const ico = opened ? ('assets/artpack/milestones/' + (RMV.CHEST_ICON[x.th] || 'forest_chest.webp')) : 'assets/items/p1/wooden-chest.webp';
    rows += '<div class="v135-rm-cpop-row ' + state + (x.th === sel.th ? ' sel' : '') + '" data-th="' + x.th + '">' +
      '<img class="v135-rm-cpop-chest" src="' + ico + '?v=174" alt="" draggable="false">' +
      '<div class="v135-rm-cpop-tx"><b>' + x.th + ' 별 상자</b><span>' + esc(x.rw ? x.rw.label : '') + '</span></div>' +
      '<em class="v135-rm-cpop-st">' + (x.claimed ? '획득!' : (x.left > 0 ? x.left + '개 남음' : '열림!')) + '</em></div>';
  });
  return '<div class="v135-rm-cpop-card" role="dialog" aria-modal="true" aria-label="' + sel.th + ' 별 상자 보상">' +
    '<button type="button" class="v135-rm-cpop-x" data-rm-cpop-close aria-label="닫기"><svg class="v162-gl v162-gl-close" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button>' +
    '<div class="v135-rm-cpop-head"><b>' + sel.th + ' 별 상자</b><span>' + (sel.claimed ? '획득 완료!' : (sel.left > 0 ? '별 ' + sel.left + '개 더 모으면 자동 지급!' : '곧 지급!')) + '</span></div>' +
    '<div class="v135-rm-cpop-list">' + rows + '</div>' +
    '<p class="v135-rm-cpop-note">별 10·30·50개를 모으면 상자 보상이 자동으로 들어와요. 누적 ' + esc(ths.join('·') + counterKo) + ' 보상과 같은 보상이라 먼저 달성한 쪽에서 1회만 드려요.</p>' +
    '<button type="button" class="v135-rm-cpop-ok" data-rm-cpop-close>확인</button></div>';
}
function closeChestPop(){ const p = document.getElementById('v135RmChestPop'); if (p) { p.classList.remove('on'); p.setAttribute('aria-hidden', 'true'); p.innerHTML = ''; } }
function openChestPop(th){ const gid = RM_GID; const p = document.getElementById('v135RmChestPop'); if (!gid || !p) return; p.innerHTML = chestPopHtml(gid, th); p.classList.add('on'); p.setAttribute('aria-hidden', 'false'); }
/* 별 상자 실지급 — 별 10/30/50 도달 시 그 상자 보상(pityRewards[idx])을 D.grantPity 로 1회 지급.
   누적 천장(10/30/50클리어)과 같은 보상이라 ag.claimed[rw.id] 로 중복 지급을 막는다(먼저 달성한 쪽에서 1회). */
RMV.grantStarChests = function(gameId, out){
  try {
    const def = D.ARCADE_GAMES[gameId]; const rws = def && def.pityRewards; if (!rws || !rws.length) return out;
    const ag = D.game && D.game.arcade && D.game.arcade.games && D.game.arcade.games[gameId]; if (!ag) return out;
    const total = RMV.starTotal(ag.stars || {}); if (total < RMV.CHEST_AT[0]) return out;
    ag.claimed = ag.claimed || {};
    let changed = false;
    for (let i = 0; i < RMV.CHEST_AT.length; i++) {
      const rw = rws[i]; if (!rw || total < RMV.CHEST_AT[i]) continue;
      if (ag.claimed[rw.id]) continue;
      let gr = null; try { gr = D.grantPity ? D.grantPity(gameId, i, rw) : null; } catch (e) { gr = null; }
      if (!gr) continue; /* 지급 실패(미정의·예외) → claimed 표시 안 하고 다음 판에 재시도 */
      ag.claimed[rw.id] = true; changed = true;
      if (gr.pet) out.pet = gr.pet;
      out.grants = out.grants || []; out.grants.push(gr);
      if (out.pity && out.pity.claimed) out.pity.claimed[rw.id] = true;
    }
    if (changed) {
      try { if (out.pity && def.pity) out.pity.next = def.pity.filter(function(th, i){ const rw = rws[i]; return rw && !ag.claimed[rw.id]; })[0] || null; } catch (e) {}
      try { D.save && D.save(); } catch (e) {}
    }
  } catch (e) {}
  return out;
};
(function wrapArcadeResultV135(){
  const prev = D.arcadeResult;
  if (typeof prev !== 'function' || prev.__v135StarChest) return;
  const wrapped = function(gameId, res){
    const out = prev.apply(this, arguments);
    try { if (out && out.win) RMV.grantStarChests(gameId, out); } catch (e) {}
    return out;
  };
  wrapped.__v135StarChest = true;
  D.arcadeResult = wrapped;
})();

function ensureRoadmap(){
  let m = document.getElementById('v101Roadmap'); if (m) { m.classList.add('v117-rm'); RMV.installStyle(); return m; }
  m = document.createElement('div'); m.id = 'v101Roadmap'; m.className = 'v9-modal v101-rm-modal v117-rm'; m.setAttribute('aria-hidden', 'true');
  m.innerHTML = '<div class="v9-sheet glass v101-rm-sheet" role="dialog" aria-label="미니게임 단계">' +
    '<div class="sheet-head v101-rm-head"><button type="button" class="v9-back" data-v101-rm-close="1">← 닫기</button><div class="sheet-title"><b>미니게임 단계</b><span id="v101RmSub"></span></div><span class="sheet-band"></span></div>' +
    '<div id="v101RmBody" class="v101-rm-body"></div></div>' +
    '<div id="v135RmChestPop" class="v135-rm-cpop" aria-hidden="true"></div>';
  document.body.appendChild(m);
  RMV.installStyle();
  m.addEventListener('click', (e) => {
    const pop = document.getElementById('v135RmChestPop');
    if (pop && pop.classList.contains('on')) {
      if (e.target === pop || (e.target.closest && e.target.closest('[data-rm-cpop-close]'))) { closeChestPop(); return; }
    }
    const chest = e.target.closest && e.target.closest('[data-rm-chest]');
    if (chest) { openChestPop(+chest.getAttribute('data-rm-chest')); return; }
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
function closeRoadmap(){ const m = document.getElementById('v101Roadmap'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); } try { closeChestPop(); } catch (er) {} RM_GID = null; }
function roadmapHtml(gid){
  const def = D.ARCADE_GAMES[gid] || { ko: '오락실', counterKo: '클리어' };
  const meta = (D.V98 && D.V98.META && D.V98.META[gid]) || { short: def.ko, tag: '미니게임' };
  const ag = (D.game.arcade.games[gid] || { stars: {} }); const stars = ag.stars || {};
  const totalClears = D.arcadeCounter ? D.arcadeCounter(gid) : Object.keys(stars).filter(k => (stars[k] || 0) > 0).length;
  const L = RMV.layout(gid, stars, ag.best || 0);
  const G = RMV.GEO, TH = L.theme, deep = TH.deep || '#14532D';
  const starTotal = L.starTotal, curStage = L.curStage, nextStage = L.nextStage;
  /* v128: 지도 아래 [플레이] 목표 단계를 허브 [바로 플레이]와 1:1 통일 — v84 로 30단계 이후("계속")도 도전한다.
     · 30단계 이하: nextStage 그대로 'N단계 플레이!'
     · 30단계 이상(모두 클리어): 허브와 같은 best+1 'N단계 계속!' · 배지의 챕터도 5판 단위 6바이옴 순환 규칙(RUSH/타일/서바이벌과 동일)으로 계산 */
  const bestRealDisp = Math.max(0, L.bestReal || 0);
  const cont30 = bestRealDisp >= 30;
  const playNext = cont30 ? bestRealDisp + 1 : nextStage;
  const playLbl = cont30 ? (playNext + '단계 계속!') : (nextStage + '단계 플레이!');
  const VW = L.VW, VH = L.VH;
  const curCh = Math.max(0, Math.min(5, Math.floor((curStage - 1) / G.NPCH))), curBiome = RMV.biome(curCh, gid);
  const headCh = cont30 ? (Math.floor((playNext - 1) / G.NPCH) % 6) : curCh;
  const headBiome = RMV.biome(headCh, gid);
  let defs = '<defs>' +
    L.chapters.map(c => '<radialGradient id="v117NodeGlow' + c.i + '" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="' + c.biome.glow + '" stop-opacity=".98"/><stop offset="58%" stop-color="' + c.biome.glow + '" stop-opacity=".6"/><stop offset="100%" stop-color="' + c.biome.glow + '" stop-opacity="0"/></radialGradient>').join('') +
    '<linearGradient id="v117Shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFDF7" stop-opacity=".42"/><stop offset="0.2" stop-color="#FFFDF7" stop-opacity="0"/><stop offset="0.74" stop-color="#0B1E22" stop-opacity="0"/><stop offset="1" stop-color="#0B1E22" stop-opacity=".22"/></linearGradient>' +
    '<clipPath id="v117RmHeroClip"><circle r="' + r1(RMV.HERO.R - 2.2) + '"/></clipPath>';
  /* v126: 게임별 고유 패턴 모티프(챕터마다 soft 색) 6장 */
  const motifKind = TH.motif || (D.V98 && D.V98.GAME_MOTIF && D.V98.GAME_MOTIF[gid]) || 'bubble';
  defs += L.chapters.map((c, ci) => '<pattern id="v117Motif' + ci + '" width="44" height="44" patternUnits="userSpaceOnUse">' + RMV.motifShapes(motifKind, c.biome.soft) + '</pattern>').join('');
  /* v120(#59465): 챕터 경계 띠(능선/파도/구름) — 이전 챕터 seam 색 → 다음 챕터 seam 색 가로 그라디언트 */
  for (let s = 0; s < L.chapters.length - 1; s++) {
    defs += '<linearGradient id="v117Seam' + s + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + L.chapters[s].biome.seam + '"/><stop offset="1" stop-color="' + L.chapters[s + 1].biome.seam + '"/></linearGradient>';
  }
  defs += L.chapters.map(c => '<clipPath id="v117RmClip' + c.i + '"><rect x="' + G.PADX + '" y="' + r1(c.top) + '" width="' + G.BW + '" height="' + r1(c.h) + '" rx="22"/></clipPath>').join('');
  defs += '</defs>';
  /* 1) 챕터 배경 — v120: 챕터마다 완전히 다른 바이옴 일러스트(초원→숲→산호 바다→사막→설원→하늘섬 성) + 챕터 팔레트 스크림·테두리 */
  let bands = '';
  L.chapters.forEach(c => {
    const BM = c.biome;
    bands += '<g class="v117-rm-ch" data-ch="' + c.i + '" data-biome="' + BM.id + '">' +
      '<g clip-path="url(#v117RmClip' + c.i + ')">' +
        '<rect x="' + G.PADX + '" y="' + r1(c.top) + '" width="' + G.BW + '" height="' + r1(c.h) + '" fill="' + BM.chip + '"/>' +
        '<image class="v117-rm-bg" href="' + BM.bg + '?v=174" x="' + G.PADX + '" y="' + r1(c.top) + '" width="' + G.BW + '" height="' + r1(c.h) + '" preserveAspectRatio="xMidYMid slice"/>' +
        '<rect class="v117-rm-motif" x="' + G.PADX + '" y="' + r1(c.top) + '" width="' + G.BW + '" height="' + r1(c.h) + '" fill="url(#v117Motif' + c.i + ')" opacity=".42"/>' +
        '<rect x="' + G.PADX + '" y="' + r1(c.top) + '" width="' + G.BW + '" height="' + r1(c.h) + '" fill="url(#v117Shade)"/>' +
      '</g>' +
      '<rect x="' + G.PADX + '" y="' + r1(c.top) + '" width="' + G.BW + '" height="' + r1(c.h) + '" rx="22" fill="none" stroke="' + BM.ring + '" stroke-opacity=".55" stroke-width="1.6"/>' +
    '</g>';
  });
  /* 1b) 챕터 경계 전환 띠 — 두 챕터 사이 14px 틈에 물결/능선 모양 그라디언트 띠 */
  let seamSvg = '<g class="v117-rm-seams" aria-hidden="true">';
  for (let s = 0; s < L.chapters.length - 1; s++) {
    const a = L.chapters[s], b = L.chapters[s + 1];
    const y0 = r1(a.bottom + 1.5), y1 = r1(b.top - 1.5), ym = r1((a.bottom + b.top) / 2);
    const x0 = G.PADX + 16, x1 = G.W - G.PADX - 16, xm = r1((x0 + x1) / 2);
    const w1 = r1(x0 + (x1 - x0) * 0.25), w2 = r1(x0 + (x1 - x0) * 0.75);
    const d = 'M' + x0 + ' ' + ym + ' Q' + w1 + ' ' + r1(a.bottom + 0.5) + ' ' + xm + ' ' + ym + ' Q' + w2 + ' ' + r1(a.bottom + 0.5) + ' ' + x1 + ' ' + ym + ' L' + x1 + ' ' + r1(b.top - 2.5) + ' Q' + w2 + ' ' + r1(b.top - 1) + ' ' + xm + ' ' + r1(b.top - 2.5) + ' Q' + w1 + ' ' + r1(b.top - 1) + ' ' + x0 + ' ' + r1(b.top - 2.5) + ' Z';
    seamSvg += '<path class="v117-rm-seam" data-seam="' + s + '" d="' + d + '" fill="url(#v117Seam' + s + ')" opacity=".92"/>';
  }
  seamSvg += '</g>';
  /* 2) S자 곡선 점선 길 — 그림자 · 크림 트랙 · 밝은 중심 · v120: 챕터별 팔레트 점선(챕터 경계 넘어가는 마지막 한 칸 포함) · 클리어 구간 황금 트레일 */
  const pts = L.nodes.map(n => ({ x: n.x, y: n.y }));
  const dAll = RMV.pathD(pts);
  const dTrail = L.maxCleared >= 2 ? RMV.pathD(pts, Math.min(30, L.maxCleared)) : '';
  let dotSvg = '';
  L.chapters.forEach(c => {
    const a = c.i * G.NPCH, b = Math.min(29, c.i * G.NPCH + G.NPCH);
    const d = RMV.pathRange(pts, a, b);
    dotSvg += '<path class="v117-dotpath v117-dotpath-ch v117-dotpath-ch' + c.i + '" data-ch="' + c.i + '" d="' + d + '" fill="none" stroke="' + c.biome.dot + '" stroke-width="3.8" stroke-dasharray="0.1 11" stroke-linecap="round" stroke-linejoin="round" opacity=".92"/>';
  });
  let pathSvg = '<g class="v117-rm-path">' +
    '<path d="' + dAll + '" fill="none" stroke="rgba(16,40,36,.24)" stroke-width="23" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="' + dAll + '" fill="none" stroke="#FFE9BE" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="' + dAll + '" fill="none" stroke="#FFF9EA" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>' +
    dotSvg +
    (dTrail ? '<path d="' + dTrail + '" fill="none" stroke="#FFB300" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" opacity=".95"/>' : '') +
  '</g>';
  /* 3) 길 밖 여백 소품 */
  let propsSvg = '';
  L.chapters.forEach(c => { (c.props || []).forEach(p => { propsSvg += '<image class="v117-rm-prop" href="' + p.src + '?v=174" x="' + r1(p.x - p.size / 2) + '" y="' + r1(p.y - p.size / 2) + '" width="' + p.size + '" height="' + p.size + '" preserveAspectRatio="xMidYMid meet"/>'; }); });
  /* 4) 챕터 라벨 칩(챕터 팔레트 색) + 별 마일스톤 상자(10/30/50) */
  let chipsSvg = '';
  L.chapters.forEach(c => {
    const BM = c.biome;
    chipsSvg += '<g class="v117-rm-chchip"><rect x="' + c.labelX + '" y="' + r1(c.labelY) + '" width="' + r1(c.labelW) + '" height="24" rx="12" fill="' + BM.chip + '" stroke="' + BM.ring + '" stroke-opacity=".6" stroke-width="1.2"/>' +
      '<text x="' + (c.labelX + 11) + '" y="' + r1(c.labelY + 16.4) + '" font-family="var(--cln-font)" font-size="' + G.LABEL_FS + '" font-weight="900" fill="' + BM.deep + '">' + esc(c.label) + '</text>' +
      '<text x="' + r1(c.labelX + 11 + c.tw1 + 5) + '" y="' + r1(c.labelY + 16.1) + '" font-family="var(--cln-font)" font-size="' + G.RANGE_FS + '" font-weight="800" fill="' + BM.deep + '" opacity=".62">' + c.range + '</text></g>';
    if (c.chest) {
      const ch = c.chest, done = starTotal >= ch.th;
      const icon = done ? ('assets/artpack/milestones/' + (RMV.CHEST_ICON[ch.th] || 'forest_chest.webp')) : 'assets/items/p1/wooden-chest.webp';
      chipsSvg += '<g class="v117-rm-chest' + (done ? ' done' : '') + '" data-th="' + ch.th + '" data-rm-chest="' + ch.th + '" role="button" tabindex="0" aria-label="' + ch.th + ' 별 상자 보상 보기">' +
        '<rect x="' + ch.x + '" y="' + r1(ch.y) + '" width="' + ch.w + '" height="' + ch.h + '" rx="12" fill="' + (done ? 'rgba(255,252,245,.97)' : 'rgba(16,32,34,.58)') + '"/>' +
        '<image href="' + icon + '?v=174" x="' + (ch.x + 4) + '" y="' + r1(ch.y + 2) + '" width="20" height="20" preserveAspectRatio="xMidYMid meet"' + (done ? '' : ' opacity=".85"') + '/>' +
        '<text x="' + (ch.x + 27) + '" y="' + r1(ch.y + 16.4) + '" font-family="var(--cln-font)" font-size="10.5" font-weight="900" fill="' + (done ? BM.deep : '#FFFFFF') + '">' + ch.th + ' 별</text>' +
        '<text class="v117-chest-go" x="' + (ch.x + ch.w - 10) + '" y="' + r1(ch.y + 16.2) + '" text-anchor="middle" font-family="var(--cln-font)" font-size="11" font-weight="900" fill="' + (done ? BM.deep : '#FFFFFF') + '" opacity=".72">›</text></g>';
    }
  });
  /* 5) 30개 원형 노드 — v120: 챕터 팔레트로 링·글로우·숫자 색을 통일 (완료=챕터 링+황금 스트로크+별 3개 / 현재=챕터 링+펄스+글로우) */
  let nodeSvg = '';
  L.nodes.forEach(p => {
    const done = p.done, lock = p.lock, cur = p.cur, r = p.r, st = p.st;
    const BM = RMV.biome(p.ch, gid);
    nodeSvg += '<g class="v101-rm-node v117-rm-node' + (done ? ' done' : '') + (lock ? ' lock' : '') + (cur ? ' cur' : '') + '" data-rm-stage="' + p.n + '" data-chapter="' + (p.ch + 1) + '" transform="translate(' + p.x + ',' + p.y + ')" role="button" tabindex="0" aria-label="' + p.n + '단계' + (lock ? ' 잠김' : done ? ' 클리어' : cur ? ' 도전' : '') + '">';
    if (cur) {
      nodeSvg += '<circle class="v117-node-halo" r="34" fill="url(#v117NodeGlow' + p.ch + ')"/>';
      nodeSvg += '<circle class="v117-node-pulse" r="27" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-dasharray="4.5 5" opacity=".95"/>';
    }
    nodeSvg += '<ellipse cx="0" cy="' + r1(r * 0.82) + '" rx="' + r1(r * 0.82) + '" ry="' + r1(r * 0.28) + '" fill="rgba(10,26,24,.24)"/>';
    if (done) {
      nodeSvg += '<circle class="v117-node-ring" r="' + (r + 4.5) + '" fill="none" stroke="' + BM.ring + '" stroke-width="2.6" opacity=".95"/>';
      nodeSvg += '<circle r="' + r + '" fill="#FFFFFF" stroke="#F5A91E" stroke-width="3"/>';
    } else if (cur) {
      nodeSvg += '<circle class="v117-node-ring" r="' + r + '" fill="#FFFFFF" stroke="' + BM.ring + '" stroke-width="3.4"/>';
    } else if (lock) {
      nodeSvg += '<circle r="' + r + '" fill="rgba(10,24,30,.62)" stroke="rgba(255,255,255,.5)" stroke-width="1.8"/>';
    } else {
      nodeSvg += '<circle class="v117-node-ring" r="' + r + '" fill="#FFFFFF" stroke="' + BM.ring + '" stroke-width="2.4"/>';
    }
    if (lock) {
      /* v131: 선형 자물쇠 SVG → 치비 lock_gold PNG */
      nodeSvg += '<image class="v117-node-lock" href="assets/icons/chibi/128/lock_gold.png?v=174" x="-10.5" y="-13.5" width="21" height="21" preserveAspectRatio="xMidYMid meet"/>';
      nodeSvg += '<text y="12.6" text-anchor="middle" font-size="7.6" font-weight="800" fill="rgba(255,255,255,.85)" font-family="var(--cln-font)">' + p.n + '</text>';
    } else {
      nodeSvg += '<text y="' + (cur ? '5.9' : '5.2') + '" text-anchor="middle" font-size="' + (cur ? '16.5' : '13.8') + '" font-weight="900" fill="' + (cur ? BM.deep : '#1E2A2E') + '" font-family="var(--cln-font)">' + p.n + '</text>';
    }
    if (done) {
      for (let k = 0; k < 3; k++) nodeSvg += '<path d="M0 -5 L1.5 -1.5 L5.3 -1.5 L2.2 0.9 L3.3 4.4 L0 2.2 L-3.3 4.4 L-2.2 0.9 L-5.3 -1.5 L-1.5 -1.5 Z" transform="translate(' + ((k - 1) * 11.2) + ',' + r1(r + 10) + ') scale(.62)" fill="' + (k < st ? '#FFB300' : '#C9D2D8') + '" stroke="rgba(255,255,255,.95)" stroke-width="1.8" stroke-linejoin="round"/>';
    }
    nodeSvg += '</g>';
  });
  let svg = '<svg class="v101-rm-svg v117-rm-svg" viewBox="0 0 ' + VW + ' ' + VH + '" role="img" aria-label="' + esc(meta.short || def.ko) + ' 미니게임 단계 30단계 지도">' + defs + bands + seamSvg + propsSvg + pathSvg + chipsSvg + nodeSvg;
  /* v126(#60497·#60499): 현재 단계 노드 위 내 주인공(현재 클래스 초상화) 둥근 핀 마커
     — 작은 그림자 + 현재 펄스 링 + 살짝 들썩임. 노드 숫자·별·잠금·점선·챕터 칩과 겹침 0 (RMV.heroMarkerAt 회피 배치). */
  const HERO_OK = { knight: 1, mage: 1, ranger: 1, barbarian: 1, rogue: 1, paladin: 1, ninja: 1, witch: 1, blackknight: 1, vampire: 1, druid: 1, cleric: 1 };
  let heroCls = 'knight'; try { const hc = D.game && D.game.hero && D.game.hero.cls; if (hc && HERO_OK[hc]) heroCls = hc; } catch (e) {}
  const heroUrl = 'assets/heroes/portrait/' + heroCls + '.webp';
  const mk = L.heroMarker, mkFrom = L.heroFrom || mk, HR = RMV.HERO.R, tagY0 = RMV.HERO.TAG_Y0;
  svg += '<g class="v101-rm-pet v117-rm-pet v117-rm-hero" id="v101RmPet" data-hero="' + esc(heroCls) + '" data-stage="' + curStage + '" data-hero-x="' + mk.x + '" data-hero-y="' + mk.y + '" data-hero-clr="' + r1(mk.clr) + '" style="transform:translate(' + mkFrom.x + 'px,' + mkFrom.y + 'px)" data-tx="' + mk.x + '" data-ty="' + mk.y + '">' +
    '<g class="v101-rm-pet-in">' +
      '<ellipse class="v117-hero-shadow" cx="0" cy="' + r1(HR + 1.5) + '" rx="9.5" ry="2.6" fill="rgba(10,26,24,.28)"/>' +
      '<g class="v117-hero-bob">' +
        '<circle class="v117-hero-pulse" r="' + HR + '" fill="none" stroke="' + curBiome.ring + '" stroke-width="2.6"/>' +
        '<circle class="v117-hero-pulse v117-hero-pulse2" r="' + HR + '" fill="none" stroke="' + curBiome.glow + '" stroke-width="2.2"/>' +
        '<circle cx="0" cy="0" r="' + HR + '" fill="#FFFFFF" stroke="' + curBiome.ring + '" stroke-width="2.8"/>' +
        '<image class="v117-hero-face" href="' + heroUrl + '?v=124" x="-12.3" y="-12.3" width="24.6" height="24.6" clip-path="url(#v117RmHeroClip)" preserveAspectRatio="xMidYMid slice"/>' +
        '<circle cx="0" cy="0" r="' + HR + '" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="1"/>' +
        '<g class="v117-hero-tag"><rect x="-16" y="' + tagY0 + '" width="32" height="15" rx="7.5" fill="' + curBiome.deep + '"/><text y="' + r1(tagY0 + 10.8) + '" text-anchor="middle" font-size="9" font-weight="900" fill="#FFFFFF">현재</text></g>' +
      '</g>' +
    '</g></g>';
  svg += '</svg>';
  /* 상단 요약 알약 — 보유 3D 컬러 아이콘 (별·트로피·사탕) */
  const RM_ICO = { star: 'assets/artpack/suika/star.webp', trophy: 'assets/icons/chibi/128/trophy.png', candy: 'assets/icons/chibi/128/evo_candy.png' };
  const rico = (k) => '<span class="ico rm-ic rm-ic-' + k + '" aria-hidden="true"><img src="' + RM_ICO[k] + '?v=174" alt="" draggable="false"></span>';
  const rwM = RMV.clearReward(gid, playNext);
  const rwChips = rwM.chips.map(function(c){
    return '<span class="v135-rm-chip v135-rm-chip-' + c.k + '"' + (c.title ? ' title="' + esc(c.title) + '"' : '') + '>' + RMV.rwImg(c.k) + esc(c.txt) + '</span>';
  }).join('');
  const rwLead = rwM.lead ? ('<span class="v135-rm-chip v135-rm-chip-' + rwM.lead.k + ' lead"' + (rwM.lead.title ? ' title="' + esc(rwM.lead.title) + '"' : '') + '>' + RMV.rwImg(rwM.lead.k) + esc(rwM.lead.txt) + '</span>') : '<span class="v135-rm-rw-lab">클리어 보상</span>';
  const rwLine = '<div class="v135-rm-rw' + (rwM.chips.length >= 4 || rwM.lead ? ' many' : '') + '" role="note" aria-label="' + esc(playNext + '단계 클리어 보상') + '">' + rwLead + rwChips + '</div>';
  const body = '<div class="v101-rm-top">' +
    '<div class="v101-rm-badge"><b>' + esc(meta.short || def.ko) + '</b><span>' + esc(headBiome.ko) + ' · ' + playNext + '단계 도전 중</span></div>' +
    '<div class="v101-rm-stats"><span>' + rico('star') + ' <b>' + starTotal + '</b>/90</span><span>' + rico('trophy') + ' 최고 <b>' + bestRealDisp + '</b>단계</span><span>' + rico('candy') + ' ' + esc(def.counterKo || '클리어') + ' <b>' + totalClears + '</b></span></div></div>' +
    '<div class="v101-rm-map v117-rm-map">' + svg + '</div>' +
    '<div class="v101-rm-foot">' + RMV.pityStripHtml(gid) + rwLine + '<button type="button" class="v101-rm-play" data-rm-go="' + playNext + '" data-rm-stage="' + playNext + '">' + UI.icon('gamepad') + ' ' + playLbl + '</button></div>';
  const pPrev = L.nodes[Math.max(0, nextStage - 2)], p0 = L.nodes[nextStage - 1];
  return { html: body, next: playNext, petFrom: pPrev, petTo: p0, petX: mk.x, petY: mk.y, hero: { cls: heroCls, x: mk.x, y: mk.y, from: mkFrom, clr: mk.clr }, vh: VH, layout: L };
}
V101.roadmapHtml = roadmapHtml;
V101.roadmapModel = function(gid, stars, best){ return RMV.layout(gid, stars, best); };
function openRoadmap(gid){
  if (!gid || !D.game || !D.game.arcade) return;
  RM_GID = gid;
  const m = ensureRoadmap();
  try {
    const out = roadmapHtml(gid);
    const sub = $('#v101RmSub'); if (sub) sub.textContent = (D.ARCADE_GAMES[gid] ? D.ARCADE_GAMES[gid].ko : '') + ' · 1~30단계 · 6개 챕터';
    const body = $('#v101RmBody'); if (body) body.innerHTML = out.html;
    try { closeChestPop(); } catch (er) {}
    m.classList.add('open'); m.setAttribute('aria-hidden', 'false');
    try { if (window.GameAudio && GameAudio.open) GameAudio.open(); } catch (er) {}
    setTimeout(() => {
      try {
        const pet = document.getElementById('v101RmPet'); if (!pet) return;
        pet.style.transform = 'translate(' + out.petX + 'px,' + out.petY + 'px)';
        pet.classList.add('hop');
        const map = m.querySelector('.v101-rm-map'); if (map) { const r = map.getBoundingClientRect(); map.scrollTop = Math.max(0, out.petY / out.vh * map.scrollHeight - r.height * 0.45); }
      } catch (er) {}
    }, 320);
  } catch (e) { console.error('[v101 roadmap]', e); }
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

/* ================================================================ 6) 몬스터 웨이브! — 조합식/버프 (v10.5: arcade-ui.evoStrip 이 초슬림 조합식+더보기 소유) */

/* ================================================================ 7) 몬스터 웨이브! — v149: 2D 아이템 아이콘 공중 스프라이트 전면 폐기 → 진짜 3D 궤적·리본·스파크
   #66252 "채찍 날아가는거 하아 ㅡㅡ 무슨 아이템 아이콘 그대로 날리냐"
   · v10.5 는 MASTER-ARTPACK-08 2D 아이템 아이콘(.webp)을 공중에 그대로 띄워 투사체·궤도·채찍·번개를 대신 그렸다 → 전면 폐기.
   · 무기 2D 아이콘 스프라이트 0: 화염구(boltPool) · 쌍도끼(axePool) · 화살(projMesh) · 성검(holySteel/holyGold) · 오라(spinOrbs·오로라)는
     petland-arcade.js 의 기존 3D 풀이 그대로 보이도록 v101 이 더 이상 숨기지 않는다.
   · v149 신규 True-3D:
       - 채찍: 뻗는 방향 곡선 3D 채찍 리본(뱅크드 테이퍼드 · 0.09s 휘둘러짐 → 0.22s 페이드) + 끝단 금빛 스냅 스파크(사면체 파편 + 방향성 옥타헤드론)
       - 번개 사슬: 체인 링크마다 24fps 프랙탈 3D 번개 스트립(CPL.V144VFX.strike) — 플레이어 → 적1 → 적2 …
       - 얼음창 · 단검: CPL.V144VFX 3D 무기 배치(빙결 크리스털 · 단검 InstancedMesh) — 2D 아이콘 대신 실제 3D 모델이 회전 비행
       - 초승달 부메랑: 3D 초승달 리본 메시(토러스 아크) 고속 회전 비행
   · 지상에 놓인 버프 음식 픽업(황금 붕어빵 · 매운 구이 · 달빛 수프)만 2D 스프라이트 유지(날아다니는 무기 아이콘이 아님). */
/* v168: 지상 픽업도 2D 텍스처 빌보드 폐지 → 각진 3D 메시(붕어빵=원반 · 구이=원뿔 · 수프=사발) + 소형 3D 광 오브.
   V101_ARTPACK 은 예전 2D 아이콘 경로 표 — 지금은 색/형태 참고용 메타데이터로만 남는다(런타임 텍스처 로드 0). */
const V101_ARTPACK = {
  'food-golden': 'assets/minigames/bungeo-golden.png', 'food-spicy': 'assets/artpack/mechanics/burnt_pastry.webp', 'food-soup': 'assets/artpack/extras/tea.webp'
};
const V101_FOOD3D = {
  'food-golden': { color: 0xFFD23A, glow: 0xFFE27A, kind: 'disc' },
  'food-spicy':  { color: 0xE8663A, glow: 0xFFA063, kind: 'cone' },
  'food-soup':   { color: 0x9FD8FF, glow: 0xDFF2FF, kind: 'bowl' },
  /* v170(#70482·#70487): 필드 자석(진공) 아이템 — 청록 마그넷 고리(토러스) + 밝은 글로우 */
  'food-magnet': { color: 0x4FD8FF, glow: 0xBFF3FF, kind: 'ring' }
};
/* 3D 풀 생성기 — 2D 스프라이트 풀(v101SpritePool) 대체. 키는 food-* 만 담는다. */
function v101FoodPool3D(S, key, n){
  S._v101 = S._v101 || {};
  if (!S._v101[key]) {
    const arr = [];
    for (let i = 0; i < n; i++) {
      const def = V101_FOOD3D[key] || V101_FOOD3D['food-golden'];
      let geo;
      if (def.kind === 'cone') geo = new THREE.ConeGeometry(0.26, 0.34, 6);
      else if (def.kind === 'bowl') geo = new THREE.CylinderGeometry(0.30, 0.20, 0.20, 8);
      else if (def.kind === 'ring') geo = new THREE.TorusGeometry(0.24, 0.085, 8, 16);
      else geo = new THREE.CylinderGeometry(0.30, 0.30, 0.10, 8);
      const grp = new THREE.Group(); grp.name = 'v101Food3D_' + key;
      const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: def.color, flatShading: true }));
      const glow = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), new THREE.MeshBasicMaterial({ color: def.glow, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.NormalBlending, toneMapped: false }));
      glow.renderOrder = 4;
      grp.add(mesh); grp.add(glow); grp.visible = false; S.scene.add(grp);
      grp.userData.v101 = { mesh: mesh, glow: glow };
      arr.push(grp);
    }
    S._v101[key] = arr;
  }
  return S._v101[key];
}

/* ---------- v149 True-3D 채찍 리본 (뻗는 방향 곡선 리본 · 0.09s 휘둘러짐 → 0.22s 페이드) ---------- */
const V149_WHIP = { life: 0.22, stretch: 0.09, fadeFrom: 0.115, segs: 14, pool: [], active: [], plays: 0, snaps: 0, maxActive: 6 };
const V149_WHIP_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const V149_WHIP_FS = [
  'uniform vec3 uColor; uniform float uOpacity; varying vec2 vUv;',
  'void main(){',
  '  float edge = 1.0 - abs(vUv.y * 2.0 - 1.0);',
  '  float core = pow(max(edge, 0.0), 3.0);',
  '  float tip = smoothstep(0.72, 1.0, vUv.x);',
  '  vec3 col = mix(uColor * 1.5, vec3(1.0), clamp(core * 0.85 + tip * 0.35, 0.0, 1.0));',
  '  float a = (0.14 + 0.86 * pow(max(edge, 0.0), 1.25)) * uOpacity * (0.35 + 0.65 * vUv.x);',
  '  if (a < 0.004) discard;',
  '  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));',
  '}'
].join('\n');
function v149WhipMakeMesh(){
  try {
    const T = THREE; if (!T || !T.BufferGeometry) return null;
    const N = V149_WHIP.segs; const pos = new Float32Array((N + 1) * 2 * 3), uv = new Float32Array((N + 1) * 2 * 2), idx = [];
    for (let i = 0; i <= N; i++) { const u = i / N; uv[i * 4] = u; uv[i * 4 + 1] = 0; uv[i * 4 + 2] = u; uv[i * 4 + 3] = 1; }
    for (let i = 0; i < N; i++) { const a0 = i * 2; idx.push(a0, a0 + 2, a0 + 1, a0 + 1, a0 + 2, a0 + 3); }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    geo.setIndex(idx);
    const mat = new T.ShaderMaterial({
      uniforms: { uColor: { value: new T.Color(0x7fe6ff) }, uOpacity: { value: 1 } },
      vertexShader: V149_WHIP_VS, fragmentShader: V149_WHIP_FS,
      transparent: true, depthWrite: false, depthTest: true, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false
    });
    const mesh = new T.Mesh(geo, mat);
    mesh.frustumCulled = false; mesh.renderOrder = 8; mesh.name = 'CPL_V149_WhipRibbon'; mesh.visible = false;
    mesh.userData = { isV149WhipRibbon: true, kind: 'whip-ribbon', segs: N };
    return mesh;
  } catch (e) { return null; }
}
/* 리본 정점 갱신 — 손잡이(y)에서 뻗는 방향(ang)으로 head 만큼 휘둘러 나간다. 가로 곡선 + 끝단 후크 + 뱅크드 폭(3D) */
function v149WhipRibbon(mesh, e, head){
  const T = THREE; if (!mesh || !mesh.geometry) return;
  const N = V149_WHIP.segs; const pos = mesh.geometry.attributes.position; if (!pos) return;
  const ux = Math.sin(e.ang), uz = Math.cos(e.ang);          /* 채찍이 뻗는 축 */
  const sx = Math.cos(e.ang), sz = -Math.sin(e.ang);         /* 가로(휘어지는) 축 */
  const bank = e.evolved ? 0.72 : 0.58; const cb = Math.cos(bank), sb = Math.sin(bank);
  /* 폭 방향 = 위(y) 를 가로축 둘레로 bank 만큼 기울인 입체 띠 — 평면 빌보드가 아니라 어느 카메라 각도에서도 두께가 보인다 */
  const bx = sx * sb, by = cb, bz = sz * sb;
  const Len = e.len * Math.max(0.02, head);
  for (let i = 0; i <= N; i++) {
    const u = i / N; const d = Len * u;
    const curve = Math.sin(u * Math.PI * 0.95) * e.bend + Math.pow(u, 4) * e.hook;   /* 가로로 활처럼 휘었다가 끝이 살짝 말리는 스냅 */
    const cx = e.x + ux * d + sx * curve;
    const cz = e.z + uz * d + sz * curve;
    const cy = e.y + 0.34 * Math.sin(u * Math.PI) - 0.22 * u * u + Math.sin(u * 10 + e.t * 38) * 0.035 * u;  /* 떠올랐다 내려앉는 궤적 + 살아있는 흔들림 */
    const env = Math.min(1, u * 6) * Math.pow(1 - u, 0.8);  /* 손잡이에서 두꺼워져 끝에서 뾰족하게 */
    const hw = e.width * env * 0.5;
    pos.setXYZ(i * 2, cx + bx * hw, cy + by * hw, cz + bz * hw);
    pos.setXYZ(i * 2 + 1, cx - bx * hw, cy - by * hw, cz - bz * hw);
  }
  pos.needsUpdate = true;
  try { mesh.geometry.computeBoundingSphere(); } catch (err) {}
}
/* v149 채찍 발사 훅 — petland-arcade.js 채찍 분기에서 호출 (뻗는 방향·길이·좌우 1:1) */
W.svWhipLash = function(S, o){
  if (!S || !S.scene || !o) return null;
  try {
    let mesh = V149_WHIP.pool.pop();
    if (!mesh) mesh = v149WhipMakeMesh();
    if (!mesh) return null;
    if (mesh.parent !== S.scene) S.scene.add(mesh);
    const evolved = !!o.evolved;
    const e = {
      mesh: mesh, scene: S.scene, t: 0, x: +o.x || 0, z: +o.z || 0, y: o.y != null ? +o.y : 0.98, ang: +o.ang || 0,
      len: Math.max(1.6, +o.len || 4.4), width: evolved ? 0.34 : 0.26,
      bend: (o.side || 1) * (evolved ? 0.92 : 0.8), hook: (o.side || 1) * (evolved ? 0.78 : 0.62),
      col: o.color != null ? o.color : 0x7fe6ff, evolved: evolved, snapped: false, hits: o.hits || 0
    };
    mesh.visible = true; mesh.material.uniforms.uColor.value.setHex(e.col); mesh.material.uniforms.uOpacity.value = 0.95;
    v149WhipRibbon(mesh, e, 0.06);
    V149_WHIP.active.push(e); V149_WHIP.plays++;
    while (V149_WHIP.active.length > V149_WHIP.maxActive) { const old = V149_WHIP.active.shift(); if (old.mesh) { old.mesh.visible = false; V149_WHIP.pool.push(old.mesh); } }
    return e;
  } catch (err) { return null; }
};
function v149WhipTick(S, dt){
  const arr = V149_WHIP.active; if (!arr.length) return;
  const V = D.V144VFX, V3 = D.V143VFX;
  for (let i = arr.length - 1; i >= 0; i--) {
    const e = arr[i];
    if (e.scene !== S.scene) { /* 다른 판의 잔여 리본 — 새 판 scene 으로 재부착하지 않고 회수 */ if (e.mesh) e.mesh.visible = false; V149_WHIP.pool.push(e.mesh); arr.splice(i, 1); continue; }
    e.t += dt;
    if (e.t >= V149_WHIP.life) { if (e.mesh) e.mesh.visible = false; V149_WHIP.pool.push(e.mesh); arr.splice(i, 1); continue; }
    const headRaw = Math.min(1, e.t / V149_WHIP.stretch);
    const head = 1 - Math.pow(1 - headRaw, 3);          /* 빠르게 휘둘러지며 끝에서 스냅 */
    v149WhipRibbon(e.mesh, e, head);
    const fade = e.t <= V149_WHIP.fadeFrom ? 1 : Math.max(0, 1 - (e.t - V149_WHIP.fadeFrom) / (V149_WHIP.life - V149_WHIP.fadeFrom));
    e.mesh.material.uniforms.uOpacity.value = 0.95 * fade;
    if (!e.snapped && headRaw >= 1) {
      e.snapped = true; V149_WHIP.snaps++;
      const ux = Math.sin(e.ang), uz = Math.cos(e.ang), sx = Math.cos(e.ang), sz = -Math.sin(e.ang);
      const curve = Math.sin(Math.PI * 0.95) * e.bend + e.hook;
      const tx = e.x + ux * e.len + sx * curve, tz = e.z + uz * e.len + sz * curve, ty = Math.max(0.35, e.y - 0.22);
      /* 끝단 금빛 스냅 스파크 — 3D 사면체 파편(CPL.V144VFX) + 방향성 옥타헤드론(CPL.V143VFX) + 별빛 */
      if (V && V.createSparkBurst) V.createSparkBurst({ x: tx, y: ty, z: tz, scene: S.scene }, 0xffe066, e.evolved ? 10 : 7);
      if (V3 && V3.sparks) V3.sparks(S.scene, tx, ty, tz, { count: e.evolved ? 8 : 5, color: 0xffd45e, dirX: ux, dirZ: uz, speed: 0.85, up: 1.1, life: 0.18, spread: 1.2 });
      if (S.fx && S.fx.burst) S.fx.burst(tx, ty, tz, { color: 0xffe9a8, count: e.hits ? 6 : 4, speed: 2.4, up: 1.3, size: 0.26, life: 0.22, tex: 'star_08' });
      if (V && V.shockwave && e.evolved) { try { V.shockwave(S.scene, tx, tz, { color: 0xffe066, r0: 0.15, r1: 1.15, life: 0.2, opacity: 0.75, y: ty }); } catch (er) {} }
    }
  }
}

/* ---------- v149 True-3D 번개 사슬 — 체인 링크마다 24fps 프랙탈 스트립 (CPL.V144VFX.strike) ---------- */
function v149Lightning3D(S){
  const zaps = S.zaps; if (!zaps || !zaps.length) return 0;
  const V = D.V144VFX; if (!V || !V.strike) return 0;
  const P = S.player || { x: 0, z: 0 }; let made = 0;
  for (let i = 0; i < zaps.length; i++) {
    const z = zaps[i]; if (!z || z._v149) continue; z._v149 = 1;
    const fx = z.fx != null ? z.fx : P.x, fz = z.fz != null ? z.fz : P.z;
    const seed = (((S.kills || 0) * 31 + i * 17 + Math.floor((S.t || 0) * 10)) | 0) + 7;
    const rec = V.strike(S.scene, { x: fx, y: 1.32, z: fz }, { x: z.x, y: 1.02, z: z.z }, { color: z.col != null ? z.col : 0xffe84a, width: 0.30, amp: 0.22, life: 0.24, seed: seed, sparks: 4 });
    if (rec) made++;
  }
  return made;
}

/* ---------- v149 True-3D 직선 투사체 (얼음창 · 단검) — CPL.V144VFX 3D 무기 배치(InstancedMesh) ---------- */
const _V149_M = { m: null, q: null, e: null, p: null, s: null };
function v149Straight3D(S, t){
  const V = D.V144VFX; if (!V || !V.getWeaponBatch) return 0;
  if (!_V149_M.m) _V149_M.m = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), s: new THREE.Vector3() };
  const m4 = _V149_M.m.m, q4 = _V149_M.m.q, e4 = _V149_M.m.e, p4 = _V149_M.m.p, s4 = _V149_M.m.s;
  const bs = S._v149Batch || (S._v149Batch = { ice: null, dagger: null });
  const cur = S._v149Cur || (S._v149Cur = []); cur.length = 0;
  let pushed = 0; const projs = S.projectiles || [];
  for (let i = 0; i < projs.length; i++) {
    const pr = projs[i]; if (pr.kind !== 'straight') continue;
    const key = pr.sub === 'ice' ? 'ice' : (pr.sub === 'dagger' ? 'dagger' : null); if (!key) continue;
    let b = bs[key];
    if (!b) { b = V.getWeaponBatch(key, 128, S.scene); if (!b || !b.push) continue; if (b.begin) b.begin(t); bs[key] = b; cur.push(key); }
    const meta = (V.WEAPON_META && V.WEAPON_META[key]) || {};
    const ang = Math.atan2(pr.vx || 0, pr.vz || 0);
    const spin = meta.spinZ != null ? meta.spinZ : 22;
    e4.set(Math.sin(t * 3.1 + i) * 0.2, ang, t * spin + i * 1.7); q4.setFromEuler(e4);
    const sc = (meta.scale || 1) * (key === 'ice' ? 1.05 : 1.0) * (pr.size > 1 ? 1.1 : 1);
    p4.set(pr.x, 0.94, pr.z); s4.set(sc, sc, sc); m4.compose(p4, q4, s4);
    if (b.push(m4)) pushed++;
  }
  for (let i = 0; i < cur.length; i++) { const b = bs[cur[i]]; if (b && b.commit) b.commit(t); }
  const prev = S._v149Prev || (S._v149Prev = []);
  for (let i = 0; i < prev.length; i++) { const k = prev[i]; if (cur.indexOf(k) >= 0) continue; const b = bs[k]; if (b && b.begin) { b.begin(t); if (b.commit) b.commit(t); } }
  S._v149Prev = cur.slice();
  return pushed;
}

/* ---------- v149 True-3D 초승달 부메랑 — 토러스 아크 3D 메시 고속 회전 비행 (2D 부메랑 아이콘 폐기) ---------- */
function v149BoomerangPool(S){
  if (S._v149Boom) return S._v149Boom;
  const out = [];
  try {
    const T = THREE; if (!T || !T.TorusGeometry) return null;
    const geo = new T.TorusGeometry(0.36, 0.075, 6, 18, Math.PI * 1.18);
    geo.rotateX(Math.PI / 2);                          /* 초승달을 수평면에 눕힌다 */
    const matMain = new T.MeshLambertMaterial({ color: 0x7fe0c8, emissive: 0x1f8f74, emissiveIntensity: 0.9 });
    const matEdge = new T.MeshBasicMaterial({ color: 0xeafff8, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
    for (let i = 0; i < 12; i++) {
      const g = new T.Group(); g.name = 'CPL_V149_Boomerang';
      const b1 = new T.Mesh(geo, matMain); g.add(b1);
      const b2 = new T.Mesh(geo, matEdge); b2.scale.setScalar(1.22); b2.position.y = 0.01; g.add(b2);
      g.visible = false; g.userData = { isV149Boomerang: true };
      S.scene.add(g); out.push(g);
    }
  } catch (e) { return null; }
  S._v149Boom = out; return out;
}
function v149Boomerang3D(S, t){
  const pool = v149BoomerangPool(S); if (!pool) return 0;
  let n = 0; const projs = S.projectiles || [];
  for (let i = 0; i < projs.length; i++) {
    const pr = projs[i]; if (pr.kind !== 'boom' || pr.sub !== 'boomerang' || n >= pool.length) continue;
    const g = pool[n++]; const u = Math.min(1, (pr.dist || 0) / Math.max(0.01, pr.maxD || 1));
    const arcY = Math.sin(u * Math.PI) * 1.35 + 0.45;
    g.visible = true; g.position.set(pr.x, arcY, pr.z);
    g.rotation.set(0.14, t * 17 + n * 1.3, Math.sin(t * 9 + n) * 0.16);
    g.scale.setScalar(1.1);
  }
  for (let i = n; i < pool.length; i++) if (pool[i].visible) pool[i].visible = false;
  return n;
}

function v101SurvivalVisuals(dt){
  const S = W.arcade && W.arcade.sv; if (!S || !S.scene || !S.cfg) return;
  const t = S.t; const P = S.player; const step = dt == null ? 0.016 : Math.max(0, Math.min(0.1, +dt || 0));
  /* v149: 더 이상 3D 풀(boltPool·axePool·spinOrbs·holySteel)을 숨기지 않는다 — 2D 아이콘 스프라이트가 진짜 3D 를 가리던 코드 제거 */
  const V = D.V144VFX;
  S._v149NoBox = !!(V && V.getWeaponBatch);          /* 얼음창·단검은 projMesh 상자 대신 3D 무기 배치로 (arcade.js svUpdateModels 가 참조) */
  if (S.projectiles) {
    try { v149Straight3D(S, t); } catch (e) {}
    try { v149Boomerang3D(S, t); } catch (e) {}
  }
  try { v149Lightning3D(S); } catch (e) {}
  try { v149WhipTick(S, step); } catch (e) {}
  /* v168: 버프 음식 픽업(황금 붕어빵 · 매운 구이 · 달빛 수프)도 3D 메시 — 2D Sprite 0 */
  const foods = S.foods || [];
  ['golden', 'spicy', 'soup', 'magnet'].forEach((kind) => {
    const key = 'food-' + kind; const list = [];
    for (let i = 0; i < foods.length; i++) if (foods[i].kind === kind) list.push(foods[i]);
    for (let i = 0; i < list.length; i++) {
      const g = v101FoodPool3D(S, key, Math.max(8, i + 1))[i]; if (!g) continue;
      g.visible = true; g.position.set(list[i].x, 0.62 + Math.sin(t * 4 + i * 1.3) * 0.12, list[i].z);
      g.rotation.y = t * 1.6 + i;
      const sc = 1.05 + 0.07 * Math.sin(t * 6 + i); g.scale.setScalar(sc);
      const ud = g.userData.v101; if (ud && ud.glow) ud.glow.rotation.y = -t * 2.2;
    }
    const pool = S._v101 && S._v101[key];
    if (pool) for (let i = list.length; i < pool.length; i++) if (pool[i].visible) pool[i].visible = false;
  });
}
try {
  const _arcadeUpdate = W.updateArcade;
  W.updateArcade = function(dt, input){
    const r = _arcadeUpdate.apply(this, arguments);
    try { if (W.arcade && W.arcade.active === 'survival') v101SurvivalVisuals(dt); } catch (e) {}
    return r;
  };
} catch (e) {}
V101.svVisuals = v101SurvivalVisuals;
V101.v149 = {
  artpack: V101_ARTPACK, whip: V149_WHIP,
  state: function(){
    return { whipActive: V149_WHIP.active.length, whipPlays: V149_WHIP.plays, whipSnaps: V149_WHIP.snaps, whipPool: V149_WHIP.pool.length,
      whipLife: V149_WHIP.life, whipStretch: V149_WHIP.stretch, artpackKeys: Object.keys(V101_ARTPACK),
      weaponArtpackKeys: Object.keys(V101_ARTPACK).filter(k => k.indexOf('food-') !== 0) };
  }
};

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
        '<button type="button" class="v101-rad-close" aria-label="닫기"><svg class="v162-gl v162-gl-close" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button>';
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
          /* v83: 초상화 없는 빈 칩(24px 빈 원)이 말풍선을 부풀리던 문제 — 초상화가 있을 때만 칩 삽입 */
          if (purl) { el.insertAdjacentHTML('afterbegin', '<i class="v101-say-chip"><img src="' + purl + '" alt=""></i>'); el.classList.add('v101-say', 'has-chip'); }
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
