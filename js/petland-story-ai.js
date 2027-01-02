/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.6 — petland-story-ai.js
   ZERO API KEY 클라이언트 사이드 스토리 AI: 티어별 막말 · 티키타카 · 받아치기 칩 · 채팅 키워드 · 상황 인식 NPC · 다이내믹 스토리 디렉터 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
/* v116: 전역 Sfx 미정의(ReferenceError가 try/catch에 삼켜져 무음) → window.GameAudio 폴백(스토리 팡파레 복구) */
const Sfx = () => window.GameAudio || {};
const V96 = D.V96;
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SAI = D.storyAI = {};

/* ================================================================ 1) 티어별 막말/애교 대사 (아기 → 각성) */
D.PET_QUIPS = {
  baby: ['응애… 간식 줘!', '나 좀 졸려…', '으악 무서워!', '안아 줘 응애!', '뽀옹… 배고파…', '주인아 손 잡아!'],
  basic: ['나 꽤 잘하지?', '주인 화이팅!', '같이 놀자!', '오늘 간식 뭐야?', '냠냠 맛있어!', '나 씩씩해!'],
  king: ['비켜라 꼬맹이들!', '간식 2배로 내놔!', '내가 이 구역 대장이야!', '덤벼, 한 주먹이면 돼!', '으라차차! 비켜!', '주인, 내 뒤에 서!'],
  awakened: ['주인아, 또 헛스윙?', '내 오라 봤냐?', '1초 컷 예약!', '이 구역 짱은 나다!', '눈깔 어디 뒀어? 다 쓸어버려!', '각성한 나를 건드리면 끝이야!', '간식? 내가 먹어치웠다!']
};
D.PET_PERSONALITY = { dog: '충성', cat: '도도', bunny: '새침', chick: '애교', fox: '교활', panda: '느긋', tiger: '호탕', lion: '왕년', polar: '쿨', penguin: '뽀짝' };
SAI.tierOf = function(ent){ return D.petTier(ent || D.leader() || { lvl: 1 }).id; };
SAI.quip = function(ent, kind){
  const t = SAI.tierOf(ent); let arr = D.PET_QUIPS[t] || D.PET_QUIPS.basic;
  if (kind === 'praise') arr = t === 'baby' ? ['헤헤… 칭찬 받았다!', '응애! 또 해줘!'] : t === 'awakened' ? ['흥, 당연하지!', '칭찬은 됐고 간식이나!'] : ['헤헤, 더 칭찬해 줘!', '당연히 잘하지!'];
  else if (kind === 'tease') arr = t === 'baby' ? ['응애… 바보야!', '흥! 삐졌어!'] : t === 'awakened' ? ['어쭈? 덤벼 보시지!', '내 오라에 눈이 멀었나?'] : ['무, 뭐라고?!', '흥, 삐졌다!'];
  else if (kind === 'snack') arr = t === 'baby' ? ['냠냠! 응애 최고!', '더 줘 더 줘!'] : t === 'awakened' ? ['흠… 아직 맛은 인정!', '이 정도면 굽신굽신?'] : ['냠냠! 최고야!', '맛있다! 하나 더!'];
  else if (kind === 'awaken') arr = ['각성 완료! 전부 부숴!', '내 무지개 오라를 봐라!'];
  return pick(arr);
};

