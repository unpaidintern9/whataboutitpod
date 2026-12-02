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
  click('Settings');page.get_by_label('Search term',exact=True).fill('bonds');page.get_by_label('Related terminology',exact=True).fill('relationships');click('Save approved terminology');page.get_by_text('bonds → relationships',exact=True).wait_for();page.get_by_text('Available: synthetic-content;',exact=False).wait_for()
  click('Settings');click('Knowledge library');page.get_by_label('Source title',exact=True).fill('Example episode');page.get_by_label('Source text',exact=True).fill('relationships trust');click('Index source');page.get_by_label('Search knowledge',exact=True).fill('bonds');click('Search sources');assert 'relationships trust' in page.locator('.source-output').first.inner_text()
  click('Assistant');page.locator('#prompt').fill('Find bonds');click('Send ↑');page.get_by_text('Sample response complete.',exact=True).wait_for();assert 'relationships trust' in page.locator('#messages').inner_text()
  page.locator('#file').set_input_files([{'name':'a.wav','mimeType':'audio/wav','buffer':b'a'},{'name':'b.wav','mimeType':'audio/wav','buffer':b'b'}]);click('Remove a.wav');assert 'b.wav' in page.locator('#attachment').inner_text();assert 'a.wav' not in page.locator('#attachment').inner_text()
  page.locator('#prompt').fill('Create reels');click('Send ↑');click('Start local planning');assert page.get_by_label('Local planning progress').evaluate('(el)=>el.value')==50;click('Cancel plan');click('Retry local plan');click('Start local planning');click('Prepare plan for review');click('Approve plan only');page.get_by_label('Revision request',exact=True).fill('Shorter');click('Revise plan');page.get_by_text('Previous plan revisions',exact=True).wait_for();assert 'v1 · approved · Shorter' in page.locator('#planning-jobs').inner_text() or page.get_by_text('v1 · approved · Shorter',exact=True).count()==1
  click('History');page.locator('#settings').get_by_role('heading',name='Find bonds',exact=True).wait_for(timeout=5000);assert not errors,errors
  page.screenshot(path=str(root/'handoffs/increment08/desktop.png'))
  mobile=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2)
  if mode=='native HTTP':mobile.goto(base)
  else:mobile.set_content(template)
  mobile.get_by_role('button',name='Toggle navigation').click();mobile.keyboard.press('Escape');assert mobile.get_by_role('button',name='Toggle navigation').get_attribute('aria-expanded')=='false';assert mobile.evaluate('document.documentElement.scrollWidth===innerWidth');mobile.screenshot(path=str(root/'handoffs/increment08/mobile.png'));b.close();print('PASS',mode,': terminology search, attachment removal, local progress/retry/history, history summary, mobile navigation/overflow')
finally:server.terminate();server.wait(timeout=5)
