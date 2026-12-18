/* Belvoria Batch 7 — Free Grammar Checker */
(function(){
function say(m,ok){msg('grMsg',m,ok);}
var fixed=0;
document.getElementById('grSample').addEventListener('click',function(){
document.getElementById('grText').value='This is a test. Their are some erors in this text, and I wants to check them. The quick brown fox jump over the lazy dog. Me and him goes to school everyday, but we dont know the adress.';
say('Sample loaded — click Check Grammar.',true);
});
function renderIssues(matches,text){
var out=document.getElementById('grOut');
if(!matches.length){
out.innerHTML='<p style="line-height:1.7"><b>No issues found.</b> LanguageTool found no grammar, spelling or punctuation mistakes in this text — but no checker catches everything, so give it one more read yourself.</p>';
return;
}
var html='<h3 style="margin:4px 0 8px">'+matches.length+' issue'+(matches.length>1?'s':'')+' found</h3>';
matches.forEach(function(mt,idx){
var off=mt.offset,len=mt.length;
var before=esc(text.slice(Math.max(0,off-40),off));
var bad=esc(text.slice(off,off+len));
var after=esc(text.slice(off+len,off+len+40));
var reps=(mt.replacements||[]).slice(0,3);
var cat=(mt.rule&&mt.rule.category&&mt.rule.category.name)||'Grammar';
html+='<div style="border:1px solid var(--border);border-radius:10px;padding:12px 14px;margin:10px 0">'
+'<p style="margin:0 0 6px"><b>'+esc(mt.message||'Possible mistake')+'</b> <span style="color:var(--muted)">· '+esc(cat)+'</span></p>'
+'<p style="line-height:1.8;margin:0 0 8px">...'+before+'<mark style="background:#fde68a;padding:1px 2px;border-radius:3px">'+bad+'</mark>'+after+'...</p>';
if(reps.length){
html+='<p style="margin:0">Suggested fix: '+reps.map(function(r,i){
return '<button class="btn" type="button" data-fix="'+idx+'" data-val="'+esc(r.value)+'" style="margin:2px 4px 2px 0;padding:4px 10px">'+esc(r.value)+'</button>';
}).join('')+'</p>';
}else{
html+='<p style="margin:0;color:var(--muted)">No automatic fix — review this one by hand.</p>';
}
html+='</div>';
});
out.innerHTML=html;
out.querySelectorAll('button[data-fix]').forEach(function(btn){
btn.addEventListener('click',function(){
var idx=parseInt(btn.getAttribute('data-fix'),10);
var val=btn.getAttribute('data-val');
var cur=document.getElementById('grText').value;
var mt=matches[idx];
if(!mt) return;
var seg=cur.slice(mt.offset,mt.offset+mt.length);
if(seg!==text.slice(mt.offset,mt.offset+mt.length)){
say('That fix no longer lines up with the text — click Check Grammar again to re-check.',false);
return;
}
document.getElementById('grText').value=cur.slice(0,mt.offset)+val+cur.slice(mt.offset+mt.length);
fixed++;
document.getElementById('grFixed').textContent=fixed;
say('Fix applied ("'+val+'"). Click Check Grammar again to re-check the rest.',true);
document.getElementById('grOut').innerHTML='';
});
});
}
document.getElementById('grRun').addEventListener('click',async function(){
var text=document.getElementById('grText').value;
if(!text.trim()){say('Paste some text first.',false);return;}
if(text.length>10000){say('That text is over 10,000 characters — the free LanguageTool API only accepts 10,000 at a time. Split it into parts.',false);return;}
var lang=document.getElementById('grLang').value;
document.getElementById('grWords').textContent=bvWords(text).length;
document.getElementById('grChars').textContent=text.length;
document.getElementById('grOut').innerHTML='';
say('Checking grammar with LanguageTool...',true);
var body=new URLSearchParams();
body.set('text',text);
body.set('language',lang);
body.set('enabledOnly','false');
try{
var r=await bvTimedFetch('https://api.languagetool.org/v2/check',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:body.toString()},25000);
if(!r.ok) throw new Error('LanguageTool answered HTTP '+r.status+'.');
var d=await r.json();
var matches=d.matches||[];
document.getElementById('grIssues').textContent=matches.length;
renderIssues(matches,text);
say(matches.length?('Done — '+matches.length+' issue'+(matches.length>1?'s':'')+' found. Click a suggestion to apply it.'):'Done — no issues found.',true);
}catch(e){
if(e.name==='AbortError') say('LanguageTool did not answer within 25 seconds — check your connection and try again.',false);
else say('Grammar check failed: '+(e.message||'the LanguageTool service could not be reached')+'. Try again in a moment.',false);
}
});
document.getElementById('grClear').addEventListener('click',function(){
document.getElementById('grText').value='';
['grWords','grChars','grIssues','grFixed'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('grOut').innerHTML='';
fixed=0;
say('',true);
});
})();