/* ================================================================ 2) 티키타카 연쇄 마이크로 말풍선 (Pet ↔ Monster ↔ Pet) */
let _chainT = 0;
const CHAINS = {
  fight: [['pet', '비켜라 꼬맹이들!'], ['mob', '누구냐 넌!'], ['pet', '내가 상대다!']],
  hunt: [['pet', '저 녀석 냄새가 나!'], ['mob', '으르렁…'], ['pet', '덤벼!!!']],
  win: [['pet', '하하! 내 승리다!'], ['mob', '크윽… 기억해 두겠어…'], ['pet', '다음엔 더 세게 와라!']],
  arcade: [['pet', '오락실 가자!'], ['mob', '나도 한 판 끼워!'], ['pet', '니 실력으로 버티냐?']],
  cafe: [['pet', '냄새 좋다…'], ['mob', '간식 좀 줘라~'], ['pet', '안 돼! 내 거야!']]
};
function sayAt(text, x, y, z, dur){
  try {
    if (D.game.settings && D.game.settings.showBubbles === false) return false;
    const Fd = W.field; if (!Fd || !Fd.cam) return false;
    /* v172 병렬 5 (#44612·#44622): 필드 월드 말풍선은 전역 1개 — 티키타카 연속 대사도 새 말풍선이 이전 것을 교체 */
    if (D.app && D.app.mode === 'field' && typeof UI.clearWorldBubble === 'function') UI.clearWorldBubble();
    else if ((UI._bubbles || []).length >= 3) return false;
    UI.bubbleAt(String(text).slice(0, 22), x, y, z, Fd.cam, dur || 1.9); return true;
  } catch (e) { return false; }
}
SAI.tikitaka = function(kind){
  if (D.app.mode !== 'field') return false;
  const now = performance.now(); if (now - _chainT < 9000) return false; _chainT = now;
  const Fd = W.field; const leader = (Fd.party && Fd.party[0] && Fd.party[0].pet) ? Fd.party[0] : null;
  if (!leader) return false;
  const seq = CHAINS[kind] || CHAINS.fight; const px = Fd.player.x, pz = Fd.player.z;
  // 가까운 몬스터 또는 야생 펫 위치
  let mob = null; try { const pool = (W.wildV93 && W.wildV93.pool) || []; mob = pool.find(M => M.active && !M.dying && M.m && Math.hypot(M.x - px, M.z - pz) < 12) || null; } catch (e) {}
  const lx = leader.pet.group.position.x, lz = leader.pet.group.position.z;
  seq.forEach((s, i) => {
    setTimeout(() => {
      if (D.app.mode !== 'field') return;
      try {
        if (s[0] === 'pet') { const ent = D.leader(); const txt = s[1]; sayAt(txt, lx, 1.5, lz, 1.8); try { W.petMotion(leader.pet, i === 0 ? 'wiggle' : 'hop'); } catch (e) {} if (i === 0) { const q = SAI.quip(ent); if (q) setTimeout(() => { if (D.app.mode === 'field') sayAt(q, lx, 1.5, lz, 1.6); }, 420); } }
        else { const mx = mob ? mob.x : px + 2.4, mz = mob ? mob.z : pz - 1.6; const my = mob ? 2.0 : 1.4; sayAt(s[1], mx, my, mz, 1.7); }
      } catch (e) {}
    }, i * 1150);
  });
  return true;
};

/* ================================================================ 3) 1탭 [받아치기] 칩 (칭찬 / 놀리기 / 간식) */
SAI.buff = function(){ const b = D.game.storyAI && D.game.storyAI.buff; return (b && b.until > Date.now()) ? b : null; };
SAI.retort = function(kind){
  const g = D.game; const ent = D.leader(); if (!ent) return { ok: false, reason: 'nopet' };
  const Fd = W.field; const leader = Fd && Fd.party && Fd.party[0] ? Fd.party[0] : null;
  const lx = leader ? leader.pet.group.position.x : (Fd ? Fd.player.x : 0), lz = leader ? leader.pet.group.position.z : (Fd ? Fd.player.z : 0);
  let reply = ''; const S = g.storyAI;
  S.affinity = S.affinity || {};
  const key = ent.key; S.affinity[key] = (S.affinity[key] || 0);
  if (kind === 'praise') {
    reply = SAI.quip(ent, 'praise'); S.affinity[key] += 1; S.buff = { kind: 'praise', until: Date.now() + 45000, mul: 1.08, label: '칭찬 기분! 경험치·호감 +' };
    if (leader) W.petMotion(leader.pet, 'flip'); try { V96.sfx('chime'); } catch (e) {} try { UI.emoteAt && UI.emoteAt('heart', lx, 1.7, lz, Fd && Fd.cam, 1.5); } catch (e) {}
    g.coins += 5; D.save();
  } else if (kind === 'tease') {
    reply = SAI.quip(ent, 'tease'); S.buff = { kind: 'tease', until: Date.now() + 30000, mul: 1.15, label: '열받은 펫! 공격력 +15%' };
    if (leader) W.petMotion(leader.pet, 'slam'); try { V96.sfx('pop', 2); } catch (e) {} try { UI.emoteAt && UI.emoteAt('anger', lx, 1.7, lz, Fd && Fd.cam, 1.5); } catch (e) {}
  } else if (kind === 'snack') {
    if ((g.snacks || 0) <= 0) { UI.toast('간식이 없어요! 오락실·출석 보상으로 모아 보세요.', 'warn'); return { ok: false, reason: 'snack' }; }
    g.snacks -= 1; reply = SAI.quip(ent, 'snack'); S.affinity[key] += 2;
    try { D.grantXp(ent.uid, 18); } catch (e) {}
    S.buff = { kind: 'snack', until: Date.now() + 30000, mul: 1.05, label: '냠냠 만족! 성장 가속' };
    if (leader) W.petMotion(leader.pet, 'hop'); try { V96.sfx('coin'); } catch (e) {} try { UI.emoteAt && UI.emoteAt('star', lx, 1.7, lz, Fd && Fd.cam, 1.5); } catch (e) {}
  } else return { ok: false };
  S.tone = kind === 'tease' ? 'tease' : kind === 'praise' ? 'kind' : (S.tone || 'kind');
  S.lastRetort = kind; S.lastRetortAt = Date.now();
  sayAt(reply, lx, 1.55, lz, 2.0);
  try { UI.refreshHud && UI.refreshHud(); } catch (e) {}
  D.save();
  return { ok: true, kind, reply, buff: S.buff.label, affinity: S.affinity[key], snacks: g.snacks };
};
function buildRetort(){
  if ($('#v96Retort')) return;
  const bar = document.createElement('div'); bar.id = 'v96Retort'; bar.className = 'v96-retort'; bar.setAttribute('aria-hidden', 'true');
  bar.innerHTML = '<span class="vr-lbl">받아치기</span><button type="button" data-retort="praise">💗 칭찬</button><button type="button" data-retort="tease">😈 놀리기</button><button type="button" data-retort="snack">🍖 간식</button><span class="vr-buff"></span>';
  (document.getElementById('hud') || document.body).appendChild(bar);
  bar.addEventListener('click', (e) => { const b = e.target.closest('[data-retort]'); if (!b) return; const r = SAI.retort(b.getAttribute('data-retort')); if (r && r.ok) { try { V96.haptic(12); } catch (er) {} } });
}
/* v9.9 (#42175): 받아치기 바 — 필드 전투 중 상시 노출 금지. 카페에 들어온 직후에만 3.5초 작은 코너 칩으로 살짝 떴다 사라진다 */
let _retMode = null, _retUntil = 0;
setInterval(() => {
  const bar = $('#v96Retort'); if (!bar) return;
  const mode = D.app && D.app.mode; const now = performance.now();
  const modalOpen0 = !!document.querySelector('.v9-modal.open, #arcadeHubModal.open, #arcadePlay.show, #arenaUI.show, #creatorScr.open, #hudMenu.open');
  const inCafe = mode === 'cafe' && !!D.leader() && !modalOpen0;
  if (inCafe && _retMode !== 'cafe') { _retMode = 'cafe'; _retUntil = now + 3600; }
  if (!inCafe) _retMode = null;
  const show = inCafe && now < _retUntil;
  bar.classList.toggle('on', !!show);
  const bf = SAI.buff(); const el = bar.querySelector('.vr-buff'); if (el) el.textContent = bf ? bf.label : '';
}, 300);

