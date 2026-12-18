/* Belvoria Batch 6 — Domain Authority Checker */
(function(){
function say(m,ok){msg('daMsg',m,ok);}
function agePoints(years){
if(years===null) return 0;
return Math.min(30,Math.round(years*3));
}
function rankPoints(rank){
if(rank===null||rank===undefined) return 0;
if(rank<=1) return 30;
if(rank<=1000) return 25;
if(rank<=10000) return 20;
if(rank<=100000) return 15;
if(rank<=1000000) return 10;
return 0;
}
document.getElementById('daRun').addEventListener('click',async function(){
var d=bvCleanDomain(document.getElementById('daDomain').value);
if(!d||!bvValidDomain(d)){say('Enter a valid domain, for example example.com.',false);return;}
say('Measuring public signals for '+d+' — RDAP, Tranco, HTTPS and the public index...',true);
document.getElementById('daOut').innerHTML='';
['daScore','daAge','daRank','daHttps'].forEach(function(id){document.getElementById(id).textContent='—';});
var ageYears=null, regDate=null, registrar=null, rdapErr=null;
try{
var rd=await bvRdap(d);
regDate=rd.registered; registrar=rd.registrar;
if(rd.registered){
var ms=Date.now()-new Date(rd.registered).getTime();
ageYears=ms/(365.25*24*3600*1000);
}
}catch(e){ rdapErr=e.message||'RDAP could not be read.'; }
var trancoRank=null, trancoErr=null;
try{
var tr=await bvTranco(d);
if(tr&&tr.ranks&&tr.ranks.length) trancoRank=tr.ranks[tr.ranks.length-1].rank;
else trancoRank=null;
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
// A signal whose source could not be read is unmeasured, not zero: with
// fewer than half the signals measured there is no score at all, and a
// score from only some signals is labelled partial, never a clean total.
var ageMeasured=rdapErr===null, rankMeasured=trancoErr===null,
httpsMeasured=httpsErr===null, idxMeasured=idxErr===null,
regMeasured=rdapErr===null;
var measuredCount=(ageMeasured?1:0)+(rankMeasured?1:0)+(httpsMeasured?1:0)+(idxMeasured?1:0)+(regMeasured?1:0);
var ptsAge=agePoints(ageYears), ptsRank=rankPoints(trancoRank),
ptsHttps=httpsOk?10:0, ptsIdx=indexed?20:0, ptsReg=registrar?10:0;
var total=ptsAge+ptsRank+ptsHttps+ptsIdx+ptsReg;
var mode=measuredCount<3?'none':(measuredCount<5?'partial':'full');
var verdict=total>=70?'Strong — this domain has age, traffic and a solid public footprint.':(total>=40?'Moderate — established, with room to grow its public footprint.':(total>=20?'Weak — young or little public footprint yet.':'Very weak — new, unranked, or barely visible in public indexes.'));
document.getElementById('daScore').textContent=mode==='none'?'Not measured':(mode==='partial'?total+' / 100 (partial)':total+' / 100');
document.getElementById('daAge').textContent=ageYears===null?'Unknown':(ageYears<1?Math.round(ageYears*12)+' months':ageYears.toFixed(1)+' years');
document.getElementById('daRank').textContent=trancoRank===null?(trancoErr?'Not measured':'Not in top 1M'):'#'+trancoRank.toLocaleString('en-US');
document.getElementById('daHttps').textContent=httpsOk===null?'Unknown':(httpsOk?'Yes':'No');
var row=function(label,value,pts,max,note){
return '<tr><td><b>'+label+'</b></td><td>'+value+'</td><td>'+pts+' / '+max+'</td><td>'+note+'</td></tr>';
};
var verdictLine=mode==='none'
?'The authority of '+d+' could not be measured — only '+measuredCount+' of the 5 public signals could be read, so no score and no Strong/Weak verdict are shown. A score from unmeasured signals would be meaningless.'
:(mode==='partial'?verdict+' (Partial score — only '+measuredCount+' of 5 signals could be measured; the unmeasured signals scored 0, so the true score could be higher.)':verdict);
var html='<p style="line-height:1.7"><b>Verdict:</b> '+esc(verdictLine)+'</p>'
+'<table><tr><th>Signal</th><th>Measured value</th><th>Points</th><th>How it is scored</th></tr>'
+row('Domain age',ageYears===null?('Unknown — '+esc(rdapErr||'')):(regDate?('Registered '+esc(regDate.slice(0,10))+' ('+ageYears.toFixed(1)+' years)'):'Unknown'),ageMeasured?ptsAge:'—',30,'3 points per year, capped at 30')
+row('Tranco rank',trancoRank===null?(trancoErr?('Not measured — '+esc(trancoErr)):'Not in the top 1 million'):'#'+trancoRank.toLocaleString('en-US'),rankMeasured?ptsRank:'—',30,'#1 = 30, top 1k = 25, top 10k = 20, top 100k = 15, top 1M = 10')
+row('HTTPS',httpsOk===null?('Unknown'+(httpsErr?' — '+esc(httpsErr):'')):(httpsOk?'Loads over HTTPS':'Does not load over HTTPS'),httpsMeasured?ptsHttps:'—',10,'10 if the homepage loads over HTTPS')
+row('Homepage in public index',indexed===null?('Unknown'+(idxErr?' — '+esc(idxErr):'')):(indexed?'Yes':'No'),idxMeasured?ptsIdx:'—',20,'20 if the homepage is in the Common Crawl index')
+row('Registrar known',registrar?esc(registrar):('Unknown'+(rdapErr?' — '+esc(rdapErr):'')),regMeasured?ptsReg:'—',10,'10 if RDAP names a registrar')
+'<tr><td><b>Total — Belvoria authority score</b></td><td><b>'+(mode==='none'?'Could not be measured':(mode==='partial'?total+' / 100 (partial)':total+' / 100'))+'</b></td><td><b>'+(mode==='none'?'—':total+' / 100')+'</b></td><td>'+(mode==='none'?'Most signals were not measured, so no total is shown.':'Sum of the five signals above')+'</td></tr></table>'
+'<p style="line-height:1.7">This is <b>Belvoria\u2019s own estimate</b> from public signals. It is NOT Moz Domain Authority or Ahrefs Domain Rating — those are built from private crawl data (their own link indexes) that no free tool can reproduce. Use this score to compare domains roughly, not as an official metric.</p>';
document.getElementById('daOut').innerHTML=html;
if(mode==='none') say('The authority of '+d+' could not be measured — most of the public signals could not be read.',false);
else if(mode==='partial') say('Done — '+d+' scores '+total+' / 100 (partial — '+measuredCount+' of 5 signals measured) by Belvoria\u2019s estimate.',true);
else say('Done — '+d+' scores '+total+' / 100 by Belvoria\u2019s estimate.',true);
});
document.getElementById('daClear').addEventListener('click',function(){
document.getElementById('daDomain').value='';
['daScore','daAge','daRank','daHttps'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('daOut').innerHTML='';
say('',true);
});
})();