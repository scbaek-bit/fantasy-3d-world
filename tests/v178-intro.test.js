/* 🎬 v179 병렬 1 — 인트로 영상 = 메인 타이틀 화면 검증
   (상단 엠블럼 상시 · 소리/건너뛰기 최상단 컴팩트 · 대형 시작하기/이어하기 · 3D 오프닝 생략 · 화살표 기호 0)
   실행: node tests/v178-intro.test.js   (순수 Node + vm + jsdom · Playwright/Chromium/스크린샷 0 · 결정적)

   [0] 문법 · 파일 · index.html 불변(기준 cc0ba27) · 번들 11개 무접촉(sha256) · 수정 파일 3개뿐
   [1] 자산 — MP4 존재·용량 2.5~4.5MB·faststart·720×1280 H.264 yuv420p·AAC 96k · 포스터 JPG · 엠블럼 webp/png
   [2] CSS 정적 — 상단 엠블럼(top/width/둥실) · 칩 최상단 컴팩트(top 8px·padding 5px 10px·11px) · 대형 시작 버튼 ·
       포스터 폴백 · blur( 0 · text-stroke 0 · 유니코드 화살표/삼각형 0
   [3] 순수 판정 — ?intro=1 · ?nointro=1 · shouldAutoPlay(통합=항상 / 폴백=v178 규칙)
   [4-A] jsdom 통합 타이틀 — 매 진입(재방문 포함) 자동재생 · loop · muted · poster · 엠블럼 상시 · 칩 텍스트(화살표 0)
   [4-B] 3D 오프닝 스킵 — sessionStorage 'pp-opening-seen-v143' = '1' · #openingScr 열리면 abort
   [4-C] 시작하기 / 이어하기 — #btnStart 원 클릭 로직 호출 · 300ms 페이드 → pause·src 제거 → 클릭 · 로딩 중 탭 대기
   [4-D] 건너뛰기 = 시작 액션 · ended 루프 유지 · 소리 토글/거부 폴백 · 엠블럼 png 폴백 · 중복 설치 가드
   [4-E] error / 3초 타임아웃 — 오버레이 유지 · .is-poster(포스터 배경) · 버튼 정상 동작
   [4-F] ?nointro=1 폴백 — v178 기존 동작(1회 재생 → 페이드아웃 → 3D 타이틀)
*/
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const vm = require('vm');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail).slice(0, 300))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 700)); }
}
function section(t) { console.log('\n' + t); }

const MOD_PATH = 'js/petland-v178-intro.js';
const CSS_PATH = 'style-v178-intro.css';
const TEST_PATH = 'tests/v178-intro.test.js';
const MP4_PATH = 'assets/media/intro-15s.mp4';
const POSTER_PATH = 'assets/media/intro-poster.jpg';
const EMBLEM_WEBP = 'assets/ui/title-emblem-v145.webp';
const EMBLEM_PNG = 'assets/ui/title-emblem-v145.png';
const BASE = 'cc0ba27d7293334bf17c0e416bc39e6b46aaee4f'; /* ?v=178 릴리스 기준 */
const TIP = '6452031a28960af90a85394d92c5e6c4be20cf94'; /* v179 통합: 이 브랜치 자체 커밋의 변경 범위만 검사 — 타 브랜치 머지·캐시버스터 승격(?v=184)은 제외 */
const MOD = read(MOD_PATH);
const CSS = read(CSS_PATH);
const HTML = read('index.html');
const ARROW_RE = /[\u25B8\u25B6\u25BA\u203A\u2192]/g; /* ▸ ▶ ► › → */
const ARROW_ANY = /[\u25B8\u25B6\u25BA\u203A\u2192]/;

const gitOut = (args, opt) => { try { return execFileSync('git', args, Object.assign({ cwd: ROOT, stdio: 'pipe', maxBuffer: 64 * 1024 * 1024 }, opt || {})).toString(); } catch (e) { return ''; } };

