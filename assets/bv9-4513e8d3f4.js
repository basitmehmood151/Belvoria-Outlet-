/* Belvoria Batch 8 — Is It Down */
(function(){
function say(m,ok){msg('idMsg',m,ok);}
document.getElementById('idRun').addEventListener('click',async function(){
var raw=document.getElementById('idUrl').value.trim();
if(!raw){say('Enter a website address first.',false);return;}
var u=raw;
if(!/^https?:\/\//i.test(u)) u='https://'+u;
var host='';
try{host=new URL(u).hostname;}catch(e){say('That address does not look like a valid URL.',false);return;}
var d=bvCleanDomain(host);
if(!d||!bvValidDomain(d)){say('Enter a valid domain, for example example.com.',false);return;}
document.getElementById('idOut').innerHTML='';
['idVerdict','idStatus','idTime','idDns'].forEach(function(id){document.getElementById(id).textContent='—';});
say('Checking '+u+' from the Belvoria API...',true);
var f=null, fetchErr=null;
try{ f=await bvCall('/api/fetch?url='+encodeURIComponent(u)); }
catch(e){ fetchErr=e.message||'The check could not run.'; }
var dnsAnswers=null, dnsErr=null;
try{
var dn=await bvCall('/api/dns?name='+encodeURIComponent(d)+'&type=A');
dnsAnswers=(dn&&dn.Answer)?dn.Answer.filter(function(a){return a.type===1;}).map(function(a){return a.data;}):[];
}catch(e){ dnsErr=e.message||'The DNS lookup could not run.'; }
document.getElementById('idDns').textContent=dnsAnswers&&dnsAnswers.length?(dnsAnswers.length+' found'):(dnsErr?'Failed':'None');
if(!f){
document.getElementById('idVerdict').textContent='Down';
document.getElementById('idStatus').textContent='No answer';
document.getElementById('idTime').textContent='—';
var why=dnsAnswers&&dnsAnswers.length
?'DNS still resolves ('+dnsAnswers.map(esc).join(', ')+'), so the domain exists — the web server itself did not answer. The site is very likely down for everyone.'
:'DNS did not return an address either, so the domain itself may not exist or its DNS may be broken.';
document.getElementById('idOut').innerHTML='<table><tr><th>Check</th><th>Result</th></tr>'
+'<tr><td><b>Verdict</b></td><td><b>Down — the site did not answer</b></td></tr>'
+'<tr><td><b>Error</b></td><td>'+esc(fetchErr||'The request could not run.')+'</td></tr>'
+'<tr><td><b>DNS (A records)</b></td><td>'+(dnsAnswers&&dnsAnswers.length?dnsAnswers.map(esc).join(', '):('None'+(dnsErr?' — '+esc(dnsErr):'')))+'</td></tr></table>'
+'<p style="line-height:1.7">'+why+' If the site loads for you but not here, your route to it may be the problem — try again in a few minutes.</p>';
say('Down — the site did not answer.',false);
return;
}
var up=f.ok&&f.finalStatus&&f.finalStatus<400;
var status=f.finalStatus;
document.getElementById('idVerdict').textContent=up?'Up':'Down';
document.getElementById('idStatus').textContent='HTTP '+status;
document.getElementById('idTime').textContent=(f.ms!=null?f.ms+' ms':'—');
var html='<table><tr><th>Check</th><th>Result</th></tr>'
+'<tr><td><b>Verdict</b></td><td><b>'+(up?'Up — the site is working':'Down — the site answered with an error')+'</b></td></tr>'
+'<tr><td><b>HTTP status</b></td><td>HTTP '+status+'</td></tr>'
+'<tr><td><b>Response time</b></td><td>'+(f.ms!=null?f.ms+' ms':'Not measured')+'</td></tr>'
+'<tr><td><b>Final URL</b></td><td>'+esc(f.finalUrl||u)+'</td></tr>'
+'<tr><td><b>DNS (A records)</b></td><td>'+(dnsAnswers&&dnsAnswers.length?dnsAnswers.map(esc).join(', '):'None')+'</td></tr></table>';
if(up){
html+='<p style="line-height:1.7"><b>The site is up for everyone.</b> It answered HTTP '+status+' in '+(f.ms!=null?f.ms+' ms':'a moment')+'. If it still does not load for you, the problem is on your side: try a different network, clear your DNS cache, or check whether your ISP is blocking it.</p>';
say('Up — the site answered HTTP '+status+'.',true);
}else{
html+='<p style="line-height:1.7"><b>The site answered, but with an error (HTTP '+status+').</b> The server is reachable, but the page itself is failing — that usually means a broken site, not a broken network. If it is your site, check the server logs for the '+status+' error.</p>';
say('Down — the site answered HTTP '+status+', which is an error.',false);
}
document.getElementById('idOut').innerHTML=html;
});
document.getElementById('idClear').addEventListener('click',function(){
document.getElementById('idUrl').value='';
['idVerdict','idStatus','idTime','idDns'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('idOut').innerHTML='';
say('',true);
});
})();