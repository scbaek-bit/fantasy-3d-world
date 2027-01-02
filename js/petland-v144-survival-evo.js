/* 🐾 큐브 펫 랜드 (CUBE PET LAND) ?v=170 — 펫 서바이벌 '몬스터 웨이브!' 보스·진화 카드·초반 템포 강화
   · style-v144-survival-evo.css · js/petland-v144-survival-evo.js (신규 파일 2개)
   · v151(#66596·#66618·#66628): 진화 조합식 행 보유 현황 배지(evoOwned·decorateEvoList) · 보스 교전 BOSS! 시간 무제한 타이머(v59 모델 래핑) · 왕 출현 2초 전 예고
   · petland-arcade.js · petland-arcade-ui.js · petland-v106-games.js 무접촉 — 로드 후
     UI.arcade.renderSurvivalHud 를 런타임 래핑해 DOM 만 보강한다(원본 동작 100% 보존).
   · 신규 이미지 0장 — 기존 survival-aqua WebP · chibi PNG 아이콘만 재사용.

   ① 레벨업 3택 카드 — 짧은 핵심 수치 칩(피해 +88% · 범위 +33% · 피해 +16% …)
      + 진화 짝 조합식 칩([무기]+[패시브]=[진화] 아이콘 3개 · '진화 가능!' / 짝 이름)
   ② 보스 등장 경고 띠 — 'WARNING · 보스 출현!' + 보스 이름(중간/최종) · 앰버/크림슨 리본
      · 실측 상단 HUD(← y104~136 · 슬롯 y148~184 · 플로트 y118~146 · 배너 y190~224)와 0px² 비겹침 — y = safe + 234px
   ③ 웨이브 전환 배너(.sv-banner.wave) — 앰버 링 · 골드 타이틀 · 글로우 펄스 (CSS)
   ④ 보스 HP 바(#svBoss) — 빨강→금빛 그라데이션 필 · 금빛 링/글로우 · 최종 보스 크림슨+골드
   ⑤ 초반 템포 알림 뱃지(#svNotiLayer) — 정예 등장/정예 격파 · 보물 상자(남은 시간) ·
      황금 몹/보물 상자 몹 등장 · 보너스 획득(코인 +N) — 우측 상단 정돈 스택(최대 3 · 2.4초)
*/
window.CPL = window.CPL || {};
(function (D) {
  'use strict';
  var W = D.W = D.W || {};
  var V = '?v=170';
  var UI = D.UI = D.UI || {};
  var AUI = UI.arcade = UI.arcade || {};
  var ART_BASE = 'assets/artpack/survival-aqua/';
  var CHIBI_BASE = 'assets/icons/chibi/128/';

  var WARN_MS = 2600;      /* 보스 경고 띠 노출 */
  var NOTI_MS = 2400;      /* 알림 뱃지 1개 체류 */
  var NOTI_MAX = 3;        /* 동시 최대 3개 */
  var WARN_TOP = 234;      /* safe-area + 234px — ←(104~136) · 슬롯(148~184) · 플로트(118~146) · 배너(190~224) 아래 10px */
  var NOTI_TOP = 300;      /* safe-area + 300px — 경고 띠(y234~290) 아래 10px · 우측 정렬(right 10) */
  var RIBBON_EST_H = 56;   /* 경고 띠 실측 높이(55.3px — 패딩 8+7 · 1행 20 · 간격 2 · 2행 16.3 · 테두리 3 ≈ 56) */

  /* 패시브 1줄 핵심 수치 칩 (SV_PASSIVES.desc 를 카드 폭 99px 안에 들어오는 짧은 칩으로) */
  var PASSIVE_CHIPS = {
    might: [['피해', '+16%']],
    wind: [['이동', '+8%']],
    blast: [['범위', '+12%']],
    swift: [['쿨', '-9%']],
    hawk: [['자석', '+0.15m'], ['치명', '+7%']],
    life: [['최대HP', '+15'], ['회복', '+0.4/s']],
    magnet: [['자석', '+50%'], ['젬', '청소']],  /* v170(#70482·#70487): 자석 문장 Lv.1→5 뱀서 정석 +50/100/150/200/300% — statChips 가 단계별 값 출력 */
    clover: [['드랍', '+18%'], ['치명', '+6%']]
  };
  var MAGNET_LV_CHIP = ['+50%', '+100%', '+150%', '+200%', '+300%']; /* v170: 자석 문장 Lv.1→5 뱀서 Attractorb 정석 */
  var EVO_ULT_CSS = '#svEvoFx'; /* v170(#70492): 궁극 진화 완성 풀 연출 레이어 */
  var PICK_LABEL = { magnet: '전체 젬 흡입!', bomb: '주변 폭발!', heal: '체력 회복!' };

  /* v151(#66618·#66628): 보스 교전 = BOSS! (시간 무제한) — v59 슬림 HUD 모델을 런타임 래핑해 타이머 자리를 'BOSS!' 로 */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtClock(t) { t = Math.max(0, Math.floor(+t || 0)); return pad2(Math.floor(t / 60)) + ':' + pad2(t % 60); }
  function patchV59Model(m) {
    if (!m || m.game !== 'survival') return m;
    var sv = null;
    try { var hud = (W.arcadeHud && W.arcadeHud()) || {}; sv = hud.survival || null; } catch (e) { sv = null; }
    if (!sv) return m;
    if (sv.bossMode) {
      m.big = 'BOSS!';
      m.alert = true;
      var fin = !!(sv.boss && (sv.boss.final || (sv.boss.name && sv.boss.name.indexOf('왕') >= 0)));
      m.sub = fin ? '시간 무제한 · 왕을 쓰러뜨려라!' : '시간 무제한 · 보스를 쓰러뜨려라!';
    } else if (sv.survT != null) {
      m.big = fmtClock(sv.survT);
      m.alert = false;
    }
    return m;
  }
  function installV59() {
    if (!AUI || !AUI.v59 || typeof AUI.v59.model !== 'function') return false;
    if (AUI.v59._svV151) return true;
    var orig = AUI.v59.model;
    AUI.v59.model = function (gid) {
      var m = orig.apply(this, arguments);
      try { return patchV59Model(m); } catch (e) { return m; }
    };
    AUI.v59._svV151 = true;
    return true;
  }
  function patchLegacyTimer(sv) {
    var tm = document.getElementById('svTimer'); var hudEl = document.getElementById('survivalHud');
    if (hudEl) hudEl.classList.toggle('sv-bossmode', !!(sv && sv.bossMode));
    if (tm && sv && sv.bossMode && tm.textContent !== 'BOSS!') tm.textContent = 'BOSS!';
  }

  /* v151(#66596): 진화 조합식 — 내 보유 현황(무기/짝꿍 Lv.X · 진화 가능/완료) 계산 + 행 DOM 보강 */
  function evoOwned(sv) {
    var list = W.SV_EVO_LIST || [];
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var e = list[i]; if (!e) continue;
      var ow = ownedWeapon(sv, e.wid);
      var wl = ow ? (ow.lvl | 0) : 0, wev = !!(ow && ow.evolved);
      var pl = (sv && sv.passives && sv.passives[e.pid]) || 0;
      var ready = !wev && wl >= 3 && pl >= 2;
      out.push({
        wid: e.wid, pid: e.pid, name: e.name,
        wOwned: !!ow, wLvl: wl, wEvolved: wev,
        pOwned: pl > 0, pLvl: pl,
        wText: wev ? '진화 완료' : (ow ? '보유 Lv.' + wl : '미보유'),
        pText: pl > 0 ? '짝꿍 Lv.' + pl : '짝꿍 미보유',
        ready: ready, done: wev
      });
    }
    return out;
  }
  function decorateEvoList(sv) {
    var de = document.getElementById('svDraftEvo'); if (!de) return 0;
    var rows = de.querySelectorAll ? de.querySelectorAll('.svf-row') : null;
    var info = evoOwned(sv), by = {};
    for (var i = 0; i < info.length; i++) by[info[i].wid] = info[i];
    var chips = de.querySelectorAll ? de.querySelectorAll('.svf-chip') : null;
    if (chips && chips.length) {
      for (var c = 0; c < chips.length; c++) {
        var ch = chips[c]; var cwid = ch.getAttribute ? ch.getAttribute('data-evo-wid') : null; var co = cwid ? by[cwid] : null;
        if (!co) continue;
        ch.classList.toggle('own', !!(co.wOwned || co.pOwned));
        ch.classList.toggle('ready', !!co.ready);
        ch.classList.toggle('done', !!co.done);
      }
    }
    if (!rows || !rows.length) return 0;
    var n = 0;
    for (var j = 0; j < rows.length; j++) {
      var row = rows[j]; var wid = row.getAttribute ? row.getAttribute('data-evo-row') : null; var o = wid ? by[wid] : null; if (!o) continue;
      if (row.getAttribute('data-svfo') === '1') continue;
      row.setAttribute('data-svfo', '1');
      n++;
      var tx = (row.querySelector && row.querySelector('.svf-txt')) || row;
      var box = document.createElement('span'); box.className = 'svf-own';
      var w = document.createElement('em'); w.className = 'svf-ol ' + (o.wEvolved ? 'evo' : o.wOwned ? 'on' : 'off') + ' w';
      w.textContent = o.wText; box.appendChild(w);
      var p = document.createElement('em'); p.className = 'svf-ol ' + (o.pOwned ? 'on' : 'off') + ' p';
      p.textContent = o.pText; box.appendChild(p);
      if (o.ready) { var r = document.createElement('em'); r.className = 'svf-ready'; r.textContent = '진화 가능!'; box.appendChild(r); }
      tx.appendChild(box);
      if (o.ready) row.classList.add('is-ready');
      else if (o.done) row.classList.add('is-evo');
      else if (o.wOwned && o.pOwned) row.classList.add('is-both');
      else if (o.wOwned || o.pOwned) row.classList.add('is-part');
    }
    return n;
  }

  function nowMs() {
    try { return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); }
    catch (e) { return Date.now(); }
  }
  function num1(v) { return String(Math.round(v * 10) / 10); }
  function pct(from, to) {
    if (!(from > 0) || !(to > 0)) return '';
    var d = Math.round((to / from - 1) * 100);
    return (d >= 0 ? '+' : '') + d + '%';
  }
  function weaponsDef() { return W.SV_WEAPONS || {}; }
  function passivesDef() { return W.SV_PASSIVES || {}; }
  function ownedWeapon(sv, id) {
    var ws = (sv && sv.weapons) || [];
    for (var i = 0; i < ws.length; i++) if (ws[i] && ws[i].id === id) return ws[i];
    return null;
  }

  /* ---------------------------------------------------------------- ① 카드 핵심 수치 */
  function statChips(card, sv) {
    var out = [];
    if (!card) return out;
    var defs = weaponsDef();
    if (card.kind === 'wup') {
      var def = defs[card.wid]; if (!def) return out;
      var own = ownedWeapon(sv, card.wid);
      var cur = own ? (own.lvl | 0) : 1;
      if (!own) { var m = /Lv\.(\d+)/.exec(card.title || ''); if (m) cur = Math.max(1, (+m[1]) - 1); }
      var ci = Math.max(0, Math.min(2, cur - 1));
      var ni = Math.max(0, Math.min(2, cur));       /* 다음 레벨 = 0-index cur */
      if (def.dmg && def.dmg[ni] != null && def.dmg[ci] != null) out.push({ k: '피해', v: pct(def.dmg[ci], def.dmg[ni]) });
      if (def.r && def.r[ni] != null && def.r[ci] != null) out.push({ k: '범위', v: pct(def.r[ci], def.r[ni]) });
    } else if (card.kind === 'wnew') {
      var d2 = defs[card.wid]; if (!d2) return out;
      if (d2.dmg && d2.dmg[0] != null) out.push({ k: '피해', v: String(d2.dmg[0]) });
      if (d2.r && d2.r[0] != null) out.push({ k: '범위', v: num1(d2.r[0]) + 'm' });
    } else if (card.kind === 'pup') {
      var arr = PASSIVE_CHIPS[card.pid];
      if (card.pid === 'magnet') {
        /* v170(#70482·#70487): 자석 문장 카드 — 다음 레벨의 실제 흡입 증가율(+50/100/150/200/300%) */
        var mlv = ((sv && sv.passives && sv.passives.magnet) || 0) + 1;
        out.push({ k: '자석', v: MAGNET_LV_CHIP[Math.max(1, Math.min(5, mlv)) - 1] });
        out.push({ k: '젬', v: '청소' });
      } else if (arr) for (var i = 0; i < arr.length; i++) out.push({ k: arr[i][0], v: arr[i][1] });
    } else if (card.kind === 'evo') {
      out.push({ k: '진화', v: '각성' });
    }
    return out;
  }

  /* ---------------------------------------------------------------- ① 진화 짝 힌트 */
  function evoHint(card, sv) {
    if (!card) return null;
    var defs = weaponsDef(), pds = passivesDef();
    if (card.kind === 'evo') {
      var ed = defs[card.wid]; if (!ed || !ed.evo) return null;
      return { state: 'evo', wid: card.wid, pid: ed.evo.passive, text: '진화 완성!', evoName: ed.evo.name };
    }
    var wid = null, pid = null, state = 'pair', text = '';
    if (card.kind === 'wup' || card.kind === 'wnew') {
      var def = defs[card.wid]; if (!def || !def.evo) return null;
      wid = card.wid; pid = def.evo.passive;
      var pLv = (sv && sv.passives && sv.passives[pid]) || 0;
      var own = ownedWeapon(sv, wid);
      var wl = own ? (own.lvl | 0) : 1;
      var after = card.kind === 'wup' ? Math.min(3, wl + 1) : 1;
      var ready = card.kind === 'wup' && after >= 3 && pLv >= 2 && !(own && own.evolved);
      state = ready ? 'ready' : 'pair';
      text = ready ? '진화 가능!' : ((pds[pid] && pds[pid].ko) || pid);
      return { state: state, wid: wid, pid: pid, text: text, evoName: def.evo.name };
    }
    if (card.kind === 'pup') {
      pid = card.pid;
      var owned = null, anyW = null;
      for (var k in defs) {
        var dd = defs[k]; if (!dd || !dd.evo || dd.evo.passive !== pid) continue;
        if (!anyW) anyW = k;
        var ow = ownedWeapon(sv, k);
        if (ow && !ow.evolved) {
          if (!owned || (ow.lvl | 0) > owned.lvl) owned = { id: k, lvl: ow.lvl | 0 };
        }
      }
      wid = owned ? owned.id : anyW;
      if (!wid) return null;                         /* magnet · clover — 진화 무기 없음 */
      var pcur = (sv && sv.passives && sv.passives[pid]) || 0;
      var ow2 = ownedWeapon(sv, wid);
      var rdy = !!(ow2 && (ow2.lvl | 0) >= 3 && !ow2.evolved && (pcur + 1) >= 2);
      state = rdy ? 'ready' : 'pair';
      text = rdy ? '진화 가능!' : (defs[wid].ko || wid);
      return { state: state, wid: wid, pid: pid, text: text, evoName: defs[wid].evo.name };
    }
    return null;
  }

  /* ---------------------------------------------------------------- 아이콘 URL (기존 에셋만) */
  function artName(id, evolved) {
    var m = evolved ? (W.SV_ART_EVO && W.SV_ART_EVO[id]) : (W.SV_ART && W.SV_ART[id]);
    if (m) return m;
    return W.SV_ART && W.SV_ART.holy ? W.SV_ART.holy : 'sword';
  }
  function fallbackUrl(id) {
    var p = W.SV_PNG && W.SV_PNG[id];
    return p ? ('assets/minigames/' + p + '.png' + V) : '';
  }
  function makeArtImg(id, evolved, cls) {
    var img = document.createElement('img');
    img.className = cls || '';
    img.alt = '';
    img.draggable = false;
    img.setAttribute('aria-hidden', 'true');
    img.src = ART_BASE + artName(id, evolved) + '.webp' + V;
    var fb = fallbackUrl(id);
    if (fb) img.onerror = function () { this.onerror = null; this.src = fb; };
    return img;
  }

  /* ---------------------------------------------------------------- ① 카드 DOM 보강 */
  function buildEvoHintDom(hint) {
    var box = document.createElement('div');
    box.className = 'svc-evo r-' + hint.state + (hint.state === 'ready' ? ' is-ready' : '');
    box.setAttribute('data-evo', hint.wid + ':' + hint.pid);
    var eq = document.createElement('div');
    eq.className = 'svc-eq';
    if (hint.state === 'evo') {
      eq.appendChild(makeArtImg(hint.wid, true, 'svc-ic evc'));
    } else {
      eq.appendChild(makeArtImg(hint.wid, false, 'svc-ic'));
      var o1 = document.createElement('div'); o1.className = 'svc-op'; o1.textContent = '+'; eq.appendChild(o1);
      eq.appendChild(makeArtImg(hint.pid, false, 'svc-ic'));
      var o2 = document.createElement('div'); o2.className = 'svc-op'; o2.textContent = '='; eq.appendChild(o2);
      eq.appendChild(makeArtImg(hint.wid, true, 'svc-ic evc'));
    }
    box.appendChild(eq);
    var tx = document.createElement('div');
    tx.className = 'svc-tx';
    tx.textContent = hint.text || '';
    box.appendChild(tx);
    return box;
  }
  function decorateDraft(sv) {
    var wrap = document.getElementById('svDraftCards'); if (!wrap) return 0;
    var cards = sv.draft || [];
    var btns = wrap.querySelectorAll('.sv-card');
    var n = 0;
    for (var i = 0; i < btns.length; i++) {
      var btn = btns[i]; var c = cards[i]; if (!c) continue;
      if (btn.getAttribute('data-svc') === '1') continue;
      btn.setAttribute('data-svc', '1');
      n++;
      var em = (btn.lastElementChild && btn.lastElementChild.tagName === 'EM') ? btn.lastElementChild : null;
      if (c.kind !== 'evo') btn.classList.add('svc-no-desc');
      var chips = statChips(c, sv);
      if (chips.length) {
        var box = document.createElement('div'); box.className = 'svc-chips';
        for (var j = 0; j < chips.length; j++) {
          var st = document.createElement('div'); st.className = 'svc-stat';
          var k = document.createElement('div'); k.className = 'svc-k'; k.textContent = chips[j].k;
          var v = document.createElement('div'); v.className = 'svc-v'; v.textContent = chips[j].v;
          st.appendChild(k); st.appendChild(v); box.appendChild(st);
        }
        btn.insertBefore(box, em);
      }
      var hint = evoHint(c, sv);
      if (hint) btn.insertBefore(buildEvoHintDom(hint), em);
    }
    return n;
  }

  /* ---------------------------------------------------------------- ② 보스 경고 띠 */
  var warnEl = null;
  function ensureBossWarn() {
    if (warnEl && warnEl.isConnected) return warnEl;
    var play = document.getElementById('arcadePlay'); if (!play) return null;
    warnEl = document.createElement('div');
    warnEl.id = 'svBossWarn';
    warnEl.className = 'sv-boss-warn';
    warnEl.setAttribute('role', 'status');
    warnEl.setAttribute('aria-live', 'assertive');
    var top = document.createElement('div'); top.className = 'svbw-top';
    var kick = document.createElement('div'); kick.className = 'svbw-kick'; kick.textContent = 'WARNING';
    var sep = document.createElement('div'); sep.className = 'svbw-sep'; sep.textContent = '·';
    var title = document.createElement('div'); title.className = 'svbw-title'; title.textContent = '보스 출현!';
    top.appendChild(kick); top.appendChild(sep); top.appendChild(title);
    var name = document.createElement('div'); name.className = 'svbw-name';
    warnEl.appendChild(top); warnEl.appendChild(name);
    play.appendChild(warnEl);
    return warnEl;
  }
  function showBossWarn(sv) {
    var el = ensureBossWarn(); if (!el) return;
    var boss = sv.boss || {}; var fin = !!boss.final;
    var kick = el.querySelector('.svbw-kick');
    var title = el.querySelector('.svbw-title');
    var name = el.querySelector('.svbw-name');
    if (kick) kick.textContent = fin ? 'FINAL WARNING' : 'WARNING';
    if (title) title.textContent = '보스 출현!';
    if (name) name.textContent = boss.name || (fin ? '최종 보스' : '보스');
    el.classList.remove('pre');
    try { el.removeAttribute('data-pre'); } catch (eP) {}
    el.classList.toggle('final', fin);
    el.classList.add('on');
    st.warnUntil = nowMs() + WARN_MS;
  }
  function hideBossWarn() {
    if (warnEl) { warnEl.classList.remove('on'); warnEl.classList.remove('final'); warnEl.classList.remove('pre'); try { warnEl.removeAttribute('data-pre'); } catch (eP) {} }
  }

  /* ---------------------------------------------------------------- ⑤ 알림 뱃지 스택 */
  var notiLayer = null;
  function ensureNotiLayer() {
    if (notiLayer && notiLayer.isConnected) return notiLayer;
    var play = document.getElementById('arcadePlay'); if (!play) return null;
    notiLayer = document.createElement('div');
    notiLayer.id = 'svNotiLayer';
    notiLayer.className = 'sv-noti-layer';
    notiLayer.setAttribute('aria-live', 'polite');
    play.appendChild(notiLayer);
    return notiLayer;
  }
  function buildNotiEl(o) {
    var el = document.createElement('div');
    el.className = 'sv-noti tone-' + (o.tone || 'gold');
    var img = document.createElement('img');
    img.className = 'sv-ni-img'; img.alt = ''; img.draggable = false;
    img.setAttribute('aria-hidden', 'true');
    img.src = CHIBI_BASE + o.icon + V;
    var col = document.createElement('div'); col.className = 'sv-ni-col';
    var k = document.createElement('div'); k.className = 'sv-ni-k'; k.textContent = o.kicker || '';
    var tx = document.createElement('div'); tx.className = 'sv-ni-tx'; tx.textContent = o.text || '';
    col.appendChild(k); col.appendChild(tx);
    el.appendChild(img); el.appendChild(col);
    if (o.value != null) {
      var v = document.createElement('div'); v.className = 'sv-ni-v'; v.textContent = o.value; el.appendChild(v);
    }
    return el;
  }
  function addNoti(o, now) {
    var layer = ensureNotiLayer(); if (!layer) return null;
    var el = buildNotiEl(o);
    el._exp = now + (o.ms || NOTI_MS);
    layer.appendChild(el);
    st.notis.push(el);
    while (st.notis.length > NOTI_MAX) {
      var old = st.notis.shift();
      if (old && old.parentNode) old.parentNode.removeChild(old);
    }
    return el;
  }
  function clearNotis() {
    if (notiLayer) { while (notiLayer.firstChild) notiLayer.removeChild(notiLayer.firstChild); }
    st.notis.length = 0;
    st.chestEl = null;
  }
  function expireNotis(now) {
    for (var i = st.notis.length - 1; i >= 0; i--) {
      var n = st.notis[i];
      if (!n) { st.notis.splice(i, 1); continue; }
      if (!n.isConnected) { st.notis.splice(i, 1); continue; }
      if (now >= n._exp) {
        if (n.parentNode) n.parentNode.removeChild(n);
        st.notis.splice(i, 1);
      }
    }
  }
  /* 보물 상자 — 상자가 있는 동안 우측 맨 위에 남은 초 카운트다운 (— 떨어지면 사라짐) */
  function updateChestNoti(sv, now) {
    var layer = ensureNotiLayer(); if (!layer) return;
    var c = sv.chest;
    var show = !!(c && c.t > 0 && !sv.paused && !sv.over);
    if (show) {
      if (!st.chestEl || !st.chestEl.isConnected) {
        st.chestEl = buildNotiEl({ tone: 'chest', icon: 'chest_treasure.png', kicker: '보물 상자', text: '열기까지', value: '' });
        st.chestEl.classList.add('sv-noti-live');
        layer.insertBefore(st.chestEl, layer.firstChild);
      }
      var v = st.chestEl.querySelector('.sv-ni-v');
      var txt = Math.max(0, Math.ceil(c.t)) + '초';
      if (v && v.textContent !== txt) v.textContent = txt;
    } else if (st.chestEl) {
      if (st.chestEl.parentNode) st.chestEl.parentNode.removeChild(st.chestEl);
      st.chestEl = null;
    }
  }

  /* ---------------------------------------------------------------- 상태 */
  var st = {
    installed: false, lastT: -1, decoKey: null,
    bossKey: null, warnUntil: 0,
    eliteSet: (typeof Set === 'function') ? new Set() : null,
    eliteList: [],
    bonusOn: false, bonusKills: null,
    notis: [], chestEl: null
  };
  function resetRunState() {
    st.decoKey = null; st.bossKey = null; st.warnUntil = 0;
    if (st.eliteSet) st.eliteSet.clear();
    st.eliteList.length = 0;
    st.bonusOn = false; st.bonusKills = null;
    hideBossWarn();
    clearNotis();
  }

  function trackElites(live, now) {
    if (!st.eliteSet) return;
    var es = (live && live.enemies) || [];
    for (var i = 0; i < es.length; i++) {
      var e = es[i];
      if (!e || !e.alive || !e.elite || e.golden || e.boss) continue;
      if (!st.eliteSet.has(e)) {
        st.eliteSet.add(e); st.eliteList.push(e);
        addNoti({ tone: 'elite', icon: 'crown_rank.png', kicker: 'ELITE', text: '정예 몬스터 등장!' }, now);
      }
    }
    for (var j = st.eliteList.length - 1; j >= 0; j--) {
      var q = st.eliteList[j];
      if (q && !q.alive) {
        st.eliteList.splice(j, 1); st.eliteSet.delete(q);
        addNoti({ tone: 'elite', icon: 'trophy.png', kicker: 'ELITE 처치', text: '정예 격파! 보너스 골드' }, now);
      }
    }
  }

  /* ---------------------------------------------------------------- v170(#70492) 궁극 진화 풀 연출 레이어
     #svEvoFx — 골드/퍼플 글로우 · 회전 빛살 · 3겹 충격 링 · 별 스파크 · 「ULTIMATE EVOLUTION / 궁극 진화! / 무기명」 타이틀.
     sv.evoBanner.ult 가 켜져 있는 동안만 .on (3.4초) — 꺼지면 display:none 으로 겹침 0. */
  function syncEvoFx(sv) {
    if (typeof document === 'undefined') return null;
    var play = document.getElementById('arcadePlay'); if (!play) return null;
    var el = document.getElementById('svEvoFx');
    if (!el) {
      el = document.createElement('div'); el.id = 'svEvoFx'; el.className = 'sv-evofx'; el.setAttribute('aria-hidden', 'true');
      el.innerHTML = '<i class="ef-glow"></i><i class="ef-rays"></i>' +
        '<i class="ef-ring r1"></i><i class="ef-ring r2"></i><i class="ef-ring r3"></i>' +
        '<i class="ef-spark s1"></i><i class="ef-spark s2"></i><i class="ef-spark s3"></i><i class="ef-spark s4"></i><i class="ef-spark s5"></i><i class="ef-spark s6"></i>' +
        '<div class="ef-title"><small>ULTIMATE EVOLUTION</small><b>궁극 진화!</b><span class="ef-name"></span></div>';
      play.appendChild(el);
    }
    var b = sv && sv.evoBanner;
    var on = !!(b && b.ult);
    var nm = el.querySelector('.ef-name'); if (nm && b && nm.textContent !== (b.name || '')) nm.textContent = b.name || '';
    if (on) {
      var key = (sv.evos || 0) + ':' + (b.wid || '') + ':' + (b.name || '');
      if (el.getAttribute('data-key') !== key) {
        el.setAttribute('data-key', key);
        el.classList.remove('on'); try { void el.offsetWidth; } catch (e) {}
        el.classList.add('on');
      } else if (!el.classList.contains('on')) el.classList.add('on');
    } else if (el.classList.contains('on')) el.classList.remove('on');
    return el;
  }

  /* ---------------------------------------------------------------- renderSurvivalHud 래퍼 */
  function afterRender(sv) {
    var now = nowMs();
    try { syncEvoFx(sv); } catch (eEf) {}
    if (!sv) { hideBossWarn(); return; }
    var t = +sv.t || 0;
    if (st.lastT < 0 || t < st.lastT - 0.5) {
      resetRunState();
      st.lastT = t;
      st.bonusKills = (sv.bonusMobsKilled != null) ? sv.bonusMobsKilled : 0;
      st.bonusOn = !!sv.bonusMob;
    } else { st.lastT = t; }

    /* ① 레벨업 3택 카드 — 원본이 innerHTML 을 새로 그린 순간에만 1회 보강 */
    if (sv.paused === 'draft' && sv.draft && sv.draft.length) {
      var key = (sv.levelups || 0) + ':' + sv.draft.map(function (c) { return c.kind + (c.wid || c.pid || ''); }).join(',');
      var wrap = document.getElementById('svDraftCards');
      var first = wrap && wrap.firstElementChild;
      if (st.decoKey !== key || (first && first.getAttribute('data-svc') !== '1')) {
        st.decoKey = key;
        decorateDraft(sv);
      }
      /* v151(#66596): 진화 조합식 행에도 내 보유(무기/짝꿍 Lv.X · 진화 가능!) 표시 */
      try { decorateEvoList(sv); } catch (eEv) {}
    } else { st.decoKey = null; }

    /* v151(#66618·#66628): 보스 교전 = BOSS! 타이머 */
    try { patchLegacyTimer(sv); } catch (eTm) {}

    /* ② 보스 등장 경고 띠 */
    var boss = sv.boss;
    if (boss) {
      var bkey = (sv.bossKills || 0) + '|' + (boss.name || '') + '|' + Math.round(boss.maxHp || 0);
      if (bkey !== st.bossKey) { st.bossKey = bkey; showBossWarn(sv); }
    } else { st.bossKey = null; }
    var modalOpen = sv.paused === 'draft' || sv.paused === 'chest' || sv.paused === 'offer';
    var warn = ensureBossWarn();
    /* ②-b v150: 보스 출현 2초 전 예고 — live bossT 가 0 < t <= 2 이고 아직 보스가 없으면
       경고 띠를 'pre' 모드로 먼저 띄워 박동 강조 + 남은 초 카운트다운(보스 스폰 시 기존 경고 띠가 이어받는다) */
    var liveS = (W.arcade && W.arcade.active === 'survival') ? W.arcade.sv : null;
    var preN = (!boss && !modalOpen && !sv.over && liveS && !liveS.boss && !liveS.over && !liveS.paused && +liveS.bossT > 0 && +liveS.bossT <= 2.0) ? Math.max(1, Math.ceil(+liveS.bossT)) : 0;
    /* v151(#66618·#66628): 왕(최종 보스) 출현 2초 전 예고 — 3분 도전 2:28 · 10분 정규 9:58 (제한 시간 도달 시 왕 소환) */
    var _preBossN = preN;
    if (!(preN > 0) && !boss && !modalOpen && !sv.over && !sv.timeUp && (sv.mode === 'quick' || sv.mode === 'regular')) {
      var _kingAt = sv.mode === 'quick' ? Math.max(1, (+sv.limit || 180) - 30) : (+sv.limit || 600);
      var _kingEta = _kingAt - (+sv.survT != null ? +sv.survT : (+sv.t || 0));
      if (_kingEta > 0 && _kingEta <= 2.0) preN = Math.max(1, Math.ceil(_kingEta));
    }
    if (warn) {
      if (preN > 0) {
        var _pk = warn.querySelector('.svbw-kick'), _pt = warn.querySelector('.svbw-title'), _pn = warn.querySelector('.svbw-name');
        if (_pk) _pk.textContent = 'WARNING';
        if (_pt) _pt.textContent = '보스 출현 임박!';
        if (_pn) _pn.textContent = preN + '초 후 등장 — 준비하세요!';
        warn.classList.remove('final'); warn.classList.add('on', 'pre');
        if (_preBossN <= 0) { /* v151(#66618·#66628): 왕(최종 보스) 예고 — 문구·크림슨 골드만 교체 */
          if (_pk) _pk.textContent = 'FINAL WARNING';
          if (_pt) _pt.textContent = '왕 출현 임박!';
          if (_pn) _pn.textContent = preN + '초 후 왕 등장 — 준비하세요!';
          warn.classList.add('final');
        }
        try { warn.setAttribute('data-pre', String(preN)); } catch (eP0) {}
        st.warnUntil = Math.max(st.warnUntil || 0, now + 300);
      } else if (warn.classList.contains('pre')) {
        warn.classList.remove('pre'); warn.classList.remove('on');
        try { warn.removeAttribute('data-pre'); } catch (eP1) {}
        st.warnUntil = 0;
      }
      var keep = warn.classList.contains('on') && !sv.over && !modalOpen && now < st.warnUntil;
      if (!keep && warn.classList.contains('on')) warn.classList.remove('on');
    }
    var layer0 = ensureNotiLayer();
    if (layer0) layer0.classList.toggle('is-hidden', modalOpen && !sv.over);

    /* ⑤ 알림 뱃지 — 모달·종료 중에는 새로 띄우지 않는다 */
    if (sv.over) { clearNotis(); hideBossWarn(); return; }
    var paused = !!sv.paused;
    if (!paused) {
      var live = (W.arcade && W.arcade.active === 'survival') ? W.arcade.sv : null;
      /* 정예 등장/격파 */
      if (live) trackElites(live, now);
      /* 돌발 보너스 몹(황금 몹 / 보물 상자 몹) 등장 */
      var bm = sv.bonusMob;
      if (bm && !st.bonusOn) {
        st.bonusOn = true;
        if (bm.kind === 'chest') addNoti({ tone: 'gold', icon: 'chest_treasure.png', kicker: '보너스', text: '보물 상자 몹 등장!' }, now);
        else addNoti({ tone: 'gold', icon: 'star_gold.png', kicker: '보너스', text: '황금 몹 등장!' }, now);
      } else if (!bm) st.bonusOn = false;
      /* 보너스 획득 (코인 +N) */
      var bk = sv.bonusMobsKilled || 0;
      if (st.bonusKills == null) st.bonusKills = bk;
      if (bk > st.bonusKills && sv.bonusLast) {
        st.bonusKills = bk;
        var bl = sv.bonusLast;
        addNoti({ tone: 'gold', icon: 'coin.png', kicker: '보너스 획득!', text: PICK_LABEL[bl.pick] || '보너스!', value: '+' + (bl.coins || 0) + ' 코인' }, now);
      } else if (bk > st.bonusKills) st.bonusKills = bk;
    }
    /* 보물 상자 카운트다운 뱃지 (상시 유지) */
    updateChestNoti(sv, now);
    /* 만료 정리 */
    expireNotis(now);
  }

  function install() {
    if (st.installed) return true;
    if (!AUI || typeof AUI.renderSurvivalHud !== 'function') return false;
    var orig = AUI.renderSurvivalHud;
    AUI.renderSurvivalHud = function (sv) {
      var r = orig.apply(this, arguments);
      try { afterRender(sv); } catch (e) {}
      return r;
    };
    st.installed = true;
    try { installV59(); } catch (eV59) {}
    return true;
  }

  /* ---------------------------------------------------------------- 검증/디버그 훅 */
  var API = {
    version: 'v144',
    WARN_MS: WARN_MS, NOTI_MS: NOTI_MS, NOTI_MAX: NOTI_MAX,
    WARN_TOP: WARN_TOP, NOTI_TOP: NOTI_TOP, RIBBON_EST_H: RIBBON_EST_H,
    PASSIVE_CHIPS: PASSIVE_CHIPS,
    MAGNET_LV_CHIP: MAGNET_LV_CHIP,
    syncEvoFx: syncEvoFx,
    statChips: statChips,
    evoHint: evoHint,
    evoOwned: evoOwned,
    decorateEvoList: decorateEvoList,
    fmtClock: fmtClock,
    patchV59Model: patchV59Model,
    installV59: installV59,
    artName: artName,
    decorateDraft: decorateDraft,
    afterRender: afterRender,
    state: st,
    reset: function () { resetRunState(); st.lastT = -1; },
    install: install,
    installed: function () { return st.installed; }
  };
  W.V144 = API;
  try { W.arcadeDebug = W.arcadeDebug || {}; W.arcadeDebug.v144 = API; } catch (e) {}

  if (typeof document !== 'undefined') {
    if (!install()) {
      try { window.addEventListener('DOMContentLoaded', function () { install(); }); } catch (e) {}
    }
  }
})(window.CPL);
