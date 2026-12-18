/* Belvoria Batch 6 — PDF to Word */
(function(){
function say(m,ok){msg('pwMsg',m,ok);}
var fileBytes=null, fileName='';
function xmlEsc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function linesFromItems(items){
// Group text items into lines by their y position, top to bottom.
var rows=[];
items.forEach(function(it){
if(!it.str) return;
var y=Math.round(it.transform[5]);
var x=it.transform[4];
var row=null;
for(var i=0;i<rows.length;i++){ if(Math.abs(rows[i].y-y)<=2){row=rows[i];break;} }
if(!row){ row={y:y,parts:[]}; rows.push(row); }
row.parts.push({x:x,s:it.str,hasEOL:!!it.hasEOL});
});
rows.sort(function(a,b){return b.y-a.y;});
return rows.map(function(r){
r.parts.sort(function(a,b){return a.x-b.x;});
var s='';
r.parts.forEach(function(p,idx){
if(idx>0 && !/\s$/.test(s) && !/^\s/.test(p.s)) s+=' ';
s+=p.s;
});
return s;
});
}
async function buildDocx(pages){
var JSZip=await bvJsZip();
var zip=new JSZip();
var bodyXml='';
pages.forEach(function(lines,pi){
lines.forEach(function(ln){
bodyXml+='<w:p><w:r><w:t xml:space="preserve">'+xmlEsc(ln)+'</w:t></w:r></w:p>';
});
if(pi<pages.length-1) bodyXml+='<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
});
var docXml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
+'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
+'<w:body>'+bodyXml
+'<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr>'
+'</w:body></w:document>';
zip.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
+'<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
+'<Default Extension="xml" ContentType="application/xml"/>'
+'<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
+'<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>'
+'<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>'
+'</Types>');
zip.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
+'<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>'
+'<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>'
+'<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>'
+'</Relationships>');
zip.file('word/document.xml',docXml);
zip.file('word/_rels/document.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>');
zip.file('docProps/core.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
+'<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Converted by Belvoria</dc:title><dc:creator>Belvoria</dc:creator></cp:coreProperties>');
zip.file('docProps/app.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
+'<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Belvoria PDF to Word</Application></Properties>');
return await zip.generateAsync({type:'uint8array'});
}
document.getElementById('pwFile').addEventListener('change',async function(e){
fileBytes=null; fileName='';
var f=e.target.files&&e.target.files[0];
if(!f) return;
fileName=f.name;
try{
fileBytes=await bvReadBytes(f);
if(fileBytes.length<5||String.fromCharCode(fileBytes[0],fileBytes[1],fileBytes[2],fileBytes[3],fileBytes[4])!=='%PDF-'){
fileBytes=null; say('That file does not look like a PDF (it does not start with %PDF).',false); return;
}
say('PDF loaded ('+fmtBytes(fileBytes.length)+'). Click Convert to Word.',true);
}catch(err){ say(err.message||'Could not read that file.',false); }
});
document.getElementById('pwRun').addEventListener('click',async function(){
if(!fileBytes){say('Choose a PDF file first.',false);return;}
say('Reading your PDF and extracting the text...',true);
document.getElementById('pwOut').innerHTML='';
try{
var doc;
try{
doc=await bvPdfDoc(fileBytes.slice());
}catch(e){
if(e&&e.name==='PasswordException'){
say('This PDF is password-protected. Unlock it first with the Unlock PDF tool, then convert it.',false);
return;
}
throw e;
}
var n=doc.numPages;
var pages=[], totalWords=0, totalChars=0;
for(var i=1;i<=n;i++){
say('Extracting text from page '+i+' of '+n+'...',true);
var pg=await doc.getPage(i);
var tc=await pg.getTextContent();
var lines=linesFromItems(tc.items||[]);
lines=lines.filter(function(l){return l.trim().length>0;});
pages.push(lines);
lines.forEach(function(l){ totalChars+=l.length; totalWords+=l.trim().split(/\s+/).length; });
}
await doc.destroy();
if(totalChars===0){
document.getElementById('pwPages').textContent=n;
document.getElementById('pwStat').textContent='No text found';
say('No text could be extracted from this PDF — it is probably a scanned image with no text layer. A scanned PDF needs OCR first, which this tool does not do.',false);
return;
}
var bytes=await buildDocx(pages);
var outName=fileName.replace(/\.pdf$/i,'')+'.docx';
download(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}),outName);
document.getElementById('pwPages').textContent=n;
document.getElementById('pwWords').textContent=totalWords.toLocaleString('en-US');
document.getElementById('pwChars').textContent=totalChars.toLocaleString('en-US');
document.getElementById('pwStat').textContent='Converted';
document.getElementById('pwOut').innerHTML='<p style="line-height:1.7"><b>Converted.</b> Your download should have started: <b>'+esc(outName)+'</b> — '
+totalWords.toLocaleString('en-US')+' words from '+n+' page'+(n===1?'':'s')+'. Open it in Word or Google Docs to edit the text. '
+'Remember: layout, images and tables were not carried over.</p>';
say('Done — your Word file is downloading.',true);
}catch(e){
say('Conversion failed: '+(e.message||'unknown error')+'.',false);
}
});
document.getElementById('pwClear').addEventListener('click',function(){
document.getElementById('pwFile').value='';
fileBytes=null; fileName='';
['pwPages','pwWords','pwChars','pwStat'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('pwOut').innerHTML='';
say('',true);
});
})();