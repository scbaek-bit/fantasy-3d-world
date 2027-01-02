/* v172 병렬 2 — 미니게임 4종(팡팡 러시! · 스위트 팡팡! · 타일 트리오! · 몬스터 웨이브!) HUD · 일시정지 · 결과/보상 카드
   · 상세 드로어 · 첫 팁 「원신 느낌」 다크 슬레이트 대통일 (style-v172-minigame-ui.css)
   + 실기기 44607 (타일 트리오! 보드 뒤 크림 매트 .v96-stage 제거)
   실행: node tests/v172-minigame-ui.test.js   (Node + jsdom · Playwright/브라우저/스크린샷 미사용)
   검증:
   A. 문법 · CSS 존재 · 중괄호 균형 · 외부 요청 0 · index 최후미 link 1줄(v171-aqua-root 뒤) · 원신 토큰 · 모든 규칙 접두사 · blur 0
   B. jsdom 실제 매칭 — 4게임 #arcadePlay + 런타임 생성 HUD/모달 마크업에서 모든 셀렉터 1건 이상 매칭 (0-hit 셀렉터 0)
   C. 커버리지 — 4게임 인게임 HUD · 일시정지 · 결과/보상 카드 · 상세 드로어 · 첫 팁
   D. 44607 — 타일 트리오! .v96-stage 크림 매트 완전 제거 + 상단 캡슐 다크 슬레이트
   E. 유지 계약 — 아쿠아([data-game="aqua"]) 타깃 0 · #m3HelpSheet 타깃 0 · v171-aqua-root z-index 무접촉
      · cream-sweep 담당(#arenaLadder · #dungeonUI · #dgMapPanel) 타깃 0 · 기존 CSS/JS 무수정 · SAVE_KEY 불변 */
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

