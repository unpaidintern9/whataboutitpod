from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess, time, urllib.request, os, wave, io, re, json
root=Path(__file__).resolve().parents[1]; base='http://127.0.0.1:4185'
server=subprocess.Popen(['node','server/demo.mjs'],cwd=root,stdout=subprocess.DEVNULL,env={**os.environ,'PORT':'4185'})
try:
 for _ in range(40):
  try:
   with urllib.request.urlopen(base+'/',timeout=1) as r: assert r.status==200 and 'blob:' in r.headers['Content-Security-Policy']
   break
  except Exception: time.sleep(.1)
 else: raise RuntimeError('Server unreachable')
 for path in ['/manifest.webmanifest','/brand/assets/demo-icon-192.png','/brand/assets/demo-icon-512.png','/dist/app/main.js']:
  with urllib.request.urlopen(base+path) as r: assert r.status==200
 try: urllib.request.urlopen(base+'/TASKS.md');raise AssertionError('Private docs served')
 except urllib.error.HTTPError as e: assert e.code==404
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  parts=['engine/learning/preferences','engine/memory/store','engine/skills/registry','engine/guardrails/policy','server/api/adapter','engine/rag/adapters','engine/rag/extract','engine/rag/store','engine/rag/context','engine/rag/query','engine/rag/skill-context','engine/rag/learning','engine/rag/feedback','engine/learning/patterns','features/knowledge/episodes','engine/orchestration/run','features/studio/workflows','features/studio/store','server/storage/demo-state','app/main']
  js='\n'.join(re.sub(r'^import .*?;\s*','',(root/'dist'/f'{part}.js').read_text(),flags=re.M).replace('export ','') for part in parts).replace('crypto.randomUUID()',"'fixture-'+Math.random().toString(36).slice(2)")
  template=(root/'index.html').read_text().replace('<link rel="stylesheet" href="/brand/tokens/theme.css">','<style>'+(root/'brand/tokens/theme.css').read_text()+'</style>').replace('<script type="module" src="/dist/app/main.js"></script>','<script>__SHIM__\n'+js+'</script>')
  def setup(page,seed=None):
   shim="window.fixtureStorage="+json.dumps(seed or {})+";Object.defineProperty(window,'localStorage',{value:{getItem:k=>window.fixtureStorage[k]??null,setItem:(k,v)=>{window.fixtureStorage[k]=v},removeItem:k=>{delete window.fixtureStorage[k]}},configurable:true});"
   page.set_content(template.replace('__SHIM__',shim));page.locator('#nav button').filter(has_text='Knowledge').wait_for(timeout=5000,state='attached')
  page=browser.new_page(viewport={'width':1440,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));setup(page)
  def go(name): page.get_by_role('button',name=name,exact=True).click()
  go('Episodes');page.get_by_role('textbox',name='Episode title').fill('Episode Alpha');page.get_by_role('spinbutton',name='Duration in seconds').fill('10');go('Create episode');page.get_by_label('Import WebVTT for Episode Alpha').set_input_files({'name':'sample.vtt','mimeType':'text/vtt','buffer':b'WEBVTT\n\n00:00.000 --> 00:02.000\nTrust builds slowly.'});page.wait_for_function("document.querySelector('textarea[aria-label=\"Transcript for Episode Alpha\"]').value.includes('Trust')");go('Save transcript');page.get_by_role('textbox',name='Episode title').fill('Episode Beta');go('Create episode');page.get_by_label('Transcript for Episode Beta').fill('[0-5] Trust requires honesty.');page.get_by_role('button',name='Save transcript',exact=True).last.click();
  go('Knowledge');page.get_by_label('Search knowledge').fill('trust');page.get_by_role('checkbox',name='Episode Alpha').check();page.get_by_role('checkbox',name='Episode Beta').check();go('Search selected episodes');page.get_by_text('Episode Alpha: Trust builds slowly.',exact=False).wait_for();page.get_by_text('Episode Beta: Trust requires honesty.',exact=False).wait_for();page.screenshot(path=str(root/'handoffs/increment04/cross-episode.png'))
  go('Settings');page.get_by_label('Workflow name').fill('Quick content');page.get_by_label('Steps separated by commas').fill('draft content, review brand');go('Save workflow');page.get_by_label('Revise Quick content').fill('draft content, search knowledge');go('Save revision for Quick content');page.get_by_label('Topic for Quick content').fill('trust');go('Run Quick content');page.get_by_text('"status": "complete"',exact=False).wait_for();page.get_by_text('Quick content · v2',exact=False).wait_for();page.screenshot(path=str(root/'handoffs/increment04/workflows.png'))
  go('My clips');page.get_by_label('Clip title').fill('Sample clip');page.get_by_label('Start seconds').fill('0.1');page.get_by_label('End seconds').fill('0.8');go('Save clip plan');f=io.BytesIO()
  with wave.open(f,'wb') as w: w.setnchannels(1);w.setsampwidth(2);w.setframerate(8000);w.writeframes(b'\0\0'*8000)
  page.get_by_label('Preview source for Sample clip').set_input_files({'name':'sample.wav','mimeType':'audio/wav','buffer':f.getvalue()});page.wait_for_function('document.querySelector("audio")?.readyState >= 1',timeout=5000);page.wait_for_function('document.querySelector("audio").currentTime >= .09');assert page.locator('audio').evaluate('(a)=>a.duration')==1;page.screenshot(path=str(root/'handoffs/increment04/clip-preview.png'))
  seed=page.evaluate('window.fixtureStorage');assert 'whataboutit.synthetic.v1' in seed;assert not errors,errors
  restored=browser.new_page(viewport={'width':1440,'height':900});setup(restored,seed);restored.get_by_role('button',name='Episodes',exact=True).click();restored.get_by_label('Transcript for Episode Alpha').wait_for();assert 'Trust' in restored.get_by_label('Transcript for Episode Alpha').input_value();restored.get_by_role('button',name='Settings',exact=True).click();restored.get_by_text('Quick content · v2',exact=False).wait_for();restored.on('dialog',lambda d:d.accept());restored.get_by_role('button',name='Clear all demo data').click();state=json.loads(restored.evaluate('window.fixtureStorage["whataboutit.synthetic.v1"]'));assert not state['studio']['episodes'] and not state['knowledge']['sources']
  mobile=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2);setup(mobile,seed);mobile.get_by_role('button',name='Toggle navigation').click();mobile.keyboard.press('Escape');assert mobile.get_by_role('button',name='Toggle navigation').get_attribute('aria-expanded')=='false';mobile.get_by_role('button',name='Toggle navigation').click();mobile.get_by_role('button',name='Knowledge',exact=True).click();assert mobile.evaluate('document.documentElement.scrollWidth===innerWidth');mobile.screenshot(path=str(root/'handoffs/increment04/mobile.png'));browser.close()
 print('PASS: compiled browser fixture with injected storage port, restore into new page, reset, WebVTT, explicit cross-episode search, workflow revision/execution, decoded clip preview, mobile Escape and overflow; actual HTTP asset/manifest/CSP/404 checks separately.')
finally: server.terminate();server.wait(timeout=5)
