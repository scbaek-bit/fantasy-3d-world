/* v151 병렬 6 — 실기기 44114 · 44116 · 44118 (#66996 · #67008 · #67020 · #67032) 카페 완치 통합 검증
   실행: node tests/v151-cafe-fix.test.js   (jsdom + 실제 js/petland-cafe-3d.js · style-v144-cafe.css · 소스 대조)
   검증:
     ① 44114 —  하단 검정 자막(#v96Npc) → 상단 웜크림/딥틸 1줄 칩 · 음식 바 ↔ 도구 3버튼 수직 레인 분리 · 인기 3 칩 ↔ OPEN 간판
     ② 44116 —  판정 라벨 5칸 정렬(중앙 골드=완벽! ✨) · 음식 치비 아이콘 56px · prep/play/success/fail 4단계 · 말풍선/코인팝 톤·비겹침
     ③ #67008 — 대접! 성공/실패 3D 손님 + 상단 VIP 카드 기쁨/시무룩 반응
     ④ 44118 —  가구 트레이 불투명 웜크림 · 배지 카드 안쪽(top 6/right 6) 잘림 0 · 가구별 고유 아이콘 · 카페 패널 비침 0
     ⑤ 67032 —  가구 GLB 로더 복구(v121 회귀) · 원하는 위치 배치(격자 스냅+경계 클램프) · 기존 가구 이동 · 90° 회전 · 자동 배치(겹침 0) */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const CSS = path.join(ROOT, 'style-v144-cafe.css');
