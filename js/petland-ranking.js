/* 🏆 팡팡 펫 월드 (PANGPANG PET WORLD) v114 — 통합 랭킹 TOP 10 리더보드 (window.CPL_RANKING)
   -----------------------------------------------------------------------------------------------
   #57709 · #57712 — 경쟁심 폭발 상용 TOP 10 리더보드 (독립 모듈 · 다른 파일 무접촉 · 브라우저 API 없어도 예외 0)

   · 탭 6종 : 종합/도감(codex) · 오션 먹방!(aqua) · 몬스터 웨이브!(survival) · 팡팡 러시!(rush) · 스위트 팡팡!(match3) · 타일 트리오!(tileking)
   · 탭별 TOP 10 : 1·2·3위 금/은/동 원형 배지 · 닉네임(한국/영문 캐주얼 시드) · Lv/기록 · 점수(tabular-nums)
                  · 주간 시즌(KST 월요일 시작, ISO 주차) 시드 → 주마다 자연스러운 순위 변동 + ▲/▼ 주간 변동폭
   · 내 실제 기록 자동 반영 : 게임 저장 데이터(CPL.game 또는 localStorage 'cube-pet-land-v37-save') + submitScore()
   · 하단 고정 '내 순위 N위 · 내 기록' + '다음 순위까지 -N점!' + 다음 순위까지 진행 바 (10위 밖이어도 항상 표시)
   · 순위 상승! → CPL_POP?.show('순위 상승!', …, 'levelup') / CPL_HAPTICS?.play('victory') 옵셔널 연동
   · 상용 1톤 UI 시트 : 완전 불투명 #FAF8F4 웜 크림 · #1E5B52 딥틸 · border:0 · backdrop-filter:none
                        · text-shadow:none · box-shadow:none · 터치 44px+ · tabular-nums · 플랫 ×
                        (CSS 는 JS 가 <style id="cplRankStyle"> 로 주입 — 외부 CSS 파일 무접촉)
   · 저장 : localStorage 'cpl-ranking-v1' (깨진 데이터/잘못된 타입 자동 복구 · 저장소 없음·쿼터 초과에도 예외 0)

   공개 API (window.CPL_RANKING)
     open(tabId?)                     → boolean  랭킹 시트 열기 (탭 생략 시 마지막 탭/종합·도감)
     close()                          → boolean  시트 닫기
     setTab(tabId)                    → boolean  탭 전환 ('종합/도감'·'아쿠아'·'매치3' 같은 한글 별칭 허용)
     submitScore(tabId, score, meta?) → object   내 기록 제출 { ok, tab, score, best, prevBest, improved, rank, prevRank, rankUp, gap, … }
     refresh()                        → boolean  열려 있으면 현재 기록·게임 데이터로 다시 그리기
     isOpen()                         → boolean
     getTab()                         → string   현재 선택된 탭 id
     getState()                       → { version, tab, open, repairs, store, hasDom }
     getTabs()                        → [{ id, ko, unit, crit }] × 6
     getSeason(now?)                  → { key:'2026-W53', serial, year, week, daysLeft, label }
     getMyRecord(tabId)               → { tab, score, meta, has }
     getBoard(tabId, now?)            → [{ rank, name, lv, score, rec, delta }] × 48 (상위 경쟁자 풀 · 결정적)
     getStanding(tabId, now?)         → { rank, total, myScore, gap, pct, top[10], next, inTop10, … }
     reset()                          → boolean  내 제출 기록·랭킹 저장 초기화 (게임 세이브는 무접촉)
     VERSION · STORE_KEY · TABS

   index.html 통합 (1줄, </body> 직전 · petland-haptics.js 뒤):
     <script src="js/petland-ranking.js?v=168"></script>

   게임 코드 연결 예시(선택):
     CPL_RANKING.submitScore('rush', result.score, { stage: result.stage });
     CPL_RANKING.open('survival');
   ----------------------------------------------------------------------------------------------- */
