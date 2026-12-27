"""Run with python tests/hud.py using Playwright and Chromium."""
from pathlib import Path
import re
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
html = (root / 'index.html').read_text()
css = '\n'.join((root / path).read_text() for path in
                re.findall(r'href="([^":?]+\.css)', html))
controls = html[html.index('<div id="joyZone"'):html.index('<div id="hudSnapGuides"')]
tools = html[html.index('<div class="hud-drag v9-tl"'):html.index('<div id="hudMenu"')]
guide = html[html.index('<div id="poke"'):html.index('<!-- 도감 -->')]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    page = browser.new_page(has_touch=True)
    page.set_content(f'<style>{css}</style><div id="hud">{tools}{controls}{guide}</div>')
    page.evaluate("""()=>{
      // Include the runtime fullscreen control.
      const extra=btnMenu.cloneNode(false); extra.id='optFullscreenTop'; btnMenu.before(extra)
      heroName.textContent='반짝이는작은모험가'
      heroLv.textContent='Lv.100'
      heroClsName.textContent='마법사'
      heroHpNum.textContent='9999 / 10000'
      poke.classList.add('on')
      poke.setAttribute('aria-hidden','false')
      pokeText.textContent='조이스틱이나 WASD로 광장 옆 펫에게 다가가세요. 간식을 주면 친구가 돼요!'
    }""")
    page.add_style_tag(content='*{transition:none!important;animation:none!important}')
    sizes = [(320,568),(360,740),(390,844),(740,360),(844,390),(1366,768)]
    for w,h in sizes:
        page.set_viewport_size(dict(width=w,height=h))
        for mode in ('field','dungeon'):
            for swap in (False,True):
                page.evaluate("""([mode,swap])=>{
                  document.body.className="chips-collapsed mode-"+mode+(swap?' hand-swap':'');
                  joyBase.style.left=(swap?innerWidth-72:72)+'px';
                  joyBase.style.top=(innerHeight-76)+'px';
                }""",[mode,swap])
                page.evaluate("btnContext.classList.add('show')")
                boxes = page.eval_on_selector_all('#joyBase,.v9-act',"""els=>els.map(e=>{
                  const {x,y,width,height}=e.getBoundingClientRect()
                  return [e.id,x,y,width,height,document.elementFromPoint(x+width/2,y+height/2)?.closest('button, #joyBase, #joyZone')?.id]
                })""")
                assert len(boxes) == 6
                for i,(name,x,y,width,height,hit) in enumerate(boxes):
                    case = (w,h,mode,swap,name)
                    assert min(width,height) >= 44, case
                    assert 0 <= x <= w-width and 0 <= y <= h-height, case
                    expected = 'joyZone' if i == 0 and mode == 'field' else name
                    assert hit == expected, (case,hit)
                    for other,ox,oy,ow,oh,_ in boxes[:i]:
                        gap = max(x-ox-ow, ox-x-width, y-oy-oh, oy-y-height)
                        assert gap >= 4, (case,other,gap)
                guide_box = page.locator('#poke').bounding_box()
                if mode == "field":
                    context = page.locator('#btnContext').bounding_box()
                    hero = page.locator('#heroHud').bounding_box()
                    if hero:
                        assert page.evaluate("""()=>{
                          const rect = e=>e.getBoundingClientRect()
                          const panel = rect(heroHud)
                          return panel.right + 4 <= rect(btnArcade).left &&
                            rect(heroName).right + 3 <= rect(heroLv).left &&
                            rect(heroClsName).right + 3 <= rect(heroHpNum).left &&
                            rect(heroName).bottom <= rect(heroHpNum).top &&
                            rect(heroHpNum).right <= panel.right &&
                            heroHpNum.scrollWidth <= heroHpNum.clientWidth &&
                            heroClsName.scrollWidth <= heroClsName.clientWidth
                        }"""), (case,hero)
                        assert (context['x'] >= hero['x']+hero['width'] or
                                context['y'] >= hero['y']+hero['height']), (case, context, hero)
                    if w <= h:
                        assert page.evaluate("""()=>{
                          const rect=e=>e.getBoundingClientRect()
                          const panel=document.querySelector('.v9-tl-col')
                          const tools=[...document.querySelectorAll('#hudTR button')]
                          document.body.classList.remove('chips-collapsed')
                          const ok=rect(panel).bottom <= rect(poke).top &&
                            tools.every(e=>rect(e).bottom <= rect(poke).top) &&
                            rect(petRingHp.parentElement).left >= rect(petRing).left
                          document.body.classList.add('chips-collapsed')
                          return ok
                        }"""), case
                    if w > h:
                        menu = page.locator('.v9-tr-tools').bounding_box()
                        assert menu['y']+menu['height']+4 <= min(b[2] for b in boxes), case
                    assert page.locator('#pokeNext').bounding_box()['height'] >= 44
                    gx,gy = guide_box['x'],guide_box['y']
                    assert gx >= 0 and gy >= 0
                    for name,x,y,width,height,_ in boxes:
                        assert (gx+guide_box['width'] <= x or gx >= x+width or
                                gy+guide_box['height'] <= y or gy >= y+height), (case,name)
                if not swap:
                    normal = boxes
                else:
                    for original, mirror in zip(normal,boxes):
                        if original[0] == 'btnContext' and w > h and h <= 385:
                            assert abs(mirror[1] + mirror[3]/2 - w/2) <= 2
                            continue
                        assert abs(original[1]+mirror[1]+mirror[3]-w) <= 2, case
    browser.close()
    print(f'{len(sizes)*4} HUD layouts passed')
