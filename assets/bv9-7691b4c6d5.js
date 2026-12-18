/* Belvoria Batch 3 — Split PDF */
(function(){
var file=null, parts=[];
function say(m,ok){msg('spMsg',m,ok);}
function renderParts(){
var box=document.getElementById('spParts');box.innerHTML='';
parts.forEach(function(pt,i){
var row=document.createElement('div');row.className='filerow';
row.innerHTML='<span class="nm">'+esc(pt.name)+'</span><span class="sz">'+fmtBytes(pt.blob.size)+' · '+pt.count+' page(s)</span>';
var dl=document.createElement('button');dl.className='iconbtn';dl.textContent='↓';dl.title='Download this part';
dl.onclick=function(){download(pt.blob,pt.name);};
row.appendChild(dl);box.appendChild(row);
});
document.getElementById('spZip').disabled=!parts.length;
}
wireDrop('spDrop','spFile',async function(files){
var f=files[0];
if(!f||f.type!=='application/pdf'){say('Please add a PDF file.',false);return;}
file=f;parts=[];renderParts();
say('Reading PDF…',true);
try{
var lib=await bvPdfLib();
var doc=await lib.PDFDocument.load(await f.arrayBuffer(),{ignoreEncryption:true});
var n=doc.getPageCount();
document.getElementById('spInfo').textContent=n+' page(s) · '+fmtBytes(f.size)+' — choose a split mode and press Split PDF.';
say('PDF loaded. Choose how to split it.',true);
}catch(e){say('That PDF could not be read. Password-protected PDFs cannot be processed in the browser.',false);}
});
document.getElementById('spRun').addEventListener('click',async function(){
if(!file){say('Add a PDF file first.',false);return;}
say('Splitting…',true);
try{
var lib=await bvPdfLib();
var bytes=await file.arrayBuffer();
var doc=await lib.PDFDocument.load(bytes,{ignoreEncryption:true});
var total=doc.getPageCount();
var mode=document.getElementById('spMode').value;
var groups=[];
if(mode==='every'){
for(var i=0;i<total;i++) groups.push({name:file.name.replace(/\.pdf$/i,'')+'-page-'+(i+1)+'.pdf',idx:[i]});
}else{
var sel=null;
try{
sel=bvParseRanges(document.getElementById('spRanges').value,total);
}catch(err){
say('That range does not fit this PDF — it has only '+total+' page'+(total===1?'':'s')+': '+err.message+' Change the ranges, or pick "Every page" instead.',false);return;
}
if(!sel||!sel.length){say('Enter at least one page or range, e.g. 1-3, 5.',false);return;}
var cur=[sel[0]];
for(var k=1;k<sel.length;k++){
if(sel[k]===sel[k-1]+1){cur.push(sel[k]);}
else{groups.push({idx:cur.slice()});cur=[sel[k]];}
}
groups.push({idx:cur});
groups.forEach(function(g,j){
var a=g.idx[0]+1,b=g.idx[g.idx.length-1]+1;
g.name=file.name.replace(/\.pdf$/i,'')+'-pages-'+(a===b?a:a+'-'+b)+'.pdf';
});
}
parts=[];
for(var g=0;g<groups.length;g++){
var nd=await lib.PDFDocument.create();
var copied=await nd.copyPages(doc,groups[g].idx);
copied.forEach(function(p){nd.addPage(p);});
var out=await nd.save();
parts.push({name:groups[g].name,blob:new Blob([out],{type:'application/pdf'}),count:groups[g].idx.length});
}
renderParts();
say('Done — '+parts.length+' file(s) created. Download them one by one or as a ZIP.',true);
}catch(e){say('Split failed: '+e.message,false);}
});
document.getElementById('spZip').addEventListener('click',async function(){
if(!parts.length)return;
say('Building ZIP…',true);
try{
var blob=await bvZipBlobs(parts.map(function(pt){return {name:pt.name,blob:pt.blob};}));
download(blob,file.name.replace(/\.pdf$/i,'')+'-split.zip');
say('ZIP downloaded.',true);
}catch(e){say('Could not build the ZIP — check your connection and try again.',false);}
});
document.getElementById('spClear').addEventListener('click',function(){
file=null;parts=[];renderParts();
document.getElementById('spInfo').textContent='';say('',true);
});
})();