/* Belvoria Batch 7 — Article Rewriter */
(function(){
function say(m,ok){msg('rwMsg',m,ok);}
var STOP=new Set(['the','a','an','and','or','but','of','to','in','on','for','with','is','are','was','were','be','been','it','its','this','that','these','those','i','you','he','she','we','they','as','at','by','from','not','no','so','if','then','than','when','while','after','before','about','into','over','under','between','through','during','each','every','all','any','some','one','two','will','would','can','could','should','may','might','must','have','has','had','do','does','did','very','just','also','more','most','other','only','own','same','such','too','my','your','his','her','our','their']);
document.getElementById('rwSample').addEventListener('click',function(){
document.getElementById('rwText').value='Good writing takes time and practice. A strong introduction tells the reader what the article will cover, and a clear ending leaves one important idea behind. The best writers read a lot, write every day, and learn from honest feedback. Start small, keep going, and improve a little each week.';
say('Sample loaded — click Rewrite Article.',true);
});
document.getElementById('rwRun').addEventListener('click',async function(){
var text=document.getElementById('rwText').value;
var words=bvWords(text);
if(words.length<20){say('Paste at least 20 words first.',false);return;}
var strength=document.getElementById('rwStrength').value;
var res=bvApplySynonyms(text,strength);
var out=res.text, changed=res.changed;
if(document.getElementById('rwShuffle').checked){
var sents=bvSentences(out);
for(var i=sents.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var tmp=sents[i];sents[i]=sents[j];sents[j]=tmp;}
out=sents.join(' ');
}
document.getElementById('rwOut').value=out;
document.getElementById('rwWords').textContent=words.length;
document.getElementById('rwChanged').textContent=changed;
document.getElementById('rwPct').textContent=words.length?Math.round(changed/words.length*100)+'%':'—';
document.getElementById('rwSents').textContent=bvSentences(text).length;
say('Done — '+changed+' of '+words.length+' words changed. Read the result and fix anything that sounds odd.',true);
// related words for the most common content words (best effort; failures are ignored)
var freq={};
words.forEach(function(w){var lw=w.toLowerCase().replace(/[^a-z]/g,'');if(lw.length>=5&&!STOP.has(lw))freq[lw]=(freq[lw]||0)+1;});
var top=Object.keys(freq).sort(function(a,b){return freq[b]-freq[a];}).slice(0,4);
if(!top.length){document.getElementById('rwAlt').innerHTML='';return;}
document.getElementById('rwAlt').innerHTML='<p style="color:var(--muted)">Looking up related words for: '+top.map(esc).join(', ')+'...</p>';
try{
var lists=await Promise.all(top.map(function(w){return bvCall('/api/keywords?q='+encodeURIComponent(w)).catch(function(){return null;});}));
var html='<h3 style="margin:4px 0 8px">Related words you could use</h3>';
var any=false;
lists.forEach(function(d,i){
var sug=d&&d.suggestions?d.suggestions.filter(function(s){return /^[a-z ]+$/.test(s)&&s.toLowerCase()!==top[i];}).slice(0,5):[];
if(sug.length){any=true;html+='<p style="line-height:1.7;margin:6px 0"><b>'+esc(top[i])+':</b> '+sug.map(esc).join(', ')+'</p>';}
});
document.getElementById('rwAlt').innerHTML=any?html:'<p style="color:var(--muted)">No related words came back for these words — the rewritten text above is still ready.</p>';
}catch(e){
document.getElementById('rwAlt').innerHTML='';
}
});
document.getElementById('rwCopy').addEventListener('click',function(){
var v=document.getElementById('rwOut').value;
if(!v){say('Nothing to copy yet — rewrite some text first.',false);return;}
copyText(v,'Rewritten text copied');
});
document.getElementById('rwDl').addEventListener('click',function(){
var v=document.getElementById('rwOut').value;
if(!v){say('Nothing to download yet — rewrite some text first.',false);return;}
downloadText(v,'rewritten-article.txt');
});
document.getElementById('rwClear').addEventListener('click',function(){
document.getElementById('rwText').value='';
document.getElementById('rwOut').value='';
['rwWords','rwChanged','rwPct','rwSents'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('rwAlt').innerHTML='';
say('',true);
});
})();