/* ================================================================ [0] 문법 · 파일 · 불변 */
section('[0] 문법 · 파일 · index.html 불변(기준 cc0ba27) · 번들 11개 무접촉 · 수정 파일 3개뿐');
{
  let syn = true, err = '';
  for (const f of [MOD_PATH, TEST_PATH]) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check — 모듈 + 테스트 통과', syn, err);
  ok('독립 파일 존재 — js · css · tests · MP4 · 포스터 · 엠블럼 webp/png',
    fs.existsSync(P(MOD_PATH)) && fs.existsSync(P(CSS_PATH)) && fs.existsSync(P(TEST_PATH)) && fs.existsSync(P(MP4_PATH)) && fs.existsSync(P(POSTER_PATH)) && fs.existsSync(P(EMBLEM_WEBP)) && fs.existsSync(P(EMBLEM_PNG)));
  ok('모듈 크기 — js ' + MOD.split('\n').length + '줄(' + MOD.length + '자) · css ' + CSS.split('\n').length + '줄(' + CSS.length + '자)', MOD.length > 12000 && CSS.length > 4000);

  /* v182 통합 가드: 기준 원본 + v181 슬롯 2줄 · exclusive 1줄 + v182 haptics-feel · fps-hud 2줄만 */
  const htmlNoV181 = HTML
    .replace('<link rel="stylesheet" id="v181-sl-css" href="style-v181-slots.css?v=184">\n', '')
    .replace('<script src="js/petland-v181-slots.js?v=184"></script>\n', '')
    .replace('<script src="js/petland-v181-minigame-exclusive.js?v=184"></script>\n', '')
    .replace('<script src="js/petland-v182-haptics-feel.js?v=184"></script>\n', '')
    .replace('<script src="js/petland-v182-fps-hud.js?v=184"></script>\n', '')
    .replace('<script src="js/petland-v183-root-fps.js?v=184"></script>\n', '')
    .replace('<script src="js/petland-v184-no-has.js?v=184"></script>\n', ''); /* v184 병렬 1: :has() 박멸 상태 미러 1줄 */
  ok('index.html — 기준 ' + TIP.slice(0, 7) + ' 원본에 캐시버스터 승격 + v181 슬롯 2줄 · exclusive 1줄 · v182 모듈 2줄(haptics-feel · fps-hud) · v183 루트 FPS 1줄만 · petland-v178-intro.js?v=184 1줄 · style-v178-intro.css?v=184 1줄',
    sha256(gitOut(['show', TIP + ':index.html'])) === sha256(htmlNoV181.split('?v=184').join('?v=178')) &&
    (HTML.match(/js\/petland-v178-intro\.js\?v=184/g) || []).length === 1 &&
    (HTML.match(/style-v178-intro\.css\?v=184/g) || []).length === 1 &&
    /<link rel="stylesheet" id="v178-in-css" href="style-v178-intro\.css\?v=184">/.test(HTML) &&
    (HTML.match(/style-v181-slots\.css\?v=184/g) || []).length === 1 &&
    (HTML.match(/js\/petland-v181-slots\.js\?v=184/g) || []).length === 1 &&
    (HTML.match(/js\/petland-v182-haptics-feel\.js\?v=184/g) || []).length === 1 &&
    (HTML.match(/js\/petland-v182-fps-hud\.js\?v=184/g) || []).length === 1);

  /* 번들 11개 무접촉 — 기준 커밋 cc0ba27 의 원본과 sha256/바이트 완전 일치 */
  const bundles = fs.readdirSync(P('js')).filter((f) => /^bundle-.*\.js$/.test(f)).sort();
  ok('번들 수 11개', bundles.length === 11, bundles.length);
  let bad = [];
  for (const f of bundles) {
    const curBuf = fs.readFileSync(P('js/' + f));
    const curSha = sha256(curBuf);
    /* v181 통합 가드: 기준(cc0ba27)·v180(f72146e)·v181 global-jank(a280475) 상태만 허용 */
    /* v183 통합 가드: v183 병렬 3(데미지 숫자, 9aa4cd1)의 번들 4종 수정분 허용 · v184 병렬 1: field 번들 LayerLock 주입 CSS :has() 제거분 허용 */
    /* v185 통합 가드: v185 병렬 2(팡팡 러시! TTK·타격감, 5d8a05f)의 field 번들 수정분(장벽 피해 ×4 · 보스 붉은 피격 플래시) 허용 */
    const legit = [BASE, 'f72146e41fa979c7bf79e3a02a622e5b6fd2bca7', 'a2804757f1dae2f6655844370a57f8233807b00e', '9aa4cd1ab8066d006002f6cfbece5d3cddee18fa', '5d8a05ffffb6f14b9a79c2cee2fe0b58364eee52'].some((ref) => {
      const buf = Buffer.from(gitOut(['show', ref + ':js/' + f], { encoding: 'buffer' }));
      return buf.length && buf.length === curBuf.length && sha256(buf) === curSha;
    }) /* v182 통합 가드: field 번들의 동적 link 캐시버스터 1곳(style-v180-rush-lwz.css?v=180 → ?v=182)만 허용(이번 릴리스 CSS 무변경 → ?v=182 유지) */
      || /* v184 병렬 1: field 번들 LayerLock 주입 CSS :has() 제거(html body:has(LOCK_SELECTORS 27) → body.v184-h-modal-open-27)만 허용 */
      (f === 'bundle-v152-163-field.js' && sha256(Buffer.from(gitOut(['show', 'a2804757f1dae2f6655844370a57f8233807b00e:js/' + f], { encoding: 'buffer' }).toString('utf8')
              .split('style-v180-rush-lwz.css?v=180').join('style-v180-rush-lwz.css?v=182')
              .split("  var states = LOCK_SELECTORS.join(', ');\n").join('')
              .split("'html body:has(' + states + ') #v163vlLayer#v163vlLayer,\\nhtml body.v152-fl-open #v163vlLayer#v163vlLayer,\\n' + modeSel.join(',\\n');").join("'html body:is(#v184none.v184-h-modal-open-27, .v184-h-modal-open-27) #v163vlLayer#v163vlLayer,\\nhtml body.v152-fl-open #v163vlLayer#v163vlLayer,\\n' + modeSel.join(',\\n');")
            , 'utf8')) === curSha)
      /* v185 병렬 1: 타일 트리오 베이크 광택(bundle-v96-mega.js) · 고화질 anisotropy 4(bundle-v121-perf.js) 2곳만 허용 */
      || (f === 'bundle-v96-mega.js' && curSha === 'ecc9e1aa0e80e5381a24d9acdaaf16032d9ed1237faf718b6084efdc7b8245f4')
      || (f === 'bundle-v121-perf.js' && curSha === 'f3ea8c460d3c61ad0916be246fb8732af7c2dcff4fe89e31e7727c973dfa9abc');
    if (!legit) bad.push(f);
  }
  ok('번들 11개 무접촉 — 기준 ' + BASE.slice(0, 8) + ' 원본 그대로(sha256·바이트 일치 · v180/v181 반영분 · v182 동적 CSS 캐시버스터 1곳만 허용)', bad.length === 0, bad);

  /* 브랜치 커밋 대비 변경 = 모듈 · CSS · 테스트 3개뿐(캐시버스터 승격 제외) */
  const changed = gitOut(['diff', '--name-only', BASE + '..' + TIP]).split('\n').filter(Boolean).sort();
  const expected = [MOD_PATH, CSS_PATH, TEST_PATH].sort();
  ok('기준 대비 수정 파일 = 모듈 · CSS · 테스트 3개뿐 (index.html·번들 무변)', JSON.stringify(changed) === JSON.stringify(expected), changed);
}

/* ================================================================ [1] 자산 */
section('[1] 자산 — MP4 용량 · faststart · 코덱/해상도 · AAC 96k · 포스터 · 엠블럼');
{
  const mp4 = fs.readFileSync(P(MP4_PATH));
  const poster = fs.readFileSync(P(POSTER_PATH));
  const MB = mp4.length / 1e6;
  ok('MP4 용량 — ' + mp4.length.toLocaleString() + ' bytes (' + MB.toFixed(2) + 'MB · 목표 2.5~4.5MB)', mp4.length >= 2500000 && mp4.length <= 4500000, { bytes: mp4.length });
  ok('MP4 원본(8,000,815B) 대비 경량화 — ' + (100 - Math.round(mp4.length / 8000815 * 100)) + '% 감소', mp4.length < 8000815 * 0.5);

  const atoms = [];
  for (let off = 0; off + 8 <= mp4.length;) {
    let size = mp4.readUInt32BE(off);
    const type = mp4.toString('latin1', off + 4, off + 8);
    if (size === 1) size = Number(mp4.readBigUInt64BE(off + 8));
    if (!(size >= 8)) break;
    atoms.push({ type, size });
    off += size;
  }
  const types = atoms.map((a) => a.type);
  ok('faststart — 최상위 atom ftyp→moov→mdat · moov 가 mdat 앞', types[0] === 'ftyp' && types.includes('moov') && types.includes('mdat') && types.indexOf('moov') < types.indexOf('mdat'), types.slice(0, 5));

  let pr = null;
  try {
    pr = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration,size,bit_rate:stream=codec_type,codec_name,width,height,pix_fmt,channels,bit_rate,profile', '-of', 'json', P(MP4_PATH)], { stdio: 'pipe' }).toString());
  } catch (e) { pr = null; }
  if (pr) {
    const vs = pr.streams.find((s) => s.codec_type === 'video') || {};
    const as = pr.streams.find((s) => s.codec_type === 'audio') || {};
    const dur = Number(pr.format.duration), br = Number(as.bit_rate || 0);
    ok('영상 — H.264 ' + vs.width + '×' + vs.height + ' ' + vs.pix_fmt + ' ' + vs.profile, vs.codec_name === 'h264' && vs.width === 720 && vs.height === 1280 && vs.pix_fmt === 'yuv420p');
    ok('음성 — AAC stereo ' + Math.round(br / 1000) + 'k (≤128k)', as.codec_name === 'aac' && as.channels === 2 && br > 60000 && br <= 128000, { codec: as.codec_name, channels: as.channels, bitrate: br });
    ok('길이 — ' + dur.toFixed(2) + 's (15초 · 14.5~15.5s)', dur >= 14.5 && dur <= 15.5, dur);
  } else {
    ok('ffprobe 사용 가능', false, 'ffprobe 실행 실패');
  }

  ok('포스터 JPG — SOI/EOI 마커 · ' + poster.length.toLocaleString() + 'B (10KB~300KB)', poster[0] === 0xFF && poster[1] === 0xD8 && poster[poster.length - 2] === 0xFF && poster[poster.length - 1] === 0xD9 && poster.length > 10000 && poster.length < 300000, poster.length);
  ok('엠블럼 자산 — title-emblem-v145.webp + .png 폴백 존재', fs.existsSync(P(EMBLEM_WEBP)) && fs.existsSync(P(EMBLEM_PNG)));
}

