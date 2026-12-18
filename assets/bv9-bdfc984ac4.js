/* Belvoria Batch 8 — Index Pages Checker */
(function(){
function say(m,ok){msg('ipMsg',m,ok);}
document.getElementById('ipRun').addEventListener('click',async function(){
var raw=document.getElementById('ipDomain').value.trim();
if(!raw){say('Enter a domain first.',false);return;}
var d=bvCleanDomain(raw);
if(!d||!bvValidDomain(d)){say('Enter a valid domain, for example example.com.',false);return;}
document.getElementById('ipOut').innerHTML='';
['ipCc','ipSearch','ipHome','ipVerdict'].forEach(function(id){document.getElementById(id).textContent='—';});
say('Checking '+d+' — Common Crawl sample and search estimate...',true);
var ccCount=null, ccErr=null, ccLatest=null;
try{
var cc=await bvCcDomainSample(d);
ccCount=cc.count;
ccLatest=cc.latest;
}catch(e){ ccErr=e.message||'The Common Crawl lookup could not run.'; }
var homeIndexed=null, homeErr=null;
try{
var ix=await bvCall('/api/indexcheck?url='+encodeURIComponent('https://'+d+'/'));
homeIndexed=!!(ix&&ix.found);
}catch(e){ homeErr=e.message||'The index check could not run.'; }
var searchTotal=null, searchErr=null;
try{
var s=await bvCall('/api/search?q='+encodeURIComponent('site:'+d));
if(s&&typeof s.totalResults==='number') searchTotal=s.totalResults;
else if(s&&s.error) searchErr=s.error;
}catch(e){ searchErr=e.message||'The search lookup could not run.'; }
document.getElementById('ipCc').textContent=ccCount===null?'Unknown':ccCount.toLocaleString('en-US');
document.getElementById('ipSearch').textContent=searchTotal===null?'Unavailable':searchTotal.toLocaleString('en-US');
document.getElementById('ipHome').textContent=homeIndexed===null?'Unknown':(homeIndexed?'Yes':'No');
var verdict='Unknown';
if(ccCount!==null){
if(ccCount===0) verdict='Nothing in the sample';
else if(ccCount<10) verdict='A few pages in the sample';
else if(ccCount<100) verdict='Dozens of pages in the sample';
else if(ccCount<1000) verdict='Hundreds of pages in the sample';
else verdict='Thousands of pages in the sample';
}
document.getElementById('ipVerdict').textContent=verdict;
var rows=[];
var row=function(k,v){rows.push('<tr><td><b>'+k+'</b></td><td>'+v+'</td></tr>');};
row('Domain',esc(d));
row('Common Crawl sample',ccCount===null?('Not measured — '+esc(ccErr||'the lookup failed')):('<b>'+ccCount.toLocaleString('en-US')+' page'+(ccCount===1?'':'s')+'</b> in the latest Common Crawl index sample'+(ccLatest?' (latest crawl: '+esc(ccLatest)+')':'')));
row('Homepage in Common Crawl',homeIndexed===null?('Not measured — '+esc(homeErr||'the check failed')):(homeIndexed?'Yes — the homepage was found':'No — the homepage was not found in the sample'));
row('Search estimate (site:)',searchTotal===null?('Unavailable — '+esc(searchErr||'the search service is not set up yet')):('<b>About '+searchTotal.toLocaleString('en-US')+' results</b> for site:'+esc(d)));
var html='<table><tr><th>Detail</th><th>Value</th></tr>'+rows.join('')+'</table>'
+'<p style="line-height:1.7"><b>Verdict: '+esc(verdict)+'.</b> This is a Common Crawl sample, not Google&apos;s index count — Google does not publish that number, and no free tool can read it. A small sample count does not mean Google has indexed few pages: Common Crawl only samples the web, and it crawls popular sites far more than small ones. '
+(searchTotal===null?'The search estimate is unavailable because the search service is not set up yet — it is shown as unavailable, never invented.':'The search estimate is a rough figure from the search API, not an exact count.')
+' The honest way to know your own Google index count is Google Search Console → Indexing → Pages.</p>';
document.getElementById('ipOut').innerHTML=html;
say('Done — '+d+': '+verdict.toLowerCase()+'.',true);
});
document.getElementById('ipClear').addEventListener('click',function(){
document.getElementById('ipDomain').value='';
['ipCc','ipSearch','ipHome','ipVerdict'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('ipOut').innerHTML='';
say('',true);
});
})();