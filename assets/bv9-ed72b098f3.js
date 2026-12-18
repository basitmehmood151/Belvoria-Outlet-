/* Belvoria Batch 7 — Image Translator */
(function(){
function say(m,ok){msg('trMsg',m,ok);}
var file=null;
var MM={'eng':'en','spa':'es','fra':'fr','deu':'de','ita':'it','por':'pt','nld':'nl','rus':'ru','ara':'ar','hin':'hi','urd':'ur','chi_sim':'zh-CN','jpn':'ja','tur':'tr','pol':'pl'};
document.getElementById('trFile').addEventListener('change',function(e){
file=null;
var f=e.target.files&&e.target.files[0];
if(!f) return;
if(!/^image\//.test(f.type)){say('That file is not an image. Choose a PNG, JPG, WebP or BMP file.',false);return;}
file=f;
var url=URL.createObjectURL(f);
document.getElementById('trPrev').innerHTML='<img src="'+url+'" alt="Your uploaded image" style="max-width:100%;max-height:260px;border:1px solid var(--border);border-radius:10px" />';
say('Image loaded ('+fmtBytes(f.size)+'). Pick the languages and click Translate Image Text.',true);
});
document.getElementById('trRun').addEventListener('click',async function(){
if(!file){say('Choose an image file first.',false);return;}
var src=document.getElementById('trSrc').value;
var tgt=document.getElementById('trTgt').value;
if(MM[src]===tgt){say('The source and target languages are the same — pick a different target language.',false);return;}
document.getElementById('trOrig').value='';
document.getElementById('trTrans').value='';
var t0=Date.now();
say('Step 1 of 2: reading the text from your image...',true);
try{
var data=await bvOcr(file,src,function(m){
if(m&&m.status) say('OCR: '+m.status+(m.progress!=null?' — '+Math.round(m.progress*100)+'%':''),true);
});
var text=(data.text||'').trim();
if(!text){say('No text could be read from this image. It may be blank, too blurry, or in a different language than the one you picked.',false);return;}
document.getElementById('trOrig').value=text;
document.getElementById('trWords').textContent=bvWords(text).length;
document.getElementById('trChars').textContent=text.length;
document.getElementById('trConf').textContent=(data.confidence!=null?Math.round(data.confidence)+'%':'—');
var send=text;
if(send.length>4000){send=send.slice(0,4000);}
say('Step 2 of 2: translating with MyMemory machine translation...',true);
var url='https://api.mymemory.translated.net/get?q='+encodeURIComponent(send)+'&langpair='+MM[src]+'|'+tgt;
var r=await bvTimedFetch(url,null,25000);
if(!r.ok) throw new Error('MyMemory answered HTTP '+r.status+'.');
var d=await r.json();
var translated=d&&d.responseData?d.responseData.translatedText:'';
if(!translated) throw new Error('MyMemory answered without a translation.');
if(translated.indexOf('MYMEMORY WARNING')===0){
document.getElementById('trTime').textContent=((Date.now()-t0)/1000).toFixed(1);
say('Translation is not available right now: the free MyMemory quota for today is used up. The original text above is still yours — try the translation again tomorrow.',false);
return;
}
document.getElementById('trTrans').value=translated;
document.getElementById('trTime').textContent=((Date.now()-t0)/1000).toFixed(1);
say('Done — machine translation shown below. It is rough: check it before you rely on it.',true);
}catch(e){
if(e.name==='AbortError') say('The service did not answer within 25 seconds — check your connection and try again.',false);
else say('Translation failed: '+(e.message||'a service could not be reached')+'. Try again in a moment.',false);
}
});
document.getElementById('trCopy').addEventListener('click',function(){
var v=document.getElementById('trTrans').value;
if(!v){say('Nothing to copy yet — translate some text first.',false);return;}
copyText(v,'Translation copied');
});
document.getElementById('trDl').addEventListener('click',function(){
var v=document.getElementById('trTrans').value;
var o=document.getElementById('trOrig').value;
if(!v){say('Nothing to download yet — translate some text first.',false);return;}
downloadText('ORIGINAL:\n'+o+'\n\nTRANSLATION:\n'+v,'image-translation.txt');
});
document.getElementById('trClear').addEventListener('click',function(){
document.getElementById('trFile').value='';
document.getElementById('trOrig').value='';
document.getElementById('trTrans').value='';
document.getElementById('trPrev').innerHTML='';
['trWords','trChars','trConf','trTime'].forEach(function(id){document.getElementById(id).textContent='—';});
file=null;
say('',true);
});
})();