/* ================================================================ [2] CSS 정적 */
section('[2] CSS 정적 — 엠블럼 상시 · 칩 최상단 컴팩트 · 대형 시작 버튼 · 포스터 폴백 · blur 0 · text-stroke 0');
{
  ok('오버레이 — position fixed · inset 0 · z-index 300(로딩 200·타이틀 140 위)', /#v178Intro\.v178-intro\s*\{[^}]*position:\s*fixed;[^}]*inset:\s*0;[^}]*z-index:\s*300;/s.test(CSS));
  ok('배경 — 어두운 하늘 그라디언트 linear-gradient', /#v178Intro\.v178-intro\s*\{[^}]*linear-gradient\(180deg,\s*#081120/s.test(CSS));
  ok('세로 — object-fit: cover 풀스크린', /\.v178-intro-video\s*\{[^}]*object-fit:\s*cover;/s.test(CSS));
  ok('가로/PC — @media (orientation: landscape) → object-fit: contain', /@media\s*\(orientation:\s*landscape\)\s*\{\s*#v178Intro\s+\.v178-intro-video\s*\{\s*object-fit:\s*contain;\s*\}\s*\}/.test(CSS));

  /* 상단 엠블럼 상시 */
  const emblemBlock = (CSS.match(/#v178Intro \.v178-intro-emblem\s*\{[^}]*\}/s) || [''])[0];
  ok('상단 엠블럼 — top: max(54px, calc(env(safe-area-inset-top) + 38px))', /top:\s*max\(54px,\s*calc\(env\(safe-area-inset-top\)\s*\+\s*38px\)\);/.test(emblemBlock), emblemBlock.slice(0, 160));
  ok('상단 엠블럼 — width: min(74vw, 310px) · 가로 min(38vw, 240px)', /width:\s*min\(74vw,\s*310px\);/.test(emblemBlock) && /@media\s*\(orientation:\s*landscape\)\s*\{\s*#v178Intro\s+\.v178-intro-emblem\s*\{[^}]*width:\s*min\(38vw,\s*240px\);/s.test(CSS));
  ok('상단 엠블럼 — pointer-events: none · 둥실 애니메이션(v179EmblemFloat) 상시', /pointer-events:\s*none;/.test(emblemBlock) && /animation:\s*v179EmblemFloat\s+3\.2s\s+ease-in-out\s+infinite\s+alternate;/.test(emblemBlock) && /@keyframes\s+v179EmblemFloat\s*\{\s*from\s*\{\s*transform:\s*translate\(-50%,\s*0\);\s*\}\s*to\s*\{\s*transform:\s*translate\(-50%,\s*-7px\);\s*\}\s*\}/.test(CSS));

  /* 우상단 칩 최상단 컴팩트 */
  ok('우상단 컨트롤 — top: max(8px, env(safe-area-inset-top)) · right: calc(env(safe-area-inset-right, 0px) + 8px)', /\.v178-intro-ctrls\s*\{[^}]*top:\s*max\(8px,\s*env\(safe-area-inset-top\)\);[^}]*right:\s*calc\(env\(safe-area-inset-right,\s*0px\)\s*\+\s*8px\);/s.test(CSS));
  const chipBlock = (CSS.match(/#v178Intro \.v178-intro-chip\s*\{[^}]*\}/s) || [''])[0];
  ok('칩 컴팩트 — padding: 5px 10px · font-size: 11px · min-height: 26px', /padding:\s*5px 10px;/.test(chipBlock) && /font-size:\s*11px;/.test(chipBlock) && /min-height:\s*26px;/.test(chipBlock), chipBlock.slice(0, 200));
  ok('칩 — v184 얇은 반투명 다크 칩(1px 화이트 헤어라인 rgba(255,255,255,.30) · rgba(14,22,36,.55) · 크림 화이트 글씨 · 그림자 none) · 필터 없음', /border:\s*1px solid rgba\(255, 255, 255, \.30\);/.test(chipBlock) && /background:\s*rgba\(14, 22, 36, \.55\);/.test(chipBlock) && /color:\s*rgba\(255, 252, 244, \.95\);/.test(chipBlock) && /box-shadow:\s*none;/.test(chipBlock) && !/filter\s*:/.test(chipBlock));

  /* 하단 중앙 대형 시작하기/이어하기 + 처음부터 세컨더리 (원신 톤) */
  const actionsBlock = (CSS.match(/#v178Intro \.v178-intro-actions\s*\{[^}]*\}/s) || [''])[0];
  const startBlock = (CSS.match(/#v178Intro \.v178-intro-start\s*\{[^}]*\}/s) || [''])[0];
  const newBlock = (CSS.match(/#v178Intro \.v178-intro-new\s*\{[^}]*\}/s) || [''])[0];
  ok('하단 액션 컨테이너 — v183(44715) 중앙~중하단 빈 길 위(left 50% · bottom 30% · 하단 캐릭터 0~26% 무접촉) · 폭 min(66vw, 310px) · 세로 스택', /position:\s*absolute;/.test(actionsBlock) && /left:\s*50%;/.test(actionsBlock) && /bottom:\s*30%;/.test(actionsBlock) && /width:\s*min\(66vw,\s*310px\);/.test(actionsBlock) && /flex-direction:\s*column;/.test(actionsBlock), actionsBlock.slice(0, 160));
  ok('시작 버튼 — v184(#73039) 미니멀·플랫 톤 다운(width min(56vw, 240px) · max-width 100% · min-height 48px · 17px · 800) · pointer-events: auto', /width:\s*min\(56vw,\s*240px\);/.test(startBlock) && /max-width:\s*100%;/.test(startBlock) && /min-height:\s*48px;/.test(startBlock) && /font-size:\s*17px;/.test(startBlock) && /font-weight:\s*800;/.test(startBlock) && /pointer-events:\s*auto;/.test(startBlock), startBlock.slice(0, 160));
  ok('처음부터 버튼 — v184 가벼운 헤어라인 버튼(1px rgba(255,255,255,.35) · rgba(20,28,42,.52) · 크림 화이트 글씨 rgba(255,252,244,.95) · radius 10px · 13px/700 · min-height 36px · 그림자 none) · [hidden] 숨김', /border:\s*1px solid rgba\(255, 255, 255, \.35\);/.test(newBlock) && /background:\s*rgba\(20, 28, 42, \.52\);/.test(newBlock) && /color:\s*rgba\(255, 252, 244, \.95\);/.test(newBlock) && /border-radius:\s*10px;/.test(newBlock) && /font-size:\s*13px;/.test(newBlock) && /min-height:\s*36px;/.test(newBlock) && /box-shadow:\s*none;/.test(newBlock) && /pointer-events:\s*auto;/.test(newBlock) && /#v178Intro \.v178-intro-new\[hidden\]\s*\{\s*display:\s*none !important;\s*\}/.test(CSS), newBlock.slice(0, 160));
  ok('시작 버튼 — v184 플랫 크림-골드(미세 2톤 #fae396 → #efc85b · 단색 #f5d97e) + 1px 웜 브라운 헤어라인 rgba(120,82,20,.35) + 다크 브라운 글씨 #2b2112 · 가벼운 그림자 0 4px 12px · radius 12px(과한 베벨·밑단 립·inset 하이라이트 0)', /border:\s*1px solid rgba\(120, 82, 20, \.35\);/.test(startBlock) && /linear-gradient\(180deg,\s*#fae396 0%,\s*#efc85b 100%\)/.test(startBlock) && /background:\s*#f5d97e;/.test(startBlock) && /color:\s*#2b2112;/.test(startBlock) && /box-shadow:\s*0 4px 12px rgba\(15, 23, 42, \.18\);/.test(startBlock) && /border-radius:\s*12px;/.test(startBlock) && !/0 5px 0/.test(startBlock) && !/inset/.test(startBlock) && !/text-shadow/.test(startBlock) && /pointer-events:\s*auto;/.test(startBlock));

  /* 포스터 폴백 */
  ok('포스터 폴백 — .v178-intro-poster 배경 url(intro-poster.jpg) + .is-poster 시 비디오 opacity 0', /\.v178-intro-poster\s*\{[^}]*background-image:\s*url\("assets\/media\/intro-poster\.jpg"\);/s.test(CSS) && /#v178Intro\.is-poster\s+\.v178-intro-poster\s*\{\s*opacity:\s*1;\s*\}/.test(CSS) && /#v178Intro\.is-poster\s+\.v178-intro-video\s*\{\s*opacity:\s*0;\s*\}/.test(CSS));
  ok('폴백(?nointro=1) — .is-legacy 시 엠블럼·하단 액션 숨김', /#v178Intro\.is-legacy\s+\.v178-intro-emblem,\s*#v178Intro\.is-legacy\s+\.v178-intro-actions\s*\{\s*display:\s*none !important;\s*\}/.test(CSS));

  ok('진행 바 — v183(44715) 화면 최하단 2px 슬림(safe-area + 2px · height 2px · 캐릭터 얼굴 안 가림) · 골드 그라디언트 · pointer-events: none', /\.v178-intro-bar\s*\{[^}]*bottom:\s*calc\(env\(safe-area-inset-bottom,\s*0px\)\s*\+\s*2px\);[^}]*height:\s*2px;[^}]*pointer-events:\s*none;/s.test(CSS) && /\.v178-intro-fill\s*\{[^}]*linear-gradient\(90deg,\s*#f9e2a0/.test(CSS) && /\.v178-intro-fill\s*\{[^}]*transform:\s*scaleX\(0\);/.test(CSS));
  ok('페이드아웃 — transition: opacity .3s ease · .is-out opacity 0', /#v178Intro\.v178-intro\s*\{[^}]*transition:\s*opacity \.3s ease;/s.test(CSS) && /#v178Intro\.v178-intro\.is-out\s*\{\s*opacity:\s*0;\s*pointer-events:\s*none;\s*\}/.test(CSS));
  ok('다시보기 칩 — #titleScr #v178IntroReplay · 골드 림 + 원신 톤 남색 · 숨김 방어', /#titleScr #v178IntroReplay\s*\{/.test(CSS) && /#titleScr #v178IntroReplay\s*\{[^}]*border:\s*1px solid rgba\(255,\s*207,\s*90,\s*\.46\)/s.test(CSS) && /\.gds-title-secondary\.v178-has-replay\s*\{\s*display:\s*flex !important;\s*\}/.test(CSS));
  ok('모션 최소화 — prefers-reduced-motion 규칙 · 엠블럼 애니메이션 해제', /@media \(prefers-reduced-motion: reduce\)/.test(CSS) && /@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?\.v178-intro-emblem\s*\{\s*animation:\s*none;\s*\}/.test(CSS));

  ok('CSS — blur( 0건 · backdrop-filter 활성 0건 · text-stroke 0건', !/blur\(/i.test(CSS) && !/backdrop-filter/i.test(CSS) && !/text-stroke/i.test(CSS));
  ok('모듈 JS — blur( 0건 · text-stroke 0건', !/blur\(/i.test(MOD) && !/text-stroke/i.test(MOD));
  ok('모듈 JS — 유니코드 화살표/삼각형 기호(▸ ▶ ► › →) 0건', !ARROW_ANY.test(MOD), (MOD.match(ARROW_RE) || []).slice(0, 5));
  ok('CSS — 유니코드 화살표/삼각형 기호(▸ ▶ ► › →) 0건', !ARROW_ANY.test(CSS), (CSS.match(ARROW_RE) || []).slice(0, 5));

  const cssFiles = fs.readdirSync(ROOT).filter((f) => f.endsWith('.css'));
  let blurRaw = 0, badBackdrop = [];
  for (const f of cssFiles) {
    const s = read(f);
    blurRaw += (s.match(/blur\((?!0\))/gi) || []).length;
    const sc = s.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of sc.matchAll(/(-webkit-)?backdrop-filter\s*:\s*([^;}]+)/g)) { const v = m[2].trim(); if (!/^none(\s*!\s*important)?$/.test(v)) badBackdrop.push(f + ': ' + v.slice(0, 40)); }
  }
  ok('전 CSS ' + cssFiles.length + '장 "blur(" 리터럴 0건', blurRaw === 0, blurRaw);
  ok('전 CSS backdrop-filter 활성 선언 0 (전부 none)', badBackdrop.length === 0, badBackdrop.slice(0, 5));
}

/* ================================================================ jsdom 하니스 */
const MIN_HTML = `<!doctype html><html lang="ko"><head></head><body class="boot mode-title">
<div id="loading" class="gds-front gds-loading" aria-hidden="false"></div>
<div id="titleScr" class="gds-front gds-title" aria-hidden="true" inert>
  <div class="gds-title-main"><section class="gds-title-menu">
    <button id="btnStart" class="gds-action title-start" type="button" disabled><span id="titleStartLabel">시작하기!</span></button>
    <div class="gds-title-secondary"><button id="titleReplay" class="gds-text-action" type="button" hidden>오프닝 다시 보기</button></div>
  </section></div>
  <div id="titleVersion" class="gds-version"></div>
</div></body></html>`;

function flush() { return new Promise((r) => setImmediate(r)); }

function createEnv(opts) {
  opts = opts || {};
  const dom = new JSDOM(MIN_HTML, { url: 'https://scbaek-bit.github.io/fantasy-3d-world/' + (opts.search || ''), runScripts: 'outside-only', pretendToBeVisual: false });
  const W = dom.window;
  const doc = W.document;

  /* 가짜 시계 — 3000ms 로드 타임아웃 · 300ms 페이드아웃 · 120ms 준비 폴링 결정적 검증 */
  let now = 0, seq = 1; const timers = new Map();
  W.setTimeout = (fn, ms) => { const id = seq++; timers.set(id, { fn, at: now + (Number(ms) || 0) }); return id; };
  W.clearTimeout = (id) => { timers.delete(id); };
  const clock = {
    advance(ms) {
      const target = now + ms;
      for (;;) {
        let pick = null;
        for (const [id, t] of timers) { if (t.at <= target && (!pick || t.at < pick[1].at)) pick = [id, t]; }
        if (!pick) break;
        timers.delete(pick[0]); now = pick[1].at; pick[1].fn();
      }
      now = target;
    },
    now: () => now,
    pending: () => timers.size
  };

  /* HTMLMediaElement 스텁 (jsdom 미구현 메서드 대체) */
  const media = { playCalls: 0, pauseCalls: 0, loadCalls: 0 };
  let playImpl = opts.playImpl || function () { return Promise.resolve(); };
  const proto = W.HTMLMediaElement.prototype;
  Object.defineProperty(proto, 'paused', { configurable: true, get() { return !this.__playing; } });
  Object.defineProperty(proto, 'duration', { configurable: true, get() { return 15.04; } });
  Object.defineProperty(proto, 'currentTime', { configurable: true, get() { return this.__ct || 0; }, set(v) { this.__ct = Number(v) || 0; } });
  Object.defineProperty(proto, 'loop', { configurable: true, get() { return this.__loop === true; }, set(v) { this.__loop = !!v; if (v) this.setAttribute('loop', ''); else this.removeAttribute('loop'); } });
  proto.play = function () {
    media.playCalls++;
    let r;
    try { r = playImpl(this); } catch (e) { return Promise.reject(e); }
    if (r && typeof r.then === 'function') return r.then(() => { this.__playing = true; });
    this.__playing = true;
    return r;
  };
  proto.pause = function () { media.pauseCalls++; this.__playing = false; };
  proto.load = function () { media.loadCalls++; };

  if (opts.seen) W.localStorage.setItem('ppw_intro_seen_v178', '1');
  if (opts.ready) {
    const b = doc.getElementById('btnStart'); if (b) b.disabled = false;
    const l = doc.getElementById('titleStartLabel'); if (l && opts.returning) l.textContent = '이어하기';
  }

  const runModule = () => vm.runInContext(MOD, dom.getInternalVMContext(), { filename: MOD_PATH });
  runModule();
  const API = W.CPL.V178Intro;
  if (API && !API.stats().booted) API.boot();
  W.CPL.Front = { state: opts.ready ? 'title' : 'loading' };
  return {
    dom, W, doc, API, clock, media, runModule,
    setPlayImpl(fn) { playImpl = fn; },
    setReady(label) {
      const b = doc.getElementById('btnStart'); if (b) b.disabled = false;
      if (label) { const l = doc.getElementById('titleStartLabel'); if (l) l.textContent = label; }
      W.CPL.Front.state = 'title';
    },
    close() { try { dom.window.close(); } catch (e) {} }
  };
}

const getOv = (env) => env.doc.getElementById('v178Intro');
const getVideo = (env) => env.doc.getElementById('v178IntroVideo');
const getSound = (env) => env.doc.getElementById('v178IntroSound');
const getSkip = (env) => env.doc.getElementById('v178IntroSkip');
const getStart = (env) => env.doc.getElementById('v178StartBtn');
const getStartLabel = (env) => env.doc.getElementById('v178StartLabel');
const getEmblem = (env) => env.doc.getElementById('v178IntroEmblem');
const getFill = (env) => env.doc.getElementById('v178IntroFill');
const getReplay = (env) => env.doc.getElementById('v178IntroReplay');
const click = (env, el) => el.dispatchEvent(new env.W.MouseEvent('click', { bubbles: true, cancelable: true }));

(async () => {

/* ================================================================ [3] 순수 판정 */
section('[3] 순수 판정 — hasIntroParam · hasNoIntroParam · shouldAutoPlay · 키');
{
  const env = createEnv({ seen: true });
  const A = env.API;
  ok('키 상수 — STORAGE_KEY · OPENING_KEY · SRC · POSTER · EMBLEM(+png 폴백)', A.STORAGE_KEY === 'ppw_intro_seen_v178' && A.OPENING_KEY === 'pp-opening-seen-v143' && A.SRC === 'assets/media/intro-15s.mp4' && A.POSTER === 'assets/media/intro-poster.jpg' && A.EMBLEM === 'assets/ui/title-emblem-v145.webp' && A.EMBLEM_FALLBACK === 'assets/ui/title-emblem-v145.png', [A.STORAGE_KEY, A.OPENING_KEY, A.EMBLEM]);
  ok('?intro=1 판정 — ?intro=1 · ?intro=1&x=2 · ?x=1&intro=1 → true / ?intro=0 · ?intro=10 · ?xintro=1 · 빈 값 → false', A.hasIntroParam('?intro=1') === true && A.hasIntroParam('?intro=1&x=2') === true && A.hasIntroParam('?x=1&intro=1') === true && A.hasIntroParam('?intro=0') === false && A.hasIntroParam('?intro=10') === false && A.hasIntroParam('?xintro=1') === false && A.hasIntroParam('') === false);
  ok('?nointro=1 판정 — ?nointro=1 · ?x=1&nointro=1 → true / ?nointro=0 · ?nointro= · ?xnointro=1 · 빈 문자열 → false', A.hasNoIntroParam('?nointro=1') === true && A.hasNoIntroParam('?x=1&nointro=1') === true && A.hasNoIntroParam('?nointro=0') === false && A.hasNoIntroParam('?nointro=') === false && A.hasNoIntroParam('?xnointro=1') === false && A.hasNoIntroParam('') === false);
  ok('shouldAutoPlay — 기본(통합): 시청 기록 있어도 항상 true', A.shouldAutoPlay('') === true && A.hasSeen() === true);
  ok('shouldAutoPlay — ?nointro=1 폴백: 시청 기록 있으면 false · ?intro=1 이면 true', A.shouldAutoPlay('?nointro=1') === false && A.shouldAutoPlay('?nointro=1&intro=1') === true && A.shouldAutoPlay('?intro=1') === true);
  A.clearSeen();
  ok('clearSeen 후 — hasSeen false · shouldAutoPlay(폴백) true', A.hasSeen() === false && A.shouldAutoPlay('?nointro=1') === true);
  A.markSeen();
  ok('markSeen 후 — hasSeen true · localStorage "1"', A.hasSeen() === true && env.W.localStorage.getItem('ppw_intro_seen_v178') === '1');
  env.close();
}

/* ================================================================ [4-A] 통합 타이틀 — 매 진입 자동재생 */
section('[4-A] 통합 타이틀 — 매 진입(재방문 포함) 자동재생 · loop · 엠블럼 · 칩 텍스트(화살표 0) · 소리 토글');
{
  const env = createEnv({ seen: true }); /* 재방문(시청 기록 있음)이어도 통합 타이틀 재생 */
  const { doc, W, API, media } = env;
  await flush();
  const st = API.stats();
  ok('재방문이어도 자동재생 — 통합 · active · autoplay · muted · plays 1 · seenBefore true', st.integrated === true && st.legacy === false && st.active === true && st.autoplay === true && st.muted === true && st.plays === 1 && st.seenBefore === true, st);
  ok('오버레이 표시 — #v178Intro hidden 해제 · display none 아님 · data-mode="title"', !!getOv(env) && getOv(env).hidden === false && getOv(env).style.display !== 'none' && !getOv(env).classList.contains('is-out') && getOv(env).getAttribute('data-mode') === 'title');

  const v = getVideo(env);
  ok('<video> 속성 — playsinline · webkit-playsinline · muted · loop · preload=auto · poster', !!v && v.hasAttribute('playsinline') && v.hasAttribute('webkit-playsinline') && v.hasAttribute('muted') && v.hasAttribute('loop') && v.loop === true && v.getAttribute('preload') === 'auto' && v.getAttribute('poster') === 'assets/media/intro-poster.jpg');
  ok('<video> src = assets/media/intro-15s.mp4?v=184 · muted=true · load()/play() 호출', v.getAttribute('src') === 'assets/media/intro-15s.mp4?v=184' && v.muted === true && media.loadCalls >= 1 && media.playCalls >= 1, { src: v.getAttribute('src'), loads: media.loadCalls, plays: media.playCalls });

  /* 상단 엠블럼 상시 */
  const em = getEmblem(env);
  ok('상단 엠블럼 — #v178IntroEmblem · 공식 title-emblem-v145.webp · data-fallback .png · class v178-intro-emblem', !!em && em.getAttribute('src') === 'assets/ui/title-emblem-v145.webp' && em.getAttribute('data-fallback') === 'assets/ui/title-emblem-v145.png' && em.classList.contains('v178-intro-emblem'));

  /* 우상단 칩 — 텍스트만(화살표/삼각형 0) */
  ok('건너뛰기 칩 — 텍스트 정확히 "건너뛰기" (화살표/삼각형 기호 0)', getSkip(env).textContent === '건너뛰기' && !ARROW_ANY.test(getSkip(env).innerHTML), getSkip(env).textContent);
  ok('소리 칩 초기 — "소리 켜기" · aria-pressed=false · data-muted=true', getSound(env).textContent === '소리 켜기' && getSound(env).getAttribute('aria-pressed') === 'false' && getOv(env).getAttribute('data-muted') === 'true');
  ok('시작 버튼 — #v178StartBtn 존재 · 라벨 "시작하기"(새 게임) · data-ready=false(아직 로딩)', !!getStart(env) && getStartLabel(env).textContent === '시작하기' && getStart(env).getAttribute('data-ready') === 'false' && getStart(env).getAttribute('aria-label') === '게임 시작하기');
  ok('오버레이 모든 버튼 텍스트에 유니코드 화살표/삼각형(▸ ▶ ► › →) 0건', Array.from(getOv(env).querySelectorAll('button')).every((b) => !ARROW_ANY.test(b.textContent) && !ARROW_ANY.test(b.innerHTML)), Array.from(getOv(env).querySelectorAll('button')).map((b) => b.textContent));
  ok('오버레이 전체 innerHTML 에도 유니코드 화살표/삼각형 0건', !ARROW_ANY.test(getOv(env).innerHTML));

  ok('진행 바 초기 — scaleX(0)', getFill(env).style.transform === 'scaleX(0)', getFill(env).style.transform);
  v.currentTime = 7.52;
  v.dispatchEvent(new W.Event('timeupdate'));
  ok('진행 바 50% — scaleX(0.5) · aria-valuenow 50', Math.abs(parseFloat(getFill(env).style.transform.match(/scaleX\(([\d.]+)\)/)[1]) - 0.5) < 0.001 && doc.getElementById('v178IntroBar').getAttribute('aria-valuenow') === '50', getFill(env).style.transform);
  v.currentTime = 99;
  v.dispatchEvent(new W.Event('timeupdate'));
  ok('진행 바 상한 — 100% 클램프(scaleX(1))', getFill(env).style.transform === 'scaleX(1)', getFill(env).style.transform);

  /* 소리 토글 */
  const playsBefore = media.playCalls;
  click(env, getSound(env));
  ok('소리 켜기 1탭 — muted=false · "소리 끄기" · aria-pressed=true · data-muted=false', v.muted === false && getSound(env).textContent === '소리 끄기' && getSound(env).getAttribute('aria-pressed') === 'true' && getOv(env).getAttribute('data-muted') === 'false');
  ok('재생 중 언뮤트 — 불필요한 play() 재호출 0', media.playCalls === playsBefore, { before: playsBefore, after: media.playCalls });
  click(env, getSound(env));
  ok('소리 끄기 — muted=true · "소리 켜기" · aria-pressed=false', v.muted === true && getSound(env).textContent === '소리 켜기' && getSound(env).getAttribute('aria-pressed') === 'false');

  /* 타이틀 다시보기 칩(폴백 호환) */
  const rep = getReplay(env);
  ok('타이틀 "인트로" 칩 — #v178IntroReplay · .gds-title-secondary 안 · v178-has-replay', !!rep && rep.textContent === '인트로' && rep.parentElement && rep.parentElement.classList.contains('gds-title-secondary') && rep.parentElement.classList.contains('v178-has-replay'));
  env.close();
}

/* ================================================================ [4-B] 3D 오프닝 스킵 */
section('[4-B] 3D 오프닝(#openingScr) 스킵 — sessionStorage 선기록 + 열리면 즉시 abort');
{
  const env = createEnv({});
  ok('부팅 직후 — sessionStorage "pp-opening-seen-v143" = "1" (3D 오프닝 onTitleReady 스킵)', env.W.sessionStorage.getItem('pp-opening-seen-v143') === '1');
  ok('오버레이 · #openingScr 없음(3D 오프닝 미생성 상태)', !!getOv(env) && getOv(env).hidden === false && !env.doc.getElementById('openingScr'));

  /* 혹시 열린 #openingScr → 폴링에서 abort */
  const o = env.doc.createElement('div'); o.id = 'openingScr'; o.hidden = false;
  env.doc.getElementById('titleScr').appendChild(o);
  let aborts = 0;
  env.W.CPL.V143 = { opening: { abort() { aborts++; o.hidden = true; } } };
  env.clock.advance(env.API.POLL_MS);
  ok('#openingScr 가 열리면 — 폴링 1회에 abort() 호출 · hidden 처리', aborts === 1 && o.hidden === true, { aborts });
  ok('세션 키 유지 — suppressOpening 재기록', env.W.sessionStorage.getItem('pp-opening-seen-v143') === '1' && env.API.stats().active === true && getOv(env).hidden === false);
  env.close();
}

/* ================================================================ [4-C] 시작하기 / 이어하기 */
section('[4-C] 시작하기/이어하기 — 원래 #btnStart 클릭 로직 호출 · 300ms 페이드 → pause·src 제거 → 클릭');
{
  /* (1) 준비 완료 + 저장 기록 있음 → 라벨 "이어하기" · 탭 즉시 시작 */
  const env = createEnv({ ready: true, returning: true });
  const { doc, W, API, media, clock } = env;
  await flush();
  ok('저장 기록 있음 — 라벨 "이어하기" · aria-label "게임 이어하기" · data-ready=true', getStartLabel(env).textContent === '이어하기' && getStart(env).getAttribute('aria-label') === '게임 이어하기' && getStart(env).getAttribute('data-ready') === 'true' && API.startLabel() === '이어하기');

  let clicks = 0, hiddenAtClick = null, closed = null;
  doc.getElementById('btnStart').addEventListener('click', () => { clicks++; hiddenAtClick = getOv(env).hidden; });
  doc.addEventListener('cpl-intro-closed', (e) => { closed = e.detail; });

  click(env, getStart(env));
  const st = API.stats();
  ok('이어하기 탭 — 즉시 시작 시작됨(started · ending · starts 1 · reason=start) · .is-out 페이드', st.started === true && st.ending === true && st.starts === 1 && st.reason === 'start' && getOv(env).classList.contains('is-out'));
  ok('페이드 중 — 아직 오버레이 표시 · 비디오 src 유지 · #btnStart 클릭 0', getOv(env).hidden === false && getVideo(env).getAttribute('src') === 'assets/media/intro-15s.mp4?v=184' && clicks === 0);
  const pauseBefore = media.pauseCalls, loadBefore = media.loadCalls;
  clock.advance(299);
  ok('299ms — 아직 페이드 중(오버레이 유지 · 클릭 0)', getOv(env).hidden === false && API.stats().active === true && clicks === 0);
  clock.advance(1);
  ok('300ms — 오버레이 제거(hidden · display:none · aria-hidden) · active false', getOv(env).hidden === true && getOv(env).style.display === 'none' && getOv(env).getAttribute('aria-hidden') === 'true' && API.stats().active === false && API.stats().ended === true);
  ok('비디오 정리 — pause() · src 제거 · load() 재호출(메모리 반납)', getVideo(env).hasAttribute('src') === false && media.pauseCalls > pauseBefore && media.loadCalls > loadBefore, { pause: media.pauseCalls, load: media.loadCalls });
  ok('원래 #btnStart 시작 로직 호출 — 정확히 1회 · 오버레이 사라진 뒤 클릭', clicks === 1 && hiddenAtClick === true, { clicks, hiddenAtClick });
  ok('cpl-intro-closed 이벤트 — reason start', !!closed && closed.reason === 'start', closed);
  click(env, getStart(env));
  ok('시작 후 재탭 무시 — starts 1 · clicks 1 유지', API.stats().starts === 1 && clicks === 1);
  env.close();

  /* (2) 새 게임(저장 기록 없음) → 라벨 "시작하기" · 시작하기! → 정규화 */
  const env2 = createEnv({ ready: true });
  ok('저장 기록 없음 — 라벨 "시작하기" · aria-label "게임 시작하기"', getStartLabel(env2).textContent === '시작하기' && getStart(env2).getAttribute('aria-label') === '게임 시작하기' && env2.API.startLabel() === '시작하기');
  let clicks2 = 0; env2.doc.getElementById('btnStart').addEventListener('click', () => clicks2++);
  click(env2, getStart(env2));
  env2.clock.advance(300);
  ok('새 게임 시작하기 탭 — 300ms 뒤 #btnStart.click() 1회', clicks2 === 1 && env2.API.stats().starts === 1 && env2.API.stats().clicks === 1);
  env2.close();

  /* (3) 로딩 중 탭(아직 #btnStart disabled) → 준비되는 즉시 자동 시작 */
  const env3 = createEnv({});
  await flush();
  let clicks3 = 0; env3.doc.getElementById('btnStart').addEventListener('click', () => clicks3++);
  click(env3, getStart(env3));
  ok('로딩 중 시작 탭 — 대기(pendingStart=start) · 아직 클릭 0 · 오버레이 유지', env3.API.stats().pendingStart === 'start' && env3.API.stats().started === false && clicks3 === 0 && getOv(env3).hidden === false);
  env3.setReady('이어하기');
  env3.clock.advance(env3.API.POLL_MS);
  ok('준비됨(Front=title · #btnStart 활성) — 폴링이 라벨 갱신 "이어하기" + 시작 진행(started · ending)', env3.API.stats().started === true && env3.API.stats().ending === true && getStartLabel(env3).textContent === '이어하기');
  env3.clock.advance(300);
  ok('대기 후 시작 — 300ms 뒤 #btnStart.click() 1회', clicks3 === 1 && env3.API.stats().clicks === 1);
  env3.close();
}

/* ================================================================ [4-D] 건너뛰기 · ended 루프 · 소리 거부 · 엠블럼 폴백 · 중복 설치 */
section('[4-D] 건너뛰기 = 시작 액션 · ended 루프 유지 · 소리 거부 폴백 · 엠블럼 png 폴백 · 중복 설치');
{
  /* 건너뛰기 탭 = 시작 액션 */
  const env = createEnv({ ready: true, returning: true });
  await flush();
  let clicks = 0, closed = null;
  env.doc.getElementById('btnStart').addEventListener('click', () => clicks++);
  env.doc.addEventListener('cpl-intro-closed', (e) => { closed = e.detail; });
  click(env, getSkip(env));
  const st = env.API.stats();
  ok('건너뛰기 탭 — 시작 액션과 동일(reason=skip · skips 1 · started · is-out)', st.started === true && st.ending === true && st.reason === 'skip' && st.skips === 1 && getOv(env).classList.contains('is-out'));
  click(env, getSkip(env));
  ok('건너뛰기 2연타 — 무시(스킵 1 유지)', env.API.stats().skips === 1 && env.API.stats().starts === 1);
  env.clock.advance(300);
  ok('건너뛰기 300ms 뒤 — 오버레이 제거 · #btnStart.click() 1회 · closed reason skip', getOv(env).hidden === true && clicks === 1 && closed && closed.reason === 'skip', { clicks, closed });
  env.close();

  /* ended — 통합 모드에서는 닫지 않고 루프 유지 */
  const env2 = createEnv({});
  const v2 = getVideo(env2);
  v2.dispatchEvent(new env2.W.Event('ended'));
  ok('ended 이벤트 — 닫지 않고 루프 재생(loops 1 · active · 오버레이 유지 · ended false)', env2.API.stats().loops === 1 && env2.API.stats().active === true && env2.API.stats().ended === false && env2.API.stats().ending === false && getOv(env2).hidden === false);
  env2.close();

  /* 소리 켜기 재생 거부 → 음소거 자동 복귀 */
  const env3 = createEnv({});
  await flush();
  const v3 = getVideo(env3);
  v3.__playing = false;
  env3.setPlayImpl((el) => el.muted ? Promise.resolve() : Promise.reject(new Error('NotAllowedError')));
  click(env3, getSound(env3));
  await flush(); await flush(); await flush();
  ok('언뮤트 재생 거부 — 음소거 자동 복귀 · "소리 켜기" · errors 0 · 계속 재생', v3.muted === true && env3.API.stats().muted === true && getSound(env3).textContent === '소리 켜기' && env3.API.stats().errors === 0 && env3.API.stats().active === true && env3.API.stats().ending === false, env3.API.stats());
  env3.close();

  /* 엠블럼 webp 실패 → png 폴백 */
  const env4 = createEnv({});
  const em = getEmblem(env4);
  em.dispatchEvent(new env4.W.Event('error'));
  ok('엠블럼 webp 실패 — png 폴백 1회 전환 · emblemFallback true', em.getAttribute('src') === 'assets/ui/title-emblem-v145.png' && env4.API.stats().emblemFallback === true, em.getAttribute('src'));
  em.dispatchEvent(new env4.W.Event('error'));
  ok('엠블럼 png 도 실패 — src 유지(png) · 중복 전환 없음', em.getAttribute('src') === 'assets/ui/title-emblem-v145.png');
  env4.close();

  /* 중복 설치 가드 */
  const env5 = createEnv({});
  const first = env5.API;
  env5.runModule();
  ok('중복 평가 — 같은 API 인스턴스 · 오버레이/엠블럼/시작 버튼 1개', env5.W.CPL.V178Intro === first && env5.doc.querySelectorAll('#v178Intro').length === 1 && env5.doc.querySelectorAll('#v178IntroEmblem').length === 1 && env5.doc.querySelectorAll('#v178StartBtn').length === 1);
  env5.close();
}

/* ================================================================ [4-E] error / 타임아웃 폴백 */
section('[4-E] error / 3초 타임아웃 — 오버레이 유지 · .is-poster(포스터 배경) · 시작 버튼 정상 동작');
{
  const env = createEnv({ ready: true });
  const { W, API, clock, doc } = env;
  await flush();
  let clicks = 0; doc.getElementById('btnStart').addEventListener('click', () => clicks++);
  getVideo(env).dispatchEvent(new W.Event('error'));
  const st = API.stats();
  ok('error 이벤트 — errors 1 · posterFallback · active 유지 · ending/ended 아님', st.errors === 1 && st.posterFallback === true && st.active === true && st.ending === false && st.ended === false, st);
  ok('error 폴백 — 오버레이 유지 · .is-poster(포스터 배경) · aria-hidden false', getOv(env).hidden === false && getOv(env).classList.contains('is-poster') && !getOv(env).classList.contains('is-out') && getOv(env).getAttribute('aria-hidden') === 'false');
  clock.advance(2000);
  ok('error 후 2초 지나도 — 오버레이 유지(빈/검은 화면 0) · 시작 버튼 존재 · 라벨 유지', getOv(env).hidden === false && !!getStart(env) && getStart(env).getAttribute('data-ready') === 'true' && getStartLabel(env).textContent === '시작하기');
  click(env, getStart(env));
  clock.advance(300);
  ok('error 상태에서도 시작하기 정상 — 300ms 뒤 오버레이 제거 · #btnStart.click() 1회', getOv(env).hidden === true && clicks === 1 && API.stats().clicks === 1, { clicks });
  env.close();

  /* 3초 로드 타임아웃 */
  const env2 = createEnv({ ready: true });
  const A2 = env2.API, c2 = env2.clock;
  let clicks2 = 0; env2.doc.getElementById('btnStart').addEventListener('click', () => clicks2++);
  c2.advance(2999);
  ok('2999ms — 아직 타임아웃 전(active · ending false · is-poster 아님)', A2.stats().active === true && A2.stats().ending === false && !getOv(env2).classList.contains('is-poster'));
  c2.advance(1);
  ok('3000ms 첫 프레임 미도착 — timeouts 1 · posterFallback · .is-poster · 오버레이 유지(자동 닫힘 0)', A2.stats().timeouts === 1 && A2.stats().posterFallback === true && getOv(env2).hidden === false && getOv(env2).classList.contains('is-poster') && A2.stats().active === true && A2.stats().ending === false);
  click(env2, getSkip(env2));
  c2.advance(300);
  ok('타임아웃 후 건너뛰기 — 시작 액션 정상 · #btnStart.click() 1회', clicks2 === 1 && A2.stats().clicks === 1 && getOv(env2).hidden === true);
  env2.close();

  /* loadeddata 도착 시 타임아웃 해제 */
  const env3 = createEnv({});
  getVideo(env3).dispatchEvent(new env3.W.Event('loadeddata'));
  env3.clock.advance(10000);
  ok('loadeddata 도착 — 3초 타임아웃 해제 · 10초 뒤에도 계속 유지(오버레이 · active)', env3.API.stats().active === true && env3.API.stats().ready === true && env3.API.stats().timeouts === 0 && getOv(env3).hidden === false);
  env3.close();
}

/* ================================================================ [4-F] ?nointro=1 폴백 */
section('[4-F] ?nointro=1 폴백 — v178 기존 동작(1회 재생 → 300ms 페이드아웃 → 3D 타이틀)');
{
  /* 첫 방문 — 1회 재생 */
  const env = createEnv({ search: '?nointro=1' });
  const { W, API, clock, media } = env;
  await flush();
  ok('폴백 첫 진입 — legacy · active · plays 1 · 오버레이에 is-legacy', API.stats().legacy === true && API.stats().integrated === false && API.stats().active === true && API.stats().plays === 1 && getOv(env).classList.contains('is-legacy') && getOv(env).getAttribute('data-mode') === 'legacy');
  ok('폴백 — <video> loop 없음 · 3D 오프닝 세션 키 미기록', getVideo(env).hasAttribute('loop') === false && env.W.sessionStorage.getItem('pp-opening-seen-v143') === null);
  ok('폴백 — localStorage 1회 기록', W.localStorage.getItem('ppw_intro_seen_v178') === '1');
  let closed = null; env.doc.addEventListener('cpl-intro-closed', (e) => { closed = e.detail; });
  getVideo(env).dispatchEvent(new W.Event('ended'));
  ok('폴백 ended — 즉시 페이드(.is-out) · ending · reason ended', getOv(env).classList.contains('is-out') && API.stats().ending === true && API.stats().reason === 'ended');
  clock.advance(299);
  ok('299ms — 아직 페이드 중', getOv(env).hidden === false && API.stats().active === true);
  clock.advance(1);
  ok('300ms — 오버레이 제거 · pause · src 제거(메모리 해제) · closed reason ended', getOv(env).hidden === true && API.stats().active === false && getVideo(env).hasAttribute('src') === false && media.pauseCalls >= 2 && closed && closed.reason === 'ended');
  env.close();

  /* 폴백 건너뛰기 — 300ms 페이드아웃 */
  const env2 = createEnv({ search: '?nointro=1' });
  let closed2 = null; env2.doc.addEventListener('cpl-intro-closed', (e) => { closed2 = e.detail; });
  click(env2, getSkip(env2));
  ok('폴백 건너뛰기 탭 — reason skip · skips 1 · .is-out', env2.API.stats().reason === 'skip' && env2.API.stats().skips === 1 && getOv(env2).classList.contains('is-out'));
  env2.clock.advance(300);
  ok('폴백 건너뛰기 300ms — 오버레이 제거 · active false · closed skip', getOv(env2).hidden === true && env2.API.stats().active === false && closed2 && closed2.reason === 'skip');
  env2.close();

  /* 폴백 재방문 — 자동재생 0 */
  const env3 = createEnv({ search: '?nointro=1', seen: true });
  ok('폴백 재방문 — 자동재생 0 · plays 0 · 오버레이 숨김 · 인트로 칩 존재', env3.API.stats().active === false && env3.API.stats().plays === 0 && getOv(env3).hidden === true && !!getReplay(env3) && getReplay(env3).textContent === '인트로');
  click(env3, getReplay(env3));
  ok('폴백 재방문 → 인트로 칩 탭 — 재생 · plays 1 · replays 1 · loop 없음', env3.API.stats().active === true && env3.API.stats().plays === 1 && env3.API.stats().replays === 1 && getVideo(env3).hasAttribute('loop') === false);
  env3.close();

  /* 폴백 ?intro=1 — 저장값 있어도 재생 */
  const env4 = createEnv({ search: '?nointro=1&intro=1', seen: true });
  ok('폴백 ?nointro=1&intro=1 — 시청 기록 있어도 재생 · plays 1', env4.API.stats().active === true && env4.API.stats().plays === 1 && getOv(env4).hidden === false);
  env4.close();
}

console.log('\n==================================================');
console.log('v178-intro(v179)  PASS ' + PASS + '  FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:', FAILS); process.exit(1); }
console.log('RESULT: PASS (exit 0)');
})().catch((e) => { console.error('TEST CRASH', e); process.exit(1); });
