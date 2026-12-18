/* Belvoria Batch 2 — Compress Image to 1MB */
(function(){
var items=[];
wireDrop("c1mbDrop","c1mbFiles",function(files){
var imgs=files.filter(function(f){return /image\/(jpeg|png|webp)/.test(f.type);});
if(!imgs.length){msg("c1mbMsg",'Please add JPG, PNG or WebP images.',false);return;}
imgs.forEach(function(f){items.push({file:f,out:null,outName:'',url:URL.createObjectURL(f)});});
render();msg("c1mbMsg",imgs.length+' image(s) added. Adjust quality, then press Compress.',true);});
function render(){
var list=document.getElementById("c1mbList");list.innerHTML='';
var before=0;
items.forEach(function(it,i){before+=it.file.size;
var row=document.createElement('div');row.className='filerow';
row.innerHTML='<img src="'+it.url+'" alt=""><span class="nm">'+esc(it.file.name)+'</span><span class="sz">'+fmtBytes(it.file.size)+(it.out?' → <b style="color:#16a34a">'+fmtBytes(it.out.size)+'</b>':'')+'</span>';
var rm=document.createElement('button');rm.className='iconbtn';rm.textContent='✕';rm.title='Remove';
rm.onclick=function(){items.splice(i,1);render();};row.appendChild(rm);
if(it.out){var dl=document.createElement('button');dl.className='iconbtn';dl.textContent='↓';dl.title='Download compressed';
dl.onclick=function(){download(it.out,it.outName);};row.appendChild(dl);}
list.appendChild(row);});
document.getElementById("c1mbCount").textContent=items.length;
document.getElementById("c1mbBefore").textContent=fmtBytes(before);
var outs=items.filter(function(i){return i.out;});
if(outs.length){var after=outs.reduce(function(s,i){return s+i.out.size;},0);
var orig=outs.reduce(function(s,i){return s+i.file.size;},0);
document.getElementById("c1mbAfter").textContent=fmtBytes(after);
document.getElementById("c1mbSaved").textContent=Math.max(0,Math.round((1-after/orig)*100))+'%';
document.getElementById("c1mbZip").disabled=false;}
else{document.getElementById("c1mbAfter").textContent='—';
document.getElementById("c1mbSaved").textContent='—';
document.getElementById("c1mbZip").disabled=true;}
}
document.getElementById("c1mbQuality").addEventListener('input',function(e){
document.getElementById("c1mbQVal").textContent=e.target.value;});
document.getElementById("c1mbRun").addEventListener('click',async function(){
if(!items.length){msg("c1mbMsg",'Add at least one image first.',false);return;}
msg("c1mbMsg",'Compressing…',true);
var q0=(parseInt(document.getElementById("c1mbQuality").value,10)||80)/100,
fmtSel=document.getElementById('c1mbFormat').value,
maxW=parseInt(document.getElementById("c1mbWidth").value,10)||0;
var targetBytes=(parseInt(document.getElementById("c1mbTarget").value,10)||0)*1024;
var missed=0;
for(var k=0;k<items.length;k++){
var it=items[k];
try{
var loaded=await loadImage(it.file);
var img=loaded.img;
var w=img.naturalWidth,h=img.naturalHeight;
if(maxW&&w>maxW){h=Math.round(h*maxW/w);w=maxW;}
var c=document.createElement('canvas');c.width=w;c.height=h;
c.getContext('2d').drawImage(img,0,0,w,h);
let type=fmtSel==='auto'?it.file.type:fmtSel;
if(targetBytes>0&&type==='image/png')type='image/jpeg';
var q=q0;
var blob=await new Promise(function(r){c.toBlob(r,type,q);});
if(targetBytes>0&&blob&&blob.size>targetBytes&&type!=='image/png'){
var lo=0.05,hi=q,best=blob;
for(var i=0;i<7;i++){
var mid=(lo+hi)/2;
var b=await new Promise(function(r){c.toBlob(r,type,mid);});
if(!b)break;
if(b.size<=targetBytes){best=b;lo=mid;}else{hi=mid;}
if(b.size<=targetBytes&&b.size>targetBytes*0.92)break;
}
blob=best;
}
if(blob){it.out=blob;
var ext=type==='image/png'?'png':type==='image/webp'?'webp':'jpg';
it.outName=it.file.name.replace(/\.[^.]+$/,'')+'-compressed.'+ext;
if(targetBytes>0&&blob.size>targetBytes)missed++;}
}catch(e){/* skip broken file */}
}
render();
var m='Done — download files individually or grab the ZIP.';
if(missed){m+=' '+missed+' file(s) could not reach the target size even at the lowest quality — try a smaller max width.';}
msg("c1mbMsg",m,true);});
document.getElementById("c1mbZip").addEventListener('click',async function(){
var outs=items.filter(function(i){return i.out;});if(!outs.length)return;
msg("c1mbMsg",'Loading ZIP library…',true);
try{await BelvoriaLibs.load('jszip');}catch(e){msg("c1mbMsg",'Could not load the ZIP library — check your connection and try again.',false);return;}
var zip=new JSZip();var used={};
outs.forEach(function(it){var n=it.outName;
if(used[n]){n=n.replace(/(\.[^.]+)$/,'-'+(++used[it.outName])+'$1');}
used[it.outName]=(used[it.outName]||0)+1;zip.file(n,it.out);});
var blob=await zip.generateAsync({type:'blob'});
download(blob,'belvoria-compressed-images.zip');toast('ZIP downloaded');});
document.getElementById("c1mbClear").addEventListener('click',function(){
items=[];render();msg("c1mbMsg",'',true);});
})();