/* Belvoria Batch 4 — Keyword Density Checker */
(function(){
var STOP=["a", "about", "above", "after", "again", "against", "all", "am", "an", "and", "any", "are", "as", "at", "be", "been", "before", "being", "below", "between", "both", "but", "by", "can", "could", "did", "do", "does", "doing", "down", "during", "each", "else", "few", "for", "from", "further", "had", "has", "have", "having", "he", "her", "here", "him", "his", "i", "if", "in", "into", "is", "it", "its", "just", "may", "me", "might", "more", "most", "must", "my", "no", "nor", "not", "now", "of", "off", "on", "once", "only", "or", "other", "our", "out", "over", "own", "same", "shall", "she", "should", "so", "some", "such", "than", "that", "the", "their", "them", "then", "there", "these", "they", "this", "those", "through", "to", "too", "under", "up", "us", "very", "was", "we", "were", "what", "when", "which", "who", "whom", "will", "with", "would", "you", "your"];
var SAMPLE='An image compressor makes your pictures smaller without losing quality. When you upload photos to a website, large files slow the page down and use more mobile data. Compressing a photo before upload keeps the picture sharp while the file size drops by half or more. Most modern tools work entirely in the browser, so your photos never leave your device. You can pick a target size, such as 100 KB, or a quality level, and download the result in seconds. Smaller images also help search rankings, because page speed is a ranking factor. Before publishing a blog post or a product page, run every photo through a compressor and check the result.';
function say(m,ok){msg('kdMsg',m,ok);}
function tokens(text){
var m=text.toLowerCase().match(/[a-z0-9]+(?:'[a-z]+)?/g);
return m||[];
}
document.getElementById('kdSample').addEventListener('click',function(){
document.getElementById('kdText').value=SAMPLE;
document.getElementById('kdKw').value='image compressor';
say('Sample text loaded — press Check density.',true);
});
document.getElementById('kdRun').addEventListener('click',function(){
var text=document.getElementById('kdText').value;
var kw=document.getElementById('kdKw').value.trim().toLowerCase();
if(!text.trim()){say('Paste some text first.',false);return;}
if(!kw){say('Enter a keyword or phrase to check.',false);return;}
var words=tokens(text);
var total=words.length;
if(total<10){say('That text is very short — density is meaningless under about 50 words. Paste more text.',false);return;}
var norm=' '+text.toLowerCase().replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ')+' ';
var phrase=' '+kw.replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim()+' ';
var count=0,idx=norm.indexOf(phrase);
while(idx>=0){count++;idx=norm.indexOf(phrase,idx+1);}
var kwWords=phrase.trim().split(' ').length;
var density=(count*kwWords/total*100);
var verdict,ok=true;
if(density<0.5){verdict='Too low';}
else if(density<=2){verdict='Natural';}
else if(density<=3){verdict='A little high';ok=false;}
else{verdict='Stuffing risk';ok=false;}
document.getElementById('kdWords').textContent=total.toLocaleString('en-US');
document.getElementById('kdCount').textContent=count+' time(s)';
document.getElementById('kdDensity').textContent=density.toFixed(2)+'%';
document.getElementById('kdVerdict').textContent=verdict;
var freq={};
words.forEach(function(w){if(STOP.indexOf(w)<0) freq[w]=(freq[w]||0)+1;});
var top=Object.keys(freq).sort(function(a,b){return freq[b]-freq[a];}).slice(0,10);
var rows=top.map(function(w,i){
return '<tr><td>'+(i+1)+'</td><td><b>'+esc(w)+'</b></td><td>'+freq[w]+'</td><td>'+(freq[w]/total*100).toFixed(2)+'%</td></tr>';
}).join('');
document.getElementById('kdTop').innerHTML='<table><tr><th colspan="4">Top keywords (stopwords excluded)</th></tr>'
+'<tr><th>#</th><th>Word</th><th>Count</th><th>Density</th></tr>'+rows+'</table>';
say('Done — "'+kw+'" appears '+count+' time(s) in '+total+' words: '+density.toFixed(2)+'% density ('+verdict.toLowerCase()+').',ok);
});
document.getElementById('kdClear').addEventListener('click',function(){
document.getElementById('kdText').value='';document.getElementById('kdKw').value='';
['kdWords','kdCount','kdDensity','kdVerdict'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('kdTop').innerHTML='';say('',true);
});
})();