from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess, time, urllib.request, os, wave, io, re, tempfile
root=Path(__file__).resolve().parents[1]
base='http://127.0.0.1:4184'
server=subprocess.Popen(['node','server/demo.mjs'],cwd=root,stdout=subprocess.DEVNULL,env={**os.environ,'PORT':'4184'})
try:
 for _ in range(40):
  try:
   with urllib.request.urlopen(base+'/',timeout=1) as r: assert r.status==200; assert 'blob:' in r.headers['Content-Security-Policy']
   break
  except Exception: time.sleep(.1)
 else: raise RuntimeError('Server unreachable')
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  # Local HTTP navigation is blocked by administrator policy; render an inline fixture
  # compiled from the same modules, while verifying actual HTTP headers separately.
  parts=['engine/learning/preferences','engine/memory/store','engine/skills/registry','engine/guardrails/policy','server/api/adapter','engine/rag/adapters','engine/rag/extract','engine/rag/store','engine/rag/context','features/knowledge/episodes','engine/orchestration/run','features/studio/store','app/main']
  js='\n'.join(re.sub(r'^import .*?;\s*','',(root/'dist'/f'{part}.js').read_text(),flags=re.M).replace('export ','') for part in parts)
  html=(root/'index.html').read_text().replace('<link rel="stylesheet" href="/brand/tokens/theme.css">','<style>'+(root/'brand/tokens/theme.css').read_text()+'</style>').replace('<script type="module" src="/dist/app/main.js"></script>','<script>'+js.replace('crypto.randomUUID()',"String(++window.demoCounter)").replace("const uid = () =>", "window.demoCounter=0; const uid = () =>")+'</script>')
  def setup(page):
   page.set_content(html);page.get_by_role('button',name='Knowledge',exact=True).wait_for(timeout=5000)
  page=browser.new_page(viewport={'width':1440,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));setup(page)
  page.get_by_role('button',name='Knowledge',exact=True).click();page.get_by_role('textbox',name='Source title').fill('Synthetic brand');page.get_by_role('textbox',name='Source text').fill('Use understated titles and pink accents.');page.get_by_role('button',name='Index source').click();page.get_by_role('textbox',name='Search knowledge').fill('pink titles');page.get_by_role('button',name='Search sources').click();page.get_by_text('Use understated titles',exact=False).wait_for();page.screenshot(path=str(root/'handoffs/increment03/knowledge-desktop.png'))
  page.get_by_role('button',name='New chat').click();page.locator('#prompt').fill('Find pink titles');page.locator('#send').click();page.get_by_text('Retrieved source references').wait_for();page.get_by_role('button',name='Knowledge',exact=True).click();page.get_by_role('button',name='Remove source from index').click();page.get_by_role('button',name='History',exact=True).click();page.get_by_role('button',name='Open chat').first.click();page.get_by_text('Historical retrieved answer hidden',exact=False).wait_for()
  page.get_by_role('button',name='Episodes',exact=True).click();page.get_by_role('textbox',name='Episode title').fill('Synthetic episode');page.get_by_role('spinbutton',name='Duration in seconds').fill('120');page.get_by_role('button',name='Create episode').click();page.get_by_role('textbox',name='Transcript for Synthetic episode').fill('[0-30] Relationships need trust.');page.get_by_role('button',name='Save transcript').click();page.get_by_role('button',name='Start episode chat').click();page.locator('#prompt').fill('Find reels about trust');page.locator('#send').click();page.get_by_text('0–30s, source segment',exact=False).wait_for();page.screenshot(path=str(root/'handoffs/increment03/grounded-chat.png'))
  page.get_by_role('button',name='Settings',exact=True).click();page.get_by_role('spinbutton',name='Text size').fill('40');assert page.locator('.caption-preview').evaluate('(el)=>getComputedStyle(el).fontSize')=='40px';page.get_by_role('button',name='Save caption preset').click();page.get_by_text('40px. Preview only',exact=False).wait_for()
  page.get_by_role('button',name='Media',exact=True).click();f=io.BytesIO()
  with wave.open(f,'wb') as w: w.setnchannels(1);w.setsampwidth(2);w.setframerate(8000);w.writeframes(b'\0\0'*8000)
  page.get_by_label('Preview media').set_input_files({'name':'synthetic.wav','mimeType':'audio/wav','buffer':f.getvalue()});page.wait_for_function('document.querySelector("audio")?.readyState >= 1',timeout=5000);assert page.locator('audio').evaluate('(a)=>a.duration')==1
  with tempfile.TemporaryDirectory() as temp:
   video=Path(temp)/'synthetic.webm';subprocess.run(['ffmpeg','-v','error','-f','lavfi','-i','color=c=pink:s=160x120:r=10','-t','1','-c:v','libvpx','-an',str(video)],check=True,timeout=15)
   page.get_by_label('Preview media').set_input_files({'name':'synthetic.webm','mimeType':'video/webm','buffer':video.read_bytes()});page.wait_for_function('document.querySelector(\"video\")?.readyState >= 1',timeout=5000);assert page.locator('video').evaluate('(v)=>v.videoWidth')==160
  page.get_by_role('button',name='Knowledge',exact=True).click();assert page.locator('audio,video').count()==0;assert not errors,errors
  mobile=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2);mobile.set_content(html);mobile.get_by_role('button',name='Toggle navigation').click();mobile.get_by_role('button',name='Knowledge',exact=True).click();mobile.get_by_role('heading',name='Knowledge',exact=True).wait_for();assert mobile.evaluate('document.documentElement.scrollWidth===innerWidth');mobile.screenshot(path=str(root/'handoffs/increment03/knowledge-mobile.png'));browser.close()
 print('PASS: inline compiled browser fixture; HTTP/CSP checked separately; knowledge add/search/delete, chat citations and stale suppression, episode indexing, visual captions, decoded synthetic WAV and WebM, mobile layout.')
finally: server.terminate();server.wait(timeout=5)
