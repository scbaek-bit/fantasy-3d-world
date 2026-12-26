/* 🛡️ 보물 쿡! v6 — 관리자 모드 UI (숨김 진입: 설정 버전 5회 탭 → PIN 7777) */
window.V6Admin = (function(){
  'use strict';
  const PIN = '7777';
  let panel = null, modal = null, tab = 'grant', openFlag = false, pinBuf = '';

  function $a(sel){ return document.querySelector(sel); }
  function api(){ return window.FANTASY && window.FANTASY.api; }

  function buildModal(){
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'adminPinModal';
    modal.className = 'admin-pin-modal';
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML = '<div class="apm-card frame-9"><div class="apm-title">🔐 관리자 인증</div><div class="apm-sub">PIN 4자리를 입력하세요</div>' +
      '<input id="adminPinInput" class="minput apm-input" type="password" inputmode="numeric" maxlength="4" placeholder="••••" autocomplete="off">' +
      '<div class="apm-err" id="adminPinErr"></div>' +
      '<div class="mrow apm-row"><button type="button" class="mbtn" id="adminPinOk">확인</button><button type="button" class="mbtn ghost" id="adminPinCancel">취소</button></div></div>';
    document.body.appendChild(modal);
    $a('#adminPinOk').addEventListener('click', submitPin);
    $a('#adminPinCancel').addEventListener('click', closePin);
    $a('#adminPinInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') submitPin(); });
    return modal;
  }
  function promptPin(){
    buildModal();
    pinBuf = '';
    const inp = $a('#adminPinInput'); inp.value = ''; $a('#adminPinErr').textContent = '';
    modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false');
    setTimeout(() => { try { inp.focus(); } catch (e) {} }, 60);
  }
  function closePin(){ if (modal) { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); } }
  function submitPin(){
    const inp = $a('#adminPinInput'); const val = (inp && inp.value || '').trim();
    if (val === PIN) { closePin(); if (api() && api().adminEnter) api().adminEnter(); else open(); }
    else { if (inp) inp.value = ''; $a('#adminPinErr').textContent = 'PIN이 올바르지 않아요'; }
  }
  function verify(pin){ return String(pin) === PIN; }

  function ensurePanel(){
    if (panel) return panel;
    panel = document.createElement('div');
    panel.id = 'adminPanel';
    panel.className = 'admin-panel frame-9';
    panel.setAttribute('aria-hidden', 'true');
    document.body.appendChild(panel);
    panel.addEventListener('click', (e) => {
      const t = e.target.closest('[data-act]'); if (!t) return;
      const act = t.dataset.act; const val = t.dataset.val || ''; const A = api(); if (!A) return;
      try {
        if (act === 'grant') A.adminGrant(val, 1);
        else if (act === 'giveEgg') A.adminGiveEgg(val);
        else if (act === 'givePet') A.adminGivePet(val, false, false);
        else if (act === 'giantDragon') A.adminGiveGiantDragon();
        else if (act === 'spawn') { const p = val.split(':'); A.adminSpawn(p[0], { shiny: p[1] === 'shiny', boss: p[1] === 'boss' }); }
        else if (act === 'clearEnemies') A.adminClearEnemies();
        else if (act === 'time') A.adminSetTime(parseFloat(val));
        else if (act === 'weather') A.adminSetWeather(val);
        else if (act === 'season') A.adminSetSeason(val);
        else if (act === 'event') A.adminTriggerEvent(val);
        else if (act === 'mult') { const p = val.split(':'); A.adminSetMult(p[0], parseFloat(p[1])); }
        else if (act === 'multPlus') { const p = val.split(':'); A.adminBumpMult(p[0], parseFloat(p[1])); }
        else if (act === 'invincible') { A.adminToggleInvincible(); render(); }
        else if (act === 'fly') { A.adminToggleFly(); render(); }
        else if (act === 'near') { A.adminNear(); render(); }
        else if (act === 'closeAdmin') { close(); }
        else if (act === 'tab') { tab = val; render(); }
        render();
      } catch (err) { console.warn('admin', err); }
    });
    return panel;
  }

  function btn(label, act, val, cls){ return '<button type="button" class="mbtn' + (cls ? ' ' + cls : '') + '" data-act="' + act + '"' + (val != null ? ' data-val="' + val + '"' : '') + '>' + label + '</button>'; }

  function render(){
    if (!panel) return;
    const A = api(); if (!A || !A.adminState) return;
    const st = A.adminState();
    let h = '<div class="drawer-head ap-head"><b>🛡️ 관리자 콘솔</b><span class="ap-badge">ADMIN</span><button type="button" class="mini-btn ghost" data-act="closeAdmin">닫기</button></div>';
    h += '<div class="menu-tabs ap-tabs"><button type="button" class="mtab' + (tab === 'grant' ? ' on' : '') + '" data-act="tab" data-val="grant">지급</button>' +
      '<button type="button" class="mtab' + (tab === 'spawn' ? ' on' : '') + '" data-act="tab" data-val="spawn">소환</button>' +
      '<button type="button" class="mtab' + (tab === 'world' ? ' on' : '') + '" data-act="tab" data-val="world">월드</button></div>';
    h += '<div class="ap-body">';
    if (tab === 'grant') {
      h += '<div class="msec-title">💰 재화 지급</div><div class="mrow">' + btn('🪙 +1,000', 'grant', 'coins') + btn('🔮 구슬 +10', 'grant', 'orbs') + btn('💎 강화석 +10', 'grant', 'stones') + btn('🍓 열매 +10', 'grant', 'berries') + '</div>';
      h += '<div class="msec-title">🎒 아이템 · 주문서</div><div class="mrow">' + btn('🧪 물약 +5', 'grant', 'potion') + btn('💠 고급구슬 +5', 'grant', 'greatOrb') + btn('🍓 간식 +5', 'grant', 'snack') + btn('🍖 펫간식 +5', 'grant', 'petSnack') + btn('🍀 부적 +3', 'grant', 'charm') + '</div>';
      h += '<div class="mrow">' + btn('📜 일반 주문서 +5', 'grant', 'scrollNormal') + btn('✨ 축복 주문서 +3', 'grant', 'scrollBless') + btn('☠️ 저주 주문서 +3', 'grant', 'scrollCurse') + btn('🧿 보호 부적 +3', 'grant', 'scrollProtect') + '</div>';
      h += '<div class="msec-title">🥚 희귀 알 · 큐브 펫</div><div class="mrow">' + btn('🥚 일반 알', 'giveEgg', 'normal') + btn('🥚 고급 알', 'giveEgg', 'high') + btn('🥚 희귀 알', 'giveEgg', 'rare') + btn('🌟 전설 알', 'giveEgg', 'legend') + btn('👑 신화 알', 'giveEgg', 'mythic') + '</div>';
      h += '<div class="mrow">' + btn('🐻‍❄️ 미식(1.55×) 큐브 펫 즉시 지급', 'giantDragon', null) + '</div>';
      h += '<div class="mrow">' + btn('🐶 강아지', 'givePet', 'dog') + btn('🐱 고양이', 'givePet', 'cat') + btn('🦊 여우', 'givePet', 'fox') + btn('🦁 사자', 'givePet', 'lion') + btn('🐯 호랑이', 'givePet', 'tiger') + '</div>';
      h += '<div class="mnote">지급 내역: 🪙 ' + st.coins + ' · 🔮 ' + st.orbs + ' · 💎 ' + st.stones + ' · 보유 펫 ' + st.captured + '마리</div>';
    } else if (tab === 'spawn') {
      h += '<div class="msec-title">💀 해골 소환</div><div class="mrow">';
      ['orc', 'goblin', 'demon', 'demon2', 'yeti', 'giant', 'ghost', 'ghostskull', 'wizard', 'zombie', 'cactus', 'mushroom', 'hywirl', 'wolf2', 'horse'].forEach(k => { h += btn(((window.V6MonIcon && window.V6MonIcon[k]) || '') + ' ' + ((window.V6MonName && window.V6MonName[k]) || k), 'spawn', k); });
      h += '</div><div class="msec-title">👑 바이옴 · 최종 보스 (거대 펫 포획 가능!)</div><div class="mrow">' +
        btn('👑 곪은 해골 군주 (숲)', 'spawn', 'mushroom_king') + btn('👻 원혼 리치 (연못)', 'spawn', 'ghost_king') + btn('❄️ 서리 해골 군주 (유적)', 'spawn', 'yeti_king') + btn('👑 해골 군주 대왕 2.2× (최종)', 'spawn', 'dragon_lord') + btn('👑 해골 군주 2.2× (보스)', 'spawn', 'dragon:boss') + '</div>';
      h += '<div class="msec-title">⭐ 특별</div><div class="mrow">' + btn('✨ 황금 서리 해골 거인', 'spawn', 'yeti:shiny') + btn('✨ 황금 해골 군주 대왕', 'spawn', 'dragon_lord:shiny') + btn('🦹 도둑 소환', 'spawn', 'thief') + btn('🌀 전부 제거', 'clearEnemies', null, 'ghost') + '</div>';
      h += '<div class="mnote">소환된 몬스터는 플레이어 앞쪽에 등장합니다. 황금 변종·보스·도둑 즉시 소환/제거 지원.</div>';
    } else {
      h += '<div class="msec-title">🕐 시간대</div><div class="mrow">' + btn('☀️ 낮', 'time', '0.26') + btn('🌅 노을', 'time', '0.55') + btn('🌙 밤', 'time', '0.75') + '</div>';
      h += '<div class="msec-title">🌦️ 날씨</div><div class="mrow">' + btn('☀️ 맑음', 'weather', 'clear') + btn('🌧️ 비', 'weather', 'rain') + btn('🌫️ 안개', 'weather', 'fog') + btn('❄️ 눈', 'weather', 'snow') + '</div>';
      h += '<div class="msec-title">🍃 시즌 즉시 전환</div><div class="mrow">';
      (window.V6Seasons ? window.V6Seasons.list() : []).forEach(s => { h += btn(s.icon + ' ' + s.short, 'season', s.id, st.season === s.id ? ' on' : ''); });
      h += '</div><div class="msec-title">🌏 월드 이벤트</div><div class="mrow">' + btn('🌠 황금 별똥별', 'event', 'meteor') + btn('🦹 도둑 떼', 'event', 'thiefSwarm') + btn('🌈 무지개 안개', 'event', 'rainbow') + '</div>';
      h += '<div class="msec-title">⚙️ 배율 조절</div><div class="mrow">';
      h += btn('드랍률 ' + st.mult.drop + '×', 'multPlus', 'drop') + btn('Shiny ' + st.mult.shiny + '×', 'multPlus', 'shiny') + btn('이동속도 ' + st.mult.speed + '×', 'multPlus', 'speed') + '</div>';
      h += '<div class="msec-title">👑 관리자 능력</div><div class="mrow">' + btn((st.invincible ? '✅ ' : '') + '무적 토글', 'invincible', null) + btn((st.fly ? '✅ ' : '') + '비행·초고속 토글', 'fly', null) + btn('📍 내 앞으로 소환', 'near', null) + '</div>';
      h += '<div class="mnote">현재 시즌: ' + st.seasonName + ' · 시간 ' + st.time + ' · 날씨 ' + st.weather + ' · 배율 드랍 ' + st.mult.drop + '× / Shiny ' + st.mult.shiny + '× / 속도 ' + st.mult.speed + '×</div>';
    }
    h += '</div>';
    panel.innerHTML = h;
  }

  function open(){ ensurePanel(); openFlag = true; panel.classList.add('open'); panel.setAttribute('aria-hidden', 'false'); render(); }
  function close(){ openFlag = false; if (panel) { panel.classList.remove('open'); panel.setAttribute('aria-hidden', 'true'); } }
  function isOpen(){ return openFlag; }
  return { PIN, promptPin, closePin, verify, open, close, render, isOpen, get el(){ return panel; } };
})();
