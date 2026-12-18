/* Belvoria Batch 8 — Online Ping Website Tool */
(function(){
function say(m,ok){msg('pgMsg',m,ok);}
function verdict(ms){
if(ms===null) return 'Unknown';
if(ms<100) return 'Very fast';
if(ms<300) return 'Fast';
if(ms<800) return 'Average';
if(ms<2000) return 'Slow';
return 'Very slow';
}
document.getElementById('pgRun').addEventListener('click',async function(){
var raw=document.getElementById('pgUrl').value.trim();
if(!raw){say('Enter a website address first.',false);return;}
var u=raw;
if(!/^https?:\/\//i.test(u)) u='https://'+u;
var host='';
try{host=new URL(u).hostname;}catch(e){say('That address does not look like a valid URL.',false);return;}
var d=bvCleanDomain(host);
if(!d||!bvValidDomain(d)){say('Enter a valid domain, for example example.com.',false);return;}
document.getElementById('pgOut').innerHTML='';
['pgLatency','pgStatus','pgDns','pgVerdict'].forEach(function(id){document.getElementById(id).textContent='—';});
say('Pinging '+u+' — HTTP round-trip plus DNS lookup...',true);
var latencyMs=null, status=null, finalUrl=null, fetchErr=null;
var t0=performance.now();
try{
var f=await bvCall('/api/fetch?url='+encodeURIComponent(u));
latencyMs=(f&&f.ms!=null)?f.ms:Math.round(performance.now()-t0);
status=f.finalStatus; finalUrl=f.finalUrl;
}catch(e){ fetchErr=e.message||'The check could not run.'; }
var dnsAnswers=null, dnsMs=null, dnsErr=null;
var t1=performance.now();
try{
var dn=await bvCall('/api/dns?name='+encodeURIComponent(d)+'&type=A');
dnsMs=Math.round(performance.now()-t1);
dnsAnswers=(dn&&dn.Answer)?dn.Answer.filter(function(a){return a.type===1;}).map(function(a){return a.data;}):[];
}catch(e){ dnsErr=e.message||'The DNS lookup could not run.'; }
if(fetchErr){
document.getElementById('pgLatency').textContent='—';
document.getElementById('pgStatus').textContent='Unreachable';
document.getElementById('pgDns').textContent=dnsAnswers&&dnsAnswers.length?dnsAnswers.length+' found':'—';
document.getElementById('pgVerdict').textContent='Down / unreachable';
document.getElementById('pgOut').innerHTML='<p style="line-height:1.7"><b>The website could not be reached.</b> '+esc(fetchErr)+' '+(dnsAnswers&&dnsAnswers.length?('DNS still resolves ('+dnsAnswers.map(esc).join(', ')+'), so the domain exists but the web server did not answer.'):'DNS did not return an address either, so the domain itself may not exist.')+'</p>';
say('Ping failed: the website did not answer.',false);
return;
}
document.getElementById('pgLatency').textContent=latencyMs+' ms';
document.getElementById('pgStatus').textContent='HTTP '+status;
document.getElementById('pgDns').textContent=dnsAnswers&&dnsAnswers.length?dnsAnswers.length+' address'+(dnsAnswers.length>1?'es':''):'None';
document.getElementById('pgVerdict').textContent=verdict(latencyMs);
var html='<table><tr><th>Check</th><th>Result</th><th>What it means</th></tr>'
+'<tr><td><b>HTTP latency</b></td><td><b>'+latencyMs+' ms</b></td><td>Round-trip time for the Belvoria API to fetch the page (server + network)</td></tr>'
+'<tr><td><b>HTTP status</b></td><td><b>'+status+'</b></td><td>'+(status>=200&&status<400?'The site answered fine.':'The site answered, but with an error status.')+'</td></tr>'
+'<tr><td><b>Final URL</b></td><td>'+esc(finalUrl||u)+'</td><td>Where the request ended up (after any redirects)</td></tr>'
+'<tr><td><b>DNS (A records)</b></td><td>'+(dnsAnswers&&dnsAnswers.length?dnsAnswers.map(esc).join(', '):('None'+(dnsErr?' — '+esc(dnsErr):'')))+'</td><td>IP address(es) the domain resolves to'+(dnsMs!==null?' (lookup took '+dnsMs+' ms through the API)':'')+'</td></tr></table>'
+'<p style="line-height:1.7"><b>Verdict: '+esc(verdict(latencyMs))+'.</b> Under 100 ms is very fast, 100–300 ms is fast, 300–800 ms is average, over 800 ms is slow. This is HTTP latency measured from the Belvoria API — not ICMP ping, which browsers cannot send.</p>';
document.getElementById('pgOut').innerHTML=html;
say('Done — '+u+' answered in '+latencyMs+' ms ('+verdict(latencyMs).toLowerCase()+').',true);
});
document.getElementById('pgClear').addEventListener('click',function(){
document.getElementById('pgUrl').value='';
['pgLatency','pgStatus','pgDns','pgVerdict'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('pgOut').innerHTML='';
say('',true);
});
})();