/* v172 병렬 1 — 44599 LAST WAR 강화(영구 강화 보드) + 잔여 옛 크림 표면 3종 원신 대통일 (style-v172-cream-sweep.css)
   실행: node tests/v172-cream-sweep.test.js   (Node + jsdom · Playwright/브라우저/스크린샷 미사용)
   검증:
   A. 문법 · CSS 존재 · 중괄호 균형 · 외부 요청 0 · index 최후미 link 1줄(v171-aqua-root 뒤) · 원신 토큰 · 모든 규칙 접두사
   B. jsdom 실제 매칭 — index.html + 동적 마크업(LAST WAR 보드 · 결투장 컵 · 던전 클리어/지도 · m3 도움말 · 아코디언 천장/강화 상점)에서 0-hit 셀렉터 0
   C. 커버리지 — LAST WAR 강화 · #arenaLadder · #dungeonUI/#dgMapPanel · #m3HelpSheet · 아코디언 잔여 크림
   D. 44599 값 — 흰 카드 → 다크 슬레이트 글래스 + 골드 림 · Lv 고대비 · 효과 문구 우측 끝 잘림 0 · 골드 CTA
   E. 유지 계약 — 기존 CSS/JS 무수정 · SAVE_KEY 불변 */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');

const CSS_PATH = 'style-v172-cream-sweep.css';
const CSS_RAW = read(CSS_PATH);
const CSS = CSS_RAW.replace(/\/\*[\s\S]*?\*\//g, '');
const HTML = read('index.html');
const PREFIX = 'html body:not(#v170ga):not(#v170gb):not(#v170gc)';

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}

