/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v10.7 — ?v=107
   petland-v107.js
   ① 본게임 희귀·전설 공룡 펫 6종 도감·획득 연계 — assets/pets/dinos/*.glb (Quaternius Animated Dinosaur Pack · CC0 1.0, ?v=104 로드분 그대로 재사용 · 용량 추가 0!)
      · 도감 D.PETS / D.PET_KEYS 에 추가 (기존 petland-data.js 무접촉)
      · 신비한 펫 알 부화(D.PET_KEYS 자동 포함) · 설원 수호자(서리 골렘) 보상 · 던전 보스 보상 · 희귀 스폰(D.DUNGEON_WILDS) 연결
   ② 오락실 4종(서바이벌 · 러시 · 매치-3 · 타일 킹) 실시간 친구 점수 피드 — cpl-v1/score/<game>
      · 60fps 솔로 플레이는 그대로, 0.4초 폴링으로 현재 점수만 가볍게 발신하고 친구 최고 기록을 1줄 토스트로 알림
*/
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI || {};

/* ================================================================ 1) 공룡 펫 6종 등록 (도감 24 → 30) */
const DINO_DEFS = {
  velociraptor:    { ko: '벨로시랩터',      rarity: 'rare',      elem: 'fire', role: '원거리', hint: '설원 주변 희귀 스폰 · 신비한 펫 알',         file: 'assets/pets/dinos/velociraptor.glb' },
  triceratops:     { ko: '트리케라톱스',    rarity: 'rare',      elem: 'leaf', role: '탱커',   hint: '설원 주변 희귀 스폰 · 신비한 펫 알',         file: 'assets/pets/dinos/triceratops.glb' },
  stegosaurus:     { ko: '스테고사우루스',  rarity: 'rare',      elem: 'leaf', role: '탱커',   hint: '설원 주변 희귀 스폰 · 신비한 펫 알',         file: 'assets/pets/dinos/stegosaurus.glb' },
  parasaurolophus: { ko: '파라사우롤로푸스', rarity: 'rare',     elem: 'gold', role: '서포터', hint: '설원 주변 희귀 스폰 · 신비한 펫 알',         file: 'assets/pets/dinos/parasaurolophus.glb' },
  trex:            { ko: '티라노사우루스',  rarity: 'legendary', elem: 'fire', role: '탱커',   hint: '설원 수호자 · 던전 보스 보상 · 신비한 펫 알', file: 'assets/pets/dinos/trex.glb' },
  apatosaurus:     { ko: '아파토사우루스',  rarity: 'legendary', elem: 'moon', role: '서포터', hint: '설원·던전 보스 보상 · 신비한 펫 알',          file: 'assets/pets/dinos/apatosaurus.glb' }
};
D.DINO_KEYS = Object.keys(DINO_DEFS);
D.DINO_RARE = ['velociraptor', 'triceratops', 'stegosaurus', 'parasaurolophus'];
D.DINO_LEGEND = ['trex', 'apatosaurus'];
if (D.PETS && D.PET_KEYS) {
  D.DINO_KEYS.forEach(k => {
    if (D.PETS[k]) return;
    const d = DINO_DEFS[k];
    D.PETS[k] = { ko: d.ko, rarity: d.rarity, elem: d.elem, role: d.role, hint: d.hint, acquire: { type: 'dino' }, dino: true };
    D.PET_KEYS.push(k);
  });
  D.PET_KEYS.forEach((k, i) => { const p = D.PETS[k]; if (!p) return; p.key = k; p.no = i + 1; if (p.dino) p.file = 'assets/pets/dinos/' + k + '.glb'; });
  D.PET_TOTAL = D.PET_KEYS.length;
  try { D.PET_VARIANT_TOTAL = D.PET_KEYS.length * ((D.PET_COLORS && D.PET_COLORS.length) || 6); } catch (e) {}
  if (Array.isArray(D.MILESTONES) && !D.MILESTONES.some(m => m.at === 30)) D.MILESTONES.push({ at: 30, text: '공룡 도감 마스터리 완성!', icon: 'crown' });
  /* 희귀 스폰 — 첫 던전 보스 격파(rareUnlocked) 후 서리 설원 주변에 공룡 4종이 야생으로 등장 */
  if (Array.isArray(D.DUNGEON_WILDS)) {
    const spots = [
      { key: 'velociraptor', x: 52, z: -68 }, { key: 'triceratops', x: 40, z: -80 },
      { key: 'stegosaurus', x: 53, z: -80 }, { key: 'parasaurolophus', x: 37, z: -70 }
    ];
    spots.forEach(s => { if (!D.DUNGEON_WILDS.some(w => w.key === s.key)) D.DUNGEON_WILDS.push(s); });
  }
}
D.dinoCount = function(){ return D.DINO_KEYS.filter(k => D.hasPet(k)).length; };
/* 미보유 공룡 우선(등급 순서대로) — 다 모았으면 null */
D.dinoPick = function(rarOrder){
  const order = rarOrder || ['rare', 'legendary'];
  for (let i = 0; i < order.length; i++) {
    const pool = D.DINO_KEYS.filter(k => D.PETS[k] && D.PETS[k].rarity === order[i] && !D.hasPet(k));
    if (pool.length) return pool[(Math.random() * pool.length) | 0];
  }
  return null;
};
D.dinoGrant = function(rarOrder){
  const k = D.dinoPick(rarOrder); if (!k) return null;
  const e = D.grantPet(k, { allowDup: true });
  try { D.save && D.save(); } catch (err) {}
  return { key: k, ent: e, dup: !!(e && e.dup), ko: D.PETS[k].ko };
};

