/* Belvoria Batch 7 — Plagiarism Checker */
(function(){
function say(m,ok){msg('plMsg',m,ok);}
function norm(s){return s.toLowerCase().replace(/[^a-z0-9 ]/g,'').replace(/\s+/g,' ').trim();}
document.getElementById('plSample').addEventListener('click',function(){
document.getElementById('plText').value='The quick brown fox jumps over the lazy dog. Good writing takes practice, and practice takes patience. The quick brown fox jumps over the lazy dog. As Albert Einstein once said, "Imagination is more important than knowledge." A strong introduction tells the reader exactly what the article will cover, and a strong ending leaves one clear idea behind.';
say('Sample loaded — click Check for Plagiarism.',true);
});
document.getElementById('plRun').addEventListener('click',async function(){
var text=document.getElementById('plText').value;
var words=bvWords(text);
if(words.length<30){say('Paste at least 30 words first — a shorter text has too little to check.',false);return;}
var sents=bvSentences(text);
document.getElementById('plWords').textContent=words.length;
document.getElementById('plSents').textContent=sents.length;
document.getElementById('plOut').innerHTML='';
say('Checking your text...',true);
// --- self-check: repeated sentences + quoted phrases ---
var seen={},dups=[];
sents.forEach(function(s){
var n=norm(s);
if(n.split(' ').length<5) return;
if(seen[n]){ if(dups.indexOf(s)<0) dups.push(s); }
else seen[n]=1;
});
var quotes=[];
var qre=/"([^"]{8,})"|'([^']{8,})'/g, qm;
while((qm=qre.exec(text))!==null){ quotes.push(qm[1]||qm[2]); }
document.getElementById('plDup').textContent=dups.length;
document.getElementById('plQuotes').textContent=quotes.length;
var html='<h3 style="margin:4px 0 8px">Self-check (inside your own text)</h3>';
if(dups.length){
html+='<p style="line-height:1.7"><b>'+dups.length+' repeated sentence'+(dups.length>1?'s':'')+' found.</b> Repeating a sentence word-for-word inside one text is a sign it was pasted, not written.</p><ul>'
+dups.map(function(d){return '<li>'+esc(d)+'</li>';}).join('')+'</ul>';
}else html+='<p style="line-height:1.7">No repeated sentences found inside your text.</p>';
if(quotes.length){
html+='<p style="line-height:1.7"><b>'+quotes.length+' quoted phrase'+(quotes.length>1?'s':'')+' found.</b> Quotes are fine when they are credited — check that each one has a source.</p><ul>'
+quotes.map(function(q){return '<li>&ldquo;'+esc(q)+'&rdquo;</li>';}).join('')+'</ul>';
}else html+='<p style="line-height:1.7">No quoted phrases found.</p>';
// --- web check: up to 5 distinctive sentences via the Belvoria API ---
var cands=sents.filter(function(s){return s.split(/\s+/).length>=8;})
.sort(function(a,b){return b.length-a.length;}).slice(0,5);
html+='<h3 style="margin:14px 0 8px">Web check (public web, up to 5 phrases)</h3>';
if(!cands.length){
html+='<p style="line-height:1.7">No sentence was long enough to search (8+ words needed).</p>';
document.getElementById('plOut').innerHTML=html;
say('Self-check done. No long sentences to search on the web.',true);
return;
}
var matched=0, searched=0, searchErr=null;
for(var i=0;i<cands.length;i++){
var phrase=cands[i];
say('Searching the web for phrase '+(i+1)+' of '+cands.length+'...',true);
try{
var d=await bvCall('/api/search?q='+encodeURIComponent(phrase)+'&num=3');
searched++;
var items=(d&&d.items)||[];
if(items.length){
matched++;
html+='<p style="line-height:1.7;margin:8px 0 2px"><b>Matches found for:</b> &ldquo;'+esc(phrase.slice(0,120))+'&rdquo;</p><ul>'
+items.map(function(it){return '<li><a href="'+esc(it.link)+'" target="_blank" rel="noopener">'+esc(it.title||it.link)+'</a><br><span style="color:var(--muted)">'+esc((it.snippet||'').slice(0,160))+'</span></li>';}).join('')+'</ul>';
}else{
html+='<p style="line-height:1.7;margin:8px 0">No public web matches for: &ldquo;'+esc(phrase.slice(0,120))+'&rdquo;</p>';
}
}catch(e){
searchErr=e.message||'Search is not available.';
break;
}
}
if(searchErr){
html+='<div style="border:1px solid var(--border);border-radius:10px;padding:12px 14px;margin-top:10px;background:var(--surface2)"><b>Web search is not available right now.</b><br><span style="color:var(--muted)">'+esc(searchErr)+' The self-check above still ran. This is a partial check — fix the repeats and quotes, then try the web check again later.</span></div>';
document.getElementById('plOut').innerHTML=html;
say('Partial check done — self-check ran, web search could not run.',false);
return;
}
html+='<p style="line-height:1.7;margin-top:12px"><b>Result:</b> '+searched+' phrase'+(searched>1?'s':'')+' searched, '+matched+' had public web matches. '
+(matched? 'Rewrite the matching sentences in your own words and check again.' : 'No matches found for the phrases searched — but this is still only a partial check, not a clean bill of health.')
+'</p>';
document.getElementById('plOut').innerHTML=html;
say('Check complete — '+searched+' phrases searched, '+matched+' with matches.',true);
});
document.getElementById('plClear').addEventListener('click',function(){
document.getElementById('plText').value='';
['plWords','plSents','plDup','plQuotes'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('plOut').innerHTML='';
say('',true);
});
})();