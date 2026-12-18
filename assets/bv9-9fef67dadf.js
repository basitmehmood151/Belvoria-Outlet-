/* Belvoria Batch 2 — Compress Image to 50KB */
(function(){
var items=[];
wireDrop("c50Drop","c50Files",function(files){
var imgs=files.filter(function(f){return /image\/(jpeg|png|webp)/.test(f.type);});
if(!imgs.length){msg("c50Msg",'Please add JPG, PNG or WebP images.',false);return;}
imgs.forEach(function(f){items.push({file:f,out:null,outName:'',url:URL.createObjectURL(f)});});
render();msg("c50Msg",imgs.length+' image(s) added. Adjust quality, then press Compress.',true);});
function render(){
var list=document.getElementById("c50List");list.innerHTML='';
var before=0;
items.forEach(function(it,i){before+=it.file.size;
var row=document.createElement('div');row.className='filerow';
row.innerHTML='<img src="'+it.url+'" alt=""><span class="nm">'+esc(it.file.name)+'</span><span class="sz">'+fmtBytes(it.file.size)+(it.out?' → <b style="color:#16a34a">'+fmtBytes(it.out.size)+'</b>':'')+'</span>';
var rm=document.createElement('button');rm.className='iconbtn';rm.textContent='✕';rm.title='Remove';
rm.onclick=function(){items.splice(i,1);render();};row.appendChild(rm);
if(it.out){var dl=document.createElement('button');dl.className='iconbtn';dl.textContent='↓';dl.title='Download compressed';
dl.onclick=function(){download(it.out,it.outName);};row.appendChild(dl);}
list.appendChild(row);});
document.getElementById("c50Count").textContent=items.length;
document.getElementById("c50Before").textContent=fmtBytes(before);
var outs=items.filter(function(i){return i.out;});
if(outs.length){var after=outs.reduce(function(s,i){return s+i.out.size;},0);
var orig=outs.reduce(function(s,i){return s+i.file.size;},0);
document.getElementById("c50After").textContent=fmtBytes(after);
document.getElementById("c50Saved").textContent=Math.max(0,Math.round((1-after/orig)*100))+'%';
document.getElementById("c50Zip").disabled=false;}
else{document.getElementById("c50After").textContent='—';
document.getElementById("c50Saved").textContent='—';
document.getElementById("c50Zip").disabled=true;}
}
document.getElementById("c50Quality").addEventListener('input',function(e){
document.getElementById("c50QVal").textContent=e.target.value;});
document.getElementById("c50Run").addEventListener('click',async function(){
if(!items.length){msg("c50Msg",'Add at least one image first.',false);return;}
msg("c50Msg",'Compressing…',true);
var q0=(parseInt(document.getElementById("c50Quality").value,10)||80)/100,
fmtSel=document.getElementById('c50Format').value,
maxW=parseInt(document.getElementById("c50Width").value,10)||0;
var targetBytes=(parseInt(document.getElementById("c50Target").value,10)||0)*1024;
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
msg("c50Msg",m,true);});
document.getElementById("c50Zip").addEventListener('click',async function(){
var outs=items.filter(function(i){return i.out;});if(!outs.length)return;
msg("c50Msg",'Loading ZIP library…',true);
try{await BelvoriaLibs.load('jszip');}catch(e){msg("c50Msg",'Could not load the ZIP library — check your connection and try again.',false);return;}
var zip=new JSZip();var used={};
outs.forEach(function(it){var n=it.outName;
if(used[n]){n=n.replace(/(\.[^.]+)$/,'-'+(++used[it.outName])+'$1');}
used[it.outName]=(used[it.outName]||0)+1;zip.file(n,it.out);});
var blob=await zip.generateAsync({type:'blob'});
download(blob,'belvoria-compressed-images.zip');toast('ZIP downloaded');});
document.getElementById("c50Clear").addEventListener('click',function(){
items=[];render();msg("c50Msg",'',true);});
})();