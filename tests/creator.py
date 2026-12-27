"""Playwright checks for creator layout and the game's own name validation."""
from pathlib import Path
import re
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
html = (root / 'index.html').read_text()
css = '\n'.join((root / path).read_text() for path in re.findall(r'href="([^":?]+\.css)', html))
dialog = html[html.index('<div id="creatorScr"'):html.index('<div id="fullscreenNotice"')]
data = (root / 'js/petland-data.js').read_text()
creator = (root / 'js/petland-v92.js').read_text()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    page = browser.new_page(has_touch=True)
    page.set_content(f'<style>{css}</style>{dialog}')
    page.add_script_tag(content="""
      const D={PLAYER_NAME_MAX:10}, W={}, $=s=>document.querySelector(s);
      creatorScr.inert=false;
      creatorScr.classList.add('open');
      creatorScr.setAttribute('aria-hidden','false');
      crClassDesc.textContent='기본 공격과 방패로 피해를 막아내는 전사입니다.';
      crSkillDesc.textContent='돌진해 적을 밀어내고 기절시킵니다.';
      crClasses.innerHTML='<button class="cr-card">전사</button>'.repeat(3);
      crColors.innerHTML='<button class="cr-color"></button>'.repeat(17);
    """ + data[data.index('D.cleanPlayerName ='):data.index('D.playerName = function')] +
        creator[creator.index('let creatorNameResult'):creator.index('const CREATOR_GUARD_MS')])
    for name,scope in [('', 'invalid'), ('<>','invalid'), ('12345678901','invalid'),
                       ('큐비','offline'),('1234567890','offline')]:
        assert page.evaluate('n=>creatorCheckName(n).scope', name) == scope
    page.evaluate("""()=>{W.multiplayer={status:'joined',conns:[{peer:'a',open:true},{peer:'b',open:false}],
        peers:{a:{name:'Ａbc'},b:{name:'별'}}}}""")
    assert page.evaluate("creatorCheckName('abc').scope") == 'duplicate'
    assert page.evaluate("creatorCheckName('별').scope") == 'room'
    page.evaluate("W.multiplayer.peers={}")
    assert page.evaluate("creatorCheckName('별').scope") == 'offline'
    for w,h in [(320,568),(360,740),(390,844),(844,390),(1366,768),(360,340)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.evaluate("""()=>{crNameInput.value='큐비'; creatorRunNameCheck()}""")
        boxes = page.evaluate("""()=>[creatorCanvas,crNameCheck,crNameStatus,crStart].map(e=>{
          const {top,bottom,left,right}=e.getBoundingClientRect()
          return [top,bottom,left,right]
        })""")
        stage,check,status,start = boxes
        assert check[0]>=0 and status[1]<=start[0]+1 and start[1]<=h+1,(w,boxes)
        assert all(x>=0 and y<=w+1 for _,_,x,y in boxes),(w,boxes)
        if h>=501 or w>720:
            assert stage[0]>=0 and stage[1]<=start[0],(w,boxes)
    print('8 name cases and 6 viewport checks passed')
    browser.close()
