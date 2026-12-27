// Run against a local static server in a fresh browser profile.
// GAME_URL=http://127.0.0.1:8765/ node tests/browser/arcade-portrait.cjs
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function verify(page, game, button) {
  await page.evaluate(id => { FANTASY.api.arcadeStart(id, id === 'match3' ? 5 : 1); }, game);
  const clock = () => page.evaluate(() => {
    const ar = CPL.W.arcade;
    switch (ar.active) {
      case 'match3': return ar.m3.time;
      case 'rush': return ar.rush.t;
      case 'survival': return ar.sv.t;
      default: return CPL.V96.rt.G.t;
    }
  });
  await page.locator(button).waitFor({state:"visible",timeout:90000});
  await page.locator(button).evaluate(el => {
    const r = el.getBoundingClientRect();
    if (!el.contains(document.elementFromPoint(r.x+r.width/2, r.y+r.height/2))) throw Error("Exit control obscured");
    el.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true}));
    el.click();
  });
  await page.waitForSelector('#arcadePause[open]');
  const at = await clock();
  for (const [width, height] of [[320,568], [360,740], [390,844], [412,915]]) {
    await page.setViewportSize({width, height});
    const outside = await page.evaluate(() => {
      const controls = document.querySelectorAll(
        '#arcadePause button,#arcadePlay button,#m3Board,.sv-stats,.rush-top,.v96-stage,.v96-foot,.v96-scorebox'
      );
      return Array.from(controls).filter(el => {
        const r = el.getBoundingClientRect();
        return r.width && r.height && (r.left < -1 || r.top < -1 ||
          r.right > innerWidth + 1 || r.bottom > innerHeight + 1);
      }).map(el => el.id || el.className);
    });
    assert.deepEqual(outside, [], game + ' at ' + width);
  }
  assert.equal(await clock(), at, game + ' paused');
  await page.locator('#arcadePause button[autofocus]').evaluate(el => el.click());
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  console.log(game, 'checked');
  assert.ok(await clock() > at, game + ' resumed');
  await page.evaluate(() => { FANTASY.api.arcadeQuit(false); });
}

async function main() {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH, args:['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844}, hasTouch:true, ignoreHTTPSErrors:true});
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('response', r => { if (r.status() === 404) errors.push(r.url()); });
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765/', {waitUntil:'domcontentloaded'});
    await page.waitForSelector('#loading.done', {state:'attached', timeout:120000});
    await page.evaluate(() => { CPL.game.creatorDone = true; FANTASY.api.startDirect(); });
    for (const [game, button] of Object.entries({
      match3:'#m3Exit', tileking:'#tileHud .v96-exit', rush:'#arcadeQuitBtn',
      survival:'#svExit', aqua:'#aquaHud .v96-exit'
    })) await verify(page, game, button);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
main().catch(err => { console.error(err); process.exitCode = 1; });
