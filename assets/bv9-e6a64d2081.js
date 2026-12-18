/* Belvoria Batch 6 — Excel to PDF */
(function(){
function say(m,ok){msg('xpMsg',m,ok);}
var wb=null, fileName='', rows=[], sheetName='';
function fmtCell(v){
if(v===null||v===undefined) return '';
if(v instanceof Date) return v.toISOString().slice(0,10);
return String(v);
}
function showPreview(){
if(!rows.length){ document.getElementById('xpPreview').innerHTML=''; return; }
var maxCols=0;
rows.forEach(function(r){ if(r.length>maxCols) maxCols=r.length; });
var html='<table><tr><th colspan="'+maxCols+'">Preview — '+esc(sheetName)+' (first 10 rows)</th></tr>';
rows.slice(0,10).forEach(function(r,ri){
html+='<tr>';
for(var c=0;c<maxCols;c++){
var v=fmtCell(r[c]);
html+= ri===0 ? '<td><b>'+esc(v)+'</b></td>' : '<td>'+esc(v)+'</td>';
}
html+='</tr>';
});
html+='</table>';
document.getElementById('xpPreview').innerHTML=html;
}
document.getElementById('xpFile').addEventListener('change',async function(e){
wb=null; rows=[]; sheetName='';
var f=e.target.files&&e.target.files[0];
if(!f) return;
fileName=f.name;
try{
var bytes=await bvReadBytes(f);
var XLSX=await bvXlsx();
try{
wb=XLSX.read(bytes,{type:'array'});
}catch(err){
say('That file could not be read as a spreadsheet ('+(err.message||'it may be damaged or in a format this tool does not support')+').',false);
return;
}
if(!wb||!wb.SheetNames||!wb.SheetNames.length){
say('No sheets were found in that file.',false); return;
}
var sel=document.getElementById('xpSheet');
sel.innerHTML='';
wb.SheetNames.forEach(function(n){
var o=document.createElement('option'); o.value=n; o.textContent=n; sel.appendChild(o);
});
sheetName=wb.SheetNames[0];
loadSheet();
say('Spreadsheet loaded ('+wb.SheetNames.length+' sheet'+(wb.SheetNames.length===1?'':'s')+'). Pick a sheet and click Convert to PDF.',true);
}catch(err){ say(err.message||'Could not read that file.',false); }
});
document.getElementById('xpSheet').addEventListener('change',function(){
sheetName=this.value; loadSheet();
});
function loadSheet(){
if(!wb||!sheetName) return;
var ws=wb.Sheets[sheetName];
rows=XLSX.utils.sheet_to_json(ws,{header:1,defval:'',raw:true});
// drop fully empty trailing rows
while(rows.length && rows[rows.length-1].every(function(c){return String(c).trim()==='';})) rows.pop();
var maxCols=0;
rows.forEach(function(r){ if(r.length>maxCols) maxCols=r.length; });
document.getElementById('xpRows').textContent=rows.length;
document.getElementById('xpCols').textContent=maxCols;
document.getElementById('xpStat').textContent='Ready';
showPreview();
}
document.getElementById('xpRun').addEventListener('click',async function(){
if(!wb||!rows.length){say('Load a spreadsheet first.',false);return;}
say('Building your PDF table...',true);
document.getElementById('xpOut').innerHTML='';
try{
var PDFLib=await bvPdfLib();
var doc=await PDFLib.PDFDocument.create();
var font=await doc.embedFont(PDFLib.StandardFonts.Helvetica);
var bold=await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
var W=841.89, H=595.28, M=36, size=9, lh=15, pad=4; // A4 landscape
var maxCols=0;
rows.forEach(function(r){ if(r.length>maxCols) maxCols=r.length; });
var colW=(W-2*M)/Math.max(1,maxCols);
var page=doc.addPage([W,H]);
var y=H-M;
function newPage(){ page=doc.addPage([W,H]); y=H-M; }
function drawRow(r,isHead){
if(y<M+lh){ newPage(); }
var top=y;
for(var c=0;c<maxCols;c++){
var v=fmtCell(r[c]||'');
var maxCh=Math.max(3,Math.floor((colW-2*pad)/ (size*0.55)));
if(v.length>maxCh) v=v.slice(0,maxCh-1)+'…';
var x=M+c*colW;
if(isHead){
page.drawRectangle({x:x,y:top-lh+3,width:colW,height:lh,borderColor:PDFLib.rgb(0.83,0.87,0.93),color:PDFLib.rgb(0.93,0.95,0.98)});
}
page.drawText(v,{x:x+pad,y:top-11,size:size,font:isHead?bold:font,color:PDFLib.rgb(0.05,0.11,0.2)});
page.drawLine({start:{x:x,y:top-lh+3},end:{x:x,y:top+3},thickness:0.5,color:PDFLib.rgb(0.83,0.87,0.93)});
}
page.drawLine({start:{x:M,y:top-lh+3},end:{x:W-M,y:top-lh+3},thickness:0.5,color:PDFLib.rgb(0.83,0.87,0.93)});
y-=lh;
}
rows.forEach(function(r,i){ drawRow(r,i===0); });
var bytes=await doc.save();
var outName=fileName.replace(/\.(xlsx|xls|csv)$/i,'')+'-'+sheetName.replace(/[^A-Za-z0-9_-]+/g,'_')+'.pdf';
download(new Blob([bytes],{type:'application/pdf'}),outName);
document.getElementById('xpPages').textContent=doc.getPageCount();
document.getElementById('xpStat').textContent='Converted';
document.getElementById('xpOut').innerHTML='<p style="line-height:1.7"><b>Converted.</b> Your download should have started: <b>'+esc(outName)+'</b> — '
+rows.length+' rows, '+maxCols+' columns, '+doc.getPageCount()+' page'+(doc.getPageCount()===1?'':'s')+' (A4 landscape). '
+'Formulas are shown as their computed values; charts and exact Excel formatting were not carried over.</p>';
say('Done — your PDF is downloading.',true);
}catch(e){
say('Conversion failed: '+(e.message||'unknown error')+'.',false);
}
});
document.getElementById('xpClear').addEventListener('click',function(){
document.getElementById('xpFile').value='';
document.getElementById('xpSheet').innerHTML='<option value="">Load a file first</option>';
wb=null; rows=[]; sheetName='';
['xpRows','xpCols','xpPages','xpStat'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('xpPreview').innerHTML='';
document.getElementById('xpOut').innerHTML='';
say('',true);
});
})();