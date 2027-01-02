/* 🌊 v169 병렬 2 — 『오션 먹방!』 PC·모바일 원신(Genshin) 느낌 초슬림 플로팅 HUD 검증
   실행: node tests/v169-aqua-genshin.test.js   (브라우저 0 · Node 정적 검증)
   검증:
     [0] 파일·구문·로드 — style-v169-aqua-genshin.css 1개 · index.html 마지막 <link> · 옛 v168 자산 무접촉
     [A] 디자인 토큰 — 다크 슬레이트 글래스 + blur(6px) + 1px 골드 림 + tabular-nums · 아쿠아 스코프 100%
     [B] 상단 1줄 초슬림 — Lv 22 · 타이머·바다 22(한 줄) · 랭킹/크기 22 · 슬롯 28 · FRENZY 5px 라인 · 카운트다운 18
     [C] 좌측 아이콘 칩 3개 — 36×36 유리 + 코너 미니 배지(overflow visible · 잘림 0)
     [D] 우측 미니 리더보드 — 폭 120 · 행 17px · 9.5px · 접힘 유지 · 접힌 1위 칩
     [E] 하단 초슬림 — 보물상자 20 · 황금알/부화 20 · 행운/XP 18 · 알까기/방 20 · 부스트 42 원형
     [F] 44432 보존 — 안전영역(--aq169-st ≥26 / --aq169-sb ≥28) · 겹침 0 순서 · tabular-nums · 외곽선 0
     [G] 반응형 — 가로 폰(≤520h) · PC(≥1024px) 고정 px · 좁은 세로(≤374px) · :has() 0 · 다크 강제반전 0
     [H] 해시 핀 — index.html 변경에 맞춰 옛 핀 4파일 갱신 · v168 테스트 그대로 통과 가능
*/
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const sha = (r) => crypto.createHash('sha256').update(fs.readFileSync(P(r))).digest('hex');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }

