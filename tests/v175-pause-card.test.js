/* 🃏 v175 병렬 6 — 위키형 상세 정보 창(#v59InfoDrawer) → 상용 모바일 게임형 컴팩트 게임 카드 리디자인 검증
   실행: node tests/v175-pause-card.test.js   (순수 Node + jsdom · Chromium/스크린샷 0 · 결정적)

   [A] 정적 — 문법(node --check) · 신규 3파일 · index.html 링크/스크립트 1줄씩(?v=179 최후미) · 기존 파일 무접촉
       · CSS: 중괄호 균형 · blur( 0 · backdrop-filter 전부 none · 전 셀렉터 접두사 · 78dvh · 내부 스크롤 · padding-bottom
       · 원신 다크 슬레이트 + 골드 림/CTA · 오션 가격 #fde68a · 신규 클래스 실재 · url()/@import 0
   [B] jsdom 동작 — 가짜 V59(원본 petland-arcade-ui.js fillInfo 마크업 재현)에 모듈 설치 후 5종 미니게임 검증
       · 러시: 헤더 '팡팡 러시! · STAGE 3' · 수치 진행/처치/분대 · 낡은 단검 아이콘 rogue_w0.png(orb 오매칭 0)
         · 위키 문단 3종 기본 숨김 · ? 토글 · 계속하기/다시 도전/나가기 핸들러
       · 웨이브: 시간/처치/레벨 · 무기·패시브 타일 유지 · 진화 조합은 도움말로 · 노트 0(본문)
       · 아쿠아: 레벨/크기/랭킹 · 성장 강화 3행 + 구매 버튼(buyStat 연결 · 도움말 열어 둔 채 구매 유지) · 바다 정보 숨김 · '정산하고 나가기'
       · 스위트: 점수/이동/목표 · 목표 간식 행 유지 · 특수 간식 규칙 숨김
       · 타일: 남은 타일/콤보/시간 · 도구 4종 유지 · 스테이지 규칙 숨김
       · 공통: 재열기 시 도움말 접힘 · 상태 없음 폴백(원본 수치 3칸 · 제목 STAGE 파싱) · 중복 로드 가드
*/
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

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 500)); }
}
function section(t) { console.log('\n=== ' + t); }