/* ---- 공룡 GLB 애니메이션 클립 보정: W.makePet 은 idle/walk/run/dance 이름만 찾는다 → Attack/Jump 연결 ---- */
if (typeof W.makePet === 'function' && !W._v107PetPatched) {
  W._v107PetPatched = true;
  const _makePet = W.makePet;
  W.makePet = function(key, opt){
    const api = _makePet.apply(this, arguments);
    try {
      if (api && api.mixer && D.PETS[key] && D.PETS[key].dino) {
        const g = W.ASSETS && W.ASSETS.pets && W.ASSETS.pets[key];
        const clips = (g && g.animations) || [];
        const find = (re) => { for (let i = 0; i < clips.length; i++) if (re.test(clips[i].name)) return clips[i]; return null; };
        const atk = find(/attack/i), jmp = find(/jump/i), run = find(/run/i);
        if (atk && !api.actions.attack) api.actions.attack = api.mixer.clipAction(atk);
        if (jmp) { if (!api.actions.dance) api.actions.dance = api.mixer.clipAction(jmp); if (!api.actions.cheer) api.actions.cheer = api.actions.dance; }
        if (run && !api.actions.flee) api.actions.flee = api.mixer.clipAction(run);
      }
    } catch (e) {}
    return api;
  };
}

/* ---- 공룡 도감/보상 아이콘: 기본 포트레이트 리그(정면 2.35m 고정 카메라)는 긴 공룡 몸통이 잘리므로
      전용 3/4 썸네일(assets/pets/dinos/thumb/*.webp — 같은 GLB 를 실제 렌더)을 사용 ---- */
if (typeof W.portrait === 'function' && !W._v107PortraitPatched) {
  W._v107PortraitPatched = true;
  const _portrait = W.portrait;
  W.portrait = function(key){
    if (D.PETS && D.PETS[key] && D.PETS[key].dino) return 'assets/pets/dinos/thumb/' + key + '.webp';
    return _portrait.apply(this, arguments);
  };
}

/* ---- 던전 보스 보상: 첫 격파 = 공룡 1종 확정 / 이후 층 = 35% 확률로 공룡 알 (petland-data.js 무접촉 래퍼) ---- */
if (typeof D.dungeonBossReward === 'function' && !D._v107DgPatched) {
  D._v107DgPatched = true;
  const _dbr = D.dungeonBossReward;
  D.dungeonBossReward = function(floor){
    const res = _dbr.apply(this, arguments);
    try {
      if (!res) return res;
      /* 이미 받은 res.pet 이 공룡이면 그대로 연결 */
      if (res.pet && D.PETS[res.pet] && D.PETS[res.pet].dino) { res.dino = res.pet; res.dinoKo = D.PETS[res.pet].ko; return res; }
      const roll = res.first ? true : (Math.random() < 0.35);
      if (!roll) return res;
      const got = D.dinoGrant(['rare', 'legendary']);
      if (got && got.key) {
        res.dino = got.key; res.dinoKo = got.ko; res.dinoNew = !got.dup;
        if (!res.pet) res.pet = got.key; else res.dinoPet = got.key;
      }
    } catch (e) {}
    return res;
  };
}

