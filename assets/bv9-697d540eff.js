/* Belvoria Batch 6 — AI Image Detector */
(function(){
function say(m,ok){msg('aiMsg',m,ok);}
var fileBytes=null, fileName='', imgEl=null, elaScore=null, exifInfo=null;
function readExif(bytes){
// Minimal JPEG EXIF reader: returns {present, tags} for the common ASCII tags.
var out={present:false,tags:{}};
if(bytes.length<4||bytes[0]!==0xFF||bytes[1]!==0xD8) return out;
var off=2;
while(off+4<bytes.length){
if(bytes[off]!==0xFF){ break; }
var marker=bytes[off+1];
var len=(bytes[off+2]<<8)|bytes[off+3];
if(marker===0xE1&&len>8){
var seg=bytes.slice(off+4,off+2+len);
var head=String.fromCharCode.apply(null,Array.from(seg.slice(0,6)));
if(head.indexOf('Exif')===0){
var tiff=6;
var le=seg[tiff]===0x49&&seg[tiff+1]===0x49;
function u16(p){ return le? (seg[p]|(seg[p+1]<<8)) : ((seg[p]<<8)|seg[p+1]); }
function u32(p){ return le? (seg[p]|(seg[p+1]<<8)|(seg[p+2]<<16)|(seg[p+3]<<24)) : ((seg[p]<<24)|(seg[p+1]<<16)|(seg[p+2]<<8)|seg[p+3]); }
var ifdOff=tiff+u32(tiff+4);
var n=u16(ifdOff);
var names={0x010F:'Camera make',0x0110:'Camera model',0x0131:'Software',0x0132:'Date',0x8298:'Copyright',0x010E:'Description'};
for(var i=0;i<n;i++){
var e=ifdOff+2+i*12;
var tag=u16(e), type=u16(e+2), cnt=u32(e+4);
if(!names[tag]) continue;
var valOff=(type===2&&cnt<=4)? e+8 : tiff+u32(e+8);
var s='';
for(var k=0;k<cnt;k++){ var c=seg[valOff+k]; if(!c) break; s+=String.fromCharCode(c); }
out.tags[names[tag]]=s;
}
out.present=true;
return out;
}
}
if(marker===0xDA) break;
off+=2+len;
}
return out;
}
async function runEla(){
// Error-level analysis: recompress at JPEG 0.9 and amplify the difference.
var cv=document.createElement('canvas');
var w=imgEl.naturalWidth, h=imgEl.naturalHeight;
var s=Math.min(1,720/Math.max(w,h));
cv.width=Math.max(1,Math.round(w*s)); cv.height=Math.max(1,Math.round(h*s));
var ctx=cv.getContext('2d');
ctx.drawImage(imgEl,0,0,cv.width,cv.height);
var orig=ctx.getImageData(0,0,cv.width,cv.height);
var dataUrl=cv.toDataURL('image/jpeg',0.9);
var im2=new Image();
await new Promise(function(res,rej){ im2.onload=res; im2.onerror=rej; im2.src=dataUrl; });
ctx.drawImage(im2,0,0,cv.width,cv.height);
var recomp=ctx.getImageData(0,0,cv.width,cv.height);
var outCv=document.getElementById('aiEla');
outCv.width=cv.width; outCv.height=cv.height;
var octx=outCv.getContext('2d');
var out=octx.createImageData(cv.width,cv.height);
var sum=0, sumSq=0, n=cv.width*cv.height;
for(var i=0;i<orig.data.length;i+=4){
var d=Math.abs(orig.data[i]-recomp.data[i])+Math.abs(orig.data[i+1]-recomp.data[i+1])+Math.abs(orig.data[i+2]-recomp.data[i+2]);
d=Math.min(255,d*8);
out.data[i]=d; out.data[i+1]=d; out.data[i+2]=d; out.data[i+3]=255;
sum+=d; sumSq+=d*d;
}
octx.putImageData(out,0,0);
var mean=sum/n;
var sd=Math.sqrt(Math.max(0,sumSq/n-mean*mean));
outCv.style.display='block';
return {mean:mean,sd:sd};
}
function computeLikelihood(){
if(!imgEl) return;
var tells=[];
document.querySelectorAll('#aiTells input[type="checkbox"]:checked').forEach(function(c){tells.push(c.value);});
var score=0, evidence=[];
if(exifInfo&&exifInfo.present){
var soft=exifInfo.tags['Software']||'';
if(/photoshop|lightroom|camera raw/i.test(soft)){ score-=1; evidence.push('EXIF names editing software ('+soft+') — a real photo that was edited.'); }
else if(exifInfo.tags['Camera make']||exifInfo.tags['Camera model']){ score-=2; evidence.push('EXIF names a real camera ('+((exifInfo.tags['Camera make']||'')+' '+(exifInfo.tags['Camera model']||'')).trim()+').'); }
else { evidence.push('EXIF data is present but names no camera.'); }
}else{
score+=1; evidence.push('No EXIF data — common for AI-generated images, but also for images stripped by social apps and screenshots.');
}
if(elaScore){
if(elaScore.sd<8){ score+=2; evidence.push('Error-level analysis is very uniform (spread '+elaScore.sd.toFixed(1)+') — AI images often compress evenly, with few artefacts.'); }
else if(elaScore.sd<18){ score+=0; evidence.push('Error-level analysis looks mixed (spread '+elaScore.sd.toFixed(1)+') — neither clearly photographic nor clearly synthetic.'); }
else { score-=1; evidence.push('Error-level analysis is varied (spread '+elaScore.sd.toFixed(1)+') — typical of a real camera photo.'); }
}
if(tells.length){
score+=Math.min(4,tells.length);
evidence.push(tells.length+' AI tell'+(tells.length===1?'':'s')+' ticked: '+tells.join(', ')+'.');
}else{
evidence.push('No AI tells ticked.');
}
var band, label;
if(score<=-1){ band='Low'; label='Low likelihood this image is AI-generated.'; }
else if(score<=1){ band='Unclear'; label='Unclear — the evidence does not point either way.'; }
else if(score<=3){ band='Medium'; label='Medium likelihood this image is AI-generated.'; }
else { band='High'; label='High likelihood this image is AI-generated.'; }
document.getElementById('aiLike').textContent=band;
document.getElementById('aiOut').innerHTML='<p style="line-height:1.7"><b>'+esc(label)+'</b> This is a likelihood from the evidence below — <b>not a verdict</b>. No free tool can definitively prove an image is AI-generated.</p>'
+'<table><tr><th colspan="2">Evidence</th></tr>'
+evidence.map(function(e){return '<tr><td>'+esc(e)+'</td></tr>';}).join('')
+'</table>';
}
document.getElementById('aiFile').addEventListener('change',async function(e){
var f=e.target.files&&e.target.files[0];
if(!f) return;
fileName=f.name;
try{
fileBytes=await bvReadBytes(f);
var url=URL.createObjectURL(f);
var im=new Image();
im.onload=async function(){
imgEl=im;
var iv=document.getElementById('aiImg');
iv.src=url; iv.style.display='block';
document.getElementById('aiDim').textContent=im.naturalWidth+' × '+im.naturalHeight+' px';
document.getElementById('aiSize').textContent=fmtBytes(f.size);
exifInfo=readExif(fileBytes);
document.getElementById('aiExif').textContent=exifInfo.present?'Present':'None found';
var metaHtml='<table><tr><th colspan="2">Metadata</th></tr>'
+'<tr><td><b>File name</b></td><td>'+esc(fileName)+'</td></tr>'
+'<tr><td><b>Format</b></td><td>'+esc(f.type||'unknown')+'</td></tr>'
+'<tr><td><b>Dimensions</b></td><td>'+im.naturalWidth+' × '+im.naturalHeight+' px</td></tr>'
+'<tr><td><b>File size</b></td><td>'+fmtBytes(f.size)+'</td></tr>';
if(exifInfo.present){
var tags=Object.keys(exifInfo.tags);
if(tags.length){
tags.forEach(function(k){ metaHtml+='<tr><td><b>'+esc(k)+'</b></td><td>'+esc(exifInfo.tags[k])+'</td></tr>'; });
}else{
metaHtml+='<tr><td><b>EXIF</b></td><td>Present, but no camera or software tags were found.</td></tr>';
}
}else{
metaHtml+='<tr><td><b>EXIF</b></td><td>None found — common for AI images, screenshots and social-app downloads.</td></tr>';
}
metaHtml+='</table>';
document.getElementById('aiMeta').innerHTML=metaHtml;
say('Image loaded — running error-level analysis...',true);
try{
elaScore=await runEla();
document.getElementById('aiElaNote').textContent='Error-level analysis (below): bright, even areas mean the image recompressed evenly; patchy areas mean real camera artefacts. AI images often look unusually even.';
}catch(err){
elaScore=null;
document.getElementById('aiElaNote').textContent='Error-level analysis could not be run on this image.';
}
computeLikelihood();
say('Done — see the metadata, the analysis and the likelihood.',true);
};
im.onerror=function(){ say('That file could not be read as an image.',false); };
im.src=url;
}catch(err){ say(err.message||'Could not read that file.',false); }
});
document.getElementById('aiRun').addEventListener('click',function(){
if(!imgEl){say('Choose an image first.',false);return;}
computeLikelihood();
say('Likelihood updated from the current evidence.',true);
});
document.getElementById('aiVerdict').addEventListener('click',function(){
if(!imgEl){say('Choose an image first.',false);return;}
computeLikelihood();
say('Likelihood updated from the current evidence.',true);
});
document.getElementById('aiClear').addEventListener('click',function(){
document.getElementById('aiFile').value='';
document.querySelectorAll('#aiTells input[type="checkbox"]').forEach(function(c){c.checked=false;});
fileBytes=null; imgEl=null; elaScore=null; exifInfo=null;
document.getElementById('aiImg').style.display='none';
document.getElementById('aiEla').style.display='none';
document.getElementById('aiElaNote').textContent='';
['aiLike','aiExif','aiDim','aiSize'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('aiMeta').innerHTML='';
document.getElementById('aiOut').innerHTML='';
say('',true);
});
})();