const CSS_PATH = 'style-v172-minigame-ui.css';
const CSS_RAW = read(CSS_PATH);
const CSS = CSS_RAW.replace(/\/\*[\s\S]*?\*\//g, '');
const HTML = read('index.html');
const PREFIX = 'html body:not(#v170ga):not(#v170gb):not(#v170gc)';
const GAMES = ['rush', 'match3', 'tileking', 'survival'];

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
console.log('\n=== [A] 문법 · style-v172-minigame-ui.css · index 링크 · 원신 토큰 ===');
{
  let syn = true, err = '';
  for (const f of ['js/petland-arcade-ui.js', 'js/petland-arcade.js', 'js/petland-v101.js', 'js/petland-v152-lastwar.js', 'js/petland-v153-match-tile-skins.js', 'js/petland-v153-vs-classic.js', 'js/petland-v96-games-a.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err += f + ': ' + String(e.stderr || e).slice(0, 160); }
  }
  ok('node --check — 미니게임 런타임 JS 7종', syn, err || undefined);

  ok('신규 CSS 존재 — style-v172-minigame-ui.css', fs.existsSync(P(CSS_PATH)));
  const ob = (CSS.match(/\{/g) || []).length, cb = (CSS.match(/\}/g) || []).length;
  ok('CSS 중괄호 균형 (150쌍 이상)', ob === cb && ob >= 150, { ob, cb });
  ok('CSS 외부 요청 0 — @import 0 · http(s) url() 0 · url() 0 · fonts 0', !/@import/i.test(CSS) && !/url\(/i.test(CSS) && !/fonts\./.test(CSS));

  ok('index.html — style-v172-minigame-ui.css?v=184 정확히 1회 · v171-aqua-root 바로 다음 · </head> 직전',
    (HTML.match(/style-v172-minigame-ui\.css/g) || []).length === 1 &&
    HTML.includes('<link rel="stylesheet" href="style-v171-aqua-root.css?v=184">\n<link rel="stylesheet" href="style-v172-cream-sweep.css?v=184">\n<link rel="stylesheet" href="style-v172-minigame-ui.css?v=184">\n<link rel="stylesheet" href="style-v172-light-sweep.css?v=184">\n</head>'));

  /* 승인 토큰 — v169/v170/v171 과 동일 */
  ok('다크 슬레이트 글래스 rgba(16, 24, 38, .94/.96) + HUD 칩 rgba(12, 20, 30, .68)',
    CSS.includes('--v172m-slate: rgba(16, 24, 38, .94)') && CSS.includes('--v172m-chip: rgba(12, 20, 30, .68)') && CSS.includes('rgba(16, 24, 38, .96)'));
  ok('얇은 골드 림 rgba(232, 199, 122, .44)', CSS.includes('--v172m-rim: rgba(232, 199, 122, .44)'));
  ok('내부 타일 골드 림 rgba(232, 199, 122, .24)', CSS.includes('--v172m-rim-soft: rgba(232, 199, 122, .24)'));
  ok('크림 #F5ECD6 · 골드 #FFE27A · 보조 #B9C5D6', CSS.includes('--v172m-cream: #F5ECD6') && CSS.includes('--v172m-gold: #FFE27A') && CSS.includes('--v172m-sub: #B9C5D6'));
  ok('골드 CTA 그라디언트 #FFE58C → #F3C65B → #D9A23C + 다크 잉크 #231A08',
    CSS.includes('linear-gradient(180deg, #FFE58C 0%, #F3C65B 52%, #D9A23C 100%)') && CSS.includes('--v172m-gold-ink: #231A08'));
  ok('60fps 보호 — backdrop-filter: none !important 다수 · blur 규칙 0',
    (CSS.match(/backdrop-filter:\s*none\s*!important/g) || []).length >= 30 && !/backdrop-filter:\s*blur/i.test(CSS));
  ok('4px 골드 스크롤바 — width: 4px + rgba(232, 199, 122, .40)',
    CSS.includes('width: 4px !important') && CSS.includes('background: rgba(232, 199, 122, .40) !important'));

  const heads = extractSelectors(CSS);
  const bad = heads.filter((h) => splitSel(h).some((s) => s.indexOf(PREFIX) !== 0));
  ok('모든 규칙 셀렉터가 html body:not(#v170ga):not(#v170gb):not(#v170gc) 접두사', heads.length >= 120 && bad.length === 0, { heads: heads.length, bad: bad.slice(0, 2) });
  ok('신규 이미지/외부 자산 0 — url() 0', (CSS.match(/url\(/g) || []).length === 0);
  ok('아쿠아 data-game="aqua" 타깃 0 — 선택자 전체에 [data-game="aqua"] · #aqua · .res-card.aqua 타깃 0 (:not(.aqua) 제외만)', CSS.indexOf('[data-game="aqua"]') < 0 && !/#aqua/i.test(CSS) && CSS.replace(/:not\(\.aqua\)/g, '').indexOf('aqua') < 0);
}

/* ================================================================ B) jsdom 실제 매칭 · 0-hit 셀렉터 0 */
console.log('\n=== [B] jsdom 실제 매칭 — 4게임 #arcadePlay + 런타임 HUD/모달 마크업에서 0-hit 셀렉터 0 ===');
{
  const dom = new JSDOM(HTML.replace(/<script[\s\S]*?<\/script>/gi, ''), { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', pretendToBeVisual: true });
  const doc = dom.window.document;

  /* 공통 초슬림 HUD 내부 (게임별 추가 요소 포함) */
  const hud = (g) => `
  <div id="v59Hud" class="v59-hud on" data-game="${g}">
    <i class="v59-bar"><b id="v59BarFill"></b></i>
    <span class="v59-lv" id="v59Lv">S.1</span>
    <div class="v59-chips" id="v59Chips"><span class="v59-chip"><em>처치</em><b>3</b></span><span class="v59-chip rush-squad-pop"><em>분대</em><b class="rush-squad-pop">×2</b></span></div>
    <div class="v59-center"><b id="v59Big">01:28</b><b class="low">00:05</b><span id="v59Sub">1단계</span></div>
    <button type="button" class="v59-back" id="v59Back"><svg class="v59-ico v59-ico-back"><path d="M19 12H5"></path></svg></button>
    <div class="v59-slots" id="v59Slots">
      <span class="v59-slot buff"><b>성장</b><i>Lv.1</i></span>
      <span class="v59-slot wpill"><img src="x.png"><b>기본 연사</b></span>
      <span class="v59-slot w evo"><img src="x.png"><b class="v59-slot-lv">★</b></span>
      <span class="v59-slot w ready"><img src="x.png"><b class="v59-slot-lv">3</b></span>
      <span class="m3-goal"><span class="m3-goal-ico"><img src="x.png"></span><b>3</b><small>/ 8</small></span>
      <span class="m3-goal done"><span class="m3-goal-ico"><img src="x.png"></span><b>8</b><small>/ 8</small></span>
      <button type="button" class="v59-more" aria-label="상세 정보 열기"><svg class="v59-ico v59-ico-more"><path d="M5 8.3 12 15.7l7-7.4"></path></svg></button>
    </div>
    <div class="v59-fever" id="v59Fever"><em id="v59FeverLabel">FEVER</em><span class="v59-fever-track"><i id="v59FeverFill"></i></span><b id="v59FeverTxt">0%</b></div>
    <div class="v59-fever on"><em>FEVER RUSH!</em><span class="v59-fever-track"><i></i></span><b>3.0s</b></div>
    <div class="v59-hp" id="v59Hp"><span class="v59-hp-track"><i id="v59HpFill"></i></span><b id="v59HpTxt">×1</b></div>
    ${g === 'match3' ? `<div id="v153M3Stars" class="v153-m3-stars"><i class="v153-m3-star">★</i><i class="v153-m3-star on">★</i><i class="v153-m3-star">★</i><span class="v153-m3-star-track"><i></i></span></div>` : ''}
    ${g === 'tileking' ? `<div id="v160TkTop" class="v160-tk-top"><div class="v160-tk-fever" id="v160TkFever"><em>FEVER</em><span class="v160-tk-fever-track"><i id="v160TkFeverFill"></i></span><b id="v160TkFeverTxt">0%</b></div><div class="v160-tk-fever on"><em>FEVER</em><span class="v160-tk-fever-track"><i></i></span><b>100%</b></div><div class="v160-tk-warn" id="v160TkWarn">빈칸 2칸!</div><div class="v160-tk-warn warn2">빈칸 1칸!</div></div>` : ''}
  </div>`;

  const drawer = `
  <div id="v59InfoDrawer" class="v59-info on" aria-hidden="false"><div class="v59-info-sheet" role="dialog">
    <div class="v59-info-head"><div class="v59-info-ttl"><small id="v59InfoKicker">스테이지</small><h3 id="v59InfoTitle">1단계</h3></div><button type="button" class="v59-info-close" id="v59InfoClose"><svg class="v59-ico v59-ico-more"><path d="M5 8.3 12 15.7l7-7.4"></path></svg></button></div>
    <div class="v59-info-body" id="v59InfoBody">
      <div class="v59m-stats"><div class="v59m-stat"><em>점수</em><b>1,200</b></div></div>
      <div class="v59m-sec-t"><span>보유 도구</span><em>4종</em></div>
      <div class="v59m-grid"><div class="v59m-item t"><img src="x.png"><b>되돌리기</b><i>3개</i></div></div>
      <div class="v59m-row goal done"><span class="v59m-goal-ic"><img src="x.png"></span><span class="v59m-row-lb"><b>목표 간식 1</b><em>8 / 8</em></span><span class="v59m-mini"><i style="width:100%"></i></span><button type="button" class="v59m-buy can" data-v59m="buy"><img src="x.png">10</button></div>
      <span class="v59m-tag">질풍 3.0s</span>
      <div class="v59m-empty">아직 패시브가 없어요</div>
      <div class="v59m-note">좌우 드래그로 분대를 움직이세요.</div>
      <div class="v59m-note goal">제한 시간 동안 생존하세요.</div>
    </div>
    <div class="v59-info-foot"><button type="button" class="v59-info-resume" id="v59InfoResume">계속하기</button></div>
  </div></div>`;

  const blocks = {
    rush: `${hud('rush')}
      <div id="rushHud" class="arc-hud on">
        <div id="rushLv" class="rush-lv glass">Lv.1</div>
        <div id="rushBoss" class="rush-boss on"><b>보스</b><span id="rushBossPhase" class="rb-phase">1페이즈</span><div class="bar"><i id="rushBossFill"></i></div><span id="rushBossTxt">100 / 100</span></div>
        <div class="rush-hint warning">돌진 경고!</div>
      </div>
      <div id="rush143Hud" class="on" aria-hidden="true">
        <div class="r143-chip" id="rushWpnChip" data-tier="1"><span class="r143-ico"><img id="rushWpnIcon"></span><span class="r143-txt"><b id="rushWpnLv">Lv.1 낡은 단검</b><span class="r143-sub"><i id="rushWpnFire">화력 ×1.0</i><span class="r143-stars" id="rushWpnStars"><i class="on"></i><i></i></span></span></span></div>
        <div class="r143-chip" id="rushWpnChip" data-tier="3"><span class="r143-ico"><img></span><span class="r143-txt"><b>Lv.3</b><span class="r143-sub"><i>화력 ×2.0</i><span class="r143-stars"><i class="on"></i></span></span></span></div>
        <div class="r143-chip" id="rushWpnChip" data-tier="4"><span class="r143-ico"><img></span><span class="r143-txt"><b>Lv.4</b><span class="r143-sub"><i>화력 ×3.0</i></span></span></div>
        <div class="r143-evo" id="rushEvoBanner" data-tier="1"><small>무기 진화!</small><b>Lv.2 쌍검</b></div>
        <div class="r143-evo" id="rushEvoBanner" data-tier="3"><small>무기 진화!</small><b>Lv.4 성검</b></div>
        <div class="r143-badge" id="rushSideBadge">RISK BREAKER!</div>
        <div class="r143-badge gamble" id="rushSideBadge">도박 대박! ×3</div>
        <div class="r143-badge crisis" id="rushSideBadge">위기!</div>
        <div class="r143-wave" id="rushWaveBadge">WAVE 1 / 3</div>
        <div class="r143-bonus" id="rushBonusGauge"><span>보너스 벽 ×5</span><i><b></b></i></div>
      </div>
      <div class="v96-rushcombo" id="rushComboBadge" data-tier="1"><b>12</b><span>COMBO</span></div>
      <div class="v96-rushcombo" id="rushComboBadge" data-tier="2"><b>20</b><span>COMBO</span></div>
      <div class="v96-rushcombo" id="rushComboBadge" data-tier="3"><b>35</b><span>COMBO</span></div>
      <div class="v96-rushcombo" id="rushComboBadge" data-tier="4"><b>60</b><span>COMBO</span></div>
      <div class="v96-rushcombo" id="rushComboBadge" data-tier="5"><b>120</b><span>COMBO</span></div>
      <div id="lwProg" class="lw-prog on" aria-hidden="true">
        <div class="lw-prog-boss"><span class="lw-prog-crown"><svg></svg></span><svg></svg></div>
        <div class="lw-prog-start"><svg></svg></div>
        <div class="lw-prog-track"><div class="lw-prog-fill"></div><div class="lw-prog-tick t50"></div><div class="lw-prog-pet"><img></div></div>
        <div class="lw-prog-pct">42%</div>
        <div class="lw-newbest on">NEW BEST!</div>
      </div>
      <div id="lwBossBar" class="on"><div class="lw-boss-head"><b>보스</b><span class="lw-boss-warn">돌진!</span></div><div class="lw-boss-bar"><i class="lw-boss-fill"></i></div><span class="lw-boss-hp">3,200 / 5,000</span></div>
      <div id="lwBossBar" class="warn"><div class="lw-boss-head"><b>보스</b><span class="lw-boss-warn">돌진!</span></div><div class="lw-boss-bar"><i class="lw-boss-fill"></i></div><span class="lw-boss-hp">1,200 / 5,000</span></div>
      <div id="lwFx" class="on"><div class="lw-pop"><b>+30</b><span>배럴 충돌!</span></div><div class="lw-pop victory"><b>VICTORY!</b><span>돌파 성공</span></div></div>`,
    match3: `${hud('match3')}
      <div id="v153M3Ribbon" class="v153-m3-ribbon" aria-hidden="true"></div>
      <div id="match3Hud" class="arc-hud on">
        <div id="m3Hint" class="m3-hint glass">같은 간식 3개 이상!</div>
        <div id="m3Actions"><button type="button" id="m3HintBtn" class="cp-btn small">힌트 보기</button><button type="button" id="m3HelpBtn">도움말</button></div>
        <div id="v153M3Dock" class="v153-m3-dock" role="group">
          <button type="button" class="v153-m3-booster v153-m3-bs-hammer armed" data-m3-booster="hammer"><span class="v153-m3-bs-ico"><img></span><b class="v153-m3-bs-count">3</b></button>
          <button type="button" class="v153-m3-booster v153-m3-bs-row empty" data-m3-booster="row"><span class="v153-m3-bs-ico"><img></span><b class="v153-m3-bs-count">0</b></button>
        </div>
        <div class="v153-m3-combo"><b>콤보 ×3</b><span>+120</span></div>
      </div>`,
    tileking: `${hud('tileking')}
      <div id="tileHud" class="v96-hud arc-hud on">
        <div class="v96-screen">
          <div class="v96-head"></div><div class="v96-subhead"></div>
          <div class="v96-stage"><canvas class="v96-cv"></canvas></div>
          <div class="v96-foot">
            <div class="v96-tkitems">
              <button type="button" class="v96-tkbtn on"><span class="tk-ico"><img class="tk-img"></span><i>3</i></button>
              <button type="button" class="v96-tkbtn off"><span class="tk-ico"><img class="tk-img"></span><i>0</i></button>
              <button type="button" class="v96-tkbtn hint v153-tk-hint" id="v153TkHint"><span class="tk-ico"><img class="tk-img"></span></button>
            </div>
            <div class="tk-footline"><span>같은 타일 3개를 모으세요</span><b>빈칸 5</b></div>
          </div>
        </div>
        <div class="v96-foot tight"><div class="tk-footline"><span>위험!</span><b>1칸</b></div></div>
      </div>
      <div id="v153TkOverlay" class="v153-tk-overlay" aria-hidden="true">
        <i class="v153-tk-slot" data-slot="0"></i><i class="v153-tk-slot is-filled" data-slot="1"></i>
        <div class="v153-tk-hintlayer"><i class="v153-tk-hint-mark"></i></div>
        <div class="v153-tk-danger" id="v153TkDanger">위험! 1칸 남음</div>
        <div class="v160-tk-free" id="v160TkFree">빈칸 5</div>
        <div class="v160-tk-free warn2">빈칸 2</div>
        <div class="v160-tk-free danger">빈칸 1</div>
      </div>`,
    survival: `${hud('survival')}
      <div id="survivalHud" class="arc-hud on">
        <div id="svBoss" class="sv-boss glass"><b>보스</b><div class="bar"><i id="svBossFill"></i></div><span id="svBossTxt">0 / 0</span></div>
      </div>
      <div id="vsSlots"><div class="vs-row vs-row-w"><span class="vs-sq vs-w"><img><i class="vs-lv">3</i><b class="vs-ready">진화!</b></span><span class="vs-sq vs-w vs-empty"></span></div></div>
      <div id="vsWaveChip" class="vs-wavebar on">WAVE 2 · 박쥐 무리!</div>
      <div id="vsWaveChip" class="vs-wavebar on" data-kind="boss">보스 등장!</div>
      <div id="svBanner" class="sv-banner on"><b>웨이브 2</b><span>박쥐 무리!</span></div>
      <div id="svBanner" class="sv-banner on fever"><b>FEVER RUSH!</b><span>10초</span></div>
      <div id="svBanner" class="sv-banner on final"><b>최종 보스!</b><span>각오하세요</span></div>
      <div id="svEvoBanner" class="sv-evobanner on"><b>진화 완성!</b><span>성검</span></div>
      <div id="svDraft" class="sv-draft on">
        <div class="svd-head"><b>LEVEL UP!</b><span>카드를 골라 빌드를 완성하세요</span><i class="vs-draft-lv">Lv.4</i></div>
        <div id="svDraftEvo" class="svd-evo"><div class="svf-head"><span>진화 조합식</span><em>무기 Lv.3 + 짝꿍 Lv.2</em><button type="button" class="svf-more"><svg class="svf-chev"></svg></button></div>
          <div class="svf-grid"><button type="button" class="svf-chip own"><img><i>+</i><img></button><button type="button" class="svf-chip ready"><img><i>=</i><img></button></div>
          <div class="svf-detail"><div class="svf-row hot"><span class="svf-icons"><img></span><span><b>성검 <em>Lv.3</em></b><small>공격력 +40%</small><i>필요</i></span><span class="svf-ol on">보유</span></div>
          <div class="svf-row is-evo"><span><b>진화</b></span><span class="svf-ol evo">진화</span><span class="svf-ready">진화 가능</span></div></div>
        </div>
        <div id="svDraftCards" class="sv-draft-cards">
          <button type="button" class="sv-card k-wup"><span class="svc-ico"><img></span><b>연사 강화</b><span>공격 속도 +15%</span><em>무기</em><i class="vs-lvb">Lv.2</i></button>
          <button type="button" class="sv-card k-wnew"><span class="svc-ico"><img></span><b>번개 창</b><span>새 무기!</span><em>무기</em></button>
          <button type="button" class="sv-card k-pup"><span class="svc-ico"><img></span><i class="sv-pair">진화 짝꿍!</i><b>마력</b><span>공격력 +10%</span><em>패시브</em><i class="vs-lvb" data-kind="passive">Lv.1</i></button>
          <button type="button" class="sv-card k-evo"><span class="svc-ico"><img></span><b>성검</b><span>진화!</span><em>진화!</em><span class="vs-lvb" data-kind="evo">진화</span></button>
        </div>
        <div class="svd-more on">아래로 스크롤 · 카드 더보기</div>
      </div>
      <div id="svChest" class="sv-chest on" data-count="5">
        <b class="svc-title">보물 상자!</b><span class="vs-chest-mult">×5</span>
        <div id="svChestReels" class="sv-reels"><span class="reel">코인</span><span class="reel won"><span class="reel-lb">공격 +25%</span><img class="reel-ic"></span></div>
        <div id="svChestResult" class="sv-chest-result reveal"><div class="sv-reveal"><i class="sv-goldburst"></i></div>
          <span class="sv-evolved">EVOLVED!</span><span class="sv-jackpot hot">보상 획득!</span>
          <div class="sv-rw-row"><span class="sv-rw pop"><i class="sv-rw-halo"></i><img class="sv-boost-ic"><b>공격력</b><em>+25%</em><small>12초</small></span></div>
        </div>
        <button type="button" id="svChestSpin" class="cp-btn big">돌리기!</button>
      </div>
      <div id="svOffer" class="sv-offer on">
        <div class="svo-card">
          <div class="res-emblem"><i class="res-halo"></i><span class="ico"><svg></svg></span></div>
          <h3>3분 종료 30초 전!</h3><p>지금 빌드 그대로 이어가거나, 정산하고 나갈 수 있어요.</p>
          <div class="svo-btns">
            <button type="button" class="cp-btn big" data-sv-offer="settle">정산하고 나가기</button>
            <button type="button" class="cp-btn big" data-sv-offer="regular">10분 정규 이어가기</button>
            <button type="button" class="cp-btn big" data-sv-offer="infinite">무한 모드 이어가기</button>
          </div>
        </div>
      </div>`
  };

  const host = doc.createElement('div');
  host.innerHTML = GAMES.map((g) => `<div id="arcadePlay" class="v59 show" data-game="${g}">${blocks[g]}${drawer}</div>`).join('') + `
  <!-- 공통 일시정지 모달 (body 직속 · JS 생성 구조 그대로) -->
  <dialog id="arcadePause" class="v59m" aria-labelledby="pauseTitle">
    <small>팡팡 러시!</small><h2 id="pauseTitle">일시정지</h2><p>좌우로 움직여 파란 게이트를 통과하세요.</p>
    <div id="v59mBody" class="v59m-body">
      <div class="v59m-stats"><div class="v59m-stat"><em>진행</em><b>42%</b></div></div>
      <div class="v59m-sec-t"><span>보유 무기</span><em>게이트로 교체</em></div>
      <div class="v59m-grid"><div class="v59m-item"><img><b>쌍검</b><i>전용 무기</i></div></div>
      <div class="v59m-row"><span class="v59m-row-lb"><b>성장</b><em>Lv.1 · 성장 +10%</em></span><span class="v59m-mini"><i style="width:40%"></i></span><button type="button" class="v59m-buy can" data-v59m="buy" data-k="growth"><img>10</button></div>
      <span class="v59m-tag">질풍 3.0s</span>
      <div class="v59m-empty">진화 가능한 무기를 먼저 얻으세요</div>
      <div class="v59m-note">좌우 드래그로 분대를 움직이세요.</div>
      <div class="v59m-acts"><button type="button" class="v59m-act retry" data-v59m="retry"><img><span>다시 도전</span></button><button type="button" class="v59m-act mute on" data-v59m="mute"><img><span>소리 켜기</span></button></div>
    </div>
    <button type="button" autofocus class="v59m-go">계속하기</button><button type="button" class="leave v59m-leave">이번 판 종료하기</button>
  </dialog>
  <!-- 결과/보상 카드 (AUI.showResult 구조 그대로) -->
  <div id="arcadeResult" class="show" aria-hidden="false">
    <div role="dialog" aria-labelledby="arcadeOutcome" class="res-card win rush">
      <div class="res-emblem" id="resEmblem"><i class="res-halo"></i><img class="res-emblem-img" src="t.webp"></div>
      <span class="res-kicker">팡팡 러시! · STAGE 3 · <em>핫타임 ×2</em></span>
      <h3 id="arcadeOutcome" class="res-title">완벽 클리어!</h3>
      <div class="res-stars"><i class="st on"><svg></svg></i><i class="st"><svg></svg></i></div>
      <div class="res-score">점수 <strong>12,300</strong></div>
      <div class="res-record">신기록! 최고 점수 12,300</div>
      <div class="res-chips"><span class="chip coin rush-hot"><img class="chip-ic-img v101-chip-ico">+120</span><span class="chip rush-od">OVERDRIVE</span><span class="chip xp">마스터 +50 XP</span></div>
      <div class="res-bonus-line">보너스 상세</div>
      <div class="res-pet"><img><b>여우</b><small>새 친구 합류!</small></div>
      <div class="res-grants"><span class="grant-chip">코인 +50</span></div>
      <div class="res-master-up"><img class="res-master-ic">오락실 마스터 Lv.3 달성!</div>
      <div class="res-btns"><button type="button" class="v9-btn" data-res-again="1">한 번 더</button><button type="button" class="v9-btn solid alt" data-res-next="1"><span>다음 단계</span></button><button type="button" class="v9-btn" data-res-hub="1">오락실로</button><button type="button" class="v9-btn" data-res-home="1">광장으로</button></div>
    </div>
    <div role="dialog" class="res-card win survival">
      <h3 class="res-title">클리어!</h3>
      <div class="res-stars"><i class="st on"><svg><path d="M0 0"></path></svg></i><i class="st"><svg><path d="M0 0"></path></svg></i></div>
      <div id="resSvPanel" class="svu-panel res">
        <div class="svu-row"><span class="svu-gold"><img>생존 골드 <b>320</b></span><button type="button" class="svu-shop-btn">강화 상점</button></div>
        <div class="svu-chips"><span class="svu-chip on"><img class="svu-ic"><b>공격</b><em>Lv.2</em></span><span class="svu-chip"><img class="svu-ic"><b>체력</b><em>Lv.0</em></span></div>
        <div class="svu-next can">지금 살 수 있어요 · 공격 Lv.3 (80골드)</div>
      </div>
    </div>
  </div>
  <!-- 첫 방문 1줄 팁 (petland-onboarding.js #cplFtueTip) -->
  <div id="cplFtueTip" class="cplftue-tip on"><span class="cplftue-tip-tag">TIP</span><span class="cplftue-tip-txt">좌우 스와이프 · 통/게이트 쏘기</span></div>
  `;
  doc.body.appendChild(host);

  const sels = [];
  for (const head of extractSelectors(CSS)) for (const s of splitSel(head)) sels.push(s);
  const uniq = [...new Set(sels)];
  const misses = [];
  for (let s of uniq) {
    if (s === PREFIX) { if (!doc.querySelector(PREFIX)) misses.push(s); continue; }
    let q = s;
    q = q.replace(/::(before|after|placeholder|backdrop)\b/g, '').replace(/::?-webkit-scrollbar(-thumb|-track)?\b/g, '');
    q = q.replace(/:(active|focus-visible|hover)\b/g, '');
    let n = 0;
    try { n = doc.querySelectorAll(q).length; }
    catch (e) { misses.push(s + ' [parse:' + e.message.slice(0, 50) + ']'); continue; }
    if (n === 0) misses.push(s);
  }
  ok('모든 셀렉터 jsdom 실제 매칭 — 0-hit 셀렉터 0 (' + uniq.length + '개)', misses.length === 0, misses.slice(0, 6));
  ok('jsdom 매칭 — 4게임 #v59Hud 칩 모두 히트', doc.querySelectorAll('#v59Hud .v59-chip').length === 8);
  dom.window.close();
}

/* ================================================================ C) 커버리지 */
console.log('\n=== [C] 커버리지 — 4게임 인게임 HUD · 일시정지 · 결과/보상 · 드로어 · 첫 팁 ===');
{
  /* 공통 셸 */
  for (const sel of ['#v59Hud', '.v59-bar', '.v59-lv', '.v59-chip', '.v59-center', '.v59-back', '.v59-more', '.v59-fever', '.v59-hp', '#v59InfoDrawer', '#arcadePause#arcadePause.v59m', '#arcadeResult#arcadeResult']) {
    ok('공통 셸 커버리지 ' + sel, CSS.includes(sel));
  }
  ok('4게임 스코프 :is([data-game="rush"],[data-game="match3"],[data-game="tileking"],[data-game="survival"]) — 아쿠아 제외',
    CSS.includes(':is([data-game="rush"],[data-game="match3"],[data-game="tileking"],[data-game="survival"])'));
  ok('일시정지 — 다크 슬레이트 시트 + 골드 inset 림 + 골드 CTA + 블러 0 ::backdrop',
    CSS.includes('#arcadePause#arcadePause.v59m {') && CSS.includes('inset 0 0 0 1px var(--v172m-rim)') && CSS.includes('#arcadePause#arcadePause.v59m > button.v59m-go') && CSS.includes('#arcadePause#arcadePause.v59m::backdrop'));
  ok('드로어 — 시트 · 헤드 골드 구분선 · 12px 패딩 · 골드 CTA 계속하기',
    CSS.includes('.v59-info-sheet {') && CSS.includes('border-bottom: 1px solid rgba(232, 199, 122, .22) !important') && CSS.includes('padding-top: 12px !important') && CSS.includes('.v59-info-resume {'));
  ok('결과 카드 잔여 크림/틸 보강 — 엠블럼 · kicker · 별 · svu 패널 · 골드 alt 버튼',
    CSS.includes('.res-card:not(.aqua) .res-emblem {') && CSS.includes('.res-card:not(.aqua) .res-kicker {') && CSS.includes('.res-card:not(.aqua) .res-stars .st {') && CSS.includes('.svu-panel :is(.svu-chip, .svu-item) {') && CSS.includes('.res-card:not(.aqua) .res-btns .v9-btn.alt {'));

  /* 팡팡 러시! */
  for (const sel of ['#rushBoss#rushBoss', '.rush-hint.warning', '#rushComboBadge#rushComboBadge.v96-rushcombo', '#rushWpnChip#rushWpnChip', '.r143-stars', '#rushEvoBanner#rushEvoBanner', '#rushSideBadge#rushSideBadge', '#rushWaveBadge#rushWaveBadge', '#rushBonusGauge#rushBonusGauge', '#lwProg#lwProg', '.lw-prog-fill', '.lw-newbest', '#lwBossBar#lwBossBar', '.lw-boss-fill', '#lwFx#lwFx', '.lw-pop.victory']) {
    ok('팡팡 러시! 커버리지 ' + sel, CSS.includes(sel));
  }
  /* 스위트 팡팡! */
  for (const sel of ['#v153M3Ribbon#v153M3Ribbon', '#153M3Stars'.replace('#1', '#v1'), '.v153-m3-star-track', '#m3Hint.m3-hint', '#m3HintBtn', '#m3HelpBtn', '#v153M3Dock#v153M3Dock', '.v153-m3-booster', '.v153-m3-bs-count', '.v153-m3-combo']) {
    ok('스위트 팡팡! 커버리지 ' + sel, CSS.includes(sel));
  }
  /* 타일 트리오! */
  for (const sel of ['#v160TkTop#v160TkTop', '.v160-tk-fever.on', '.v160-tk-warn.warn2', '.v160-tk-free', '.v153-tk-hint-mark', '.v96-tkbtn.v96-tkbtn', '.tk-footline', '.v96-foot.tight .tk-footline > b', '#tileHud#tileHud#tileHud .v96-stage']) {
    ok('타일 트리오! 커버리지 ' + sel, CSS.includes(sel));
  }
  /* 몬스터 웨이브! */
  for (const sel of ['#vsSlots#vsSlots', '.vs-sq.vs-empty', '#vsWaveChip#vsWaveChip.vs-wavebar', '#svBanner#svBanner', '#svEvoBanner#svEvoBanner', '#svDraft#svDraft#svDraft.sv-draft.on', '#svDraftEvo#svDraftEvo', '.svf-chip.ready', '#svDraftCards#svDraftCards', '.sv-card.k-evo', '.vs-lvb[data-kind="passive"]', '.svd-more', '#svChest#svChest.sv-chest.on', '.sv-reels .reel.won', '.sv-rw.pop', '#svChestSpin#svChestSpin.cp-btn.big', '#svOffer#svOffer', '.svo-card', '[data-sv-offer="regular"]']) {
    ok('몬스터 웨이브! 커버리지 ' + sel, CSS.includes(sel));
  }
  /* 첫 팁 */
  ok('첫 방문 1줄 팁 — #cplFtueTip 다크 슬레이트 + 골드 TIP 태그', CSS.includes('#cplFtueTip#cplFtueTip {') && CSS.includes('.cplftue-tip-tag {'));
}

/* ================================================================ D) 실기기 44607 — 타일 트리오! 보드 뒤 크림 매트 제거 */
console.log('\n=== [D] 실기기 44607 — 타일 트리오! .v96-stage 매트 제거 + 상단 캡슐 ===');
{
  const stage = CSS_RAW.slice(CSS_RAW.indexOf('#tileHud#tileHud#tileHud .v96-stage'), CSS_RAW.indexOf('#tileHud#tileHud#tileHud .v96-stage') + 700);
  ok('44607-1 .v96-stage — background transparent · background-image none · border 0 · box-shadow none · border-radius 0',
    /\.v96-stage\s*\{[\s\S]*?background:\s*transparent !important;[\s\S]*?background-image:\s*none !important;[\s\S]*?border:\s*0 !important;[\s\S]*?border-radius:\s*0 !important;[\s\S]*?box-shadow:\s*none !important;/.test(stage));
  ok('44607-2 .v96-stage 가 [data-game="tileking"] 스코프 + 9-id 특이도(v153 크림 매트를 이김)',
    CSS.includes('#arcadePlay#arcadePlay#arcadePlay[data-game="tileking"] #tileHud#tileHud#tileHud .v96-stage {'));
  ok('44607-3 상단 캡슐 — Lv/칩/타이머/FEVER/경고 전부 다크 슬레이트(rgba(12, 20, 30) 또는 var(--v172m-chip)) + 골드 림',
    CSS.includes('--v172m-chip: rgba(12, 20, 30, .68)') &&
    CSS.includes('#v59Hud#v59Hud[data-game="tileking"] #v160TkTop#v160TkTop .v160-tk-fever {') &&
    CSS.includes('#v59Hud#v59Hud[data-game="tileking"] #v160TkTop#v160TkTop .v160-tk-warn {'));
  ok('44607-4 하단 도구 5종 — 웜 화이트 → 다크 글라스 + 골드 림(gold CTA 카운트 배지)',
    CSS.includes('#tileHud#tileHud#tileHud#tileHud .v96-tkbtn.v96-tkbtn {') && CSS.includes('inset 0 0 0 1px var(--v172m-rim), var(--v172m-hudsh) !important'));
}

/* ================================================================ E) 유지 계약 */
console.log('\n=== [E] 유지 계약 ===');
{
  ok('아쿠아([data-game="aqua"]) 타깃 0 — [data-game="aqua"] · #aqua · .res-card.aqua 타깃 0 (:not(.aqua) 제외만)', CSS.indexOf('[data-game="aqua"]') < 0 && !/#aqua/i.test(CSS) && CSS.replace(/:not\(\.aqua\)/g, '').indexOf('aqua') < 0);
  ok('#m3HelpSheet 타깃 0 — 도움말 시트는 cream-sweep 담당 (버튼 #m3HelpBtn 만 담당)', CSS.indexOf('m3HelpSheet') < 0);
  ok('cream-sweep 담당 타깃 0 — #arenaLadder · #dungeonUI · #dgMapPanel · LAST WAR 영구 강화 보드(.lw-board/.lw-buy/.lw-card) 무접촉',
    ['arenaLadder', 'dungeonUI', 'dgMapPanel', '.lw-board', '.lw-buy', '.lw-card', '.lw-res-'].every((s) => CSS.indexOf(s) < 0));
  ok('v171-aqua-root z-index 사다리 무접촉 — 이 파일에 z-index 선언 0 · --z- 변수 0', !/z-index\s*:/i.test(CSS) && !/--z-/.test(CSS));
  const _V170M = read('style-v170-genshin-modals.css');
  ok('기존 v169/v170/v171 CSS 무수정 — v172 문자열 0 (style-v170-genshin-modals.css 는 병렬 6 8-B 절 append 전까지 0 · 캐시버스터 ?v=184 제외)', ['style-v169-genshin-hud.css', 'style-v170-aqua-modals.css', 'style-v171-field-modals.css', 'style-v171-aqua-root.css', 'style-v153-match-tile-skins.css', 'style-v153-vs-classic.css'].every((f) => !/v172/.test(read(f).replace(/\?v=184/g, ''))) && !/v172/.test(_V170M.split('8-B) v172 병렬 6')[0]));
  const CORE = read('js/petland-v96-core.js');
  ok('SAVE_KEY · SAVE_VERSION 불변', /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(CORE) && /D\.SAVE_VERSION\s*=\s*37\s*;/.test(CORE));
  ok('index.html 캐시버스터 ?v=184 유지 · 스크립트/링크 추가는 style-v172-minigame-ui.css 1줄뿐',
    (HTML.match(/\?v=184/g) || []).length >= 150 && (HTML.match(/style-v172-minigame-ui\.css/g) || []).length === 1);
}

console.log('\n==================================================');
console.log('v172-minigame-ui  PASS ' + PASS + '  FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:\n - ' + FAILS.join('\n - ')); process.exit(1); }
console.log('RESULT: PASS (exit 0)');
