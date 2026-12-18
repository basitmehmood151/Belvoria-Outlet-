/* Belvoria Batch 5 — Reverse Image Search */
(function(){
function say(m,ok){msg('riMsg',m,ok);}
function fmtBytes(n){
if(n<1024) return n+' B';
if(n<1048576) return (n/1024).toFixed(1)+' KB';
return (n/1048576).toFixed(2)+' MB';
}
function aHash(img){
var c=document.createElement('canvas');c.width=8;c.height=8;
var x=c.getContext('2d');x.drawImage(img,0,0,8,8);
var d=x.getImageData(0,0,8,8).data;
var vals=[],avg=0;
for(var i=0;i<64;i++){var g=(d[i*4]*0.299+d[i*4+1]*0.587+d[i*4+2]*0.114);vals.push(g);avg+=g;}
avg/=64;
var bits='';
vals.forEach(function(v){bits+=v>=avg?'1':'0';});
var hex='';
for(var j=0;j<16;j++){hex+=parseInt(bits.slice(j*4,j*4+4),2).toString(16);}
return hex;
}
function analyse(file,dataUrl){
var img=new Image();
img.onload=function(){
var hash=aHash(img);
document.getElementById('riName').textContent=file.name||'sample image';
document.getElementById('riSize').textContent=fmtBytes(file.size||dataUrl.length);
document.getElementById('riDims').textContent=img.naturalWidth+' x '+img.naturalHeight+' px';
document.getElementById('riHash').textContent=hash;
document.getElementById('riOut').innerHTML='<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start">'
+'<img src="'+dataUrl+'" alt="Uploaded image" style="max-width:280px;max-height:280px;border:1px solid var(--border,#ddd);border-radius:8px">'
+'<div style="min-width:280px;flex:1"><p style="line-height:1.7"><b>Your image is ready to search.</b> Its fingerprint (perceptual hash) is <b>'+hash+'</b> — two copies of the same picture have the same hash, and a slightly edited copy has a very similar one.</p>'
+'<p style="line-height:1.7">Now pick a search service. Each one opens in a new tab — <b>upload the same image there</b> and the search runs on their service:</p>'
+'<div class="btnrow" style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0">'
+'<a class="btn primary" href="https://lens.google.com/" target="_blank" rel="noopener">Search on Google Lens</a>'
+'<a class="btn" href="https://tineye.com/" target="_blank" rel="noopener">Search on TinEye</a>'
+'<a class="btn" href="https://www.bing.com/images/searchbyimage/upload" target="_blank" rel="noopener">Search on Bing Visual</a></div>'
+'<p style="line-height:1.7;color:var(--muted);font-size:13px">Tip: Google Lens is best for finding where a photo appears online. TinEye is best for tracking exact copies of an image. Bing Visual is best for finding similar images and products.</p></div></div>';
say('Image ready — pick a search service below to search it.',true);
};
img.onerror=function(){say('That file could not be read as an image.',false);};
img.src=dataUrl;
}
document.getElementById('riFile').addEventListener('change',function(e){
var f=e.target.files&&e.target.files[0];
if(!f){return;}
if(!/^image\//.test(f.type)){say('Please choose an image file (JPG, PNG, WebP or GIF).',false);return;}
var r=new FileReader();
r.onload=function(){analyse(f,r.result);};
r.onerror=function(){say('The file could not be read.',false);};
r.readAsDataURL(f);
});
document.getElementById('riSample').addEventListener('click',function(){
var c=document.createElement('canvas');c.width=320;c.height=200;
var x=c.getContext('2d');
x.fillStyle='#2563eb';x.fillRect(0,0,320,200);
x.fillStyle='#f5f1e8';x.font='bold 44px sans-serif';x.textAlign='center';x.fillText('BELVORIA',160,90);
x.font='22px sans-serif';x.fillText('Sample image',160,130);
var dataUrl=c.toDataURL('image/png');
analyse({name:'belvoria-sample.png',size:dataUrl.length},dataUrl);
});
document.getElementById('riClear').addEventListener('click',function(){
document.getElementById('riFile').value='';
['riName','riSize','riDims','riHash'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('riOut').innerHTML='';say('',true);
});
})();