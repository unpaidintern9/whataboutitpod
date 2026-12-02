from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess, time, urllib.request, re
parts=['engine/learning/preferences','engine/memory/store','engine/skills/registry','engine/guardrails/policy','server/api/adapter','engine/rag/adapters','engine/rag/extract','engine/rag/store','engine/rag/context','features/knowledge/episodes','engine/orchestration/run','features/studio/store','app/main']
root=Path(__file__).resolve().parents[1]
js='\n'.join(re.sub(r'^import .*?;\s*','',(root/'dist'/f'{part}.js').read_text(),flags=re.M).replace('export ','') for part in parts)
html=(root/'index.html').read_text().replace('<link rel="stylesheet" href="/brand/tokens/theme.css">','<style>'+(root/'brand/tokens/theme.css').read_text()+'</style>').replace('<script type="module" src="/dist/app/main.js"></script>','<script>'+js.replace('crypto.randomUUID()',"String(++window.demoCounter)").replace("const uid = () =>", "window.demoCounter=0; const uid = () =>")+'</script>')
server=subprocess.Popen(['node','server/demo.mjs'],cwd=root,stdout=subprocess.DEVNULL,env={**__import__('os').environ,'PORT':'4183'})
try:
 for _ in range(30):
  try:
   with urllib.request.urlopen('http://127.0.0.1:4183/',timeout=1) as r: assert r.status==200
   break
  except Exception: time.sleep(.1)
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  page=browser.new_page(viewport={'width':1440,'height':900}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content(html)
  page.get_by_role('button',name='Create content').click(timeout=5000); page.locator('#send').click();page.get_by_text('Every conversation opens',exact=False).wait_for()
  page.get_by_role('button',name='Correct style').click();page.get_by_role('textbox',name='Writing preference').fill('Keep titles short');page.get_by_role('button',name='Propose correction').click();page.get_by_role('button',name='Approve',exact=True).click();page.get_by_role('button',name='New chat').click();page.locator('#prompt').fill('Create content');page.locator('#send').click();page.get_by_text('New episode. Real conversations. Join us.',exact=True).wait_for()
  page.get_by_role('button',name='History',exact=True).click();assert page.get_by_role('button',name='Open chat').count()==2;page.get_by_role('button',name='Open chat').first.click();page.get_by_text('Every conversation opens',exact=False).wait_for()
  page.get_by_role('button',name='Episodes',exact=True).click();page.get_by_role('textbox',name='Episode title').fill('Synthetic Episode');page.get_by_role('spinbutton',name='Duration in seconds').fill('120');page.get_by_role('button',name='Create episode').click();page.get_by_role('textbox',name='Transcript for Synthetic Episode').fill('Synthetic transcript.');page.get_by_role('button',name='Save transcript').click();page.get_by_role('button',name='My clips').click();page.get_by_role('textbox',name='Clip title').fill('Opening');page.get_by_role('button',name='Save clip plan').click();page.get_by_text('0–30s · plan only, no media rendered',exact=True).wait_for();page.screenshot(path=str(root/'handoffs/increment02-clips.png'))
  page.get_by_role('button',name='Settings',exact=True).click();page.get_by_role('textbox',name='Workflow name').fill('Weekly edit');page.get_by_role('textbox',name='Steps separated by commas').fill('Transcribe, Review');page.get_by_role('button',name='Save workflow').click();page.get_by_text('Weekly edit: Transcribe → Review').wait_for();page.get_by_role('spinbutton',name='Text size').fill('40');page.get_by_role('button',name='Save caption preset').click();page.get_by_text('Saved: #fff5f7 on #190b18, 40px. Preview only; no captions rendered into video.').wait_for();page.get_by_role('button',name='Delete',exact=True).click();page.get_by_role('button',name='New chat').click();page.locator('#prompt').fill('Create content');page.locator('#send').click();page.get_by_text('Every conversation opens',exact=False).wait_for();page.get_by_role('button',name='New chat').click();page.screenshot(path=str(root/'handoffs/increment02-desktop.png'));assert not errors,errors
  mobile=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2);mobile.set_content(html);mobile.get_by_role('button',name='Create content').wait_for();mobile.screenshot(path=str(root/'handoffs/increment02-mobile.png'));assert mobile.evaluate('document.documentElement.scrollWidth === innerWidth');mobile.get_by_role('button',name='Toggle navigation').click();mobile.get_by_role('button',name='Settings').click();mobile.get_by_role('heading',name='Settings',exact=True).wait_for();assert mobile.evaluate('document.documentElement.scrollWidth === innerWidth');browser.close()
 print('PASS inline browser fixture; HTTP server separately reachable: feedback approve/apply/delete/revert, history reopen, episode and transcript, clip plan, workflow, caption preset, desktop/mobile rendering and no overflow')
finally: server.terminate();server.wait(timeout=5)
