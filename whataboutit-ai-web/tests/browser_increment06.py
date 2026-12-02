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
  try:page.goto(base,timeout=5000);page.get_by_role('button',name='Projects',exact=True).wait_for(timeout=4000)
  except Exception as e:
   print('Native HTTP browser blocked:',str(e).splitlines()[0]);mode='compiled module fixture';page=b.new_page(viewport={'width':1440,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(template);page.get_by_role('button',name='Projects',exact=True).wait_for(timeout=7000)
  def click(name):page.get_by_role('button',name=name,exact=True).click()
  page.locator('#file').set_input_files([{'name':'synthetic-a.wav','mimeType':'audio/wav','buffer':b'a'},{'name':'synthetic-b.mp4','mimeType':'video/mp4','buffer':b'b'}]);page.get_by_text('synthetic-a.wav · 1 KB (local selection only)',exact=False).wait_for();click('Remove synthetic-a.wav');assert 'synthetic-a.wav' not in page.locator('#attachment').inner_text()
  page.locator('#prompt').fill('Edit my podcast and improve audio and create five reels');click('Send ↑');page.get_by_text('Production plan · v1',exact=True).wait_for();assert 'Backend capability not connected' in page.locator('#planning-jobs').inner_text();click('Start local planning');click('Prepare plan for review');click('View plan evidence') if False else page.get_by_text('View plan evidence',exact=True).click();page.get_by_text('No matching verified source.',exact=True).wait_for();click('Approve plan only');assert 'approved · local planning only' in page.locator('#planning-jobs').inner_text();page.get_by_label('Revision request').fill('add captions');click('Revise plan');page.get_by_text('Production plan · v2',exact=True).wait_for();click('Cancel plan');assert 'cancelled · local planning only' in page.locator('#planning-jobs').inner_text();page.screenshot(path=str(root/'handoffs/increment06/desktop.png'));click('＋ New chat');assert 'Production plan · v2' not in page.locator('#planning-jobs').inner_text();assert not errors,errors
  mobile=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2)
  if mode=='native HTTP':mobile.goto(base)
  else:mobile.set_content(template)
  mobile.get_by_role('button',name='Toggle navigation').click();mobile.keyboard.press('Escape');assert mobile.get_by_role('button',name='Toggle navigation').get_attribute('aria-expanded')=='false';assert mobile.evaluate('document.documentElement.scrollWidth===innerWidth');mobile.screenshot(path=str(root/'handoffs/increment06/mobile.png'));b.close();print('PASS',mode,': bounded attachment selection/removal, multi-skill plan, missing capabilities, review, approval, revision, cancellation, conversation isolation, mobile navigation/overflow')
finally:server.terminate();server.wait(timeout=5)
