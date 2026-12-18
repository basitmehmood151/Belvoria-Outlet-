/* Belvoria Batch 8 — Domain Hosting Checker */
(function(){
function say(m,ok){msg('dhMsg',m,ok);}
document.getElementById('dhRun').addEventListener('click',async function(){
var raw=document.getElementById('dhDomain').value.trim();
if(!raw){say('Enter a domain first.',false);return;}
var d=bvCleanDomain(raw);
if(!d||!bvValidDomain(d)){say('Enter a valid domain, for example example.com.',false);return;}
document.getElementById('dhOut').innerHTML='';
['dhIp','dhProvider','dhLoc','dhNs'].forEach(function(id){document.getElementById(id).textContent='—';});
say('Checking '+d+' — DNS, IP owner and nameservers...',true);
var aRecs=null, nsRecs=null, dnsErr=null;
try{
var dn=await bvCall('/api/dns?name='+encodeURIComponent(d)+'&type=A');
aRecs=(dn&&dn.Answer)?dn.Answer.filter(function(a){return a.type===1;}).map(function(a){return a.data;}):[];
}catch(e){ dnsErr=e.message||'The DNS lookup could not run.'; }
try{
var ns=await bvCall('/api/dns?name='+encodeURIComponent(d)+'&type=NS');
nsRecs=(ns&&ns.Answer)?ns.Answer.filter(function(a){return a.type===2;}).map(function(a){return a.data;}):[];
}catch(e){ /* nameservers are optional */ }
if(!aRecs||!aRecs.length){
document.getElementById('dhOut').innerHTML='<p style="line-height:1.7"><b>No hosting could be found.</b> '+esc(dnsErr||'The domain has no A records, so there is no IP address — and no host — to report.')+' Check the spelling, or use the Domain Age Checker to see whether the domain exists at all.</p>';
say('No hosting found: the domain has no A records.',false);
return;
}
var ip=aRecs[0];
document.getElementById('dhIp').textContent=ip+(aRecs.length>1?' (+'+(aRecs.length-1)+' more)':'');
document.getElementById('dhNs').textContent=nsRecs&&nsRecs.length?nsRecs.length+' found':'—';
// geoip for ISP/org + location
var geo=null, geoErr=null;
try{ geo=await bvCall('/api/geoip?ip='+encodeURIComponent(ip)); }
catch(e){ geoErr=e.message||'The IP lookup could not run.'; }
// RDAP for the IP range owner
var rdapName=null, rdapErr=null;
try{
var rd=await bvIpRdap(ip);
if(rd&&rd.name) rdapName=rd.name;
}catch(e){ rdapErr=e.message||'The RDAP lookup could not run.'; }
var provider='Unknown';
var providerEvidence=[];
if(geo&&geo.org){ provider=geo.org; providerEvidence.push('IP database (ip-api) reports the organisation as "'+geo.org+'"'); }
if(geo&&geo.isp&&geo.isp!==geo.org){ providerEvidence.push('ISP reported as "'+geo.isp+'"'); }
if(rdapName){ providerEvidence.push('RDAP names the IP range owner "'+rdapName+'"'); if(provider==='Unknown') provider=rdapName; }
if(provider==='Unknown'&&rdapName) provider=rdapName;
document.getElementById('dhProvider').textContent=provider;
var loc='Unknown';
if(geo&&geo.city) loc=[geo.city,geo.regionName,geo.country].filter(function(s){return s;}).join(', ');
document.getElementById('dhLoc').textContent=loc;
var rows=[];
var row=function(k,v){rows.push('<tr><td><b>'+k+'</b></td><td>'+v+'</td></tr>');};
row('Domain',esc(d));
row('IP address',aRecs.map(esc).join(', '));
row('Hosting provider','<b>'+esc(provider)+'</b>'+(provider==='Unknown'?' (could not be determined from the data)':''));
row('Server location',esc(loc));
row('Nameservers',nsRecs&&nsRecs.length?nsRecs.map(esc).join(', '):'Not found');
row('IP range owner (RDAP)',rdapName?esc(rdapName):('Not found'+(rdapErr?' — '+esc(rdapErr):'')));
row('ISP (IP database)',geo&&geo.isp?esc(geo.isp):('Not found'+(geoErr?' — '+esc(geoErr):'')));
var html='<table><tr><th>Detail</th><th>Value</th></tr>'+rows.join('')+'</table>';
if(providerEvidence.length){
html+='<p style="line-height:1.7"><b>How the provider was identified:</b> '+providerEvidence.map(esc).join('; ')+'. ';
}else{
html+='<p style="line-height:1.7"><b>The provider could not be determined</b> from the available data — the IP database and RDAP returned nothing usable. The raw records above are shown so you can check them yourself. ';
}
html+='Note: a site behind a CDN or proxy (for example Cloudflare) shows the CDN&apos;s address, not the real host — in that case the provider shown is the CDN, and the real host is hidden by design.</p>';
document.getElementById('dhOut').innerHTML=html;
say('Done — '+d+' is hosted by '+provider+(loc!=='Unknown'?' ('+loc+')':'')+'.',true);
});
document.getElementById('dhClear').addEventListener('click',function(){
document.getElementById('dhDomain').value='';
['dhIp','dhProvider','dhLoc','dhNs'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('dhOut').innerHTML='';
say('',true);
});
})();