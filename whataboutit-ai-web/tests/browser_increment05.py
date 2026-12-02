from pathlib import Path
import os, subprocess, time, urllib.request, json, re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]; base='http://127.0.0.1:4186';server=subprocess.Popen(['node','server/demo.mjs'],cwd=root,env={**os.environ,'PORT':'4186'},stdout=subprocess.DEVNULL)
try:
 for _ in range(40):
  try:
   with urllib.request.urlopen(base) as r: assert r.status==200
   break
  except Exception: time.sleep(.1)
 else: raise RuntimeError('server unavailable')
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']); page=b.new_page(viewport={'width':1440,'height':900}); mode='native HTTP';errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  try: page.goto(base,timeout=5000);page.get_by_role('button',name='Episodes',exact=True).wait_for(timeout=4000)
  except Exception as e:
   print('Native HTTP browser blocked:',str(e).splitlines()[0]);mode='compiled fixture';page=b.new_page(viewport={'width':1440,'height':900});page.on('pageerror',lambda e:errors.append(str(e)))
   parts=['engine/learning/preferences','engine/memory/store','engine/skills/registry','engine/guardrails/policy','server/api/adapter','engine/rag/adapters','engine/rag/extract','engine/rag/store','engine/rag/context','engine/rag/query','engine/rag/skill-context','engine/rag/learning','engine/rag/feedback','engine/rag/quality','engine/learning/patterns','features/knowledge/episodes','engine/orchestration/run','engine/orchestration/plan','features/studio/workflows','features/studio/store','features/studio/production','server/storage/demo-state','server/storage/lifecycle','app/main']
   js='\n'.join(re.sub(r'^import .*?;\s*','',(root/'dist'/f'{part}.js').read_text(),flags=re.M).replace('export ','') for part in parts).replace('crypto.randomUUID()',"'fixture-'+Math.random().toString(36).slice(2)")
   template=(root/'index.html').read_text().replace('<link rel="stylesheet" href="/brand/tokens/theme.css">','<style>'+(root/'brand/tokens/theme.css').read_text()+'</style>').replace('<script type="module" src="/dist/app/main.js"></script>','<script>const mem={};Object.defineProperty(window,"localStorage",{value:{getItem:k=>mem[k]??null,setItem:(k,v)=>mem[k]=v,removeItem:k=>delete mem[k]}});\n'+js+'</script>')
   page.set_content(template);page.get_by_role('button',name='Episodes',exact=True).wait_for(timeout=5000)
  def click(name):page.get_by_role('button',name=name,exact=True).click()
  click('Episodes');page.get_by_label('Episode title').fill('Synthetic Episode');page.get_by_label('Duration in seconds').fill('60');click('Create episode');page.get_by_label('Transcript for Synthetic Episode').fill('[0-10] Trust takes time.\n[10-20] Honesty matters.');click('Save transcript');page.get_by_label('Segment number (1-based)').fill('2');page.get_by_label('Segment start').fill('11');page.get_by_label('Segment end').fill('22');page.get_by_label('Segment text').fill('Honesty builds trust.');click('Update timestamped segment');assert '[11-22] Honesty builds trust.' in page.get_by_label('Transcript for Synthetic Episode').input_value();page.screenshot(path=str(root/'handoffs/increment05/segment-editor.png'))
  click('My clips');page.get_by_label('Clip title').fill('Synthetic cut');page.get_by_label('Start seconds').fill('6');page.get_by_label('End seconds').fill('30');page.get_by_text('10.0%–50.0% of episode',exact=True).wait_for();click('Save clip plan');page.screenshot(path=str(root/'handoffs/increment05/timeline.png'))
  click('Settings');click('Use template: Episode prep');page.get_by_text('Episode prep · v1:',exact=False).wait_for();click('Episodes');with_download=False
  with page.expect_download() as d:click('Export production plan')
  plan=json.loads(Path(d.value.path()).read_text());assert plan['mode']=='plan-only' and len(plan['clips'])==1 and len(plan['workflows'])==1
  click('Start episode chat');page.locator('#prompt').fill('find trust');click('Send ↑');page.get_by_text('Honesty builds trust.',exact=False).first.wait_for();click('Knowledge');page.get_by_label('Knowledge scope').select_option(label='Synthetic Episode');page.on('dialog',lambda d:d.accept());click('Remove source from index');click('Assistant');assert 'Honesty builds trust.' not in page.locator('#messages').inner_text();click('Episodes');assert page.get_by_label('Transcript for Synthetic Episode').input_value()==''
  assert not errors,errors
  mobile=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2)
  if mode=='native HTTP': mobile.goto(base)
  else: mobile.set_content(template)
  mobile.get_by_role('button',name='Toggle navigation').click();mobile.keyboard.press('Escape');assert mobile.get_by_role('button',name='Toggle navigation').get_attribute('aria-expanded')=='false';assert mobile.evaluate('document.documentElement.scrollWidth===innerWidth');mobile.screenshot(path=str(root/'handoffs/increment05/mobile.png'));b.close();print('PASS',mode,': segment edit, timeline, template, downloaded plan, citation erasure, mobile keyboard and overflow')
finally:server.terminate();server.wait(timeout=5)
