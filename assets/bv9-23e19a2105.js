/* Belvoria Batch 6 — PowerPoint to PDF */
(function(){
function say(m,ok){msg('ppMsg',m,ok);}
var fileBytes=null, fileName='';
function xmlText(s){
return s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'");
}
function slideParas(slideXml){
// Each <a:p> is a paragraph; the <a:t> runs inside it are its text.
var paras=[];
var reP=/<a:p[\s>][\s\S]*?<\/a:p>/g, m;
while((m=reP.exec(slideXml))!==null){
var txt='';
var reT=/<a:t>([\s\S]*?)<\/a:t>/g, t;
while((t=reT.exec(m[0]))!==null){ txt+=xmlText(t[1]); }
if(txt.trim()) paras.push(txt);
}
return paras;
}
async function slideOrder(zip){
// Read ppt/presentation.xml <p:sldIdLst> + the .rels to get the true order.
try{
var pres=await zip.file('ppt/presentation.xml').async('string');
var rels=await zip.file('ppt/_rels/presentation.xml.rels').async('string');
var idRe=/<p:sldId[^>]*r:id="([^"]+)"/g, ids=[], m;
while((m=idRe.exec(pres))!==null) ids.push(m[1]);
var relMap={};
var relRe=/<Relationship[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/g, r;
while((r=relRe.exec(rels))!==null) relMap[r[1]]=r[2];
var files=ids.map(function(id){ return relMap[id]; }).filter(Boolean).map(function(t){
var pp=t.replace(/^\//,''); if(pp.indexOf('ppt/')!==0) pp='ppt/'+pp; return pp;
});
if(files.length) return files;
}catch(e){}
// Fallback: slide files in numeric order.
return Object.keys(zip.files).filter(function(n){return /^ppt\/slides\/slide\d+\.xml$/.test(n);})
.sort(function(a,b){
return parseInt(a.match(/slide(\d+)\.xml/)[1],10)-parseInt(b.match(/slide(\d+)\.xml/)[1],10);
});
}
document.getElementById('ppFile').addEventListener('change',async function(e){
fileBytes=null; fileName='';
var f=e.target.files&&e.target.files[0];
if(!f) return;
fileName=f.name;
try{
fileBytes=await bvReadBytes(f);
if(fileBytes.length>=4 && fileBytes[0]===0xD0&&fileBytes[1]===0xCF&&fileBytes[2]===0x11&&fileBytes[3]===0xE0){
fileBytes=null;
say('That is an old .ppt file (PowerPoint 97–2003). A browser cannot read that format — open it in PowerPoint and save it as .pptx, then convert it here.',false);
return;
}
if(fileBytes.length<2||fileBytes[0]!==0x50||fileBytes[1]!==0x4B){
fileBytes=null; say('That file does not look like a .pptx (a .pptx is a ZIP package). Check the file and try again.',false); return;
}
say('Presentation loaded ('+fmtBytes(fileBytes.length)+'). Click Convert to PDF.',true);
}catch(err){ say(err.message||'Could not read that file.',false); }
});
document.getElementById('ppRun').addEventListener('click',async function(){
if(!fileBytes){say('Choose a .pptx file first.',false);return;}
say('Reading your slides...',true);
document.getElementById('ppOut').innerHTML='';
try{
var JSZip=await bvJsZip();
var zip=await JSZip.loadAsync(fileBytes);
var files=await slideOrder(zip);
if(!files.length){
say('No slides were found in that file — it may not be a valid .pptx.',false);
return;
}
var slides=[];
for(var i=0;i<files.length;i++){
var fobj=zip.file(files[i]); if(!fobj) continue; var xml=await fobj.async('string');
slides.push(slideParas(xml));
}
var totalWords=0;
slides.forEach(function(ps){ ps.forEach(function(p){ totalWords+=p.trim().split(/\s+/).length; }); });
if(totalWords===0){
document.getElementById('ppSlides').textContent=slides.length;
document.getElementById('ppStat').textContent='No text found';
say('No text could be read from these slides — they may contain only images. There is nothing to convert.',false);
return;
}
say('Building your PDF ('+slides.length+' slides)...',true);
var PDFLib=await bvPdfLib();
var doc=await PDFLib.PDFDocument.create();
var font=await doc.embedFont(PDFLib.StandardFonts.Helvetica);
var bold=await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
var W=841.89, H=595.28, M=48, size=13, lh=20; // A4 landscape
function wrapLine(text,maxChars){
var words=String(text).split(/\s+/).filter(Boolean);
var lines=[], cur='';
words.forEach(function(w){
if(!cur){ cur=w; return; }
if((cur+' '+w).length>maxChars){ lines.push(cur); cur=w; }
else cur+=' '+w;
});
if(cur) lines.push(cur);
return lines.length?lines:[''];
}
slides.forEach(function(paras,si){
var pg=doc.addPage([W,H]);
var y=H-M;
pg.drawText('Slide '+(si+1)+' of '+slides.length,{x:M,y:y,size:11,font:bold,color:PDFLib.rgb(0.15,0.35,0.85)});
y-=30;
paras.forEach(function(p,pi){
var lines=wrapLine(p,80);
lines.forEach(function(ln,li){
if(y<M+lh){ pg=doc.addPage([W,H]); y=H-M; }
pg.drawText(ln,{x:M,y:y,size:size,font:(pi===0&&li===0)?bold:font,color:PDFLib.rgb(0.05,0.11,0.2)});
y-=lh;
});
y-=8;
});
if(!paras.length){
pg.drawText('(This slide has no text — it may contain only images.)',{x:M,y:y,size:12,font:font,color:PDFLib.rgb(0.4,0.45,0.55)});
}
});
var bytes=await doc.save();
var outName=fileName.replace(/\.pptx$/i,'')+'.pdf';
download(new Blob([bytes],{type:'application/pdf'}),outName);
document.getElementById('ppSlides').textContent=slides.length;
document.getElementById('ppWords').textContent=totalWords.toLocaleString('en-US');
document.getElementById('ppPages').textContent=doc.getPageCount();
document.getElementById('ppStat').textContent='Converted';
document.getElementById('ppOut').innerHTML='<p style="line-height:1.7"><b>Converted.</b> Your download should have started: <b>'+esc(outName)+'</b> — '
+slides.length+' slides, '+totalWords.toLocaleString('en-US')+' words, one PDF page per slide. '
+'The text is preserved; design, images and animations were not carried over.</p>';
say('Done — your PDF is downloading.',true);
}catch(e){
say('Conversion failed: '+(e.message||'unknown error')+'.',false);
}
});
document.getElementById('ppClear').addEventListener('click',function(){
document.getElementById('ppFile').value='';
fileBytes=null; fileName='';
['ppSlides','ppWords','ppPages','ppStat'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('ppOut').innerHTML='';
say('',true);
});
})();