/* Belvoria Batch 5 — Page Speed Test */
(function(){
function say(m,ok){msg('psMsg',m,ok);}
function scoreColor(s){
return s>=90?'#15803d':(s>=50?'#b45309':'#dc2626');
}
document.getElementById('psRun').addEventListener('click',async function(){
var u=document.getElementById('psUrl').value.trim();
if(!u){say('Enter a website URL first.',false);return;}
if(!/^https?:\/\//i.test(u)) u='https://'+u;
say('Running the PageSpeed audit — this usually takes 10 to 30 seconds...',true);
document.getElementById('psOut').innerHTML='';
try{
var d=await bvCall('/api/pagespeed?url='+encodeURIComponent(u));
var lr=d.lighthouseResult;
if(!lr||!lr.categories||!lr.categories.performance) throw new Error('PageSpeed returned no performance result for that URL.');
var score=Math.round(lr.categories.performance.score*100);
var a=lr.audits||{};
function dv(k){return a[k]&&a[k].displayValue?a[k].displayValue:'—';}
document.getElementById('psScore').innerHTML='<span style="color:'+scoreColor(score)+'">'+score+'</span>';
document.getElementById('psLcp').textContent=dv('largest-contentful-paint');
document.getElementById('psCls').textContent=dv('cumulative-layout-shift');
document.getElementById('psTbt').textContent=dv('total-blocking-time');
var opps=Object.keys(a).map(function(k){return a[k];}).filter(function(x){
return x.details&&x.details.type==='opportunity';
}).sort(function(x,y){return (y.details.overallSavingsMs||0)-(x.details.overallSavingsMs||0);}).slice(0,5);
var rows=opps.map(function(o){
return '<tr><td><b>'+esc(o.title)+'</b></td><td>'+esc(o.displayValue||'')+'</td></tr>';
}).join('');
var verdict=score>=90?'Fast — this page passes Google\u2019s performance bar.':(score>=50?'Needs work — the fixes below save the most time.':'Slow — visitors on mobile will feel this. Start with the first fix below.');
document.getElementById('psOut').innerHTML='<p style="line-height:1.7"><b>Verdict:</b> '+esc(verdict)+'</p>'
+'<table><tr><th colspan="2">More metrics</th></tr>'
+'<tr><td><b>First Contentful Paint</b></td><td>'+esc(dv('first-contentful-paint'))+'</td></tr>'
+'<tr><td><b>Speed Index</b></td><td>'+esc(dv('speed-index'))+'</td></tr>'
+'<tr><td><b>Final URL tested</b></td><td>'+esc(lr.finalUrl||u)+'</td></tr></table>'
+(rows?'<table><tr><th colspan="2">Top fixes (biggest time savings first)</th></tr>'+rows+'</table>'
:'<p style="line-height:1.7">No big opportunities were found — the page is already well tuned.</p>');
say('Done — performance score '+score+' out of 100.',true);
}catch(e){
var m=e.message||'The speed check failed.';
['psScore','psLcp','psCls','psTbt'].forEach(function(id){document.getElementById(id).textContent='—';});
if(/429|quota|rate limit|RATE_LIMIT/i.test(m)){
document.getElementById('psOut').innerHTML='<p style="line-height:1.7"><b>Google\u2019s free PageSpeed quota is used up right now.</b> No PageSpeed API key is set on the Belvoria API, so the shared no-key quota is exhausted and Google answers 429. The score cannot be measured at the moment — it is not a problem with your website. Try again later, or ask the site owner to add a free PageSpeed API key (25,000 checks a day, free from Google Cloud).</p>';
say('The speed check could not run — Google\u2019s free quota is used up (HTTP 429). No score was invented.',false);
}else{
document.getElementById('psOut').innerHTML='<p style="line-height:1.7">The speed check failed: '+esc(m)+'</p>';
say('The speed check failed: '+m,false);
}
}
});
document.getElementById('psClear').addEventListener('click',function(){
document.getElementById('psUrl').value='';
['psScore','psLcp','psCls','psTbt'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('psOut').innerHTML='';say('',true);
});
})();