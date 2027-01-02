/* 🐾 팡팡 펫 월드 v175 병렬 6 — 위키형 상세 정보 창(#v59InfoDrawer) → 상용 모바일 게임형 컴팩트 일시정지/정보 카드
   · 기존 js/petland-arcade-ui.js 의 V59(openInfo · ensureInfo · fillInfo · closeInfo · retry · buyStat)는 그대로 두고
     fillInfo 결과 마크업을 '컴팩트 게임 카드'로 재구성하는 독립 모듈(전 미니게임 5종 공통).
   · 헤더: 게임명 · STAGE N 1줄 + 우측 ? 도움말 토글 + 닫기 X
   · 핵심 수치: 딱 1줄 3칸 (러시=진행·처치·분대 / 아쿠아=레벨·크기·랭킹 / 웨이브=시간·처치·레벨 / 스위트=점수·이동·목표 / 타일=남은 타일·콤보·시간)
   · 보유 무기/강화/도구: 실제 게임 아이콘 1:1 유지 · 팡팡 러시! '낡은 단검' 옆 파란 구슬(orb) 오매칭 → RUSH_WEAPONS 3D 무기 PNG 로 교정
   · 장문 위키 문단(스테이지 목표 · 스테이지 규칙 · 특수 간식 규칙 · 플레이 팁 · 바다 정보 · 진화 조합)은 기본 숨김 → ? 버튼으로만 펼침
   · 하단 액션: 계속하기(골드 CTA · #v59InfoResume) + 다시 도전(data-v175pc="retry") + 나가기(data-v175pc="leave") — 기존 핸들러 100% 연결
   · 스타일: style-v175-pause-card.css (원신 다크 슬레이트 + 얇은 골드 림 · backdrop-filter none) */
(function(){
'use strict';
var root = (typeof window !== 'undefined') ? window : this;
if (!root) return;
var D = root.CPL;
if (!D) return;
if (D.V175PauseCard && D.V175PauseCard.__installed) return;
var doc = root.document || null;

var AV = '?v=181';
var VERSION = 175;
var NAME = 'PauseCard';

/* 팡팡 러시! 무기 키 → 실제 3D 무기 128px PNG (js/petland-arcade.js RUSH_WEAPONS[].art 와 1:1) */
var RUSH_WEAPON_ART = {
  dagger: 'assets/icons/weapons3d/128/rogue_w0.png',
  twin: 'assets/icons/weapons3d/128/rogue_w2.png',
  flame: 'assets/icons/weapons3d/128/blackknight_w0.png',
  thunder: 'assets/icons/weapons3d/128/mage_w0.png',
  laserbeam: 'assets/icons/weapons3d/128/mage_w1.png'
};
var RUSH_WEAPON_KO = {
  dagger: '낡은 단검', twin: '쌍검', flame: '화염 대검', thunder: '번개 포격', laserbeam: '초고속 레이저'
};
/* 구 키(레거시 데이터) 폴백 — 모두 실제 3D 무기 PNG */
var RUSH_WEAPON_LEGACY = {
  shotgun: 'assets/icons/weapons3d/128/rogue_w2.png',
  fire: 'assets/icons/weapons3d/128/blackknight_w0.png',
  holy: 'assets/icons/weapons3d/128/blackknight_w0.png',
  axe: 'assets/icons/weapons3d/128/blackknight_w0.png',
  laser: 'assets/icons/weapons3d/128/mage_w1.png',
  rapid: 'assets/icons/weapons3d/128/rogue_w0.png'
};
/* 헤더 긴 위키 문단 숨김 대상 섹션 제목 */
var HELP_HEAD_RE = /(스테이지\s*규칙|특수\s*간식\s*규칙|바다\s*정보|플레이\s*팁|진화\s*조합)/;
/* 이 카드가 담당하는 미니게임 5종 */
var CARD_GAMES = { rush: 1, survival: 1, match3: 1, tileking: 1, aqua: 1 };
var X_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';

var inst = { __installed: false, version: VERSION, name: NAME, helpOpen: false, fills: 0, lastId: null };

function esc(s){
  return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
  });
}
function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
function clk(t){
  t = Math.max(0, Math.floor(t || 0));
  var m = Math.floor(t / 60), s = t % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}