(function(root){
'use strict';
if (!root) return;
if (root.CPL_RANKING) return; /* 중복 로드 멱등 */
/* v162(#68762·#68772): 기능성 폰트 기호(▲·▼) 금지 — 균일 2.4px 선 인라인 SVG */
var V162_ARROW_UP = '<svg class="v162-gl v162-gl-aup" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
var V162_ARROW_DOWN = '<svg class="v162-gl v162-gl-adown" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>';

var VERSION = '114';
var STORE_KEY = 'cpl-ranking-v1';
var SAVE_KEY = 'cube-pet-land-v37-save';
var SHEET_ID = 'cplRankSheet';
var STYLE_ID = 'cplRankStyle';
var POOL_N = 48;           /* 경쟁자 풀 (TOP 10 표시 + 11~48위 숨김 추적 → 내 순위/다음 순위 계산) */
var SCORE_CAP = 999999999;

/* ---------------- 탭 6종 (표시 순서 고정) ---------------- */
var TABS = [
  { id: 'codex',    ko: '종합/도감',   unit: '점', crit: '도감 등록 + 영웅 Lv + 오락실 Lv', top: 4380, floor: 480,  decay: 0.855, step: 5,  lvMax: 30 },
  { id: 'aqua',     ko: '오션 먹방!',  unit: '점', crit: '오션 먹방! 최고 점수',          top: 7860, floor: 980,  decay: 0.860, step: 10, lvMax: 30 },
  { id: 'survival', ko: '몬스터 웨이브!', unit: '킬', crit: '몬스터 웨이브! 최다 처치',   top: 1180, floor: 44,   decay: 0.870, step: 1,  lvMax: 30 },
  { id: 'rush',     ko: '팡팡 러시!',  unit: '점', crit: '팡팡 러시! 한 판 최고 점수',    top: 5980, floor: 480,  decay: 0.860, step: 10, lvMax: 30 },
  { id: 'match3',   ko: '스위트 팡팡!', unit: '점', crit: '스위트 팡팡! 한 판 최고 점수', top: 9840, floor: 1120, decay: 0.865, step: 10, lvMax: 30 },
  { id: 'tileking', ko: '타일 트리오!', unit: '점', crit: '타일 트리오! 한 판 최고 점수', top: 7420, floor: 760,  decay: 0.865, step: 10, lvMax: 30 }
];
var TAB_BY_ID = {};
(function(){ for (var i = 0; i < TABS.length; i++) TAB_BY_ID[TABS[i].id] = TABS[i]; })();

var TAB_ALIAS = {
  'codex': 'codex', '종합': 'codex', '도감': 'codex', '종합/도감': 'codex', '종합·도감': 'codex', '종합 도감': 'codex',
  'overall': 'codex', 'all': 'codex', 'total': 'codex', 'collection': 'codex',
  'aqua': 'aqua', '아쿠아': 'aqua', '3d아쿠아': 'aqua', '3d 아쿠아': 'aqua', 'aqua3d': 'aqua', '3d-aqua': 'aqua',
  'survival': 'survival', '서바이벌': 'survival', '펫서바이벌': 'survival', '펫 서바이벌': 'survival', 'sv': 'survival',
  'rush': 'rush', '러시': 'rush', '펫러시': 'rush', '펫 러시': 'rush',
  'match3': 'match3', '매치3': 'match3', '매치-3': 'match3', '매치 3': 'match3', 'm3': 'match3',
  'tileking': 'tileking', '타일킹': 'tileking', '타일 킹': 'tileking', '타일 트리오': 'tileking', '타일 트리오!': 'tileking', 'tile': 'tileking', 'tk': 'tileking',
  '오션 먹방': 'aqua', '오션 먹방!': 'aqua', '몬스터 웨이브': 'survival', '몬스터 웨이브!': 'survival', '팡팡 러시': 'rush', '팡팡 러시!': 'rush', '스위트 팡팡': 'match3', '스위트 팡팡!': 'match3'
};

/* ---------------- 실감 나는 한국/영문 캐주얼 닉네임 시드 (중복 0) ---------------- */
var NICKNAMES = [
  '큐비러버', '펫수집왕', '달빛여우', '복숭아젤리', '구름빵', '젤리곰', '수박화채', '초코칩', '민트초코', '별사탕',
  '도토리', '호두과자', '복실이', '몽글몽글', '콩콩이', '딸기우유', '바나나킥', '감귤왕', '고구마', '호떡',
  '붕어빵', '솜사탕', '옥수수', '메론빵', '참외킹', '냥냥펀치', '토끼풀', '해바라기', '반딧불', '무지개물고기',
  '용감한펫', '큐브대장', '슈크림', '달고나', '요구르트', '초코우유',
  'Mochi', 'Luna', 'Biscuit', 'PixelPet', 'Nova', 'Kiwi', 'Tofu', 'Coco', 'Milo', 'Jelly',
  'BaoBao', 'Yuzu', 'Mango', 'Taro', 'Pudding', 'Bubbles', 'Bean', 'Clover', 'Pebble', 'Ziggy',
  'Sprout', 'Noodle', 'Dumpling', 'Cinnamon', 'Cupcake', 'Peachy', 'Kiko', 'Roro', 'Moko', 'Bibi'
];

/* ---------------- 환경 접근 (전부 예외 0 가드) ---------------- */
function doc(){ try { return root.document || (typeof document !== 'undefined' ? document : null); } catch (e) { return null; } }
function ls(){ try { if (root.localStorage) return root.localStorage; } catch (e) {} try { if (typeof localStorage !== 'undefined') return localStorage; } catch (e) {} return null; }
function nowMs(){ try { var n = Date.now(); return (typeof n === 'number' && isFinite(n)) ? n : 0; } catch (e) { return 0; } }
function has(o, k){ try { return Object.prototype.hasOwnProperty.call(o, k); } catch (e) { return false; } }

/* ---------------- 결정적 난수 (해시 + mulberry32) ---------------- */
function hashStr(s){
  s = String(s);
  var h = 2166136261 >>> 0;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function mulberry32(a){
  a = a >>> 0;
  return function(){
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(arr, rng){
  for (var i = arr.length - 1; i > 0; i--) {
    var j = Math.floor(rng() * (i + 1));
    var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
  }
  return arr;
}

/* ---------------- 숫자·문자 정리 유틸 ---------------- */
function num(v){ var n = (typeof v === 'string' && v.trim() !== '') ? Number(v) : v; return (typeof n === 'number' && isFinite(n) && n > 0) ? n : 0; }
function intIn(v, a, b, def){ var n = (typeof v === 'string' && v.trim() !== '') ? Number(v) : v; if (typeof n !== 'number' || !isFinite(n)) return def; n = Math.floor(n); if (n < a) return a; if (n > b) return b; return n; }
function toScore(v){
  var n = (typeof v === 'string' && v.trim() !== '') ? Number(v) : v;
  if (typeof n !== 'number' || !isFinite(n)) return null;
  if (n < 0) return null;
  n = Math.round(n);
  if (n > SCORE_CAP) n = SCORE_CAP;
  return n;
}
function fmtNum(n){
  n = Math.max(0, Math.round(num(n)));
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
function esc(s){
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function normTab(v){
  if (typeof v !== 'string') return null;
  var k = v.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!k) return null;
  if (has(TAB_BY_ID, k)) return k;
  if (has(TAB_ALIAS, k)) return TAB_ALIAS[k];
  return null;
}
function metaText(meta){
  if (meta == null) return '';
  if (typeof meta === 'string') return meta.replace(/\s+/g, ' ').trim().slice(0, 48);
  if (typeof meta === 'object') {
    var out = [];
    for (var k in meta) {
      if (!has(meta, k)) continue;
      var v = meta[k];
      if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
        out.push(String(k).slice(0, 12) + ' ' + String(v).slice(0, 14));
        if (out.length >= 3) break;
      }
    }
    return out.join(' · ').slice(0, 48);
  }
  return String(meta).slice(0, 48);
}

/* ---------------- 주간 시즌 (KST · ISO 주차 · 월요일 시작) ---------------- */
function seasonInfo(at){
  var t = (typeof at === 'number' && isFinite(at)) ? at : nowMs();
  var d = new Date(t + 9 * 3600000); /* KST = UTC+9 */
  var ud = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  var dow = (ud.getUTCDay() + 6) % 7; /* 월=0 … 일=6 */
  var thu = new Date(ud.getTime());
  thu.setUTCDate(ud.getUTCDate() + (3 - dow)); /* 이 주의 목요일 → ISO 주 귀속 연/주 */
  var isoYear = thu.getUTCFullYear();
  var doy = Math.floor((Date.UTC(isoYear, thu.getUTCMonth(), thu.getUTCDate()) - Date.UTC(isoYear, 0, 1)) / 86400000) + 1;
  var week = Math.floor((doy - 1) / 7) + 1;
  if (week < 1) week = 1; if (week > 53) week = 53;
  var serial = isoYear * 54 + week;
  var daysLeft = 6 - dow; /* 월요일 D-6 … 일요일 D-0 */
  return {
    key: isoYear + '-W' + (week < 10 ? '0' + week : String(week)),
    serial: serial,
    year: isoYear,
    week: week,
    daysLeft: daysLeft,
    label: isoYear + '년 ' + week + '주차'
  };
}

/* ---------------- 결정적 경쟁자 보드 (탭 × 주차) ---------------- */
var rawCache = {};
var boardCache = {};
function rawBoard(tabId, serial){
  var ck = tabId + '@' + serial;
  if (rawCache[ck]) return rawCache[ck];
  var tab = TAB_BY_ID[tabId];
  /* 1) 탭 고정 멤버 48명 (모든 주차 동일 인물 풀 · 앞일수록 실력 상위) */
  var deck = shuffle(NICKNAMES.slice(), mulberry32(hashStr('cplrk:pool:' + tabId))).slice(0, Math.min(POOL_N, NICKNAMES.length));
  /* 2) 주차별 컨디션(±11% + 가끔 대박/부진) → 순위가 주마다 자연스럽게 ±몇 계단씩 움직임 */
  var rng = mulberry32(hashStr('cplrk:season:' + tabId + ':' + serial));
  var rows = [];
  var ceil = Math.round((tab.top * 1.05) / tab.step) * tab.step;
  for (var i = 0; i < deck.length; i++) {
    var name = deck[i];
    var base = tab.floor + (tab.top - tab.floor) * Math.pow(tab.decay, i);
    var jit = 0.89 + rng() * 0.22;
    var form = rng();
    if (form < 0.10) jit *= 1.06; else if (form > 0.90) jit *= 0.94;
    var sc = Math.round((base * jit) / tab.step) * tab.step;
    if (sc > ceil) sc = ceil;
    if (sc < tab.floor) sc = tab.floor;
    rows.push({ name: name, score: sc, tie: hashStr(tabId + ':' + serial + ':' + name) });
  }
  rows.sort(function(a, b){ return (b.score - a.score) || (a.tie - b.tie); });
  for (i = 0; i < rows.length; i++) {
    var r = rows[i];
    var rel = Math.max(0, Math.min(1, r.score / tab.top));
    var lv = 1 + Math.round((tab.lvMax - 1) * Math.pow(rel, 0.72));
    var lj = (hashStr('lv:' + tabId + ':' + serial + ':' + r.name) % 3) - 1;
    r.lv = Math.max(1, Math.min(tab.lvMax, lv + lj));
    var recTxt;
    if (tabId === 'codex') {
      var cx = Math.max(1, Math.min(30, Math.round(r.lv * 0.86 + ((r.tie % 3) - 1))));
      recTxt = '도감 ' + cx + '/30';
    } else {
      var stg = Math.max(1, Math.min(30, Math.round(1 + 22 * Math.pow(rel, 0.8))));
      recTxt = stg + '스테이지';
    }
    r.rec = 'Lv.' + r.lv + ' · ' + recTxt;
    r.rank = i + 1;
    r.delta = 0;
  }
  rawCache[ck] = rows;
  if (countKeys(rawCache) > 180) rawCache = {};
  return rows;
}
function countKeys(o){ var n = 0; for (var k in o) if (has(o, k)) n++; return n; }
function boardFor(tabId, serial){
  var ck = tabId + '@' + serial;
  if (boardCache[ck]) return boardCache[ck];
  var cur = rawBoard(tabId, serial);
  var prev = rawBoard(tabId, serial - 1);
  var prevMap = {};
  for (var i = 0; i < prev.length; i++) prevMap[prev[i].name] = i + 1;
  var rows = [];
  for (i = 0; i < cur.length; i++) {
    var r = cur[i];
    var pr = prevMap[r.name] || (i + 1);
    rows.push({ rank: i + 1, name: r.name, lv: r.lv, score: r.score, rec: r.rec, delta: pr - (i + 1) });
  }
  boardCache[ck] = { tabId: tabId, serial: serial, rows: rows };
  if (countKeys(boardCache) > 120) boardCache = {};
  return boardCache[ck];
}

/* ---------------- 게임 저장 데이터 읽기 (CPL.game 우선 → localStorage 폴백) ---------------- */
function readGame(){
  try {
    var C = root.CPL;
    if (C && C.game && typeof C.game === 'object') return C.game;
  } catch (e) {}
  try {
    var L = ls(); if (!L) return null;
    var raw = L.getItem(SAVE_KEY); if (!raw) return null;
    var g = JSON.parse(raw);
    if (g && typeof g === 'object' && !Array.isArray(g)) return g;
  } catch (e) {}
  return null;
}
function playerName(){
  try {
    var C = root.CPL;
    if (C) {
      if (typeof C.playerName === 'function') { var n = C.playerName(); if (n) return String(n).trim().slice(0, 16) || '큐비'; }
      if (C.game && C.game.playerName) { var s = String(C.game.playerName).trim(); if (s) return s.slice(0, 16); }
    }
  } catch (e) {}
  var g = readGame();
  if (g && g.playerName) { var s2 = String(g.playerName).trim(); if (s2) return s2.slice(0, 16); }
  return '큐비';
}

/* 게임 저장 데이터 → 탭별 내 실제 기록 */
function recordFromGame(tabId, g){
  var out = { score: 0, meta: '' };
  if (!g || typeof g !== 'object') return out;
  if (tabId === 'codex') {
    var cap = Array.isArray(g.captured) ? g.captured : [];
    var seen = {}, n = 0;
    for (var i = 0; i < cap.length; i++) { var c = cap[i]; if (c && c.key && !seen[c.key]) { seen[c.key] = 1; n++; } }
    try { if (root.CPL && typeof root.CPL.codexCount === 'function') { var cc = root.CPL.codexCount(); if (typeof cc === 'number' && isFinite(cc) && cc > n) n = Math.min(999, Math.floor(cc)); } } catch (e) {}
    var heroLvl = intIn(g.hero && g.hero.lvl, 1, 99, 1);
    var masterLvl = intIn(g.arcade && g.arcade.master && g.arcade.master.lv, 1, 99, 1);
    out.score = n * 100 + heroLvl * 40 + masterLvl * 30;
    out.meta = '도감 ' + n + '/30 · Lv.' + heroLvl;
    return out;
  }
  var arc = (g.arcade && typeof g.arcade === 'object') ? g.arcade : {};
  var games = (arc.games && typeof arc.games === 'object') ? arc.games : {};
  if (tabId === 'aqua') {
    var ab = (arc.aquaBest && typeof arc.aquaBest === 'object') ? arc.aquaBest : {};
    var ag = games.aqua || {};
    var sc = Math.round(Math.max(num(ab.score), num(ag.bestScore)));
    out.score = sc;
    if (sc > 0) { var lv = intIn(ab.lv, 1, 99, 0); out.meta = lv ? ('최고 Lv.' + lv) : '아쿠아 최고 기록'; }
    return out;
  }
  var ag2 = games[tabId];
  if (ag2 && typeof ag2 === 'object') {
    var sc2 = Math.round(num(ag2.bestScore));
    out.score = sc2;
    if (sc2 > 0) { var stg = intIn(ag2.best, 1, 9999, 0); out.meta = stg ? ('최고 ' + stg + '스테이지') : ''; }
  }
  return out;
}

/* ---------------- 저장소 'cpl-ranking-v1' ---------------- */
var repairs = 0;
function freshStore(){ return { v: 1, best: {}, lastRank: {}, updatedAt: 0, repairs: repairs }; }
function cleanMetaIn(v){ return metaText(v); }
function loadStore(){
  var L = ls(); if (!L) return freshStore();
  var raw = null; try { raw = L.getItem(STORE_KEY); } catch (e) { return freshStore(); }
  if (raw == null || raw === '') return freshStore();
  var o = null; try { o = JSON.parse(raw); } catch (e) { o = null; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) {   /* 깨진 JSON·타입 → 자동 복구 */
    repairs++;
    var f = freshStore();
    try { L.setItem(STORE_KEY, JSON.stringify(f)); } catch (e2) {}
    return f;
  }
  var out = freshStore();
  out.repairs = intIn(o.repairs, 0, 1000000, repairs);
  if (out.repairs > repairs) repairs = out.repairs;
  out.updatedAt = num(o.updatedAt);
  if (o.best && typeof o.best === 'object' && !Array.isArray(o.best)) {
    for (var i = 0; i < TABS.length; i++) {
      var id = TABS[i].id, e = o.best[id];
      if (!e || typeof e !== 'object' || Array.isArray(e)) continue;
      var sc = toScore(e.score);
      if (sc === null || sc <= 0) continue;
      out.best[id] = { score: sc, at: num(e.at), meta: cleanMetaIn(e.meta) };
    }
  }
  if (o.lastRank && typeof o.lastRank === 'object' && !Array.isArray(o.lastRank)) {
    for (i = 0; i < TABS.length; i++) {
      id = TABS[i].id; e = o.lastRank[id];
      if (!e || typeof e !== 'object' || Array.isArray(e)) continue;
      var rk = intIn(e.rank, 1, 999, 0);
      if (!rk) continue;
      out.lastRank[id] = { rank: rk, season: typeof e.season === 'string' ? e.season.slice(0, 12) : '', at: num(e.at) };
    }
  }
  return out;
}
function saveStore(st){
  try {
    var L = ls(); if (!L) return false;
    st.v = 1; st.updatedAt = nowMs(); st.repairs = repairs;
    L.setItem(STORE_KEY, JSON.stringify(st));
    return true;
  } catch (e) { return false; }
}

/* 내 기록 = max(게임 세이브에서 읽은 실제 기록, submitScore 제출 기록) */
function myRecord(tabId){
  var st = loadStore();
  var game = readGame();
  var r = recordFromGame(tabId, game);
  var sb = st.best[tabId];
  if (sb && sb.score > r.score) { r.score = sb.score; if (sb.meta) r.meta = sb.meta; }
  else if (sb && sb.score === r.score && sb.meta && !r.meta) { r.meta = sb.meta; }
  if (r.score > 0 && !r.meta) r.meta = '내 최고 기록';
  if (r.score <= 0) r.meta = '아직 기록 없음';
  r.has = r.score > 0;
  return r;
}

/* ---------------- 내 순위·다음 순위 계산 ---------------- */
function standingFor(tabId, score, at, meta){
  var tab = TAB_BY_ID[tabId]; if (!tab) return null;
  var sn = seasonInfo(at);
  var comps = boardFor(tabId, sn.serial).rows;
  var mine = toScore(score); if (mine === null) mine = 0;
  var myName = playerName();

  /* 닉네임 충돌 시 경쟁자 1명을 안 쓰는 스페어 닉네임으로 치환 */
  var collide = false, i, q;
  for (i = 0; i < comps.length; i++) if (comps[i].name === myName) { collide = true; break; }
  var spare = null;
  if (collide) {
    for (q = 0; q < NICKNAMES.length; q++) {
      var used = false;
      for (i = 0; i < comps.length; i++) if (comps[i].name === NICKNAMES[q]) { used = true; break; }
      if (!used) { spare = NICKNAMES[q]; break; }
    }
    if (!spare) spare = '도전자';
  }
  function cname(n){ return (collide && n === myName) ? spare : n; }

  var above = 0;
  while (above < comps.length && comps[above].score > mine) above++;
  var rank = above + 1;
  var total = comps.length + 1;
  var next = above > 0 ? comps[above - 1] : null;
  var below = above < comps.length ? comps[above] : null;
  var gap = next ? Math.max(1, next.score - mine) : 0;

  var meEntry = { me: true, name: myName, score: mine, lv: 0, delta: 0, meta: meta || '' };
  var merged = [];
  if (above === 0) merged.push(meEntry);
  for (i = 0; i < comps.length; i++) {
    var cr = comps[i];
    merged.push({ me: false, name: cname(cr.name), score: cr.score, lv: cr.lv, delta: cr.delta, meta: cr.rec || ('Lv.' + cr.lv) });
    if (i === above - 1) merged.push(meEntry);
  }
  var top = [];
  for (i = 0; i < merged.length && top.length < 10; i++) {
    var e = merged[i];
    top.push({ me: !!e.me, name: e.name, score: e.score, lv: e.lv, delta: e.delta, meta: e.meta, rank: i + 1 });
  }

  var pct;
  if (rank <= 1) pct = 100;
  else {
    var start = below ? below.score : 0;
    var target = next ? next.score : mine;
    var span = Math.max(1, target - start);
    pct = Math.max(4, Math.min(100, Math.round(((mine - start) / span) * 100)));
  }

  return {
    tab: tabId,
    season: sn,
    rank: rank,
    total: total,
    myScore: mine,
    gap: gap,
    pct: pct,
    inTop10: rank <= 10,
    top: top,
    next: next ? { rank: above, name: cname(next.name), score: next.score } : null
  };
}

/* ---------------- 순위 상승 연출 (옵셔널 연동 · 어떤 환경에서도 예외 0) ---------------- */
function celebrate(newRank, prevRank){
  var stepped = Math.max(1, (prevRank || newRank) - newRank);
  try {
    var P = root.CPL_POP;
    if (P && typeof P.show === 'function') P.show('순위 상승!', '전체 ' + newRank + '위 · ' + stepped + '계단 ▲', 'levelup');
  } catch (e) {}
  try {
    var H = root.CPL_HAPTICS;
    if (H && typeof H.play === 'function') H.play('victory');
  } catch (e) {}
}
function tapHaptic(){
  try { var H = root.CPL_HAPTICS; if (H && typeof H.play === 'function') H.play('tap'); } catch (e) {}
}

/* ---------------- 점수 제출 ---------------- */
function submitScore(rawTab, rawScore, meta){
  var id = normTab(rawTab);
  if (!id) return { ok: false, error: 'unknown-tab' };
  var s = toScore(rawScore);
  if (s === null) return { ok: false, error: 'bad-score' };
  var now = nowMs();
  var sn = seasonInfo(now);
  var st = loadStore();
  var prevStored = st.best[id] ? st.best[id].score : 0;
  var recBefore = myRecord(id);
  var before = standingFor(id, recBefore.score, now, recBefore.meta);
  var improved = s > prevStored;
  var mtext = metaText(meta);
  if (improved) st.best[id] = { score: s, at: now, meta: mtext };
  var recAfter = { score: Math.max(recBefore.score, s), meta: (improved && mtext) ? mtext : recBefore.meta };
  var after = standingFor(id, recAfter.score, now, recAfter.meta);
  var prevRank = before ? before.rank : null;
  var rankUp = !!(improved && prevRank !== null && after.rank < prevRank);
  st.lastRank[id] = { rank: after.rank, season: sn.key, at: now };
  saveStore(st);
  if (rankUp) celebrate(after.rank, prevRank);
  if (visible && curTab === id) { try { renderSheet(); } catch (e) {} }
  return {
    ok: true, tab: id, season: sn.key,
    score: s, best: recAfter.score, prevBest: prevStored, improved: improved,
    rank: after.rank, prevRank: prevRank, rankUp: rankUp,
    gap: after.gap, nextRank: after.next ? after.next.rank : null, nextScore: after.next ? after.next.score : null,
    total: after.total
  };
}

/* ---------------- 인라인 CSS (상용 1톤 · DESIGN-RULES 준수) ---------------- */
var CSS = [
  '#cplRankSheet{position:fixed;inset:0;z-index:2147482000;display:none;background:#FAF8F4;background-color:#FAF8F4;color:#1F2933;font-family:\'Jalnan\',\'YGJalnan\',\'여기어때 잘난체\',\'Jua\',\'Noto Sans KR\',sans-serif;font-size:14px;line-height:1.25;letter-spacing:0;text-align:left;text-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;box-shadow:none;overflow:hidden;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;touch-action:pan-y;}',
  '#cplRankSheet.on{display:block;}',
  '#cplRankSheet *{box-sizing:border-box;margin:0;padding:0;border:0;border-radius:0;outline:none;background:none;text-shadow:none;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;font-family:inherit;font-size:inherit;font-weight:inherit;color:inherit;line-height:inherit;letter-spacing:inherit;font-variant-numeric:tabular-nums;-webkit-appearance:none;appearance:none;}',
  '#cplRankSheet .cplrk-shell{position:relative;display:flex;flex-direction:column;width:100%;max-width:480px;height:100%;margin:0 auto;background:#FAF8F4;background-color:#FAF8F4;padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 0 12px;}',
  '#cplRankSheet .cplrk-head{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:48px;}',
  '#cplRankSheet .cplrk-headtxt{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px;}',
  '#cplRankSheet .cplrk-kicker{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:#6E787C;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
  '#cplRankSheet .cplrk-dot{flex:0 0 auto;width:6px;height:6px;border-radius:50%;background:#F4B63F;display:inline-block;}',
  '#cplRankSheet .cplrk-title{font-size:20px;font-weight:900;color:#1A2B29;line-height:1.15;white-space:nowrap;}',
  '#cplRankSheet .cplrk-x{flex:0 0 auto;width:44px;height:44px;min-width:44px;display:flex;align-items:center;justify-content:center;background:#F1EDE6;color:#1A2B29;font-size:26px;font-weight:900;line-height:1;border-radius:14px;cursor:pointer;padding:0 0 3px 0;}',
  '#cplRankSheet .cplrk-x:active{background:#E6F5F3;}',
  '#cplRankSheet .cplrk-x:focus-visible{outline:2px solid #1E5B52;outline-offset:2px;}',
  '#cplRankSheet .cplrk-tabs{flex:0 0 auto;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:10px;}',
  '#cplRankSheet .cplrk-tab{height:44px;min-height:44px;display:flex;align-items:center;justify-content:center;border-radius:14px;background:#F1EDE6;color:#3B4548;font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 4px;cursor:pointer;letter-spacing:-.01em;transition:background-color .12s ease,color .12s ease,transform .08s ease;}',
  '#cplRankSheet .cplrk-tab[aria-selected="true"]{background:#1E5B52;color:#FCFAF7;}',
  '#cplRankSheet .cplrk-tab:active{transform:scale(.97);}',
  '#cplRankSheet .cplrk-tab:focus-visible{outline:2px solid #1E5B52;outline-offset:2px;}',
  '#cplRankSheet .cplrk-info{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;min-height:30px;}',
  '#cplRankSheet .cplrk-crit{min-width:0;font-size:12px;font-weight:800;color:#1E5B52;background:#E6F5F3;border-radius:999px;padding:6px 10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
  '#cplRankSheet .cplrk-count{flex:0 0 auto;font-size:12px;font-weight:700;color:#6E787C;white-space:nowrap;}',
  '#cplRankSheet .cplrk-list{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;margin-top:8px;padding:2px 0 10px 0;display:flex;flex-direction:column;gap:6px;}',
  '#cplRankSheet .cplrk-row{flex:0 0 auto;display:flex;align-items:center;gap:8px;min-height:54px;padding:6px 12px;border-radius:14px;background:#FFFFFF;}',
  '#cplRankSheet .cplrk-row.is-me{background:#E6F5F3;}',
  '#cplRankSheet .cplrk-pos{flex:0 0 auto;width:34px;min-width:34px;height:34px;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:900;color:#6E787C;font-variant-numeric:tabular-nums;}',
  '#cplRankSheet .cplrk-medal{width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:900;line-height:1;color:#1A2B29;font-variant-numeric:tabular-nums;}',
  '#cplRankSheet .cplrk-medal.m1{background:#F4B63F;}',
  '#cplRankSheet .cplrk-medal.m2{background:#C9D3D8;}',
  '#cplRankSheet .cplrk-medal.m3{background:#D9915A;}',
  '#cplRankSheet .cplrk-who{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px;}',
  '#cplRankSheet .cplrk-name{display:flex;align-items:center;gap:6px;min-width:0;font-size:15px;font-weight:800;color:#1F2933;line-height:1.2;}',
  '#cplRankSheet .cplrk-name b{min-width:0;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
  '#cplRankSheet .cplrk-me-chip{flex:0 0 auto;font-style:normal;font-size:12px;font-weight:900;color:#FCFAF7;background:#1E5B52;border-radius:999px;padding:2px 7px;line-height:1.2;}',
  '#cplRankSheet .cplrk-meta{font-size:12px;font-weight:700;color:#6E787C;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.2;}',
  '#cplRankSheet .cplrk-delta{flex:0 0 auto;width:32px;min-width:32px;text-align:right;font-size:12px;font-weight:900;white-space:nowrap;font-variant-numeric:tabular-nums;}',
  '#cplRankSheet .cplrk-delta.up{color:#1E5B52;}',
  '#cplRankSheet .cplrk-delta.down{color:#6E787C;}',
  '#cplRankSheet .cplrk-delta.flat{color:#A7B0B2;}',
  '#cplRankSheet .cplrk-score{flex:0 0 auto;display:flex;align-items:baseline;justify-content:flex-end;gap:2px;min-width:84px;font-size:17px;font-weight:900;color:#1A2B29;white-space:nowrap;font-variant-numeric:tabular-nums;line-height:1.15;}',
  '#cplRankSheet .cplrk-score em{font-style:normal;font-size:12px;font-weight:700;color:#6E787C;}',
  '#cplRankSheet .cplrk-foot{flex:0 0 auto;padding:8px 0 calc(env(safe-area-inset-bottom,0px) + 10px) 0;background:#FAF8F4;background-color:#FAF8F4;}',
  '#cplRankSheet .cplrk-me{display:flex;flex-direction:column;gap:8px;background:#1E5B52;border-radius:16px;padding:12px 14px 12px 14px;color:#FCFAF7;}',
  '#cplRankSheet .cplrk-me-top{display:flex;align-items:baseline;justify-content:space-between;gap:8px;}',
  '#cplRankSheet .cplrk-me-stat{display:flex;align-items:baseline;gap:5px;white-space:nowrap;}',
  '#cplRankSheet .cplrk-me-stat span{font-size:12px;font-weight:700;color:rgba(252,250,247,.78);}',
  '#cplRankSheet .cplrk-me-stat b{font-size:16px;font-weight:900;color:#FCFAF7;font-variant-numeric:tabular-nums;}',
  '#cplRankSheet .cplrk-gap{display:flex;align-items:center;justify-content:center;min-height:34px;border-radius:999px;background:#FCFAF7;color:#1E5B52;font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 12px;font-variant-numeric:tabular-nums;}',
  '#cplRankSheet .cplrk-bar{height:6px;border-radius:999px;background:rgba(252,250,247,.22);overflow:hidden;}',
  '#cplRankSheet .cplrk-bar i{display:block;height:100%;border-radius:999px;background:#F4B63F;transition:width .28s ease;}',
  '#cplRankSheet .cplrk-empty{flex:0 0 auto;padding:24px 12px;text-align:center;font-size:13px;font-weight:700;color:#6E787C;background:#FFFFFF;border-radius:14px;}',
  '@media (prefers-reduced-motion: reduce){#cplRankSheet .cplrk-tab,#cplRankSheet .cplrk-bar i{transition:none;}}',
  '@media (max-width: 340px){#cplRankSheet .cplrk-tab{font-size:12px;}#cplRankSheet .cplrk-score{min-width:74px;font-size:16px;}}'
].join('\n');

function injectStyle(){
  try {
    var d = doc(); if (!d || !d.createElement) return false;
    if (d.getElementById && d.getElementById(STYLE_ID)) return true;
    var head = d.head || (d.getElementsByTagName ? d.getElementsByTagName('head')[0] : null);
    if (!head) return false;
    var st = d.createElement('style');
    st.id = STYLE_ID;
    st.textContent = CSS;
    head.appendChild(st);
    return true;
  } catch (e) { return false; }
}

/* ---------------- DOM 시트 (지연 생성 · 모든 DOM 부재 시 예외 0) ---------------- */
var domSheet = null;
var bound = false;
var keyBound = false;
var visible = false;
var curTab = 'codex';

function onSheetClick(e){
  try {
    var t = e && e.target;
    var closeBtn = (t && t.closest) ? t.closest('[data-cplrk-close]') : null;
    if (closeBtn) { closeHaptic(); API.close(); return; }
    var tabBtn = (t && t.closest) ? t.closest('[data-cplrk-tab]') : null;
    if (tabBtn) {
      var id = tabBtn.getAttribute('data-cplrk-tab');
      if (id && normTab(id)) { tapHaptic(); API.setTab(id); }
    }
  } catch (err) {}
}
function closeHaptic(){ try { var H = root.CPL_HAPTICS; if (H && typeof H.play === 'function') H.play('tap'); } catch (e) {} }
function onKeyDown(e){
  try {
    if (!visible) return;
    if (e && (e.key === 'Escape' || e.key === 'Esc' || e.keyCode === 27)) API.close();
  } catch (err) {}
}
function ensureSheet(){
  var d = doc(); if (!d || !d.body || !d.createElement) return null;
  if (domSheet && domSheet.parentNode) return domSheet;
  var el = (d.getElementById) ? d.getElementById(SHEET_ID) : null;
  if (!el) {
    el = d.createElement('div');
    el.id = SHEET_ID;
    el.className = '';
    if (el.setAttribute) {
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-label', '통합 랭킹');
    }
    d.body.appendChild(el);
  }
  domSheet = el;
  if (!bound && el.addEventListener) { el.addEventListener('click', onSheetClick); bound = true; }
  if (!keyBound && d.addEventListener) { d.addEventListener('keydown', onKeyDown); keyBound = true; }
  return el;
}

/* ---------------- 렌더 ---------------- */
function renderSheet(){
  var el = domSheet; if (!el) return false;
  var tab = TAB_BY_ID[curTab] || TABS[0];
  var now = nowMs();
  var sn = seasonInfo(now);
  var rec = myRecord(tab.id);
  var st = standingFor(tab.id, rec.score, now, rec.meta);
  if (!st) return false;

  var tabsHtml = '';
  for (var i = 0; i < TABS.length; i++) {
    var tb = TABS[i];
    tabsHtml += '<button type="button" class="cplrk-tab" role="tab" data-cplrk-tab="' + tb.id + '" aria-selected="' + (tb.id === tab.id ? 'true' : 'false') + '">' + esc(tb.ko) + '</button>';
  }

  var rowsHtml = '';
  for (i = 0; i < st.top.length; i++) {
    var r = st.top[i];
    var pos = r.rank;
    var posHtml;
    if (pos === 1) posHtml = '<span class="cplrk-medal m1">1</span>';
    else if (pos === 2) posHtml = '<span class="cplrk-medal m2">2</span>';
    else if (pos === 3) posHtml = '<span class="cplrk-medal m3">3</span>';
    else posHtml = String(pos);

    var deltaHtml = '<span class="cplrk-delta flat"></span>';
    if (!r.me) {
      if (r.delta > 0) deltaHtml = '<span class="cplrk-delta up">' + V162_ARROW_UP + r.delta + '</span>';
      else if (r.delta < 0) deltaHtml = '<span class="cplrk-delta down">' + V162_ARROW_DOWN + Math.abs(r.delta) + '</span>';
      else deltaHtml = '<span class="cplrk-delta flat">—</span>';
    }
    var meta = r.me ? esc(r.meta || '내 최고 기록') : esc(r.meta || ('Lv.' + r.lv));
    rowsHtml += '<div class="cplrk-row' + (r.me ? ' is-me' : '') + '">' +
      '<span class="cplrk-pos">' + posHtml + '</span>' +
      '<span class="cplrk-who"><span class="cplrk-name"><b>' + esc(r.name) + '</b>' + (r.me ? '<i class="cplrk-me-chip">나</i>' : '') + '</span>' +
      '<span class="cplrk-meta">' + meta + '</span></span>' +
      deltaHtml +
      '<span class="cplrk-score">' + fmtNum(r.score) + '<em>' + esc(tab.unit) + '</em></span>' +
      '</div>';
  }
  if (!rowsHtml) rowsHtml = '<div class="cplrk-empty">이번 주 첫 도전자를 기다리는 중!</div>';

  var gapText = st.rank === 1
    ? '현재 1위! 자리 지키는 중'
    : ('다음 순위까지 -' + fmtNum(st.gap) + esc(tab.unit) + '!');

  var html =
    '<div class="cplrk-shell">' +
      '<div class="cplrk-head">' +
        '<div class="cplrk-headtxt">' +
          '<div class="cplrk-kicker"><i class="cplrk-dot"></i><span>' + esc(sn.label) + ' 주간 시즌 · D-' + sn.daysLeft + '</span></div>' +
          '<h2 class="cplrk-title">통합 랭킹</h2>' +
        '</div>' +
        '<button type="button" class="cplrk-x" data-cplrk-close="1" aria-label="닫기">×</button>' +
      '</div>' +
      '<div class="cplrk-tabs" role="tablist" aria-label="랭킹 탭">' + tabsHtml + '</div>' +
      '<div class="cplrk-info"><span class="cplrk-crit">' + esc(tab.crit) + '</span><span class="cplrk-count">' + st.total + '명 경쟁</span></div>' +
      '<div class="cplrk-list" id="cplrkList" role="tabpanel" aria-label="' + esc(tab.ko) + ' TOP 10">' + rowsHtml + '</div>' +
      '<div class="cplrk-foot">' +
        '<div class="cplrk-me" role="status" aria-live="polite">' +
          '<div class="cplrk-me-top">' +
            '<span class="cplrk-me-stat"><span>내 순위</span><b>' + st.rank + '위</b></span>' +
            '<span class="cplrk-me-stat"><span>내 기록</span><b>' + fmtNum(st.myScore) + esc(tab.unit) + '</b></span>' +
          '</div>' +
          '<div class="cplrk-gap">' + gapText + '</div>' +
          '<div class="cplrk-bar"><i style="width:' + st.pct + '%"></i></div>' +
        '</div>' +
      '</div>' +
    '</div>';

  try { el.innerHTML = html; } catch (e) { return false; }
  return true;
}

/* ---------------- 공개 API ---------------- */
var API = {
  VERSION: VERSION,
  STORE_KEY: STORE_KEY,
  TABS: TABS.map(function(t){ return { id: t.id, ko: t.ko, unit: t.unit, crit: t.crit }; }),

  open: function(tabId){
    var id = normTab(tabId); if (id) curTab = id;
    var el = ensureSheet(); if (!el) return false;
    injectStyle();
    try { el.className = 'on'; } catch (e) { return false; }
    visible = true;
    if (!renderSheet()) return false;
    return true;
  },

  close: function(){
    var was = visible;
    visible = false;
    try { if (domSheet) { domSheet.className = ''; domSheet.innerHTML = ''; } } catch (e) {}
    return was;
  },

  setTab: function(tabId){
    var id = normTab(tabId); if (!id) return false;
    curTab = id;
    if (visible) return renderSheet();
    return true;
  },

  refresh: function(){
    if (!visible) return false;
    return renderSheet();
  },

  isOpen: function(){ return !!(visible && domSheet); },
  getTab: function(){ return curTab; },

  submitScore: submitScore,

  getTabs: function(){
    return TABS.map(function(t){ return { id: t.id, ko: t.ko, unit: t.unit, crit: t.crit }; });
  },

  getSeason: function(at){ return seasonInfo(at); },

  getMyRecord: function(tabId){
    var id = normTab(tabId); if (!id) return null;
    var r = myRecord(id);
    return { tab: id, score: r.score, meta: r.meta, has: r.has };
  },

  getBoard: function(tabId, at){
    var id = normTab(tabId); if (!id) return null;
    var sn = seasonInfo(at);
    var rows = boardFor(id, sn.serial).rows;
    var out = [];
    for (var i = 0; i < rows.length; i++) out.push({ rank: rows[i].rank, name: rows[i].name, lv: rows[i].lv, score: rows[i].score, rec: rows[i].rec, delta: rows[i].delta });
    return out;
  },

  getStanding: function(tabId, at){
    var id = normTab(tabId); if (!id) return null;
    var rec = myRecord(id);
    var s = standingFor(id, rec.score, at, rec.meta);
    if (!s) return null;
    return {
      tab: s.tab, season: s.season, rank: s.rank, total: s.total, myScore: s.myScore, gap: s.gap, pct: s.pct, inTop10: s.inTop10,
      meta: rec.meta, top: s.top.map(function(e){ return { me: e.me, name: e.name, score: e.score, lv: e.lv, delta: e.delta, meta: e.meta, rank: e.rank }; }),
      next: s.next ? { rank: s.next.rank, name: s.next.name, score: s.next.score } : null
    };
  },

  reset: function(){
    repairs = 0;
    rawCache = {}; boardCache = {};
    try { var L = ls(); if (L) L.removeItem(STORE_KEY); } catch (e) {}
    if (visible) { try { renderSheet(); } catch (e2) {} }
    return true;
  },

  getState: function(){
    var st = loadStore();
    return { version: VERSION, tab: curTab, open: !!(visible && domSheet), repairs: repairs, store: st, hasDom: !!doc() };
  },

  /* 테스트·진단용 (내부 함수 노출) */
  _debug: {
    TABS: TABS,
    seasonInfo: seasonInfo,
    boardFor: boardFor,
    standingFor: standingFor,
    hashStr: hashStr,
    NICKNAMES: NICKNAMES.slice(),
    POOL_N: POOL_N
  }
};

root.CPL_RANKING = API;
try { if (root.CPL && typeof root.CPL === 'object' && !root.CPL.RANKING) root.CPL.RANKING = API; } catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