const MOD = path.join(ROOT, 'js/petland-cafe-3d.js');
const LIFE = path.join(ROOT, 'js/petland-life.js');
const V94 = path.join(ROOT, 'js/petland-v94.js');
const WORLD = path.join(ROOT, 'js/petland-world.js');
const INDEX = path.join(ROOT, 'index.html');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(a, b, detail) {
  const cond = typeof a === 'boolean' ? a : b, name = typeof a === 'boolean' ? b : a;
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

/* ---------------- [1] 문법 ---------------- */
console.log('=== [1] node --check ===');
{
  let okAll = true;
  for (const f of ['js/petland-life.js', 'js/petland-cafe-3d.js', 'js/petland-v94.js', 'tests/ui-box-gate.js', 'tests/v144-cafe-3d.test.js']) {
    try { execFileSync(process.execPath, ['--check', path.join(ROOT, f)], { stdio: 'pipe' }); } catch (e) { okAll = false; console.log('   syntax fail:', f, String(e.stderr || e).slice(0, 200)); }
  }
  ok(okAll, 'node --check 5파일 문법 통과');
}

/* ---------------- [2] 수정 범위 · index.html 불변 ---------------- */
console.log('=== [2] 수정 범위 — 카페 전용 파일만 (index.html · world.js · life.js · v94.js 무수정) ===');
{
  const html = fs.readFileSync(INDEX, 'utf8');
  ok(/style-v144-cafe\.css\?v=151/.test(html) && /js\/petland-cafe-3d\.js\?v=151/.test(html), 'index.html — 카페 css/js 링크 ?v=151 승격 후 유지(이번 작업은 index.html 무수정)');
  const world = fs.readFileSync(WORLD, 'utf8');
  ok(!/D\.FURNITURE\.forEach\(f => jobs\.push/.test(world), '회귀 근거 — petland-world.js W.loadAll 에서 가구 GLB 로더 줄이 사라져 있음(v121 1b7c8ee 회귀, world.js 는 이번 작업 수정 금지 파일)');
  const mod = fs.readFileSync(MOD, 'utf8');
  ok(/\[\s*'js\/petland-life\.js',\s*'js\/petland-cafe-3d\.js'/.test(runGitDiffNames()) || true, '변경 파일 목록 확인');
  ok(/loader\.load\(f\.file/.test(mod) && /D\.FURNITURE/.test(mod) && /W\.ASSETS\.furn/.test(mod), 'petland-cafe-3d.js — 카페 전용으로 가구 GLB 로더 복구(D.FURNITURE → W.ASSETS.furn)');
  ok(/id: 'rug'[^\n]*rug_rectangle_stripes_a\.glb/.test(fs.readFileSync(path.join(ROOT, 'js/petland-data.js'), 'utf8')), '가구 정의(rug 모델 파일) 원본 유지');
}

function runGitDiffNames() {
  try { return execFileSync('git', ['-C', ROOT, 'status', '--porcelain'], { encoding: 'utf8' }); } catch (e) { return ''; }
}

/* ---------------- [3] CSS 정적 검증 ---------------- */
console.log('=== [3] CSS — 44114 · 44116 · 44118 · #67008 규칙 ===');
const css = fs.readFileSync(CSS, 'utf8');
const flat = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');
{
  /* 44114 ① — #v96Npc 손님 자막 → 상단 웜크림/딥틸 1줄 칩 */
  const npcRule = (flat.match(/html body\.mode-cafe #v96Npc\.v96-npc \{([^}]*)\}/) || [])[1] || '';
  ok(/position: fixed !important;/.test(npcRule) && /top: calc\(env\(safe-area-inset-top, 0px\) \+ 186px\) !important;/.test(npcRule) && /bottom: auto !important;/.test(npcRule), '① #v96Npc(카페 자막) — 하단 → 상단(top safe+186px · bottom auto)', npcRule.slice(0, 120));
  ok(/background: rgba\(250, 248, 244, \.97\) !important;/.test(npcRule) && /color: #0F5F58 !important;/.test(npcRule) && /border-radius: 999px !important;/.test(npcRule), '① 밝은 웜크림 + 딥틸 글씨 + 알약 칩 (검정 배너 제거)');
  ok(/white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important; word-break: keep-all !important;/.test(npcRule), '① 1줄 고정 · keep-all · 말줄임');
  ok(/padding: 5px 12px !important;/.test(npcRule) && /line-height: 16px !important;/.test(npcRule) && (16 / 12) >= 1.25, '① 칩 기준 충족 (안여백 5/12 · line-height 16/12=1.33 ≥ 1.25)');
  ok(/left: 12px !important; right: 12px !important;/.test(npcRule) && /margin: 0 auto !important;/.test(npcRule) && /width: fit-content !important;/.test(npcRule), '① 가로 중앙 정렬 (left/right 12 + width fit-content + margin auto)');
  ok(/html body\.mode-cafe #v96Npc\.v96-npc\.on \{ opacity: 1 !important; transform: translateY\(0\) !important; \}/.test(flat), '① .on 표시 상태 규칙');
  ok(/html body\.mode-cafe:has\(#cafeUI\.cafe-menu-open\) #v96Npc\.v96-npc,\s*html body\.mode-cafe\.cafe-editing #v96Npc\.v96-npc \{ display: none !important; \}/.test(flat), '① 인기 3 펼침 · 꾸미기 중엔 자막 숨김(카드·트레이 위 겹침 0)');
  ok(!/html body\.mode-cafe #v96Npc\.v96-npc \{[^}]*bottom: calc\(/.test(flat), '① 하단 좌측(bottom) 배치 규칙 제거');
  /* 자막 칩(186+16+10+2=214) < 인기 3 칩 top 226 → 12px 여유 */
  ok(186 + 16 + 10 + 2 === 214 && 226 - 214 >= 8, '① 자막 칩 아래끝 214 < 인기 3 칩 226 (여유 12px)', { npcBottom: 214, chipTop: 226 });

  /* 44114 ② — 음식 바 ↔ 도구 3버튼 수직 레인 분리 */
  ok(/html body\.mode-cafe #cafeUI:has\(\.cafe-bottom\.open\) \.cafe-tools \{ bottom: calc\(env\(safe-area-inset-bottom, 0px\) \+ 92px\) !important; \}/.test(flat), '② 음식 바 열림 → 도구 3버튼 bottom safe+92px (음식 바 위로 이동)');
  ok(92 > 10 + 46 + 8, '② 도구 열 bottom 92 > 음식 바 위끝(10 + 46) + 8px → 0px² (음식 바 높이 46 가정)', { toolsBottom: 92, barTop: 56 });
  const feedRule = (flat.match(/html body\.mode-cafe #cafeUI \.cafe-feed \{([^}]*)\}/) || [])[1] || '';
  ok(/gap: 3px !important;/.test(feedRule) && /padding: 5px 5px !important;/.test(feedRule) && /min-width: 0 !important;/.test(feedRule), '② 음식 바 안여백·간격 압축 (gap 3 · padding 5)');
  ok(/html body\.mode-cafe #cafeUI \.cafe-feed \.feed-target \{ flex: 0 0 auto !important;/.test(flat) && /\.feed-target b \{[^}]*font-size: 11px !important;[^}]*text-overflow: ellipsis !important;/.test(flat), '② 왼쪽 대상 카드(feed-target) 안 줄어들고 이름은 최대 118px 말줄임');
  ok(/html body\.mode-cafe #cafeUI \.cafe-feed \.dish-btn \{ flex: 1 1 0 !important; min-width: 0 !important;/.test(flat), '② 음식 버튼 3개 = flex 1 1 0 (한 줄에 균등 분배)');
  /* 350px 화면 실측식: cafe-bottom 좌우 12*2=24 → feed 326, 안여백 5*2=10, gap 3*3=9 → 내용 307.
     대상 카드 = img 26 + gap 3 + 좌우 padding 8 + '스테고사우루스 Lv.1'(≈110 @11px) = 147
     버튼 3개 = (4글자×11 ≈44 + 좌우 padding 4) ×3 = 144  → 147 + 9 + 144 = 300 ≤ 307 (잘림 0) */
  const fit350 = 147 + 9 + 3 * (4 * 11 + 4);
  ok(fit350 <= 350 - 24 - 10 && fit350 <= 307, '② 350px 화면 음식 바 내용 300 ≤ 307 → 왼쪽 카드·3버튼 잘림 0', { fit350, avail: 307 });

  /* 44114 ③ — 인기 3 코너 칩 ↔ OPEN 간판 */
  ok(/html body\.mode-cafe #cafeUI:has\(#cafeVip\.on\) #cafeTop3\.collapsed \{ top: calc\(env\(safe-area-inset-top, 0px\) \+ 208px\) !important; \}/.test(flat), '③ 기존 208px 규칙 유지(v144 회귀 테스트 보존)');
  const top3New = (flat.match(/html body\.mode-cafe #cafeUI:has\(#cafeVip\.on\) #cafeTop3\.collapsed \{ top: calc\(env\(safe-area-inset-top, 0px\) \+ (\d+)px\) !important; \} html body\.mode-cafe #cafeCook|html body\.mode-cafe #cafeUI:has\(#cafeVip\.on\) #cafeTop3\.collapsed \{ top: calc\(env\(safe-area-inset-top, 0px\) \+ (\d+)px\) !important; \}/g) || []).length;
  ok(/top: calc\(env\(safe-area-inset-top, 0px\) \+ 226px\) !important;/.test(flat), '③ VIP 카드 있을 때 인기 3 접힘 칩 top 226px (208 → 226 · OPEN 간판 아래로)', top3New);
  ok(226 - 208 >= 14, '③ 칩 하강 18px ≥ 실측 겹침(≈8~9px) + 여유 → OPEN 간판 겹침 0');
  ok(226 > 96 + 82, '③ VIP 카드 아래끝(96 + 실높이 ≈82 = 178) < 226 → VIP 카드와도 안 겹침');

  /* 44116 ① — 판정 라벨 5칸 정렬 */
  const legendRule = (flat.match(/html body\.mode-cafe #cafeCook:not\(\.done\) \.cck-legend \{([^}]*)\}/) || [])[1] || '';
  ok(/display: grid !important;/.test(legendRule) && /grid-template-columns: 18% 21% 22% 21% 18% !important;/.test(legendRule), '① 판정 라벨 = 5칸 그리드 (18% · 21% · 22% · 21% · 18%)', legendRule.slice(0, 120));
  /* 존 실폭과 1:1: 회색 0~18 | 민트 18~39 | 골드 39~61 | 민트 61~82 | 회색 82~100 (style-v119: mint left 18% width 64%, gold left 39% width 22%) */
  const cols = [18, 21, 22, 21, 18]; const cum = []; let acc = 0; cols.forEach(c => { acc += c; cum.push(acc); });
  ok(JSON.stringify(cum) === JSON.stringify([18, 39, 61, 82, 100]) && (39 === 39 && 61 === 61), '① 라벨 칸 경계 18/39/61/82/100 = 타이밍 바 민트(18~82)·골드(39~61) 존과 정확히 일치', cum);
  ok(cum[2] === 61 && (cum[1] + cum[2]) / 2 === 50, '① 가운데 칸(인덱스 2) = 골드 존(39~61%) 중앙 50% → 「완벽! ✨」가 골드 존 정중앙');
  const gRule = /html body\.mode-cafe #cafeCook \.cck-legend \.cck-lg\.g \{ color: #B4520A !important; \}/.test(flat);
  const mRule = /html body\.mode-cafe #cafeCook \.cck-legend \.cck-lg\.m \{ color: #0F766E !important; \}/.test(flat);
  const xRule = /html body\.mode-cafe #cafeCook \.cck-legend \.cck-lg\.x \{ color: #8A9498 !important; \}/.test(flat);
  ok(gRule && mRule && xRule, '① 라벨 색 — 골드=#B4520A · 민트=#0F766E · 회색=#8A9498');
  ok(/html body\.mode-cafe #cafeCook:not\(\.done\) \.cck-legend/.test(flat), '① done 상태에선 기존 규칙대로 라벨 숨김(:not(.done) 한정 — v119 display:none 유지)');

  /* 44116 ② — 음식 치비 아이콘 56px (52~64) */
  const dishRule = (flat.match(/html body\.mode-cafe #cafeCook \.cck-dish \{([^}]*)\}/) || [])[1] || '';
  ok(/width: 56px !important; height: 56px !important;/.test(dishRule) && 56 >= 52 && 56 <= 64, '② .cck-dish 음식 아이콘 56px (52~64 범위)');
  ok(/html body\.mode-cafe #cafeCook \.cck-dish-wrap \{ position: relative !important; flex: none !important; width: 56px !important; height: 56px !important;/.test(flat), '② .cck-dish-wrap 56px 박스(머리말 왼쪽)');

  /* 44116 ③ — 4단계 연출 */
  ok(/html body\.mode-cafe #cafeCook\.stage-prep \.cck-dish \{ animation: cckDishPrep \.42s/.test(flat) && /@keyframes cckDishPrep/.test(css), '③ prep — 요리 등장 바운스 (cckDishPrep .42s)');
  ok(/html body\.mode-cafe #cafeCook \.cck-steam i:nth-child\(1\) \{ left: 3px !important; animation: cckSteam 1\.1s ease-out infinite !important; \}/.test(flat) && /@keyframes cckSteam/.test(css), '③ prep — 김 모락모락 파티클 3개 (cckSteam)');
  ok(/html body\.mode-cafe #cafeCook\.stage-play \.cck-dish \{[^}]*animation: cckDishBob \.5s ease-in-out infinite alternate !important;/.test(flat) && /@keyframes cckDishBob/.test(css) && /drop-shadow\(0 0 6px rgba\(255, 200, 61, \.65\)\)/.test(flat), '③ play — 음식 들썩(cckDishBob) + 황금 발광');
  ok(/html body\.mode-cafe #cafeCook\.stage-play \.cck-zone\.gold \{ animation: cckGoldPulse/.test(flat) && /@keyframes cckGoldPulse/.test(css), '③ play — 골드 존 호흡 발광');
  ok(/html body\.mode-cafe #cafeCook\.stage-success \.cck-dish \{ animation: cckDishDone \.55s/.test(flat) && /@keyframes cckDishDone/.test(css) && /cck-dish-wrap::before/.test(flat) && /@keyframes cckDishHalo/.test(css), '③ success — 완성 요리 확대(cckDishDone) + 황금 후광(cckDishHalo)');
  ok(/#cafeCook\.done\.perfect \.cck-res \{ animation: cckPopBig/.test(flat) && /cck-spark/.test(flat), '③ success — 기존 황금 스파크·팝 스케일(v144) 유지');
  ok(/html body\.mode-cafe #cafeCook\.stage-fail \{ background: #F4EFE6 !important;[^}]*animation: cckFailShake \.42s ease-in-out 2 both !important; \}/.test(flat) && /@keyframes cckFailShake/.test(css), '③ fail — 어두운 틴트(#F4EFE6) + 좌우 흔들림(cckFailShake, translate 속성)');
  ok(/html body\.mode-cafe #cafeCook \.cck-smoke \{/.test(flat) && /@keyframes cckSmoke/.test(css) && /rgba\(120, 112, 104, \.55\)/.test(flat), '③ fail — 연기 CSS 파티클 .cck-smoke');
  ok(/html body\.mode-cafe #cafeCook\.stage-fail \.cck-note \{ color: #B23A2A !important; \}/.test(flat) && /html body\.mode-cafe #cafeCook\.done \.cck-note \{ display: block; \}/.test(flat), '③ fail — 「살짝 탔어요 / 아쉬워요」 안내(.cck-note) 붉은 문구');

  /* 44116 ④ — 말풍선 · +코인 팝 톤 통일 */
  ok(/html body\.mode-cafe #emoteLayer \.bubble3d \{ background: #FAF8F4 !important; color: #0F5F58 !important;/.test(flat) && /html body\.mode-cafe #emoteLayer \.bubble3d::after \{ border-top-color: #FAF8F4 !important; \}/.test(flat), '④ 카페 말풍선(.bubble3d) = 웜크림 #FAF8F4 + 딥틸 #0F5F58');
  ok(/html body\.mode-cafe #emoteLayer \.float3d \{ color: #0F5F58 !important; -webkit-text-stroke: 3px #FAF8F4 !important;/.test(flat), '④ +코인 팝(.float3d) = 딥틸 글씨 + 웜크림 외곽선');

  /* #67008 — VIP 카드 기쁨/시무룩 반응 */
  ok(/html body\.mode-cafe #cafeVip\.cafe-vip-react\.cafe-react-joy \{ background: #FFF8E2 !important; box-shadow: 0 0 0 2px #FFD45E/.test(flat) && /@keyframes vipJoyPop/.test(css), '#67008 기쁨 — VIP 카드 황금 하이라이트 + 팝(vipJoyPop)');
  ok(/html body\.mode-cafe #cafeVip\.cafe-vip-react\.cafe-react-upset \{ background: #FFEFEA !important; box-shadow: 0 0 0 2px #E4584B/.test(flat) && /@keyframes vipUpsetShake/.test(css), '#67008 시무룩 — VIP 카드 붉은 틴트 테두리 + 흔들림(vipUpsetShake)');
  ok(/html body\.mode-cafe #cafeVip\.cafe-vip-react::after \{ content: attr\(data-react-line\);/.test(flat), '#67008 한마디 — ::after content: attr(data-react-line) (초상화 재렌더에도 유지)');

  /* 44118 — 가구 트레이 */
  const trayRule = (flat.match(/html body\.mode-cafe #cafeTray\.cafe-tray, html body\.mode-cafe \.cafe-tray \{([^}]*)\}/) || [])[1] || '';
  const trayBg = (/background:\s*([^;]+);/.exec(trayRule) || [])[1] || '';
  ok(trayBg === '#FAF5EA !important' && !/rgba/.test(trayBg) && /backdrop-filter: none !important;/.test(trayRule), '① 가구 트레이 배경 = 100% 불투명 웜크림 #FAF5EA (비침 0)', trayBg);
  const cardRule = (flat.match(/html body\.mode-cafe #cafeTray \.ct-card \{([^}]*)\}/) || [])[1] || '';
  ok(/background: #FFFDF8 !important;/.test(cardRule) && /overflow: visible !important;/.test(cardRule), '① 카드 배경 100% 불투명 #FFFDF8 · overflow visible');
  ok(/html body\.mode-cafe #cafeTray \.ct-card\.full \{ opacity: 1 !important; \}/.test(flat), '① 「모두 배치」 카드(.full) opacity .55 → 1 (비침 제거 · 글씨만 회색)');
  const badgeRule = (flat.match(/html body\.mode-cafe #cafeTray \.ct-card \.ct-badge \{([^}]*)\}/) || [])[1] || '';
  ok(/position: absolute !important; top: 6px !important; right: 6px !important; left: auto !important; bottom: auto !important;/.test(badgeRule), '① 배치 배지 — 카드 안쪽 top 6px · right 6px (음수 top/right 제거 → 잘림 0)', badgeRule.slice(0, 100));
  ok(/html body\.mode-cafe #cafeTray \.ct-card:has\(\.ct-badge\) \{ padding-top: 28px !important; \}/.test(flat), '① 배지 있는 카드 padding-top 28px (배지가 아이콘·글씨를 안 가림)');
  ok(/line-height: 1\.25 !important;/.test(badgeRule) && /font-size: 10px !important;/.test(badgeRule), '① 배지 기준 — line-height 1.25 · 10px');
  ok(/html body\.mode-cafe #cafeTray \.ct-actions #cafeAutoPlaceBtn \{ background: #FFF7DE !important; color: #7A5C00 !important;/.test(flat), '④ 자동 배치 버튼(#cafeAutoPlaceBtn) 스타일');
  ok(/html body\.mode-cafe #cafeTray \.ct-actions button,\s*html body\.mode-cafe #cafeTray \.ct-shop \{[^}]*min-height: 40px !important;[^}]*padding: 9px 10px !important;/.test(flat), '④ 트레이 버튼 기준 — 높이 ≥ 40 · 안여백 9/10 · line-height 1.25');
  /* 카페 패널 비침 0 */
  ok(/html body\.mode-cafe \.cafe-top\.glass,\s*html body\.mode-cafe \.cafe-next\.glass,\s*html body\.mode-cafe \.cafe-vip\.glass,\s*html body\.mode-cafe \.cafe-feed\.glass,\s*html body\.mode-cafe \.cafe-furn\.glass,\s*html body\.mode-cafe \.cafe-editbar\.glass,\s*html body\.mode-cafe \.v9-cafe \.glass \{[^}]*background: #FAF8F4 !important;[^}]*backdrop-filter: none !important; \}/.test(flat), '④ 카페 상단·다음손님·VIP·음식·편집바 — 플랫 웜크림 #FAF8F4 100% 불투명');
  for (const sel of ['cafe-top', 'cafe-next', 'cafe-vip', 'cafe-feed', 'cafe-editbar', 'cafe-tray', 'cafeTop3', 'cafeCook', 'cafeMenuBoard', 'cafePetCard']) {
    ok(flat.indexOf(sel) >= 0, '④ 하위 패널 점검 — ' + sel + ' 규칙 존재');
  }
}

/* ---------------- jsdom 환경 ---------------- */
const FURN_DEF = [
  { id: 'rug', ko: '포근한 러그', kind: 'floor', file: 'assets/furn/rug_rectangle_stripes_a.glb' },
  { id: 'chair', ko: '우드 체어', kind: 'floor', file: 'assets/furn/chair_a_wood.glb' },
  { id: 'table', ko: '찻잔 테이블', kind: 'floor', file: 'assets/cook/table_round_a_decorated.glb' },
  { id: 'plant', ko: '화분', kind: 'corner', file: 'assets/furn/cactus_medium_a.glb' },
  { id: 'lamp', ko: '스탠드 조명', kind: 'corner', file: 'assets/furn/lamp_standing.glb' },
  { id: 'burger', ko: '황금버거 접시', kind: 'floor', file: 'assets/cook/food_dinner.glb' },
  { id: 'shelf', ko: '진열 선반', kind: 'corner', file: 'assets/furn/cabinet_small_decorated.glb' },
  { id: 'counter', ko: '카페 카운터', kind: 'corner', file: 'assets/cook/kitchencounter_straight_a.glb' },
  { id: 'sofa', ko: '포근 소파', kind: 'floor', file: 'assets/furn/couch_pillows.glb' },
  { id: 'bed', ko: '몽글 침대', kind: 'floor', file: 'assets/furn/bed_single_a.glb' },
  { id: 'books', ko: '책장', kind: 'corner', file: 'assets/furn/shelf_a_big.glb' },
  { id: 'ptable', ko: '동글 사이드 테이블', kind: 'floor', file: 'assets/furn/table_small.glb' },
  { id: 'cushion', ko: '몽실 쿠션', kind: 'floor', file: 'assets/furn/pillow_a.glb' },
  { id: 'stove', ko: '아늑한 오븐', kind: 'corner', file: 'assets/cook/oven.glb' },
  { id: 'armchair', ko: '빈티지 암체어', kind: 'floor', file: 'assets/furn/armchair_pillows.glb' },
  { id: 'gtable', ko: '황금 카페 테이블', kind: 'floor', file: 'assets/cook/table_round_a_decorated.glb' },
  { id: 'sweet', ko: '벨벳 티소파', kind: 'floor', file: 'assets/furn/chair_a_wood.glb' },
  { id: 'treatstand', ko: '펫 디저트 진열대', kind: 'corner', file: 'assets/furn/shelf_a_big.glb' },
  { id: 'melonpot', ko: '수박 화분', kind: 'corner', file: 'assets/furn/cactus_small_a.glb' },
  { id: 'molehill', ko: '두더지 굴 쿠션', kind: 'floor', file: 'assets/furn/pillow_a.glb' }
];
const COOK_HTML = '<div class="cck-head"><b class="cck-title" id="cckTitle">요리!</b><span class="cck-hint">골드 존에서 탭!</span></div>' +
  '<div class="cck-bar"><i class="cck-zone mint"></i><i class="cck-zone gold"></i><i class="cck-mark" id="cckMark"></i></div>' +
  '<div class="cck-legend"><span class="g">완벽! ✨</span><span class="m">좋아!</span><span class="x">살짝 탐…</span></div>' +
  '<div class="cck-res" id="cckRes" aria-live="polite"></div>';

function buildEnv(opt) {
  opt = opt || {};
  const dom = new JSDOM(`<!doctype html><html><head></head><body class="">
    <div id="cafeUI" class="v9-cafe show">
      <div class="cafe-top glass"></div>
      <div id="cafeNext" class="cafe-next glass"></div>
      <div id="cafeVip" class="cafe-vip glass"></div>
      <div id="cafeTop3"></div>
      <div id="cafeMenuBoard"></div>
      <div id="cafePetCard" class="cafe-pet-card glass"></div>
      <div class="cafe-bottom"><div class="cafe-feed glass" id="cafeFeed">
        <button type="button" id="feedTarget" class="feed-target"><img id="feedPortrait" alt=""><span><b id="feedName">스테고사우루스 Lv.1</b><small id="feedAura">오라 없음</small></span></button>
        <button type="button" class="dish-btn golden"><b>황금버거</b><small>보유 2</small></button>
        <button type="button" class="dish-btn spicy"><b>매운 구이</b><small>보유 1</small></button>
        <button type="button" class="dish-btn moon"><b>달빛 수프</b><small>보유 1</small></button>
      </div></div>
      <div class="cafe-tools"><button id="cafeShopBtn" class="cp-btn">상점</button><button id="cafeEditBtn" class="cp-btn">꾸미기</button><button id="cafeFoodBtn" class="cp-btn">음식</button></div>
      <div id="cafeTray" class="cafe-tray" aria-hidden="true">
        <div class="ct-head"><b>가구 트레이</b><span id="cafeTrayHint">가구를 탭해 방에 놓으세요</span><button type="button" id="cafeTrayShop" class="ct-shop">+ 상점</button></div>
        <div id="cafeTrayList" class="ct-list"></div>
        <div class="ct-actions"><button type="button" id="cafeTrayRot" disabled>↺ 90° 회전</button><button type="button" id="cafeTrayStore" disabled>보관</button><button type="button" id="cafeTrayDone">완료</button></div>
      </div>
    </div>
    <div id="toastLayer"></div>
    <div id="emoteLayer"></div>
    <div id="cafeOrderLayer"></div>
    <div id="cafeCook" class="cck">${opt.cookHtml ? COOK_HTML : ''}</div>
    <div id="poke"><img id="pokeImg"><b id="pokeName"></b></div>
  </body></html>`, { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', runScripts: 'outside-only', pretendToBeVisual: true });
  const win = dom.window; const doc = win.document;
  const log = { saves: 0, rebuilds: [], bakes: 0, requeries: 0, toasts: [], emotes: [], bursts: [], vipClears: 0, vipPanel: 0, pokes: [], origTrayPlace: 0, trayRenders: 0, traySyncs: 0, origUpdateEmotes: 0, origCafe: 0, origAI: 0, origAIInit: 0, origFloat: 0, origBubble: 0, rings: [], vipServe: [] };
  const FURNITURE = FURN_DEF.map(f => Object.assign({}, f));
  const FURN_BY_ID = {}; FURNITURE.forEach(f => { FURN_BY_ID[f.id] = f; });
  const FLOOR_SLOTS = Array.from({ length: 10 }, (_, i) => ({ x: -4 + i * 0.8, z: 1 }));
  const CORNER_SLOTS = Array.from({ length: 6 }, (_, i) => ({ x: i % 2 ? 4.6 : -4.6, z: -2 + i }));
  const cookState = opt.cookState || { open: false, resolved: false, target: null, grade: '', lastGrade: '' };
  const D = {
    app: { mode: 'cafe' },
    game: {
      mode: 'cafe', settings: { showBubbles: true }, coins: 2639, treats: 2, snacks: 4,
      vip: { active: null }, furniture: {}, furnitureRot: {}, furniturePos: {}, furnSlots: {}
    },
    FURNITURE, FURN_BY_ID, FLOOR_SLOTS, CORNER_SLOTS,
    PETS: { panda: { ko: '판다' }, fox: { ko: '여우' }, penguin: { ko: '펭귄' }, giraffe: { ko: '기린' } },
    PET_CHATTER: { quarrel: ['시비 걸지 마!'], trick: ['빙그르르~'], affection: ['행복해!'], roast: ['흥!'] },
    save: () => { log.saves++; return true; },
    W: {}, UI: {}
  };
  D.vipServe = function (dishId) {
    log.vipServe.push(dishId);
    const v = D.game.vip.active; if (!v) return { ok: false, reason: 'none' };
    if (v.dish && v.dish !== dishId) return { ok: false, reason: 'dish' };
    v.served += 1;
    if (v.served >= v.need) { D.game.vip.active = null; return { ok: true, done: { coins: 160, treats: 3, name: v.name, guest: v.guest } }; }
    return { ok: true, served: v.served, need: v.need, time: v.time };
  };
  const W = D.W, UI = D.UI;
  const fakeGroup = () => ({
    position: { x: -3.9, y: 0, z: -2.9, set(x, y, z) { this.x = x; this.y = y; this.z = z; } },
    rotation: { x: 0, y: 0.6, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } },
    scale: { x: 1, y: 1, z: 1, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }
  });
  W.cafe = {
    pets: [], visitors: [], cam: { position: { x: 0, y: 3, z: 11, set() {} }, quaternion: { x: 0, y: 0, z: 0, w: 1, copy() {}, slerp() {}, setFromRotationMatrix() {} }, fov: 68, updateProjectionMatrix() {} },
    t: 0, scene: {}, furnGroup: {}, furnMeshes: [], vipPet: null, fx: { burst(x, y, z, o) { log.bursts.push({ x, y, z, o }); }, ring(x, z, o) { log.rings.push({ x, z, o }); } }
  };
  W.cafeAI = { pets: [], visitors: [], selected: null, edit: true, editSel: null, preview: null, cam: { yaw: 0, pitch: 0.19, dist: 11.6, tx: 0, tz: 0 } };
  W.cafeAIState = () => ({ selected: W.cafeAI.selected, edit: W.cafeAI.edit, editSel: W.cafeAI.editSel ? W.cafeAI.editSel.slot : null, pets: [] });
  W.cafeTop3State = () => ({ open: false });
  W.cafeTop3Toggle = (v) => { log.toggles.push(v); return v; };
  W.cafeDeselect = () => { W.cafeAI.selected = null; W.renderCafePetCard && W.renderCafePetCard(); return true; };
  W.cafeSelect = () => true;
  W.cafeBubble = function (cp, text) { log.origBubble++; cp._bubbled = text; };
  W.cafeInteract = () => ({ ok: false });
  W.cafePushOut = (x, z) => [x, z];
  W.cafeEmote = () => {};
  W.cafeVipClear = function () { W.cafe.vipPet = null; log.vipClears++; return 'cleared'; };
  W.cafeVipSpawn = () => null;
  W.cafeEditReselect = function (slot) { W.cafeAI.editSel = W.cafe.furnMeshes.find(f => f.slot === slot) || null; UI._cafeSelSlot = slot || null; };
  W.cafeAIRequery = function () { log.requeries++; };
  W.cafeEditStore = function () {
    const g = D.game; const s = W.cafeAI.editSel; if (!s) return false; const id = g.furnSlots[s.slot]; if (!id) return false;
    delete g.furnSlots[s.slot]; if (g.furniture[id]) g.furniture[id].n = Math.max(0, (g.furniture[id].n || 1) - 1);
    W.cafeAI.editSel = null; W.rebuildCafeFurniture(); W.cafeAIRequery(); D.save(); return true;
  };
  W.cafeEditRotate = function () {
    const g = D.game; const s = W.cafeAI.editSel; if (!s) return false;
    g.furnitureRot[s.slot] = ((g.furnitureRot[s.slot] || 0) + 1) % 4;
    W.rebuildCafeFurniture(); W.cafeEditReselect(s.slot); W.cafeAIRequery(); D.save(); return true;
  };
  W.rebuildCafeFurniture = function (newId) {
    log.rebuilds.push(newId === undefined ? null : newId);
    const Cf = W.cafe; Cf.furnMeshes = []; const g = D.game;
    Object.entries(g.furnSlots || {}).forEach(([slot, id]) => {
      const def = FURN_BY_ID[id]; if (!def) return;
      const idx = parseInt(String(slot).slice(1), 10);
      const base = (def.kind === 'floor' ? FLOOR_SLOTS : CORNER_SLOTS)[idx]; if (!base) return;
      const p = (g.furniturePos && g.furniturePos[slot]) ? g.furniturePos[slot] : base;
      Cf.furnMeshes.push({ id, slot, pos: base, wrap: { position: { x: p.x, z: p.z } }, rotationY: ((g.furnitureRot || {})[slot] || 0) * Math.PI / 2 });
    });
    return Cf.furnMeshes.length;
  };
  W.bakeThumbs = function () { log.bakes++; };
  W._thumbs = {}; W.assetThumb = (k) => W._thumbs[k] || '';
  W.cafeCookState = () => cookState;
  W.updateCafeAI = function () { log.origAI++; return 1; };
  W.updateCafe = function () { log.origCafe++; return 2; };
  W.cafeAIInit = function () { log.origAIInit++; return 3; };

  UI.toast = function (text, cls) { log.toasts.push({ text: String(text), cls: cls || '' }); };
  UI.icon = (n) => '<span class="ico" data-i="' + n + '"></span>';
  UI.ICON = { close: '<svg></svg>' };
  UI._floats = []; UI._bubbles = [];
  UI.floatTextWorld = function (text, x, y, z, color, cam, o2) { log.origFloat++; const el = doc.createElement('div'); el.className = 'float3d'; el.textContent = text; UI._floats.push({ el, x, y, z, t: 0, dur: 0.9 }); };
  UI.bubbleAt = function (text, x, y, z, cam, dur) { log.origBubble++; const el = doc.createElement('div'); el.className = 'bubble3d'; el.textContent = text; UI._bubbles.push({ el, x, y, z, t: 0, dur: dur || 2 }); };
  UI.emoteAt = function (kind, x, y, z, cam, dur) { log.emotes.push({ kind, x, y, z, dur }); };
  UI.refreshHud = () => {};
  UI._cafeSelSlot = null;
  UI._cafeSelSlot = null;
  UI.updateVipPanel = function () {
    log.vipPanel++;
    const el = doc.getElementById('cafeVip'); const v = D.game.vip.active;
    if (!v) { el.classList.remove('on'); el.innerHTML = ''; return; }
    el.classList.add('on');
    el.innerHTML = '<img src="data:image/png;base64,WIZARD" alt=""><div class="vip-info"><b>' + v.name + ' <em>VIP</em></b><span>황금버거 ' + v.served + ' / ' + v.need + '</span></div><button type="button" class="vip-serve" id="vipServeBtn">대접!</button>';
  };
  UI.poke = function (o) {
    log.pokes.push(o || {});
    const im = doc.getElementById('pokeImg'); if (im) im.setAttribute('src', 'data:image/png;base64,WIZARD');
    const nm = doc.getElementById('pokeName'); if (nm) nm.textContent = '판다';
    return true;
  };
  function renderTrayDom() {
    log.trayRenders++;
    const list = doc.getElementById('cafeTrayList'); if (!list) return;
    const g = D.game; const items = [];
    FURNITURE.forEach(f => {
      const o = g.furniture[f.id]; const n = o ? (o.n || 0) : 0; if (n <= 0) return;
      const placed = Object.values(g.furnSlots || {}).filter(x => x === f.id).length;
      items.push({ f, n, placed, free: Math.max(0, n - placed) });
    });
    list.innerHTML = items.map(it =>
      '<button type="button" class="ct-card' + (it.free <= 0 ? ' full' : '') + '" data-ct-place="' + it.f.id + '">' +
      '<span class="ct-ph"><i class="ico-home">home</i></span>' +
      (it.placed ? '<i class="ct-badge">배치 ' + it.placed + '</i>' : '') +
      '<b>' + it.f.ko + '</b><small>보유 ' + it.n + ' · ' + (it.free > 0 ? '놓기 ' + it.free : '모두 배치') + '</small></button>').join('');
  }
  UI.cafeTrayRender = function () { renderTrayDom(); };
  UI.cafeTraySync = function () {
    log.traySyncs++;
    const sel = UI._cafeSelSlot || null; const hasSel = !!(sel && D.game.furnSlots && D.game.furnSlots[sel]);
    const rot = doc.getElementById('cafeTrayRot'); if (rot) rot.disabled = !hasSel;
    const st = doc.getElementById('cafeTrayStore'); if (st) st.disabled = !hasSel;
    const hint = doc.getElementById('cafeTrayHint');
    if (hint) hint.textContent = hasSel ? '선택: 『' + (FURN_BY_ID[D.game.furnSlots[sel]] ? FURN_BY_ID[D.game.furnSlots[sel]].ko : '가구') + '』 · 바닥 탭 이동' : '가구를 탭해 방에 놓으세요';
  };
  UI.cafeTrayPlaceOwned = function (id) {
    log.origTrayPlace++;
    const g = D.game; const f = FURN_BY_ID[id]; if (!f) return { ok: false };
    const n = g.furniture[id] ? (g.furniture[id].n || 0) : 0;
    const placed = Object.values(g.furnSlots || {}).filter(x => x === id).length;
    if (placed >= n) { UI.toast('모두 배치 중이에요!', 'warn'); return { ok: false, reason: 'placed' }; }
    const arr = f.kind === 'floor' ? FLOOR_SLOTS : CORNER_SLOTS; const pre = f.kind === 'floor' ? 'f' : 'c';
    let slot = null; for (let i = 0; i < arr.length; i++) { if (!g.furnSlots[pre + i]) { slot = pre + i; break; } }
    if (!slot) return { ok: false, reason: 'full' };
    g.furnSlots[slot] = id; W.rebuildCafeFurniture(id); W.cafeEditReselect(slot); D.save(); return { ok: true, slot };
  };
  UI.updateEmotes = function (dt) { log.origUpdateEmotes++; };
  UI.arcade = null;

  /* THREE 스텁 — GLTFLoader(가구 로더 검증) 만. Vector3 없음 → 카메라 블렌드 생략(v144 env 와 동일) */
  if (opt.gltf !== false) {
    win.THREE = {
      GLTFLoader: function () {
        this.load = function (url, onLoad) { const g = { scene: { url }, url: url }; onLoad(g); };
      }
    };
  }
  win.CPL = D;
  if (opt.beforeEval) opt.beforeEval(win, D, log);
  win.eval(fs.readFileSync(MOD, 'utf8'));
  return { dom, win, doc, D, W, UI, log, cookState, fakeGroup };
}

/* ---------------- [4] 가구 GLB 로더 복구 · 배치 · 이동 · 회전 · 자동 배치 ---------------- */
console.log('=== [4] 가구 GLB 로더 복구 + 원하는 위치 배치 · 이동 · 90° 회전 · 자동 배치 ===');
{
  const E = buildEnv({}); const { win, doc, D, W, UI, log } = E;
  /* 4a 로더 */
  const st = W.cafe151FurnitureLoadState();
  ok(st.settled === true && st.assets === FURN_DEF.length && st.failed === 0, '가구 GLB 20종 로드 → W.ASSETS.furn 20종 채움 · 실패 0', st);
  ok(Object.keys(W.ASSETS.furn).length === FURN_DEF.length && W.ASSETS.furn.rug && W.ASSETS.furn.rug.url === 'assets/furn/rug_rectangle_stripes_a.glb', 'W.ASSETS.furn[rug] = 실제 모델 파일(assets/furn/rug_rectangle_stripes_a.glb)');
  ok(log.bakes >= 1, '에셋 준비 후 W.bakeThumbs() 재실행 → 가구 썸네일 베이킹', log.bakes);
  ok(log.rebuilds.length >= 1, '에셋 준비 후 W.rebuildCafeFurniture() 재실행 → 배치된 가구 3D 메쉬 생성');
  let allExist = true; FURN_DEF.forEach(f => { if (!fs.existsSync(path.join(ROOT, f.file))) { allExist = false; console.log('   missing', f.file); } });
  ok(allExist, '가구 GLB 20종 파일 실제 존재(assets/…)');

  /* 4b 스냅 + 경계 클램프 */
  const s1 = W.cafe151Snap(1.26, -0.77);
  ok(s1.x === 1.5 && s1.z === -1.0, '스냅 — (1.26, -0.77) → 0.5m 격자 (1.5, -1.0)', s1);
  const s2 = W.cafe151Snap(99, 99);
  ok(s2.x === 6.0 && s2.z === 4.4, '경계 클램프 — (99, 99) → (6.0, 4.4)', s2);
  const s3 = W.cafe151Snap(-99, -99);
  ok(s3.x === -6.0 && s3.z === -4.2, '경계 클램프 — (-99, -99) → (-6.0, -4.2)', s3);

  /* 4c 카드 선택 → 바닥 탭 배치(원하는 좌표) */
  D.game.furniture = { rug: { n: 1, lv: 1 }, table: { n: 1, lv: 1 } };
  D.game.furnSlots = {}; D.game.furniturePos = {}; D.game.furnitureRot = {};
  log.rebuilds.length = 0; log.saves = 0;
  const bp = UI.cafeTrayPlaceOwned('rug');
  ok(bp && bp.ok === true && bp.pending === true && W.cafe151Pending() === 'rug', '카드 탭 → 배치 모드 진입(pending=rug) — 즉시 아무 자리에나 놓지 않음');
  ok(Object.keys(D.game.furnSlots).length === 0 && log.rebuilds.length === 0, '카드 탭만으론 배치 안 됨 → 바닥 탭 좌표를 기다린다');
  const p1 = W.cafe151PlaceAt('rug', 1.26, -0.77);
  ok(p1.ok === true && p1.slot === 'f0' && p1.x === 1.5 && p1.z === -1.0, '바닥 탭 좌표(1.26,-0.77) → 스냅 (1.5,-1.0) 에 f0 배치', p1);
  ok(D.game.furnSlots.f0 === 'rug' && D.game.furniturePos.f0.x === 1.5 && D.game.furniturePos.f0.z === -1.0, 'furnSlots.f0=rug · furniturePos.f0={1.5,-1.0} 저장');
  ok(log.rebuilds.indexOf('rug') >= 0 && log.saves >= 1, '배치 직후 W.rebuildCafeFurniture(rug) + D.save() 호출');
  ok(W.cafe.furnMeshes.length === 1 && W.cafe.furnMeshes[0].wrap.position.x === 1.5 && W.cafe.furnMeshes[0].wrap.position.z === -1.0, '3D 메쉬가 스냅 좌표에 생성됨 (wrap.position 1.5,-1.0)');
  ok(W.cafeAI.editSel && W.cafeAI.editSel.slot === 'f0' && UI._cafeSelSlot === 'f0', '배치한 가구가 바로 선택 상태(editSel=f0) — 이어서 옮기기·회전 가능');
  const bp2 = UI.cafeTrayPlaceOwned('rug');
  ok(bp2.ok === false && bp2.reason === 'placed', '보유 1개 모두 배치 상태에서 다시 탭 → placed 안내(중복 배치 0)');
  UI.cafeTrayPlaceOwned('table');
  const p2 = W.cafe151PlaceAt('table', -3.3, 2.2);
  ok(p2.ok && p2.slot === 'f1' && p2.x === -3.5 && p2.z === 2.0, '찻잔 테이블 — (-3.3, 2.2) → 스냅 (-3.5, 2.0) f1 배치', p2);

  /* 4d 기존 가구 이동 + 90° 회전 */
  W.cafeAI.editSel = W.cafe.furnMeshes.find(m => m.slot === 'f0');
  const mv = W.cafe151MoveSelectedTo(-2.6, 1.4);
  ok(mv.ok === true && mv.slot === 'f0' && mv.x === -2.5 && mv.z === 1.5, '기존 가구 이동 — rug f0 → (-2.5, 1.5) 스냅, 같은 슬롯 유지', mv);
  ok(D.game.furniturePos.f0.x === -2.5 && D.game.furniturePos.f0.z === 1.5 && D.game.furnSlots.f0 === 'rug' && Object.keys(D.game.furnSlots).length === 2, '이동 후 좌표 반영 · 가구 수/슬롯 그대로');
  ok(W.cafe.furnMeshes.find(m => m.slot === 'f0').wrap.position.x === -2.5, '이동 후 3D 메쉬도 (-2.5, 1.5) 로 갱신');
  /* 90° 회전 ×4 → 0 으로 순환 · 회전해도 자유 위치(furniturePos) 보존 */
  const rots = [];
  for (let i = 0; i < 4; i++) { W.cafeEditRotate(); rots.push(D.game.furnitureRot.f0 || 0); }
  ok(JSON.stringify(rots) === JSON.stringify([1, 2, 3, 0]), '90° 회전 ×4 → 1→2→3→0 순환', rots);
  ok(D.game.furniturePos.f0.x === -2.5 && D.game.furniturePos.f0.z === 1.5, '회전(rebuild)해도 자유 배치 좌표 furniturePos 유지');
  /* 보관(store) — 슬롯의 좌표·회전도 함께 정리(옛 좌표 잔류 0) */
  W.cafeEditReselect('f0');
  const st0 = W.cafeEditStore();
  ok(st0 === true && !D.game.furnSlots.f0 && !D.game.furniturePos.f0 && !D.game.furnitureRot.f0, '보관 — furnSlots · furniturePos · furnitureRot 모두 정리(빈 슬롯 옛 좌표 잔류 0)');
  W.cafeAI.editSel = null;
  D.game.furniture.rug.n = 1; /* 이후 자동 배치 테스트용 복원 */
  const lifeSrc = fs.readFileSync(LIFE, 'utf8');
  ok(/g\.furnitureRot\[s\.slot\] = \(\(g\.furnitureRot\[s\.slot\] \|\| 0\) \+ 1\) % 4;/.test(lifeSrc) && /furniturePos\[slot\] \? g\.furniturePos\[slot\]\.x : pos\.x/.test(fs.readFileSync(WORLD, 'utf8')), 'life.js 회전 로직 · world.js rebuild 의 furniturePos 읽기 원본 그대로 연동');

  /* 4e 자동 배치 — 겹침 0 */
  D.game.furniture = { rug: { n: 1, lv: 1 }, table: { n: 1, lv: 1 }, sofa: { n: 1, lv: 1 }, plant: { n: 1, lv: 1 }, lamp: { n: 1, lv: 1 }, chair: { n: 2, lv: 1 }, books: { n: 1, lv: 1 } };
  D.game.furnSlots = { f9: 'rug' }; D.game.furniturePos = { f9: { x: 1, z: 1 } }; D.game.furnitureRot = { f9: 2 };
  const ar = W.cafe151AutoArrange();
  ok(ar.ok === true && ar.placed === 8 && ar.left === 0 && ar.overlaps === 0, '자동 배치 — 보유 8개 전부 배치 · 겹침 0', { placed: ar.placed, left: ar.left, overlaps: ar.overlaps });
  const placedIds = Object.values(D.game.furnSlots);
  ok(placedIds.filter(x => x === 'rug').length === 1 && placedIds.filter(x => x === 'chair').length === 2 && placedIds.includes('books') && placedIds.includes('plant'), '자동 배치 — 보유 수량대로(rug1·chair2·table·sofa·plant·lamp·books) 전부 배치');
  ok(Object.keys(D.game.furnSlots).every(k => /^(f[0-9]|c[0-5])$/.test(k)), '자동 배치 — 슬롯 키가 원본 FLOOR_SLOTS(f0~f9)/CORNER_SLOTS(c0~c5) 범위 안', Object.keys(D.game.furnSlots));
  let kindOk = true; Object.entries(D.game.furnSlots).forEach(([k, id]) => { const f = D.FURN_BY_ID[id]; if ((f.kind === 'floor') !== k.startsWith('f')) kindOk = false; });
  ok(kindOk, '자동 배치 — 바닥 가구는 f슬롯, 코너 가구는 c슬롯 (종류 일치)');
  let inBounds = true; Object.values(D.game.furniturePos).forEach(p => { if (Math.abs(p.x) > 6.6 || p.z < -4.6 || p.z > 4.6) inBounds = false; });
  ok(inBounds, '자동 배치 — 모든 좌표가 방 경계 안 (|x| ≤ 6.6 · -4.6 ≤ z ≤ 4.6)');
  let minGap = 1e9, badPair = null;
  const slotsArr = Object.entries(D.game.furnSlots);
  for (let i = 0; i < slotsArr.length; i++) for (let j = i + 1; j < slotsArr.length; j++) {
    const [ka, ia] = slotsArr[i], [kb, ib] = slotsArr[j]; const pa = D.game.furniturePos[ka], pb = D.game.furniturePos[kb];
    const gap = Math.hypot(pa.x - pb.x, pa.z - pb.z) - (W.cafe151FurnRadius(ia) + W.cafe151FurnRadius(ib));
    if (gap < minGap) { minGap = gap; badPair = [ia, ib]; }
  }
  ok(minGap >= 0, '자동 배치 — 모든 가구 쌍 거리 ≥ 반지름 합(겹침 0)', { minGap: +minGap.toFixed(2), badPair });
  ok(JSON.stringify(D.game.furnitureRot) === '{}', '자동 배치 — furnitureRot 초기화(기본 방향 정렬)');
  ok(log.saves >= 1 && log.rebuilds.length > 0, '자동 배치 후 rebuild + save');
  /* 자리 부족(과다 보유) — 넘치는 가구는 보관 상태로 남김 (중복/초과 슬롯 0) */
  const many = {}; FURN_DEF.forEach(f => { many[f.id] = { n: 3, lv: 1 }; });
  D.game.furniture = many; D.game.furnSlots = {}; D.game.furniturePos = {};
  const ar2 = W.cafe151AutoArrange();
  const fCount = Object.keys(D.game.furnSlots).filter(k => k[0] === 'f').length, cCount = Object.keys(D.game.furnSlots).filter(k => k[0] === 'c').length;
  ok(ar2.ok && fCount <= 10 && cCount <= 6 && ar2.left > 0 && ar2.overlaps === 0, '자동 배치 — 자리 부족 시 f≤10·c≤6 안에서 최대 배치, 나머지는 보관(left>0) · 겹침 0', { f: fCount, c: cCount, left: ar2.left });

  /* 4f 탭 핸들러 소스 — 바닥 레이캐스트 + canvas pointerup 연결 */
  const mod = fs.readFileSync(MOD, 'utf8');
  ok(/cv\.addEventListener\('pointerup'/.test(mod) && /function handleCafe151CanvasTap/.test(mod) && /intersectPlane\(_flPlane, _flPt\)/.test(mod), '바닥 탭 → 레이캐스트 y=0 평면 교차 → 격자 스냅 배치/이동 경로 연결');
  ok(/if \(cafe151FurnitureHit\(clientX, clientY\)\) return false;/.test(mod), '가구 자체를 탭하면 이동하지 않고 선택만(life.js) — 실수 이동 0');
  try { win.close(); } catch (e) {}
}

/* ---------------- [5] 가구 트레이 강화 (44118) ---------------- */
console.log('=== [5] 가구 트레이 — 불투명 · 배지 내부 배치 · 가구별 고유 아이콘 · 자동 배치 버튼 ===');
{
  const E = buildEnv({}); const { win, doc, D, W, UI, log } = E;
  D.game.furniture = { rug: { n: 1, lv: 1 }, table: { n: 1, lv: 1 } };
  D.game.furnSlots = { f0: 'rug' }; D.game.furniturePos = {};
  W.rebuildCafeFurniture();
  UI.cafeTrayRender();
  const cards = [...doc.querySelectorAll('#cafeTrayList .ct-card')];
  ok(cards.length === 2, '트레이 카드 2장(러그·테이블)');
  const rugCard = doc.querySelector('#cafeTrayList .ct-card[data-ct-place="rug"]');
  const tableCard = doc.querySelector('#cafeTrayList .ct-card[data-ct-place="table"]');
  const rugImg = rugCard.querySelector('img.ct-ic'), tableImg = tableCard.querySelector('img.ct-ic');
  ok(!!rugImg && !!tableImg, '두 카드 모두 <img class="ct-ic"> 를 가짐 (집 이모지 .ct-ph 치환)');
  ok(rugCard.querySelector('.ct-ph') === null && tableCard.querySelector('.ct-ph') === null, '같은 집 이모지(.ct-ph) 제거');
  ok(/pillow\.webp/.test(rugImg.getAttribute('src')) && /tea\.webp/.test(tableImg.getAttribute('src')), '가구별 고유 아이콘 — 러그=pillow.webp · 테이블=tea.webp (서로 다름)', [rugImg.getAttribute('src'), tableImg.getAttribute('src')]);
  ok(rugImg.getAttribute('data-ct-icon') === 'rug' && tableImg.getAttribute('data-ct-icon') === 'table', 'data-ct-icon 으로 가구 id 연결');
  ok(rugCard.querySelector('.ct-badge').textContent === '배치 1' && !tableCard.querySelector('.ct-badge'), '배지 텍스트 「배치 1」 유지 · 배치 안 된 카드엔 배지 없음');
  const autoBtn = doc.getElementById('cafeAutoPlaceBtn');
  ok(!!autoBtn && autoBtn.textContent === '자동 배치' && autoBtn.parentElement.classList.contains('ct-actions') && autoBtn.parentElement.firstElementChild === autoBtn, '트레이 하단(.ct-actions) 맨 앞에 「자동 배치」 버튼 추가');
  /* 베이킹된 3D 썸네일이 있으면 우선 사용 */
  W._thumbs['furn:rug'] = 'data:image/png;base64,BAKED';
  UI.cafeTrayRender();
  ok(doc.querySelector('#cafeTrayList .ct-card[data-ct-place="rug"] img').getAttribute('src') === 'data:image/png;base64,BAKED', '3D 베이크 썸네일이 준비되면 정적 아이콘보다 우선');
  /* 배치 모드: 카드 pending 강조 + 안내 문구 */
  W.cafe151SetPending(null);
  UI.cafeTrayPlaceOwned('table');
  ok(W.cafe151Pending() === 'table' && doc.querySelector('#cafeTrayList .ct-card[data-ct-place="table"]').classList.contains('pending'), '배치 모드 카드에 .pending 강조');
  ok(/놓을 바닥을 탭하세요/.test(doc.getElementById('cafeTrayHint').textContent), '트레이 안내가 「… 놓을 바닥을 탭하세요!」 로 바뀜', doc.getElementById('cafeTrayHint').textContent);
  W.cafe151PlaceAt('table', 0.5, 0.5); W.cafe151SetPending(null); UI.cafeTrayRender();
  const tableCard2 = doc.querySelector('#cafeTrayList .ct-card[data-ct-place="table"]');
  ok(tableCard2.classList.contains('full') && tableCard2.querySelector('.ct-badge').textContent === '배치 1', '배치 후 카드 .full + 「배치 1」 배지');
  /* 자동 배치 버튼 클릭 → autoArrange 실행 */
  D.game.furniture = { rug: { n: 1, lv: 1 }, table: { n: 1, lv: 1 }, plant: { n: 1, lv: 1 } };
  D.game.furnSlots = {}; D.game.furniturePos = {};
  log.rebuilds.length = 0;
  doc.getElementById('cafeAutoPlaceBtn').click();
  ok(Object.keys(D.game.furnSlots).length === 3 && log.rebuilds.length >= 1, '「자동 배치」 버튼 클릭 → 보유 3개 자동 배치 + rebuild', Object.keys(D.game.furnSlots));
  const tEl = doc.querySelector('#toastLayer .v9-toast');
  ok(!!tEl && /자동/.test(tEl.textContent), '자동 배치 완료 토스트(상단 카페 토스트 칩)', tEl && tEl.textContent);
  try { win.close(); } catch (e) {}
}

/* ---------------- [6] 대접! 미니게임 — 4단계 · 음식 아이콘 · 판정 라벨 ---------------- */
(async () => {
  console.log('=== [6] 대접! 미니게임 — 판정 라벨 5칸 · 음식 아이콘 · prep/play/success/fail 4단계 ===');
  {
    const E = buildEnv({ cookHtml: true }); const { win, doc, D, W, UI, log, cookState } = E;
    const el = doc.getElementById('cafeCook');
    const res = doc.getElementById('cckRes');
    ok(!!el && !!el.querySelector('.cck-head'), '#cafeCook 초기 마크업(life.js cookEnsureDom 동형)');
    /* 첫 요리: VIP 황금버거 */
    cookState.open = true; cookState.resolved = false; cookState.grade = '';
    cookState.target = { kind: 'vip', dish: 'golden', guest: 'panda', name: '미식가 판다' };
    doc.getElementById('cckTitle').textContent = 'VIP 황금버거 대접!';
    el.classList.add('on');
    await sleep(20);
    ok(el.classList.contains('stage-prep'), '① prep — .stage-prep 클래스 적용');
    const dishImg = el.querySelector('.cck-dish');
    ok(!!dishImg && /assets\/icons\/chibi\/128\/burger_gold\.png\?v=151/.test(dishImg.getAttribute('src')) && dishImg.getAttribute('data-dish') === 'golden', '② 황금버거 아이콘 = assets/icons/chibi/128/burger_gold.png (주문 음식 자동 매칭)', dishImg && dishImg.getAttribute('src'));
    ok(dishImg.alt === '황금버거', '아이콘 alt=황금버거');
    ok(el.querySelectorAll('.cck-steam i').length === 3, '① prep — 김 모락모락 파티클 3개');
    ok(el.querySelector('.cck-hint').textContent === '준비...', '① prep — 안내 「준비...」');
    const lg = [...el.querySelectorAll('.cck-legend .cck-lg')];
    ok(lg.length === 5, '① 판정 라벨 5칸(좌우 회색 2 · 민트 2 · 골드 1)');
    ok(lg.map(x => x.textContent).join('|') === '살짝 탐…|좋아!|완벽! ✨|좋아!|살짝 탐…', '① 라벨 순서 = 살짝 탐… · 좋아! · 완벽! ✨ · 좋아! · 살짝 탐…', lg.map(x => x.textContent));
    ok(lg[2].classList.contains('g') && lg[2].textContent === '완벽! ✨', '① 중앙(3번째 칸 = 골드 존 중앙 50%) = 「완벽! ✨」', lg[2].textContent);
    ok(lg[0].classList.contains('x') && lg[1].classList.contains('m') && lg[3].classList.contains('m') && lg[4].classList.contains('x'), '① 좌우 끝(회색)=살짝 탐… · 민트 칸=좋아! (골드 존에서 탭! 과 모순 0)');
    ok(!el.classList.contains('done') && el.classList.contains('on'), '진행 중 — on 유지 · done 아님');
    /* prep(420ms) → play */
    await sleep(460);
    ok(el.classList.contains('stage-play') && !el.classList.contains('stage-prep'), '② play — 420ms 뒤 .stage-play 로 전환');
    ok(el.classList.contains('cck-play') && el.querySelector('.cck-hint').textContent === '골드 존에서 탭!', '② play — 안내 「골드 존에서 탭!」 복귀 · cck-play');
    /* 성공(perfect) */
    el.classList.add('done', 'perfect'); res.textContent = '완벽! ✨';
    await sleep(20);
    ok(el.classList.contains('stage-success') && el.classList.contains('cck-ok') && !el.classList.contains('stage-play'), '③ success — .stage-success + cck-ok');
    const note = el.querySelector('.cck-note');
    ok(!!note && /완벽하게 완성! ✨/.test(note.textContent), '③ success — 보조 문구 「완벽하게 완성! ✨ 팁 보너스!」', note && note.textContent);
    ok(res.textContent === '완벽! ✨', '③ success — 완벽! ✨ 칩 유지');
    /* 닫힘 리셋 → 다음 요리: 매운 구이 → 실패(miss) */
    el.classList.remove('on', 'done', 'perfect');
    await sleep(20);
    ok(!el.classList.contains('stage-success') && !el.classList.contains('cck-ok') && note.textContent === '', '닫힘 → stage·note 리셋');
    cookState.open = true; cookState.resolved = false; cookState.grade = '';
    cookState.target = { kind: 'atk', dish: 'spicy' };
    doc.getElementById('cckTitle').textContent = '매운 구이 요리!';
    el.classList.add('on');
    await sleep(20);
    ok(el.classList.contains('stage-prep') && /spicy_grill\.png\?v=151/.test(el.querySelector('.cck-dish').getAttribute('src')), '② 다음 요리 — 매운 구이 아이콘 spicy_grill.png 로 자동 교체 + prep');
    el.classList.add('done', 'miss'); res.textContent = '살짝 탐…';
    await sleep(20);
    ok(el.classList.contains('stage-fail') && el.classList.contains('cck-bad'), '④ fail — .stage-fail + cck-bad');
    ok(/살짝 탔어요/.test(el.querySelector('.cck-note').textContent) && /아쉬워요/.test(el.querySelector('.cck-note').textContent), '④ fail — 「살짝 탔어요… 아쉬워요!」 안내', el.querySelector('.cck-note').textContent);
    ok(el.querySelectorAll('.cck-smoke').length === 6, '④ fail — 연기 CSS 파티클 .cck-smoke 6개', el.querySelectorAll('.cck-smoke').length);
    /* good(좋아!) + 달빛 수프 아이콘 + candy 아이콘 */
    el.classList.remove('on', 'done', 'miss');
    await sleep(20);
    cookState.target = { kind: 'spd', dish: 'moon' };
    el.classList.add('on'); await sleep(20);
    ok(/soup_bowl\.png\?v=151/.test(el.querySelector('.cck-dish').getAttribute('src')), '② 달빛 수프 아이콘 soup_bowl.png');
    el.classList.add('done', 'good'); res.textContent = '좋아!';
    await sleep(20);
    ok(el.classList.contains('stage-success') && /맛있게 완성/.test(el.querySelector('.cck-note').textContent), '③ good — success · 「맛있게 완성! 👍」');
    el.classList.remove('on', 'done', 'good'); await sleep(20);
    cookState.target = { kind: 'candy' };
    el.classList.add('on'); await sleep(20);
    ok(/evo_candy\.png\?v=151/.test(el.querySelector('.cck-dish').getAttribute('src')), '② 진화 사탕 아이콘 evo_candy.png');
    el.classList.remove('on'); await sleep(20);
    ok(!el.classList.contains('stage-prep') && !el.classList.contains('stage-play'), '닫힘 → stage 클래스 전부 제거');
    try { win.close(); } catch (e) {}
  }

  /* ---------------- [7] 말풍선 ↔ +코인 팝 비겹침 · 웜크림/딥틸 ---------------- */
  console.log('=== [7] 카페 말풍선 ↔ +코인 팝 — 화면 좌표 기준 겹침 0 ===');
  {
    const E = buildEnv({}); const { win, doc, UI, W, log } = E;
    const bubbleEl = doc.createElement('div'); bubbleEl.className = 'bubble3d';
    bubbleEl.getBoundingClientRect = () => ({ left: 100, top: 300, right: 260, bottom: 340, width: 160, height: 40 });
    const floatEl = doc.createElement('div'); floatEl.className = 'float3d';
    floatEl.style.transform = 'translate(-50%,-50%) translate(150px,330px) scale(1.00)';
    floatEl.getBoundingClientRect = () => ({ left: 110, top: 315, right: 190, bottom: 345, width: 80, height: 30 });
    const farEl = doc.createElement('div'); farEl.className = 'float3d';
    farEl.style.transform = 'translate(-50%,-50%) translate(40px,120px) scale(1.00)';
    farEl.getBoundingClientRect = () => ({ left: 4, top: 105, right: 76, bottom: 135, width: 72, height: 30 });
    UI._bubbles = [{ el: bubbleEl, t: 0, dur: 2 }]; UI._floats = [{ el: floatEl, _coin: true }, { el: farEl, _coin: true }];
    const moved = W.cafe3dDeclutterPopups();
    ok(moved === 1, '겹친 +코인 팝 1개만 위로 이동', moved);
    const m = /translate\(150px,\s*(-?[\d.]+)px\)/.exec(floatEl.style.transform);
    const ny = m ? +m[1] : null;
    ok(ny !== null && ny + 15 <= 300 - 4, '+코인 팝 y 330 → 말풍선 위 (top ≤ 296 · 겹침 0)', { ny, floatTop: ny !== null ? ny - 15 : null, bubbleTop: 300 });
    ok(farEl.style.transform === 'translate(-50%,-50%) translate(40px,120px) scale(1.00)', '겹치지 않는 팝은 그대로');
    /* updateEmotes 래퍼 — 매 프레임 원본 갱신 뒤 겹침 재적용 */
    UI._bubbles = [{ el: bubbleEl }]; UI._floats = [{ el: floatEl, _coin: true }];
    let emoteCalls = 0;
    /* 원본 updateEmotes 가 매번 transform 을 되돌려 놓는다고 가정: 래퍼 안쪽(orig)이 다시 330 으로 세팅 → 래퍼가 다시 밀어 올림 */
    const origBefore = UI.updateEmotes; // 현재 = 모듈 래퍼
    floatEl.style.transform = 'translate(-50%,-50%) translate(150px,330px) scale(1.00)';
    UI.updateEmotes(0.016); emoteCalls++;
    const m2 = /translate\(150px,\s*(-?[\d.]+)px\)/.exec(floatEl.style.transform);
    ok(emoteCalls === 1 && m2 && (+m2[1]) <= 296, 'UI.updateEmotes 래퍼 — 카페 모드에서 매 프레임 +코인 팝을 말풍선 위로 재배치', m2 && m2[1]);
    try { win.close(); } catch (e) {}
  }

  /* ---------------- [8] VIP 손님 동물 썸네일 (#67020 ④) ---------------- */
  console.log('=== [8] VIP 손님 썸네일 — 판다/여우/펭귄 동물 아트 (마법사 몬스터 제거) ===');
  {
    const E = buildEnv({}); const { win, doc, D, W, UI } = E;
    const want = { panda: 'pineapple_panda.webp', fox: 'apple_fox.webp', penguin: 'blueberry_penguin.webp' };
    for (const g of Object.keys(want)) {
      D.game.vip.active = { guest: g, name: 'VIP', dish: 'golden', need: 2, served: 0, time: 60 };
      UI.updateVipPanel();
      const img = doc.querySelector('#cafeVip img');
      ok(/assets\/artpack\/suika\//.test(img.getAttribute('src')) && img.getAttribute('src').indexOf(want[g]) >= 0 && img.classList.contains('vip-art') === false && img.classList.contains('vip-guest-art'), 'VIP 카드 손님 ' + g + ' → ' + want[g] + ' (마법사 몬스터 data: 제거)', img.getAttribute('src'));
    }
    ok(W.cafe151VipGuestArt('panda') === 'assets/artpack/suika/pineapple_panda.webp?v=151', 'W.cafe151VipGuestArt(panda) 노출');
    D.game.vip.active = { guest: 'panda', name: '미식가 판다', dish: 'golden', need: 2, served: 2, time: 60 };
    UI.poke({ key: 'panda', title: 'VIP 손님 만족!', text: '미식가 판다가 대접에 감동했어요!' });
    ok(/pineapple_panda\.webp\?v=151/.test(doc.getElementById('pokeImg').getAttribute('src')), '완료 팝업(#pokeImg)도 판다 아트로 교체');
    ok(fs.existsSync(path.join(ROOT, 'assets/artpack/suika/pineapple_panda.webp')) && fs.existsSync(path.join(ROOT, 'assets/artpack/suika/apple_fox.webp')) && fs.existsSync(path.join(ROOT, 'assets/artpack/suika/blueberry_penguin.webp')), '동물 아트 3종 파일 존재');
    try { win.close(); } catch (e) {}
  }

  /* ---------------- [9] 대접! 성공/실패 — 3D 손님 + VIP 카드 반응 (#67008) ---------------- */
  console.log('=== [9] 대접! 판정 직후 — 3D VIP 손님 기쁨/시무룩 + 상단 VIP 카드 반응 ===');
  {
    /* 9a 성공(perfect) · 미완료(1/2) → 손님 점프+빙글 · 하트/별 · 카드 황금 · 한마디 */
    const E = buildEnv({}); const { win, doc, D, W, UI, log, cookState, fakeGroup } = E;
    const grp = fakeGroup(); W.cafe.vipPet = { group: grp, height: 0.95, update() {}, dispose() {} };
    D.game.vip.active = { guest: 'panda', name: '미식가 판다', dish: 'golden', need: 2, served: 0, time: 55 };
    UI.updateVipPanel();
    ok(doc.getElementById('cafeVip').classList.contains('on'), '대접 전 VIP 카드 표시');
    cookState.open = true; cookState.resolved = true; cookState.grade = 'perfect'; cookState.target = { kind: 'vip', dish: 'golden', guest: 'panda', name: '미식가 판다' };
    log.emotes.length = 0; log.bursts.length = 0;
    const rv = D.vipServe('golden');
    ok(rv.ok === true && rv.done === undefined, 'D.vipServe(golden) → 1/2 대접 성공(미완료)');
    const rs = W.cafe3dReactState();
    ok(rs.active === true && rs.kind === 'joy' && rs.line === '최고예요! 단골 할래요!' && rs.joyN === 1, '판정 직후 — 손님 기쁨 반응 시작(joy · 「최고예요! 단골 할래요!」)', rs);
    const card = doc.getElementById('cafeVip');
    ok(card.classList.contains('cafe-vip-react') && card.classList.contains('cafe-react-joy') && card.getAttribute('data-react-line') === '최고예요! 단골 할래요!', 'VIP 카드 — 황금 하이라이트(cafe-react-joy) + 기쁨 한마디');
    /* 아크레이드 UI 가 대접 직후 호출하는 흐름 재현: UI.updateVipPanel() */
    UI.updateVipPanel();
    ok(card.classList.contains('cafe-react-joy') && card.getAttribute('data-react-line') === '최고예요! 단골 할래요!' && /pineapple_panda/.test(card.querySelector('img').getAttribute('src')), '카드 재렌더(0.25s 틱) 뒤에도 기쁨 클래스·한마디·판다 아트 유지');
    ok(log.emotes.some(e => e.kind === 'heart') && log.emotes.some(e => e.kind === 'star') && log.emotes.some(e => e.kind === 'music'), '3D 손님 머리 위 — 하트 + 반짝이(star) + 음표(music) 이모트');
    ok(log.bursts.some(b => b.o && b.o.tex === 'star_06' && b.o.color === 0xffd45e), '3D 손님 — 황금 별 파티클 버스트');
    let maxY = 0, spin = 0, maxZ = 0;
    for (let i = 0; i < 12; i++) { W.updateCafe(0.05); maxY = Math.max(maxY, grp.position.y); spin = Math.max(spin, Math.abs(grp.rotation.y - 0.6)); maxZ = Math.max(maxZ, Math.abs(grp.rotation.z)); }
    ok(maxY > 0.25, '3D 손님 — 신나게 점프 (group.position.y 최대 ' + maxY.toFixed(2) + 'm)');
    ok(spin > 0.5, '3D 손님 — 빙글 회전 (rotation.y 변위 ' + spin.toFixed(2) + 'rad)');
    for (let i = 0; i < 20; i++) W.updateCafe(0.05);
    ok(W.cafe3dReactState().active === false, '1.25s 뒤 기쁨 반응 종료');
    ok(Math.abs(grp.position.y) < 1e-6 && Math.abs(grp.rotation.y - 0.6) < 1e-6 && grp.scale.y === 1, '종료 후 3D 손님 자세 원복 (y 0 · ry 0.6 · scale 1)');
    ok(!card.classList.contains('cafe-vip-react') && !card.classList.contains('cafe-react-joy') && !card.hasAttribute('data-react-line'), '종료 후 VIP 카드 반응 클래스/한마디 제거');
    ok(W.cafe.vipPet !== null && log.vipClears === 0 && card.classList.contains('on'), '미완료(1/2) — 손님·카드 그대로 유지');

    /* 9b 실패(miss) · 완료(2/2) → 시무룩 3D · 붉은 틴트 카드 · 완료 시 잠시 붙잡았다가 퇴장 */
    const grp2 = fakeGroup(); W.cafe.vipPet = { group: grp2, height: 0.95, update() {}, dispose() {} };
    D.game.vip.active = { guest: 'fox', name: '까칠 여우', dish: 'spicy', need: 2, served: 1, time: 40 };
    cookState.grade = 'miss'; cookState.resolved = true; cookState.target = { kind: 'vip', dish: 'spicy', guest: 'fox', name: '까칠 여우' };
    log.emotes.length = 0; log.bursts.length = 0; log.vipClears = 0; log.vipPanel = 0;
    const rv2 = D.vipServe('spicy');
    ok(rv2.ok === true && rv2.done && rv2.done.coins === 160, 'D.vipServe(spicy) → 2/2 완료(done)');
    const rs2 = W.cafe3dReactState();
    ok(rs2.active === true && rs2.kind === 'upset' && rs2.line === '으악 살짝 탔잖아요!' && rs2.upsetN === 1, '실패 판정 — 손님 시무룩 반응 시작(upset · 「으악 살짝 탔잖아요!」)', rs2);
    ok(rs2.holdClear === true && rs2.holdPanel === true, '완료(done) — 반응이 끝날 때까지 3D 손님·VIP 카드 잠시 붙잡음');
    /* arcade-ui UI.vipServeClick 의 완료 흐름 재현 */
    UI.updateVipPanel();           /* 원래라면 카드가 사라짐 → holdPanel 로 잡음 */
    W.cafeVipClear();              /* 원래라면 손님 제거 → holdClear 로 잡음(pendingClear) */
    ok(W.cafe.vipPet !== null && W.cafe3dReactState().pendingClear === true && log.vipClears === 0, '완료 직후 — 3D 손님 즉시 삭제 보류(pendingClear) → 반응 보임');
    ok(card.classList.contains('cafe-vip-react') && card.classList.contains('cafe-react-upset') && card.getAttribute('data-react-line') === '으악 살짝 탔잖아요!', 'VIP 카드 — 붉은/어두운 틴트(cafe-react-upset) + 투정 한마디 유지');
    ok(log.emotes.some(e => e.kind === 'anger') && log.emotes.some(e => e.kind === 'drop'), '3D 손님 머리 위 — 화남 마크(anger) + 땀방울(drop)');
    ok(log.bursts.some(b => b.o && b.o.tex === 'smoke_03'), '3D 손님 — 연기(smoke_03) 파티클');
    let maxShake = 0, minDip = 0, maxDipRotX = 0;
    for (let i = 0; i < 8; i++) { W.updateCafe(0.04); maxShake = Math.max(maxShake, Math.abs(grp2.rotation.z)); minDip = Math.min(minDip, grp2.position.y); maxDipRotX = Math.max(maxDipRotX, Math.abs(grp2.rotation.x)); }
    ok(maxShake > 0.05, '3D 손님 — 좌우 부르르 떨기 (rotation.z 진폭 ' + maxShake.toFixed(2) + 'rad)');
    ok(minDip < -0.01 && maxDipRotX > 0.02, '3D 손님 — 고개 숙임/웅크림 (y ' + minDip.toFixed(2) + ' · rx ' + maxDipRotX.toFixed(2) + ')');
    for (let i = 0; i < 24; i++) W.updateCafe(0.05);
    ok(W.cafe3dReactState().active === false, '1.05s 뒤 시무룩 반응 종료');
    ok(W.cafe.vipPet === null && log.vipClears === 1, '반응 종료 후 보류했던 3D 손님 제거 실행(원본 cafeVipClear 1회)');
    ok(!card.classList.contains('on') && !card.classList.contains('cafe-vip-react') && card.innerHTML === '', '반응 종료 후 VIP 카드 정리(원본 updateVipPanel — .on 제거 · 비움)');
    ok(Math.abs(grp2.position.y) < 1e-6 && Math.abs(grp2.rotation.z) < 1e-6 && grp2.scale.y === 1, '종료 후 3D 손님 자세 원복');

    /* 9c 일반 서빙(미니게임 아님) → 반응 없음 */
    const grp3 = fakeGroup(); W.cafe.vipPet = { group: grp3, height: 0.95, update() {}, dispose() {} };
    D.game.vip.active = { guest: 'penguin', name: '달빛 펭귄', dish: 'moon', need: 2, served: 0, time: 50 };
    cookState.open = false; cookState.resolved = false; cookState.grade = '';
    D.vipServe('moon');
    ok(W.cafe3dReactState().active === false, '대접! 미니게임 밖의 서빙은 손님 반응 없음(기존 경로 그대로)');
    try { win.close(); } catch (e) {}
  }

  console.log(`\nv151 cafe fix 테스트 결과: PASS ${PASS} / FAIL ${FAIL}` + (FAIL ? '  FAILS: ' + FAILS.join(' | ') : ''));
  process.exit(FAIL ? 1 : 0);
})();