function v59(){ return D.V59 || (D.UI && D.UI.arcade && D.UI.arcade.v59) || null; }
function activeId(){
  try { return (D.W && D.W.arcade && D.W.arcade.active) || null; } catch (e) { return null; }
}
function gameDef(id){ try { return (D.ARCADE_GAMES && D.ARCADE_GAMES[id]) || {}; } catch (e) { return {}; } }

/* ---------------- 상태 수집 (전 미니게임 5종) ---------------- */
function stateOf(id){
  var W = D.W || {};
  try {
    if (id === 'aqua') return (typeof W.aquaState === 'function' && W.aquaState()) || null;
    if (id === 'tileking') return (typeof W.tileState === 'function' && W.tileState()) || null;
    if (id === 'match3') {
      var m = (typeof W.match3Hud === 'function' && W.match3Hud()) || null;
      if (!m && typeof W.arcadeHud === 'function') { var h = W.arcadeHud() || {}; m = h.match3 || null; }
      return m;
    }
    if (typeof W.arcadeHud === 'function') { var hh = W.arcadeHud() || {}; return hh[id] || null; }
  } catch (e) {}
  return null;
}
function aqSize(a){
  if (a && a.cmTxt) return String(a.cmTxt);
  var v = a ? +a.cm : 0;
  return (isFinite(v) ? Math.max(0, v) : 0).toFixed(1) + 'cm';
}

/* ---------------- 핵심 수치: 딱 1줄 3칸 ---------------- */
function compactStats(id, st){
  try {
    if (id === 'rush' && st) return [
      ['진행', Math.round(clamp(+st.progress || 0, 0, 1) * 100) + '%'],
      ['처치', st.kills || 0],
      ['분대', '×' + (st.squad || 1)]
    ];
    if (id === 'aqua' && st) return [
      ['레벨', 'Lv.' + (st.lv || 1)],
      ['크기', aqSize(st)],
      ['랭킹', (st.rank || '-') + '위']
    ];
    if (id === 'survival' && st) return [
      ['시간', clk(st.t)],
      ['처치', st.kills || 0],
      ['레벨', 'Lv.' + (st.lvl || 1)]
    ];
    if (id === 'match3' && st) {
      var goals = st.goals || [];
      var gp = goals.length ? goals.reduce(function(s, g){ return s + clamp((g.got || 0) / Math.max(1, g.need || 1), 0, 1); }, 0) / goals.length * 100 : 0;
      return [
        ['점수', st.score || 0],
        ['이동', Math.max(0, st.moves | 0) + '수'],
        ['목표', Math.round(gp) + '%']
      ];
    }
    if (id === 'tileking' && st) {
      var tiles = st.tiles || [];
      var gone = tiles.filter(function(t){ return t.gone; }).length;
      var remain = Math.max(0, tiles.length - gone);
      return [
        ['남은 타일', remain],
        ['콤보', '×' + (st.combo || 0)],
        ['시간', clk(st.time)]
      ];
    }
  } catch (e) {}
  return null;
}

