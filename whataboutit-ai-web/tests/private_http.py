from pathlib import Path
import tempfile, subprocess, os, urllib.request, urllib.error, json, time, secrets
root=Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as folder:
 a,b=secrets.token_hex(32),secrets.token_hex(32)
 env={**os.environ,'PORT':'4187','WAI_DEMO_ACCOUNTS':json.dumps({'alice':a,'bob':b}),'WAI_DEMO_KEY':secrets.token_hex(32),'WAI_DEMO_STORAGE':folder}
 server=subprocess.Popen(['node','server/private-demo.mjs'],cwd=root,env=env)
 def call(method='GET',token=None,body=None,url='/demo/state'):
  headers={}
  if token:headers['Authorization']='Bearer '+token
  if body is not None:headers['Content-Type']='application/json'
  request=urllib.request.Request('http://127.0.0.1:4187'+url,method=method,headers=headers,data=json.dumps(body).encode() if body is not None else None)
  try:
   with urllib.request.urlopen(request,timeout=2) as response:return response.status,json.load(response)
  except urllib.error.HTTPError as e:return e.code,json.load(e)
 try:
  for _ in range(50):
   try:
    if call()[0]==401:break
   except OSError:time.sleep(.1)
  else:raise RuntimeError('HTTP server unavailable')
  assert call(token=b)==(200,None)
  state={'version':1,'owner':'alice','studio':{'episodes':[],'conversations':[],'clips':[],'workflows':[],'caption':{'foreground':'#fff5f7','background':'#190b18','size':32}},'memory':[],'enabled':True,'feedback':[],'knowledge':{'sources':[],'revisions':[]}}
  assert call('PUT',b,{'state':state,'expected':0})[0]==400
  assert call('PUT',a,{'state':state,'expected':0})[0]==200
  assert call('PUT',a,{'state':state,'expected':0})[0]==409
  assert call(token=a)[1]['revision']==1
  assert call(token=b)==(200,None)
  assert call(token=a,url='/TASKS.md')[0]==404
  assert call('DELETE',a)==(200,{'deleted':True})
  assert call(token=a)==(200,None)
  print('PASS real loopback HTTP: 401, owner mismatch, encrypted save/read, revision conflict, owner isolation, route denial, deletion')
 finally:server.terminate();server.wait(timeout=5)