/* ================================================================ 4) 채팅 키워드 응답 (티어별 스케일) */
const CHAT_KEYS = [
  { re: /(귀여|귀욤|이쁘|예쁘|사랑|최고)/, kind: 'praise' },
  { re: /(바보|멍청|못생|쪼끄|약하|호접)/, kind: 'tease' },
  { re: /(밥|간식|배고|먹|냠냠)/, kind: 'snack' },
  { re: /(싸우|전투|덤벼|공격|결투)/, kind: 'fight' },
  { re: /(놀자|산책|같이|게임|오락실)/, kind: 'play' }
];
SAI.chatReply = function(text){
  const t = String(text || ''); const k = CHAT_KEYS.find(c => c.re.test(t)); if (!k) return null;
  const ent = D.leader(); const g = D.game;
  if (k.kind === 'fight' && D.app.mode === 'field') { SAI.tikitaka('fight'); }
  let line;
  const reply = SAI.quip(ent, k.kind === 'fight' ? null : k.kind);
  const tier = SAI.tierOf(ent);
  if (k.kind === 'talk') line = reply;
  line = reply;
  if (tier === 'awakened' && k.kind === 'praise') line = '흥! 각성한 나한테 칭찬이라니, 아직 안 죽었군!';
  if (tier === 'awakened' && k.kind === 'tease') line = '어쭈? 주인이 나한테 덤비겠다고? ㅋㅋ';
  if (tier === 'baby' && k.kind === 'fight') line = '응애… 싸우기 무서워!';
  const Fd = W.field; const leader = Fd && Fd.party && Fd.party[0];
  if (leader && Fd && Fd.cam) { sayAt(line, leader.pet.group.position.x, 1.55, leader.pet.group.position.z, 2.2); try { W.petMotion(leader.pet, k.kind === 'tease' ? 'slam' : 'hop'); } catch (e) {} try { UI.emoteAt && UI.emoteAt(k.kind === 'tease' ? 'anger' : k.kind === 'praise' ? 'heart' : k.kind === 'snack' ? 'star' : 'exclamation', leader.pet.group.position.x, 1.7, leader.pet.group.position.z, Fd.cam, 1.5); } catch (e) {} }
  try { UI.toast('🐾 ' + (ent ? D.PETS[ent.key].ko : '펫') + ': ' + line, 'good'); } catch (e) {}
  g.storyAI.chatN = (g.storyAI.chatN || 0) + 1;
  return line;
};
if (UI.arcade && UI.arcade.sendChat) {
  const _send = UI.arcade.sendChat;
  UI.arcade.sendChat = function(text){ const r = _send.apply(this, arguments); try { if (r) setTimeout(() => { try { SAI.chatReply(text); } catch (e) {} }, 320); } catch (e) {} return r; };
}