/* ---------------- 헤더: 게임명 · STAGE N (1줄) + 부제 ---------------- */
function titleOf(id, st, origTitle){
  var def = gameDef(id);
  var ko = def.ko || '';
  var stage = (st && st.stage != null) ? st.stage : null;
  if (stage == null && origTitle) {
    var m = String(origTitle).match(/(?:STAGE\s*|(\d+)\s*단계)/i);
    if (m) { stage = m[1] ? +m[1] : parseInt(String(origTitle).replace(/[^\d]/g, ''), 10); if (!isFinite(stage)) stage = null; }
  }
  if (ko && stage != null) return ko + ' · STAGE ' + stage;
  return origTitle || ko || '게임 정보';
}
function subLabel(id, st){
  try {
    if (id === 'survival' && st) return st.mode === 'infinite' ? '무한 모드' : (st.mapName || '생존');
    if (id === 'aqua' && st && st.biome) return (st.biome.idx + 1) + '장 ' + (st.biome.name || '바다');
    if (id === 'rush' && st) return st.biomeKo || '속삭임 숲';
    if (id === 'match3' && st) return '스위트 매치';
    if (id === 'tileking' && st) return st.seq ? '연속 매치' : '자유 매치';
  } catch (e) {}
  return '';
}

/* 팡팡 러시! 무기 아이콘 1:1 교정 — 낡은 단검 = rogue_w0.png (파란 구슬 orb 오매칭 제거) */
function rushWeaponInfo(st){
  var key = (st && st.weapon) || 'dagger';
  var art = RUSH_WEAPON_ART[key] || RUSH_WEAPON_LEGACY[key] || RUSH_WEAPON_ART.dagger;
  var ko = (st && st.weaponName) || RUSH_WEAPON_KO[key] || RUSH_WEAPON_KO.dagger;
  return { key: key, art: art, ko: ko, tier: (st && st.weaponTier) || (key === 'dagger' ? 1 : 1) };
}

/* ---------------- 원본 위키 마크업 → 컴팩트 카드 변환 ---------------- */
function collectHelpGroups(oldBody, addHelp){
  /* 상단(본문 밖) 섹션 제목 + 노트 쌍: 스테이지 목표 · 플레이 팁 등 */
  var tops = Array.prototype.slice.call(oldBody.children);
  for (var i = 0; i < tops.length; i++) {
    var el = tops[i];
    if (el.classList.contains('v59m-stats')) { el.remove(); continue; }
    if (el.classList.contains('v59m-sec')) {
      processSec(el, addHelp);
      if (!el.children.length && !el.textContent.trim()) el.remove();
      continue;
    }
    if (el.classList.contains('v59m-sec-t')) {
      var sp = el.querySelector('span'), em = el.querySelector('em');
      var label = ((sp || el).textContent || '').trim() + (em && em.textContent.trim() ? ' · ' + em.textContent.trim() : '');
      var group = [el];
      var j = i + 1;
      while (j < tops.length && !tops[j].classList.contains('v59m-sec-t') && !tops[j].classList.contains('v59m-sec') && !tops[j].classList.contains('v59m-stats')) {
        if (tops[j].classList.contains('v59m-note')) { group.push(tops[j]); j++; }
        else break;
      }
      group.forEach(function(n){ if (n.parentNode) n.remove(); });
      addHelp(label, group);
      i = j - 1;
      continue;
    }
    if (el.classList.contains('v59m-note')) {
      el.remove();
      addHelp('도움말', [el]);
      continue;
    }
  }
}
function processSec(sec, addHelp){
  var kids = Array.prototype.slice.call(sec.children);
  var pending = null;
  function flush(){
    if (!pending) return;
    if (pending.hide) {
      pending.nodes.forEach(function(n){ if (n.parentNode) n.remove(); });
      addHelp(pending.label, pending.nodes);
    }
    pending = null;
  }
  for (var i = 0; i < kids.length; i++) {
    var kid = kids[i];
    if (kid.classList.contains('v59m-sec-t')) {
      flush();
      var sp = kid.querySelector('span'), em = kid.querySelector('em');
      var label = ((sp || kid).textContent || '').trim() + (em && em.textContent.trim() ? ' · ' + em.textContent.trim() : '');
      var hide = HELP_HEAD_RE.test((sp || kid).textContent || '');
      pending = { label: label, hide: hide, nodes: [kid] };
      if (hide) kid.remove();
      continue;
    }
    if (pending) {
      if (pending.hide) { pending.nodes.push(kid); kid.remove(); }
      else if (kid.classList.contains('v59m-note')) {
        kid.remove();
        addHelp(pending.label, [kid]);
      }
    } else if (kid.classList.contains('v59m-note')) {
      kid.remove();
      addHelp('도움말', [kid]);
    }
  }
  flush();
}

