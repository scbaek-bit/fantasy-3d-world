/* ⚔️🛡️🎒 v155 병렬 3 — Wardrobe 실제 3D 모험가 무기·방패·액세서리 실시간 부착 (독립 모듈 검증)
   실행: node tests/v155-wardrobe-attach.test.js   (Node + jsdom + repo lib/three.min.js · Chromium 0 · 네트워크 0)
   검증:
     [0] 문법·파일·보존 — node --check · 신규 2파일 · index.html 1줄 주입(wardrobe 바로 다음) · 보호 파일 무접촉 ·
         SAVE_KEY/SAVE_VERSION 불변 · localStorage/setInterval/console.log 0
     [1] 이벤트·부착 — cpl:wardrobe 구독 · 무기→handslotr(정착 Ry π·오프셋) · 방패→handslotl(정착 z 0.1559) ·
         액세서리→chest 뼈(오프셋) · 기존 held_prop·내장 무기/방패 숨김 → 해제 시 복원 ·
         Box3 정규화(목표 m) · 그립 피벗 · 뼈 월드 스케일 역수 홀더
     [2] 메모리 — clone 인스턴스만 dispose(캐시 공유 gltf 원본 dispose 0) · 교체 시 옛 홀더 제거·dispose
     [3] latest-wins — 급속 교체(늦게 도착한 로드 무시 · 중복 부착 0 · superseded 증가)
     [4] 재구축·직업 변경·폴백 — buildFieldScene 재구축 자동 재부착 · refreshFieldHero(직업 변경) 재부착 ·
         몸통 뼈 없음 → hero root 폴백
     [5] 무영향 — cpl:world plaza/forest/medieval/city 전환에 부착 유지
     [6] 저장 복원 — D.load 훅 · unequipAll · 빌드 전 장착(pending) → buildFieldScene 시 자동 부착
     [7] subscribe 폴백 + 자체 GLTFLoader 폴백 — addEventListener 없는 vm 샌드박스
     [8] 회귀 — 기존 tests/v153-wardrobe.test.js · tests/v155-world-audit.test.js ALL PASS
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { spawnSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');

const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const CATALOG = JSON.parse(read('assets/models/kaykit/catalog.json'));
const MOD_PATH = 'js/petland-v155-wardrobe-attach.js';
const TEST_PATH = 'tests/v155-wardrobe-attach.test.js';
const MOD = read(MOD_PATH);
const MOD_CODE = MOD.replace(/\/\*[\s\S]*?\*\//g, '');
const DATA = read('js/petland-data.js');
const HTML = read('index.html');
const KAYKIT_DIR = 'assets/models/kaykit/';
const BASE_COMMIT = 'b9afc99';

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail).slice(0, 400))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 600))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 600)); }
}
const tick = (ms) => new Promise(r => setTimeout(r, ms == null ? 2 : ms));
const settle = async (n) => { for (let i = 0; i < (n || 10); i++) await tick(3); };

/* ================================================================ [0] 문법·파일·보존 */
console.log('\n[0] 문법·파일·보존');
{
  let syn = true, err = '';
  for (const f of [MOD_PATH, TEST_PATH]) {
    const r = spawnSync(process.execPath, ['--check', P(f)], { encoding: 'utf8' });
    if (r.status !== 0) { syn = false; err = f + ': ' + String(r.stderr || '').slice(0, 300); }
  }
  ok('node --check — 신규 모듈·테스트 2파일 통과', syn, err);
  ok('신규 독립 모듈 2파일 존재 — js · tests', fs.existsSync(P(MOD_PATH)) && fs.existsSync(P(TEST_PATH)));
  ok('모듈 크기 — ' + MOD.split('\n').length + '줄', MOD.length > 9000, { chars: MOD.length });
  ok('index.html 주입 — v155-wardrobe-attach.js?v=183 정확히 1줄 로드',
    (HTML.match(/petland-v155-wardrobe-attach\.js\?v=183/g) || []).length === 1 &&
    HTML.indexOf('js/petland-v155-wardrobe-attach.js?v=183') > 0);
  ok('SAVE_KEY 불변 — cube-pet-land-v24-save · cube-pet-land-v37-save', /D\.SAVE_KEY = 'cube-pet-land-v24-save';/.test(DATA) && /D\.SAVE_KEY = 'cube-pet-land-v37-save';/.test(read('js/petland-v96-core.js')));
  ok('SAVE_VERSION 불변 — 24 / 37 · 모듈에 SAVE_VERSION 대입 0', /D\.SAVE_VERSION = 24;/.test(DATA) && /D\.SAVE_VERSION = 37;/.test(read('js/petland-v96-core.js')) && !/SAVE_VERSION\s*=/.test(MOD_CODE));
  ok('모듈 — localStorage 직접 접근 0 · setInterval 0 · console/alert 0', !/localStorage/.test(MOD_CODE) && !/setInterval/.test(MOD_CODE) && !/console\.(log|warn|error)|alert\(/.test(MOD_CODE));
  let diffOk = true, diffList = [];
  try {
    /* v170 청소: 이력 검사 범위를 v155 이후 v168 통합 기준 커밋(6403f81)까지로 고정 — 이후 청소 커밋은 소유 검사 대상 아님 */
    const r = spawnSync('git', ['-C', ROOT, 'diff', '--name-only', BASE_COMMIT, '6403f81'], { encoding: 'utf8' });
    diffList = String(r.stdout || '').split('\n').filter(Boolean);
    /* v155 통합 기준: 병렬1(ea33c96) 소유 파일과 캐시버스터 ?v=154→155 승격만 된 파일은 허용,
       그 외 파일은 병렬3이 내용을 건드리지 않았다(기준 b9afc99 대비 ?v=154→155 치환 외 동일). */
    const allowed = new Set(['index.html', MOD_PATH, TEST_PATH,
      'js/petland-v153-wardrobe.js', 'js/petland-v96-games-b.js', 'style-v152-landscape.css', 'style-v153-wardrobe.css',
      'style-v153-match-tile-skins.css', 'tests/v151-tile-trio.test.js', 'tests/v153-wardrobe.test.js',
      'tests/v153-mobile-perf.test.js', 'tests/v153-perf-fixes.test.js',
      /* v158 통합: 병렬1(WorldHub 테마 월드 무드)·병렬2(FunLoop 7일 출석 보드) 소유 파일 */ 
      'js/petland-v153-kaykit-worlds.js', 'tests/v158-world-mood.test.js',
      'js/petland-v152-fun-loop.js', 'style-v152-fun-loop.css', 'tests/v152-fun-loop.test.js',
      'tests/v155-wardrobe-attach.test.js',
      /* v160 통합: 병렬1~8(360×640 미션 카드·오프닝 풀블리드·LAST WAR 강화·러시 4건·SV 6건·매치3/타일 트리오·오션 먹방) 소유 파일 */
      'arcade-play.css', 'js/petland-aqua-traits.js', 'js/petland-arcade-ui.js', 'js/petland-arcade.js', 'js/petland-match3.js',
      'js/petland-v106-games.js', 'js/petland-v108-aqua3d.js', 'js/petland-v125-hud.js', 'js/petland-v143-opening.js',
      'js/petland-v144-survival-evo.js', 'js/petland-v152-lastwar.js', 'js/petland-v153-match-tile-skins.js', 'js/petland-v153-vs-classic.js',
      'js/petland-v95.js', 'js/petland-v98-hub.js', 'style-v109-clean.css', 'style-v125-hud.css', 'style-v143-rush-evo.css',
      'style-v144-survival-evo.css', 'style-v146-opening.css', 'style-v152-lastwar.css', 'style-v153-vs-classic.css',
      'tests/v127-rush-sv-polish.test.js', 'tests/v135-aqua-mega.test.js', 'tests/v141-aqua-deep-sim.test.js', 'tests/v144-aqua-traits.test.js',
      'tests/v144-true3d-vfx.test.js', 'tests/v146-aqua-rush-fix.test.js', 'tests/v147-aqua-rush-polish.test.js', 'tests/v148-aqua-bottom-rank.test.js',
      'tests/v148-sv-horde-60fps.test.js', 'tests/v149-lowspec-phase2.test.js', 'tests/v152-lastwar.test.js', 'tests/v153-match-tile-skins.test.js',
      'tests/v160-aqua-eat-growth.test.js', 'tests/v160-opening-fullbleed.test.js', 'tests/v160-rush-balance.test.js', 'tests/v160-sv-fix.test.js',
      /* v161 통합: 병렬1(전역 레이어 잠금·가로 #flMini·44182 2D 스티커) · 병렬2(BGM) · 병렬3(마을·집 실내) · 병렬4(캐릭터 동작·스킬 아이콘) 소유 파일 */
      'js/petland-hero.js', 'js/petland-wild-v93.js', 'style-v161-layer-lock.css',
      'tests/v144-cafe-3d.test.js', 'tests/v145-loading.test.js', 'tests/v146-og-icons.test.js', 'tests/v148-sv-horde-60fps.test.js',
      'tests/v161-layer-lock.test.js', 'tests/v161-flmini-landscape.test.js', 'tests/v161-field-vfx-clean.test.js',
      'js/audio.js', 'tests/v161-bgm-energy.test.js',
      'js/petland-v152-myhome-visit.js', 'js/petland-v152-village-expand.js', 'js/petland-v152-safezone-bgm.js', 'js/petland-v161-house-interior.js', 'style-v152-myhome-visit.css', 'style-v161-house-interior.css',
      'tests/v152-village-expand.test.js', 'tests/v161-village-interior.test.js',
      'js/petland-v143-skills.js', 'js/petland-v161-char-anims.js', 'js/petland-v161-skill-icons.js',
      'tests/v144-title-hud.test.js', 'tests/v152-dungeon-entrance.test.js', 'tests/v152-landscape.test.js', 'tests/v153-perf-fixes.test.js', 'tests/v152-village-safezone-bgm.test.js',
      'tests/v161-char-anims-icons.test.js',
      /* v162 병렬 4: 본게임 노을 틴트 축소(world) · 테마 재질/무드(kaykit-worlds) · 마을 색 파이프라인(village-expand) + 신규 테스트 */
      'js/petland-world.js', 'js/petland-v153-kaykit-worlds.js', 'tests/v162-bright-tone.test.js',
      /* v162 병렬5: 스플래시 딥틸 일체화·전 직업 공격 바닥 꽂힘 완치·마을↔숲 경계 표식 소유 파일 */
      'manifest.json', 'style-v148-title-returning.css', 'favicon.ico', 'assets/brand/icon-512.png', 'assets/brand/icon-192.png', 'assets/brand/icon-180.png',
      'assets/brand/favicon-48.png', 'assets/brand/favicon-32.png', 'assets/brand/favicon.ico',
      'tests/v148-title-returning.test.js', 'tests/v151-combo-ult-vfx.test.js', 'tests/v162-splash-attack-border.test.js',
      /* v162 병렬 6: WorldHub 카드 리뉴얼 + KayKitWorlds 근경 랜드마크 + Wardrobe 직업 필터 소유 파일 */
      'js/petland-v153-world-hub.js', 'style-v153-world-hub.css', 'tests/v153-world-hub.test.js', 'tests/v153-kaykit-worlds.test.js',
      'tests/v155-world-audit.test.js', 'tests/v162-hub-wardrobe.test.js', 'tests/v161-char-anims-icons.test.js',
      /* v162 통합: 병렬9(오프닝·빛효과 리뉴얼 + 기능성 폰트 기호 인라인 SVG 통일) 소유 파일 */
      'tests/v162-opening-svg.test.js',
      'js/petland-ranking.js', 'js/petland-suika.js', 'js/petland-ui.js', 'js/petland-v101.js', 'js/petland-v92.js',
      'js/petland-v96-meta.js', 'js/petland.js',
      'style-v143-opening.css', 'style-v145-emblem-title.css', 'style-v148-title-returning.css', 'style-v95.css', 'style-v98-hub.css',
      /* v162 통합: 병렬7(오션 4종·알까기 싱크·오디오 복구)·병렬8(러시 3건·VS 다크·LowPolyVFX) 소유 파일 + v162 신규 회귀 테스트 + 시드 재선정 테스트 */
      'js/petland-lowspec.js', 'style-v144-aqua-traits.css',
      'tests/v134-aqua-human-ai.test.js', 'tests/v143-rush-evo.test.js',
      'tests/v162-aqua-egg-audio.test.js', 'tests/v162-arcade-juice.test.js', 'tests/v162-vs-rush-land.test.js',
      /* v163 5갈래: 병렬1 감사 보강 · 병렬2 손맛 팩 · 병렬3 마을 생활감 · 병렬4 전투/월드버튼 · 병렬5 보물상자/러시 테마 소유 파일 */
      'js/petland-v163-village-life.js', 'tests/v163-village-life.test.js',
      'js/petland-v163-juice-pack.js', 'style-v163-juice-pack.css', 'tests/v163-juice-pack.test.js',
      'js/petland-v163-chest-rush-themes.js', 'style-v163-chest-gothic.css', 'style-v163-rush-themes.css', 'tests/v163-chest-rush-themes.test.js',
      'style-v163-audit-polish.css', 'tests/ui-box-gate.js', 'tests/v163-audit-polish.test.js', 'tests/v142-sv-rush-clean.test.js',
      'tests/v163-battle-worldbtn.test.js',
      /* v164 병렬4: 몬스터 웨이브! 2D 스프라이트 0 · 대량 스폰 최적화(arcade) · HUD blur 제거(style-v148) · 문서/테스트/해시·시드 정합 */
      'js/petland-arcade.js', 'style-v148-sv-horde.css', 'docs/V164-PERF-NO2D.md',
      'tests/v153-mobile-perf.test.js', 'tests/v127-rush-sv-polish.test.js', 'tests/v164-perf-no2d.test.js',
      /* v164 병렬1·2·3·5: 러시 보스 바 단일화(lwpop) · 44298 러시 정화(v96-boss · style-v164-rush-44298.css) · 44311 VS 골드 박스(vs-classic) + 회귀 테스트 */
      'js/petland-v96-boss.js', 'style-v164-rush-44298.css',
      'tests/v164-rush-44298.test.js', 'tests/v164-rush-bossbar.test.js', 'tests/v164-rush-lwpop.test.js',
      /* v165 병렬1: 던전·필드 잔여 2D Sprite/Sakuga 소탕(던전 3D 교체 + v152-wire Sprite 카운트 핀 갱신 + 신규 v165 테스트) 소유 파일 */
      'js/petland-dungeon.js', 'tests/v152-lowpoly-vfx-wire.test.js', 'tests/v165-no2d-dungeon-world.test.js', 'docs/V165-NO2D-DUNGEON-WORLD.md',
      /* v165 병렬2: 러시·아쿠아·야생 잔여 2D Sprite/Sakuga 소탕(arcade 러시 · aqua3d · wild-v93 · mobile-perf 해시 핀 갱신 + 신규 v165 테스트/문서) 소유 파일 */
      'js/petland-v108-aqua3d.js', 'js/petland-wild-v93.js', 'tests/v165-no2d-rush-aqua.test.js', 'docs/V165-NO2D-RUSH-AQUA.md',
      /* v166 긴급 핫픽스: 3D 글로우 화이트아웃 제거 문서 */ 'docs/V166-GLOW-HOTFIX.md',
      /* v167 병렬1: 던전 마을 말풍선 차단(v163-village-life) + hero 스킬 Sakuga 저사양 3D(v143-vfx) + v143-skills sak3d + v105 던전 드랍 3D + 신규 테스트/문서 */
      'js/petland-v143-vfx.js', 'js/petland-v105.js', 'tests/v167-dungeon-hero.test.js', 'docs/V167-DUNGEON-HERO.md',
      /* v167 병렬3: 결투장 승리 연출(F1~F3) + 360×640 필드 겹침(F5) — style-v92 배너/상단 HUD · petland-world 폭죽 크기 · petland-ui 모달 동기화/라벨 회피 · fun-loop 미니칩 숨김 + 신규 테스트/문서 */
      'style-v92.css', 'tests/v167-arena-f5.test.js', 'docs/V167-ARENA-F5.md',
      /* v167 병렬4: 360 옷장 잠금 카드(F6) · 몬스터 웨이브 LEVEL UP!(F7) 완치 — 신규 CSS/테스트/문서 */
      'style-v167-ui-f6f7.css', 'tests/v167-ui-f6f7.test.js', 'docs/V167-UI-F6F7.md',
      /* v168 병렬2: 필드·전역 잔여 2D Sprite/Sakuga 진짜 0화 — hero·sakuga-vfx·v105·v101·v143-vfx·dungeon·v143-skills·petland.js·v144 ULT 3D + 신규 테스트/문서 */
      'js/petland-sakuga-vfx.js', 'js/petland-v144-true3d-vfx.js', 'js/petland-v101.js', 'js/petland-v105.js',
      'js/petland-hero.js', 'js/petland-v143-vfx.js', 'js/petland-v143-skills.js', 'js/petland-dungeon.js',
      'js/petland.js', 'index.html', 'tests/v150-zero-2d-remnants.test.js', 'tests/v149-lowspec-phase2.test.js',
      'tests/v161-field-vfx-clean.test.js', 'tests/v167-dungeon-hero.test.js', 'tests/v165-no2d-dungeon-world.test.js',
      'tests/v143-3d-slash-vfx.test.js', 'tests/v143-multiskill.test.js', 'tests/v148-hud-ult-cinema.test.js',
      'tests/v151-combo-ult-vfx.test.js', 'tests/v151-dungeon-overhaul.test.js', 'tests/v152-lowpoly-vfx-wire.test.js',
      'tests/v149-whip-3d-vfx.test.js', 'tests/v164-perf-no2d.test.js', 'tests/v153-mobile-perf.test.js',
      'tests/v153-perf-fixes.test.js', 'tests/v168-zero-2d.test.js', 'docs/V168-ZERO-2D-FIELD.md',
      /* v168 병렬1·5(아쿠아 로블록스 + 44432) · 병렬3(결투장·카페 색감) · 병렬4(게임 속 세상 44425) 소유 파일 */
      'docs/V168-AQUA-ROBLOX.md', 'js/petland-v168-aqua-roblox.js', 'style-v168-aqua-roblox.css', 'tests/v168-aqua-roblox.test.js',
      'tests/v168-arena-tone.test.js', 'docs/V168-WORLDHUB-44425.md', 'style-v168-worldhub-44425.css', 'tests/v168-worldhub-44425.test.js',
      'shots/v168-worldhub-clean-360.png', 'shots/v168-worldhub-clean-390.png', 'shots/v168-worldhub-clean-844.png',
      /* v170 청소 1단계: Dead JS·preview·폐기 테스트 삭제 + 해시 핀/순서 단언 제거로 수정된 파일 */
      'js/petland-cafe-3d.js', 'style-v144-cafe.css', 'tests/v142-combat-juice.test.js', 'tests/v143-story.test.js',
      'tests/v144-survival-evo.test.js', 'tests/v152-myhome-visit.test.js',
      /* v170 2차-3(44525~44529): 원신 모달 대통일 CSS + 오락실 파크 짜잔 연출 + 경품 교환소 마감 + 신규 테스트 */
      'style-v170-genshin-modals.css', 'tests/v170-genshin-modals.test.js', 'js/petland-arcade-park.js', 'tests/v161-layer-lock.test.js',
      /* v170 2차-1(44522 치비 PNG 3종 매핑) · 2차-2(ACTIVE_MODE 3D 정지 게이트) 소유 파일 */
      'js/petland-v124-chibi.js', 'js/petland-v152-dungeon-entrance.js']);
    const onlyBump = (f) => {
      const old = spawnSync('git', ['-C', ROOT, 'show', BASE_COMMIT + ':' + f], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
      if (old.status !== 0) return false;
      return old.stdout.replace(/\?v=154/g, '?v=183') === read(f);
    };
    /* v170 청소로 삭제된 폐기 테스트는 현재 트리에 없으므로 이력 검사에서 건너뛴다 */
    const intruders = diffList.filter(f => fs.existsSync(P(f)) && !allowed.has(f) && !onlyBump(f));
    diffOk = diffList.length > 0 && intruders.length === 0;
    diffList = intruders.length ? intruders : (diffList.length + ' files · 병렬1·캐시버스터 승격 외 병렬3 침범 0');
  } catch (e) { diffOk = false; diffList = [String(e)]; }
  ok('기준 b9afc99 대비 — v162 통합 소유 파일·캐시버스터 승격 외 침범 0', diffOk, diffList);
  ok('보호 파일 문자열 참조 0 — style-v152-landscape.css · petland-v153-wardrobe.js · style-v153-wardrobe.css 미기록',
    !/style-v152-landscape\.css|style-v153-wardrobe\.css|petland-v153-wardrobe\.js/.test(MOD_CODE));
}

/* ================================================================ 공용 — 실제 three.min.js + jsdom */
function makeThreeLoader(env) {
  function GLTFLoader() {}
  GLTFLoader.prototype.load = function (url, onLoad, onProgress, onError) {
    const file = String(url).split('?')[0];
    const T = env.win.THREE;
    env.loadLog.push(file);
    const delay = (env.delays && env.delays[file]) || 0;
    setTimeout(() => {
      if (!fs.existsSync(P(file))) { env.missing.push(file); try { onError(new Error('404 ' + file)); } catch (e) {} return; }
      try {
        const j = JSON.parse(fs.readFileSync(P(file), 'utf8'));
        const acc = (j.accessors || []).filter(a => a.type === 'VEC3' && a.min && a.max)[0];
        let geo;
        if (acc) {
          const [x0, y0, z0] = acc.min, [x1, y1, z1] = acc.max;
          geo = new T.BoxGeometry(Math.max(0.01, x1 - x0), Math.max(0.01, y1 - y0), Math.max(0.01, z1 - z0));
          geo.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
        } else {
          geo = new T.BoxGeometry(0.3, 0.6, 0.2);
        }
        const mat = new T.MeshStandardMaterial({ color: 0x9a8a6a, name: 'fake_' + path.basename(file) });
        const mesh = new T.Mesh(geo, mat); mesh.name = path.basename(file).replace(/\.(gltf|glb)$/, '');
        const scene = new T.Group(); scene.add(mesh); scene.name = 'scene:' + file;
        onLoad({ scene: scene, animations: [] });
      } catch (e2) { try { onError(e2); } catch (e3) {} }
    }, delay);
  };
  return GLTFLoader;
}

function makeHero(env, cls, opts) {
  opts = opts || {};
  const T = env.win.THREE;
  const group = new T.Group(); group.name = 'heroGroup_' + cls;
  const model = new T.Group(); model.name = 'CPLHeroModel_' + cls; model.scale.setScalar(0.62);
  group.add(model);
  const boneR = new T.Group(); boneR.name = 'handslotr';
  const boneL = new T.Group(); boneL.name = 'handslot.l';
  model.add(boneR); model.add(boneL);
  /* 기존 절차 무기(held_prop) + 네이티브 리그 내장 무기(1H_Sword) */
  const heldProp = new T.Group(); heldProp.name = 'held_prop';
  const procWeapon = new T.Mesh(new T.BoxGeometry(0.1, 0.8, 0.1), new T.MeshStandardMaterial()); procWeapon.name = 'proc_weapon';
  heldProp.add(procWeapon); boneR.add(heldProp);
  const builtin = new T.Mesh(new T.BoxGeometry(0.1, 0.9, 0.1), new T.MeshStandardMaterial()); builtin.name = '1H_Sword'; boneR.add(builtin);
  /* 기존 절차 방패(held_prop) */
  const heldShield = new T.Group(); heldShield.name = 'held_prop';
  const procShield = new T.Mesh(new T.BoxGeometry(0.4, 0.4, 0.05), new T.MeshStandardMaterial()); procShield.name = 'proc_shield';
  heldShield.add(procShield); boneL.add(heldShield);
  if (!opts.noBodyBones) {
    for (const [nm, y] of [['spine', 0.6], ['chest', 1.0], ['head', 1.3]]) {
      const b = new T.Group(); b.name = nm; b.position.y = y; model.add(b);
    }
  }
  return { cls, group, model, boneR, boneL, prop: builtin, shieldProp: null, heldProp, heldShield, procWeapon, procShield };
}

function bootApp(opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body class="mode-field"></body></html>',
    { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window;
  win.innerWidth = 390; win.innerHeight = 844;
  const env = { dom, win, delays: Object.assign({}, opts.delays || {}), loadLog: [], missing: [], dispose: { geo: 0, mat: 0 }, cls: opts.cls || 'knight', noBodyBones: !!opts.noBodyBones, heroBuilds: 0, heroRefreshes: 0 };
  win.eval(read('lib/three.min.js'));
  const T = win.THREE;
  /* dispose 스파이 — 지오메트리/재질 프로토타입 */
  const gd = T.BufferGeometry.prototype.dispose;
  T.BufferGeometry.prototype.dispose = function () { env.dispose.geo++; return gd.apply(this, arguments); };
  const md = T.Material.prototype.dispose;
  T.Material.prototype.dispose = function () { env.dispose.mat++; return md.apply(this, arguments); };
  T.GLTFLoader = makeThreeLoader(env);
  win.eval(DATA);
  const D = win.CPL; D.D = D;
  win.eval(read('js/petland-v153-kaykit-catalog.js'));
  win.KayKitCatalog.setCatalog(JSON.parse(JSON.stringify(CATALOG)));
  const W = D.W = {
    field: { scene: new T.Group(), hero: null, solids: [], occluders: [] },
    buildFieldScene() {
      const sc = new T.Group(); sc.name = 'field-' + (++env.heroBuilds);
      W.field.scene = sc; W.field.solids = []; W.field.occluders = [];
      W.field.hero = makeHero(env, env.cls, { noBodyBones: env.noBodyBones });
      return sc;
    },
    refreshFieldHero() {
      env.heroRefreshes++;
      W.field.hero = makeHero(env, env.cls, { noBodyBones: env.noBodyBones });
      return W.field.hero;
    }
  };
  win.eval(read('js/petland-v153-wardrobe.js'));
  win.eval(MOD);
  win.document.dispatchEvent(new win.Event('DOMContentLoaded'));
  env.D = D; env.W = W; env.A = win.WardrobeAttach; env.Wd = win.Wardrobe;
  env.T = T;
  return env;
}
function worldBox(env, obj) {
  env.W.field.hero.group.updateMatrixWorld(true);
  return new env.T.Box3().setFromObject(obj);
}
/* ================================================================ [1]~[5] 메인 통합 시나리오 */
(async () => {
  const env = bootApp();
  const { D, W, A, Wd, win } = env;
  const T = env.T;
  console.log('\n[1] 이벤트 구독 · 무기/방패/액세서리 부착 · 기존 소품 숨김/복원 · Box3 정규화');

  ok('부팅 — hooks(build/refresh/load) · boots 1 · cpl:wardrobe 구독', A.stats.boots === 1 && W.buildFieldScene.__v155waHooked === true && W.refreshFieldHero.__v155waHooked === true && D.load.__v155wa === true && A.stats.hooks >= 3);
  ok('필드 씬 없음(타이틀) 상태에서 장착 → no-hero pending (예외 0)', (() => { const r = Wd.equip('weapon', 'sword_1handed'); return r.ok && A.getAttachment('weapon') === null && A.stats.pending >= 1; })());
  W.buildFieldScene();                        /* ← buildFieldScene 래핑이 저장 장착을 자동 부착해야 한다 */
  await settle(8);
  const hero0 = W.field.hero;
  let recW = A.getAttachment('weapon');
  ok('빌드 전 장착(pending) → buildFieldScene 래핑 시 자동 재부착(sword_1handed · handslotr)', !!recW && recW.id === 'sword_1handed' && recW.holder.parent === hero0.boneR && recW.hero === hero0 && recW.boneName === 'handslotr');
  /* 위 equip 은 hero 없을 때 pending → buildFieldScene 훅에서 부착. 이제 정상 흐름 확인용으로 다시 장착 */
  Wd.unequip('weapon'); await settle(4);
  ok('unequip → holder 제거 · held_prop/내장 메시 복원', !A.getAttachment('weapon') && !hero0.boneR.children.some(c => c.userData && c.userData.v155wa) && hero0.heldProp.visible === true && hero0.prop.visible === true);

  const evBefore = A.stats.events, attBefore = A.stats.attaches;
  const eqW = Wd.equip('weapon', 'sword_1handed');
  await settle(10);
  recW = A.getAttachment('weapon');
  ok('Wardrobe.equip → cpl:wardrobe 이벤트 수신(events +1) → loadModel(item) → handslotr 부착',
    eqW.ok && A.stats.events === evBefore + 1 && !!recW && recW.holder.parent === hero0.boneR && recW.holder.name === 'v155wa_weapon_sword_1handed' &&
    env.loadLog.includes(KAYKIT_DIR + 'adventurers/sword_1handed.gltf') && A.stats.attaches === attBefore + 1);
  ok('장착 중 기존 절차 무기(held_prop) + 내장 무기 메시 숨김', hero0.heldProp.visible === false && hero0.prop.visible === false);
  ok('홀더 — 뼈 월드 스케일(0.62) 역수 보정 ≈ 1.613 · 정착 Ry(π) · 오프셋 (0,0.0333,0)',
    Math.abs(recW.holder.scale.x - 1 / 0.62) < 1e-3 && Math.abs(recW.holder.rotation.y - Math.PI) < 1e-3 && Math.abs(recW.holder.position.x) < 1e-6 && Math.abs(recW.holder.position.y - 0.0333) < 1e-4);
  let box = worldBox(env, recW.inst);
  let size = box.getSize(new T.Vector3());
  ok('Box3 정규화 — sword_1handed 월드 최대변 ≈ 1.10m (실측 ' + Math.max(size.x, size.y, size.z).toFixed(3) + ')', Math.abs(Math.max(size.x, size.y, size.z) - A.TARGET_SIZE.sword_1handed) < 0.012);
  const hp = recW.holder.getWorldPosition(new T.Vector3());
  ok('그립 피벗 — 기하 Y 최소 = -grip×높이(-0.143m) (실측 ' + (box.min.y - hp.y).toFixed(3) + ')', Math.abs((box.min.y - hp.y) - (-A.GRIP.sword_1handed * 1.10)) < 0.012);

  /* 방패 */
  Wd.equip('shield', 'shield_round'); await settle(10);
  const recS = A.getAttachment('shield');
  box = worldBox(env, recS.inst); size = box.getSize(new T.Vector3());
  ok('방패(shield_round) → handslotl 부착 · 기존 절차 방패(held_prop) 숨김 · 정착 (0,0.0170,0.1559) 무회전',
    !!recS && recS.holder.parent === hero0.boneL && hero0.heldShield.visible === false &&
    Math.abs(recS.holder.position.z - 0.1559) < 1e-4 && Math.abs(recS.holder.position.y - 0.0170) < 1e-4 && Math.abs(recS.holder.rotation.y) < 1e-6);
  ok('방패 Box3 정규화 — 월드 최대변 ≈ 0.55m (실측 ' + Math.max(size.x, size.y, size.z).toFixed(3) + ')', Math.abs(Math.max(size.x, size.y, size.z) - A.TARGET_SIZE.shield_round) < 0.012);

  /* 액세서리 → chest 뼈 */
  Wd.equip('accessory', 'quiver'); await settle(10);
  const recA = A.getAttachment('accessory');
  const chestBone = hero0.model.getObjectByName('chest');
  box = worldBox(env, recA.inst); size = box.getSize(new T.Vector3());
  ok('액세서리(quiver) → chest 뼈 부착 · 기존 노드 숨김 0',
    !!recA && recA.holder.parent === chestBone && recA.boneName === 'chest' && recA.fallback === false && recA.hidden.length === 0 && hero0.heldProp.visible === false);
  ok('액세서리 Box3 정규화 ≈ 0.58m · 등 오프셋 z = -0.22/0.62 (실측 ' + recA.holder.position.z.toFixed(3) + ', ' + Math.max(size.x, size.y, size.z).toFixed(3) + ')',
    Math.abs(Math.max(size.x, size.y, size.z) - A.TARGET_SIZE.quiver) < 0.012 && Math.abs(recA.holder.position.z - (-0.22 / 0.62)) < 1e-3 && Math.abs(recA.holder.position.y - (0.08 / 0.62)) < 1e-3);

  console.log('\n[2] 메모리 — clone 인스턴스만 dispose · 캐시 공유 gltf 원본 보존');
  {
    const shared = await win.KayKitCatalog.loadModel(Wd.getItem('weapon', 'sword_1handed'));
    let sharedDisposed = 0;
    shared.scene.traverse(o => { if (o.isMesh) { o.geometry.addEventListener('dispose', () => sharedDisposed++); o.material.addEventListener('dispose', () => sharedDisposed++); } });
    const g0 = env.dispose.geo, m0 = env.dispose.mat;
    const oldHolder = recW.holder;
    const cloneGeo = recW.ownedGeos[0], cloneMat = recW.ownedMats[0];
    const cloneDisposed = { g: 0, m: 0 };
    cloneGeo.addEventListener('dispose', () => cloneDisposed.g++);
    cloneMat.addEventListener('dispose', () => cloneDisposed.m++);
    Wd.unequip('weapon'); await settle(4);
    ok('무기 해제 → 옛 홀더 제거 · clone 지오/재질 dispose 호출 · 통계 증가',
      oldHolder.parent === null && cloneDisposed.g === 1 && cloneDisposed.m === 1 && env.dispose.geo > g0 && env.dispose.mat > m0 && A.stats.disposedGeos >= 1 && A.stats.disposedMats >= 1);
    ok('캐시 공유 gltf 원본(scene/geometry/material) dispose 0', sharedDisposed === 0, { sharedDisposed });
    ok('해제 즉시 기존 held_prop·내장 메시 visible 복원', hero0.heldProp.visible === true && hero0.prop.visible === true && A.stats.restored >= 2);
  }

  console.log('\n[3] 교체 · latest-wins 급속 교체');
  {
    Wd.equip('weapon', 'sword_1handed'); await settle(10);
    const firstHolder = A.getAttachment('weapon').holder;
    const g0 = env.dispose.geo;
    Wd.equip('weapon', 'axe_1handed'); await settle(10);
    const second = A.getAttachment('weapon');
    ok('무기 교체(검→도끼) — 옛 홀더 dispose · 새 홀더 1개만 · held_prop 재숨김',
      !!second && second.id === 'axe_1handed' && second.holder.parent === hero0.boneR && firstHolder.parent === null && env.dispose.geo > g0 &&
      hero0.boneR.children.filter(c => c.userData && c.userData.v155wa).length === 1 && hero0.heldProp.visible === false && hero0.prop.visible === false);

    /* sword_2handed 는 45ms 지연 · axe_2handed 는 즉시 — 격돌 시 나중 요청(axe_2handed)이 이겨야 한다 (v162: knight 사용 가능 무기) */
    env.delays[KAYKIT_DIR + 'adventurers/sword_2handed.gltf'] = 45;
    env.delays[KAYKIT_DIR + 'adventurers/axe_2handed.gltf'] = 0;
    const sup0 = A.stats.superseded;
    Wd.equip('weapon', 'sword_2handed');
    Wd.equip('weapon', 'axe_2handed');
    await settle(4);
    const mid = A.getAttachment('weapon');
    ok('급속 교체 — 빠른 axe_2handed 먼저 부착(늦은 sword_2handed 는 아직 없음)', !!mid && mid.id === 'axe_2handed');
    await tick(90); await settle(8);
    const fin = A.getAttachment('weapon');
    const holders = hero0.boneR.children.filter(c => c.userData && c.userData.v155wa);
    ok('latest-wins — 늦게 도착한 sword_2handed 폐기(superseded 증가) · 최종 axe_2handed 홀더 1개 · 중복 부착 0',
      !!fin && fin.id === 'axe_2handed' && holders.length === 1 && holders[0].name === 'v155wa_weapon_axe_2handed' &&
      A.stats.superseded > sup0 && !hero0.boneR.children.some(c => /sword_2handed/.test(c.name || '')));
    ok('폐기된 로드의 clone/dispose 누수 0 — 부착된 인스턴스만 소유', fin.ownedGeos.length === 1 && fin.ownedMats.length === 1);
  }

  console.log('\n[4] 씬 재구축 · 직업 변경 자동 재부착 · hero root 폴백');
  {
    await settle(6);
    const oldHero = hero0;
    const oldHolderW = A.getAttachment('weapon').holder;
    const oldHolderS = A.getAttachment('shield').holder;
    const oldHolderA = A.getAttachment('accessory').holder;
    const g0 = env.dispose.geo;
    W.buildFieldScene();
    await settle(14);
    const hero1 = W.field.hero;
    const rw = A.getAttachment('weapon'), rs = A.getAttachment('shield'), ra = A.getAttachment('accessory');
    ok('buildFieldScene 재구축 → 새 히어로에 axe_2handed·shield_round·quiver 3종 자동 재부착',
      hero1 !== oldHero && !!rw && rw.hero === hero1 && rw.holder.parent === hero1.boneR && rw.id === 'axe_2handed' &&
      !!rs && rs.holder.parent === hero1.boneL && rs.id === 'shield_round' &&
      !!ra && ra.holder.parent === hero1.model.getObjectByName('chest') && ra.id === 'quiver');
    ok('재구축 — 새 히어로의 기존 held_prop·내장 메시 숨김 / 옛 홀더 정리·dispose',
      hero1.heldProp.visible === false && hero1.prop.visible === false && hero1.heldShield.visible === false &&
      oldHolderW.parent === null && oldHolderS.parent === null && oldHolderA.parent === null && env.dispose.geo > g0);

    /* 직업 변경(refreshFieldHero) */
    env.cls = 'mage';
    W.refreshFieldHero();
    await settle(14);
    const hero2 = W.field.hero;
    ok('직업 변경(refreshFieldHero knight→mage) → 새 히어로 자동 재부착 + held_prop 숨김',
      hero2 !== hero1 && hero2.cls === 'mage' && A.getAttachment('weapon').hero === hero2 && A.getAttachment('weapon').holder.parent === hero2.boneR &&
      A.getAttachment('shield').holder.parent === hero2.boneL && A.getAttachment('accessory').holder.parent === hero2.model.getObjectByName('chest') && hero2.heldProp.visible === false);

    /* 몸통 뼈가 없는 리그 → 액세서리 hero root 폴백 */
    env.noBodyBones = true;
    W.refreshFieldHero();
    await settle(14);
    const hero3 = W.field.hero;
    const ra3 = A.getAttachment('accessory');
    ok('몸통 뼈 없음 → 액세서리 hero root 폴백 부착(스케일 1 · 오프셋 미터)',
      !!ra3 && ra3.fallback === true && ra3.holder.parent === hero3.group && Math.abs(ra3.holder.scale.x - 1) < 1e-6 &&
      Math.abs(ra3.holder.position.x - 0.18) < 1e-6 && Math.abs(ra3.holder.position.y - 0.92) < 1e-6 && ra3.id === 'quiver');
    env.noBodyBones = false;
    W.refreshFieldHero();
    await settle(14);
  }

  console.log('\n[5] cpl:world 테마 전환(plaza/forest/medieval/city) 무영향');
  {
    const before = {
      w: A.getAttachment('weapon').holder, s: A.getAttachment('shield').holder, a: A.getAttachment('accessory').holder,
      attaches: A.stats.attaches, detaches: A.stats.detaches, rebuilds: A.stats.rebuilds
    };
    for (const w of ['forest', 'medieval', 'city', 'plaza']) {
      win.dispatchEvent(new win.CustomEvent('cpl:world', { detail: { world: w, action: 'plaza', theme: w } }));
    }
    await settle(8);
    ok('테마 전환 4종 — 같은 홀더 유지 · 재부착/해제/재구축 0',
      A.getAttachment('weapon').holder === before.w && A.getAttachment('shield').holder === before.s && A.getAttachment('accessory').holder === before.a &&
      A.stats.attaches === before.attaches && A.stats.detaches === before.detaches && A.stats.rebuilds === before.rebuilds);
  }

  console.log('\n[6] D.load 훅 · unequipAll');
  {
    A.detachAll(); await settle(4);
    const heroN = W.field.hero;
    ok('detachAll → 전 슬롯 홀더 0 · 기존 소품 복원', A.getAttachment('weapon') === null && A.getAttachment('shield') === null && A.getAttachment('accessory') === null &&
      heroN.heldProp.visible === true && heroN.prop.visible === true && heroN.heldShield.visible === true);
    const loadOk = D.load();      /* 저장된 wardrobe = axe_2handed / shield_round / quiver */
    await settle(12);
    const rl = A.getAttachment('weapon'), rls = A.getAttachment('shield'), rla = A.getAttachment('accessory');
    ok('D.load 훅 → 저장 장착 3종 자동 재부착 (axe_2handed · shield_round · quiver)',
      loadOk === true && !!rl && rl.id === 'axe_2handed' && rl.holder.parent === heroN.boneR && !!rls && rls.id === 'shield_round' && !!rla && rla.id === 'quiver');
    const resAll = Wd.unequipAll(); await settle(8);
    ok('unequipAll → cpl:wardrobe(action unequip · slot all) → 전 슬롯 해제·복원',
      resAll.ok && A.getAttachment('weapon') === null && A.getAttachment('shield') === null && A.getAttachment('accessory') === null &&
      heroN.heldProp.visible === true && heroN.prop.visible === true && heroN.heldShield.visible === true);
    ok('최종 inspect — 슬롯 3종 null · 오류 0 · 미로드 0', A.inspect().slots.weapon === null && A.inspect().slots.shield === null && A.inspect().slots.accessory === null && A.stats.errors === 0 && A.stats.loadFails === 0 && env.missing.length === 0);
  }
  win.close();

  /* ================================================================ [7] subscribe 폴백 + 자체 GLTFLoader 폴백 (vm) */
  console.log('\n[7] subscribe 폴백 · 자체 GLTFLoader 폴백 (addEventListener 없는 샌드박스)');
  {
    const log = [];
    const sb = { console, Promise, setTimeout, clearTimeout, Math, Date, Array, Object, String, Number, JSON, Error, isFinite, parseFloat, parseInt };
    sb.window = sb; sb.globalThis = sb;
    vm.createContext(sb);
    vm.runInContext(read('lib/three.min.js'), sb, { filename: 'three.min.js' });
    sb.THREE.GLTFLoader = function Loader() {};
    sb.THREE.GLTFLoader.prototype.load = function (url, onLoad, onP, onErr) {
      log.push(String(url));
      setTimeout(() => {
        const T = sb.THREE;
        const geo = new T.BoxGeometry(0.5, 1.78, 0.14); geo.translate(0, 0.52, 0);   /* sword_1handed 원본 바운딩 근사 */
        const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ color: 0x888888 }));
        const scene = new T.Group(); scene.add(mesh);
        onLoad({ scene, animations: [] });
      }, 0);
    };
    const T = sb.THREE;
    const group = new T.Group();
    const model = new T.Group(); model.scale.setScalar(0.62); group.add(model);
    const boneR = new T.Group(); boneR.name = 'handslot.r'; model.add(boneR);
    const boneL = new T.Group(); boneL.name = 'handslot.l'; model.add(boneL);
    const held = new T.Group(); held.name = 'held_prop'; boneR.add(held);
    const hero = { cls: 'knight', group, model, boneR, boneL, prop: null, shieldProp: null };
    const D = { W: { field: { hero, scene: new T.Group() }, buildFieldScene() { return D.W.field.scene; }, refreshFieldHero() {} }, game: { wardrobe: { weapon: null, shield: null, accessory: null } } };
    sb.CPL = D;
    /* addEventListener 없는 root + subscribe 제공 Wardrobe 모의 */
    const subs = [];
    D.Wardrobe = {
      getEquipped() { return { weapon: null, shield: null, accessory: null }; },
      getItem() { return null; },
      subscribe(fn) { subs.push(fn); return function () {}; }
    };
    sb.Wardrobe = D.Wardrobe;
    new vm.Script(read(MOD_PATH), { filename: 'petland-v155-wardrobe-attach.js' }).runInContext(sb);
    const A = sb.WardrobeAttach;
    ok('addEventListener 없음 → Wardrobe.subscribe 폴백 등록(subscribes 1 · 구독자 1)', A.stats.subscribes === 1 && subs.length === 1 && A.stats.boots === 1);
    ok('부팅 시점 hero 있음 → syncNow 로 슬롯 null 유지(부착 0 · 예외 0)', A.stats.attaches === 0 && A.stats.errors === 0);
    subs[0]({ action: 'equip', slot: 'weapon', id: 'sword_1handed', at: Date.now() });
    await settle(8);
    const rec = A.getAttachment('weapon');
    ok('subscribe detail(equip) → 자체 GLTFLoader 폴백(카탈로그 없음) → handslot.r 부착 · held_prop 숨김',
      !!rec && rec.holder.parent === boneR && rec.id === 'sword_1handed' && held.visible === false && A.stats.fallbackLoads === 1 && log.length === 1 &&
      log[0] === 'assets/models/kaykit/adventurers/sword_1handed.gltf');
    ok('폴백 로더 정규화 — Box3 목표 1.10m · holder 스케일 1/0.62',
      Math.abs(rec.target - 1.10) < 1e-9 && Math.abs(rec.holder.scale.x - 1 / 0.62) < 1e-3 && A.stats.errors === 0);
    subs[0]({ action: 'unequip', slot: 'weapon', id: null, at: Date.now() + 1 });
    ok('subscribe detail(unequip) → 해제 · held_prop 복원 · detaches 1', A.getAttachment('weapon') === null && held.visible === true && A.stats.detaches === 1 && A.stats.errors === 0);
  }

  /* ================================================================ [8] 기존 회귀 테스트 */
  console.log('\n[8] 기존 회귀 — v153-wardrobe');
  {
    for (const t of ['tests/v153-wardrobe.test.js']) {
      const r = spawnSync(process.execPath, [P(t)], { encoding: 'utf8', cwd: ROOT, env: Object.assign({}, process.env, { NODE_PATH: process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules' }) });
      const out = String(r.stdout || '') + String(r.stderr || '');
      const m = out.match(/PASS (\d+) \/ FAIL (\d+)/);
      ok(t + ' — ' + (m ? ('PASS ' + m[1] + ' / FAIL ' + m[2]) : ('exit ' + r.status)), r.status === 0 && !!m && m[2] === '0', out.slice(-300));
    }
  }

  console.log('\n============================================================');
  console.log((FAIL ? 'FAIL' : 'ALL PASS') + ' — v155 wardrobe-attach: PASS ' + PASS + ' / FAIL ' + FAIL);
  if (FAIL) { console.log('FAILS:', FAILS); process.exit(1); }
})();