/* ================================================================ 5) 상황 인식 NPC 대사 */
let _npcT = 0;
SAI.npcLine = function(){
  const g = D.game; const Fd = W.field;
  const hour = (g.time * 24) % 24; const night = Fd && Fd.night;
  const lead = D.leader(); const tier = lead ? SAI.tierOf(lead) : 'baby';
  const cands = [];
  if (Fd && Fd.player && Fd.player.hp != null && Fd.player.maxHp && Fd.player.hp / Fd.player.maxHp < 0.35) cands.push('상인 몽이: "피가 얼마 없어! 간식 챙겨 먹어!"');
  if (g.coins >= 2000) cands.push('상인 몽이: "코인 ' + g.coins + '개 부자네! 카페 가구 좀 사 가!"');
  if (tier === 'awakened') cands.push('대장장이 그렌: "저 무지개 오라… 각성 펫이라니! 대단해!"');
  if (tier === 'king') cands.push('결투장 사부: "대왕급 펫이라니, 한 판 붙어 볼 만하겠군!"');
  if (g.dungeon && g.dungeon.bossDefeated) cands.push('마을지기: "던전 보스 수호자를 쓰러뜨렸다며? 영웅이구나!"');
  if (night) cands.push('부엉이 상인: "밤이 깊었어… 달빛 연못엔 밤에만 나오는 친구가 있지"');
  else if (hour < 12) cands.push('카페 손님: "아침 햇살 좋다~ 오늘 오락실 한 판 어때?"');
  else if (hour < 18) cands.push('카페 손님: "따뜻한 오후야. 카페에 손님이 북적북적!"');
  if ((g.arcade && g.arcade.totalWins || 0) >= 5) cands.push('오락실 주인: "오락실 고수시네요! 경품 교환소 구경해 보세요!"');
  if ((g.streak || 0) >= 3) cands.push('결투장 사부: "연승 ' + g.streak + '! 이 기세, 최고 컵까지 가겠는걸?"');
  const aff = Object.values((g.storyAI && g.storyAI.affinity) || {}).sort((a, b) => b - a)[0] || 0;
  if (aff >= 5) cands.push('마을 아이: "그 펫이랑 엄청 친한가 봐! 호감도 ' + aff + '!"');
  if (g.shop && g.shop.loginDay >= 3) cands.push('출석 도우미: "연속 ' + g.shop.loginDay + '일째 출석! 대단해요!"');
  if (!cands.length) cands.push('마을지기: "팡팡 펫 월드에 온 걸 환영해! 오락실 신작 5종이 열렸어!"');
  return pick(cands);
};
function npcTick(){
  /* v9.9 (#42175): 카페 손님 대사는 필드 중앙을 가리지 않도록 카페에 있을 때만, 하단 슬림 토스트로 */
  const el0 = $('#v96Npc');
  if (!D.app || D.app.mode !== 'cafe' || document.querySelector('.v9-modal.open, #arcadeHubModal.open, #arcadePlay.show, #arenaUI.show, #creatorScr.open, #hudMenu.open')) { if (el0) el0.classList.remove('on'); return; }
  const now = performance.now(); if (now - _npcT < 12000) return; _npcT = now;
  try {
    let el = el0; if (!el) { el = document.createElement('div'); el.id = 'v96Npc'; el.className = 'v96-npc'; (document.getElementById('hud') || document.body).appendChild(el); }
    el.textContent = SAI.npcLine(); el.classList.add('on');
    clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 3400);
  } catch (e) {}
}
setInterval(npcTick, 2500);

