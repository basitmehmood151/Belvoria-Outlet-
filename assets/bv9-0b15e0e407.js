/* Belvoria Batch 8 — Long Tail Keyword Tool */
(function(){
function say(m,ok){msg('ltMsg',m,ok);}
var lastList=[];
function wordCount(s){return s.trim().split(/\s+/).length;}
document.getElementById('ltRun').addEventListener('click',async function(){
var seed=document.getElementById('ltSeed').value.trim().toLowerCase();
if(!seed){say('Type a seed keyword first, for example "yoga mat".',false);return;}
document.getElementById('ltOut').innerHTML='';
['ltCount','ltWords','ltShort','ltSrc'].forEach(function(id){document.getElementById(id).textContent='—';});
lastList=[];
say('Finding long-tail ideas for "'+seed+'" — suggestion data from the Belvoria API...',true);
var found=new Map();
var sources=[];
// 1. Datamuse + autocomplete via Worker /api/keywords
try{
var k=await bvCall('/api/keywords?q='+encodeURIComponent(seed));
var sugg=(k&&(k.suggestions||k.keywords||k.results))||[];
if(Array.isArray(sugg)&&sugg.length){
sugg.forEach(function(s){
var t=typeof s==='string'?s:(s.word||s.keyword||s.text||'');
if(t) found.set(t.toLowerCase().trim(),(found.get(t.toLowerCase().trim())||0)+2);
});
sources.push('Belvoria keyword API');
}else if(k&&k.error){ throw new Error(k.error); }
}catch(e){
document.getElementById('ltOut').innerHTML='<p style="line-height:1.7"><b>The keyword lookup could not run.</b> '+esc(e.message||'The Belvoria API could not be reached.')+' Check your connection and try again — the ideas below are not shown because they would have to be invented, and this tool does not invent keywords.</p>';
say('Keyword lookup failed: '+(e.message||'the API could not be reached'),false);
return;
}
// 2. expansion: for each short suggestion, ask for its own suggestions (one extra round, capped)
var shorts=Array.from(found.keys()).filter(function(s){return wordCount(s)<3;}).slice(0,4);
for(var i=0;i<shorts.length;i++){
try{
var k2=await bvCall('/api/keywords?q='+encodeURIComponent(shorts[i]));
var s2=(k2&&(k2.suggestions||k2.keywords||k2.results))||[];
if(Array.isArray(s2)) s2.forEach(function(s){
var t=typeof s==='string'?s:(s.word||s.keyword||s.text||'');
if(t) found.set(t.toLowerCase().trim(),(found.get(t.toLowerCase().trim())||0)+1);
});
}catch(e){ /* one failed expansion does not kill the run */ }
}
// filter to long-tail (3+ words), exclude the seed itself, sort by score then length
var list=Array.from(found.entries())
.map(function(e){return {kw:e[0],score:e[1]};})
.filter(function(x){return wordCount(x.kw)>=3&&x.kw!==seed;})
.sort(function(a,b){return b.score-a.score||b.kw.length-a.kw.length;})
.slice(0,30);
lastList=list.map(function(x){return x.kw;});
document.getElementById('ltCount').textContent=String(list.length);
document.getElementById('ltSrc').textContent=sources.join(', ')||'—';
if(!list.length){
document.getElementById('ltOut').innerHTML='<p style="line-height:1.7"><b>No long-tail ideas were found for "'+esc(seed)+'".</b> The suggestion data came back empty for this seed — that happens for very unusual words. Try a broader seed (for example "yoga" instead of "yoga mat for tall people"), or a more common spelling. The tool does not invent keywords to fill the list.</p>';
say('No long-tail ideas found for "'+seed+'". Try a broader seed.',false);
return;
}
var longest=list.reduce(function(a,b){return wordCount(b.kw)>wordCount(a.kw)?b:a;});
var shortest=list.reduce(function(a,b){return wordCount(b.kw)<wordCount(a.kw)?b:a;});
document.getElementById('ltWords').textContent=wordCount(longest.kw)+' words';
document.getElementById('ltShort').textContent=wordCount(shortest.kw)+' words';
var html='<table><tr><th>#</th><th>Long-tail keyword</th><th>Words</th><th>Popularity hint</th><th></th></tr>'
+list.map(function(x,i){
var hint=x.score>=3?'High':(x.score>=2?'Medium':'Low');
return '<tr><td>'+(i+1)+'</td><td><b>'+esc(x.kw)+'</b></td><td>'+wordCount(x.kw)+'</td><td>'+hint+'</td><td><button class="btn" data-kw="'+esc(x.kw)+'" type="button">Copy</button></td></tr>';
}).join('')
+'</table>'
+'<p style="line-height:1.7">Popularity is a relative hint from how often the phrase appears in the suggestion data — it is <b>not real search volume</b>. No free tool has real volume data. Use the list to find specific phrases worth writing about, then check real competition with the Keyword Difficulty Checker on this site.</p>';
document.getElementById('ltOut').innerHTML=html;
document.querySelectorAll('#ltOut [data-kw]').forEach(function(btn){
btn.addEventListener('click',function(){ copyText(btn.getAttribute('data-kw'),'Keyword copied'); });
});
say('Done — '+list.length+' long-tail ideas for "'+seed+'".',true);
});
document.getElementById('ltCopy').addEventListener('click',function(){
if(!lastList.length){say('Nothing to copy yet — find some keywords first.',false);return;}
copyText(lastList.join('\n'),'All '+lastList.length+' keywords copied');
});
document.getElementById('ltClear').addEventListener('click',function(){
document.getElementById('ltSeed').value='';
['ltCount','ltWords','ltShort','ltSrc'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('ltOut').innerHTML='';
lastList=[];
say('',true);
});
})();