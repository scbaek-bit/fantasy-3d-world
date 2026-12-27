"""Check the actual equipment markup without running a second game loop."""
from pathlib import Path
import re
import subprocess
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
html = (root / 'index.html').read_text()
css = '\n'.join((root / path).read_text() for path in re.findall(r'href="([^":?]+\.css)', html))
dialog = html[html.index('<div id="bagModal"'):html.index('</div>', html.index('</div>',html.index('id="bagBody"'))+6)+6]+'</div>'
items = subprocess.check_output(['node',str(root/'tests/bag.cjs'),'--html'],text=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    page = browser.new_page(has_touch=True)
    page.set_content(f'<style>{css}</style><body class="mode-field"><div id="hud">{dialog}</div>')
    page.evaluate("""items=>{
      bagModal.classList.add('open')
      bagModal.setAttribute('aria-hidden','false')
      bagBody.innerHTML=items
    }""",items)
    for w,h in [(320,568),(360,740),(390,844),(844,390),(1366,768)]:
        page.set_viewport_size(dict(width=w,height=h))
        errors = page.evaluate("""()=>{
          const issues=[]
          if (!bagBody.clientWidth || bagBody.scrollWidth>bagBody.clientWidth+1) issues.push('overflow')
          const cards = [...document.querySelectorAll('[data-eq-card]')]
          if(cards.length!==6) issues.push('count')
          for (const card of cards) {
            const info=card.querySelector('.eq-info').getBoundingClientRect()
            const buttons=[...card.querySelectorAll('button')].map(b=>b.getBoundingClientRect())
            if(buttons.some(b=>b.height<44 || b.width<44 || b.left<info.right || b.right>innerWidth)
              || buttons.length>1 && buttons[1].top<buttons[0].bottom)
              issues.push(card.dataset.eqCard)
          }
          return issues
        }""")
        assert not errors,(w,errors)
    print('5 bag layouts passed')
    browser.close()
