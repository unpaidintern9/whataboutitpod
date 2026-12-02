"""Load the actual compiled module graph under blocked native browser HTTP.

The HTML, CSS and module bytes are read from the local working tree. The only
injected behavior is a synthetic storage port and UUID fallback. No live calls.
"""
import base64,json,posixpath,re

def fixture(root):
    imports={}
    for f in (root/'dist').rglob('*.js'):
        rel=f.relative_to(root/'dist').as_posix()
        js=re.sub(r'''(from\s*|import\s*)["'](\.[^"']+)["']''',lambda m:m[1]+json.dumps('wai/'+posixpath.normpath(posixpath.join(posixpath.dirname(rel),m[2]))),f.read_text())
        imports['wai/'+rel]='data:text/javascript;base64,'+base64.b64encode(js.encode()).decode()
    shim="window.fixtureStorage={};Object.defineProperty(window,'localStorage',{value:{getItem:k=>window.fixtureStorage[k]??null,setItem:(k,v)=>window.fixtureStorage[k]=v,removeItem:k=>delete window.fixtureStorage[k]},configurable:true});if(!crypto.randomUUID)Object.defineProperty(crypto,'randomUUID',{value:()=> 'fixture-'+Math.random().toString(36).slice(2)});"
    return (root/'index.html').read_text().replace('<link rel="stylesheet" href="/brand/tokens/theme.css">','<style>'+(root/'brand/tokens/theme.css').read_text()+'</style>').replace('<script type="module" src="/dist/app/main.js"></script>','<script>'+shim+'</script><script type="importmap">'+json.dumps({'imports':imports})+'</script><script type="module">import "wai/app/main.js";</script>')
