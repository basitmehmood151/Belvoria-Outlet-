/* Belvoria Batch 6 — Keyword Difficulty Checker */
(function(){
function say(m,ok){msg('kdMsg',m,ok);}
document.getElementById('kdRun').addEventListener('click',async function(){
var kw=document.getElementById('kdKw').value.trim();
if(!kw){say('Enter a keyword first.',false);return;}
say('Measuring competition for "'+kw+'" — search results and suggestions...',true);
document.getElementById('kdOut').innerHTML='';
['kdScore','kdResults','kdSugg','kdLevel'].forEach(function(id){document.getElementById(id).textContent='—';});
var totalResults=null, resErr=null, suggCount=0, suggErr=null, suggList=[];
try{
var s=await bvCall('/api/search?q='+encodeURIComponent(kw)+'&num=1');
if(s&&s.searchInformation&&s.searchInformation.totalResults!==undefined){
totalResults=Number(s.searchInformation.totalResults);
}else{
resErr='The search returned no result count.';
}
}catch(e){ resErr=e.message||'The web search could not be run.'; }
try{
var k=await bvCall('/api/keywords?q='+encodeURIComponent(kw));
if(k&&k.suggestions){ suggList=k.suggestions; suggCount=suggList.length; }
else if(k&&k.keywords){ suggList=k.keywords; suggCount=suggList.length; }
else suggErr='The keyword service returned no suggestions.';
}catch(e){ suggErr=e.message||'The keyword suggestions could not be read.'; }
var resMeasured=totalResults!==null&&isFinite(totalResults);
var suggMeasured=!suggErr;
var resPts=0, resNote='';
if(resMeasured&&totalResults>0){
var lg=Math.log10(totalResults);
resPts=Math.max(0,Math.min(60,Math.round((lg-5)*15)));
resNote=totalResults.toLocaleString('en-US')+' results (log10 = '+lg.toFixed(1)+')';
}else if(resMeasured){
resNote='0 results';
}else{
resNote='Not measured'+(resErr?' — '+resErr:'');
}
var suggPts=suggMeasured?Math.min(40,suggCount*4):0;
var suggNote=suggMeasured?(suggCount+' suggestions'):('Not measured'+(suggErr?' — '+suggErr:''));
// An unmeasured input scores nothing and must never look like a measured
// 0: with no measured input there is no score and no verdict at all, and
// with only one input measured the result is labelled partial, never a
// total difficulty score out of 100.
var mode=(resMeasured&&suggMeasured)?'full':((resMeasured||suggMeasured)?'partial':'none');
var total=resPts+suggPts;
var level=mode==='full'?(total<30?'Easy':(total<55?'Medium':(total<75?'Hard':'Very hard'))):'—';
if(mode==='none'){
document.getElementById('kdScore').textContent='Not measured';
document.getElementById('kdResults').textContent='Not measured';
document.getElementById('kdSugg').textContent='Not measured';
document.getElementById('kdLevel').textContent='Not measured';
}else if(mode==='partial'){
var partPts=resMeasured?resPts:suggPts, partMax=resMeasured?60:40,
partFrom=resMeasured?'search results':'suggestions';
document.getElementById('kdScore').textContent=partPts+' / '+partMax+' (partial)';
document.getElementById('kdResults').textContent=resMeasured?totalResults.toLocaleString('en-US'):'Not measured';
document.getElementById('kdSugg').textContent=suggMeasured?suggCount:'Not measured';
document.getElementById('kdLevel').textContent='Partial';
}else{
document.getElementById('kdScore').textContent=total+' / 100';
document.getElementById('kdResults').textContent=totalResults.toLocaleString('en-US');
document.getElementById('kdSugg').textContent=suggCount;
document.getElementById('kdLevel').textContent=level;
}
var verdict, totalCell, totalPts;
if(mode==='none'){
verdict='The difficulty of "'+kw+'" could not be measured — neither the search-result count nor the related suggestions could be read, so no score and no Easy/Hard verdict are shown.';
totalCell='<b>Could not be measured</b>'; totalPts='<b>—</b>';
}else if(mode==='partial'){
verdict='Partial result — only the '+partFrom+' could be measured, so this is a partial score of '+partPts+' / '+partMax+', not a total difficulty score out of 100, and no Easy/Hard verdict is given.';
totalCell='<b>Partial — '+partPts+' / '+partMax+' from '+partFrom+'</b>'; totalPts='<b>'+partPts+' / '+partMax+' (partial)</b>';
}else{
verdict=level==='Easy'?'Easy — little competing content; a focused page has a real chance.':(level==='Medium'?'Medium — real competition, but a good page can rank with effort.':(level==='Hard'?'Hard — a lot of competing content; expect a long fight.':'Very hard — a heavily contested keyword; only strong, established pages rank here.'));
totalCell='<b>'+total+' / 100 ('+level+')</b>'; totalPts='<b>'+total+' / 100</b>';
}
var html='<p style="line-height:1.7"><b>Verdict:</b> '+esc(verdict)+'</p>'
+'<table><tr><th>Input</th><th>Measured value</th><th>Points</th><th>How it is scored</th></tr>'
+'<tr><td><b>Search results</b></td><td>'+esc(resNote)+'</td><td>'+(resMeasured?resPts+' / 60':'— / 60')+'</td><td>log scale: (log10(results) − 5) × 15, capped at 60</td></tr>'
+'<tr><td><b>Related suggestions</b></td><td>'+esc(suggNote)+'</td><td>'+(suggMeasured?suggPts+' / 40':'— / 40')+'</td><td>4 points per suggestion, capped at 40</td></tr>'
+'<tr><td><b>Total — difficulty</b></td><td>'+totalCell+'</td><td>'+totalPts+'</td><td>Sum of the two inputs above</td></tr></table>';
if(suggList.length){
html+='<table><tr><th colspan="2">Related keyword suggestions</th></tr>'
+suggList.slice(0,10).map(function(s){return '<tr><td>'+esc(typeof s==='string'?s:(s.keyword||s.text||''))+'</td></tr>';}).join('')
+'</table>';
}
html+='<p style="line-height:1.7">This is <b>Belvoria\u2019s own estimate</b>. It measures how much content competes for the keyword (result count and suggestion count) — not the strength of the pages that already rank for it, which needs a paid link database. Use it to compare keywords, not as a guarantee of ranking.</p>';
document.getElementById('kdOut').innerHTML=html;
if(mode==='none') say('The difficulty could not be measured: '+(resErr||'the web search did not answer')+(suggErr?(' '+suggErr):'')+'.',false);
else if(mode==='partial') say('Partial result — "'+kw+'" could only be measured from '+partFrom+' ('+partPts+' / '+partMax+'). No total score.',true);
else say('Done — "'+kw+'" scores '+total+' / 100 ('+level+').',true);
});
document.getElementById('kdClear').addEventListener('click',function(){
document.getElementById('kdKw').value='';
['kdScore','kdResults','kdSugg','kdLevel'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('kdOut').innerHTML='';
say('',true);
});
})();