function transform(d, id){
  if (!d) return;
  var sheet = d.querySelector('.v59-info-sheet');
  if (!sheet) return;
  var headEl = sheet.querySelector('.v59-info-head');
  var oldBody = sheet.querySelector('#v59InfoBody') || sheet.querySelector('.v59-info-body');
  var ttlEl = headEl ? headEl.querySelector('.v59-info-ttl') : null;
  var origTitle = ttlEl && ttlEl.querySelector('h3') ? ttlEl.querySelector('h3').textContent : '';
  var origKicker = ttlEl && ttlEl.querySelector('small') ? ttlEl.querySelector('small').textContent : '';
  var def = gameDef(id);
  var st = stateOf(id);

  /* 1) 핵심 수치 1줄 3칸 */
  var pairs = compactStats(id, st);
  if (!pairs && oldBody) {
    pairs = [];
    var oStats = oldBody.querySelectorAll('.v59m-stats .v59m-stat');
    for (var i = 0; i < oStats.length && i < 3; i++) {
      var em = oStats[i].querySelector('em'), b = oStats[i].querySelector('b');
      if (em && b) pairs.push([em.textContent, b.textContent]);
    }
  }
  pairs = pairs || [];

  /* 2) 위키 문단 추출 → 도움말 그룹(기본 숨김) */
  var helpGroups = [];
  function addHelp(label, nodes){
    if (!nodes || !nodes.length) return;
    helpGroups.push({ label: label || '도움말', nodes: nodes.slice() });
  }
  var visibleNodes = [];
  if (oldBody) {
    collectHelpGroups(oldBody, addHelp);
    visibleNodes = Array.prototype.slice.call(oldBody.children);
  }

  /* 3) 새 시트 조립 */
  var title = titleOf(id, st, origTitle);
  var sub = subLabel(id, st) || origKicker || '';
  var hasHelp = helpGroups.length > 0;

  sheet.innerHTML = '';
  sheet.setAttribute('aria-labelledby', 'v59InfoTitle');

  var head = doc.createElement('div');
  head.className = 'v59-info-head v175pc-head';
  var ttl = doc.createElement('div');
  ttl.className = 'v59-info-ttl';
  var small = doc.createElement('small');
  small.id = 'v59InfoKicker';
  small.textContent = sub;
  var h3 = doc.createElement('h3');
  h3.id = 'v59InfoTitle';
  h3.textContent = title;
  ttl.appendChild(small); ttl.appendChild(h3);

  var helpBtn = doc.createElement('button');
  helpBtn.type = 'button';
  helpBtn.className = 'v175pc-help-btn';
  helpBtn.setAttribute('data-v175pc', 'help');
  helpBtn.setAttribute('aria-controls', 'v175pcHelp');
  helpBtn.setAttribute('aria-expanded', inst.helpOpen && hasHelp ? 'true' : 'false');
  helpBtn.setAttribute('aria-label', inst.helpOpen && hasHelp ? '도움말 접기' : '게임 규칙·도움말 보기');
  helpBtn.innerHTML = '<span aria-hidden="true">?</span>';
  if (!hasHelp) { helpBtn.hidden = true; helpBtn.disabled = true; }

  var close = doc.createElement('button');
  close.type = 'button';
  close.className = 'v59-info-close';
  close.id = 'v59InfoClose';
  close.setAttribute('aria-label', '상세 정보 닫기');
  close.innerHTML = X_SVG;

  head.appendChild(ttl); head.appendChild(helpBtn); head.appendChild(close);

  var statsEl = doc.createElement('div');
  statsEl.className = 'v175pc-stats n' + Math.max(1, pairs.length);
  pairs.forEach(function(p){
    var cell = doc.createElement('div');
    cell.className = 'v175pc-stat';
    var l = doc.createElement('em'); l.textContent = p[0];
    var v = doc.createElement('b'); v.textContent = p[1];
    cell.appendChild(l); cell.appendChild(v);
    statsEl.appendChild(cell);
  });

  var body = doc.createElement('div');
  body.className = 'v59-info-body v175pc-body';
  body.id = 'v59InfoBody';
  visibleNodes.forEach(function(n){ body.appendChild(n); });

  if (hasHelp) {
    var help = doc.createElement('div');
    help.className = 'v175pc-help';
    help.id = 'v175pcHelp';
    help.setAttribute('role', 'region');
    help.setAttribute('aria-label', '게임 도움말');
    if (!inst.helpOpen) { help.hidden = true; help.setAttribute('hidden', ''); help.setAttribute('aria-hidden', 'true'); }
    else help.setAttribute('aria-hidden', 'false');
    helpGroups.forEach(function(g){
      var sec = doc.createElement('div');
      sec.className = 'v175pc-help-sec';
      var label = doc.createElement('b');
      label.className = 'v175pc-help-t';
      label.textContent = g.label;
      sec.appendChild(label);
      g.nodes.forEach(function(n){
        if (n.classList && n.classList.contains('v59m-sec-t')) return; /* 제목은 우리 라벨로 대체 */
        sec.appendChild(n);
      });
      help.appendChild(sec);
    });
    body.appendChild(help);
  }

  /* 팡팡 러시! 무기 1:1 아이콘 교정 */
  if (id === 'rush') {
    var rw = rushWeaponInfo(st);
    var wItems = body.querySelectorAll('.v59m-item');
    for (var wi = 0; wi < wItems.length; wi++) {
      var img = wItems[wi].querySelector('img');
      if (img) {
        img.setAttribute('src', rw.art + AV);
        if (img.src !== rw.art + AV) img.src = rw.art + AV;
        img.setAttribute('draggable', 'false');
        img.setAttribute('alt', '');
      }
      var wb = wItems[wi].querySelector('b');
      if (wb) wb.textContent = rw.ko;
      var wlv = wItems[wi].querySelector('i');
      if (wlv) wlv.textContent = 'Lv.' + rw.tier;
    }
  }

  var foot = doc.createElement('div');
  foot.className = 'v59-info-foot v175pc-foot';
  var resume = doc.createElement('button');
  resume.type = 'button';
  resume.className = 'v59-info-resume';
  resume.id = 'v59InfoResume';
  resume.textContent = '계속하기';
  var subacts = doc.createElement('div');
  subacts.className = 'v175pc-subacts';
  var retry = doc.createElement('button');
  retry.type = 'button';
  retry.className = 'v175pc-btn retry';
  retry.setAttribute('data-v175pc', 'retry');
  retry.textContent = '다시 도전';
  var leave = doc.createElement('button');
  leave.type = 'button';
  leave.className = 'v175pc-btn leave';
  leave.setAttribute('data-v175pc', 'leave');
  leave.textContent = id === 'aqua' ? '정산하고 나가기' : '나가기 · 오락실로';
  leave.setAttribute('aria-label', id === 'aqua' ? '정산하고 나가기 — 기록을 정산하고 오락실로 나갑니다' : '오락실로 나가기');
  subacts.appendChild(retry); subacts.appendChild(leave);
  foot.appendChild(resume); foot.appendChild(subacts);

  sheet.appendChild(head);
  sheet.appendChild(statsEl);
  sheet.appendChild(body);
  sheet.appendChild(foot);

  /* 본문 스크롤 맨 위 초기화 */
  try { body.scrollTop = 0; } catch (e) {}
}