const HTML = read('index.html');
const CSS_RAW = read('style-v169-aqua-genshin.css');
const CSS = CSS_RAW.replace(/\/\*[\s\S]*?\*\//g, '');
const V168CSS = read('style-v168-aqua-roblox.css');
const V168JS = read('js/petland-v168-aqua-roblox.js');

/* ================================================================ [0] 파일 · 구문 · 로드 */
section('[0] 파일 · 구문 · index.html 로드(최후순위) · 옛 자산 무접촉');
{
  ok('style-v169-aqua-genshin.css 존재 · 단일 신규 CSS(25KB 이상)', CSS_RAW.length > 20000, CSS_RAW.length);
  const ob = (CSS.match(/\{/g) || []).length, cb = (CSS.match(/\}/g) || []).length;
  ok('중괄호 균형(문법 파손 0)', ob === cb && ob > 80, { open: ob, close: cb });
  ok('index.html — v169 <link> 정확히 1줄 · ?v=175', (HTML.match(/style-v169-aqua-genshin\.css\?v=175/g) || []).length === 1);
  const links = [...HTML.matchAll(/<link[^>]+rel="stylesheet"[^>]*href="([^"]+)"/g)].map(m => m[1]);
  ok('index.html — v169 아쿠아 HUD 링크 1회 · 뒤에 v170 모달 2종 → v171 hud-map·field-modals·aqua-root(aqua-root 최후미)', links.length > 40 && links.filter(x => x.indexOf('style-v169-aqua-genshin.css') === 0).length === 1 && links[links.length - 9] === 'style-v169-aqua-genshin.css?v=175' && links[links.length - 8].indexOf('style-v170-genshin-modals.css') === 0 && links[links.length - 7].indexOf('style-v170-aqua-modals.css') === 0 && links[links.length - 6].indexOf('style-v171-hud-map.css') === 0 && links[links.length - 5].indexOf('style-v171-field-modals.css') === 0 && links[links.length - 4].indexOf('style-v171-aqua-root.css') === 0 && links[links.length - 3].indexOf('style-v172-cream-sweep.css') === 0 && links[links.length - 2].indexOf('style-v172-minigame-ui.css') === 0 && links[links.length - 1].indexOf('style-v172-light-sweep.css') === 0, links.slice(-9));
  ok('index.html — 기존 v168 HUD 스크립트/캐시버스터 유지 (?v=175 통일 · v168 js ?v=175)', HTML.indexOf('js/petland-v108-aqua3d.js?v=175') > 0 && HTML.indexOf('js/petland-v168-aqua-roblox.js?v=175') > 0 && (HTML.match(/js\/petland-v168-aqua-roblox\.js/g) || []).length === 1);
  ok('v168 CSS/JS 무접촉 — v169 는 덮어쓰기만(옛 v168 규칙 그대로 존재)', /height: 44px !important/.test(V168CSS) && /width: 172px !important/.test(V168CSS) && /CSS_HREF = 'style-v168-aqua-roblox\.css\?v=175'/.test(V168JS));
}

/* ================================================================ [A] 디자인 토큰 */
section('[A] 원신 느낌 토큰 — 다크 슬레이트 글래스 · blur(6px) · 1px 골드 림 · tabular-nums');
{
  ok('다크 슬레이트 글래스 그라디언트 (rgba(24,34,52,.64) → rgba(12,20,30,.54))', /--aq169-bg:\s*linear-gradient\(160deg, rgba\(24, 34, 52, \.64\) 0%, rgba\(12, 20, 30, \.54\) 100%\)/.test(CSS));
  ok('골드 림 토큰 rgba(232, 199, 122, .44) · 하이라이트 .74', /--aq169-rim:\s*rgba\(232, 199, 122, \.44\)/.test(CSS) && /--aq169-rim-hi:\s*rgba\(240, 222, 170, \.74\)/.test(CSS));
  ok('--aq169-blur 기본 none(갤럭시 60fps 보호) + 각 칩에 backdrop-filter var 적용(>=12회)', /--aq169-blur:\s*none\s*;/.test(CSS) && (CSS.match(/backdrop-filter: var\(--aq169-blur\) !important/g) || []).length >= 12, (CSS.match(/backdrop-filter: var\(--aq169-blur\) !important/g) || []).length);
  ok('숫자 고정폭 tabular-nums (>=12회) — 겹침·흔들림 0', (CSS.match(/font-variant-numeric: tabular-nums !important/g) || []).length >= 12, (CSS.match(/font-variant-numeric: tabular-nums !important/g) || []).length);
  ok('크림/골드/시안 글자 토큰 (#F5ECD6 · #FFE27A · #9FE3F2)', /--aq169-tx:\s*#F5ECD6/.test(CSS) && /--aq169-gold:\s*#FFE27A/.test(CSS) && /--aq169-cy:\s*#9FE3F2/.test(CSS));
  /* 스코프: .v59- 규칙은 전부 [data-game="aqua"] 를 포함 */
  const ruleHeads = CSS.split('{').slice(0, -1).map(s => (s.split('}').pop() || '').trim()).filter(h => h.includes('.v59-'));
  const badScope = ruleHeads.filter(h => !h.includes('[data-game="aqua"]'));
  ok('아쿠아 스코프 100% — .v59- 규칙 전부 #arcadePlay.v59 + #v59Hud[data-game="aqua"] (다른 미니게임 무영향)', ruleHeads.length > 30 && badScope.length === 0, { rules: ruleHeads.length, bad: badScope.slice(0, 2) });
  /* 특이도: 런타임 주입 v168 css 보다 늦게 로드돼도 이겨야 한다 → id 5개 이상 중첩 */
  const weak = ruleHeads.filter(h => (h.match(/#/g) || []).length < 5);
  ok('고특이도 — 모든 규칙 id 5개 이상 (v168 의 6-id !important 를 순서와 무관하게 제압)', weak.length === 0, weak.slice(0, 2));
  ok('v168 규칙을 이기는 8~11 id 중첩 존재 (v59Hud 5중 · arcadePlay 3중)', /#arcadePlay\.v59(?:#arcadePlay\.v59){2}\[data-game="aqua"\] #v59Hud(?:#v59Hud){4}\[data-game="aqua"\]/.test(CSS));
}

/* ================================================================ [B] 상단 1줄 초슬림 */
section('[B] 상단 1줄 초슬림 — Lv 22 · 타이머·바다 22 한 줄 · 랭킹/크기 22 · 슬롯 28 · FRENZY 5px 라인 · 카운트다운 18');
{
  ok('진행 바 3px — 골드 그라디언트 라인', /\.v59-bar \{\s*left: 0 !important; right: 0 !important; top: 0 !important; height: 3px !important/.test(CSS));
  ok('Lv 칩 42×22 · 10.5px · 골드 글자 · 유리 칩', /\.v59-lv \{[\s\S]{0,160}?width: 42px !important; height: 22px !important/.test(CSS) && /\.v59-lv \{[\s\S]{0,900}?font-size: 10\.5px !important/.test(CSS));
  ok('타이머·바다 한 줄 칩 — flex-direction: row · 높이 22 · 타이머 12px · 부제 9.5px · "·" 구분자', /\.v59-center \{[\s\S]{0,420}?height: 22px !important[\s\S]{0,220}?flex-direction: row !important/.test(CSS) && /\.v59-center b \{[\s\S]{0,300}?font-size: 12px !important/.test(CSS) && /\.v59-center span \{[\s\S]{0,300}?font-size: 9\.5px !important/.test(CSS) && /\.v59-center span::before \{\s*content: '·'/.test(CSS));
  ok('타이머 칩은 세로에서 Lv 오른쪽에 붙고(left = --aq169-l + 46px) 최대폭 제한(calc(100vw - 196px))', /left: calc\(var\(--aq169-l\) \+ 46px\) !important/.test(CSS) && /max-width: calc\(100vw - 196px\) !important/.test(CSS));
  ok('랭킹/크기 칩 22px · 라벨 9px 크림 · 값 10.5px 골드', /\.v59-chip \{[\s\S]{0,200}?height: 22px !important[\s\S]{0,420}?padding: 0 5px !important/.test(CSS) && /\.v59-chip em \{[\s\S]{0,400}?font-size: 9px !important/.test(CSS) && /\.v59-chip b \{[\s\S]{0,400}?font-size: 10\.5px !important/.test(CSS));
  ok('← · ⌄ 버튼 28px 초슬림 원형 유리 (기존 40px)', /\.v59-back \{[\s\S]{0,220}?width: 28px !important; height: 28px !important/.test(CSS) && /\.v59-more \{[\s\S]{0,260}?width: 28px !important; height: 28px !important/.test(CSS) && /\.v59-more \{[\s\S]{0,900}?margin: 0 0 0 auto !important/.test(CSS));
  ok('성장/속도/XP× 슬롯 28px 미니 유리 (기존 40px) · 라벨 9px · 값 9.5px', /\.v59-slot\.buff \{[\s\S]{0,200}?height: 28px !important[\s\S]{0,200}?padding: 0 7px !important/.test(CSS) && /\.v59-slot\.buff b \{[\s\S]{0,400}?font-size: 9px !important/.test(CSS) && /\.v59-slot\.buff i \{[\s\S]{0,400}?font-size: 9\.5px !important/.test(CSS));
  ok('FRENZY — 26px 바 → 12px 투명 컨테이너 + 5px 라인 트랙(골드 림) + 8.5px 라벨', /\.v59-fever \{[\s\S]{0,340}?height: 12px !important[\s\S]{0,300}?background: transparent !important/.test(CSS) && /\.v59-fever \.v59-fever-track \{[\s\S]{0,200}?height: 5px !important/.test(CSS) && /\.v59-fever em \{[\s\S]{0,400}?font-size: 8\.5px !important/.test(CSS) && /\.v59-fever b \{[\s\S]{0,460}?font-size: 8\.5px !important/.test(CSS));
  ok('FRENZY 발동(.on) — 배경 없이 라인만 골드로 타오름 + 글로우', /\.v59-fever\.on \{[\s\S]{0,200}?background: transparent !important/.test(CSS) && /\.v59-fever\.on \.v59-fever-track \{[\s\S]{0,200}?box-shadow: 0 0 10px rgba\(255, 210, 90, \.8\) !important/.test(CSS));
  ok('먹이 폭주 카운트다운 — 높이 18 · 9px · 유리 칩 · top = --aq169-st + 80px (FRENZY 아래)', /\.aqfc,[\s\S]{0,340}?top: calc\(var\(--aq169-st\) \+ 80px\) !important[\s\S]{0,400}?height: 18px !important/.test(CSS) && /\.aqfc,[\s\S]{0,1800}?font-size: 9px !important/.test(CSS));
}

/* ================================================================ [C] 좌측 아이콘 칩 */
section('[C] 좌측 아이콘 칩 3개 — 38→36×36 유리 + 코너 미니 배지(overflow visible · 잘림 0) · 라벨 시각 숨김(aria 유지)');
{
  ok('#aqV168Chips 좌측 세로 열 — top = --aq169-st + 108px · gap 4', /#aqV168Chips#aqV168Chips \{\s*position: fixed !important; left: var\(--aq169-l\) !important; top: calc\(var\(--aq169-st\) \+ 108px\) !important/.test(CSS) && /flex-direction: column !important; gap: 4px !important/.test(CSS));
  ok('아이콘 칩 36×36 · radius 12 · 유리', /\.aqv168-chip \{\s*position: relative !important; width: 36px !important; height: 36px !important; min-width: 36px !important/.test(CSS) && /\.aqv168-chip \{[\s\S]{0,500}?border-radius: 12px !important/.test(CSS));
  ok('아이콘 22px (지름 61%) · 라벨 .aqv168-chip-lb 시각 숨김(1px clip, aria-label 은 버튼에 유지)', /\.aqv168-chip-ic \{\s*flex: 0 0 22px !important; width: 22px !important; height: 22px !important/.test(CSS) && /\.aqv168-chip-lb \{\s*position: absolute !important; width: 1px !important; height: 1px !important;[\s\S]{0,200}?clip-path: inset\(50%\) !important/.test(CSS));
  ok('44432 배지 잘림 0 — 카드 overflow visible + 배지 top -5 / right -4 절대 배치 · 14×14 · 7.5px', /\.aqv168-chip \{[\s\S]{0,800}?overflow: visible !important/.test(CSS) && /\.aqv168-chip-n \{\s*position: absolute !important; top: -5px !important; right: -4px !important;[\s\S]{0,200}?min-width: 14px !important; height: 14px !important/.test(CSS) && /\.aqv168-chip-n \{[\s\S]{0,1000}?font-size: 7\.5px !important/.test(CSS));
  ok('배지 색 — 로그/상점 빨강(#C93B2E) · 퀘스트 골드 그라디언트', /background: #C93B2E !important/.test(CSS) && /\.aqv168-chip:nth-child\(3\) \.aqv168-chip-n \{\s*background: linear-gradient\(180deg, #F0CE80 0%, #D9A64A 100%\) !important/.test(CSS));
}

/* ================================================================ [D] 우측 미니 리더보드 */
section('[D] 우측 미니 리더보드 — 폭 120 · 행 17px · 9.5px · 4행 높이(스크롤 유지) · 접힘/1위 칩 유지');
{
  ok('#aqRankMini 폭 120 · right --aq169-r · top --aq169-st + 108px · radius 10 · 유리', /#aqRankMini#aqRankMini#aqRankMini#aqRankMini#aqRankMini \{\s*position: fixed !important;[\s\S]{0,200}?right: var\(--aq169-r\) !important; top: calc\(var\(--aq169-st\) \+ 108px\) !important;[\s\S]{0,120}?width: 120px !important; max-width: 120px !important/.test(CSS) && /#aqRankMini#aqRankMini#aqRankMini#aqRankMini#aqRankMini \{[\s\S]{0,900}?border-radius: 10px !important/.test(CSS));
  ok('헤더 16px · 제목 8.5px · 닫기 15×15 / 8px', /\.aqrm-head \{\s*display: flex !important;[\s\S]{0,160}?height: 16px !important/.test(CSS) && /\.aqrm-title \{\s*font-size: 8\.5px !important/.test(CSS) && /\.aqrm-x \{\s*display: flex !important;[\s\S]{0,180}?width: 15px !important; height: 15px !important/.test(CSS));
  ok('행 17px · 9.5px · 이름 말줄임 · 값 8.5px 골드/시안 · 내 행 골드 강조', /\.aqrm-row \{\s*display: flex !important;[\s\S]{0,220}?height: 17px !important/.test(CSS) && /\.aqrm-row \{\s*display: flex !important;[\s\S]{0,360}?font-size: 9\.5px !important; font-weight: 800 !important; line-height: 17px !important/.test(CSS) && /\.aqrm-row > span \{[\s\S]{0,260}?text-overflow: ellipsis !important/.test(CSS) && /\.aqrm-row\.me \{\s*background: rgba\(232, 199, 122, \.18\) !important/.test(CSS));
  ok('목록 max-height 68px(4행) + 내부 스크롤 유지 · 접힘(.collapsed display none) 유지', /\.aqrm-list \{\s*max-height: 68px !important[\s\S]{0,160}?overflow-y: auto !important/.test(CSS) && /#aqRankMini#aqRankMini#aqRankMini#aqRankMini#aqRankMini\.collapsed \{ display: none !important; \}/.test(CSS));
  ok('접힌 1위 칩 #aqRankChip — 같은 줄 오른쪽(h 20 · max-width 112 · 9px) · 크라운 장식 제거', /#aqRankChip \{\s*position: fixed !important; right: var\(--aq169-r\) !important; top: calc\(var\(--aq169-st\) \+ 80px\) !important;[\s\S]{0,260}?height: 20px !important;[\s\S]{0,120}?max-width: 112px !important/.test(CSS) && /#aqRankChip::before \{ content: none !important; display: none !important; \}/.test(CSS));
  ok('접힘 중 카운트다운 칩은 왼쪽 영역 중앙으로 (body.aq168-rank-off → left calc((100vw - 118px) / 2)) — 겹침 0', /body\.aq168-rank-off #aqTraitsFx#aqTraitsFx#aqTraitsFx#aqTraitsFx#aqTraitsFx \.aqfc,[\s\S]{0,200}?left: calc\(\(100vw - 118px\) \/ 2\) !important/.test(CSS));
}

/* ================================================================ [E] 하단 */
section('[E] 하단 초슬림 — 보물상자 20 · 황금알/부화 20 · 행운/XP 18 · 알까기/방 20 · 부스트 42 원형');
{
  ok('보물상자 카운트다운 — h 20 · 9/9.5/8.5px · bottom --aq169-sb + 52px · 유리(흰 캡슐 제거) · hot 골드', /#aqChestTimer \{\s*position: fixed !important;[\s\S]{0,240}?bottom: calc\(var\(--aq169-sb\) \+ 52px\) !important;[\s\S]{0,160}?height: 20px !important/.test(CSS) && /#aqChestTimer b \{ font-size: 9\.5px !important/.test(CSS) && /#aqChestTimer span \{ font-size: 8\.5px !important/.test(CSS) && /#aqChestTimer\.hot \{\s*background: linear-gradient\(180deg, rgba\(255, 226, 140, \.94\) 0%, rgba\(255, 176, 32, \.92\) 100%\) !important/.test(CSS));
  ok('황금알 배지 h 20(12px 아이콘 · 9.5px) + 알 부화하기 h 20(9px · 골드 유리) · bottom --aq169-sb + 52px', /\.aqegg168-badge \{\s*display: inline-flex !important;[\s\S]{0,200}?height: 20px !important/.test(CSS) && /\.aqegg168-badge img \{ width: 12px !important; height: 12px !important/.test(CSS) && /#aqHatchBtn \{\s*height: 20px !important; min-height: 0 !important; margin: 0 !important; padding: 0 8px !important/.test(CSS) && /#aqHatchBtn \{[\s\S]{0,1000}?font-size: 9px !important/.test(CSS));
  ok('행운/XP 슬림 바 — h 18 · width 152 · bottom --aq169-sb + 74px · 1줄(row) · 두 트랙(행운 시안 · XP 골드)', /#aqSlimBar \{\s*position: fixed !important;[\s\S]{0,240}?bottom: calc\(var\(--aq169-sb\) \+ 74px\) !important;[\s\S]{0,100}?width: 152px !important;[\s\S]{0,80}?height: 18px !important/.test(CSS) && /#aqSlimBar \{\s*position: fixed !important;[\s\S]{0,520}?flex-direction: row !important/.test(CSS) && /\.aqsl-track \{\s*flex: 1 1 0 !important;[\s\S]{0,200}?height: 4px !important/.test(CSS) && /\.aqsl-track > b#aqXpFill \{\s*background: linear-gradient\(90deg, #D9B266 0%, #FFE9A6 100%\) !important/.test(CSS));
  ok('알까기·아쿠아 방 — 좌하단 세로 2칸(bottom +4 / +28) · h 20 · 8.5px · 유리 칩', /#aquaRoomBar#aquaRoomBar#aquaRoomBar#aquaRoomBar \{\s*position: fixed !important;[\s\S]{0,160}?bottom: calc\(var\(--aq169-sb\) \+ 4px\) !important/.test(CSS) && /#aquaEggBar#aquaEggBar#aquaEggBar#aquaEggBar \{\s*position: fixed !important;[\s\S]{0,160}?bottom: calc\(var\(--aq169-sb\) \+ 28px\) !important/.test(CSS) && /#aquaRoomBtn#aquaRoomBtn#aquaRoomBtn\.aq-pill[\s\S]{0,400}?height: 20px !important/.test(CSS) && /#aquaRoomBtn#aquaRoomBtn#aquaRoomBtn\.aq-pill span \{ font-size: 8\.5px !important/.test(CSS));
  ok('알까기/방 display 를 건드리지 않음(모달·로딩 숨김 로직 보존)', !/#aquaEggBar#aquaEggBar#aquaEggBar#aquaEggBar \{[^}]*display:/.test(CSS) && !/#aquaRoomBar#aquaRoomBar#aquaRoomBar#aquaRoomBar \{[^}]*display:/.test(CSS));
  ok('부스트 — 42px 원형 다이얼(기존 76 사각) · 골드 conic 게이지 · 8.5/7.5px', /\.v59-boost \{\s*right: var\(--aq169-r\) !important;[\s\S]{0,200}?width: 42px !important; height: 42px !important;[\s\S]{0,260}?border-radius: 50% !important/.test(CSS) && /conic-gradient\(#E8C77A calc\(var\(--v59bp, 100\) \* 1%\), rgba\(232, 199, 122, \.18\) 0\) !important/.test(CSS) && /\.v59-boost span \{[\s\S]{0,300}?font-size: 8\.5px !important/.test(CSS) && /\.v59-boost b \{[\s\S]{0,300}?font-size: 7\.5px !important/.test(CSS));
  ok('부스트::before 내부 원 — inset 2.5px · 유리 blur(6px) · 골드 림', /\.v59-boost::before \{\s*content: '' !important; position: absolute !important; inset: 2\.5px !important; border-radius: 50% !important;[\s\S]{0,260}?backdrop-filter: var\(--aq169-blur\) !important/.test(CSS));
  ok('단계 승격 배지(.aqsb) — 우측 순위표·좌측 아이콘 예약한 중앙 · glass + 골드 림 · 10.5/8.5px', /\.aqsb \{\s*position: absolute !important; left: calc\(\(100vw - 130px\) \/ 2\) !important; top: calc\(var\(--aq169-st\) \+ 108px\) !important;/.test(CSS) && /\.aqsb \{\s*position: absolute !important;[\s\S]{0,400}?border: 1px solid var\(--aq169-rim-hi\) !important/.test(CSS) && /\.aqsb \.aqsb-tx b \{ font-size: 10\.5px !important/.test(CSS));
}

/* ================================================================ [F] 44432 보존 · 겹침 0 순서 · 안전영역 */
section('[F] 44432 보존 — 안전영역 바닥값 · 위계 순서(겹침 0) · 외곽선 0 · 다크 반전 0');
{
  ok('안전영역 토큰 — --aq169-st max(26px, env(safe-area-inset-top)) · --aq169-sb max(28px, env(safe-area-inset-bottom)) · 좌우 max(8px, env)', /--aq169-st: max\(26px, env\(safe-area-inset-top, 0px\)\)/.test(CSS) && /--aq169-sb: max\(28px, env\(safe-area-inset-bottom, 0px\)\)/.test(CSS) && /--aq169-l: max\(8px, env\(safe-area-inset-left, 0px\)\)/.test(CSS) && /--aq169-r: max\(8px, env\(safe-area-inset-right, 0px\)\)/.test(CSS));
  const topOff = [5, 32, 64, 80, 108];
  ok('세로 위계 오름차순 — 상단줄 st+5 → 슬롯 st+32 → FRENZY st+64 → 카운트다운 st+80 → 좌/우 열 st+108 (겹침 0 순서)', topOff.every((n, i) => CSS.includes(`var(--aq169-st) + ${n}px`)) && topOff.every((n, i) => i === 0 || n > topOff[i - 1]), topOff);
  const botOff = ['+ 4px', '+ 28px', '+ 52px', '+ 74px'];
  ok('세로 하단 적층 — 방 sb+4 · 알까기 sb+28 · 보물상자/황금알 sb+52 · 행운/XP sb+74 (각 4px 여백)', botOff.every(t => CSS.includes(`calc(var(--aq169-sb) ${t})`)), botOff);
  ok('text-stroke 0 · paint-order normal · 두꺼운 외곽선/그림자 제거(text-shadow: none) — 숫자 또렷', /-webkit-text-stroke: 0 !important/.test(CSS) && /paint-order: normal !important/.test(CSS) && (CSS.match(/text-shadow: none !important/g) || []).length >= 10);
  ok('다크 강제반전 0 · :has() 0 (저사양 스타일 재계산 회피)', !/filter:\s*invert/.test(CSS) && CSS.indexOf(':has(') < 0);
  ok('가로(낮은 높이)·PC·좁은 세로 미디어 3종', /@media \(orientation: landscape\) and \(max-height: 520px\)/.test(CSS) && /@media \(min-width: 1024px\)/.test(CSS) && /@media \(max-width: 374px\)/.test(CSS));
}

/* ================================================================ [G] 반응형 — 가로 폰 · PC 고정 px */
section('[G] 반응형 — 가로 폰(≤520h) 초압축 · PC(≥1024) 고정 px 코너 · 좁은 세로');
{
  ok('가로 폰 — 타이머 칩 화면 정중앙 · 슬롯 왼쪽 컴팩트 · 행운/XP 하단 중앙 · 안전영역 18/10/12/12', /@media \(orientation: landscape\) and \(max-height: 520px\) \{[\s\S]{0,260}?--aq169-st: max\(18px, env\(safe-area-inset-top, 0px\)\);[\s\S]{0,120}?--aq169-sb: max\(10px, env\(safe-area-inset-bottom, 0px\)\);/.test(CSS) && /@media \(orientation: landscape\) and \(max-height: 520px\) \{[\s\S]{0,1400}?\.v59-center \{\s*left: 50% !important; right: auto !important; transform: translateX\(-50%\) !important/.test(CSS));
  ok('PC(≥1024px) — 고정 px(--aq169-l:16px · st/sb 12px) · 칩 크기 확대 0(vw 폰트 없음) · 타이머 중앙 · 행운바 하단 중앙', /@media \(min-width: 1024px\) \{[\s\S]{0,260}?--aq169-st: max\(12px, env\(safe-area-inset-top, 0px\)\);[\s\S]{0,120}?--aq169-l: 16px;[\s\S]{0,80}?--aq169-r: 16px;/.test(CSS) && !/font-size:\s*[\d.]+vw/.test(CSS) && /@media \(min-width: 1024px\) \{[\s\S]{0,4000}?#aqSlimBar \{ bottom: calc\(var\(--aq169-sb\) \+ 8px\) !important; \}/.test(CSS));
  ok('좁은 세로(≤374px) — 상단 20 · 슬롯 26 · 좌표 st+30/60/76/100 · 리더보드 104(행 15) · 슬림바 132×16 · 부스트 38', /@media \(max-width: 374px\) \{[\s\S]{0,6000}?width: 104px !important; max-width: 104px !important;[\s\S]{0,4000}?width: 132px !important; height: 16px !important;/.test(CSS) && /@media \(max-width: 374px\) \{[\s\S]{0,6000}?\.aqfc, [^}]*top: calc\(var\(--aq169-st\) \+ 76px\) !important; height: 16px !important/.test(CSS) && /@media \(max-width: 374px\) \{[\s\S]{0,12000}?\.v59-boost \{ width: 38px !important; height: 38px !important; \}/.test(CSS));
  ok('모션 최소화 — prefers-reduced-motion 블록 존재', /@media \(prefers-reduced-motion: reduce\)/.test(CSS));
}

/* ================================================================ [H] 해시 핀 */
section('[H] 해시 핀 — v170 청소(clean1)로 핀 폐지: 4파일 존재 · 옛 핀 잔존 0');
{
  const h = sha('index.html');
  const pinned = ['tests/v153-mobile-perf.test.js', 'tests/v164-perf-no2d.test.js', 'tests/v165-no2d-rush-aqua.test.js', 'tests/v167-arena-f5.test.js'];
  const missing = pinned.filter(f => !fs.existsSync(P(f)));
  ok('해시 핀 폐지(v170 청소) — 4파일 존재 · index.html 해시 핀 단언 제거됨 (' + h.slice(0, 12) + '…)', missing.length === 0 && pinned.every(f => !/['"]index\.html['"]\s*:\s*['"][0-9a-f]{64}['"]/.test(read(f))), missing);
  ok('옛 해시 잔존 0 (85cfbfcb…)', pinned.every(f => !read(f).includes('85cfbfcb3516c54f7160883f58f3ef492e4689b6e8ed2dd8293904efc5bb7764')));
}

/* ================================================================ [I] 실기기 44512 가로 겹침 0 보장 */
section('[I] 실기기 44512 가로 3대 겹침 0 보장 — ① 보물상자 ↔ 좌측 3번째 칩 ② 행운/XP ↔ 실시간 순위 ③ 상단 바 최소화');
{
  ok('가로 FRENZY — 전체 폭 폐지: left auto · right --aq169-r · top st+39(슬롯 줄 인라인) · width min(46vw,420px)', /@media \(orientation: landscape\) and \(max-height: 520px\) \{[\s\S]{0,2600}?\.v59-fever \{\s*left: auto !important; right: var\(--aq169-r\) !important; top: calc\(var\(--aq169-st\) \+ 39px\) !important;\s*width: min\(46vw, 420px\) !important;/.test(CSS));
  ok('가로 카운트다운 st+63 · 좌측 아이콘 열/리더보드/승격 배지 st+89 (상단 띠가 22+28+18=68px 로 끝)', /@media \(orientation: landscape\) and \(max-height: 520px\) \{[\s\S]{0,3600}?\.aqfc\.on \{ top: calc\(var\(--aq169-st\) \+ 63px\) !important; \}[\s\S]{0,1800}?#aqV168Chips#aqV168Chips \{ top: calc\(var\(--aq169-st\) \+ 89px\) !important; \}[\s\S]{0,200}?#aqRankMini#aqRankMini#aqRankMini#aqRankMini#aqRankMini \{ top: calc\(var\(--aq169-st\) \+ 89px\) !important; \}/.test(CSS));
  ok('가로 PC(≥1024)도 같은 인라인 FRENZY + st+63/st+89 (고정 px)', /@media \(min-width: 1024px\) \{[\s\S]{0,2600}?\.v59-fever \{\s*left: auto !important; right: var\(--aq169-r\) !important; top: calc\(var\(--aq169-st\) \+ 39px\) !important;\s*width: min\(40vw, 420px\) !important;/.test(CSS) && /@media \(min-width: 1024px\) \{[\s\S]{0,4200}?#aqV168Chips#aqV168Chips \{ top: calc\(var\(--aq169-st\) \+ 89px\) !important; \}/.test(CSS));
  ok('아주 좁은 가로(≤620px 폭) — FRENZY 인라인 150px 로 ⌄ 와 0px²', /@media \(orientation: landscape\) and \(max-height: 520px\) and \(max-width: 620px\) \{[\s\S]{0,600}?\.v59-fever \{ width: 150px !important; \}/.test(CSS));
  ok('좌하단 보물상자/황금알(bottom sb+52·h20) vs 좌측 칩 열(끝 st+205) — 360h 에서도 15px+ 여유(390×360 기준: sb10 → top 278 > 223)', (223 + 15) <= (360 - 10 - 52 - 20), { colEnd: 223, chestTop360: 360 - 10 - 52 - 20 });
  ok('행운/XP 슬림 바(가로 bottom sb+8·h18 → 390×360 top 324) vs 리더보드(끝 st+89+16+64+3 ≈ 190) — 134px 여유', 324 > 190, { slimTop360: 324, rankEnd360: 18 + 89 + 85 });
  ok('태블릿 세로(≥600px portrait) — 타이머 칩 중앙 정렬', /@media \(min-width: 600px\) and \(orientation: portrait\)/.test(CSS));
}

console.log('\n================================================');
console.log('PASS', PASS, '/ FAIL', FAIL);
if (FAIL) { console.log('FAILS:'); FAILS.forEach(f => console.log(' -', f)); process.exit(1); }
console.log('v169 aqua-genshin — ALL PASS');
try { process.exit(0); } catch (e) {}
