// v144 병렬 3 — 물고기 선택 모달 실브라우저 검증 (3D 썸네일 통일 · 등급 1줄 · 카드 탭 in-place 스크롤 유지 · 치어 출발 · 미니 리더보드 · 물약바 숨김)
// 실행: 로컬 정적 서버를 띄운 뒤  GAME_URL=http://127.0.0.1:8794/  node tests/browser/v144-aqua-pick-scroll.cjs
// (선택) CHROMIUM_PATH=/workspace/.pw-browsers/.../chrome  NODE_PATH=.../node_modules
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
let PASS = 0;
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : JSON.stringify(detail)); }
  else { console.log('  FAIL', name, JSON.stringify(detail)); throw new Error('FAIL ' + name); }
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--disable-gpu-watchdog', '--disable-dev-shm-usage', '--mute-audio'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'ko-KR', colorScheme: 'light' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e.message || e).slice(0, 200)));
    page.on('console', m => { if (m.type() === 'error' && !/WebGL|GPU stall|THREE\.WebGLProgram|VALIDATE_STATUS/i.test(m.text())) errors.push('CON ' + m.text().slice(0, 200)); });
    const url = process.env.GAME_URL || 'http://127.0.0.1:8794/index.html?v=142';
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.waitForFunction(() => !!((document.getElementById('loading') || {}).classList && document.getElementById('loading').classList.contains('done') || (window.FANTASY && FANTASY.ready)), null, { timeout: 120000 });
    await sleep(300);
    await page.evaluate(() => { try { CPL.game.creatorDone = true; } catch (e) {} try { FANTASY.api.startDirect(); } catch (e) {} });
    await sleep(1000);
    await page.evaluate(() => { try { FANTASY.api.ftueSkip && FANTASY.api.ftueSkip(); } catch (e) {} for (let i = 0; i < 9; i++) { const b = document.getElementById('pokeNext'); const p = document.getElementById('poke'); if (b && p && p.classList.contains('on')) b.click(); else break; } });
    await page.waitForFunction(() => !!(window.CPL && CPL.AquaTraits && CPL.AquaTraits.applied && CPL.AquaTraits.applied() && document.getElementById('aquaTraitsCss')), null, { timeout: 40000 });
    console.log('  · module+css ready');

    /* 20종(치비로 덮였던 7종 포함) 소유 상태로 선택 모달 열기 */
    const skins = ['clownfish_common', 'turtle_common', 'puffer_common', 'jelly_common', 'shark_common', 'whale_shark_common', 'seahorse_common',
      'blue_tang_common', 'tetra_common', 'angler_common', 'orca_common', 'humphead_common', 'butterfly_common', 'cowfish_common', 'parrot_common',
      'goldfish_common', 'koi_rare', 'swordfish_common', 'manta_ray_common', 'piranha_rare'];
    await page.evaluate((sk) => { const a = CPL.game.arcade; a.aquaSkins = sk.slice(); a.aquaSkin = sk[0]; FANTASY.api.arcadeStart('aqua', 1); }, skins);
    await page.waitForFunction(() => { const p = document.getElementById('aquaFishPick'); return !!(p && p.classList.contains('open') && p.querySelector('.aqpk-card[data-v144]')); }, null, { timeout: 25000 });
    await sleep(300);

    /* 1) 썸네일 100% 3D 렌더 · 2D 치비 0 · 부제 등급 1개 · 특성 칩 */
    const pick = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('#aquaFishPick .aqpk-card')];
      const thumbs = cards.map(c => { const im = c.querySelector('.aqpk-th img'); return im ? im.getAttribute('src') : null; });
      const chibiThumbs = cards.filter(c => c.querySelector('.aqpk-th img[src*="assets/icons/chibi"]') || c.querySelector('.aqpk-th .aq-cb')).length;
      const subs = cards.map(c => (c.querySelector('.aqpk-tx small') || {}).textContent || '');
      const chips = cards.map(c => { const t = c.querySelector('.aqpk-tr'); if (!t) return null; const sp = t.querySelector('span'); return { text: sp.textContent, lines: Math.round(sp.getBoundingClientRect().height / (parseFloat(getComputedStyle(t).lineHeight) || 1)), trunc: sp.scrollWidth > sp.clientWidth + 1 }; });
      return { n: cards.length, thumbs, chibiThumbs, subs, chips, tipOk: cards.every(c => c.getAttribute('data-v144') === '1') };
    });
    ok('카드 20장 전부 3D 물고기 렌더(webp) 썸네일 — 2D 치비 물고기 0개', pick.n === 20 && pick.thumbs.every(u => /^assets\/artpack\/survival-aqua\/fish-[a-z_]+\.webp\?v=144$/.test(u || '')) && pick.chibiThumbs === 0, { n: pick.n, sample: pick.thumbs.slice(0, 7) });
    ok('치비로 덮였던 7종도 3D 로 — 흰동가리·바다거북·복어·해파리·상어·고래상어(fish-shark)·해마(fish-butterfly)', /fish-clownfish/.test(pick.thumbs[0]) && /fish-turtle/.test(pick.thumbs[1]) && /fish-puffer/.test(pick.thumbs[2]) && /fish-jelly/.test(pick.thumbs[3]) && /fish-shark/.test(pick.thumbs[4]) && /fish-shark/.test(pick.thumbs[5]) && /fish-butterfly/.test(pick.thumbs[6]), pick.thumbs.slice(0, 7));
    ok('부제 정돈 — 등급 1개(일반/희귀/영웅/전설)만 · " · " 중복 0', pick.subs.every(s => ['일반', '희귀', '영웅', '전설'].includes(s)) && pick.subs.every(s => !s.includes('·')), Array.from(new Set(pick.subs)));
    ok('특성 칩 20/20 1줄 · 무잘림', pick.chips.every(c => c && c.lines === 1 && !c.trunc), pick.chips.slice(0, 3));

    /* 2) 스크롤 > 150 → 아래쪽 카드 탭 → scrollTop 동일 유지 (재렌더 0 · in-place) */
    const before = await page.evaluate(() => {
      const grid = document.getElementById('aqpkGrid');
      grid.scrollTop = 240;
      const cards = [...document.querySelectorAll('#aquaFishPick .aqpk-card')];
      const g = grid.getBoundingClientRect();
      /* 스크롤 후 그리드 뷰포트 한가운데 있는 카드 = 아래쪽 카드 */
      const target = cards.map(c => ({ c, r: c.getBoundingClientRect() })).filter(x => { const cy = (x.r.top + x.r.bottom) / 2; return cy > g.top + 40 && cy < g.bottom - 40; })[0];
      if (!target) return { err: 'no visible card' };
      target.c.__v144mark = 1; grid.__v144mark = 1;
      const prevOn = document.querySelector('#aquaFishPick .aqpk-card.on');
      if (prevOn) prevOn.__v144prev = 1;
      return { scrollTop: grid.scrollTop, clientH: grid.clientHeight, scrollH: grid.scrollHeight, key: target.c.getAttribute('data-aqpk'), prevKey: prevOn ? prevOn.getAttribute('data-aqpk') : null };
    });
    ok('그리드 스크롤 가능(내용 > 화면) · scrollTop > 150 으로 내림', before.scrollTop > 150 && before.scrollH > before.clientH + 50, before);
    await page.evaluate(() => {
      const grid = document.getElementById('aqpkGrid'); const g = grid.getBoundingClientRect();
      const cards = [...document.querySelectorAll('#aquaFishPick .aqpk-card')];
      const t = cards.find(c => { const r = c.getBoundingClientRect(); const cy = (r.top + r.bottom) / 2; return cy > g.top + 40 && cy < g.bottom - 40; });
      t.click();
    });
    await sleep(350);
    const after = await page.evaluate((key) => {
      const grid = document.getElementById('aqpkGrid'); const cards = [...document.querySelectorAll('#aquaFishPick .aqpk-card')];
      const onEls = cards.filter(c => c.classList.contains('on'));
      const ck = document.querySelector('#aquaFishPick .aqpk-ck'); const on = onEls[0]; const onR = on ? on.getBoundingClientRect() : null; const ckR = ck ? ck.getBoundingClientRect() : null;
      const sameNode = !!(grid && grid.__v144mark === 1) && cards.every(c => c.__v144mark === 1 || c === on || c.__v144markPrev === 1);
      return { scrollTop: grid.scrollTop, onKey: on ? on.getAttribute('data-aqpk') : null, nOn: onEls.length, nChecks: document.querySelectorAll('#aquaFishPick .aqpk-ck').length, goText: document.getElementById('aqpkGo').textContent, sameGridNode: !!(grid && grid.__v144mark === 1), prevStillOn: cards.some(c => c.__v144prev === 1 && c.classList.contains('on')), ariaOn: on ? on.getAttribute('aria-pressed') : null, checkNearOn: !!(ckR && onR && ckR.left > onR.left && ckR.right < onR.right + 8 && ckR.top > onR.top - 8 && ckR.bottom < onR.bottom) };
    }, before.key);
    ok('아래쪽 카드 탭 → scrollTop 동일 유지(±1px) · 같은 그리드 DOM 노드(전체 재렌더 0)', Math.abs(after.scrollTop - before.scrollTop) <= 1 && after.sameGridNode === true, { before: before.scrollTop, after: after.scrollTop });
    ok('선택 이동 — 클릭 카드만 .on + aria-pressed=true + ✓ 체크 1개 · 이전 카드 해제 · 시작 버튼 문구 갱신', after.onKey === before.key && after.nOn === 1 && after.nChecks === 1 && after.ariaOn === 'true' && after.prevStillOn === false && after.goText.indexOf('시작하기! · ') === 0 && after.goText.length > 8, after);

    /* 3) 시작하기! → 아주 작은 치어 출발 · 인게임 HUD(리더보드/카운트다운/슬림 바) 확인 */
    await page.evaluate(() => { document.getElementById('aqpkGo').click(); });
    await page.waitForFunction(() => { try { const s = CPL.W.aquaState(); return !!(s && s.active && s.t > 0.25); } catch (e) { return false; } }, null, { timeout: 30000 });
    await sleep(250);
    const run = await page.evaluate((key) => {
      const s = CPL.W.aquaState();
      const rk = document.getElementById('aqRankMini'); const list = rk ? rk.querySelector('#aqrmList') : null; const rows = rk ? [...rk.querySelectorAll('.aqrm-row')] : [];
      const rc = rk ? rk.getBoundingClientRect() : null; const lst = list ? list.getBoundingClientRect() : null;
      const me = rk ? rk.querySelector('.aqrm-row.me') : null;
      const fc = document.getElementById('aqFrenzyCd'); const sb = document.getElementById('aqSlimBar');
      const ats = CPL.AquaTraits.state();
      return { skin: s.aquaSkin, cm: s.cm, lv: s.lv, eff: s.eff, key, at: { running: ats.running, key: ats.key, sizeApplied: ats.sizeApplied, fc: ats.fc && ats.fc.text, stage: ats.stage, danger: ats.danger }, passes: s.passes,
        rkVisible: !!(rk && getComputedStyle(rk).display !== 'none' && rc.width > 0), rkRect: rc ? [Math.round(rc.x), Math.round(rc.y), Math.round(rc.width), Math.round(rc.height)] : null,
        rkBg: rk ? getComputedStyle(rk).backgroundColor : null, rkRows: rows.length, rkIcons: rows.filter(r => { const im = r.querySelector('img.aqrm-ic'); return !!(im && /survival-aqua\/fish-.*\.webp/.test(im.getAttribute('src'))); }).length,
        rkList: list ? { h: Math.round(lst.height), ch: list.clientHeight, sh: list.scrollHeight, oy: getComputedStyle(list).overflowY, top: Math.round(lst.top) } : null,
        meText: me ? me.textContent : null, meBg: me ? getComputedStyle(me).backgroundColor : null, rkTrim: rk ? getComputedStyle(rk).textBoxTrim : null, rowFs: rows[0] ? getComputedStyle(rows[0]).fontSize : null,
        fcText: fc ? fc.textContent : null, fcVis: fc ? getComputedStyle(fc).visibility : null, sbVis: sb ? getComputedStyle(sb).visibility : null, sbText: sb ? sb.textContent : null,
        rkCollapsed: rk ? rk.classList.contains('collapsed') : null
      };
    }, before.key);
    ok('출발 — 클릭한 ' + before.key + ' 로 시작 · 아주 작은 치어 ' + run.cm + 'cm (12~16cm)', run.skin === before.key && run.cm >= 12 && run.cm <= 16 && run.lv === 1, run.at);
    ok('우상단 미니 리더보드 기본 표시 — 반투명 rgba(15, 23, 42, 0.48) · 폭 126 · 우측 8px · FRENZY 아래(y≈144)', run.rkVisible && run.rkBg === 'rgba(15, 23, 42, 0.48)' && run.rkRect[2] === 126 && run.rkRect[0] === 390 - 8 - 126 && Math.abs(run.rkRect[1] - 144) <= 2, { rect: run.rkRect, bg: run.rkBg });
    ok('리더보드 행 — 3D 물고기 아이콘(webp) 전부 + 닉네임 + cm · 내 행 노랑 강조 · 10px', run.rkRows >= 6 && run.rkIcons === run.rkRows && /(나|큐비)/.test(run.meText || '') && /\d+cm/.test(run.meText || '') && run.meBg !== 'rgba(0, 0, 0, 0)' && run.rowFs === '10px' && run.rkTrim === 'none', { rows: run.rkRows, icons: run.rkIcons, me: run.meText, meBg: run.meBg, rowFs: run.rowFs, trim: run.rkTrim });
    ok('리더보드 기본 5행 높이(100px) + 내부 스크롤로 6~10위까지(scrollHeight > clientHeight · overflow-y auto)', run.rkList && run.rkList.oy === 'auto' && Math.abs(run.rkList.ch - 100) <= 1 && run.rkList.sh > run.rkList.ch + 50, run.rkList);
    ok('먹이 폭주 카운트다운 표시 — "먹이 폭주까지 남은 시간 MM:SS" · 흰 글씨 외곽선', run.fcVis === 'visible' && /^먹이 폭주까지 남은 시간 \d\d:\d\d$/.test(run.fcText || ''), run.fcText);
    ok('하단 슬림 바 표시 — "행운100%" + "XP 배율×..." (본게임 물약 3칸 자리 대체)', run.sbVis === 'visible' && /행운100%/.test(run.sbText || '') && /XP 배율×/.test(run.sbText || ''), run.sbText);

    /* 4) 리더보드 스크롤 → 10위 확인 · − 접기 → 숨김 · 랭킹 알약으로 다시 열기 */
    const sc = await page.evaluate(() => { const list = document.querySelector('#aqRankMini #aqrmList'); list.scrollTop = 9999; return { st: list.scrollTop, max: list.scrollHeight - list.clientHeight, lastText: (list.querySelector('.aqrm-row:last-child') || {}).textContent || '' }; });
    ok('리더보드 내부 스크롤 — 끝까지 내리면 10위 행이 보인다', sc.max > 0 && sc.st >= sc.max - 1 && /\d+cm/.test(sc.lastText), sc);
    await page.evaluate(() => { document.getElementById('aqrmClose').click(); });
    await sleep(200);
    const closed = await page.evaluate(() => { const rk = document.getElementById('aqRankMini'); return { disp: getComputedStyle(rk).display, cls: rk.className }; });
    ok('리더보드 − 접기 → 숨김(collapsed)', closed.disp === 'none', closed);
    await page.evaluate(() => { const chip = document.querySelector('#arcadePlay [data-v59rank]'); if (chip) chip.click(); });
    await sleep(400);
    const reopened = await page.evaluate(() => { const rk = document.getElementById('aqRankMini'); const rows = rk.querySelectorAll('.aqrm-row img.aqrm-ic').length; return { disp: getComputedStyle(rk).display, rows }; });
    ok('상단 랭킹 알약 토글로 다시 열기 — 보이고 3D 아이콘 행 유지', reopened.disp !== 'none' && reopened.rows >= 6, reopened);

    /* 5) 물약 3칸(#v105Quick) · #heroHud 숨김 가드 — body.mode-field 가 남아도 0으로 보임 */
    const hide = await page.evaluate(() => {
      const q = document.getElementById('v105Quick'); const hh = document.getElementById('heroHud');
      const before = { q: q ? getComputedStyle(q).display : 'no-el', hh: hh ? getComputedStyle(hh).display : 'no-el' };
      document.body.classList.remove('mode-arcade'); document.body.classList.add('mode-field');
      const after = { q: q ? getComputedStyle(q).display : 'no-el', hh: hh ? getComputedStyle(hh).display : 'no-el', body: document.body.className };
      /* 원래 아쿠아 모드로 복원 */
      document.body.classList.remove('mode-field'); document.body.classList.add('mode-arcade');
      return { before, after };
    });
    ok('#v105Quick(물약 3칸) · #heroHud — 아쿠아 중 body.mode-field 로 바뀌어도 display none !important (누출 0)', hide.after.q === 'none' && hide.after.hh === 'none', hide);

    /* 7) 알까기·나가기 동선 유지 (버튼 가려짐 0) */
    const routes = await page.evaluate(() => {
      const eg = document.getElementById('aquaEggBtn'); const rk = document.getElementById('aquaRoomBtn'); const bk = document.getElementById('v59Back'); const sb = document.getElementById('aqSlimBar');
      const r = (e) => e ? e.getBoundingClientRect() : null; const R = { eg: r(eg), rk: r(rk), bk: r(bk), sb: r(sb) };
      const hitInfo = (e) => { if (!e) return null; const b = r(e); const el = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); const ours = !!(el && el.closest && el.closest('#aqTraitsFx, #aqRankMini, #v105Quick')); return { ok: !!(el && (el === e || e.contains(el))), ours: ours, at: el ? ((el.id || '') + '.' + String(el.className || '').split(' ').join('.')).slice(0, 60) : null }; };
      const hE = hitInfo(eg), hB = hitInfo(bk), hR = hitInfo(rk);
      const hit = (e) => { if (!e) return false; const b = r(e); const el = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return !!(el && (el === e || e.contains(el))); };
      const vis = (e) => !!(e && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden');
      const overlap = (a, b) => !!(a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top);
      return { egVis: vis(eg), egHit: hit(eg), bkHit: hit(bk), roomHit: hit(rk), hE, hB, hR, body: document.body.className, sbOverEgg: overlap(R.sb, R.eg), sbOverRoom: overlap(R.sb, R.rk), sbOverBoost: (() => { const b = document.getElementById('v59Boost'); return overlap(R.sb, r(b)); })() };
    });
    ok('알 부화하기(#aquaEggBtn) · 나가기(#v59Back) · 방 버튼 — 보임 · 우리 오버레이(#aqTraitsFx/#aqRankMini/#v105Quick)에 가리지 않음 · 슬림 바가 버튼과 비겹침', routes.egVis && !routes.hE.ours && !routes.hB.ours && !routes.hR.ours && routes.hE.at && routes.hB.at && routes.hR.at && !routes.sbOverEgg && !routes.sbOverRoom && !routes.sbOverBoost, routes);

    /* 6) 위험 감지 — 큰 물고기를 코앞에 두면 펄스+! 화살표, 멀리 두면 즉시 사라짐 */
    const dng = await page.evaluate(() => {
      const dbg = CPL.V106.aquaDebug; const s = CPL.W.aquaState();
      /* 봇 한 마리를 강제로 크게(플레이어보다 크게) 키워 코앞에 둔다 */
      dbg.setRivalField(0, 'startEff', 80); dbg.setRivalField(0, 'lv', 12); dbg.setRivalField(0, 'base', 22); dbg.setRivalField(0, 'size', 24); dbg.moveRival(0, s.player.x + 120, s.player.y);
      return { px: s.player.x, py: s.player.y, cm: s.cm };
    });
    await sleep(700);
    const dOn = await page.evaluate(() => { const p = document.getElementById('aqDangerPulse'); const a = document.getElementById('aqDangerArrow1'); const st = CPL.W.aquaState(); const r0 = st.rivals[0]; return { threat: st && CPL.AquaTraits.state().danger, pulse: p ? getComputedStyle(p).opacity : null, pulseCls: p ? p.className : null, arrowCls: a ? a.className : null, arrowLeft: a ? a.style.left : null, arrowTop: a ? a.style.top : null, rivalCm: r0.cm, rivalX: r0.x, rivalAlive: r0.alive, px: st.player.x }; });
    ok('위험 감지 ON — 나보다 큰 물고기(봇 ' + dOn.rivalCm + 'cm vs 나) 근접 → 가장자리 펄스 .on + 방향 ! 화살표 .on', dOn.threat && dOn.threat.threat === true && /on/.test(dOn.pulseCls || '') && /on/.test(dOn.arrowCls || '') && parseFloat(dOn.pulse) > 0.3, dOn);
    await page.evaluate(() => { const st = CPL.W.aquaState(); CPL.V106.aquaDebug.moveRival(0, st.player.x + 1700, st.player.y); });
    await sleep(500);
    const dOff = await page.evaluate(() => { const p = document.getElementById('aqDangerPulse'); const a = document.getElementById('aqDangerArrow1'); const s = CPL.AquaTraits.state(); return { threat: s.danger && s.danger.threat, pulseCls: p.className, arrowCls: a.className }; });
    ok('피하면 즉시 OFF — 펄스·화살표 클래스 제거', dOff.threat === false && dOff.pulseCls === 'aqdp' && dOff.arrowCls === 'aqda', dOff);

    ok('페이지 오류 0 (pageerror · console error)', errors.length === 0, errors.slice(0, 5));
    console.log('RESULT  PASS ' + PASS + '  FAIL 0');
  } finally { await browser.close(); }
}
main().catch(err => { console.error('FAILED:', err && err.message || err); process.exitCode = 1; });
