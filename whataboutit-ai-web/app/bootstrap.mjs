// Production and hosted previews always use live gateway; local fixtures retain historical demo.
const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname)||location.protocol==='file:';
if(local&&!new URLSearchParams(location.search).has('live'))await import('./main.js');else await import('./live.js');
