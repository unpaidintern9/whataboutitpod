// Hosted frontend defaults to the authenticated gateway; historical demo is restricted to local development.
const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname)||location.protocol==='file:';
if(local&&!new URLSearchParams(location.search).has('live')){
 document.title='What About It? — Private Studio Demo';
 document.querySelector('.pill').textContent='Demo mode';
 document.querySelector('.aside-foot').innerHTML='YOUR CREATIVE SPACE<br>Private studio prototype · synthetic data only';
 document.getElementById('status').textContent='Synthetic responses only. No media uploads or live AI calls.';
 document.getElementById('new').hidden=false;
 document.getElementById('welcome').classList.remove('hidden');
 document.getElementById('composer').classList.remove('hidden');
 await import('./main.js');
}else await import('./live.js');
