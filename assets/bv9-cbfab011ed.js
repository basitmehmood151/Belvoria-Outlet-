/* Belvoria Batch 2 — Favicon Generator */
(function(){
var img=null, imgName='favicon', pngs={};
function say(m,ok){msg('fvMsg',m,ok);}
async function buildPngs(){
var sizes=[];
document.querySelectorAll('.fvSize:checked').forEach(function(c){sizes.push(parseInt(c.value,10));});
if(!img){return;}
if(!sizes.length){say('Pick at least one size.',false);return;}
pngs={};
var prev=document.getElementById('fvPreview');prev.innerHTML='';
for(var i=0;i<sizes.length;i++){
var s=sizes[i];
var c=document.createElement('canvas');c.width=s;c.height=s;
var ctx=c.getContext('2d');
if(document.getElementById('fvBg').value==='white'){ctx.fillStyle='#ffffff';ctx.fillRect(0,0,s,s);}
var side=Math.min(img.naturalWidth,img.naturalHeight);
var sx=(img.naturalWidth-side)/2, sy=(img.naturalHeight-side)/2;
ctx.drawImage(img,sx,sy,side,side,0,0,s,s);
var blob=await new Promise(function(r){c.toBlob(r,'image/png');});
pngs[s]=blob;
var wrap=document.createElement('span');
wrap.style.cssText='text-align:center;font-size:12px;color:var(--muted)';
var im=document.createElement('img');
im.src=URL.createObjectURL(blob);im.width=s;im.height=s;
im.style.cssText='display:block;border:1px solid var(--border);border-radius:4px;background:'+(document.getElementById('fvBg').value==='white'?'#fff':'repeating-conic-gradient(#ddd 0% 25%, #fff 0% 50%) 0 0/12px 12px');
wrap.appendChild(im);
wrap.appendChild(document.createTextNode(s+' × '+s));
prev.appendChild(wrap);
}
document.getElementById('fvIco').disabled=false;
document.getElementById('fvZip').disabled=false;
say('Preview ready — download the .ico or the PNGs below.',true);
}
wireDrop('fvDrop','fvFile',async function(files){
var f=files[0];
if(!f||!/image\/(jpeg|png|webp)/.test(f.type)){say('Please add a JPG, PNG or WebP image.',false);return;}
try{
var loaded=await loadImage(f);
img=loaded.img;imgName=f.name.replace(/\.[^.]+$/,'');
say('Image loaded — building previews…',true);
await buildPngs();
}catch(e){say('That image could not be loaded.',false);}
});
document.querySelectorAll('.fvSize').forEach(function(c){c.addEventListener('change',buildPngs);});
document.getElementById('fvBg').addEventListener('change',buildPngs);
document.getElementById('fvIco').addEventListener('click',async function(){
var sizes=Object.keys(pngs).map(function(k){return parseInt(k,10);}).sort(function(a,b){return a-b;});
if(!sizes.length){say('Upload an image first.',false);return;}
var bufs=[];
for(var i=0;i<sizes.length;i++){bufs.push(await pngs[sizes[i]].arrayBuffer());}
var total=6+16*sizes.length, off=total;
bufs.forEach(function(b){total+=b.byteLength;});
var out=new Uint8Array(total);
var dv=new DataView(out.buffer);
dv.setUint16(0,0,true);dv.setUint16(2,1,true);dv.setUint16(4,sizes.length,true);
var pos=6;
for(var j=0;j<sizes.length;j++){
var s=sizes[j];
dv.setUint8(pos, s>=256?0:s);dv.setUint8(pos+1, s>=256?0:s);
dv.setUint8(pos+2,0);dv.setUint8(pos+3,0);
dv.setUint16(pos+4,1,true);dv.setUint16(pos+6,32,true);
dv.setUint32(pos+8,bufs[j].byteLength,true);dv.setUint32(pos+12,off,true);
off+=bufs[j].byteLength;pos+=16;
}
for(var k=0;k<bufs.length;k++){out.set(new Uint8Array(bufs[k]),pos);pos+=bufs[k].byteLength;}
download(new Blob([out],{type:'image/x-icon'}),'favicon.ico');
say('favicon.ico downloaded — '+sizes.join(', ')+' px inside.',true);
});
document.getElementById('fvZip').addEventListener('click',async function(){
var sizes=Object.keys(pngs);
if(!sizes.length){say('Upload an image first.',false);return;}
say('Loading ZIP library…',true);
try{await BelvoriaLibs.load('jszip');}catch(e){say('Could not load the ZIP library — check your connection and try again.',false);return;}
var zip=new JSZip();
sizes.forEach(function(s){zip.file('favicon-'+s+'x'+s+'.png',pngs[s]);});
var blob=await zip.generateAsync({type:'blob'});
download(blob,'belvoria-favicons.zip');toast('PNGs downloaded');
});
document.getElementById('fvClear').addEventListener('click',function(){
img=null;pngs={};
document.getElementById('fvPreview').innerHTML='<span style="color:var(--muted);font-size:13.5px">Upload an image to see your favicon at real size.</span>';
document.getElementById('fvIco').disabled=true;
document.getElementById('fvZip').disabled=true;
say('',true);
});
})();