/* ---------------- 도움말 토글 · 버튼 핸들러 ---------------- */
function applyHelp(d){
  if (!d) return;
  var help = d.querySelector('#v175pcHelp');
  var btn = d.querySelector('[data-v175pc="help"]');
  var open = !!inst.helpOpen && !!help;
  if (help) {
    if (open) { help.hidden = false; help.removeAttribute('hidden'); help.setAttribute('aria-hidden', 'false'); }
    else { help.hidden = true; help.setAttribute('hidden', ''); help.setAttribute('aria-hidden', 'true'); }
  }
  if (btn) {
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? '도움말 접기' : '게임 규칙·도움말 보기');
  }
  if (open) {
    try {
      var body = d.querySelector('#v59InfoBody');
      if (body) body.scrollTop = body.scrollHeight;
    } catch (e) {}
  }
}
function doLeave(){
  var V = v59();
  try { if (V && typeof V.closeInfo === 'function') V.closeInfo(); } catch (e) {}
  try {
    var lvb = doc.querySelector('#arcadePause .leave');
    if (lvb && typeof lvb.click === 'function') { lvb.click(); return; }
  } catch (e) {}
  try { if (D.UI && D.UI.arcade && typeof D.UI.arcade.exitGameToHub === 'function') D.UI.arcade.exitGameToHub(); } catch (e) {}
}
function onClick(d, e){
  var t = e.target;
  if (!t || typeof t.closest !== 'function') return;
  var hb = t.closest('[data-v175pc="help"]');
  if (hb) { e.preventDefault(); e.stopPropagation(); inst.helpOpen = !inst.helpOpen; applyHelp(d); return; }
  var rb = t.closest('[data-v175pc="retry"]');
  if (rb) { e.preventDefault(); e.stopPropagation(); var V = v59(); try { if (V && typeof V.retry === 'function') V.retry(); } catch (er) {} return; }
  var lb = t.closest('[data-v175pc="leave"]');
  if (lb) { e.preventDefault(); e.stopPropagation(); doLeave(); return; }
}
function bind(d){
  if (!d || d._v175pcBound) return;
  d._v175pcBound = true;
  d.addEventListener('click', function(e){ onClick(d, e); });
}

