/* Belvoria Batch 8 shared helpers — Worker calls, Tranco/RDAP lookups,
the transparent Belvoria domain-score formula (same as Batch 6's
Domain Authority Checker — age 30, Tranco 30, HTTPS 10, index 20,
registrar 10), direct HTML fetch, Common Crawl + Wayback helpers,
and a file-size formatter. */
var BV_WORKER='https://belvoria-api.belvoria.workers.dev';
async function bvTimedFetch(url,opts,ms){
var c=new AbortController();
var t=setTimeout(function(){c.abort();},ms||20000);
try{return await fetch(url,Object.assign({},opts||{},{signal:c.signal}));}
finally{clearTimeout(t);}
}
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
async function bvTranco(domain){
var r=await bvTimedFetch('https://tranco-list.eu/api/ranks/domain/'+encodeURIComponent(domain),null,15000);
if(!r.ok) throw new Error('The Tranco list answered HTTP '+r.status+'.');
return await r.json();
}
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
/* RDAP lookup for an IP address — returns the range owner name. */
async function bvIpRdap(ip){
var r=await bvTimedFetch('https://rdap.org/ip/'+encodeURIComponent(ip),null,15000);
if(!r.ok) throw new Error('RDAP answered HTTP '+r.status+' for that IP.');
var d=await r.json();
return {name:d.name||null, handle:d.handle||null, country:(d.country||null)};
}
function bvCleanDomain(v){
v=(v||'').trim().toLowerCase();
v=v.replace(/^([a-z]+):\/\//,'').replace(/^www\./,'').split('/')[0].split('?')[0].split('#')[0].replace(/\.$/,'');
return v;
}
function bvValidDomain(v){
return /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/.test(v);
}
/* Read a page's HTML directly from the browser (works only when the site
allows cross-origin reads). Throws with a plain message otherwise. */
async function bvFetchText(url,ms){
var r=await bvTimedFetch(url,{mode:'cors'},ms||15000);
if(!r.ok) throw new Error('That URL answered HTTP '+r.status+'.');
var ct=(r.headers.get('content-type')||'').toLowerCase();
if(ct.indexOf('text/html')<0&&ct.indexOf('text/plain')<0) throw new Error('That URL did not return an HTML page.');
return await r.text();
}
function fmtSize(n){
if(n===null||n===undefined||isNaN(n)) return '—';
if(n<1024) return n+' B';
if(n<1048576) return (n/1024).toFixed(1)+' KB';
if(n<1073741824) return (n/1048576).toFixed(1)+' MB';
return (n/1073741824).toFixed(2)+' GB';
}
/* --- Belvoria domain score — the SAME transparent formula as Batch 6's
Domain Authority Checker: age up to 30 (3/yr), Tranco up to 30
(#1=30, top 1k=25, top 10k=20, top 100k=15, top 1M=10), HTTPS 10,
homepage in the Common Crawl index 20, registrar known 10.
NOTE: the Worker's /api/indexcheck answers with the field "found",
not "indexed" — Batch 6 reads "indexed" (a bug, flagged to the parent)
and would always see "No". This function reads "found". */
function bvAgePoints(years){
if(years===null||years===undefined) return 0;
return Math.min(30,Math.round(years*3));
}
function bvRankPoints(rank){
if(rank===null||rank===undefined) return 0;
if(rank<=1) return 30;
if(rank<=1000) return 25;
if(rank<=10000) return 20;
if(rank<=100000) return 15;
if(rank<=1000000) return 10;
return 0;
}
function bvScoreVerdict(total){
if(total>=70) return 'Strong — this domain has age, traffic and a solid public footprint.';
if(total>=40) return 'Moderate — established, with room to grow its public footprint.';
if(total>=20) return 'Weak — young or little public footprint yet.';
return 'Very weak — new, unranked, or barely visible in public indexes.';
}
async function bvDomainScore(d){
var ageYears=null, regDate=null, registrar=null, rdapErr=null;
try{
var rd=await bvRdap(d);
regDate=rd.registered; registrar=rd.registrar;
if(rd.registered) ageYears=(Date.now()-new Date(rd.registered).getTime())/(365.25*24*3600*1000);
}catch(e){ rdapErr=e.message||'RDAP could not be read.'; }
var trancoRank=null, trancoErr=null;
try{
var tr=await bvTranco(d);
if(tr&&tr.ranks&&tr.ranks.length) trancoRank=tr.ranks[tr.ranks.length-1].rank;
}catch(e){ trancoErr=e.message||'The Tranco list could not be read.'; }
var httpsOk=null, httpsErr=null;
try{
var f=await bvCall('/api/fetch?url='+encodeURIComponent('https://'+d+'/'));
httpsOk=!!(f&&f.ok&&f.finalStatus&&f.finalStatus<400);
}catch(e){ httpsErr=e.message||'The HTTPS check could not run.'; }
var indexed=null, idxErr=null;
try{
var ix=await bvCall('/api/indexcheck?url='+encodeURIComponent('https://'+d+'/'));
indexed=!!(ix&&ix.found);
}catch(e){ idxErr=e.message||'The index check could not run.'; }
var ptsAge=bvAgePoints(ageYears), ptsRank=bvRankPoints(trancoRank),
ptsHttps=httpsOk?10:0, ptsIdx=indexed?20:0, ptsReg=registrar?10:0;
var total=ptsAge+ptsRank+ptsHttps+ptsIdx+ptsReg;
var notes=[];
if(ageYears===null) notes.push('Domain age could not be measured ('+rdapErr+').');
else notes.push('Registered '+(regDate?regDate.slice(0,10):'on an unknown date')+' ('+(ageYears<1?Math.round(ageYears*12)+' months':ageYears.toFixed(1)+' years')+').');
if(trancoRank===null) notes.push('No Tranco rank in the top 1 million'+(trancoErr?' ('+trancoErr+')':'')+'.');
else notes.push('Tranco rank #'+trancoRank.toLocaleString('en-US')+'.');
if(httpsOk===null) notes.push('HTTPS could not be checked'+(httpsErr?' ('+httpsErr+')':'')+'.');
else notes.push(httpsOk?'Loads over HTTPS.':'Does not load over HTTPS.');
if(indexed===null) notes.push('Index presence could not be checked'+(idxErr?' ('+idxErr+')':'')+'.');
else notes.push(indexed?'Homepage is in the Common Crawl index.':'Homepage was not found in the Common Crawl index sample.');
if(!registrar) notes.push('No registrar named by RDAP'+(rdapErr?' ('+rdapErr+')':'')+'.');
else notes.push('Registrar: '+registrar+'.');
return {score:total, verdict:bvScoreVerdict(total),
parts:{agePts:ageYears===null?null:ptsAge, rankPts:trancoRank===null?null:ptsRank,
httpsPts:httpsOk===null?null:ptsHttps, indexed:indexed,
regPts:registrar?10:(rdapErr?null:0)},
notes:notes};
}
/* --- Common Crawl + Wayback helpers --- */
async function bvCcLatest(){
var r=await bvTimedFetch('https://index.commoncrawl.org/collinfo.json',null,15000);
if(!r.ok) throw new Error('The Common Crawl index list answered HTTP '+r.status+'.');
var list=await r.json();
if(!list||!list.length) throw new Error('The Common Crawl index list came back empty.');
return list[0].id;
}
async function bvCcDomainSample(domain){
var idx=await bvCcLatest();
var r=await bvTimedFetch('https://index.commoncrawl.org/'+idx+'-index?url='+encodeURIComponent(domain)+'/*&output=json',null,20000);
if(!r.ok) throw new Error('The Common Crawl index answered HTTP '+r.status+'.');
var text=await r.text();
var lines=text.split('\n').filter(function(l){return l.trim().length>0;});
var latest=null;
lines.forEach(function(l){
try{var rec=JSON.parse(l); if(rec.timestamp&&(!latest||rec.timestamp>latest)) latest=rec.timestamp;}catch(e){}
});
return {count:lines.length, latest:latest, index:idx};
}
async function bvWaybackClosest(url){
var r=await bvTimedFetch('https://archive.org/wayback/available?url='+encodeURIComponent(url),null,15000);
if(!r.ok) throw new Error('The Wayback Machine answered HTTP '+r.status+'.');
var d=await r.json();
if(d&&d.archived_snapshots&&d.archived_snapshots.closest) return d.archived_snapshots.closest;
return null;
}