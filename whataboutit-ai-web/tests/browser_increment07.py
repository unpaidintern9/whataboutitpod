from pathlib import Path
import base64,json,posixpath,re,subprocess,os,time,urllib.request
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];base='http://127.0.0.1:4188';server=subprocess.Popen(['node','server/demo.mjs'],cwd=root,env={**os.environ,'PORT':'4188'},stdout=subprocess.DEVNULL)
try:
 for _ in range(40):
  try:
   with urllib.request.urlopen(base) as r: assert r.status==200
   break
  except Exception:time.sleep(.1)
 else:raise RuntimeError('server unavailable')
 imports={}
 for f in (root/'dist').rglob('*.js'):
  rel=f.relative_to(root/'dist').as_posix();js=f.read_text()
  js=re.sub(r'''(from\s*|import\s*)["'](\.[^"']+)["']''',lambda m:m[1]+json.dumps('wai/'+posixpath.normpath(posixpath.join(posixpath.dirname(rel),m[2]))),js)
  imports['wai/'+rel]='data:text/javascript;base64,'+base64.b64encode(js.encode()).decode()
 template=(root/'index.html').read_text().replace('<link rel="stylesheet" href="/brand/tokens/theme.css">','<style>'+(root/'brand/tokens/theme.css').read_text()+'</style>').replace('<script type="module" src="/dist/app/main.js"></script>','<script>const mem={};Object.defineProperty(window,"localStorage",{value:{getItem:k=>mem[k]??null,setItem:(k,v)=>mem[k]=v,removeItem:k=>delete mem[k]}});if(!crypto.randomUUID)Object.defineProperty(crypto,"randomUUID",{value:()=>"fixture-"+Math.random().toString(36).slice(2)});</script><script type="importmap">'+json.dumps({'imports':imports})+'</script><script type="module">import "wai/app/main.js";</script>')
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);mode='native HTTP';page=b.new_page(viewport={'width':1440,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  try:page.goto(base,timeout=5000);page.get_by_role('button',name='Episodes',exact=True).wait_for(timeout=4000)
  except Exception as e:
   print('Native HTTP browser blocked:',str(e).splitlines()[0]);mode='compiled module fixture';page=b.new_page(viewport={'width':1440,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(template);page.get_by_role('button',name='Episodes',exact=True).wait_for(timeout=7000)
  def click(name):page.get_by_role('button',name=name,exact=True).click()
  page.locator('#prompt').fill('Create content');click('Send ↑');page.get_by_role('button',name='Stop response').wait_for();click('Stop response');page.get_by_text('Response stopped; no partial answer saved.',exact=True).wait_for();assert page.locator('#messages article.assistant').count()==0
  page.locator('#prompt').fill('Create content');click('Send ↑');page.get_by_text('Sample response complete.',exact=True).wait_for();assert page.locator('#messages article.assistant').count()==1
  click('Regenerate in new branch');page.get_by_text('Sample response complete.',exact=True).wait_for();assert page.locator('#messages article.user').count()==2;assert page.locator('#messages article.assistant').count()==1
  page.once('dialog',lambda d:d.accept('Edited content request'));page.get_by_role('button',name='Edit in new branch',exact=True).last.click();assert 'Edited content request' in page.locator('#messages').inner_text();assert page.locator('#messages article.assistant').count()==0;assert not errors,errors
  page.screenshot(path=str(root/'handoffs/increment07/desktop.png'))
  mobile=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2)
  if mode=='native HTTP':mobile.goto(base)
  else:mobile.set_content(template)
  mobile.get_by_role('button',name='Toggle navigation').click();mobile.keyboard.press('Escape');assert mobile.get_by_role('button',name='Toggle navigation').get_attribute('aria-expanded')=='false';assert mobile.evaluate('document.documentElement.scrollWidth===innerWidth');mobile.screenshot(path=str(root/'handoffs/increment07/mobile.png'));b.close();print('PASS',mode,': stream cancellation, complete response, regeneration without duplicate prompt, edit branch, mobile navigation/overflow')
finally:server.terminate();server.wait(timeout=5)