const MOD_PATH = 'js/petland-v175-pause-card.js';
const CSS_PATH = 'style-v175-pause-card.css';
const TEST_PATH = 'tests/v175-pause-card.test.js';
const MOD = read(MOD_PATH);
const CSS_RAW = read(CSS_PATH);
const CSS = CSS_RAW.replace(/\/\*[\s\S]*?\*\//g, '');
const HTML = read('index.html');
const BASE = '47a4ab1';
const BR_TIP = 'f37873d'; /* v176 통합: 이 브랜치 자체 커밋(f37873d)의 변경 범위만 검사 — 타 브랜치 머지·캐시버스터 승격(?v=179)은 제외 */
const PREFIX = 'html body:not(#v170ga):not(#v170gb):not(#v170gc) #arcadePlay#arcadePlay#arcadePlay #v59InfoDrawer#v59InfoDrawer#v59InfoDrawer';

/* ================================================================ [A] 정적 검증 */
section('[A] 문법 · 신규 3파일 · index.html · 기존 파일 무접촉');
{
  let syn = true, err = '';
  for (const f of [MOD_PATH, TEST_PATH]) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err += f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check — 모듈 + 테스트 통과', syn, err);
  ok('신규 독립 3파일 존재 — js · style · tests', fs.existsSync(P(MOD_PATH)) && fs.existsSync(P(CSS_PATH)) && fs.existsSync(P(TEST_PATH)));
  ok('모듈 크기 — js ' + MOD.split('\n').length + '줄(' + MOD.length + '자) · css ' + CSS_RAW.split('\n').length + '줄(' + CSS_RAW.length + '자)', MOD.length > 12000 && CSS_RAW.length > 12000);

  ok('index.html — style-v175-pause-card.css?v=179 정확히 1줄 · id="v175-pc-css" · </head> 직전(v173-quest-tame 뒤)',
    (HTML.match(/style-v175-pause-card\.css\?v=179/g) || []).length === 1 &&
    /<link rel="stylesheet" id="v175-pc-css" href="style-v175-pause-card\.css\?v=179">/.test(HTML) &&
    HTML.indexOf('style-v173-quest-tame.css?v=179') < HTML.indexOf('style-v175-pause-card.css?v=179') &&
    HTML.indexOf('style-v175-pause-card.css?v=179') < HTML.indexOf('</head>'));
  ok('index.html — js/petland-v175-pause-card.js?v=179 정확히 1줄 · 최후미(v174-zones-ruins 뒤 · </body> 직전)',
    (HTML.match(/petland-v175-pause-card\.js\?v=179/g) || []).length === 1 &&
    HTML.indexOf('js/petland-v174-zones-ruins.js?v=179') < HTML.indexOf('js/petland-v175-pause-card.js?v=179') &&
    HTML.indexOf('js/petland-v175-pause-card.js?v=179') < HTML.indexOf('</body>'));
  ok('기존 JS/CSS 무접촉 — ' + BASE + ' 대비 변경 파일은 index.html(+2/-0) + 신규 3파일뿐', (() => {
    let out = '';
    try { out = execFileSync('git', ['diff', '--name-only', BASE + '..' + BR_TIP], { cwd: ROOT, stdio: 'pipe' }).toString(); } catch (e) { return false; }
    const changed = out.trim().split('\n').filter(Boolean);
    let d = '';
    try { d = execFileSync('git', ['diff', BASE + '..' + BR_TIP, '--', 'index.html'], { cwd: ROOT, stdio: 'pipe' }).toString(); } catch (e) { return false; }
    const plus = d.split('\n').filter(l => /^\+[^+]/.test(l)).length;
    const minus = d.split('\n').filter(l => /^-[^-]/.test(l)).length;
    const wantAdded = ['js/petland-v175-pause-card.js', 'style-v175-pause-card.css', 'tests/v175-pause-card.test.js'];
    const allowed = new Set(['index.html'].concat(wantAdded));
    const extra = changed.filter(f => !allowed.has(f));
    return extra.length === 0 && changed.indexOf('index.html') >= 0 && plus === 2 && minus === 0 && wantAdded.every(f => fs.existsSync(P(f)));
  })());
  ok('모듈은 세이브 키 무접촉 — cube-pet-land · SAVE_KEY · SAVE_VERSION 변경 0', !/cube-pet-land/.test(MOD) && !/D\.SAVE_KEY\s*=/.test(MOD) && !/D\.SAVE_VERSION\s*=/.test(MOD));
  ok('2D 링/캔버스 0 — RingGeometry · getContext(2d) 없음', !/RingGeometry|getContext\(['"]2d['"]\)/.test(MOD));
}

section('[A-2] CSS 정적 — 원신 다크 슬레이트 + 얇은 골드 림 · blur 0 · 접두사 · 78dvh · 내부 스크롤');
{
  const ob = (CSS.match(/\{/g) || []).length, cb = (CSS.match(/\}/g) || []).length;
  ok('CSS 존재 · 중괄호 균형 (60쌍 이상)', ob === cb && ob >= 60, { ob, cb });
  ok('blur( 리터럴 0건 (주석 포함)', (CSS_RAW.match(/blur\(/g) || []).length === 0);
  const bf = [...CSS.matchAll(/(-webkit-)?backdrop-filter\s*:\s*([^;}]+)/g)].map(m => m[2].trim());
  ok('backdrop-filter 전부 none !important (' + bf.length + '개)', bf.length >= 5 && bf.every(v => /^none\s*!\s*important$/.test(v)), bf.filter(v => !/^none\s*!\s*important$/.test(v)));
  ok('외부 요청 0 — @import 0 · url( 0', !/@import/i.test(CSS) && !/url\(/i.test(CSS));

  const noKf = CSS.replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  const heads = [];
  const re = /([^{}]+)\{/g; let m;
  while ((m = re.exec(noKf))) {
    const h = m[1].trim().replace(/^[\s;]+/, '');
    if (!h || h.startsWith('@')) continue;
    heads.push(h.replace(/\s+/g, ' '));
  }
  function splitSel(head) {
    const parts = []; let depth = 0, cur = '';
    for (const ch of head) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && depth === 0) { parts.push(cur.trim()); cur = ''; } else cur += ch; }
    if (cur.trim()) parts.push(cur.trim());
    return parts.filter(Boolean);
  }
  const bad = heads.filter(h => splitSel(h).some(s => s.indexOf(PREFIX) !== 0));
  ok('모든 규칙 셀렉터가 ' + PREFIX + ' 접두사 (' + heads.length + '개 · 기존 v172(7 id)보다 높은 9 id 우선순위)', heads.length >= 60 && bad.length === 0, bad.slice(0, 2));

  ok('원신 다크 슬레이트 · 얇은 골드 림 · 크림/골드 토큰',
    CSS.includes('rgba(16, 24, 38, .97)') && CSS.includes('rgba(232, 199, 122, .44)') && CSS.includes('rgba(232, 199, 122, .24)') &&
    CSS.includes('#F5ECD6') && CSS.includes('#FFE27A') && CSS.includes('#B9C5D6'));
  ok('골드 CTA 그라디언트 #FFE58C → #F3C65B → #D9A23C + 다크 잉크 #231A08',
    CSS.includes('linear-gradient(180deg, #FFE58C 0%, #F3C65B 52%, #D9A23C 100%)') && CSS.includes('#231A08'));
  ok('화면 중앙 컴팩트 카드 — align-items: center · width ≤ 344px', /\.v59-info-sheet\s*\{[^}]*width:\s*min\(86vw,\s*344px\)\s*!important/.test(CSS) && /align-items:\s*center\s*!important/.test(CSS));
  ok('max-height: 78dvh !important + 카드 내부 overflow-y: auto', /max-height:\s*78dvh\s*!important/.test(CSS) && /\.v59-info-body\s*\{[^}]*overflow-y:\s*auto\s*!important/.test(CSS));
  ok('내부 스크롤 padding-bottom 24px · scroll-padding-bottom 24px (계속하기 위 반쪽 잘림 0)' , /\.v59-info-body\s*\{[^}]*padding:\s*6px 12px 24px 12px\s*!important/.test(CSS) && /scroll-padding-bottom:\s*24px\s*!important/.test(CSS));
  ok('오션 먹방! 강화 가격 숫자 고대비 #fde68a — .v59m-buy · .can · :disabled 전부', (CSS.match(/#fde68a\s*!important/g) || []).length >= 3 && /\.v59m-buy\.can\s*\{[^}]*color:\s*#fde68a\s*!important/.test(CSS));
  ok('도움말 패널 기본 숨김 규칙 — .v175pc-help[hidden] { display: none !important }', /\.v175pc-help\[hidden\]\s*\{\s*display:\s*none\s*!important;/.test(CSS));
  ok('? 도움말 버튼 · 닫기 X · 하단 2차 버튼(다시 도전/나가기) 스타일 존재',
    CSS.includes('.v175pc-help-btn') && CSS.includes('.v175pc-subacts') && CSS.includes('.v175pc-btn'));

  /* 신규 클래스 실재성 — CSS 가 참조하는 v175pc-* 클래스가 전부 모듈 JS 마크업에 존재 */
  const cls = [...new Set((CSS.match(/\.(v175pc-[a-z0-9-]+)/g) || []).map(s => s.slice(1)))];
  const missing = cls.filter(c => MOD.indexOf(c) < 0);
  ok('CSS 참조 v175pc-* 클래스 ' + cls.length + '종 전부 모듈 마크업에 존재', cls.length >= 8 && missing.length === 0, missing);
}

/* ================================================================ [B] jsdom 동작 검증 */
section('[B] jsdom — 가짜 V59 에 모듈 설치 후 5종 미니게임 컴팩트 카드 검증');

function statsHtml(cells) {
  return '<div class="v59m-stats">' + cells.map(c => '<div class="v59m-stat"><em>' + c[0] + '</em><b>' + c[1] + '</b></div>').join('') + '</div>';
}
const TIP = (t) => '<div class="v59m-sec-t"><span>플레이 팁</span><em></em></div><div class="v59m-note">' + t + '</div>';
const GOAL = (t) => '<div class="v59m-sec-t"><span>스테이지 목표</span><em></em></div><div class="v59m-note goal">' + t + '</div>';
const ITEM = (src, name, lv, cls) => '<div class="v59m-item' + (cls ? ' ' + cls : '') + '"><img src="' + src + '" alt="" draggable="false"><b>' + name + '</b><i>' + lv + '</i></div>';
const BUY = (k, cost, can) => '<button type="button" class="v59m-buy' + (can ? ' can' : '') + '" data-v59m="buy" data-k="' + k + '"' + (can ? '' : ' disabled') + '><img src="assets/artpack/boosters-a/bonus_coins.webp?v=179" alt="" draggable="false">' + cost + '</button>';

const WIKI = {
  rush: {
    kicker: '팡팡 러시! · 상세 정보', title: '속삭임 숲 · STAGE 3',
    body: statsHtml([['진행', '4%'], ['처치', '0'], ['점수', '0'], ['분대', '×2 (최고 ×2)'], ['보스', '대기 중'], ['스테이지', '3']]) +
      GOAL('파란 게이트를 통과해 진행도를 100% 채우고 보스를 격파하세요.') +
      '<div class="v59m-sec">' +
        '<div class="v59m-sec-t"><span>보유 무기</span><em>게이트로 교체</em></div>' +
        '<div class="v59m-grid">' + ITEM('assets/artpack/survival-aqua/orb.webp?v=179', '낡은 단검', '전용 무기') + '</div>' +
        '<div class="v59m-sec-t"><span>스테이지 규칙</span><em></em></div>' +
        '<div class="v59m-note">좌우 드래그로 분대를 움직여 파란 게이트(+·×)를 통과하세요. 무기 게이트로 산탄·화염·성검·쌍도끼·레이저를 얻고, 보스 돌진 예고가 뜨면 화력을 집중하세요.</div>' +
      '</div>' + TIP('좌우로 움직여 파란 게이트를 통과하세요. 보스의 돌진 예고가 보이면 보스 앞에 화력을 모으세요.')
  },
  survival: {
    kicker: '몬스터 웨이브! · 상세 정보', title: '속삭임 숲 · STAGE 2',
    body: statsHtml([['생명', '80/100'], ['레벨', 'Lv.3'], ['처치', '12'], ['생존 골드', '7'], ['젬', '4'], ['경과', '01:23 / 05:00']]) +
      GOAL('제한 시간 05:00 동안 생존하고 보스를 격파해 스테이지를 클리어하세요.') +
      '<div class="v59m-sec">' +
        '<div class="v59m-sec-t"><span>보유 무기</span><em>2 / 6</em></div><div class="v59m-grid">' +
          ITEM('assets/artpack/survival-aqua/holy_slash.webp?v=179', '성스러운 베기', 'Lv.2') +
          ITEM('assets/artpack/survival-aqua/celestial_sword.webp?v=179', '천상의 대검', '★ 진화', 'evo') +
        '</div>' +
        '<div class="v59m-sec-t"><span>진화 조합</span><em>2종</em></div>' +
        '<div class="v59m-row evo done"><span class="v59m-goal-ic"><img src="assets/artpack/survival-aqua/holy_slash.webp?v=179" alt=""></span><span class="v59m-row-lb"><b>성스러운 베기 → 천상의 검기</b><em>진화 완료</em></span><span class="v59m-mini"><i style="width:100%"></i></span></div>' +
        '<div class="v59m-row evo"><span class="v59m-goal-ic"><img src="assets/artpack/survival-aqua/sword.webp?v=179" alt=""></span><span class="v59m-row-lb"><b>회전 성검 → 천상의 대검</b><em>무기 Lv.1/3 · 힘의 문장 0/2</em></span><span class="v59m-mini"><i style="width:17%"></i></span></div>' +
        '<div class="v59m-sec-t"><span>패시브</span><em>2 / 6</em></div><div class="v59m-grid">' +
          ITEM('assets/artpack/survival-aqua/power.webp?v=179', '힘의 문장', 'Lv.1', 'p') +
          ITEM('assets/artpack/survival-aqua/boots.webp?v=179', '바람의 장화', 'Lv.2', 'p') +
          '<div class="v59m-empty">아직 패시브가 없어요</div>' +
        '</div>' +
      '</div>' + TIP('드래그로 이동하고 공격은 자동으로 맡기세요. 바닥의 젬을 모으면 새 능력을 고를 수 있어요.')
  },
  aqua: {
    kicker: '오션 먹방! · 상세 정보', title: '1장 산호 바다 · Lv.1',
    body: statsHtml([['크기', '14.8cm'], ['랭킹', '2위 / 12명'], ['점수', '120'], ['콤보', '×2'], ['먹은 수', '5'], ['생존', '00:30']]) +
      GOAL('작은 물고기를 먹고 목표 레벨까지 성장하세요. 나가면 기록이 정산돼요.') +
      '<div class="v59m-sec">' +
        '<div class="v59m-sec-t"><span>성장 강화</span><em>코인 20</em></div>' +
        '<div class="v59m-row"><span class="v59m-row-lb"><b>성장</b><em>Lv.0 · 성장 +10% / Lv</em></span>' + BUY('growth', 8, true) + '</div>' +
        '<div class="v59m-row"><span class="v59m-row-lb"><b>속도</b><em>Lv.0 · 이동 +7% / Lv</em></span>' + BUY('speed', 8, true) + '</div>' +
        '<div class="v59m-row"><span class="v59m-row-lb"><b>XP 배율</b><em>Lv.0 · XP +15% / Lv</em></span>' + BUY('xpMul', 8, false) + '</div>' +
        '<div class="v59m-tags"><span class="v59m-tag">질풍 8.0s</span></div>' +
        '<div class="v59m-sec-t"><span>바다 정보</span><em>목표 Lv.30</em></div>' +
        '<div class="v59m-note">FRENZY 게이지 40% — 연속 포식 콤보로 충전! · 부스트 준비됨</div>' +
      '</div>' + TIP('작은 물고기를 먹고 성장하세요. 초록 이름=먹이 · 빨강 이름=천적! 나가면 지금까지의 기록을 정산해요.')
  },
  match3: {
    kicker: '스위트 팡팡! · 상세 정보', title: 'STAGE 4 · 베이커리',
    body: statsHtml([['점수', '1200'], ['남은 이동', '12수'], ['콤보', '×1'], ['FEVER', '30%'], ['목표 진행', '63%'], ['스테이지', '4']]) +
      GOAL('남은 이동 횟수 안에 스테이지 목표 간식을 모두 모으세요.') +
      '<div class="v59m-sec">' +
        '<div class="v59m-sec-t"><span>스테이지 목표</span><em>1 / 2 완료</em></div>' +
        '<div class="v59m-row goal done"><span class="v59m-goal-ic"><img src="assets/minigames/sweet-cookie.png?v=179" alt=""></span><span class="v59m-row-lb"><b>목표 간식 1</b><em>8 / 8</em></span><span class="v59m-mini"><i style="width:100%"></i></span></div>' +
        '<div class="v59m-row goal"><span class="v59m-goal-ic"><img src="assets/minigames/sweet-cake.png?v=179" alt=""></span><span class="v59m-row-lb"><b>목표 간식 2</b><em>1 / 4</em></span><span class="v59m-mini"><i style="width:25%"></i></span></div>' +
        '<div class="v59m-sec-t"><span>특수 간식 규칙</span><em></em></div>' +
        '<div class="v59m-note">4개 일렬 = 로켓 · L/T 모양 = 폭탄 · 5개 일렬 = 무지개 간식 · 2×2 = 프로펠러. 콤보를 쌓으면 FEVER 타임 ×2!</div>' +
      '</div>' + TIP('두 간식의 위치를 바꿔 목표를 채우세요. 특수 간식끼리 바꾸면 함께 터져요.')
  },
  tileking: {
    kicker: '타일 트리오! · 상세 정보', title: '5단계 · 자유 매치',
    body: statsHtml([['점수', '900'], ['남은 시간', '00:42'], ['남은 타일', '3'], ['트레이 빈칸', '7 / 7'], ['스테이지', '5'], ['모드', '자유 매치']]) +
      GOAL('제한 시간 안에 모든 타일을 같은 그림 3개씩 맞춰 없애세요.') +
      '<div class="v59m-sec">' +
        '<div class="v59m-sec-t"><span>보유 도구</span><em></em></div><div class="v59m-grid">' +
          ITEM('assets/ui/tileking-tools/tk-undo.webp?v=179', '되돌리기', '2개', 't') +
          ITEM('assets/ui/tileking-tools/tk-wand.webp?v=179', '마법봉', '1개', 't') +
          ITEM('assets/ui/tileking-tools/tk-shuffle.webp?v=179', '섞기', '0개', 't') +
          ITEM('assets/ui/tileking-tools/tk-raise.webp?v=179', '올리기', '1개', 't') +
        '</div>' +
        '<div class="v59m-sec-t"><span>스테이지 규칙</span><em></em></div>' +
        '<div class="v59m-note">같은 타일 3개를 나란히 모으면 팝! 트레이는 7칸이고, 빈칸이 부족하면 실패예요. 되돌리기·마법봉·섞기·올리기로 위기를 넘기세요.</div>' +
      '</div>' + TIP('트레이에 같은 타일 3개를 나란히 모으세요. 올리기로 최대 5개를 잠시 보관할 수 있어요.')
  }
};

function statesFor(id) {
  const states = {};
  if (id === 'rush') states.hud = { rush: { progress: 0.04, kills: 0, score: 0, squad: 2, bestSquad: 2, stage: 3, weapon: 'dagger', weaponName: '낡은 단검', weaponTier: 1, biomeKo: '속삭임 숲', boss: null, bossSpawned: false } };
  if (id === 'survival') states.hud = { survival: { mapName: '속삭임 숲', stage: 2, mode: 'quick', t: 83, limit: 300, kills: 12, lvl: 3, hp: 80, maxHp: 100, gold: 7, gems: 4, weapons: [], passives: {} } };
  if (id === 'aqua') states.aqua = { stage: 1, lv: 1, cm: 14.8, cmTxt: '14.8cm', rank: 2, allRanks: new Array(12).fill({}), coins: 20, statLv: { growth: 0, speed: 0, xpMul: 0 }, eggBuf: { speed: 8 }, biome: { idx: 0, name: '산호 바다', short: '산호' }, score: 120, combo: 2, eats: 5, t: 30, frenzy: { active: false, gauge: 40 }, boostT: 0, boostCd: 0, goalLv: 30 };
  if (id === 'match3') states.match3 = { stage: 4, score: 1200, moves: 12, combo: 1, fever: 30, feverT: 0, goals: [{ got: 8, need: 8 }, { got: 1, need: 4 }], over: false, busy: false };
  if (id === 'tileking') states.tile = { stage: 5, score: 900, time: 42.7, combo: 3, seq: false, items: { undo: 2, wand: 1, shuffle: 0, raise: 1 }, tray: [], tiles: [{ gone: true }, { gone: false }, { gone: false }, { gone: false }] };
  return states;
}

function makeEnv(id, opt) {
  opt = opt || {};
  const html = '<!doctype html><html><head></head><body>' +
    '<dialog id="arcadePause"><small></small><h2 id="pauseTitle"></h2><p></p><button type="button">계속하기</button><button type="button" class="leave">오락실로 나가기</button></dialog>' +
    '<div id="arcadePlay" data-game="' + id + '" class="v59 show"></div>' +
    '</body></html>';
  const dom = new JSDOM(html, { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', pretendToBeVisual: true, runScripts: 'outside-only' });
  const win = dom.window, doc = win.document;
  const calls = { open: 0, close: 0, retry: 0, buy: [], hub: 0, pauseLeave: 0 };
  const states = opt.noState ? {} : statesFor(id);
  const W = {
    arcade: { active: id, paused: false },
    arcadeHud() { return states.hud || {}; },
    aquaState() { return states.aqua || null; },
    match3Hud() { return states.match3 || null; },
    tileState() { return states.tile || null; }
  };
  const D = {
    W,
    ARCADE_GAMES: { rush: { ko: '팡팡 러시!' }, survival: { ko: '몬스터 웨이브!' }, match3: { ko: '스위트 팡팡!' }, tileking: { ko: '타일 트리오!' }, aqua: { ko: '오션 먹방!' } },
    UI: { arcade: { exitGameToHub() { calls.hub++; } } }
  };
  win.CPL = D;
  const V = {
    info: null,
    ensureInfo() {
      if (this.info) return;
      const d = doc.createElement('div');
      d.id = 'v59InfoDrawer'; d.className = 'v59-info'; d.setAttribute('aria-hidden', 'true');
      d.innerHTML = '<div class="v59-info-sheet" role="dialog" aria-modal="true" aria-labelledby="v59InfoTitle">' +
        '<div class="v59-info-head"><div class="v59-info-ttl"><small id="v59InfoKicker"></small><h3 id="v59InfoTitle"></h3></div>' +
        '<button type="button" class="v59-info-close" id="v59InfoClose" aria-label="상세 정보 닫기">chev</button></div>' +
        '<div class="v59-info-body" id="v59InfoBody"></div>' +
        '<div class="v59-info-foot"><button type="button" class="v59-info-resume" id="v59InfoResume">계속하기</button></div>' +
        '</div>';
      doc.getElementById('arcadePlay').appendChild(d);
      this.info = d;
      /* 원본 petland-arcade-ui.js 의 드로어 클릭 위임과 동일 동작 */
      d.addEventListener('click', (e) => {
        const t = e.target;
        const inSheet = !!(t.closest && t.closest('.v59-info-sheet'));
        if (!inSheet || (t.closest && (t.closest('#v59InfoClose') || t.closest('#v59InfoResume')))) { e.preventDefault(); this.closeInfo(); return; }
        const b = (t.closest && t.closest('[data-v59m]')) || null;
        if (b) { const act = b.getAttribute('data-v59m'); if (act === 'buy') { e.preventDefault(); e.stopPropagation(); this.buyStat(b.getAttribute('data-k')); } }
      });
    },
    fillInfo() {
      const fid = W.arcade.active; const f = WIKI[fid]; if (!this.info || !f) return;
      const k = this.info.querySelector('#v59InfoKicker'), h = this.info.querySelector('#v59InfoTitle'), b = this.info.querySelector('#v59InfoBody');
      if (k) k.textContent = f.kicker;
      if (h) h.textContent = f.title;
      if (b) { b.innerHTML = f.body; b.scrollTop = 0; }
    },
    openInfo() {
      const a = W.arcade;
      if (this.info && this.info.classList.contains('on')) return;
      this.ensureInfo();
      calls.open++; a.paused = true;
      this.fillInfo();
      this.info.classList.add('on'); this.info.setAttribute('aria-hidden', 'false');
    },
    closeInfo() {
      if (!this.info || !this.info.classList.contains('on')) return;
      calls.close++;
      this.info.classList.remove('on'); this.info.setAttribute('aria-hidden', 'true');
      if (W.arcade.paused) W.arcade.paused = false;
    },
    retry() {
      calls.retry++;
      if (this.info) { this.info.classList.remove('on'); this.info.setAttribute('aria-hidden', 'true'); }
      W.arcade.paused = false;
    },
    buyStat(k) { calls.buy.push(k); this.fillInfo(); }
  };
  D.V59 = V;
  const leaveBtn = doc.querySelector('#arcadePause .leave');
  leaveBtn.addEventListener('click', () => { calls.pauseLeave++; });
  win.eval(MOD);
  return { dom, win, doc, D, W, V, calls };
}
function click(win, el) { el.dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true })); }
function notesVisible(doc) {
  const body = doc.querySelector('#v59InfoBody');
  if (!body) return 99;
  const help = doc.querySelector('#v175pcHelp');
  return [...body.querySelectorAll('.v59m-note')].filter(n => !(help && help.contains(n))).length;
}

/* ---------- 1) 팡팡 러시! ---------- */
{
  section('[B-1] 팡팡 러시! — STAGE 3 · 진행/처치/분대 · 낡은 단검 아이콘 교정 · 위키 숨김 · ? 토글 · 3버튼');
  const env = makeEnv('rush'); const { win, doc, D, V, calls } = env;
  D.V59.openInfo();
  const drawer = doc.getElementById('v59InfoDrawer');
  ok('드로어 열림 · 모듈 설치됨(V175PauseCard.__installed)', drawer && drawer.classList.contains('on') && D.V175PauseCard && D.V175PauseCard.__installed === true);
  const head = drawer.querySelector('.v59-info-head');
  const h3 = head.querySelector('h3'), small = head.querySelector('small');
  ok('헤더 1줄 — 게임명 · STAGE N = "팡팡 러시! · STAGE 3"', h3.textContent === '팡팡 러시! · STAGE 3', h3.textContent);
  ok('헤더 부제 small = "속삭임 숲" · ? 버튼 → 닫기 X 순서', small.textContent === '속삭임 숲' && head.children.length === 3 &&
    head.children[1].classList.contains('v175pc-help-btn') && head.children[2].id === 'v59InfoClose' && head.children[2].querySelector('svg path') !== null);
  const stats = [...drawer.querySelectorAll('.v175pc-stats .v175pc-stat')].map(c => [c.querySelector('em').textContent, c.querySelector('b').textContent]);
  ok('핵심 수치 딱 1줄 3칸 — 진행 4% · 처치 0 · 분대 ×2', JSON.stringify(stats) === JSON.stringify([['진행', '4%'], ['처치', '0'], ['분대', '×2']]), stats);
  ok('원본 6칸 표(.v59m-stats)는 제거됨', drawer.querySelectorAll('.v59m-stats').length === 0);

  const wImg = drawer.querySelector('#v59InfoBody .v59m-item img');
  const wName = drawer.querySelector('#v59InfoBody .v59m-item b');
  ok('낡은 단검 아이콘 1:1 교정 — rogue_w0.png (파란 구슬 orb.webp 0)', wImg && wImg.getAttribute('src') === 'assets/icons/weapons3d/128/rogue_w0.png?v=179' && (drawer.innerHTML.indexOf('orb.webp') < 0), wImg && wImg.getAttribute('src'));
  ok('낡은 단검 이름 유지 · Lv.1 표기', wName && wName.textContent === '낡은 단검' && drawer.querySelector('#v59InfoBody .v59m-item i').textContent === 'Lv.1');

  const help = drawer.querySelector('#v175pcHelp');
  ok('위키 문단 기본 숨김 — 도움말 패널 hidden · 본문에 노트 0', !!help && help.hidden === true && help.hasAttribute('hidden') && notesVisible(doc) === 0);
  const helpTxt = help ? help.textContent : '';
  ok('도움말에 스테이지 목표 · 스테이지 규칙 · 플레이 팁 3종 전부 보관', help && help.querySelectorAll('.v175pc-help-sec').length === 3 &&
    helpTxt.indexOf('스테이지 목표') >= 0 && helpTxt.indexOf('스테이지 규칙') >= 0 && helpTxt.indexOf('플레이 팁') >= 0 &&
    helpTxt.indexOf('보스를 격파하세요') >= 0 && helpTxt.indexOf('좌우 드래그로 분대를') >= 0 && helpTxt.indexOf('보스의 돌진 예고') >= 0 && help.querySelectorAll('.v59m-note').length === 3);
  ok('도움말 기본 aria-expanded="false"', drawer.querySelector('[data-v175pc="help"]').getAttribute('aria-expanded') === 'false');

  const helpBtn = drawer.querySelector('[data-v175pc="help"]');
  click(win, helpBtn);
  ok('? 클릭 → 도움말 펼침(hidden 해제 · aria-expanded true)', help.hidden === false && !help.hasAttribute('hidden') && help.getAttribute('aria-hidden') === 'false' && helpBtn.getAttribute('aria-expanded') === 'true');
  click(win, helpBtn);
  ok('? 다시 클릭 → 도움말 접힘(hidden · aria-expanded false)', help.hidden === true && help.hasAttribute('hidden') && helpBtn.getAttribute('aria-expanded') === 'false');

  const resume = drawer.querySelector('#v59InfoResume'), retry = drawer.querySelector('[data-v175pc="retry"]'), leave = drawer.querySelector('[data-v175pc="leave"]');
  ok('하단 3버튼 — 계속하기(골드 #v59InfoResume) · 다시 도전 · 나가기 · 오락실로', resume && resume.textContent === '계속하기' && retry && retry.textContent === '다시 도전' && leave && leave.textContent === '나가기 · 오락실로');
  ok('계속하기 클릭 → 기존 closeInfo 핸들러 실행 · 일시정지 해제', (click(win, resume), calls.close === 1 && drawer.classList.contains('on') === false && D.W.arcade.paused === false));

  D.V59.openInfo();
  click(win, doc.querySelector('#v59InfoDrawer [data-v175pc="leave"]'));
  ok('나가기 클릭 → closeInfo + 오락실 .leave 핸들러(오락실 복귀) 실행', calls.close === 2 && calls.pauseLeave === 1, { close: calls.close, pauseLeave: calls.pauseLeave });

  /* 다시 열기 → 다시 도전 */
  D.V59.openInfo();
  ok('재열기 — 도움말 다시 접힘 기본 상태', drawer.querySelector('#v175pcHelp').hidden === true && drawer.querySelector('[data-v175pc="help"]').getAttribute('aria-expanded') === 'false');
  click(win, drawer.querySelector('[data-v175pc="retry"]'));
  ok('다시 도전 클릭 → 기존 V59.retry 핸들러 실행', calls.retry === 1);
}

/* ---------- 2) 몬스터 웨이브! ---------- */
{
  section('[B-2] 몬스터 웨이브! — 시간/처치/레벨 · 무기·패시브 유지 · 진화 조합 도움말 · 노트 숨김');
  const env = makeEnv('survival'); const { win, doc, D } = env;
  D.V59.openInfo();
  const drawer = doc.getElementById('v59InfoDrawer');
  ok('헤더 = "몬스터 웨이브! · STAGE 2" · 부제 "속삭임 숲"', drawer.querySelector('#v59InfoTitle').textContent === '몬스터 웨이브! · STAGE 2' && drawer.querySelector('#v59InfoKicker').textContent === '속삭임 숲');
  const stats = [...drawer.querySelectorAll('.v175pc-stat')].map(c => [c.querySelector('em').textContent, c.querySelector('b').textContent]);
  ok('핵심 수치 — 시간 01:23 · 처치 12 · 레벨 Lv.3', JSON.stringify(stats) === JSON.stringify([['시간', '01:23'], ['처치', '12'], ['레벨', 'Lv.3']]), stats);
  const vis = [...drawer.querySelectorAll('#v59InfoBody .v59m-item')].filter(n => !drawer.querySelector('#v175pcHelp').contains(n));
  ok('보유 무기 2 + 패시브 2 타일 유지 (4개)', vis.length === 4 && vis.every(n => n.querySelector('img') && n.querySelector('img').getAttribute('src').indexOf('assets/artpack/survival-aqua/') === 0));
  ok('무기 아이콘 1:1 — holy_slash.webp / celestial_sword.webp / power.webp / boots.webp', ['holy_slash', 'celestial_sword', 'power', 'boots'].every(a => drawer.querySelector('#v59InfoBody .v59m-item img[src*="' + a + '.webp"]')));
  const help = drawer.querySelector('#v175pcHelp');
  ok('진화 조합 행 2개는 도움말로 이동 · 본문엔 0', help && help.querySelectorAll('.v59m-row.evo').length === 2 && notesVisible(doc) === 0 && help.hidden === true);
  const txt = help.textContent;
  ok('도움말 — 스테이지 목표 · 진화 조합 · 플레이 팁', txt.indexOf('스테이지 목표') >= 0 && txt.indexOf('진화 조합') >= 0 && txt.indexOf('플레이 팁') >= 0 && txt.indexOf('천상의 검기') >= 0);
  ok('도움말 섹션 라벨 3종(노트 2 + 진화 행 묶음)', help.querySelectorAll('.v175pc-help-sec').length === 3 && help.querySelectorAll('.v175pc-help-t').length === 3);
}

/* ---------- 3) 오션 먹방! ---------- */
{
  section('[B-3] 오션 먹방! — 레벨/크기/랭킹 · 성장 강화 3행+구매 · 바다 정보 숨김 · 정산하고 나가기');
  const env = makeEnv('aqua'); const { win, doc, D, calls } = env;
  D.V59.openInfo();
  const drawer = doc.getElementById('v59InfoDrawer');
  ok('헤더 = "오션 먹방! · STAGE 1" · 부제 "1장 산호 바다"', drawer.querySelector('#v59InfoTitle').textContent === '오션 먹방! · STAGE 1' && drawer.querySelector('#v59InfoKicker').textContent === '1장 산호 바다');
  const stats = [...drawer.querySelectorAll('.v175pc-stat')].map(c => [c.querySelector('em').textContent, c.querySelector('b').textContent]);
  ok('핵심 수치 — 레벨 Lv.1 · 크기 14.8cm · 랭킹 2위', JSON.stringify(stats) === JSON.stringify([['레벨', 'Lv.1'], ['크기', '14.8cm'], ['랭킹', '2위']]), stats);
  const help = drawer.querySelector('#v175pcHelp');
  const body = drawer.querySelector('#v59InfoBody');
  const rows = [...body.querySelectorAll('.v59m-row')].filter(n => !help.contains(n));
  ok('성장 강화 3행 유지 — 성장/속도/XP 배율 + 가격 버튼 3개', rows.length === 3 && rows.every(r => r.querySelector('.v59m-buy')) && body.querySelectorAll('.v59m-buy').length === 3);
  ok('buyStat 연결 — .v59m-buy.can 2개 · disabled 1개 · data-k 3종', [...body.querySelectorAll('.v59m-buy')].filter(b => b.classList.contains('can')).length === 2 && body.querySelectorAll('.v59m-buy[disabled]').length === 1 && ['growth', 'speed', 'xpMul'].every(k => body.querySelector('.v59m-buy[data-k="' + k + '"]')));
  ok('바다 정보 · 스테이지 목표 · 플레이 팁 도움말 숨김 · 본문 노트 0', help && help.hidden === true && help.textContent.indexOf('바다 정보') >= 0 && help.textContent.indexOf('FRENZY') >= 0 && help.textContent.indexOf('플레이 팁') >= 0 && notesVisible(doc) === 0);
  ok('버프 태그(질풍 8.0s) 본문 유지', [...body.querySelectorAll('.v59m-tag')].some(t => t.textContent === '질풍 8.0s' && !help.contains(t)));

  /* 도움말 열어 둔 채 구매 → 재렌더 후에도 도움말 펼침 유지 + buyStat 호출 */
  click(win, drawer.querySelector('[data-v175pc="help"]'));
  ok('도움말 열림', help.hidden === false);
  click(win, body.querySelector('.v59m-buy[data-k="growth"]') || drawer.querySelector('.v59m-buy[data-k="growth"]'));
  ok('구매 버튼 클릭 → 기존 buyStat("growth") 핸들러 실행', calls.buy.join(',') === 'growth', calls.buy);
  const help2 = drawer.querySelector('#v175pcHelp');
  ok('구매 후 재렌더 — 핵심 수치·구매 행 유지 · 도움말 펼침 상태 보존', drawer.querySelectorAll('.v175pc-stat').length === 3 && drawer.querySelectorAll('.v59m-buy').length === 3 && help2 && help2.hidden === false && drawer.querySelector('[data-v175pc="help"]').getAttribute('aria-expanded') === 'true');
  click(win, drawer.querySelector('#v59InfoResume'));
  D.V59.openInfo();
  ok('재열기 — 도움말 접힘 기본 + 라벨 "정산하고 나가기"', drawer.querySelector('#v175pcHelp').hidden === true && drawer.querySelector('[data-v175pc="leave"]').textContent === '정산하고 나가기');
}

/* ---------- 4) 스위트 팡팡! ---------- */
{
  section('[B-4] 스위트 팡팡! — 점수/이동/목표 · 목표 간식 행 유지 · 특수 간식 규칙 숨김');
  const env = makeEnv('match3'); const { doc, D } = env;
  D.V59.openInfo();
  const drawer = doc.getElementById('v59InfoDrawer');
  ok('헤더 = "스위트 팡팡! · STAGE 4" · 부제 "스위트 매치"', drawer.querySelector('#v59InfoTitle').textContent === '스위트 팡팡! · STAGE 4' && drawer.querySelector('#v59InfoKicker').textContent === '스위트 매치');
  const stats = [...drawer.querySelectorAll('.v175pc-stat')].map(c => [c.querySelector('em').textContent, c.querySelector('b').textContent]);
  ok('핵심 수치 — 점수 1200 · 이동 12수 · 목표 63%', JSON.stringify(stats) === JSON.stringify([['점수', '1200'], ['이동', '12수'], ['목표', '63%']]), stats);
  const help = drawer.querySelector('#v175pcHelp');
  const body = drawer.querySelector('#v59InfoBody');
  const goalRows = [...body.querySelectorAll('.v59m-row.goal')].filter(n => !help.contains(n));
  ok('스테이지 목표 간식 행 2개 유지(아이콘·진행바 포함)', goalRows.length === 2 && goalRows.every(r => r.querySelector('.v59m-goal-ic img') && r.querySelector('.v59m-mini i')) && goalRows[0].classList.contains('done'));
  ok('특수 간식 규칙 · 스테이지 목표 문단 · 플레이 팁 도움말로 이동 · 본문 노트 0', help && help.hidden === true && help.textContent.indexOf('특수 간식 규칙') >= 0 && help.textContent.indexOf('4개 일렬') >= 0 && help.textContent.indexOf('스테이지 목표') >= 0 && help.textContent.indexOf('플레이 팁') >= 0 && notesVisible(doc) === 0);
  ok('도움말 섹션 3종', help.querySelectorAll('.v175pc-help-sec').length === 3);
}

/* ---------- 5) 타일 트리오! ---------- */
{
  section('[B-5] 타일 트리오! — 남은 타일/콤보/시간 · 도구 4종 유지 · 스테이지 규칙 숨김');
  const env = makeEnv('tileking'); const { doc, D } = env;
  D.V59.openInfo();
  const drawer = doc.getElementById('v59InfoDrawer');
  ok('헤더 = "타일 트리오! · STAGE 5" · 부제 "자유 매치"', drawer.querySelector('#v59InfoTitle').textContent === '타일 트리오! · STAGE 5' && drawer.querySelector('#v59InfoKicker').textContent === '자유 매치');
  const stats = [...drawer.querySelectorAll('.v175pc-stat')].map(c => [c.querySelector('em').textContent, c.querySelector('b').textContent]);
  ok('핵심 수치 — 남은 타일 3 · 콤보 ×3 · 시간 00:42', JSON.stringify(stats) === JSON.stringify([['남은 타일', '3'], ['콤보', '×3'], ['시간', '00:42']]), stats);
  const help = drawer.querySelector('#v175pcHelp');
  const body = drawer.querySelector('#v59InfoBody');
  const tools = [...body.querySelectorAll('.v59m-item')].filter(n => !help.contains(n));
  ok('보유 도구 4종 유지(되돌리기·마법봉·섞기·올리기)', tools.length === 4 && ['되돌리기', '마법봉', '섞기', '올리기'].every(n => tools.some(t => t.querySelector('b').textContent === n && t.querySelector('img').getAttribute('src').indexOf('assets/ui/tileking-tools/') === 0)));
  ok('스테이지 규칙 · 스테이지 목표 · 플레이 팁 도움말 숨김 · 본문 노트 0', help && help.hidden === true && help.textContent.indexOf('스테이지 규칙') >= 0 && help.textContent.indexOf('트레이는 7칸') >= 0 && help.textContent.indexOf('플레이 팁') >= 0 && notesVisible(doc) === 0);
  ok('도움말 섹션 3종', help.querySelectorAll('.v175pc-help-sec').length === 3);
}

/* ---------- 6) 폴백 · 가드 ---------- */
{
  section('[B-6] 폴백 — 상태 없음(원본 수치 3칸 · 제목 STAGE 파싱) · 도움말 내용 없음 · 중복 로드 가드');
  const env = makeEnv('rush', { noState: true }); const { doc, D } = env;
  D.V59.openInfo();
  const drawer = doc.getElementById('v59InfoDrawer');
  const stats = [...drawer.querySelectorAll('.v175pc-stat')].map(c => [c.querySelector('em').textContent, c.querySelector('b').textContent]);
  ok('상태 없음 → 원본 6칸 중 앞 3칸 폴백', stats.length === 3 && stats[0][0] === '진행' && stats[1][0] === '처치' && stats[2][0] === '점수', stats);
  ok('상태 없음 → 원본 제목에서 STAGE 3 파싱 · 러시 무기 폴백 낡은 단검/rogue_w0.png', drawer.querySelector('#v59InfoTitle').textContent === '팡팡 러시! · STAGE 3' && drawer.querySelector('#v59InfoBody .v59m-item img').getAttribute('src') === 'assets/icons/weapons3d/128/rogue_w0.png?v=179');

  /* 중복 로드 — 이미 설치된 모듈을 다시 eval 해도 재래핑 0 */
  const before = D.V59.fillInfo;
  env.win.eval(MOD);
  ok('중복 로드 가드 — V175PauseCard 유지 · fillInfo 재래핑 0', D.V59.fillInfo === before && D.V175PauseCard.__installed === true);

  /* 상태 없음 티라일 제목 파싱 */
  const env2 = makeEnv('tileking', { noState: true });
  env2.D.V59.openInfo();
  const drawer2 = env2.doc.getElementById('v59InfoDrawer');
  ok('타일 상태 없음 → "5단계" → 타일 트리오! · STAGE 5 파싱', drawer2.querySelector('#v59InfoTitle').textContent === '타일 트리오! · STAGE 5', drawer2.querySelector('#v59InfoTitle').textContent);
}

/* ---------- 7) 셀렉터 0-hit 0 — 5종 카드 DOM 에서 모든 정적 셀렉터가 최소 1개 매칭 ---------- */
section('[B-7] 셀렉터 실매칭 — 5종 미니게임 카드 DOM 에서 0-hit 셀렉터 0');
{
  const envs = ['rush', 'survival', 'aqua', 'match3', 'tileking'].map(id => { const e = makeEnv(id); e.D.V59.openInfo(); return e; });
  const noKf = CSS.replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  const sels = [];
  const re = /([^{}]+)\{/g; let m;
  while ((m = re.exec(noKf))) {
    const h = m[1].trim().replace(/^[\s;]+/, '');
    if (!h || h.startsWith('@')) continue;
    sels.push(h.replace(/\s+/g, ' '));
  }
  function splitSel(head) {
    const parts = []; let depth = 0, cur = '';
    for (const ch of head) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && depth === 0) { parts.push(cur.trim()); cur = ''; } else cur += ch; }
    if (cur.trim()) parts.push(cur.trim());
    return parts.filter(Boolean);
  }
  /* 동적 상태 전용(클릭 순간 · 포커스 · 빈 요소 · n2 · 도움말 버튼 숨김)은 정적 매칭에서 제외 */
  const DYNAMIC = /:active|:focus-visible|:hover|:empty|\.n2\b|aria-expanded="true"|\.v175pc-help-btn\[hidden\]/;
  const flat = [];
  sels.forEach(h => splitSel(h).forEach(s => flat.push(s)));
  const statics = [...new Set(flat.filter(s => !DYNAMIC.test(s)))].map(s => s.replace(/::[a-z-]+(?:\([^)]*\))?/gi, ''));
  const miss = [];
  for (const s of statics) {
    let hit = false;
    for (const e of envs) { try { if (e.doc.querySelector(s)) { hit = true; break; } } catch (err) { hit = true; } }
    if (!hit) miss.push(s);
  }
  ok('정적 셀렉터 ' + statics.length + '개 전부 5종 카드 중 최소 1개 매칭 (0-hit 0)', statics.length >= 50 && miss.length === 0, miss.slice(0, 3));
}

console.log('\n==================================================');
console.log('v175-pause-card  PASS ' + PASS + '  FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:', FAILS); process.exit(1); }
console.log('RESULT: PASS (exit 0)');
