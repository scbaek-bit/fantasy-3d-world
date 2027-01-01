/* 👑 팡팡 펫 월드 (PANGPANG PET WORLD) v145 — 스토리 1~5장 아크 · 진행 · 보상 모듈
   ────────────────────────────────────────────────────────────────────────────────
   v145 세계관 동기화: 왕관 엠블럼 · 햇살 왕국 · 펫들의 놀이터 · 오락실 아케이드 모험
   · 5장 아크 데이터: 1장 햇살 왕국의 왕관 엠블럼 → 2장 바람 부는 초록 언덕 → 3장 디저트 카페 & 오락실 아케이드
     → 4장 고대 대성당 던전 → 5장 별빛 결전 (장별 제목·부제·오프닝 2줄·클리어 2줄·목표 체크리스트·보상)
   · Additive 세이브: SAVE_KEY 'cube-pet-land-v37-save' · SAVE_VERSION 37 불변.
     기존 저장 객체에 chapter:{ cur, cleared } 필드만 안전하게 추가(없으면 기본값, 이상값 정규화).
     · 목표 판정은 전부 기존 저장 필드(captured·feeds·trophies·arcade.games.*.stars·furnSlots·vip·dungeon·hero)에서 읽는다.
     · 칭호(보상)는 cleared 에서 파생 — 추가 저장 필드 0.
   · UI: 깔끔한 스토리 진행 모달 CPL.V143Story.open() + 현재 챕터 1줄 요약 API
     (summary() · summaryLine() · cardHTML() · mountCard()) — 메인/오락실 어디서든 바로 호출.
   · 다른 파일 무접촉: index.html 에 <script>/<link> 각 1줄 + style-v143-story.css 만 추가.
   · 어떤 모듈이 없어도 예외 0 (전부 옵셔널 가드) · 중복 로드 멱등.
*/
(function(root){
'use strict';
if (!root || (root.CPL && root.CPL.V143Story && root.CPL.V143Story.__installed)) return;

/* ================================================================ 0) 상수 */
var SAVE_KEY = 'cube-pet-land-v37-save';
var SAVE_VERSION = 37;
var TOTAL = 5;
var LAYER_ID = 'v143StoryLayer';
var V = '143.0.1';
var ICON = 'assets/icons/chibi/128/';
var CORE5 = ['rush', 'survival', 'match3', 'suika', 'mole']; /* 오락실 5종 — 3장 '3종 1스테이지 클리어' 기준 */

function C(){ return root.CPL || null; }
function num(v, d){ var n = Number(v); return (typeof n === 'number' && isFinite(n)) ? n : (d || 0); }
function arr(v){ return Array.isArray(v) ? v : []; }
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
function curGame(g){
  if (g && typeof g === 'object') return g;
  var D = C(); return (D && D.game && typeof D.game === 'object') ? D.game : null;
}

/* ================================================================ 1) 기존 저장 필드 판정 헬퍼 (읽기 전용) */
function petCount(g){ return arr(g.captured).length; }
function feedCount(g){ return Math.max(0, num(g.feeds, 0)); }
function bronzeWon(g){
  return !!(g.trophies && g.trophies.bronze) || num(g.cupsWon && g.cupsWon.bronze, 0) >= 1;
}
function furnPlaced(g){
  var s = (g.furnSlots && typeof g.furnSlots === 'object') ? g.furnSlots : {}; var n = 0;
  for (var k in s) if (Object.prototype.hasOwnProperty.call(s, k) && s[k]) n++;
  return n;
}
function stageCleared(g, id, stage){
  var ag = g.arcade && g.arcade.games && g.arcade.games[id]; if (!ag) return false;
  return num(ag.stars && ag.stars[stage], 0) >= 1 || num(ag.best, 0) >= stage;
}
function coreCleared(g){
  var n = 0; for (var i = 0; i < CORE5.length; i++) if (stageCleared(g, CORE5[i], 1)) n++;
  return n;
}
function vipServed(g){
  return num(g.vip && g.vip.served, 0) >= 1 || num(g.daily && g.daily.tipsEarned, 0) > 0;
}
function dungeonCleared(g){ return Math.max(0, num(g.dungeon && g.dungeon.cleared, 0)); }
function dungeonBoss(g){ return !!(g.dungeon && g.dungeon.bossDefeated); }
function heroLvl(g){ return Math.max(1, num(g.hero && g.hero.lvl, 1)); }

/* ================================================================ 2) 보상 정의 */
var REWARD_META = {
  coins:   { key: 'coins',   icon: ICON + 'coin.png',           label: function(r){ return '코인 +' + r.n; } },
  treats:  { key: 'treats',  icon: ICON + 'evo_candy.png',      label: function(r){ return '진화 사탕 +' + r.n; } },
  tickets: { key: 'tickets', icon: ICON + 'arcade_ticket.png',  label: function(r){ return '오락실 티켓 +' + r.n; } },
  title:   { key: 'title',   icon: ICON + 'crown_rank.png',     label: function(r){ return '칭호 「' + r.name + '」'; } }
};
function rewardView(r){
  var m = REWARD_META[r.kind] || { icon: ICON + 'gift_box.png', label: function(){ return String(r.kind); } };
  return { kind: r.kind, n: r.n || 0, name: r.name || '', icon: m.icon, label: m.label(r) };
}
function titleRewardOf(def){
  var rw = arr(def && def.rewards);
  for (var i = 0; i < rw.length; i++) if (rw[i].kind === 'title') return rw[i];
  return null;
}

/* ================================================================ 3) 5장 스토리 아크 데이터 */
var CHAPTERS = [
  {
    id: 1, key: 'plaza', no: '1장',
    title: '햇살 왕국의 왕관 엠블럼',
    subtitle: '햇살 왕국 · 펫들의 놀이터가 시작되는 광장',
    place: '햇살 왕국 · 팡팡 광장',
    img: 'assets/images/roadmap/rush-01-castle-plaza.webp',
    icon: ICON + 'home_plaza.png',
    open: [
      '왕관 엠블럼이 반짝! 여기는 펫들과 모험가가 함께 노는 햇살 왕국이야.',
      '광장 옆 야생 펫에게 간식을 주면 첫 친구가 돼 줄지도 몰라!'
    ],
    clear: [
      '첫 친구가 생겼어! 이제 햇살 왕국 곳곳을 함께 걸어 다닐 수 있어.',
      '다음은 바람 부는 초록 언덕 — 결투장과 첫 보스가 우리를 기다리고 있어!'
    ],
    goals: [
      { id: 'friend', text: '야생 펫에게 간식 주기 → 첫 친구 만들기', check: function(g){ return petCount(g) >= 1; } },
      { id: 'feed',   text: '친구가 된 펫에게 요리 먹이기', check: function(g){ return feedCount(g) >= 1; } },
      { id: 'buddy',  text: '광장에서 친구 한 마리 더 사귀기', check: function(g){ return petCount(g) >= 2; } }
    ],
    rewards: [
      { kind: 'coins',  n: 150 },
      { kind: 'treats', n: 1 },
      { kind: 'title',  name: '광장의 첫 친구' }
    ]
  },
  {
    id: 2, key: 'field', no: '2장',
    title: '바람 부는 초록 언덕',
    subtitle: '초록 언덕 · 200×200m 햇살 들판 너머로',
    place: '바람 부는 초록 언덕',
    img: 'assets/images/roadmap/ch1-meadow.webp',
    icon: ICON + 'map_pin.png',
    open: [
      '햇살 왕국 밖으로 나오니 바람이 부는 넓은 초록 언덕이 펼쳐졌어.',
      '언덕에는 결투장과 왕도깨비버섯이 지키는 첫 필드 보스가 기다려!'
    ],
    clear: [
      '브론즈 컵의 트로피를 들어 올렸어! 언덕의 펫들도 우리 편이 됐어.',
      '이제 달콤한 디저트 향이 솔솔 나는 카페와 오락실 아케이드로 가 볼까?'
    ],
    goals: [
      { id: 'bronze',  text: '결투장 브론즈 컵 1승', check: function(g){ return bronzeWon(g); } },
      { id: 'capture', text: '들판 야생 펫 3마리 포획', check: function(g){ return petCount(g) >= 3; } },
      { id: 'rush2',   text: '팡팡 러시! 「성문 전령」 2스테이지 클리어', check: function(g){ return stageCleared(g, 'rush', 2); } }
    ],
    rewards: [
      { kind: 'coins',   n: 250 },
      { kind: 'treats',  n: 3 },
      { kind: 'tickets', n: 1 },
      { kind: 'title',   name: '들판의 길잡이' }
    ]
  },
  {
    id: 3, key: 'cafe', no: '3장',
    title: '디저트 카페 & 오락실 아케이드',
    subtitle: '카페 & 오락실 아케이드 · 달콤함과 소동이 가득',
    place: '디저트 카페 · 오락실 아케이드',
    img: 'assets/images/roadmap/match3-01-candy-shop.webp',
    icon: ICON + 'cafe_cake.png',
    open: [
      '달콤한 디저트 향이 솔솔~ 카페 손님들이 벌써 줄을 서 있네!',
      '오락실 아케이드 불빛도 반짝반짝! 오늘은 어느 게임부터 해 볼까?'
    ],
    clear: [
      '카페에 우리만의 자리가 생겼어! 손님도 펭귄 셰프도 엄지 척!',
      '오락실 친구들이 알려 줬어 — 고대 대성당 던전에 보물이 잠들어 있다고 해.'
    ],
    goals: [
      { id: 'furn',   text: '내 카페에 가구 1개 놓기', check: function(g){ return furnPlaced(g) >= 1; } },
      { id: 'arcade', text: '오락실 5종 중 3종 1스테이지 클리어', check: function(g){ return coreCleared(g) >= 3; } },
      { id: 'vip',    text: '카페 손님 첫 주문 성공', check: function(g){ return vipServed(g); } }
    ],
    rewards: [
      { kind: 'coins',   n: 300 },
      { kind: 'treats',  n: 5 },
      { kind: 'tickets', n: 3 },
      { kind: 'title',   name: '디저트 카페 단골' }
    ]
  },
  {
    id: 4, key: 'dungeon', no: '4장',
    title: '고대 대성당 던전',
    subtitle: '던전 · 170×211m 햇살 왕국 아래 잠든 지하 성당',
    place: '고대 대성당 던전',
    img: 'assets/images/roadmap/tileking-06-tile-temple.webp',
    icon: ICON + 'chest_treasure.png',
    open: [
      '성당 문이 쿵 하고 열렸어. 어둠 속에서 오래된 수호자가 깨어난다!',
      '던전 보스는 체력 50%에서 2페이즈로 변신한다고 해. 조심해!'
    ],
    clear: [
      '대성당의 수호자를 쓰러뜨렸어! 빛나는 희귀 보물이 쏟아진다.',
      '하늘 너머 별구름 성채에서 별빛의 종소리가 들려. 마지막 여정이 기다리고 있어!'
    ],
    goals: [
      { id: 'boss',    text: '던전 1층 보스 격파', check: function(g){ return dungeonBoss(g); } },
      { id: 'clear3',  text: '던전 3스테이지 클리어', check: function(g){ return dungeonCleared(g) >= 3; } },
      { id: 'codex',   text: '타일 트리오! 「고대 도감 보관소」 1스테이지 클리어 (도감 파편)', check: function(g){ return stageCleared(g, 'tileking', 1); } }
    ],
    rewards: [
      { kind: 'coins',   n: 450 },
      { kind: 'treats',  n: 6 },
      { kind: 'tickets', n: 2 },
      { kind: 'title',   name: '대성당 탐험가' }
    ]
  },
  {
    id: 5, key: 'star', no: '5장',
    title: '별빛 결전',
    subtitle: '별구름 성채 · 햇살 왕국의 밤하늘 너머 마지막 싸움',
    place: '별빛 너머 · 별구름 성채',
    img: 'assets/images/roadmap/ch6-sky-castle.webp',
    icon: ICON + 'star_gold.png',
    open: [
      '별빛의 종이 울리지 않으면 햇살 왕국의 밤하늘 별이 하나씩 사라진대.',
      '별을 삼킨 그림자 왕이 기다린다. 3페이즈 격전 — 왕관 엠블럼의 힘으로 별빛을 되찾자!'
    ],
    clear: [
      '별빛의 종이 다시 울렸어! 밤하늘 가득 별이 쏟아진다.',
      '별을 삼킨 그림자 왕은 물러갔고, 햇살 왕국과 펫들의 놀이터에 평화가 돌아왔어. 축제를 즐겨!'
    ],
    goals: [
      { id: 'bell',   text: '별빛의 종 되찾기 — 던전 5스테이지 돌파', check: function(g){ return dungeonCleared(g) >= 5; } },
      { id: 'shadow', text: '최종 보스 「별을 삼킨 그림자 왕」 격파 — 던전 보스 격파 + 영웅 Lv.10', check: function(g){ return dungeonBoss(g) && heroLvl(g) >= 10; } },
      { id: 'all5',   text: '전 미니게임 별빛 테마 도전 — 오락실 5종 모두 1스테이지 클리어', check: function(g){ return coreCleared(g) >= CORE5.length; } }
    ],
    rewards: [
      { kind: 'coins',   n: 800 },
      { kind: 'treats',  n: 10 },
      { kind: 'tickets', n: 5 },
      { kind: 'title',   name: '별빛 수호자' }
    ]
  }
];

/* ================================================================ 4) Additive 세이브 — chapter:{ cur, cleared } */
function normalizeChapter(raw){
  var src = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : null;
  var list = (src && Array.isArray(src.cleared)) ? src.cleared : [];
  var cleared = [];
  for (var i = 0; i < list.length; i++) {
    var n = Number(list[i]);
    if (isFinite(n) && Math.floor(n) === n && n >= 1 && n <= TOTAL && cleared.indexOf(n) < 0) cleared.push(n);
  }
  cleared.sort(function(a, b){ return a - b; });
  var cur = 1; while (cur <= TOTAL && cleared.indexOf(cur) >= 0) cur++;
  if (cur > TOTAL) cur = TOTAL;
  var norm = { cur: cur, cleared: cleared };
  var patched = false;
  if (!src) patched = true;
  else {
    if (src.cur !== norm.cur) patched = true;
    if (!Array.isArray(src.cleared) || src.cleared.length !== cleared.length) patched = true;
    else for (var k = 0; k < cleared.length; k++) if (src.cleared[k] !== cleared[k]) { patched = true; break; }
    for (var key in src) if (Object.prototype.hasOwnProperty.call(src, key) && key !== 'cur' && key !== 'cleared') { patched = true; break; }
  }
  return { chapter: norm, patched: patched };
}
/* g.chapter 를 안전하게 보정 — 없으면 { cur:1, cleared:[] } 추가, 이상값은 정규화, 다른 필드는 무접촉 */
function applyTo(g){
  if (!g || typeof g !== 'object') return { chapter: { cur: 1, cleared: [] }, patched: false };
  var res = normalizeChapter(g.chapter);
  if (res.patched) {
    g.chapter = { cur: res.chapter.cur, cleared: res.chapter.cleared.slice() };
    res.chapter = g.chapter;
  }
  return res;
}
function persist(g){
  var D = C(); if (!D || typeof D.save !== 'function') return false;
  if (D.game !== g) return false;
  if (D.saveBlockedReason) return false;
  try { return D.save() !== false; } catch (e) { return false; }
}
/* 공개 ensure — chapter 필드 보정 + (opts.persist) 즉시 저장 */
function ensure(g, opts){
  g = curGame(g); if (!g) return null;
  var out = applyTo(g);
  if (out.patched && opts && opts.persist) persist(g);
  return g.chapter;
}

/* ================================================================ 5) 진행 판정 · 보상 지급 */
function isUnlocked(n, g){
  var ch = ensure(g); if (!ch) return false;
  return n === 1 || ch.cleared.indexOf(n - 1) >= 0;
}
function status(n, g){
  g = curGame(g); if (!g) return null;
  n = num(n, 0); var def = CHAPTERS[n - 1]; if (!def) return null;
  var ch = ensure(g);
  var cleared = ch.cleared.indexOf(n) >= 0;
  var unlocked = n === 1 || ch.cleared.indexOf(n - 1) >= 0;
  var goals = def.goals.map(function(gl){
    var done = false; try { done = !!gl.check(g); } catch (e) { done = false; }
    return { id: gl.id, text: gl.text, done: done };
  });
  var doneCount = 0; for (var i = 0; i < goals.length; i++) if (goals[i].done) doneCount++;
  return {
    id: def.id, no: def.no, title: def.title, subtitle: def.subtitle, place: def.place, icon: def.icon,
    cleared: cleared, unlocked: unlocked, isCurrent: unlocked && !cleared && ch.cur === n,
    goals: goals, done: doneCount, total: goals.length,
    percent: goals.length ? Math.round(doneCount / goals.length * 100) : 0,
    claimable: unlocked && !cleared && doneCount === goals.length,
    rewards: def.rewards.map(rewardView),
    titleName: (titleRewardOf(def) || {}).name || ''
  };
}
function allStatus(g){
  g = curGame(g); if (!g) return [];
  var out = []; for (var i = 1; i <= TOTAL; i++) out.push(status(i, g));
  return out;
}
function claimableCount(g){
  var list = allStatus(g), n = 0; for (var i = 0; i < list.length; i++) if (list[i].claimable) n++;
  return n;
}
function grantRewards(g, rewards){
  var out = [];
  for (var i = 0; i < rewards.length; i++) {
    var r = rewards[i]; if (!r) continue;
    if (r.kind === 'coins') g.coins = Math.max(0, num(g.coins, 0)) + r.n;
    else if (r.kind === 'treats') g.treats = Math.max(0, num(g.treats, 0)) + r.n;
    else if (r.kind === 'tickets') {
      if (!g.arcade || typeof g.arcade !== 'object') g.arcade = {};
      g.arcade.tickets = Math.max(0, num(g.arcade.tickets, 0)) + r.n;
    } else if (r.kind === 'title') { /* 칭호는 cleared 에서 파생 — 저장 필드 추가 없음 */ }
    out.push(rewardView(r));
  }
  return out;
}
/* 보상 수령 — 잠금·미완료·이미 완료(중복 보상 차단) 시 아무것도 지급하지 않는다 */
function claim(n, g){
  g = curGame(g); if (!g) return { ok: false, reason: 'no_game' };
  n = num(n, 0); var def = CHAPTERS[n - 1]; if (!def) return { ok: false, reason: 'bad_chapter' };
  var ch = ensure(g);
  if (ch.cleared.indexOf(n) >= 0) return { ok: false, reason: 'already', n: n, no: def.no };
  if (n !== 1 && ch.cleared.indexOf(n - 1) < 0) return { ok: false, reason: 'locked', n: n, no: def.no };
  var st = status(n, g);
  if (!st || st.done < st.total) return { ok: false, reason: 'incomplete', n: n, no: def.no, done: st ? st.done : 0, total: st ? st.total : 0 };
  var granted = grantRewards(g, def.rewards);
  ch.cleared.push(n); ch.cleared.sort(function(a, b){ return a - b; });
  var next = 1; while (next <= TOTAL && ch.cleared.indexOf(next) >= 0) next++;
  var allCleared = next > TOTAL;
  ch.cur = allCleared ? TOTAL : next;
  persist(g);
  return {
    ok: true, n: n, no: def.no, title: def.title, granted: granted,
    cur: ch.cur, next: allCleared ? null : next,
    nextTitle: allCleared ? '' : CHAPTERS[next - 1].title,
    allCleared: allCleared, titleName: (titleRewardOf(def) || {}).name || ''
  };
}
function claimCurrent(g){
  g = curGame(g); if (!g) return { ok: false, reason: 'no_game' };
  var ch = ensure(g); return claim(ch.cur, g);
}
/* 해금된 칭호 목록 — cleared 에서 파생 */
function titles(g){
  g = curGame(g); if (!g) return [];
  var ch = ensure(g); var out = [];
  for (var i = 0; i < ch.cleared.length; i++) {
    var def = CHAPTERS[ch.cleared[i] - 1]; var tr = titleRewardOf(def);
    if (tr) out.push({ n: def.id, no: def.no, name: tr.name, chapter: def.title });
  }
  return out;
}
function currentTitle(g){
  var t = titles(g); return t.length ? t[t.length - 1] : null;
}

/* ================================================================ 6) 현재 챕터 1줄 요약 API (메인/오락실 호출용) */
function stateOf(g){
  g = curGame(g); if (!g) return null;
  var ch = ensure(g);
  return { cur: ch.cur, cleared: ch.cleared.slice(), clearedCount: ch.cleared.length, allCleared: ch.cleared.length >= TOTAL };
}
function summary(g){
  g = curGame(g); if (!g) return null;
  var ch = ensure(g); var st = status(ch.cur, g); if (!st) return null;
  var allCleared = ch.cleared.length >= TOTAL;
  var line = st.no + ' ' + st.title + ' · ' + ((st.cleared || allCleared) ? '완료' : ('목표 ' + st.done + '/' + st.total));
  return {
    cur: ch.cur, no: st.no, title: st.title, subtitle: st.subtitle, place: st.place, icon: st.icon,
    done: st.done, total: st.total, percent: st.percent,
    claimable: st.claimable, cleared: st.cleared, allCleared: allCleared, clearedCount: ch.cleared.length,
    titleName: currentTitle(g) ? currentTitle(g).name : '',
    line: line
  };
}
function summaryLine(g){ var s = summary(g); return s ? s.line : ''; }
function cardHTML(g){
  var s = summary(g); if (!s) return '';
  var prog = (s.cleared || s.allCleared) ? '완료' : ('목표 ' + s.done + '/' + s.total);
  return '<button type="button" class="v143st-mini" data-v143st-open="1" aria-label="스토리 진행 열기 — ' + esc(s.line) + '">' +
    '<img class="v143st-mini-ic" src="' + esc(s.icon) + '?v=163" alt="" draggable="false">' +
    '<span class="v143st-mini-txt"><b>' + esc(s.no) + '</b> ' + esc(s.title) + '</span>' +
    '<span class="v143st-mini-prog' + (s.claimable ? ' is-claim' : '') + '">' + esc(prog) + '</span>' +
  '</button>';
}
function mountCard(el, g){
  if (typeof document === 'undefined') return false;
  var host = (typeof el === 'string') ? document.querySelector(el) : el;
  if (!host) return false;
  host.innerHTML = cardHTML(g);
  return true;
}

/* ================================================================ 7) 스토리 진행 모달 */
var ui = { sel: 1, reward: null };

function badgeOf(s){
  if (s.cleared) return { cls: 'is-done', txt: '완료' };
  if (!s.unlocked) return { cls: 'is-locked', txt: '잠김' };
  if (s.claimable) return { cls: 'is-ready', txt: '보상 받기' };
  return { cls: 'is-cur', txt: '목표 ' + s.done + '/' + s.total };
}
function dotOf(s){
  if (s.cleared) return '<img src="' + ICON + 'check_ok.png?v=163" alt="" draggable="false">';
  if (s.unlocked) return '<b>' + s.id + '</b>';
  return '<img src="' + ICON + 'lock_gold.png?v=163" alt="" draggable="false">';
}
function cardHtml(def, s){
  var b = badgeOf(s);
  var h = '<article class="v143st-card ' + b.cls + '" data-v143st-card="' + def.id + '">' +
    '<div class="v143st-banner"><img src="' + esc(def.img) + '?v=163" alt="" draggable="false">' +
      '<span class="v143st-bno">' + esc(def.no) + '</span><span class="v143st-bstate">' + esc(b.txt) + '</span></div>' +
    '<div class="v143st-cardbody">' +
      '<h3 class="v143st-ctitle">' + esc(def.title) + '</h3>' +
      '<p class="v143st-csub">' + esc(def.subtitle) + '</p>';
  if (!s.unlocked) {
    h += '<div class="v143st-locknote"><img src="' + ICON + 'lock_gold.png?v=163" alt="" draggable="false">' +
      '<span>' + esc((def.id - 1) + '장 「' + CHAPTERS[def.id - 2].title + '」을 먼저 클리어하면 열려요!') + '</span></div>' +
      '</div></article>';
    return h;
  }
  h += '<div class="v143st-sec"><span class="v143st-seclab">오프닝</span><div class="v143st-quote">' +
    def.open.map(function(l){ return '<p>' + esc(l) + '</p>'; }).join('') + '</div></div>';
  h += '<div class="v143st-sec"><span class="v143st-seclab">목표 <b>' + s.done + '/' + s.total + '</b></span><ul class="v143st-goals">' +
    s.goals.map(function(gl){
      return '<li class="v143st-goal' + (gl.done ? ' is-done' : '') + '">' +
        '<span class="v143st-goal-ic" aria-hidden="true">' + (gl.done ? '<img src="' + ICON + 'check_ok.png?v=163" alt="" draggable="false">' : '') + '</span>' +
        '<span class="v143st-goal-tx">' + esc(gl.text) + '</span></li>';
    }).join('') + '</ul></div>';
  h += '<div class="v143st-sec"><span class="v143st-seclab">클리어 보상</span><div class="v143st-rews">' +
    s.rewards.map(function(r){
      return '<span class="v143st-rew' + (r.kind === 'title' ? ' is-title' : '') + '">' +
        '<img src="' + esc(r.icon) + '?v=163" alt="" draggable="false">' + esc(r.label) + '</span>';
    }).join('') + '</div></div>';
  if (s.cleared) {
    h += '<div class="v143st-sec"><span class="v143st-seclab">클리어</span><div class="v143st-quote is-clear">' +
      def.clear.map(function(l){ return '<p>' + esc(l) + '</p>'; }).join('') + '</div></div>';
    h += '<div class="v143st-done-note"><img src="' + ICON + 'check_ok.png?v=163" alt="" draggable="false">' +
      '<span>이 장은 완료했어요' + (s.titleName ? ' · 칭호 「' + esc(s.titleName) + '」 획득' : '') + '</span></div>';
  } else if (s.claimable) {
    h += '<button type="button" class="v143st-claim" data-v143st-claim="' + def.id + '">보상 받기</button>';
  } else {
    h += '<button type="button" class="v143st-claim is-wait" disabled>남은 목표 ' + (s.total - s.done) + '개 — 모두 달성하면 보상!</button>';
  }
  h += '</div></article>';
  return h;
}
function ensureLayer(){
  if (typeof document === 'undefined') return null;
  var layer = document.getElementById(LAYER_ID);
  if (layer) return layer;
  layer = document.createElement('div');
  layer.id = LAYER_ID;
  layer.className = 'v143st-layer';
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML =
    '<div class="v143st-dim" data-v143st-close="1"></div>' +
    '<section class="v143st-sheet" role="dialog" aria-modal="true" aria-label="팡팡 펫 월드 스토리">' +
      '<div class="v143st-grip" aria-hidden="true"></div>' +
      '<header class="v143st-head">' +
        '<div class="v143st-headtxt"><span class="v143st-kicker">스토리 아크 · 1~5장</span><h2 class="v143st-title">팡팡 펫 월드 스토리</h2></div>' +
        /* v151(#66663): 빨간 비트맵 close_x.png → 매끄러운 둥근 벡터 인라인 SVG × (클릭 핸들러 data-v143st-close 불변) */
        '<button type="button" class="v143st-x" data-v143st-close="1" aria-label="스토리 닫기"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="#3A3F45" stroke-width="2.4" stroke-linecap="round"/></svg></button>' +
      '</header>' +
      '<div class="v143st-strip" id="v143StoryStrip" aria-label="장 진행도"></div>' +
      '<div class="v143st-body" id="v143StoryBody"></div>' +
      '<div class="v143st-reward" id="v143StoryReward" aria-hidden="true"></div>' +
    '</section>';
  document.body.appendChild(layer);
  return layer;
}
function render(){
  if (typeof document === 'undefined') return false;
  var g = curGame(); if (!g) return false;
  var ch = ensure(g);
  var layer = document.getElementById(LAYER_ID); if (!layer) return false;
  var sel = num(ui.sel, ch.cur); if (!CHAPTERS[sel - 1]) sel = ch.cur; ui.sel = sel;
  var strip = layer.querySelector('#v143StoryStrip');
  if (strip) {
    strip.innerHTML = '<ol class="v143st-steps">' + CHAPTERS.map(function(c){
      var s = status(c.id, g);
      var cls = s.cleared ? 'is-done' : (c.id === ch.cur ? 'is-cur' : (s.unlocked ? 'is-open' : 'is-locked'));
      return '<li class="v143st-step ' + cls + (c.id === sel ? ' is-sel' : '') + '">' +
        '<button type="button" class="v143st-stepbtn" data-v143st-ch="' + c.id + '" aria-label="' + esc(c.no + ' ' + c.title) + '"' + (c.id === sel ? ' aria-current="true"' : '') + '>' +
          '<span class="v143st-dot">' + dotOf(s) + '</span><span class="v143st-stepno">' + esc(c.no) + '</span></button></li>';
    }).join('') + '</ol>';
  }
  var body = layer.querySelector('#v143StoryBody');
  if (body) {
    var html = '';
    CHAPTERS.forEach(function(c){
      var s = status(c.id, g);
      if (c.id === sel) { html += cardHtml(c, s); return; }
      var b = badgeOf(s);
      html += '<button type="button" class="v143st-row ' + b.cls + '" data-v143st-ch="' + c.id + '">' +
        '<span class="v143st-row-no">' + esc(c.no) + '</span>' +
        '<span class="v143st-row-title">' + esc(c.title) + '</span>' +
        '<span class="v143st-row-state">' + esc(b.txt) + '</span></button>';
    });
    body.innerHTML = html;
  }
  return true;
}
function showReward(res){
  if (typeof document === 'undefined') return false;
  var rw = document.getElementById('v143StoryReward'); if (!rw) return false;
  var list = res.granted.map(function(x){
    return '<li' + (x.kind === 'title' ? ' class="is-title"' : '') + '><img src="' + esc(x.icon) + '?v=163" alt="" draggable="false"><span>' + esc(x.label) + '</span></li>';
  }).join('');
  var nextTxt = res.allCleared ? '별빛의 종을 되찾았어요! 5장 올 클리어 — 축제가 시작돼요!' : ('다음 장 「' + res.nextTitle + '」 잠금 해제!');
  rw.innerHTML = '<div class="v143st-rw-panel" role="alertdialog" aria-label="장 클리어 보상">' +
    '<span class="v143st-rw-kick">' + esc(res.no) + ' 클리어!</span>' +
    '<h3 class="v143st-rw-title">' + esc(res.title) + '</h3>' +
    '<ul class="v143st-rw-list">' + list + '</ul>' +
    '<p class="v143st-rw-next">' + esc(nextTxt) + '</p>' +
    '<button type="button" class="v143st-rw-ok" data-v143st-ok="1">좋아!</button></div>';
  rw.classList.add('is-on'); rw.setAttribute('aria-hidden', 'false');
  return true;
}
function hideReward(){
  if (typeof document === 'undefined') return false;
  var rw = document.getElementById('v143StoryReward'); if (!rw) return false;
  rw.classList.remove('is-on'); rw.setAttribute('aria-hidden', 'true'); rw.innerHTML = '';
  return true;
}
function sfx(name){
  try { if (root.GameAudio && typeof root.GameAudio[name] === 'function') root.GameAudio[name](); } catch (e) {}
}
function open(no, g){
  g = curGame(g); if (!g || typeof document === 'undefined') return false;
  var ch = ensure(g, { persist: true });
  var layer = ensureLayer(); if (!layer) return false;
  var n = num(no, 0);
  ui.sel = CHAPTERS[n - 1] ? n : ch.cur;
  ui.reward = null;
  hideReward();
  render();
  layer.classList.add('is-open'); layer.setAttribute('aria-hidden', 'false');
  scrollToSel();
  sfx('open');
  return true;
}
function close(){
  if (typeof document === 'undefined') return false;
  var layer = document.getElementById(LAYER_ID); if (!layer) return false;
  hideReward();
  layer.classList.remove('is-open'); layer.setAttribute('aria-hidden', 'true');
  return true;
}
function isOpen(){
  if (typeof document === 'undefined') return false;
  var layer = document.getElementById(LAYER_ID);
  return !!(layer && layer.classList.contains('is-open'));
}
function scrollToSel(){
  try {
    if (typeof document === 'undefined') return;
    var layer = document.getElementById(LAYER_ID); if (!layer) return;
    var body = layer.querySelector('#v143StoryBody'); if (!body) return;
    var card = body.querySelector('.v143st-card');
    if (!card) { body.scrollTop = 0; return; }
    var delta = card.getBoundingClientRect().top - body.getBoundingClientRect().top;
    body.scrollTop = Math.max(0, body.scrollTop + delta - 8);
  } catch (e) {}
}
function select(n){
  n = num(n, 0); if (!CHAPTERS[n - 1]) return false;
  ui.sel = n;
  if (!render()) return false;
  scrollToSel();
  sfx('select');
  return true;
}
function onClaim(n){
  var g = curGame(); if (!g) return { ok: false, reason: 'no_game' };
  var res = claim(n, g);
  if (res.ok) {
    ui.sel = res.n; ui.reward = res;
    render(); scrollToSel(); showReward(res);
    sfx('levelup');
    try { var D = C(); if (D && D.UI && D.UI.refreshHud) D.UI.refreshHud(); } catch (e) {}
    try {
      var D2 = C();
      if (D2 && D2.UI && typeof D2.UI.toast === 'function') D2.UI.toast(res.no + ' 클리어! ' + res.granted.map(function(x){ return x.label; }).join(' · '), 'good');
    } catch (e) {}
  } else {
    sfx('click');
  }
  return res;
}

/* ================================================================ 8) 부트 훅 — D.load 직후 chapter 필드 보정 (additive)
   ※ petland-data.js 의 D.load 는 defaultGame 스키마에 있는 키만 복사하므로(무접촉 파일) chapter 는
     기본값에 없다 → 로드 전에 저장본의 chapter 를 읽어 두었다가 로드 직후 D.game.chapter 로 되살린다.
     (저장 키·버전·다른 필드는 그대로, 새 키는 만들지 않는다) */
function readSavedChapter(D){
  try {
    var ls = root.localStorage; if (!ls || typeof ls.getItem !== 'function') return undefined;
    var raw = ls.getItem(D.SAVE_KEY); if (raw == null) return undefined;
    var obj = JSON.parse(raw);
    if (obj && typeof obj === 'object' && !Array.isArray(obj) && Object.prototype.hasOwnProperty.call(obj, 'chapter')) return obj.chapter;
  } catch (e) {}
  return undefined;
}
function hookBoot(){
  var D = C(); if (!D) return;
  if (typeof D.load === 'function' && !D.load.__v143story) {
    var orig = D.load;
    var wrapped = function(){
      var savedCh;
      try { savedCh = readSavedChapter(D); } catch (e) { savedCh = undefined; }
      var r = orig.apply(this, arguments);
      try {
        if (r) {
          var restored = savedCh !== undefined && D.game && typeof D.game === 'object';
          if (restored) D.game.chapter = savedCh;
          var out = applyTo(D.game);
          var needSave = out.patched;
          if (restored && !needSave) {
            var still = undefined; try { still = readSavedChapter(D); } catch (e2) { still = undefined; }
            if (still === undefined) needSave = true; /* 안쪽 D.load 래퍼(v96)가 chapter 없는 본을 저장했으면 되살려 다시 저장 */
          }
          if (needSave && !D.saveBlockedReason && typeof D.save === 'function') D.save();
        } else {
          applyTo(D.game);
        }
      } catch (e) {}
      return r;
    };
    wrapped.__v143story = true;
    D.load = wrapped;
  }
  try {
    var o = applyTo(D.game);
    if (o.patched && D.app && D.app.ready && !D.saveBlockedReason && typeof D.save === 'function') D.save();
  } catch (e) {}
}
try { hookBoot(); } catch (e) {}

/* ================================================================ 9) 클릭 위임 (모달 + 1줄 카드 열기) */
function onDocClick(e){
  try {
    var t = e.target; if (!t || !t.closest) return;
    var op = t.closest('[data-v143st-open]');
    if (op) { e.preventDefault(); open(); return; }
    if (!t.closest('#' + LAYER_ID)) return;
    if (t.closest('[data-v143st-close]')) { e.preventDefault(); close(); return; }
    var ok = t.closest('[data-v143st-ok]'); if (ok) { e.preventDefault(); hideReward(); return; }
    var cl = t.closest('[data-v143st-claim]');
    if (cl) { if (!cl.disabled) onClaim(num(cl.getAttribute('data-v143st-claim'), 0)); return; }
    var chb = t.closest('[data-v143st-ch]');
    if (chb) { select(num(chb.getAttribute('data-v143st-ch'), 0)); return; }
  } catch (er) {}
}
if (typeof document !== 'undefined') {
  try { document.addEventListener('click', onDocClick, false); } catch (e) {}
  try {
    document.addEventListener('keydown', function(e){ if (e && (e.key === 'Escape' || e.keyCode === 27)) close(); }, false);
  } catch (e) {}
  try { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hookBoot, { once: true }); } catch (e) {}
  try { setTimeout(hookBoot, 600); } catch (e) {}
}

/* ================================================================ 10) 공개 API */
var api = {
  __installed: true,
  VERSION: V,
  SAVE_KEY: SAVE_KEY,
  SAVE_VERSION: SAVE_VERSION,
  TOTAL: TOTAL,
  CORE5: CORE5,
  CHAPTERS: CHAPTERS,
  REWARD_META: REWARD_META,
  /* 세이브 */
  ensure: ensure,
  state: stateOf,
  saveKey: function(){ var D = C(); return D ? D.SAVE_KEY : null; },
  /* 진행 */
  status: status,
  allStatus: allStatus,
  isUnlocked: isUnlocked,
  claimableCount: claimableCount,
  claim: claim,
  claimCurrent: claimCurrent,
  titles: titles,
  currentTitle: currentTitle,
  /* 1줄 요약 카드 API */
  summary: summary,
  summaryLine: summaryLine,
  cardHTML: cardHTML,
  mountCard: mountCard,
  /* 모달 */
  open: open,
  close: close,
  isOpen: isOpen,
  select: select,
  _render: render,
  _scrollToSel: scrollToSel,
  _onClaim: onClaim,
  _hideReward: hideReward
};
var D0 = root.CPL || (root.CPL = {});
D0.V143Story = api;
root.CPL_V143STORY = api;
})(typeof window !== 'undefined' ? window : globalThis);