/* 셀렉터 추출 (top-level + @media 내부 모두) */
function extractSelectors(css) {
  const out = [];
  const re = /([^{}]+)\{/g; let m;
  while ((m = re.exec(css))) {
    let head = m[1].trim();
    if (!head || head.startsWith('@')) continue;
    head = head.replace(/^[\s;]+/, '');
    if (!head) continue;
    out.push(head.replace(/\s+/g, ' '));
  }
  return out;
}
function splitSel(head) {
  const parts = []; let depth = 0, cur = '';
  for (const ch of head) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { parts.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts.filter(Boolean);
}

/* ================================================================ A) 문법 · 파일 · index 링크 · 토큰 */
console.log('\n=== [A] 문법 · style-v172-cream-sweep.css · index 링크 · 원신 토큰 ===');
{
  let syn = true, err = '';
  for (const f of ['js/petland-v152-lastwar.js', 'js/petland-match3.js', 'js/petland-dungeon.js', 'js/petland-v98-hub.js', 'js/petland-ui.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err += f + ': ' + String(e.stderr || e).slice(0, 160); }
  }
  ok('node --check — 대상 런타임 JS 5종', syn, err || undefined);

  ok('신규 CSS 존재 — style-v172-cream-sweep.css', fs.existsSync(P(CSS_PATH)));
  const ob = (CSS.match(/\{/g) || []).length, cb = (CSS.match(/\}/g) || []).length;
  ok('CSS 중괄호 균형 (120쌍 이상)', ob === cb && ob >= 120, { ob, cb });
  ok('CSS 외부 요청 0 — @import 0 · http(s) url() 0 · fonts 0', !/@import/i.test(CSS) && !/url\(\s*["']?https?:/i.test(CSS) && !/fonts\./.test(CSS));

  ok('index.html — style-v172-cream-sweep.css?v=178 정확히 1회 · v171-aqua-root 바로 다음 · </head> 직전',
    (HTML.match(/style-v172-cream-sweep\.css/g) || []).length === 1 &&
    HTML.includes('<link rel="stylesheet" href="style-v171-aqua-root.css?v=178">\n<link rel="stylesheet" href="style-v172-cream-sweep.css?v=178">\n<link rel="stylesheet" href="style-v172-minigame-ui.css?v=178">\n<link rel="stylesheet" href="style-v172-light-sweep.css?v=178">\n</head>'));

  /* 승인 토큰 — v171-field-modals 와 동일 */
  ok('다크 슬레이트 글래스 rgba(16, 24, 38, .95)', CSS.includes('rgba(16, 24, 38, .95)'));
  ok('얇은 골드 림 rgba(232, 199, 122, .48)', CSS.includes('--v172c-rim: rgba(232, 199, 122, .48)'));
  ok('내부 타일 골드 림 rgba(232, 199, 122, .24)', CSS.includes('--v172c-rim-soft: rgba(232, 199, 122, .24)'));
  ok('크림 #F5ECD6 · 골드 #FFE27A · 보조 #B9C5D6', CSS.includes('--v172c-cream: #F5ECD6') && CSS.includes('--v172c-gold: #FFE27A') && CSS.includes('--v172c-sub: #B9C5D6'));
  ok('골드 CTA 그라디언트 #FFE58C → #F3C65B → #D9A23C + 다크 잉크 #231A08', CSS.includes('linear-gradient(180deg, #FFE58C 0%, #F3C65B 52%, #D9A23C 100%)') && CSS.includes('--v172c-gold-ink: #231A08'));
  ok('60fps 보호 — backdrop-filter: none !important 존재 · blur 규칙 0', (CSS.match(/backdrop-filter:\s*none\s*!important/g) || []).length >= 6 && !/backdrop-filter:\s*blur/i.test(CSS));
  ok('4px 골드 스크롤바', CSS.includes('width: 4px !important') && CSS.includes('background: rgba(232, 199, 122, .40) !important'));

  const heads = extractSelectors(CSS);
  const bad = heads.filter((h) => splitSel(h).some((s) => s.indexOf(PREFIX) !== 0));
  ok('모든 규칙 셀렉터가 html body:not(#v170ga):not(#v170gb):not(#v170gc) 접두사', heads.length >= 100 && bad.length === 0, { heads: heads.length, bad: bad.slice(0, 2) });
  ok('신규 이미지/외부 자산 0 — url() 은 골드 ✕ data: SVG 3개뿐 (arenaClose · dgMapClose · m3-help-x)', (CSS.match(/url\(/g) || []).length === 3 && !/assets\//.test(CSS) && (CSS.match(/stroke='%23FFE27A'/g) || []).length === 3);
}

/* ================================================================ B) jsdom 실제 매칭 · 0-hit 셀렉터 0 */
console.log('\n=== [B] jsdom 실제 매칭 — index.html + 동적 마크업에서 0-hit 셀렉터 0 ===');
{
  const dom = new JSDOM(HTML.replace(/<script[\s\S]*?<\/script>/gi, ''), { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', pretendToBeVisual: true });
  const doc = dom.window.document;

  /* --- 결투장 리그 (#arenaLadder) 동적 마크업: petland-ui.js UI.openLadder 그대로 --- */
  doc.querySelector('#cupList').innerHTML =
    '<div class="cup-card won" data-cup="bronze">' +
      '<div class="cup-left"><span class="cup-mode">1:1</span><b>브론즈 컵</b><small>우승 완료 · 재도전 가능</small>' +
        '<span class="cup-rivals"><i class="cr-pet"><img src="assets/x.png" alt=""><em>아기 오리 Lv.3</em></i></span></div>' +
      '<div class="cup-mid"><div class="cup-chips"><span class="ac-chip pet"><img src="assets/x.png" alt=""><b>아기 오리</b></span><span class="ac-chip">🪙 120</span><span class="ac-chip">🍬 2</span></div><span class="cup-rival">조련사</span></div>' +
      '<button type="button" class="cup-go" data-cup-go="bronze">도전!</button>' +
    '</div>' +
    '<div class="cup-card locked" data-cup="gold">' +
      '<div class="cup-left"><span class="cup-mode">3:3</span><b>골드 컵</b><small>도감 12/30 해금</small></div>' +
      '<button type="button" class="cup-go" data-cup-go="gold" disabled>잠김</button>' +
    '</div>' +
    '<div class="cup-card" data-cup="silver"><button type="button" class="cup-go" data-cup-go="silver">도전!</button></div>';
  doc.querySelector('#arenaTeamPreview').innerHTML =
    '<div class="atp-pet"><img src="assets/x.png"><b>아기 오리</b><small>Lv.1 · 체력 10 · 공격 2</small></div><div class="bag-empty">파티에 펫이 없어요!</div>';
  doc.querySelector('#arenaLadderStreak').classList.add('hot');

  /* --- 던전: 클리어/쓰러짐 카드 · 미니맵 캔버스 · 지도 패널 (petland.js / petland-dungeon.js 그대로) --- */
  const dui = doc.getElementById('dungeonUI');
  dui.classList.add('map-open');
  const dgClear = doc.getElementById('dungeonClear');
  dgClear.className = 'dg-clear on';
  dgClear.innerHTML =
    '<div class="res-card win dg-clear-card">' +
      '<span class="res-kicker">고대 성소 · 1층 수호자의 대성당</span>' +
      '<h3 class="res-title">던전 클리어!</h3>' +
      '<div class="dgc-meta"><span class="dgc-met"><small>클리어 시간</small><b>1:20</b></span><span class="dgc-met"><small>최고 콤보</small><b>×12</b></span><span class="dgc-met"><small>층</small><b>1층</b></span></div>' +
      '<div class="dgc-chips"><span class="dgc-chip"><i class="dgc-ico" aria-hidden="true">🪙</i><b>골드</b><em>+120</em></span><span class="dgc-chip"><i class="dgc-ico" aria-hidden="true">⭐</i><b>경험치</b><em>+80</em></span></div>' +
      '<div class="res-pet"><img src="assets/x.png" alt=""><b>여우</b><small>새 친구 합류!</small></div>' +
      '<p class="res-sub">다음 2층 · 달빛 회랑</p>' +
      '<div class="res-btns"><button type="button" class="v9-btn" id="dgClearExit">마을로</button><button type="button" class="v9-btn solid alt" id="dgClearNext">다음 층 도전</button><button type="button" class="v9-btn ghost" id="dgClearStay">계속 탐험 — 방 안에 머물기</button></div>' +
      '<p class="dgc-portal-hint">빛나는 <b>마을 귀환 포탈</b>로 들어가도 마을로 돌아가요</p>' +
    '</div>' +
    '<div class="res-card lose dg-down-card"><span class="res-kicker">고대 성소 · 1층</span><h3 class="res-title">쓰러졌어요</h3><p class="res-sub">던전 입구에서 다시 일어나 도전할 수 있어요.</p>' +
      '<div class="res-btns"><button type="button" class="v9-btn" id="dgDownExit">마을로</button><button type="button" class="v9-btn solid alt" id="dgDownRetry">다시 도전</button></div></div>';
  const mm = doc.createElement('canvas'); mm.id = 'dungeonMinimap'; dui.appendChild(mm);
  const mp = doc.createElement('div'); mp.id = 'dgMapPanel'; mp.className = 'dg-map-panel'; mp.setAttribute('aria-hidden', 'true');
  mp.innerHTML =
    '<div class="dgm-head"><b>던전 지도</b><span id="dgMapProg">방 0 / 12</span><button type="button" id="dgMapClose" aria-label="지도 닫기">✕</button></div>' +
    '<div class="dgm-legend"><span><i class="sw cur"></i>현재</span><span><i class="sw done"></i>탐험</span><span><i class="sw new"></i>미탐험</span><span><img src="assets/x.webp" alt="">보스</span><span><img src="assets/y.webp" alt="">보물</span></div>' +
    '<div class="dgm-foot">지도를 탭하거나 ✕ 로 닫아요</div>';
  dui.appendChild(mp);

  /* --- 스위트 팡팡! 미니 도움말 시트 (#m3HelpSheet) — petland-match3.js 그대로 --- */
  const m3 = doc.createElement('div'); m3.id = 'm3HelpSheet'; m3.className = 'm3-help-sheet on';
  m3.innerHTML =
    '<div class="m3-help-head"><b>특수 간식</b><button type="button" class="m3-help-x" aria-label="도움말 닫기">✕</button></div>' +
    '<div class="m3-help-grid">' +
      '<div class="m3-help-row"><i class="m3-help-ico"><img src="assets/x.png" alt="" draggable="false"></i><span class="m3-help-tx"><b>폭탄 간식</b><em>주변을 한 번에</em></span></div>' +
      '<div class="m3-help-row"><i class="m3-help-ico"><img src="assets/y.png" alt="" draggable="false"></i><span class="m3-help-tx"><b>줄 간식</b><em>가로 한 줄</em></span></div>' +
    '</div>' +
    '<p class="m3-help-tip">특수 간식끼리 서로 바꾸면 한 번에 크게 터져요!</p>';
  doc.getElementById('arcadePlay').appendChild(m3);

  /* --- 44599 LAST WAR 강화 보드 — petland-v152-lastwar.js boardHtml()/injectResult() 그대로 --- */
  const lwCards = [
    ['rate', '연사', '발사속도', '×1.00', '초당 발사 +0% → +8%', '코인 35', 'can'],
    ['atk', '공격력', '공격력', '×1.10', '공격력 +10% → +20%', '코인 58', 'can'],
    ['rev', '수익', '수익 배율', '×1.00', '코인 수익 +0% → +15%', '코인 30', 'max'],
    ['squad', '시작 분대원', '분대원', '2명', '시작 아군 2명 → 3명', '사탕 2', 'can']
  ].map((c) => {
    const [id, ko, statKo, val, eff, btn, cls] = c;
    const can = cls === 'can'; const max = cls === 'max';
    return '<div class="lw-card' + (max ? ' max' : (can ? ' can' : '')) + '" data-lw-card="' + id + '" style="--lwc:#4A78D0;--lwTint:#EAF1FB;--lwInk:#2B58A8">' +
      '<div class="lw-card-hd"><span class="lw-ic"><svg></svg></span><b>' + ko + '</b></div>' +
      '<div class="lw-num"><b class="lw-lv">Lv.' + (max ? 5 : (can ? 1 : 0)) + '</b><span class="lw-stat"><i>' + statKo + '</i><b>' + val + '</b></span></div>' +
      '<div class="lw-pips"><i class="on"></i><i></i></div>' +
      '<small class="lw-eff">' + eff + '</small>' +
      '<button type="button" class="lw-buy' + (can ? ' can' : '') + '" data-lw-buy="' + id + '"' + (can ? '' : ' disabled') + '>' + btn + '</button>' +
      '</div>';
  }).join('');
  const lwBoardHtml = '<div class="lw-board" data-lw-board="1">' +
    '<div class="lw-board-head"><span class="lw-title"><b>LAST WAR 강화</b><i class="lw-badge">영구 강화</i></span><span class="lw-wallet">' +
      '<i class="lw-w-coin"><img src="assets/icons/chibi/128/coin.png" alt="" draggable="false">코인 10,047</i>' +
      '<i class="lw-w-candy"><img src="assets/icons/chibi/128/evo_candy.png" alt="" draggable="false">사탕 5</i>' +
    '</span></div>' +
    '<div class="lw-cards">' + lwCards + '</div></div>';
  const hubWrap = doc.createElement('div'); hubWrap.className = 'lw-board-wrap hub in-card'; hubWrap.setAttribute('data-lw-where', 'hub');
  hubWrap.innerHTML = lwBoardHtml;
  const resWrap = doc.createElement('div'); resWrap.className = 'lw-board-wrap result'; resWrap.setAttribute('data-lw-where', 'result');
  resWrap.innerHTML = '<div class="lw-res-victory">VICTORY! ★★★</div><div class="lw-res-newbest">NEW BEST! 도달 100% · 최고 100%</div>' +
    lwBoardHtml + '<div class="lw-buy-pop" role="status">연사 Lv.1 강화 완료!</div><div class="lw-res-pct">도달 80% · 최고 90%</div>';
  doc.body.appendChild(hubWrap); doc.body.appendChild(resWrap);

  /* --- 오락실 아코디언 잔여 크림 칩(천장 보상 · 생존 강화 상점) — petland-v98-hub.js 그대로 --- */
  const ab = doc.getElementById('arcadeBody');
  ab.classList.add('v117-hub');
  ab.innerHTML =
    '<div class="v98-list"><section class="arc-card v98-row open" data-game="survival">' +
      '<div class="v98-detail"><div class="v120-roll">' +
        '<div class="v120-sel"></div>' +
        '<div class="v120-more">' +
          '<div class="pity-gauge"><div class="pg-top"><span>누적 천장 <b>3</b> / 다음 보상 10회</span><span>보석 30</span></div>' +
            '<div class="pg-bar"><i style="width:30%"></i></div>' +
            '<div class="pity-steps">' +
              '<div class="pity-step done"><span class="ps-th">5회</span><span class="ico"></span><span class="ps-label">코인</span><i class="ps-ok">✓</i></div>' +
              '<div class="pity-step ready"><span class="ps-th">10회</span><span class="ico"></span><span class="ps-label">보석</span></div>' +
              '<div class="pity-step"><span class="ps-th">20회</span><span class="ico"></span><span class="ps-label">사탕</span></div>' +
            '</div></div>' +
          '<div class="sv-shop-entry"><button type="button" class="arc-shop-btn" id="svShopOpen"><span class="ico"><svg></svg></span><b>강화 상점</b><span class="sv-shop-gold"><svg></svg>생존 골드 <b>120</b></span></button><span class="sv-shop-note">영구 강화 · 환불 없음</span></div>' +
        '</div>' +
      '</div></div>' +
    '</section></div>';

  const sels = [];
  for (const head of extractSelectors(CSS)) for (const s of splitSel(head)) sels.push(s);
  const uniq = [...new Set(sels)];
  const misses = [];
  for (let s of uniq) {
    if (s === PREFIX) { if (!doc.querySelector(PREFIX)) misses.push(s); continue; }
    let q = s;
    /* 의사요소 제거 (매칭 대상은 본체) */
    q = q.replace(/::(before|after|placeholder)\b/g, '').replace(/::?-webkit-scrollbar(-thumb|-track)?\b/g, '');
    q = q.replace(/:(active|focus-visible|hover)\b/g, '');
    let n = 0;
    try { n = doc.querySelectorAll(q).length; }
    catch (e) { misses.push(s + ' [parse:' + e.message.slice(0, 60) + ']'); continue; }
    if (n === 0) misses.push(s);
  }
  ok('모든 셀렉터 jsdom 실제 매칭 — 0-hit 셀렉터 0 (' + uniq.length + '개)', misses.length === 0, misses.slice(0, 8));
  dom.window.close();
}

/* ================================================================ C) 커버리지 */
console.log('\n=== [C] 커버리지 — 44599 LAST WAR 강화 + 잔여 옛 크림 표면 3종 + 아코디언 전수 ===');
{
  ok('44599 LAST WAR 보드 — .lw-board · .lw-card · .lw-card-hd · .lw-ic · .lw-lv · .lw-stat · .lw-pips · .lw-eff · .lw-buy', CSS.includes('.lw-board-wrap .lw-board {') && CSS.includes('.lw-board-wrap .lw-card {') && CSS.includes('.lw-board-wrap .lw-card-hd {') && CSS.includes('.lw-board-wrap .lw-lv {') && CSS.includes('.lw-board-wrap .lw-eff {') && CSS.includes('.lw-board-wrap .lw-buy {'));
  ok('LAST WAR 4종 카드 색 정체성 — data-lw-card rate·atk·rev·squad (라벨·Lv 고대비)', ['rate', 'atk', 'rev', 'squad'].every((id) => CSS.includes('.lw-card[data-lw-card="' + id + '"] .lw-lv')) && CSS.includes('.lw-card[data-lw-card="rate"] .lw-card-hd b'));
  ok('LAST WAR 지갑·배지·팝·결과 문구 — .lw-wallet · .lw-badge · .lw-buy-pop · .lw-res-victory · .lw-res-newbest · .lw-res-pct', CSS.includes('.lw-board-wrap .lw-wallet i') && CSS.includes('.lw-board-wrap .lw-badge') && CSS.includes('.lw-board-wrap .lw-buy-pop') && CSS.includes('.lw-board-wrap .lw-res-victory') && CSS.includes('.lw-board-wrap .lw-res-newbest') && CSS.includes('.lw-board-wrap .lw-res-pct'));
  ok('#arenaLadder — 시트·헤드·닫기·스크롤·파티·컵카드·컵 CTA·팁', CSS.includes('#arenaLadder#arenaLadder') && CSS.includes('.cup-card.won') && CSS.includes('.cup-go[disabled]') && CSS.includes('.arena-ladder-streak.hot') && CSS.includes('.atp-pet') && CSS.includes('.arena-tip'));
  ok('#dungeonUI 던전 클리어/쓰러짐 — res-card · kicker/title/sub · dgc-met/chip · res-pet · CTA 3종 · portal hint · down-card', CSS.includes('#dungeonUI#dungeonUI .dg-clear .res-card {') && CSS.includes('.dg-clear .dgc-chip em') && CSS.includes('.dg-clear #dgClearNext') && CSS.includes('.dg-clear #dgClearStay') && CSS.includes('.dg-clear .res-card.dg-down-card'));
  ok('#dungeonUI 던전 지도 — #dungeonMinimap · .map-open · #dgMapPanel · #dgMapProg · #dgMapClose · legend · foot', CSS.includes('#dungeonMinimap#dungeonMinimap') && CSS.includes('#dungeonUI#dungeonUI.map-open #dungeonMinimap#dungeonMinimap') && CSS.includes('#dgMapPanel#dgMapPanel #dgMapProg#dgMapProg') && CSS.includes('#dgMapPanel#dgMapPanel #dgMapClose#dgMapClose') && CSS.includes('.dgm-legend .sw.cur') && CSS.includes('.dgm-foot'));
  ok('#m3HelpSheet — 루트·헤드·닫기·행·아이콘·텍스트·팁', CSS.includes('#m3HelpSheet#m3HelpSheet {') && CSS.includes('.m3-help-x.m3-help-x') && CSS.includes('.m3-help-row {') && CSS.includes('.m3-help-ico {') && CSS.includes('.m3-help-tx b') && CSS.includes('.m3-help-tip'));
  ok('아코디언 전수 — 천장 .pity-step/.pity-gauge · 생존 강화 상점 .sv-shop-entry/.arc-shop-btn', CSS.includes('.pity-gauge .pg-bar') && CSS.includes('.pity-step {') && CSS.includes('.pity-step.ready') && CSS.includes('.sv-shop-entry .arc-shop-btn') && CSS.includes('.sv-shop-note'));
  ok('전 대상 다크 슬레이트 + 골드 림 — 크림 배경(#FFF9EE · #FFF8EC · #FFF7E6 · #FCFAF7) 신규 지정 0', !/#FFF9EE|#FFF8EC|#FFF7E6|#FCFAF7|#FAF8F4|#F1EDE6/i.test(CSS));
}

/* ================================================================ D) 44599 값 */
console.log('\n=== [D] 44599 LAST WAR 강화 — 흰 카드 → 원신 다크 슬레이트 · 텍스트 잘림 0 · 골드 CTA ===');
{
  const at = (marker) => { const i = CSS_RAW.indexOf(marker); return i < 0 ? '' : CSS_RAW.slice(i, i + 520); };
  ok('보드 — rgba(16,24,38,.95) + 골드 inset 림 + 0 8px 22px', /\.lw-board-wrap \.lw-board \{[\s\S]*?background: rgba\(16, 24, 38, \.95\) !important;[\s\S]*?inset 0 0 0 1px var\(--v172c-rim\)/.test(CSS_RAW));
  ok('서브 카드 — 슬레이트 그라디언트 rgba(32,46,70,.88)→rgba(20,31,50,.90) + inset 골드 림 .24', /\.lw-board-wrap \.lw-card \{[\s\S]*?linear-gradient\(180deg, rgba\(32, 46, 70, \.88\) 0%, rgba\(20, 31, 50, \.90\) 100%\)[\s\S]*?inset 0 0 0 1px rgba\(232, 199, 122, \.24\)/.test(CSS_RAW));
  ok('Lv 고대비 — rate #9FC4FF · atk #FFA592 · rev #FFD182 · squad #C9B8FF', ['#9FC4FF', '#FFA592', '#FFD182', '#C9B8FF'].every((c) => CSS_RAW.includes('color: ' + c + ' !important')));
  ok('효과 문구 우측 끝 잘림 0 — font-size 10px · letter-spacing -.5px · padding 0 7px · overflow hidden', /\.lw-board-wrap \.lw-eff \{[\s\S]*?padding: 0 7px !important;[\s\S]*?font-size: 10px !important;[\s\S]*?letter-spacing: -\.5px !important;[\s\S]*?overflow: hidden !important;/.test(CSS_RAW));
  ok('좁은 기기(≤380px) — .lw-eff 9px · .lw-lv 16px', CSS_RAW.includes('@media (max-width: 380px)') && /@media \(max-width: 380px\)[\s\S]*?font-size: 9px !important;/.test(CSS_RAW));
  ok('구매 가능 버튼 — 골드 그라디언트 + #231A08 (분대원 포함)', /\.lw-board-wrap \.lw-buy\.can,[\s\S]*?\.lw-card\[data-lw-card="squad"\] \.lw-buy\.can \{[\s\S]*?var\(--v172c-gold-btn\) !important;[\s\S]*?color: var\(--v172c-gold-ink\) !important;/.test(CSS_RAW));
  ok('부족/일반 버튼 — 다크 슬레이트 rgba(46,58,80,.90) + 골드 림 .18 (골드 아님)', /\.lw-board-wrap \.lw-buy \{[\s\S]*?background: rgba\(46, 58, 80, \.90\) !important;[\s\S]*?color: rgba\(245, 236, 214, \.52\) !important;/.test(CSS_RAW));
  ok('헤더 — 제목 크림 · 배지 골드 rgba(255,226,122,.14) · 지갑 rgba(12,19,32,.86)', CSS_RAW.includes('.lw-board-wrap .lw-title b') && /\.lw-board-wrap \.lw-badge \{[\s\S]*?background: rgba\(255, 226, 122, \.14\) !important;[\s\S]*?color: var\(--v172c-gold\) !important;/.test(CSS_RAW) && /\.lw-board-wrap \.lw-wallet i \{[\s\S]*?background: rgba\(12, 19, 32, \.86\) !important;/.test(CSS_RAW));
  ok('진행 핍 — 골드 그라디언트 #FFE27A→#E9B95C', /\.lw-board-wrap \.lw-pips i\.on \{[\s\S]*?linear-gradient\(90deg, #FFE27A 0%, #E9B95C 100%\) !important;/.test(CSS_RAW));
  ok('닫기 골드 ✕ — #arenaClose · #dgMapClose · .m3-help-x 모두 %23FFE27A data SVG · 다크 글라스 rgba(28,40,62,.94)', CSS_RAW.includes('#arenaClose#arenaClose.v9-back::before') && CSS_RAW.includes('#dgMapClose#dgMapClose::before') && CSS_RAW.includes('.m3-help-x.m3-help-x::before') && (CSS_RAW.match(/background: rgba\(28, 40, 62, \.94\) !important;/g) || []).length === 3);
  ok('결투장 도전 버튼 — 골드 CTA / 잠김 슬레이트', /#arenaLadder#arenaLadder \.cup-go \{[\s\S]*?var\(--v172c-gold-btn\)/.test(CSS_RAW) && /#arenaLadder#arenaLadder \.cup-go\[disabled\] \{[\s\S]*?rgba\(46, 58, 80, \.90\)/.test(CSS_RAW));
  ok('던전 클리어 카드 — 골드 타이틀 · 다크 슬레이트 시트 · [다음 층 도전] 골드 CTA · [마을로] 슬레이트', /#dungeonUI#dungeonUI \.dg-clear \.res-card \{[\s\S]*?rgba\(16, 24, 38, \.96\)/.test(CSS_RAW) && /\.res-card \.res-title \{[\s\S]*?color: var\(--v172c-gold\) !important;/.test(CSS_RAW) && /\.dg-clear #dgClearNext,[\s\S]*?#dgDownRetry \{[\s\S]*?var\(--v172c-gold-btn\)/.test(CSS_RAW) && /\.dg-clear #dgClearExit,[\s\S]*?#dgDownExit \{[\s\S]*?var\(--v172c-slate-btn\)/.test(CSS_RAW));
  ok('던전 지도 미니맵 — 흰 글라스 → rgba(16,24,38,.88/.95) + 골드 림 · blur 0', /#dungeonMinimap#dungeonMinimap \{[\s\S]*?rgba\(16, 24, 38, \.88\)/.test(CSS_RAW) && /\.map-open #dungeonMinimap#dungeonMinimap \{[\s\S]*?rgba\(16, 24, 38, \.95\)/.test(CSS_RAW) && !/backdrop-filter:\s*blur/.test(CSS_RAW));
  ok('천장 보상 ready — 골드 그라디언트 + 잉크 #231A08 · done — 에메랄드 rgba(47,168,143,.16)', /\.pity-step\.ready \{[\s\S]*?var\(--v172c-gold-btn\) !important;[\s\S]*?var\(--v172c-gold-ink\) !important;/.test(CSS_RAW) && /\.pity-step\.done \{[\s\S]*?rgba\(47, 168, 143, \.16\)/.test(CSS_RAW));
}

/* ================================================================ E) 유지 계약 */
console.log('\n=== [E] 유지 계약 ===');
{
  ok('기존 LAST WAR CSS(style-v152-lastwar.css) 무수정 — v172 미포함 · 정의(.lw-board) 존재', !/v172/.test(read('style-v152-lastwar.css')) && read('style-v152-lastwar.css').includes('.lw-board {'));
  ok('기존 v171 CSS 3종 무수정 — v172 미포함', !/v172/.test(read('style-v171-field-modals.css')) && !/v172/.test(read('style-v171-aqua-root.css')) && !/v172/.test(read('style-v171-hud-map.css')));
  const _no172 = (p) => !/v172/.test(read(p).replace(/\?v=178/g, ''));
  ok('저장/런타임 JS 무수정 — v172 문자열 0 (petland-v152-lastwar · petland-match3 · ?v=178 캐시버스터 제외 · petland-dungeon.js 는 병렬 7 보행 gait 담당)', _no172('js/petland-v152-lastwar.js') && _no172('js/petland-match3.js'));
  const CORE = read('js/petland-v96-core.js');
  ok('SAVE_KEY · SAVE_VERSION 불변', /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(CORE) && /D\.SAVE_VERSION\s*=\s*37\s*;/.test(CORE));
  ok('index.html 캐시버스터 ?v=178 유지 · 다른 링크/스크립트 수정 0 (v172 link 1줄만 추가)', (HTML.match(/\?v=178/g) || []).length >= 150 && HTML.indexOf('style-v172-cream-sweep.css?v=178') > 0 && (HTML.match(/style-v172-cream-sweep\.css/g) || []).length === 1);
}

console.log('\n==================================================');
console.log('v172-cream-sweep  PASS ' + PASS + '  FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:\n - ' + FAILS.join('\n - ')); process.exit(1); }
console.log('RESULT: PASS (exit 0)');
