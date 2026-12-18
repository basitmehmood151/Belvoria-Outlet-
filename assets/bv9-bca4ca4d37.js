/* Belvoria Batch 5 shared helpers — Worker calls + honest direct fetches */
var BV_WORKER='https://belvoria-api.belvoria.workers.dev';
/* Fetch with a timeout, so a hung network shows an honest error instead of
spinning forever. Throws AbortError on timeout. */
async function bvTimedFetch(url,opts,ms){
var c=new AbortController();
var t=setTimeout(function(){c.abort();},ms||20000);
try{return await fetch(url,Object.assign({},opts||{},{signal:c.signal}));}
finally{clearTimeout(t);}
}
/* Call a Worker endpoint and return the parsed JSON. The Worker's error is
a plain string, or a Google-style object with a .message — both are
surfaced as the Error message so the page can show it honestly. */
async function bvCall(path){
var r;
try{
r=await bvTimedFetch(BV_WORKER+path,null,20000);
}catch(e){
if(e.name==='AbortError') throw new Error('The Belvoria API did not answer within 20 seconds.');
throw new Error('The Belvoria API could not be reached ('+(e.message||'network error')+').');
}
var d;
try{d=await r.json();}catch(e){throw new Error('The Belvoria API answered with something unreadable (HTTP '+r.status+').');}
if(!r.ok||(d&&d.error)){
var em=(d&&d.error)?(d.error.message||d.error):null;
throw new Error(em||('The Belvoria API answered HTTP '+r.status+'.'));
}
return d;
}
/* Fetch a page's HTML honestly: a direct browser fetch works only when the
site allows it (CORS). The Worker /api/fetch returns headers and the
redirect chain only — never the page body — so it can prove a URL loads
but cannot supply the HTML. When neither yields HTML, we say so plainly
instead of inventing a score. (Same helper as Batch 4.) */
async function bvFetchHtml(url){
try{
var r=await bvTimedFetch(url,{mode:'cors'},15000);
if(!r.ok) throw new Error('That URL answered HTTP '+r.status+'.');
var ct=(r.headers.get('content-type')||'').toLowerCase();
if(ct.indexOf('text/html')<0&&ct.indexOf('text/plain')<0)
throw new Error('That URL did not return an HTML page (content-type: '+ct+').');
return await r.text();
}catch(e){
var directMsg=e.name==='AbortError'?'the page took more than 15 seconds to answer':(e.message||'network error');
try{
var w=await bvTimedFetch(BV_WORKER+'/api/fetch?url='+encodeURIComponent(url),null,15000);
var d=await w.json();
if(d&&d.ok){
throw new Error('The page loads (HTTP '+d.finalStatus+' at '+d.finalUrl+'), but browsers cannot read another site\u2019s HTML directly — paste the page HTML below instead.');
}
throw new Error('The Worker could not reach that URL'+(d&&d.error?': '+d.error:'')+'. Paste the page HTML below instead.');
}catch(e2){
if(e2.message&&e2.message.indexOf('loads (HTTP')>=0) throw e2;
throw new Error('Could not fetch that URL from your browser ('+directMsg+'). Paste the page HTML below instead.');
}
}
}
/* Tranco rank list — direct browser fetch. tranco-list.eu sends
Access-Control-Allow-Origin: * and returns {ranks:[{date,rank},...]}.
An empty ranks list means the domain is not in the top 1 million. */
async function bvTranco(domain){
var r=await bvTimedFetch('https://tranco-list.eu/api/ranks/domain/'+encodeURIComponent(domain),null,15000);
if(!r.ok) throw new Error('The Tranco list answered HTTP '+r.status+'.');
return await r.json();
}
/* RDAP registration record — direct browser fetch. rdap.org sends
Access-Control-Allow-Origin: * and redirects to the registry RDAP server,
whose response also allows cross-origin reads. Returns the registration
date, expiry, registrar name and status list, or throws honestly. */
async function bvRdap(domain){
var r=await bvTimedFetch('https://rdap.org/domain/'+encodeURIComponent(domain),null,15000);
if(!r.ok) throw new Error('RDAP answered HTTP '+r.status+' — the domain may not exist, or its registry does not publish RDAP data.');
var d=await r.json();
var reg=null, exp=null, registrar=null, status=[];
(d.events||[]).forEach(function(ev){
if(ev.eventAction==='registration') reg=ev.eventDate;
if(ev.eventAction==='expiration') exp=ev.eventDate;
});
(d.entities||[]).forEach(function(en){
if((en.roles||[]).indexOf('registrar')>=0&&en.vcardArray&&en.vcardArray[1]){
var props=en.vcardArray[1];
for(var i=0;i<props.length;i++){
if(props[i][0]==='fn'){registrar=props[i][3];break;}
}
}
});
(d.status||[]).forEach(function(s){status.push(s);});
if(!reg) throw new Error('RDAP returned a record for '+domain+' but with no registration date.');
return {registered:reg, expires:exp, registrar:registrar, status:status};
}
function bvCleanDomain(v){
v=(v||'').trim().toLowerCase();
v=v.replace(/^([a-z]+):\/\//,'').replace(/^www\./,'').split('/')[0].split('?')[0].split('#')[0].replace(/\.$/,'');
return v;
}
function bvValidDomain(v){
return /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/.test(v);
}