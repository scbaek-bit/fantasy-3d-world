"""Exercise production result templates without starting the 3D engine."""
import re
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
def snippet(name, first, last):
    source = (root/'js'/('petland-'+name+'.js')).read_text()
    start = source.index(first)
    return source[start:source.index(last, start)]

css = '\n'.join((root/f).read_text() for f in re.findall(r'href="([^":?]+\.css)', (root/'index.html').read_text()))
base = snippet('arcade-ui', 'AUI.showResult = function', 'AUI.sagaRoadmapHtml =')
meta = snippet('v96-meta', 'const _showResult = AUI.showResult', 'const _renderHub')
extra = snippet('v101', 'const _showResult = AUI.showResult', '} catch (e) {}\n\n')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    page = browser.new_page()
    page.route('https://**/*',lambda route:route.abort())
    page.set_content('<style>'+css+'</style><div id="arcadeResult" class="arcade-result"></div>')
    page.evaluate("""()=>{
      const D={ARCADE_GAMES:{rush:{ko:'펫 러시'}},arcadeMasterBonus:()=>1.1};
      const UI={icon:()=>''},AUI={},esc=String,starStr=()=>'',Q='', $=s=>document.querySelector(s);
    """+base+'{'+meta+'}{'+extra+'} window.show=AUI.showResult;}')
    for w,h in [(320,568),(390,844),(568,320),(844,390),(1280,720)]:
        page.set_viewport_size(dict(width=w,height=h))
        for win,stage in [(True,1),(True,30),(False,2)]:
            page.evaluate("""([win,stage])=>show({win,stage,gameId:'rush',score:12345,
              xp:21,coins:70,treats:89,buffTickets:4,grants:['진화 사탕 +3'],shopTickets:7,
              master:{lv:4,ups:1},unified:{heroXp:16,heroLv:2,tickets:3,shards:2}})""",[win,stage])
            card = page.locator('.res-card')
            content = card.inner_text()
            assert '보유 89' in content and '+89' not in content and '진화 사탕 +3' in content
            assert '12,345' in content and 'Lv.4' in content
            assert card.locator('.solid').count()==1
            assert card.locator('[data-res-next]').count()==int(win and stage<30)
            assert card.locator('[data-v101-res-roadmap]').count()==1
            assert card.evaluate('e=>e.scrollWidth<=e.clientWidth+1'),(w,win,stage)
            for btn in card.locator('button').all():
                btn.scroll_into_view_if_needed()
                assert btn.bounding_box()['height']>=44
    profile = snippet('v93','const _origRenderMenu93','function saveNameFrom')
    page.evaluate('''()=>{
      document.body.innerHTML='<div id="menuBody"></div>';
      const D={game:{},playerName:()=> '검수', HERO_CLASSES:{knight:{ko:'전사'}}};
      const $=s=>document.querySelector(s),esc=String;
      const UI={renderMenu(){menuBody.innerHTML=this.hero?'<button id="optHero">변경</button>':''}};
    '''+profile+'''for(const hero of [true,false,true]){
      UI.hero=hero; UI.renderMenu();
      if(document.querySelectorAll('#optHero').length!==1) throw Error('Duplicate character switch');
    }}''')
    browser.close()
print('15 arcade results passed')
