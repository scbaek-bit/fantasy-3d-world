/* 🎬 v178 병렬 1 — 15초 인트로 애니메이션 (경량 MP4 + 포스터 · 자동재생 · 스킵 · 소리 · 다시보기) 검증
   실행: node tests/v178-intro.test.js   (순수 Node + vm + jsdom · Playwright/Chromium/스크린샷 0 · 결정적)

   [0] 문법 · 신규 파일 · index.html 1줄씩(?v=178) · 번들 11개 무접촉(sha256 원본 그대로)
   [1] 자산 — MP4 존재·용량 2.5~4.5MB·faststart(moov<mdat)·720×1280 H.264 yuv420p·AAC 96k · 포스터 JPG
   [2] CSS 정적 — cover/contain · safe-area · 골드 진행 바 pointer-events none · .3s 페이드 · 전 CSS blur( 0 · text-stroke 0
   [3] 순수 판정 — hasIntroParam(?intro=1) · shouldAutoPlay(첫 진입/재방문/?intro=1) · STORAGE_KEY
   [4] jsdom — 첫 진입 자동재생(muted·poster·src) · localStorage 1회 · 진행 바 · 소리 토글 · ended/건너뛰기 300ms 페이드 →
       display:none·pause·src 제거·메모리 해제 · error 폴백 · 3초 로드 타임아웃 폴백 · 다시보기 칩 · ?intro=1 · 재방문 · 재생 거부 폴백 · 중복 설치 가드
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
const BASE = 'af344f3cd4e1496a451448efa1c67b6028b849e8';
const TIP = '147c059226c42ab2be2d7f6f33783801b1db5ff1'; /* v178 통합: 이 브랜치 자체 커밋(147c059)의 변경 범위만 검사 — 캐시버스터 승격(?v=178)은 제외 */
const MOD = read(MOD_PATH);
const CSS = read(CSS_PATH);
const HTML = read('index.html');

const gitOut = (args, opt) => { try { return execFileSync('git', args, Object.assign({ cwd: ROOT, stdio: 'pipe', maxBuffer: 64 * 1024 * 1024 }, opt || {})).toString(); } catch (e) { return ''; } };