/* ================================================================ 2) 오락실 4종 실시간 점수 피드 (cpl-v1/score/<game>) */
const SCORE_GAMES = {
  survival: { ko: '펫 서바이벌', short: '서바이벌', unit: '처치' },
  rush:     { ko: '펫 러시',     short: '러시',     unit: '점' },
  match3:   { ko: '매치-3',      short: '매치-3',   unit: '점' },
  tileking: { ko: '펫 타일 킹',  short: '타일 킹',  unit: '점' }
};
const BEST_KEY = 'cpl-v107-score-best';
let bestMap = {};
try { bestMap = JSON.parse(localStorage.getItem(BEST_KEY) || '{}') || {}; } catch (e) { bestMap = {}; }
let bestSaveAt = 0;
function saveBestSoon(){ const now = Date.now(); if (now - bestSaveAt < 2500) return; bestSaveAt = now; try { localStorage.setItem(BEST_KEY, JSON.stringify(bestMap)); } catch (e) {} }
function scoreApi(){ try { return (window.CPL_WSS_MP && window.CPL_WSS_MP.score) ? window.CPL_WSS_MP.score : null; } catch (e) { return null; } }
function curScoreOf(gid){
  const AR = W.arcade || {};
  try {
    if (gid === 'survival') { const S = AR.sv; return (S && S.cfg) ? Math.max(0, Math.round(S.kills || 0)) : 0; } /* 결과 score = kills */
    if (gid === 'rush') { const R = AR.rush; return (R && R.cfg) ? Math.max(0, Math.round(R.score || 0)) : 0; }
    if (gid === 'match3') { const m = W.match3State ? W.match3State() : null; return m ? Math.max(0, Math.round(m.score || 0)) : 0; }
    if (gid === 'tileking') { const m = W.tileState ? W.tileState() : null; return m ? Math.max(0, Math.round(m.score || 0)) : 0; }
  } catch (e) {}
  return 0;
}
function fmtNum(n){ n = Math.max(0, Math.round(n || 0)); return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

/* 1줄 점수 토스트 — 화면 상단 중앙(큰 점수 표시 바로 아래)에 3.4초만 떠오른다 · pointer-events none */
let chipEl = null, chipHideT = null;
function ensureChip(){
  if (chipEl && chipEl.isConnected) return chipEl;
  let el = document.getElementById('v107ScoreChip');
  if (!el) {
    el = document.createElement('div'); el.id = 'v107ScoreChip'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    el.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 74px);transform:translateX(-50%) translateY(-4px);max-width:92vw;padding:5px 12px;border-radius:999px;background:rgba(8,22,36,.86);color:#FFF6D8;font:800 11.5px/1.25 Jua,"여기어때 잘난체",sans-serif;letter-spacing:.1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none;z-index:9400;opacity:0;transition:opacity .22s ease,transform .22s ease;box-shadow:0 2px 10px rgba(0,0,0,.3);border:1px solid rgba(255,226,122,.45);display:none';
    document.body.appendChild(el);
  }
  chipEl = el; return el;
}
function showScoreToast(text, col, dur){
  try {
    const el = ensureChip(); if (!el || !text) return;
    el.textContent = String(text);
    el.style.color = col || '#FFF6D8';
    el.style.display = 'block';
    requestAnimationFrame(() => { el.style.opacity = '1'; el.style.transform = 'translateX(-50%) translateY(0)'; });
    if (chipHideT) clearTimeout(chipHideT);
    chipHideT = setTimeout(() => { try { el.style.opacity = '0'; el.style.transform = 'translateX(-50%) translateY(-4px)'; chipHideT = setTimeout(() => { try { el.style.display = 'none'; } catch (e) {} }, 260); } catch (e) {} }, dur || 3400);
  } catch (e) {}
}
function hideChip(){ try { if (chipEl) { chipEl.style.opacity = '0'; chipEl.style.display = 'none'; } } catch (e) {} }

