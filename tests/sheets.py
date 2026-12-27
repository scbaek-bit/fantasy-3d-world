"""Check production dialog headers with real fonts, without booting WebGL."""
from pathlib import Path
import re
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
html = re.sub(r'<script\b.*?</script>', '', (root/'index.html').read_text(), flags=re.S)
sizes = [(320,568),(360,740),(390,844),(568,320),(844,390),(1366,768)]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    page = browser.new_page(has_touch=True)
    def serve(route):
        name = route.request.url.split('://')[-1].partition('/')[2].split('?')[0]
        path = (root/name).resolve()
        if name == 'index.html':
            route.fulfill(body=html+'<style>*{transition:none!important;animation:none!important}</style>',content_type='text/html')
        elif path.is_relative_to(root) and path.suffix in ('.css','.woff','.woff2','.ttf','.otf') and path.is_file():
            route.fulfill(path=path)
        else:
            route.abort()
    page.route('**/*',serve)
    page.goto('http://game.test/index.html')
    page.evaluate("""()=>{
      document.body.className='mode-field';
      const list=[...document.querySelectorAll('.v9-modal:not(#svPrepModal):not(#svShopModal)')]
        .filter(el=>el.querySelector('.sheet-head'));
      document.body.replaceChildren(...list);
      list.forEach(el=>el.classList.add('open'));
      document.body.offsetWidth;
      return document.fonts.ready.then(()=>true);
    }""")
    errors=[]
    for w,h in sizes:
        page.set_viewport_size(dict(width=w,height=h))
        results=page.evaluate("""()=>[...document.querySelectorAll('.v9-modal')].map(el=>{
          const btn=el.querySelector('.v9-back'), title=el.querySelector('.sheet-title b');
          const rect=e=>e.getBoundingClientRect();
          const a=rect(btn), b=rect(title), head=rect(el.querySelector('.sheet-head'));
          const ok=a.width>=44 && a.height>=44 && a.left>=0 && a.top>=0 &&
            a.right<=b.left && b.right<=innerWidth && b.width>0 && b.bottom<=head.bottom+1 &&
            head.height<=80 && head.bottom<=innerHeight && btn.scrollWidth<=btn.clientWidth+1;
          return ok ? null : [el.id,a.height,b.width,head.height];
        })""")
        assert len(results)==10,len(results)
        errors.extend((w,x) for x in results if x)
    browser.close()
    assert not errors,(len(errors),errors[:6])
    print('60 dialog headers passed')