/* ================================================================ 6) 다이내믹 스토리 디렉터 (직업 · 펫 성격/티어 · 활동 · 말투 분기) */
const QUESTS = [
  /* v88: 퀘스트 보상 체감 상향 — 코인·사탕·티켓 + 모험가 XP, 클리어 팝업/3D 팡파르/다음 미션 즉시 연결 */
  { id: 'q_arcade', ko: '오락실 신작에 도전!', chip: '오락실 신작 도전', desc: '신작 미니게임(붕어빵·블럭·애로우·포션·헬릭스·정리·타일) 중 1판 플레이', goal: 1, key: 'newgame', reward: { tickets: 4, coins: 150, xp: 12 } },
  { id: 'q_match3', ko: '스위트 팡팡! 한 판!', chip: '스위트 팡팡!', desc: '스위트 팡팡! 미니게임 1판 클리어', goal: 1, key: 'match3win', reward: { treats: 3, coins: 120, xp: 12 } },
  { id: 'q_boom', ko: '콤보 폭발을 보여 줘!', chip: '콤보 폭발 ×2', desc: '미니게임에서 별 2개 이상 클리어 ×2', goal: 2, key: 'star2', reward: { tickets: 3, coins: 180, xp: 16 } },
  { id: 'q_feed', ko: '펫 간식 타임', chip: '간식 먹이기', desc: '받아치기 [간식] 또는 요리 먹이기 2회', goal: 2, key: 'feed', reward: { treats: 3, coins: 60, xp: 8 } },
  { id: 'q_tame', ko: '새로운 색 변종 친구!', chip: '색 변종 친구', desc: '야생 펫 포획 또는 색 변종 1마리 획득', goal: 1, key: 'tame', reward: { tickets: 4, coins: 100, xp: 12 } },
  { id: 'q_battle', ko: '결투장 한 승!', chip: '결투장 1승', desc: '결투장에서 1승 (아레나 전투)', goal: 1, key: 'arenawin', reward: { coins: 220, treats: 2, xp: 16 } }
];
/* v88: 퀘스트 보상 팝업 카드 + 3D 팡파르 */
SAI.questRewardPopup = function(q, r, nextQ){
  try {
    let el = document.getElementById('questRewardPop');
    if (!el) { el = document.createElement('div'); el.id = 'questRewardPop'; el.className = 'quest-reward-pop'; el.setAttribute('aria-live', 'polite'); (document.getElementById('hud') || document.body).appendChild(el); }
    const QV = '?v=174'; const chips = [];
    if (r.tickets) chips.push('<span class="qrp-chip t"><img src="assets/icons/chibi/128/arcade_ticket.png' + QV + '" alt="" draggable="false">티켓 +' + r.tickets + '</span>');
    if (r.coins) chips.push('<span class="qrp-chip c"><img src="assets/icons/chibi/128/coin.png' + QV + '" alt="" draggable="false">코인 +' + r.coins + '</span>');
    if (r.treats) chips.push('<span class="qrp-chip s"><img src="assets/icons/chibi/128/evo_candy.png' + QV + '" alt="" draggable="false">진화 사탕 +' + r.treats + '</span>');
    if (r.xp) chips.push('<span class="qrp-chip x"><img src="assets/artpack/suika/star.webp' + QV + '" alt="" draggable="false">모험가 XP +' + r.xp + '</span>');
    el.innerHTML = '<div class="qrp-in"><div class="qrp-ico"><img src="assets/icons/chibi/128/trophy.png' + QV + '" alt="" draggable="false"></div><div class="qrp-body"><span class="qrp-kicker">STORY QUEST CLEAR!</span><b class="qrp-title">' + esc(q.ko) + '</b><div class="qrp-chips">' + chips.join('') + '</div>' + (nextQ ? '<span class="qrp-next">다음 미션 자동 연결 ▶ ' + esc(nextQ.ko) + '</span>' : '') + '</div></div>';
    /* v91(?v=92): 우선순위 큐 — 다른 배지(레이드/보스)와 동시 노출 금지, 1개씩 교대 */
    const _show = function(){ try { el.classList.add('on'); } catch (e) {} };
    const _hide = function(){ try { el.classList.remove('on'); } catch (e) {} };
    if (UI && UI.alert) UI.alert.show('quest', 90, _show, _hide, 3400);
    else { el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(_hide, 3400); }
  } catch (e) {}
};
SAI.questFanfare = function(){
  try {
    const Fd = W.field; const P = Fd && Fd.player;
    if (D.FX && D.FX.boomAt && Fd && P && Fd.cam) D.FX.boomAt({ x: P.x, y: 1.35, z: P.z }, Fd.cam, { intensity: 0.75, color: '#F4B63F', kind: 'star', sound: 'fever', spread: 0.5 }); /* v91: 과한 폭발 축소 */
    else if (D.FX && D.FX.boom) D.FX.boom({ x: window.innerWidth / 2, y: window.innerHeight * 0.6, intensity: 0.75, color: '#F4B63F', kind: 'star', sound: 'fever', spread: 0.55 });
  } catch (e) {}
  try {
    const Fd = W.field; const P = Fd && Fd.player;
    if (Fd && Fd.scene && P && Fd.fx) {
      /* v91: 흰 링 제거 · 골드 링 1겹(2.6m) · 별가루 12개로 절제 */
      Fd.fx.ring(P.x, P.z, { color: 0xf4b63f, r0: 0.4, r1: 2.6, life: 0.5, opacity: 0.8 });
      Fd.fx.burst(P.x, 1.3, P.z, { color: 0xffe066, count: 12, speed: 3.0, up: 3.6, size: 0.26, life: 0.7, tex: 'star_01', grav: 6 });
      if (D.Sakuga && W.svSak) W.svSak(Fd.scene, 'ko_finisher', { x: P.x, y: 1.7, z: P.z, pal: 'impact_amber', size: 3.2, add: true });
    }
  } catch (e) {}
  try { const S = Sfx(); if (S.bossFanfare) S.bossFanfare(); else if (S.victory) S.victory(); if (S.jingleWin) setTimeout(() => { try { Sfx().jingleWin(); } catch (e) {} }, 220); } catch (e) {}
  try { if (navigator.vibrate && D.game.settings && D.game.settings.vibration !== false) navigator.vibrate([20, 30, 40]); } catch (e) {}
};
const TONE_LINE = { kind: '큐비: "함께라면 어디든 갈 수 있어!"', tease: '큐비: "이 정도는 식은 죽 먹기지!"', drama: '큐비: "……내 간식을 가로챈 대가, 치러야지."' };
SAI.quest = function(){ const S = D.game.storyAI; return { cur: S.questId ? (QUESTS.find(q => q.id === S.questId) || null) : null, step: S.questStep || 0, tone: S.tone || 'kind', done: !!S.questDone }; };
SAI.pickQuest = function(silent){
  const S = D.game.storyAI; const g = D.game;
  const cls = (g.hero || {}).cls || 'knight';
  const lead = D.leader(); const tier = lead ? SAI.tierOf(lead) : 'baby';
  const personal = lead ? (D.PET_PERSONALITY[lead.key] || '장난') : '장난';
  const pool = QUESTS.filter(q => q.id !== S.questId);
  // 최근 활동 기반 가중: 오락실을 안 했으면 오락실 추천
  const recentArcade = (g.arcade && g.arcade.totalPlayed || 0);
  let q;
  if (recentArcade < 2 && pool.some(x => x.id === 'q_arcade')) q = pool.find(x => x.id === 'q_arcade');
  else if (recentArcade < 2 && pool.length) q = pick(pool);
  else if (tier === 'baby') q = pool.find(x => x.id === 'q_tame') || pick(pool);
  else if (tier === 'awakened') q = pool.find(x => x.id === 'q_boom') || pick(pool);
  else if (cls === 'knight' || cls === 'barbarian') q = pool.find(x => x.id === 'q_battle') || pick(pool);
  else q = pick(pool);
  if (!q) q = pick(pool) || QUESTS[0];
  S.questId = q.id; S.questStep = 0; S.questDone = false; S.questMeta = { cls, tier, personal, tone: S.tone || 'kind' };
  D.save(); SAI.renderQuest(true);
  if (!silent) { try { UI.toast('새 스토리 미션: ' + q.ko + ' — ' + q.desc, 'good'); } catch (e) {} }
  return q;
};
SAI.progress = function(key, n){
  const S = D.game.storyAI; if (!S.questId || S.questDone) return;
  const q = QUESTS.find(x => x.id === S.questId); if (!q || q.key !== key) return;
  S.questStep = (S.questStep || 0) + (n || 1);
  if (S.questStep >= q.goal) {
    S.questDone = true; const r = q.reward || {}; const g = D.game;
    if (r.tickets) g.shop.tickets += r.tickets; if (r.coins) g.coins += r.coins; if (r.treats) g.treats += r.treats;
    if (r.xp && D.addHeroXp) { try { const xp2 = D.addHeroXp(r.xp); if (xp2 && xp2.ups > 0) UI.toast('모험가 레벨 업! Lv.' + xp2.lvl, 'good'); } catch (e) {} }
    D.save();
    /* v88: 보상 팝업 + 3D 팡파르 + 다음 미션 즉시 자동 연결 */
    let nextQ = null; try { nextQ = SAI.pickQuest(true); } catch (e) {}
    S._lastReward = { id: q.id, ko: q.ko, reward: Object.assign({}, r), next: nextQ ? nextQ.id : null, at: Date.now() };
    try { V96.sfx('win'); V96.confetti(document.body, 12); } catch (e) {} /* v91: 콘페티 남발 축소 38→12 */
    try { SAI.questFanfare(); } catch (e) {}
    try { SAI.questRewardPopup(q, r, nextQ); } catch (e) {}
    try { SAI.renderQuest(true); } catch (e) {}
    try { if (UI.refreshHud) UI.refreshHud(); } catch (e) {}
  } else { D.save(); SAI.renderQuest(true); }
  SAI.renderQuest();
};
SAI.renderQuest = function(flash){
  try {
    const chip = $('#v96StoryChip'); if (!chip) return;
    const S = D.game.storyAI; const q = S.questId ? QUESTS.find(x => x.id === S.questId) : null;
    if (!q) return;
    /* v118(#59170): 펼침 카드 1줄 — 짧은 미션명(chip) + 진행도 */
    const short = q.chip || q.ko;
    const txt = S.questDone ? (short + ' 완료!') : (short + ' ' + Math.min(S.questStep || 0, q.goal) + '/' + q.goal);
    /* v131: 🎬 이모지 대신 치비 오락실 게임기 PNG */
    if (chip._v131txt !== txt) { chip._v131txt = txt; chip.innerHTML = '<img class="v96-storyico" src="assets/icons/chibi/128/arcade_machine.png?v=174" alt="" draggable="false"><span>' + txt + '</span>'; }
    chip.classList.toggle('done', !!S.questDone);
    if (flash) { chip.classList.remove('flash'); void chip.offsetWidth; chip.classList.add('flash'); }
  } catch (e) {}
};
SAI.openDirector = function(){
  let m = document.getElementById('v96StoryModal');
  const S = D.game.storyAI; const q = S.questId ? QUESTS.find(x => x.id === S.questId) : null;
  const meta = S.questMeta || {}; const Q = D.PET_QUIPS;
  const html = '<div class="v96-director">' +
    '<div class="vd-head"><b>🎬 스토리 디렉터</b><span>직업 · 펫 성격 · 최근 활동 · 말투에 맞춘 분기 미션</span></div>' +
    '<div class="vd-meta"><span>직업 <b>' + esc((D.HERO_CLASSES[meta.cls] || {}).ko || '기사') + '</b></span><span>펫 성격 <b>' + esc(meta.personal || '장난') + '</b></span><span>티어 <b>' + esc(meta.tier || 'baby') + '</b></span></div>' +
    '<div class="vd-tone"><span>모험가 말투</span>' + ['kind', 'tease', 'drama'].map(t => '<button type="button" class="vd-tbtn' + ((S.tone || 'kind') === t) ? ' on' : '' + '" data-vd-tone="' + t + '">' + ({ kind: '친절', tease: '장난', drama: '도발' }[t]) + '</button>').join('') + '</div>' +
    '<p class="vd-line">' + esc(TONE_LINE[S.tone || 'kind']) + '</p>' +
    (q ? '<div class="vd-quest"><b>' + esc(q.ko) + ' <em>' + Math.min(S.questStep || 0, q.goal) + '/' + q.goal + '</em></b><span>' + esc(q.desc) + '</span><small>보상: ' + [q.reward.tickets ? '오락실 티켓 +' + q.reward.tickets : '', q.reward.coins ? '코인 +' + q.reward.coins : '', q.reward.treats ? '진화 사탕 +' + q.reward.treats : ''].filter(Boolean).join(' · ') + '</small></div>' : '') +
    '<div class="vd-quips"><b>펫 한마디</b><span>' + esc(SAI.quip(D.leader())) + '</span></div>' +
    '<div class="vd-btns"><button type="button" class="v9-btn solid" data-vd-reroll="1">다른 미션 받기</button><button type="button" class="v9-btn" data-v96-close="1">닫기</button></div></div>';
  if (!m) { m = document.createElement('div'); m.id = 'v96StoryModal'; m.className = 'v9-modal v96-modal'; m.setAttribute('aria-hidden', 'true'); document.body.appendChild(m); }
  m.innerHTML = '<div class="v9-sheet glass v96-sheet" role="dialog" aria-label="스토리 디렉터">' + html + '</div>';
  m.classList.add('open'); m.setAttribute('aria-hidden', 'false');
  m.querySelectorAll('[data-vd-tone]').forEach(b => b.addEventListener('click', () => { S.tone = b.getAttribute('data-vd-tone'); D.save(); SAI.openDirector(); }));
  const rr = m.querySelector('[data-vd-reroll]'); if (rr) rr.addEventListener('click', () => { SAI.pickQuest(); SAI.openDirector(); });
};
function buildStoryUi(){
  if ($('#v96StoryChip')) return;
  const hud = document.getElementById('hud') || document.body;
  const chip = document.createElement('button'); chip.type = 'button'; chip.id = 'v96StoryChip'; chip.className = 'v96-storychip glass'; chip.innerHTML = '<img class="v96-storyico" src="assets/icons/chibi/128/arcade_machine.png?v=174" alt="" draggable="false"><span>스토리 미션</span>';
  const ql = $('#questLine'); if (ql && ql.parentNode) ql.parentNode.insertBefore(chip, ql.nextSibling); else hud.appendChild(chip);
  chip.addEventListener('click', () => SAI.openDirector());
  try { if (!D.game.storyAI.questId) SAI.pickQuest(); else SAI.renderQuest(); } catch (e) {}
}
setInterval(() => { try { if (D.app && D.app.mode === 'field') { SAI.renderQuest(); } } catch (e) {} }, 1500);