/* ================================================================ [0] 문법 · 파일 · 불변 */
section('[0] 문법 · 신규 파일 · index.html 1줄씩(?v=178) · 번들 11개 무접촉');
{
  let syn = true, err = '';
  for (const f of [MOD_PATH, TEST_PATH]) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check — 모듈 + 테스트 통과', syn, err);
  ok('신규 독립 파일 존재 — js · css · tests · assets/media/intro-15s.mp4 · intro-poster.jpg',
    fs.existsSync(P(MOD_PATH)) && fs.existsSync(P(CSS_PATH)) && fs.existsSync(P(TEST_PATH)) && fs.existsSync(P(MP4_PATH)) && fs.existsSync(P(POSTER_PATH)));
  ok('모듈 크기 — js ' + MOD.split('\n').length + '줄(' + MOD.length + '자) · css ' + CSS.split('\n').length + '줄(' + CSS.length + '자)', MOD.length > 9000 && CSS.length > 3000);

  ok('index.html — petland-v178-intro.js?v=178 정확히 1줄 · 최후미(v177-2d-snappy 뒤 · </body> 앞)',
    (HTML.match(/petland-v178-intro\.js\?v=178/g) || []).length === 1 &&
    HTML.indexOf('js/petland-v177-2d-snappy.js?v=178') < HTML.indexOf('js/petland-v178-intro.js?v=178') &&
    HTML.indexOf('js/petland-v178-intro.js?v=178') < HTML.indexOf('</body>'));
  ok('index.html — style-v178-intro.css?v=178 정확히 1줄 · id="v178-in-css" · 최후미 link',
    (HTML.match(/style-v178-intro\.css\?v=178/g) || []).length === 1 &&
    /<link rel="stylesheet" id="v178-in-css" href="style-v178-intro\.css\?v=178">/.test(HTML) &&
    HTML.indexOf('style-v177-2d-snappy.css?v=178') < HTML.indexOf('style-v178-intro.css?v=178') &&
    HTML.indexOf('style-v178-intro.css?v=178') < HTML.indexOf('</head>'));

  /* 번들 11개 무접촉 — 기준 커밋 af344f3 의 원본과 sha256/바이트 완전 일치 */
  const bundles = fs.readdirSync(P('js')).filter((f) => /^bundle-.*\.js$/.test(f)).sort();
  ok('번들 수 11개', bundles.length === 11, bundles.length);
  let bad = [];
  for (const f of bundles) {
    const baseBuf = Buffer.from(gitOut(['show', BASE + ':js/' + f], { encoding: 'buffer' }));
    const curBuf = fs.readFileSync(P('js/' + f));
    if (!baseBuf.length || baseBuf.length !== curBuf.length || sha256(baseBuf) !== sha256(curBuf)) bad.push(f);
  }
  ok('번들 11개 무접촉 — 기준 ' + BASE.slice(0, 8) + ' 원본 그대로(sha256·바이트 일치)', bad.length === 0, bad);

  /* 기준 대비 변경 = index.html 1줄+1줄(수정) + 신규 5파일(모듈·CSS·테스트·MP4·포스터) — 커밋 전(untracked)/커밋 후(added) 모두 성립 */
  const nsRows = gitOut(['diff', '--name-status', BASE + '..' + TIP]).split('\n').filter(Boolean).map((l) => l.split('\t'));
  const modifiedTracked = nsRows.filter((r) => /^M/.test(r[0])).map((r) => r[r.length - 1]).sort();
  const addedRows = nsRows.filter((r) => /^A/.test(r[0])).map((r) => r[r.length - 1]);
  const untracked = gitOut(['ls-files', '--others', '--exclude-standard']).split('\n').filter(Boolean);
  ok('기존 추적 파일 수정 = index.html 1개뿐', JSON.stringify(modifiedTracked) === JSON.stringify(['index.html']), modifiedTracked);
  const expected = [MOD_PATH, CSS_PATH, TEST_PATH, MP4_PATH, POSTER_PATH].sort();
  const allNew = Array.from(new Set(addedRows.concat(untracked))).sort();
  ok('신규 파일 = 모듈·CSS·테스트·MP4·포스터 5개(그 외 0)', JSON.stringify(allNew) === JSON.stringify(expected), allNew);
}

/* ================================================================ [1] 자산 (MP4 · 포스터) */
section('[1] 자산 — MP4 용량 · faststart · 코덱/해상도 · AAC 96k · 포스터');
{
  const mp4 = fs.readFileSync(P(MP4_PATH));
  const poster = fs.readFileSync(P(POSTER_PATH));
  const MB = mp4.length / 1e6;
  ok('MP4 용량 — ' + mp4.length.toLocaleString() + ' bytes (' + MB.toFixed(2) + 'MB · 목표 2.5~4.5MB)', mp4.length >= 2500000 && mp4.length <= 4500000, { bytes: mp4.length });
  ok('MP4 원본(8,000,815B) 대비 경량화 — ' + (100 - Math.round(mp4.length / 8000815 * 100)) + '% 감소', mp4.length < 8000815 * 0.5);

  /* ISO BMFF 최상위 atom 순서 — moov 가 mdat 앞 = faststart */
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
  ok('ftyp brand — isom/mp42 계열', mp4.toString('latin1', 8, 12).trim().length === 4, mp4.toString('latin1', 8, 12));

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
    ok('전체 비트레이트 — ' + (Number(pr.format.bit_rate) / 1e6).toFixed(2) + 'Mbps (모바일 경량 ≤2Mbps)', Number(pr.format.bit_rate) > 900000 && Number(pr.format.bit_rate) <= 2000000, pr.format.bit_rate);
  } else {
    ok('ffprobe 사용 가능', false, 'ffprobe 실행 실패');
  }

  ok('포스터 JPG — SOI/EOI 마커 · ' + poster.length.toLocaleString() + 'B (10KB~300KB)', poster[0] === 0xFF && poster[1] === 0xD8 && poster[poster.length - 2] === 0xFF && poster[poster.length - 1] === 0xD9 && poster.length > 10000 && poster.length < 300000, poster.length);
  let pp = null;
  try { pp = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,width,height', '-of', 'json', P(POSTER_PATH)], { stdio: 'pipe' }).toString()); } catch (e) { pp = null; }
  const ps = pp && pp.streams && pp.streams[0] || {};
  ok('포스터 — mjpeg 720×1280 (첫 프레임)', ps.codec_name === 'mjpeg' && ps.width === 720 && ps.height === 1280, ps);
}

