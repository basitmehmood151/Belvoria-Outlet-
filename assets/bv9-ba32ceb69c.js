/* Belvoria Batch 6 — Page Authority Checker */
(function(){
function say(m,ok){msg('paMsg',m,ok);}
function rankPoints(rank){
if(rank===null||rank===undefined) return 0;
if(rank<=1) return 25;
if(rank<=1000) return 20;
if(rank<=10000) return 15;
if(rank<=100000) return 10;
if(rank<=1000000) return 5;
return 0;
}
function onPageSignals(html){
var out={title:null,desc:null,words:0};
if(!html) return out;
var tm=html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
if(tm) out.title=tm[1].replace(/<[^>]+>/g,'').trim();
var dm=html.match(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i)
||html.match(/<meta[^>]+content=["']([^"']*)["'][^>]*name=["']description["']/i);
if(dm) out.desc=dm[1].trim();
var body=html.replace(/<script[\s\S]*?<\/script>/gi,' ').replace(/<style[\s\S]*?<\/style>/gi,' ')
.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
out.words=body?body.split(' ').length:0;
return out;
}
document.getElementById('paRun').addEventListener('click',async function(){
var u=document.getElementById('paUrl').value.trim();
if(!u){say('Enter a page URL first.',false);return;}
if(!/^https?:\/\//i.test(u)) u='https://'+u;
var pasted=document.getElementById('paHtml').value;
var domain='';
try{ domain=new URL(u).hostname.replace(/^www\./,''); }catch(e){ say('That URL does not look valid.',false); return; }
say('Measuring public signals for '+u+'...',true);
document.getElementById('paOut').innerHTML='';
['paScore','paHttps','paIndexed','paWords'].forEach(function(id){document.getElementById(id).textContent='—';});
var httpsOk=null, httpsErr=null;
try{
var f=await bvCall('/api/fetch?url='+encodeURIComponent(u));
httpsOk=!!(f&&f.ok&&f.finalStatus&&f.finalStatus<400);
}catch(e){ httpsErr=e.message||'The reachability check could not run.'; }
var trancoRank=null, trancoErr=null;
try{
var tr=await bvTranco(domain);
if(tr&&tr.ranks&&tr.ranks.length) trancoRank=tr.ranks[tr.ranks.length-1].rank;
}catch(e){ trancoErr=e.message||'The Tranco list could not be read.'; }
var indexed=null, idxErr=null;
try{
var ix=await bvCall('/api/indexcheck?url='+encodeURIComponent(u));
indexed=!!(ix&&ix.found);
}catch(e){ idxErr=e.message||'The index check could not run.'; }
var html=pasted||'', htmlNote='';
if(!html){
try{
var r=await bvTimedFetch(u,{mode:'cors'},15000);
if(r.ok){
var ct=(r.headers.get('content-type')||'').toLowerCase();
if(ct.indexOf('text/html')>=0||ct.indexOf('text/plain')>=0) html=await r.text();
else htmlNote='That URL did not return an HTML page.';
}else htmlNote='That URL answered HTTP '+r.status+'.';
}catch(e){
htmlNote='The page HTML could not be read directly (most sites block cross-origin reading) — paste the HTML above to include the on-page signals.';
}
}
var sig=onPageSignals(html);
// A signal whose source could not be read is unmeasured, not zero: with
// fewer than half the signals measured there is no score at all, and a
// score from only some signals is labelled partial, never a clean total.
var httpsMeasured=httpsErr===null, rankMeasured=trancoErr===null,
idxMeasured=idxErr===null, pageMeasured=!!html;
var measuredCount=(httpsMeasured?1:0)+(rankMeasured?1:0)+(idxMeasured?1:0)+(pageMeasured?3:0);
var ptsHttps=httpsOk?15:0, ptsRank=rankPoints(trancoRank), ptsIdx=indexed?25:0,
ptsTitle=sig.title?10:0, ptsDesc=sig.desc?10:0,
ptsWords=sig.words>=1000?15:(sig.words>=500?10:(sig.words>=200?5:0));
var total=ptsHttps+ptsRank+ptsIdx+ptsTitle+ptsDesc+ptsWords;
var mode=measuredCount<3?'none':(measuredCount<6?'partial':'full');
var verdict=total>=70?'Strong — this page has the signals of a trusted, established page.':(total>=40?'Moderate — a real page with room to strengthen its signals.':(total>=20?'Weak — thin signals; new, unindexed, or barely any content.':'Very weak — few measurable authority signals at all.'));
document.getElementById('paScore').textContent=mode==='none'?'Not measured':(mode==='partial'?total+' / 100 (partial)':total+' / 100');
document.getElementById('paHttps').textContent=httpsOk===null?'Unknown':(httpsOk?'Yes':'No');
document.getElementById('paIndexed').textContent=indexed===null?'Unknown':(indexed?'Yes':'No');
document.getElementById('paWords').textContent=sig.words?sig.words.toLocaleString('en-US'):'—';
var row=function(label,value,pts,max,note){
return '<tr><td><b>'+label+'</b></td><td>'+value+'</td><td>'+pts+' / '+max+'</td><td>'+note+'</td></tr>';
};
var verdictLine=mode==='none'
?'The authority of this page could not be measured — only '+measuredCount+' of the 6 public signals could be read, so no score and no Strong/Weak verdict are shown. A score from unmeasured signals would be meaningless.'
:(mode==='partial'?verdict+' (Partial score — only '+measuredCount+' of 6 signals could be measured; the unmeasured signals scored 0, so the true score could be higher.)':verdict);
var html='<p style="line-height:1.7"><b>Verdict:</b> '+esc(verdictLine)+'</p>'
+'<table><tr><th>Signal</th><th>Measured value</th><th>Points</th><th>How it is scored</th></tr>'
+row('HTTPS',httpsOk===null?('Unknown'+(httpsErr?' — '+esc(httpsErr):'')):(httpsOk?'Loads over HTTPS':'Does not load over HTTPS'),httpsMeasured?ptsHttps:'—',15,'15 if the page loads over HTTPS')
+row('Domain Tranco rank',trancoRank===null?(trancoErr?('Not measured — '+esc(trancoErr)):'Not in the top 1 million'):'#'+trancoRank.toLocaleString('en-US'),rankMeasured?ptsRank:'—',25,'#1 = 25, top 1k = 20, top 10k = 15, top 100k = 10, top 1M = 5')
+row('Page in public index',indexed===null?('Unknown'+(idxErr?' — '+esc(idxErr):'')):(indexed?'Yes':'No'),idxMeasured?ptsIdx:'—',25,'25 if the page is in the Common Crawl index')
+row('Title tag',sig.title?esc(sig.title):('Not measured'+(htmlNote?' — '+esc(htmlNote):'')),pageMeasured?ptsTitle:'—',10,'10 if a title tag was found')
+row('Meta description',sig.desc?esc(sig.desc.slice(0,80))+(sig.desc.length>80?'…':''):('Not measured'+(htmlNote?' — '+esc(htmlNote):'')),pageMeasured?ptsDesc:'—',10,'10 if a meta description was found')
+row('Content length',sig.words?sig.words.toLocaleString('en-US')+' words':('Not measured'+(htmlNote?' — '+esc(htmlNote):'')),pageMeasured?ptsWords:'—',15,'15 for 1000+ words, 10 for 500+, 5 for 200+')
+'<tr><td><b>Total — Belvoria page score</b></td><td><b>'+(mode==='none'?'Could not be measured':(mode==='partial'?total+' / 100 (partial)':total+' / 100'))+'</b></td><td><b>'+(mode==='none'?'—':total+' / 100')+'</b></td><td>'+(mode==='none'?'Most signals were not measured, so no total is shown.':'Sum of the six signals above')+'</td></tr></table>'
+'<p style="line-height:1.7">This is <b>Belvoria\u2019s own estimate</b> for a single URL. It is NOT Moz Page Authority — that is built from private crawl data (their own link index) that no free tool can reproduce. Use this score to compare pages roughly, not as an official metric.</p>';
document.getElementById('paOut').innerHTML=html;
if(mode==='none') say('The authority of this page could not be measured — most of the public signals could not be read.',false);
else if(mode==='partial') say('Done — '+u+' scores '+total+' / 100 (partial — '+measuredCount+' of 6 signals measured) by Belvoria\u2019s estimate.',true);
else say('Done — '+u+' scores '+total+' / 100 by Belvoria\u2019s estimate.',true);
});
document.getElementById('paClear').addEventListener('click',function(){
document.getElementById('paUrl').value='';
document.getElementById('paHtml').value='';
['paScore','paHttps','paIndexed','paWords'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('paOut').innerHTML='';
say('',true);
});
})();