let lastGid = null, lastPushAt = 0, shownSeq = 0, lastPeersToastAt = 0;
function scorePeersLine(gid){
  try {
    const A = scoreApi(); if (!A || !A.status) return '';
    const st = A.status(); const peers = (st.peers || []).filter(p => p && p.b > 0);
    if (!peers.length) return '';
    peers.sort((a, b) => (b.b - a.b) || (b.s - a.s));
    const top = peers[0];
    return top.name + ' 님 최고 ' + fmtNum(top.b) + SCORE_GAMES[gid].unit + (peers.length > 1 ? ' 외 ' + (peers.length - 1) + '명' : '');
  } catch (e) { return ''; }
}
function pollScore(){
  try {
    const A = scoreApi(); if (!A) return;
    const raw = (W.arcade && W.arcade.active) || null;
    const g = (raw && SCORE_GAMES[raw]) ? raw : null;
    if (g !== lastGid) {
      lastGid = g;
      if (g) {
        A.join(g);
        shownSeq = (A.seq ? A.seq() : 0);
        lastPushAt = 0; lastPeersToastAt = 0;
      } else { try { A.leave(); } catch (e) {} hideChip(); }
    }
    if (!g) return;
    const sc = curScoreOf(g);
    if (sc > (bestMap[g] || 0)) { bestMap[g] = sc; saveBestSoon(); }
    const best = Math.max(bestMap[g] || 0, sc);
    const now = performance.now();
    if (now - lastPushAt >= 950) { lastPushAt = now; try { A.push(g, sc, best); } catch (e) {} }
    /* 친구 새 최고 기록 → 1줄 토스트 (현재 점수 + 최고 기록) */
    const ev = A.events ? A.events(shownSeq) : [];
    if (ev && ev.length) {
      shownSeq = ev[ev.length - 1].seq;
      let last = ev[ev.length - 1]; for (let i = 0; i < ev.length; i++) if (ev[i].at >= (last.at || 0) - 1) last = ev[i];
      const info = SCORE_GAMES[g]; const mine = Math.max(bestMap[g] || 0, sc);
      let line = last.name + ' 님 ' + info.short + ' 최고 ' + fmtNum(last.b) + info.unit + ' (현재 ' + fmtNum(last.s) + info.unit + ')';
      if (mine > 0) line += (last.b > mine ? ' · 내 최고보다 높아요!' : ' · 내 최고 ' + fmtNum(mine) + info.unit);
      showScoreToast(line, last.b > mine ? '#FFD45E' : '#BFE8FF', 3600);
    } else if (now - lastPeersToastAt > 12000) {
      /* 같은 게임 친구가 있는데 아직 알림이 없으면 1줄 요약 (12초에 한 번만) */
      const line = scorePeersLine(g);
      if (line) { lastPeersToastAt = now; showScoreToast(SCORE_GAMES[g].short + ' 친구 순위 · ' + line + ' · 내 ' + fmtNum(sc) + SCORE_GAMES[g].unit, '#BFE8FF', 3000); }
    }
  } catch (e) {}
}
let pollTimer = null;
function ensurePoll(){ if (pollTimer) return; pollTimer = setInterval(pollScore, 400); }

/* ================================================================ 3) 공개 디버그/테스트 훅 */
window.CPL_V107 = {
  dino: {
    keys: D.DINO_KEYS, count(){ return D.dinoCount(); },
    grant(key){ if (!D.PETS[key]) return null; const e = D.grantPet(key, { allowDup: true }); return e ? { uid: e.uid, key: key, dup: !!e.dup } : null; },
    pick: D.dinoPick, grantOne(rar){ return D.dinoGrant(rar); },
    codexList(){ return D.PET_KEYS.map(k => ({ key: k, ko: D.PETS[k].ko, rarity: D.PETS[k].rarity, dino: !!D.PETS[k].dino })); }
  },
  score: {
    games: SCORE_GAMES, cur: curScoreOf, poll: pollScore, toast: showScoreToast,
    best(gid){ return bestMap[gid] || 0; }
  }
};

/* 부팅 후 0.4초 폴링 시작 (60fps 게임 루프와 무관) */
ensurePoll();
}) (window.CPL);