/* -------- 진행 훅 -------- */
const _onArcadeEnd = W.onArcadeEnd;
W.onArcadeEnd = function(game, res){
  try {
    if (res && res.win) {
      if (D.NEW_GAME_DEFS[game]) SAI.progress('newgame', 1);
      if (game === 'match3') SAI.progress('match3win', 1);
      if ((res.stars || 0) >= 2) SAI.progress('star2', 1);
      if (game === 'blockblast' || game === 'bungeo' || game === 'potionsort') { try { SAI.tikitaka('win'); } catch (e) {} }
    }
    if (D.app && D.app.mode === 'arcade' && Math.random() < 0.3) { /* 오락실엔 필드 말풍선 없음 */ }
  } catch (e) {}
  return _onArcadeEnd ? _onArcadeEnd.apply(this, arguments) : undefined;
};
const _onGrant = D.onGrant;
D.onGrant = function(ent){ try { SAI.progress('tame', 1); } catch (e) {} if (typeof _onGrant === 'function') { try { return _onGrant.apply(this, arguments); } catch (e) {} } };
const _feed = D.feedDish;
D.feedDish = function(){ const r = _feed.apply(this, arguments); try { if (r && r.ok) SAI.progress('feed', 1); } catch (e) {} return r; };
const _arenaWin = W.onArenaEnd;
if (_arenaWin) { /* onArenaEnd registers callbacks; hook via W.arenaWin events not trivial — progress via streak check */ }
setInterval(() => {
  try {
    const S = D.game.storyAI; if (!S || S.questId !== 'q_battle' || S.questDone) return;
    if ((D.game.trophies && (D.game.trophies.bronze || D.game.trophies.silver || D.game.cupsWon && Object.values(D.game.cupsWon).some(v => v > 0)))) SAI.progress('arenawin', 1);
  } catch (e) {}
}, 2000);