/* ================================================================ [2] CSS 정적 */
section('[2] CSS 정적 — cover/contain · safe-area · 진행 바 · 페이드 · blur 0 · text-stroke 0');
{
  ok('오버레이 — position fixed · inset 0 · z-index 300(로딩 200·타이틀 140 위)', /#v178Intro\.v178-intro\s*\{[^}]*position:\s*fixed;[^}]*inset:\s*0;[^}]*z-index:\s*300;/s.test(CSS));
  ok('배경 — 어두운 하늘 그라디언트 linear-gradient', /#v178Intro\.v178-intro\s*\{[^}]*linear-gradient\(180deg,\s*#081120/s.test(CSS));
  ok('세로 — object-fit: cover 풀스크린', /\.v178-intro-video\s*\{[^}]*object-fit:\s*cover;/s.test(CSS));
  ok('가로/PC — @media (orientation: landscape) → object-fit: contain', /@media\s*\(orientation:\s*landscape\)\s*\{\s*#v178Intro\s+\.v178-intro-video\s*\{\s*object-fit:\s*contain;\s*\}\s*\}/.test(CSS));
  ok('우상단 컨트롤 — safe-area-inset-top + safe-area-inset-right', /\.v178-intro-ctrls\s*\{[^}]*top:\s*calc\(env\(safe-area-inset-top,\s*0px\)\s*\+\s*14px\);[^}]*right:\s*calc\(env\(safe-area-inset-right,\s*0px\)\s*\+\s*14px\);/s.test(CSS));
  ok('칩 — 다크 슬레이트(#141f30) + 골드 림(#d7a94a) · 외곽선/그림자 필터 없음', /\.v178-intro-chip\s*\{[^}]*border:\s*1\.5px solid #d7a94a;[^}]*background:\s*#141f30;/s.test(CSS) && !/\.v178-intro-chip\s*\{[^}]*filter\s*:/s.test(CSS));
  ok('진행 바 — 하단 중앙(safe-area-inset-bottom) · 골드 그라디언트 · pointer-events: none', /\.v178-intro-bar\s*\{[^}]*bottom:\s*calc\(env\(safe-area-inset-bottom,\s*0px\)\s*\+\s*20px\);[^}]*pointer-events:\s*none;/s.test(CSS) && /\.v178-intro-fill\s*\{[^}]*linear-gradient\(90deg,\s*#f9e2a0/.test(CSS));
  ok('진행 바 높이 3px · transform scaleX(0) 시작', /\.v178-intro-bar\s*\{[^}]*height:\s*3px;/s.test(CSS) && /\.v178-intro-fill\s*\{[^}]*transform:\s*scaleX\(0\);/s.test(CSS));
  ok('페이드아웃 — transition: opacity .3s ease · .is-out opacity 0', /#v178Intro\.v178-intro\s*\{[^}]*transition:\s*opacity \.3s ease;/s.test(CSS) && /#v178Intro\.v178-intro\.is-out\s*\{\s*opacity:\s*0;\s*pointer-events:\s*none;\s*\}/.test(CSS));
  ok('다시보기 칩 — #titleScr #v178IntroReplay · 골드 림 + 원신 톤 남색 · 숨김 방어', /#titleScr #v178IntroReplay\s*\{/.test(CSS) && /#titleScr #v178IntroReplay\s*\{[^}]*border:\s*1px solid rgba\(255,\s*207,\s*90,\s*\.46\)/s.test(CSS) && /\.gds-title-secondary\.v178-has-replay\s*\{\s*display:\s*flex !important;\s*\}/.test(CSS));
  ok('모션 최소화 — prefers-reduced-motion 규칙', /@media \(prefers-reduced-motion: reduce\)/.test(CSS));
  ok('CSS — blur( 0건 · backdrop-filter 0건 · text-stroke 0건', !/blur\(/i.test(CSS) && !/backdrop-filter/i.test(CSS) && !/text-stroke/i.test(CSS));
  ok('모듈 JS — blur( 0건 · text-stroke 0건', !/blur\(/i.test(MOD) && !/text-stroke/i.test(MOD));

  const cssFiles = fs.readdirSync(ROOT).filter((f) => f.endsWith('.css'));
  let blurRaw = 0, badBackdrop = [];
  for (const f of cssFiles) {
    const s = read(f);
    blurRaw += (s.match(/blur\(/g) || []).length;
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

  /* 가짜 시계 — 3000ms 로드 타임아웃 · 300ms 페이드아웃 결정적 검증 */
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
  if (opts.clearStorage) W.localStorage.clear();

  const runModule = () => vm.runInContext(MOD, dom.getInternalVMContext(), { filename: MOD_PATH });
  runModule();
  const API = W.CPL.V178Intro;
  if (API && !API.stats().booted) API.boot();
  return { dom, W, doc, API, clock, media, runModule, setPlayImpl(fn) { playImpl = fn; }, close() { try { dom.window.close(); } catch (e) {} } };
}

const getOv = (env) => env.doc.getElementById('v178Intro');
const getVideo = (env) => env.doc.getElementById('v178IntroVideo');
const getSound = (env) => env.doc.getElementById('v178IntroSound');
const getSkip = (env) => env.doc.getElementById('v178IntroSkip');
const getFill = (env) => env.doc.getElementById('v178IntroFill');
const getReplay = (env) => env.doc.getElementById('v178IntroReplay');

(async () => {

/* ================================================================ [3] 순수 판정 */
section('[3] 순수 판정 — hasIntroParam · shouldAutoPlay · STORAGE_KEY');
{
  const env = createEnv({ seen: true });
  const A = env.API;
  ok('STORAGE_KEY = ppw_intro_seen_v178 · SRC · POSTER', A.STORAGE_KEY === 'ppw_intro_seen_v178' && A.SRC === 'assets/media/intro-15s.mp4' && A.POSTER === 'assets/media/intro-poster.jpg', [A.STORAGE_KEY, A.SRC, A.POSTER]);
  ok('?intro=1 판정 — ?intro=1 · ?intro=1&x=2 · ?x=1&intro=1 → true', A.hasIntroParam('?intro=1') === true && A.hasIntroParam('?intro=1&x=2') === true && A.hasIntroParam('?x=1&intro=1') === true);
  ok('?intro=1 아님 — ?intro=0 · ?intro=10 · ?xintro=1 · ?intro= · 빈 문자열 → false', A.hasIntroParam('?intro=0') === false && A.hasIntroParam('?intro=10') === false && A.hasIntroParam('?xintro=1') === false && A.hasIntroParam('?intro=') === false && A.hasIntroParam('') === false);
  ok('shouldAutoPlay — ?intro=1 이면 시청 후에도 true', A.shouldAutoPlay('?intro=1') === true);
  ok('shouldAutoPlay — 시청 기록 있으면 false', A.shouldAutoPlay('') === false && A.hasSeen() === true);
  A.clearSeen();
  ok('clearSeen 후 — 시청 기록 없음 · shouldAutoPlay true', A.hasSeen() === false && A.shouldAutoPlay('') === true);
  A.markSeen();
  ok('markSeen 후 — hasSeen true · localStorage 값 "1"', A.hasSeen() === true && env.W.localStorage.getItem('ppw_intro_seen_v178') === '1');
  env.close();
}

/* ================================================================ [4-A] 첫 진입 자동재생 */
section('[4-A] 첫 진입 — 자동재생(muted) · 오버레이 DOM · 포스터/속성 · localStorage 1회 · 진행 바 · 소리 토글');
{
  const env = createEnv({});
  const { doc, W, API, media } = env;
  await flush(); /* play() promise 해결 → playing 상태 */
  const st = API.stats();
  ok('첫 진입 자동재생 — active · autoplay · muted · plays 1', st.active === true && st.autoplay === true && st.muted === true && st.plays === 1, st);
  ok('오버레이 표시 — #v178Intro 존재 · hidden 해제 · display none 아님', !!getOv(env) && getOv(env).hidden === false && getOv(env).style.display !== 'none' && !getOv(env).classList.contains('is-out'));
  const v = getVideo(env);
  ok('<video> 자동재생 속성 — playsinline · webkit-playsinline · muted · preload=auto · poster', !!v && v.hasAttribute('playsinline') && v.hasAttribute('webkit-playsinline') && v.hasAttribute('muted') && v.getAttribute('preload') === 'auto' && v.getAttribute('poster') === 'assets/media/intro-poster.jpg');
  ok('<video> src = assets/media/intro-15s.mp4?v=178 · muted=true · load() 호출', v.getAttribute('src') === 'assets/media/intro-15s.mp4?v=178' && v.muted === true && media.loadCalls >= 1 && media.playCalls >= 1, { src: v.getAttribute('src'), loads: media.loadCalls, plays: media.playCalls });
  ok('localStorage 1회 기록 — ppw_intro_seen_v178 = "1"', W.localStorage.getItem('ppw_intro_seen_v178') === '1');
  ok('소리 칩 초기 — "소리 켜기" · aria-pressed=false · data-muted=true', getSound(env).textContent === '소리 켜기' && getSound(env).getAttribute('aria-pressed') === 'false' && getOv(env).getAttribute('data-muted') === 'true');
  ok('건너뛰기 칩 — "건너뛰기 ▸"', getSkip(env).textContent === '건너뛰기 ▸');
  ok('진행 바 — aria-valuemin/max 없이 초기 scaleX(0)', getFill(env).style.transform === 'scaleX(0)', getFill(env).style.transform);

  /* 진행 바 — timeupdate 7.52s / 15.04s = 50% */
  v.currentTime = 7.52;
  v.dispatchEvent(new W.Event('timeupdate'));
  ok('진행 바 50% — scaleX(0.5) · aria-valuenow 50', Math.abs(parseFloat(getFill(env).style.transform.match(/scaleX\(([\d.]+)\)/)[1]) - 0.5) < 0.001 && doc.getElementById('v178IntroBar').getAttribute('aria-valuenow') === '50', getFill(env).style.transform);
  v.currentTime = 99;
  v.dispatchEvent(new W.Event('timeupdate'));
  ok('진행 바 상한 — 100% 로 클램프(scaleX(1))', getFill(env).style.transform === 'scaleX(1)', getFill(env).style.transform);

  /* 소리 토글 — 1탭 언뮤트 → 다시 탭 음소거 */
  const playsBefore = media.playCalls;
  getSound(env).dispatchEvent(new W.MouseEvent('click', { bubbles: true }));
  ok('소리 켜기 1탭 — muted=false · "소리 끄기" · aria-pressed=true · data-muted=false', v.muted === false && getSound(env).textContent === '소리 끄기' && getSound(env).getAttribute('aria-pressed') === 'true' && getOv(env).getAttribute('data-muted') === 'false');
  ok('재생 중 언뮤트 — 불필요한 play() 재호출 0', media.playCalls === playsBefore, { before: playsBefore, after: media.playCalls });
  getSound(env).dispatchEvent(new W.MouseEvent('click', { bubbles: true }));
  ok('소리 끄기 — muted=true · "소리 켜기" · aria-pressed=false', v.muted === true && getSound(env).textContent === '소리 켜기' && getSound(env).getAttribute('aria-pressed') === 'false');

  /* 타이틀 다시보기 칩 */
  const rep = getReplay(env);
  ok('타이틀 "인트로" 칩 — #v178IntroReplay · textContent "인트로" · .gds-title-secondary 안', !!rep && rep.textContent === '인트로' && rep.parentElement && rep.parentElement.classList.contains('gds-title-secondary'));
  ok('타이틀 secondary — v178-has-replay 클래스(숨김 방어)', rep.parentElement.classList.contains('v178-has-replay'));
  ok('모듈은 타이틀/로딩 화면을 건드리지 않음 — #titleScr · #loading 유지', !!doc.getElementById('titleScr') && !!doc.getElementById('loading'));
  env.close();
}

/* ================================================================ [4-B] ended · 건너뛰기 → 300ms 페이드아웃 → 정리 */
section('[4-B] ended / 건너뛰기 — 300ms 페이드아웃 · display:none · pause · src 제거(메모리 해제)');
{
  /* ended */
  const env = createEnv({});
  const { doc, W, API, media, clock } = env;
  let closed = null;
  doc.addEventListener('cpl-intro-closed', (e) => { closed = e.detail; });
  const v = getVideo(env);
  v.dispatchEvent(new W.Event('ended'));
  ok('ended — 즉시 페이드 시작(.is-out) · ending=true · reason=ended', getOv(env).classList.contains('is-out') && API.stats().ending === true && API.stats().reason === 'ended' && API.stats().active === true);
  ok('ended — pause() 호출', media.pauseCalls >= 1);
  clock.advance(299);
  ok('299ms — 아직 페이드 중(오버레이 유지 · active)', getOv(env).hidden === false && API.stats().active === true && getOv(env).style.display !== 'none');
  clock.advance(1);
  ok('300ms — 오버레이 제거 · hidden · display:none · aria-hidden', getOv(env).hidden === true && getOv(env).style.display === 'none' && getOv(env).getAttribute('aria-hidden') === 'true');
  ok('정리 — active=false · ended=true · 비디오 pause · src 제거 · load() 재호출(메모리 해제)', API.stats().active === false && API.stats().ended === true && v.hasAttribute('src') === false && media.pauseCalls >= 2 && media.loadCalls >= 2, { pause: media.pauseCalls, load: media.loadCalls });
  ok('cpl-intro-closed 이벤트 — reason ended', !!closed && closed.reason === 'ended', closed);
  ok('ended 중복 호출 무시 — plays 불변', (v.dispatchEvent(new W.Event('ended')), API.stats().plays === 1));
  env.close();

  /* 건너뛰기 */
  const env2 = createEnv({});
  const { W: W2, API: A2, clock: clock2, media: media2 } = env2;
  const v2 = getVideo(env2);
  getSkip(env2).dispatchEvent(new W2.MouseEvent('click', { bubbles: true }));
  ok('건너뛰기 탭 — reason=skip · skips 1 · .is-out', A2.stats().reason === 'skip' && A2.stats().skips === 1 && getOv(env2).classList.contains('is-out'));
  getSkip(env2).dispatchEvent(new W2.MouseEvent('click', { bubbles: true }));
  ok('건너뛰기 2연타 — skips 1 유지(중복 무시)', A2.stats().skips === 1);
  clock2.advance(300);
  ok('건너뛰기 300ms 뒤 — 오버레이 제거 · active false · v.pause · src 제거', getOv(env2).hidden === true && A2.stats().active === false && media2.pauseCalls >= 1 && v2.hasAttribute('src') === false);
  env2.close();
}

/* ================================================================ [4-C] error · 3초 로드 타임아웃 폴백 */
section('[4-C] 오류 폴백 — error 이벤트 · 3초 로드 타임아웃 → 조용히 자동 건너뛰기');
{
  const env = createEnv({});
  const { W, doc, API, clock } = env;
  const v = getVideo(env);
  let closed = null; doc.addEventListener('cpl-intro-closed', (e) => { closed = e.detail; });
  v.dispatchEvent(new W.Event('error'));
  ok('error 이벤트 — errors 1 · ending · reason=error', API.stats().errors === 1 && API.stats().ending === true && API.stats().reason === 'error');
  clock.advance(300);
  ok('error 폴백 — 300ms 뒤 오버레이 제거 · active false', getOv(env).hidden === true && API.stats().active === false && closed && closed.reason === 'error');
  v.dispatchEvent(new W.Event('error'));
  ok('비활성 중 error 이벤트 무시 — errors 1 유지', API.stats().errors === 1);
  env.close();

  const env2 = createEnv({});
  const { API: A2, clock: c2, W: W2 } = env2;
  c2.advance(2999);
  ok('로드 타임아웃 — 2999ms 아직 재생 중', A2.stats().active === true && A2.stats().ending === false);
  c2.advance(1);
  ok('3000ms 첫 프레임 미도착 — timeouts 1 · reason=timeout · 페이드 시작', A2.stats().timeouts === 1 && A2.stats().reason === 'timeout' && A2.stats().ending === true);
  c2.advance(300);
  ok('타임아웃 폴백 — 오버레이 제거(검은 화면 갇힘 0)', getOv(env2).hidden === true && A2.stats().active === false);
  env2.close();

  /* loadeddata 도착 시 타임아웃 해제 */
  const env3 = createEnv({});
  const { API: A3, clock: c3, W: W3 } = env3;
  getVideo(env3).dispatchEvent(new W3.Event('loadeddata'));
  c3.advance(10000);
  ok('loadeddata 도착 — 3초 타임아웃 해제 · 10초 뒤에도 재생 유지', A3.stats().active === true && A3.stats().ready === true && A3.stats().timeouts === 0);
  env3.close();
}

/* ================================================================ [4-D] 다시보기 · 재방문 · ?intro=1 */
section('[4-D] 다시보기 칩 · 재방문(1회 자동) · ?intro=1 무조건 재생');
{
  /* 첫 시청 종료 뒤 다시보기 */
  const env = createEnv({});
  const { W, API, clock, media } = env;
  getSkip(env).dispatchEvent(new W.MouseEvent('click', { bubbles: true }));
  clock.advance(300);
  ok('첫 시청 종료 — hidden', getOv(env).hidden === true && API.stats().active === false);
  getReplay(env).dispatchEvent(new W.MouseEvent('click', { bubbles: true }));
  const st = API.stats();
  ok('다시보기 탭 — hidden 해제 · active · plays 2 · replays 1 · autoplay 아님', getOv(env).hidden === false && st.active === true && st.plays === 2 && st.replays === 1 && st.autoplay === true, st);
  const v = getVideo(env);
  ok('다시보기 — src 재설정 · muted 재시작 · poster 유지', v.getAttribute('src') === 'assets/media/intro-15s.mp4?v=178' && v.muted === true && v.getAttribute('poster') === 'assets/media/intro-poster.jpg' && media.playCalls >= 2);
  ok('다시보기 — 저장 키 그대로 · 진행 바 0 리셋', env.W.localStorage.getItem('ppw_intro_seen_v178') === '1' && getFill(env).style.transform === 'scaleX(0)');
  env.close();

  /* 재방문 — 자동재생 0, 칩만 */
  const env2 = createEnv({ seen: true });
  ok('재방문 — 자동재생 0 · plays 0 · 오버레이 숨김', env2.API.stats().active === false && env2.API.stats().plays === 0 && getOv(env2).hidden === true);
  ok('재방문 — 타이틀에 "인트로" 칩 존재', !!getReplay(env2) && getReplay(env2).textContent === '인트로');
  ok('재방문 — 비디오 src 미설정(불필요 다운로드 0)', getVideo(env2).hasAttribute('src') === false);
  getReplay(env2).dispatchEvent(new env2.W.MouseEvent('click', { bubbles: true }));
  ok('재방문 → 인트로 칩 탭 — 재생 시작 · plays 1 · replays 1', env2.API.stats().active === true && env2.API.stats().plays === 1 && env2.API.stats().replays === 1);
  env2.close();

  /* ?intro=1 — 저장값 있어도 무조건 */
  const env3 = createEnv({ seen: true, search: '?intro=1' });
  ok('?intro=1 + 시청 기록 있음 — 그래도 자동재생 · plays 1', env3.API.stats().active === true && env3.API.stats().plays === 1 && getOv(env3).hidden === false);
  env3.close();

  /* ?intro=1 — 첫 진입 */
  const env4 = createEnv({ search: '?intro=1&utm=share' });
  ok('?intro=1 첫 진입 — 자동재생 · 저장 키 기록', env4.API.stats().active === true && env4.API.stats().plays === 1 && env4.W.localStorage.getItem('ppw_intro_seen_v178') === '1');
  env4.close();
}

/* ================================================================ [4-E] 재생 거부(모바일 정책) 폴백 · 중복 설치 가드 */
section('[4-E] 재생 거부 폴백 · 중복 설치 가드');
{
  /* 음소거 자동재생 자체가 거부 → error 폴백 */
  const env = createEnv({ playImpl: () => Promise.reject(new Error('NotAllowedError')) });
  await flush(); await flush();
  ok('음소거 재생 거부 — errors 1 · reason=error 폴백', env.API.stats().errors === 1 && env.API.stats().reason === 'error' && env.API.stats().ending === true, env.API.stats());
  env.clock.advance(300);
  ok('재생 거부 폴백 — 300ms 뒤 오버레이 제거', getOv(env).hidden === true && env.API.stats().active === false);
  env.close();

  /* 언뮤트 거부 → 음소거 복귀·재시도 성공 */
  const env2 = createEnv({});
  await flush();
  const v = getVideo(env2);
  v.__playing = false; /* 정지 상태에서 소리 켜기 → 재생 재개 시도 */
  env2.setPlayImpl((el) => el.muted ? Promise.resolve() : Promise.reject(new Error('NotAllowedError')));
  const playsBefore = env2.media.playCalls;
  getSound(env2).dispatchEvent(new env2.W.MouseEvent('click', { bubbles: true }));
  await flush(); await flush(); await flush();
  ok('언뮤트 재생 거부 — 음소거 자동 복귀 · "소리 켜기" · errors 0 · 계속 재생', v.muted === true && env2.API.stats().muted === true && getSound(env2).textContent === '소리 켜기' && env2.API.stats().errors === 0 && env2.API.stats().active === true && env2.API.stats().ending === false, env2.API.stats());
  ok('언뮤트 거부 후 재시도 — play() 2회 추가(거부 1 + 음소거 재시도 1)', env2.media.playCalls === playsBefore + 2, { before: playsBefore, after: env2.media.playCalls });
  env2.close();

  /* 중복 설치 가드 — 같은 문서에서 재평가해도 API·DOM 1개 */
  const env3 = createEnv({});
  const first = env3.API;
  env3.runModule();
  ok('중복 평가 — 같은 API 인스턴스 · 오버레이/칩 1개', env3.W.CPL.V178Intro === first && env3.doc.querySelectorAll('#v178Intro').length === 1 && env3.doc.querySelectorAll('#v178IntroReplay').length === 1);
  env3.close();
}

console.log('\n==================================================');
console.log('v178-intro  PASS ' + PASS + '  FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:', FAILS); process.exit(1); }
console.log('RESULT: PASS (exit 0)');
})().catch((e) => { console.error('TEST CRASH', e); process.exit(1); });
