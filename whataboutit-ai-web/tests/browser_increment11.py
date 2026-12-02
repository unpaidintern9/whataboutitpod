from pathlib import Path
import base64,json,posixpath,re,subprocess,os,time,urllib.request
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];base='http://127.0.0.1:4191';server=subprocess.Popen(['node','server/demo.mjs'],cwd=root,env={**os.environ,'PORT':'4191'},stdout=subprocess.DEVNULL)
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
  click('Episodes')
  def create(title):
   page.get_by_label('Episode title',exact=True).fill(title);click('Create episode')
  create('Prior synthetic episode');create('Current synthetic episode')
  def episode(title):return page.locator('.studio-panel').filter(has=page.get_by_role('heading',name=title,exact=True))
  a=episode('Prior synthetic episode');a.get_by_text('Production intelligence',exact=True).click();a.get_by_label('Preferred clip seconds').fill('45');a.get_by_label('Production decision note').fill('Stable framing and 45 second clips');a.get_by_role('button',name='Save production decision draft').click();a.get_by_text('Production intelligence',exact=True).click();a.get_by_role('button',name='Approve production decision').click();a.get_by_text('Production intelligence',exact=True).click();assert 'Decision v1 · approved' in a.inner_text()
  c=episode('Current synthetic episode');c.get_by_text('Production intelligence',exact=True).click();c.get_by_label('Previous episode for Current synthetic episode').select_option(label='Prior synthetic episode');c.get_by_role('button',name='Save continuity link').click();c.get_by_text('Production intelligence',exact=True).click();c.get_by_role('button',name='Inherit approved previous profile').click();c.get_by_text('Production intelligence',exact=True).click();c.get_by_role('button',name='Approve production decision').click();c.get_by_text('Production intelligence',exact=True).click();assert 'Inherited from Prior synthetic episode v1' in c.inner_text();assert c.get_by_label('Preferred clip seconds').input_value()=='45'
  print('PASS explicit continuity, inherited draft, independent approval and persisted profile')
  c.get_by_role('button',name='Start episode chat',exact=True).click()
  page.locator('#prompt').fill('Edit my podcast like last time');click('Send ↑');page.get_by_text('Project production context',exact=True).click();assert '45s clips' in page.locator('#planning-jobs').inner_text();assert 'Previous episode: Prior synthetic episode' in page.locator('#planning-jobs').inner_text();click('Start local planning');click('Prepare plan for review');click('Approve plan only');click('Episodes');c=episode('Current synthetic episode');c.get_by_text('Production intelligence',exact=True).click();assert 'Plan revision 1 · local reference only' in c.inner_text();assert not errors,errors
  page.screenshot(path=str(root/'handoffs/increment11/desktop.png'))
  mobile=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2)
  if mode=='native HTTP':mobile.goto(base)
  else:mobile.set_content(template)
  mobile.get_by_role('button',name='Toggle navigation').click();mobile.keyboard.press('Escape');assert mobile.get_by_role('button',name='Toggle navigation').get_attribute('aria-expanded')=='false';assert mobile.evaluate('document.documentElement.scrollWidth===innerWidth');mobile.screenshot(path=str(root/'handoffs/increment11/mobile.png'));b.close();print('PASS',mode,': project approval, continuity, plan context, artifact reference, mobile navigation/overflow')
finally:server.terminate();server.wait(timeout=5)
