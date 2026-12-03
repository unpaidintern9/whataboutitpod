"""Credential-free browser acceptance fixture, NOT live inference or real gateway playback."""
import json, os, sys, io, wave, math, struct, threading, time, hashlib
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright, expect

ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ.get("WAI_BROWSER_ARTIFACTS", ROOT/"browser-evidence"))
OUT.mkdir(parents=True,exist_ok=True)
server=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
ORIGIN=f"http://127.0.0.1:{server.server_port}"
GATEWAY="https://whataboutit-ai-gateway.whataboutit-collab.workers.dev"
BACKEND="https://whataboutit-ai.whataboutit-collab.workers.dev"
UPLOAD="ffffffff-ffff-ffff-ffff-ffffffffffff"
CID,TID,EID="a"*32,"b"*32,"c"*32
JID="dddddddd-dddd-dddd-dddd-dddddddddddd"
HASH="e"*64
now=int(time.time())
buf=io.BytesIO()
with wave.open(buf,"wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(16000)
    w.writeframes(b"".join(struct.pack("<h",int(1000*math.sin(i/20))) for i in range(32000)))
wav=buf.getvalue()
sha=hashlib.sha256(wav).hexdigest()

def verify(browser,mobile):
    context=browser.new_context(viewport={"width":390,"height":844} if mobile else {"width":1440,"height":960},is_mobile=mobile,has_touch=mobile,device_scale_factor=1)
    page=context.new_page()
    requests=[]; errors=[]; authenticated=False; executed=False; ticket_count=0; uploaded=False; admission_open=False; put_attempts=0
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("dialog",lambda d:d.accept())
    cors={"access-control-allow-origin":ORIGIN,"access-control-allow-credentials":"true","access-control-allow-methods":"GET, POST, OPTIONS","access-control-allow-headers":"authorization, content-type, range","cache-control":"no-store"}
    def handle(route):
        nonlocal authenticated,executed,ticket_count
        req=route.request
        path=req.url[len(GATEWAY):].split("?")[0]; method=req.method
        if method=="OPTIONS":
            route.fulfill(status=204,headers=cors);return
        body=req.post_data_json if method=="POST" and req.post_data else None
        requests.append((method,path,body))
        def respond(v,status=200):route.fulfill(status=status,headers={**cors,"content-type":"application/json"},body=json.dumps(v))
        if path=="/auth/refresh":
            if not authenticated:respond({"error":{"code":"SESSION_REQUIRED","message":"Sign in"}},401)
            else:respond({"access_token":"fixture-token","token_expires_at":now+900})
        elif path=="/auth/session":
            if body=={"access_code":"browser-fixture"}:
                authenticated=True;respond({"access_token":"fixture-token","token_expires_at":now+900})
            else:respond({"error":{"code":"INVALID_ACCESS","message":"Invalid"}},401)
        elif path=="/auth/logout":
            authenticated=False;respond({"logged_out":True})
        elif path=="/gateway/playback":
            assert "ticket=fixture" in req.url
            header=req.headers.get("range","")
            if header.startswith("bytes="):
                start=int(header[6:].split("-")[0] or 0);endstr=header.split("-")[1];end=min(int(endstr) if endstr else len(wav)-1,len(wav)-1)
                route.fulfill(status=206,headers={**cors,"content-type":"audio/wav","accept-ranges":"bytes","content-range":f"bytes {start}-{end}/{len(wav)}"},body=wav[start:end+1])
            else:route.fulfill(status=200,headers={**cors,"content-type":"audio/wav","accept-ranges":"bytes"},body=wav)
        elif not authenticated or req.headers.get("authorization")!="Bearer fixture-token":
            respond({"error":{"code":"SESSION_REQUIRED","message":"Sign in"}},401)
        elif path=="/auth/me":respond({"project_id":"fixture-project"})
        elif path=="/v1/capabilities":respond({"processing_window_open":admission_open,"tool_contract":{"tools":[{"tool_id":"whataboutit.audio-enhancement","enabled":True,"available":True,"assistant_execution_available":True},{"tool_id":"whataboutit.highlight-selection","enabled":False}]}})
        elif path=="/v1/media/uploads":
            assert body=={"bytes":len(wav),"sha256":sha}
            respond({"id":UPLOAD,"part_bytes":8388608,"status":"uploading"},201)
        elif path==f"/v1/media/uploads/{UPLOAD}":respond({"id":UPLOAD,"bytes":len(wav),"status":"uploading","parts":[],"integrity":{"expected_sha256":sha}})
        elif path=="/gateway/upload-ticket":
            assert body=={"upload_id":UPLOAD,"part_number":1}
            respond({"url":BACKEND+f"/v1/media/uploads/{UPLOAD}/parts/1","method":"PUT","authorization":"Bearer fixture-delegation","expected_bytes":len(wav)})
        elif path==f"/v1/media/uploads/{UPLOAD}/complete":
            assert uploaded
            respond({"id":UPLOAD,"bytes":len(wav),"key":"ingest/fixture/original","revision":"fixture-revision","sha256":sha,"readback_verified":True})
        elif path=="/v1/conversations":
            assert set(body)=={"message","context","idempotency_key"}
            assert body["context"]["project"]["audio_upload_ids"]==[UPLOAD]
            respond({"id":TID,"conversation_id":CID,"status":"queued"},202)
        elif path==f"/v1/conversations/{CID}/turns/{TID}":respond({"id":TID,"status":"succeeded","message":"Fixture production plan — no live model inference.","plan_hash":HASH,"plan":{"summary":"Improve audio","actions":[{"tool_id":"whataboutit.audio-enhancement","estimated_usd":.01}],"missing_inputs":[],"estimated_usd":.01}})
        elif path.endswith("/approve"):
            assert body["plan_hash"]==HASH and body["max_usd"]==.01
            respond({"id":EID,"status":"approved"},201)
        elif path.endswith("/execute"):
            assert body=={"execution_id":EID};executed=True;respond({"id":EID,"status":"queued"},202)
        elif path==f"/v1/executions/{EID}":
            if not executed:respond({"id":EID,"status":"approved"})
            else:respond({"id":EID,"status":"succeeded","message":"Fixture execution receipt","progress":{"completed_actions":1,"total_actions":1},"actions":[{"child_kind":"job","child_id":JID,"status":"succeeded"}]})
        elif path==f"/v1/jobs/{JID}":respond({"id":JID,"status":"succeeded","operation":"audio-enhancement"})
        elif path==f"/v1/jobs/{JID}/artifacts/result":respond({"summary":"Fixture audio"})
        elif path=="/gateway/playback-ticket":
            assert body=={"path":f"/v1/jobs/{JID}/artifacts/media"}
            ticket_count+=1;respond({"url":GATEWAY+"/gateway/playback?ticket=fixture"+str(ticket_count),"expires_at":int(time.time())+120,"range_supported":True})
        else:respond({"error":{"code":"NOT_FOUND","message":"Fixture route not found"}},404)
    def handle_part(route):
        nonlocal uploaded,put_attempts
        req=route.request
        headers={**cors,"access-control-allow-methods":"PUT, OPTIONS"}
        if req.method=="OPTIONS":route.fulfill(status=204,headers=headers);return
        assert req.url==BACKEND+f"/v1/media/uploads/{UPLOAD}/parts/1" and req.method=="PUT"
        assert req.headers.get("authorization")=="Bearer fixture-delegation"
        assert req.post_data_buffer==wav
        put_attempts+=1
        if put_attempts==1:
            route.fulfill(status=503,headers={**headers,"content-type":"application/json"},body=json.dumps({"error":{"code":"TEMPORARY_FAILURE"}}));return
        uploaded=True
        route.fulfill(status=200,headers={**headers,"content-type":"application/json"},body=json.dumps({"etag":"fixture"}))
    page.route(GATEWAY+"/**",handle)
    page.route(BACKEND+"/**",handle_part)
    page.goto(ORIGIN+"/?live")
    expect(page.get_by_label("Access code")).to_be_visible()
    page.get_by_label("Access code").fill("wrong")
    page.get_by_role("button",name="Enter studio").click()
    expect(page.get_by_role("alert")).to_contain_text("invalid, expired or revoked")
    page.get_by_label("Access code").fill("browser-fixture")
    page.get_by_role("button",name="Enter studio").click()
    expect(page.get_by_text("Connected. Processing admission is closed; existing results remain available.")).to_be_visible()
    expect(page.locator("#composer")).to_be_visible()
    page.locator("#prompt").fill("Draft survives closed admission")
    page.locator("#prompt").press("Enter")
    assert page.locator("#prompt").input_value()=="Draft survives closed admission"
    assert not any(p=="/v1/conversations" for _,p,_ in requests)
    admission_open=True
    page.get_by_role("button",name="Refresh availability").click()
    expect(page.get_by_text("Connected to your studio.",exact=True)).to_be_visible()
    page.locator("#prompt").fill("")
    expect(page.get_by_role("button",name="Stop waiting")).not_to_be_visible()
    expect(page.get_by_role("button",name="Retry / reopen turn")).not_to_be_visible()
    page.screenshot(path=str(OUT/("mobile" if mobile else "desktop"))+"-assistant-fixture.png",full_page=True)
    # Unsupported files never allocate a backend upload.
    page.locator("#file").set_input_files({"name":"unsupported.pdf","mimeType":"application/pdf","buffer":b"not media"})
    expect(page.get_by_text("Unsupported or empty files:",exact=False)).to_be_visible()
    assert not any(p=="/v1/media/uploads" for _,p,_ in requests)
    if mobile:
        page.locator("#file").set_input_files({"name":"fixture.wav","mimeType":"audio/wav","buffer":wav})
    else:
        # Real browser DataTransfer File object and drag/drop event path.
        page.evaluate("""bytes => {
          const dt=new DataTransfer();dt.items.add(new File([new Uint8Array(bytes)],'fixture.wav',{type:'audio/wav'}));
          const composer=document.querySelector('#composer');
          composer.dispatchEvent(new DragEvent('dragenter',{dataTransfer:dt,bubbles:true,cancelable:true}));
          if(!composer.classList.contains('drop-active'))throw new Error('Drop target not highlighted');
          composer.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}));
        }""",list(wav))
    page.locator("#prompt").fill("Clean up my audio")
    expect(page.locator("#send")).to_be_disabled()
    # First PUT returns 503; upload retry should be recoverable and automatic.
    expect(page.get_by_text("Transfer interrupted — retrying this part",exact=True)).to_be_visible(timeout=10000)
    expect(page.locator("#attachment").get_by_text("Ready · verified recording",exact=True)).to_be_visible(timeout=15000)
    assert uploaded and put_attempts==2
    expect(page.locator("#send")).to_be_enabled()
    page.locator("#prompt").press("Shift+Enter")
    assert page.locator("#prompt").input_value()=="Clean up my audio\n"
    assert not any(p=="/v1/conversations" for _,p,_ in requests)
    page.locator("#prompt").press("Enter")
    expect(page.get_by_role("button",name="Approve & start")).to_be_visible()
    page.get_by_role("button",name="Approve & start").click()
    expect(page.get_by_text("Fixture execution receipt")).to_be_visible()
    page.get_by_role("button",name="Play / refresh playback").click()
    page.wait_for_function("document.querySelector('audio')?.readyState >= 1",timeout=15000)
    assert page.locator("audio").evaluate("(a) => a.duration")>1
    page.get_by_role("button",name="Play / refresh playback").click()
    page.wait_for_function("document.querySelector('audio')?.src.includes('fixture2')")
    page.get_by_role("button",name="Open download").click()
    expect(page.get_by_role("link",name="Open authorized download (expires shortly)")).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    assert not errors,errors
    page.screenshot(path=str(OUT/("mobile" if mobile else "desktop"))+"-playback-fixture.png",full_page=True)
    # New chat must not silently reuse selected attachments; verified files remain reattachable.
    if mobile:page.locator("#menu").click()
    page.get_by_role("button",name="New chat",exact=False).click()
    expect(page.locator("#attachment .upload-card")).to_have_count(0)
    if mobile:page.locator("#menu").click()
    page.get_by_role("button",name="My content",exact=True).click()
    expect(page.get_by_text("fixture.wav",exact=True)).to_be_visible()
    page.get_by_role("button",name="Attach to current chat").click()
    expect(page.locator("#attachment").get_by_text("Ready · verified recording",exact=True)).to_be_visible()
    assert sum(p=="/v1/media/uploads" for _,p,_ in requests)==1
    if mobile:page.locator("#menu").click()
    page.get_by_role("button",name="Log out").click()
    expect(page.get_by_label("Access code")).to_be_visible()
    assert page.evaluate("localStorage.length===0 && sessionStorage.length===0")
    assert not page.locator("audio").count()
    assert any(p=="/auth/logout" for _,p,_ in requests)
    context.close()
    print(("Mobile" if mobile else "Desktop")+" layout, mock auth, Enter/Shift+Enter, draft retention, drag/drop or file picker, upload recovery, attachment isolation, approval, audio decoding, ticket refresh, logout: PASS (fixture only)")

try:
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True)
        verify(browser,False);verify(browser,True)
        browser.close()
finally:server.shutdown()
