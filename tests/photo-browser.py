from playwright.sync_api import sync_playwright
from pathlib import Path
import os, threading, http.server, tempfile, time, shutil
import sys
root=Path(__file__).resolve().parents[1]
samples=Path(sys.argv[1]).resolve()
engine=os.getenv('ENGINE','chromium')
exe=os.getenv('BROWSER_PATH') or None
with tempfile.TemporaryDirectory() as td, sync_playwright() as w:
 site=Path(td)/'www'/'chto-gotovim'
 shutil.copytree(root,site,ignore=shutil.ignore_patterns('node_modules','.git','__pycache__'))
 os.chdir(site.parent)
 class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a): pass
  def do_GET(self):
   hits.append(self.path)
   return super().do_GET()
 hits=[]
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),H)
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%s/chto-gotovim/'%server.server_port
 errors=[];requests=[]
 def start():
  global c,p
  c=getattr(w,engine).launch_persistent_context(td+'/user',executable_path=exe,is_mobile=True,has_touch=True,viewport=dict(width=375,height=780))
  p=c.pages[0];p.set_default_timeout(7000)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda m:errors.append(m.text[:140]) if m.type=='error' else None)
  c.on('request',lambda r:requests.append((r.method,r.url)))
 def mobile():
  for width in (320,375,390,430,768,1280):
   p.set_viewport_size(dict(width=width,height=800))
   assert p.evaluate("document.documentElement.scrollWidth")<=width,('overflow',width)
  p.set_viewport_size(dict(width=375,height=780))
 def tap(x):p.locator(x).first.tap()
 def pic(name):
  t=time.monotonic()
  p.set_input_files('[data-library]',samples/(name+'.jpg'))
  p.wait_for_selector('[data-guess], [data-retry]:visible',timeout=25000)
  print(name,round(time.monotonic()-t,2),p.locator('[data-guess]').all_text_contents())
  if name in ('burger','sushi','pizza','pancakes','cake'):
   assert p.locator('[data-guess]').first.inner_text().startswith(dict(burger='Гамбургер',sushi='Суши',pizza='Пицца',pancakes='Панкейки',cake='Шоколадный торт')[name])
  assert p.locator('[data-guess]').count()==5,(p.inner_text('[data-status]'),errors)
 start()
 p.goto(url)
 p.evaluate('navigator.serviceWorker.ready.then(r=>r.scope)')
 tap('[data-nav=photo]');p.wait_for_selector('[data-photo-root]');mobile()
 assert not any('/model/' in x for x in hits)
 requests.clear()
 p.wait_for_timeout(300);p.screenshot(path=str(root/'scan.jpg'),full_page=True)
 for f in ('burger','cake','fries','pancakes','ramen','salad','sushi','pizza'):
  pic(f)
 print('http',[(m,u.split('chto-gotovim/')[-1]) for m,u in requests][:3])
 assert all(m=='GET' and (u.startswith(url) or u.startswith('blob:http://127.0.0.1:')) for m,u in requests)
 print('server-model', [x for x in hits if '/model/' in x])
 print('errors',errors)
 assert not errors
 assert len([x for x in hits if '/model/' in x])==4
 tap('[data-guess]');mobile()

 tap('[data-ref=pizza]');p.fill('[name=weight]','125');print(p.inner_text('[data-output]')[:190])
 tap('[data-amount] summary');p.fill('[name=packWeight]','100');p.fill('[name=packPrice]','80')
 assert '100' in p.inner_text('[data-prepared-cost]') and '160' in p.inner_text('[data-prepared-packs]')
 mobile()
 tap('[data-pick=u-pizza-margherita]');p.fill('[name=portions]','0.5')
 print(p.inner_text('[data-output]')[:450]);mobile()
 tap('[data-mode=grams]');p.fill('[name=per]','300');p.fill('[name=weight]','150')
 assert '0,5' in p.inner_text('[data-output]')
 tap('[data-mode=servings]');p.fill('[name=portions]','4')
 tap('[data-output] a.primary');p.wait_for_selector('a.back')
 assert p.locator('main input').first.input_value()=='4'
 tap('a.back');p.wait_for_selector('[data-result]')
 p.fill('[data-query]','сырники');tap('[data-pick=u-syrniki]');mobile()
 tap('[data-output] a.primary');p.wait_for_selector('a.back');tap('a.back')
 p.wait_for_selector('[data-result]')
 assert not p.is_visible('canvas')
 p.set_input_files('[data-library]',dict(name='spoof.png',mimeType='image/png',buffer=b'<svg onload="alert(0)"></svg>'*2))
 p.get_by_text('Не удалось прочитать',exact=False).wait_for()
 pic('pizza');tap('.scan-remove')
 assert not p.is_visible('canvas') and p.locator('[data-guess]').count()==0
 print('cache',p.evaluate("caches.keys().then(async ks=>Promise.all(ks.map(async k=>(await (await caches.open(k)).keys()).filter(x=>x.url.includes('/model/')).length)))"))
 server.shutdown();server.server_close()
 if engine=='chromium':
  c.close();start();c.set_offline(True)
 r=p.goto(url+'index.html#photo');assert r.status==200
 if engine=='chromium':assert r.from_service_worker
 print('offline');pic('burger')
 print('errors',errors);assert not errors
 c.close()

