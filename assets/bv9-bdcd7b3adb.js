/* Belvoria Batch 3 shared helpers — PDF libraries, range parsing, compress engine */
var PDFJS_WORKER_URL='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
function bvPdfLib(){
if(window.PDFLib) return Promise.resolve(window.PDFLib);
return BelvoriaLibs.load('pdflib').then(function(){return window.PDFLib;});
}
function bvPdfJs(){
var p=window.pdfjsLib?Promise.resolve(window.pdfjsLib)
:BelvoriaLibs.load('pdfjs').then(function(){return window.pdfjsLib;});
return p.then(function(lib){
/* pdf.js 3.11 refuses getDocument entirely when workerSrc is empty —
even with disableWorker:true — so always set it (the fallback in
bvPdfDoc handles a worker that cannot actually load). */
try{if(!lib.GlobalWorkerOptions.workerSrc)lib.GlobalWorkerOptions.workerSrc=PDFJS_WORKER_URL;}catch(e){}
return lib;
});
}
async function bvPdfDoc(bytes){
var lib=await bvPdfJs();
try{
return await lib.getDocument({data:bytes}).promise;
}catch(e){
/* worker failed (offline / blocked) — render on the main thread instead */
return await lib.getDocument({data:bytes,disableWorker:true}).promise;
}
}
function bvParseRanges(str,max){
if(!str||!str.trim()) return null; /* null = all pages */
var out=[];
var parts=str.split(',');
for(var i=0;i<parts.length;i++){
var p=parts[i].trim();
if(!p) continue;
var m=p.match(/^(\d+)\s*-\s*(\d+)$/);
if(m){
var a=parseInt(m[1],10),b=parseInt(m[2],10);
if(a<1||b<1||a>max||b>max||a>b) throw new Error('Range "'+p+'" is outside 1\u2013'+max+'.');
for(var n=a;n<=b;n++) if(out.indexOf(n-1)<0) out.push(n-1);
}else if(/^\d+$/.test(p)){
var v=parseInt(p,10);
if(v<1||v>max) throw new Error('Page '+v+' is outside 1\u2013'+max+'.');
if(out.indexOf(v-1)<0) out.push(v-1);
}else{
throw new Error('Cannot read "'+p+'" \u2014 use pages like 1-3, 5, 7-9.');
}
}
out.sort(function(a,b){return a-b;});
return out;
}
function bvRenderJpeg(pdfDoc,pageNum,scale,quality){
return pdfDoc.getPage(pageNum).then(function(page){
var vp=page.getViewport({scale:scale});
var vp1=page.getViewport({scale:1});
var c=document.createElement('canvas');
c.width=Math.max(1,Math.round(vp.width));c.height=Math.max(1,Math.round(vp.height));
var ctx=c.getContext('2d');
ctx.fillStyle='#ffffff';ctx.fillRect(0,0,c.width,c.height);
return page.render({canvasContext:ctx,viewport:vp}).promise.then(function(){
return new Promise(function(res){c.toBlob(res,'image/jpeg',quality);});
}).then(function(blob){
return {blob:blob,ptW:vp1.width,ptH:vp1.height};
});
});
}
async function bvCompressPdf(bytes,targetBytes,scale0,q0,onProgress){
var pdfDoc=await bvPdfDoc(bytes);
var pages=pdfDoc.numPages;
var ladder,seen={},lad=[];
if(targetBytes>0){
ladder=[[scale0,q0],[1.5,0.7],[1.2,0.6],[0.9,0.5],[0.7,0.4],[0.5,0.3]];
}else{
ladder=[[scale0,q0]];
}
ladder.forEach(function(e){var k=e[0]+'|'+e[1];if(!seen[k]){seen[k]=1;lad.push(e);}});
ladder=lad;
var result=null;
for(var a=0;a<ladder.length;a++){
var sc=ladder[a][0],q=ladder[a][1];
var out=await PDFLib.PDFDocument.create();
for(var p=1;p<=pages;p++){
if(onProgress) onProgress(p,pages,a+1,ladder.length);
var r=await bvRenderJpeg(pdfDoc,p,sc,q);
if(!r.blob) throw new Error('Could not render page '+p+'.');
var jpg=await out.embedJpg(await r.blob.arrayBuffer());
var pg=out.addPage([r.ptW,r.ptH]);
pg.drawImage(jpg,{x:0,y:0,width:r.ptW,height:r.ptH});
await new Promise(function(res){setTimeout(res,0);});
}
var outBytes=await out.save();
result={bytes:outBytes,pages:pages,attempts:a+1};
if(targetBytes<=0||outBytes.length<=targetBytes) break;
}
result.targetHit=(targetBytes>0&&result.bytes.length<=targetBytes);
return result;
}
async function bvZipBlobs(files){
if(window.JSZip) return bvZipBuild(files);
await BelvoriaLibs.load('jszip');
return bvZipBuild(files);
}
async function bvZipBuild(files){
var zip=new JSZip();var used={};
files.forEach(function(f){
var n=f.name;var c=used[f.name]||0;
if(c>0){n=n.replace(/(\.[^.]+)$/,'-'+c+'$1');}
used[f.name]=c+1;zip.file(n,f.blob);
});
return zip.generateAsync({type:'blob'});
}