/* -------- 초기화 -------- */
SAI.init = function(){
  buildRetort(); buildStoryUi();
  setInterval(() => { try { if (D.app && D.app.mode === 'field' && W.field.party) W.field.party.forEach(p => W.updatePetMotion && W.updatePetMotion(p.pet, 0.06)); } catch (e) {} }, 60);
  setInterval(() => { try { if (D.app && D.app.mode === 'field' && Math.random() < 0.35) SAI.tikitaka(pick(['hunt', 'cafe', 'arcade', 'fight'])); } catch (e) {} }, 14000);
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(() => { try { SAI.init(); } catch (e) {} }, 800));
else setTimeout(() => { try { SAI.init(); } catch (e) {} }, 800);
Object.assign(V96.api, {
  storyAI: { lastReward(){ return D.game.storyAI._lastReward || null; }, questRewardPopup(q, r, nq){ SAI.questRewardPopup(q || QUESTS[0], r || QUESTS[0].reward, nq || null); return true; }, quip(kind){ return SAI.quip(D.leader(), kind); }, tier(){ return SAI.tierOf(D.leader()); }, retort(kind){ return SAI.retort(kind); }, buff(){ return SAI.buff(); }, tikitaka(kind){ _chainT = 0; return SAI.tikitaka(kind || 'fight'); }, npcLine(){ return SAI.npcLine(); }, chatReply(text){ return SAI.chatReply(text); }, quest(){ const q = SAI.quest(); return Object.assign({ questId: D.game.storyAI.questId, chip: ($('#v96StoryChip') || {}).textContent || '', tone: D.game.storyAI.tone, affinity: Object.assign({}, D.game.storyAI.affinity) }, { cur: q.cur ? { id: q.cur.id, ko: q.cur.ko, goal: q.cur.goal } : null, step: q.step, done: q.done }); }, pickQuest(){ const q = SAI.pickQuest(); return q ? q.id : null; }, progress(key, n){ SAI.progress(key, n); return SAI.quest(); }, openDirector(){ SAI.openDirector(); return true; }, closeDirector(){ const m = $('#v96StoryModal'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); } return true; }, retortBar(){ const b = $('#v96Retort'); return b ? { on: b.classList.contains('on'), buttons: Array.from(b.querySelectorAll('[data-retort]')).map(x => x.textContent) } : null; }, chatN(){ return (D.game.storyAI || {}).chatN || 0; } }
});

})(window.CPL);
