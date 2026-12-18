/* Belvoria Batch 6 — Word to PDF */
(function(){
function say(m,ok){msg('wpMsg',m,ok);}
var fileBytes=null, fileName='';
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
document.getElementById('wpFile').addEventListener('change',async function(e){
fileBytes=null; fileName='';
var f=e.target.files&&e.target.files[0];
if(!f) return;
fileName=f.name;
try{
fileBytes=await bvReadBytes(f);
if(fileBytes.length>=4 && fileBytes[0]===0xD0&&fileBytes[1]===0xCF&&fileBytes[2]===0x11&&fileBytes[3]===0xE0){
fileBytes=null;
say('That is an old .doc file (Word 97–2003). A browser cannot read that format — open it in Word and save it as .docx, then convert it here.',false);
return;
}
if(fileBytes.length<2||fileBytes[0]!==0x50||fileBytes[1]!==0x4B){
fileBytes=null; say('That file does not look like a .docx (a .docx is a ZIP package). Check the file and try again.',false); return;
}
say('Word file loaded ('+fmtBytes(fileBytes.length)+'). Click Convert to PDF.',true);
}catch(err){ say(err.message||'Could not read that file.',false); }
});
document.getElementById('wpRun').addEventListener('click',async function(){
if(!fileBytes){say('Choose a .docx file first.',false);return;}
say('Reading your Word document...',true);
document.getElementById('wpOut').innerHTML='';
try{
var mammoth=await bvMammoth();
var res=await mammoth.extractRawText({arrayBuffer:fileBytes.buffer.slice(fileBytes.byteOffset,fileBytes.byteOffset+fileBytes.byteLength)});
var text=(res&&res.value)||'';
if(!text.trim()){
document.getElementById('wpStat').textContent='No text found';
say('No text could be read from this document — it may be empty, or contain only images. There is nothing to convert.',false);
return;
}
var words=text.trim().split(/\s+/).length;
var chars=text.length;
say('Building your PDF...',true);
var PDFLib=await bvPdfLib();
var doc=await PDFLib.PDFDocument.create();
var font=await doc.embedFont(PDFLib.StandardFonts.Helvetica);
var bold=await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
var W=595.28, H=841.89, M=56, size=11, lh=16, maxChars=95;
var page=doc.addPage([W,H]);
var y=H-M;
function newPage(){ page=doc.addPage([W,H]); y=H-M; }
var paras=text.split(/\n/);
paras.forEach(function(para){
var lines=wrapLine(para,maxChars);
lines.forEach(function(ln){
if(y<M+lh){ newPage(); }
var isHead=/^\s*(#{1,3}\s|\d+\.\s+[A-Z]|CHAPTER\b|Chapter\b)/.test(ln);
page.drawText(ln,{x:M,y:y,size:size,font:isHead?bold:font,color:PDFLib.rgb(0.05,0.11,0.2)});
y-=lh;
});
y-=6;
});
var bytes=await doc.save();
var outName=fileName.replace(/\.docx$/i,'')+'.pdf';
download(new Blob([bytes],{type:'application/pdf'}),outName);
document.getElementById('wpWords').textContent=words.toLocaleString('en-US');
document.getElementById('wpPages').textContent=doc.getPageCount();
document.getElementById('wpChars').textContent=chars.toLocaleString('en-US');
document.getElementById('wpStat').textContent='Converted';
document.getElementById('wpOut').innerHTML='<p style="line-height:1.7"><b>Converted.</b> Your download should have started: <b>'+esc(outName)+'</b> — '
+words.toLocaleString('en-US')+' words on '+doc.getPageCount()+' page'+(doc.getPageCount()===1?'':'s')+'. '
+'The text is preserved; complex Word formatting was simplified.</p>';
say('Done — your PDF is downloading.',true);
}catch(e){
say('Conversion failed: '+(e.message||'unknown error')+'.',false);
}
});
document.getElementById('wpClear').addEventListener('click',function(){
document.getElementById('wpFile').value='';
fileBytes=null; fileName='';
['wpWords','wpPages','wpChars','wpStat'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('wpOut').innerHTML='';
say('',true);
});
})();