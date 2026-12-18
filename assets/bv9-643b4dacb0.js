/* Belvoria Batch 7 — OCR */
(function(){
function say(m,ok){msg('ocMsg',m,ok);}
var files=[];
async function pageBlob(doc,pageNum){
var pg=await doc.getPage(pageNum);
var vp=pg.getViewport({scale:2});
var cv=document.createElement('canvas');
cv.width=Math.floor(vp.width); cv.height=Math.floor(vp.height);
var ctx=cv.getContext('2d');
ctx.fillStyle='#ffffff'; ctx.fillRect(0,0,cv.width,cv.height);
await pg.render({canvasContext:ctx,viewport:vp}).promise;
return new Promise(function(res,rej){
cv.toBlob(function(b){ b?res(b):rej(new Error('Could not render page '+pageNum+'.')); },'image/png');
});
}
function linesFromItems(items){
var lines={}, out=[];
items.forEach(function(it){
if(!it.str) return;
var y=Math.round(it.transform[5]);
if(!lines[y]) lines[y]=[];
lines[y].push(it);
});
Object.keys(lines).sort(function(a,b){return b-a;}).forEach(function(y){
var parts=lines[y].sort(function(a,b){return a.transform[4]-b.transform[4];});
var ln=parts.map(function(p){return p.str;}).join(' ');
if(ln.trim()) out.push(ln);
});
return out;
}
document.getElementById('ocFiles').addEventListener('change',function(e){
files=Array.prototype.slice.call(e.target.files||[]);
if(files.length>5){files=files.slice(0,5);say('Only the first 5 files are kept — this tool handles up to 5 at a time.',false);}
else if(files.length) say(files.length+' file'+(files.length>1?'s':'')+' loaded. Pick the language and click Extract All Text.',true);
var html=files.map(function(f,i){return '<p style="line-height:1.7;margin:4px 0">'+(i+1)+'. '+esc(f.name)+' ('+fmtBytes(f.size)+') — <span id="ocSt'+i+'">waiting</span></p>';}).join('');
document.getElementById('ocList').innerHTML=html;
});
document.getElementById('ocRun').addEventListener('click',async function(){
if(!files.length){say('Choose up to 5 images or one PDF first.',false);return;}
var lang=document.getElementById('ocLang').value;
var combined=[], totalPages=0, scanned=0, totalWords=0;
document.getElementById('ocOut').value='';
for(var fi=0;fi<files.length;fi++){
var f=files[fi];
var st=document.getElementById('ocSt'+fi);
var isPdf=/\.pdf$/i.test(f.name)||f.type==='application/pdf';
try{
if(isPdf){
if(st) st.textContent='reading PDF...';
var bytes=await bvReadBytes(f);
var doc;
try{ doc=await bvPdfDoc(bytes.slice()); }
catch(e){
if(e&&e.name==='PasswordException'){ if(st) st.textContent='password-protected — skipped'; combined.push('--- '+f.name+' ---\n[Password-protected PDF — unlock it first with the Unlock PDF tool.]'); continue; }
throw e;
}
var n=doc.numPages;
combined.push('--- '+f.name+' ('+n+' pages) ---');
for(var p=1;p<=n;p++){
totalPages++;
if(st) st.textContent='page '+p+' of '+n+'...';
var pg=await doc.getPage(p);
var tc=await pg.getTextContent();
var lines=linesFromItems(tc.items||[]).filter(function(l){return l.trim();});
var pageText=lines.join('\n');
if(pageText.trim().length<20){
scanned++;
if(st) st.textContent='page '+p+' of '+n+' (scanned — OCR)...';
var blob=await pageBlob(doc,p);
var data=await bvOcr(blob,lang);
pageText=(data.text||'').trim();
combined.push('[Page '+p+' — scanned page, OCR]'+(pageText?'\n'+pageText:'\n[No text could be read from this page.]'));
}else{
combined.push('[Page '+p+' — text layer]\n'+pageText);
}
totalWords+=bvWords(pageText).length;
}
await doc.destroy();
if(st) st.textContent='done ('+n+' pages)';
}else{
if(!/^image\//.test(f.type)){ if(st) st.textContent='not an image — skipped'; continue; }
totalPages++;
if(st) st.textContent='OCR in progress...';
var data2=await bvOcr(f,lang);
var t2=(data2.text||'').trim();
combined.push('--- '+f.name+' ---\n'+(t2||'[No text could be read from this image.]'));
totalWords+=bvWords(t2).length;
if(st) st.textContent='done';
}
}catch(e){
if(st) st.textContent='failed';
combined.push('--- '+f.name+' ---\n[Failed: '+(e.message||'unknown error')+']');
}
document.getElementById('ocOut').value=combined.join('\n\n');
}
document.getElementById('ocCount').textContent=files.length;
document.getElementById('ocPages').textContent=totalPages;
document.getElementById('ocWords').textContent=totalWords;
document.getElementById('ocScanned').textContent=scanned;
say(totalWords?('Done — '+totalWords+' words from '+totalPages+' page'+(totalPages===1?'':'s')+'. Check the text before you use it; OCR mistakes are normal.'):'Done, but no text was found in any file. The files may be blank, too blurry, or in a different language.',totalWords>0);
});
document.getElementById('ocCopy').addEventListener('click',function(){
var v=document.getElementById('ocOut').value;
if(!v){say('Nothing to copy yet — extract some text first.',false);return;}
copyText(v,'Combined text copied');
});
document.getElementById('ocDl').addEventListener('click',function(){
var v=document.getElementById('ocOut').value;
if(!v){say('Nothing to download yet — extract some text first.',false);return;}
downloadText(v,'ocr-extracted-text.txt');
});
document.getElementById('ocClear').addEventListener('click',function(){
document.getElementById('ocFiles').value='';
document.getElementById('ocOut').value='';
document.getElementById('ocList').innerHTML='';
['ocCount','ocPages','ocWords','ocScanned'].forEach(function(id){document.getElementById(id).textContent='—';});
files=[];
say('',true);
});
})();