/* ---------------- 설치: V59 래핑(기존 로직 무접촉) ---------------- */
function install(){
  if (inst.__installed) return inst;
  var V = v59();
  if (!V || typeof V.fillInfo !== 'function') return inst;
  inst.__installed = true;
  var origFillInfo = V.fillInfo;
  var origOpenInfo = V.openInfo;
  V.fillInfo = function(){
    var r = origFillInfo.apply(this, arguments);
    try {
      var d = V.info || doc.getElementById('v59InfoDrawer');
      var id = activeId();
      if (d && id && CARD_GAMES[id]) {
        inst.lastId = id; inst.fills++;
        bind(d);
        transform(d, id);
        applyHelp(d);
      }
    } catch (e) {
      if (root.console && root.console.warn) root.console.warn('[v175pc] fillInfo transform failed:', e);
    }
    return r;
  };
  if (typeof origOpenInfo === 'function') {
    V.openInfo = function(){
      /* 새로 열 때는 도움말 접힌 기본 상태 — 이미 열려 있어 openInfo 가 조기 반환하는 경우엔 건드리지 않는다 */
      var wasOpen = !!(V.info && V.info.classList && V.info.classList.contains('on'));
      if (!wasOpen) inst.helpOpen = false;
      return origOpenInfo.apply(this, arguments);
    };
  }
  inst.V = V;
  return inst;
}

inst.install = install;
inst.transform = transform;
inst.compactStats = compactStats;
inst.titleOf = titleOf;
inst.subLabel = subLabel;
inst.stateOf = stateOf;
inst.rushWeaponInfo = rushWeaponInfo;
inst.applyHelp = applyHelp;
inst.doLeave = doLeave;
inst.RUSH_WEAPON_ART = RUSH_WEAPON_ART;
inst.RUSH_WEAPON_KO = RUSH_WEAPON_KO;
inst.AV = AV;

D.V175PauseCard = inst;
if (root) root.V175PauseCard = inst;
install();
})();
