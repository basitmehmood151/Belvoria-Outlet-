/* Belvoria Batch 2 — Video to GIF Converter */
(function(){
var video=document.getElementById('vgVideo'), gifBlob=null, gifName='belvoria-animation.gif';
function say(m,ok){msg('vgMsg',m,ok);}
function setProg(pct,txt){
document.getElementById('vgProgWrap').style.display='block';
document.getElementById('vgProg').style.width=pct+'%';
document.getElementById('vgProgTxt').textContent=txt;
}
function seekTo(t){
return new Promise(function(res){
var done=false;
var to=setTimeout(function(){if(!done){done=true;res();}},1500);
video.onseeked=function(){if(!done){done=true;clearTimeout(to);res();}};
try{video.currentTime=t;}catch(e){clearTimeout(to);res();}
});
}
function loadGifJs(){
return new Promise(function(resolve){
if(window.GIF){resolve(true);return;}
var s=document.createElement('script');
s.src='https://cdnjs.cloudflare.com/ajax/libs/gif.js/0.2.0/gif.js';
var done=false;
var to=setTimeout(function(){if(!done){done=true;resolve(false);}},12000);
s.onload=function(){if(!done){done=true;clearTimeout(to);resolve(!!window.GIF);}};
s.onerror=function(){if(!done){done=true;clearTimeout(to);resolve(false);}};
document.head.appendChild(s);
});
}
/* Built-in fallback GIF encoder (LZW + 216 web-safe colors) — used when the
CDN encoder cannot load. Produces a real animated GIF that plays everywhere. */
function gifFallback(frames,w,h,delayCs){
var LEVELS=[0,51,102,153,204,255];
var pal=[];
for(var r=0;r<6;r++)for(var g=0;g<6;g++)for(var b=0;b<6;b++)pal.push([LEVELS[r],LEVELS[g],LEVELS[b]]);
function nearest(r,g,b){
var ri=Math.round(r/51);if(ri>5)ri=5;
var gi=Math.round(g/51);if(gi>5)gi=5;
var bi=Math.round(b/51);if(bi>5)bi=5;
return ri*36+gi*6+bi;
}
function lzw(indices,minCodeSize){
var clear=1<<minCodeSize, eoi=clear+1;
var bytes=[], cur=0, bits=0;
function emit(code,size){cur|=code<<bits;bits+=size;while(bits>=8){bytes.push(cur&255);cur>>=8;bits-=8;}}
var dict=new Map(), codeSize=minCodeSize+1, next=eoi+1;
emit(clear,codeSize);
var prefix=indices[0];
for(var i=1;i<indices.length;i++){
var k=indices[i], key=prefix*256+k;
if(dict.has(key)){prefix=dict.get(key);}
else{
emit(prefix,codeSize);
dict.set(key,next++);
if(next-1===(1<<codeSize)&&codeSize<12)codeSize++;
if(next>4095){emit(clear,codeSize);dict=new Map();codeSize=minCodeSize+1;next=eoi+1;}
prefix=k;
}
}
emit(prefix,codeSize);
emit(eoi,codeSize);
if(bits>0)bytes.push(cur&255);
return bytes;
}
var out=[];
function pushStr(s){for(var i=0;i<s.length;i++)out.push(s.charCodeAt(i));}
function push16(v){out.push(v&255);out.push((v>>8)&255);}
pushStr('GIF89a');
push16(w);push16(h);
out.push(0xF7);out.push(0);out.push(0);
for(var pi=0;pi<256;pi++){var c=pi<216?pal[pi]:[0,0,0];out.push(c[0]);out.push(c[1]);out.push(c[2]);}
out.push(0x21);out.push(0xFF);out.push(0x0B);pushStr('NETSCAPE2.0');
out.push(0x03);out.push(0x01);out.push(0x00);out.push(0x00);out.push(0x00);
for(var f=0;f<frames.length;f++){
var data=frames[f].data, idx=new Uint8Array(w*h);
for(var p=0;p<w*h;p++){idx[p]=nearest(data[p*4],data[p*4+1],data[p*4+2]);}
out.push(0x21);out.push(0xF9);out.push(0x04);out.push(0x04);
push16(delayCs);out.push(0);out.push(0);
out.push(0x2C);push16(0);push16(0);push16(w);push16(h);out.push(0x00);
out.push(0x08);
var comp=lzw(idx,8);
for(var o=0;o<comp.length;o+=255){var chunk=comp.slice(o,o+255);out.push(chunk.length);for(var ci=0;ci<chunk.length;ci++)out.push(chunk[ci]);}
out.push(0x00);
}
out.push(0x3B);
return new Blob([new Uint8Array(out)],{type:'image/gif'});
}
wireDrop('vgDrop','vgFile',function(files){
var f=files[0];
if(!f||f.type.indexOf('video/')!==0){say('Please add a video file (MP4, WebM or MOV).',false);return;}
if(f.size>100*1024*1024){say('That video is over 100 MB — trim it to a short clip first.',false);return;}
gifName=f.name.replace(/\.[^.]+$/,'')+'.gif';
video.src=URL.createObjectURL(f);
video.style.display='block';
video.onloadedmetadata=function(){
document.getElementById('vgEnd').value=Math.min(3,Math.max(0.5,video.duration||3)).toFixed(1);
document.getElementById('vgRun').disabled=false;
say('Video loaded ('+video.duration.toFixed(1)+' s) — pick start/end and press Convert to GIF.',true);
};
video.onerror=function(){say('That video could not be played in this browser. Try an MP4 (H.264) file.',false);};
});
document.getElementById('vgRun').addEventListener('click',async function(){
if(!video.src||!video.duration){say('Upload a video first.',false);return;}
var start=parseFloat(document.getElementById('vgStart').value)||0;
var end=parseFloat(document.getElementById('vgEnd').value)||0;
var fps=parseInt(document.getElementById('vgFps').value,10)||10;
var width=parseInt(document.getElementById('vgWidth').value,10)||480;
if(end<=start){say('End must be after Start.',false);return;}
if(start<0)start=0;
if(end>video.duration)end=video.duration;
if(end-start>10){say('Keep the clip to 10 seconds or less — GIFs are short by design.',false);return;}
var n=Math.max(2,Math.min(150,Math.round((end-start)*fps)));
var scale=width/video.videoWidth;
var h=Math.max(2,Math.round(video.videoHeight*scale));
if(h%2)h++;
var delayMs=Math.round(1000/fps);
var delayCs=Math.max(2,Math.round(100/fps));
document.getElementById('vgRun').disabled=true;
document.getElementById('vgDl').disabled=true;
setProg(2,'Reading frames…');
var canvas=document.createElement('canvas');canvas.width=width;canvas.height=h;
var ctx=canvas.getContext('2d');
var frames=[];
try{
for(var i=0;i<n;i++){
await seekTo(start+i/fps);
ctx.drawImage(video,0,0,width,h);
frames.push(ctx.getImageData(0,0,width,h));
setProg(2+Math.round(48*i/n),'Reading frames… '+(i+1)+' / '+n);
}
}catch(e){
say('Could not read frames from this video.',false);
document.getElementById('vgRun').disabled=false;
return;
}
setProg(55,'Loading GIF encoder…');
var useCdn=await loadGifJs();
var blob=null, encoderNote='';
if(useCdn&&window.GIF){
try{
blob=await new Promise(function(resolve,reject){
var gif=new GIF({workers:2,quality:10,width:width,height:h,
workerScript:'https://cdnjs.cloudflare.com/ajax/libs/gif.js/0.2.0/gif.worker.js'});
var tmp=document.createElement('canvas');tmp.width=width;tmp.height=h;
var tctx=tmp.getContext('2d');
frames.forEach(function(fr){tctx.putImageData(fr,0,0);gif.addFrame(tmp,{copy:true,delay:delayMs});});
gif.on('progress',function(p){setProg(55+Math.round(43*p),'Encoding GIF… '+Math.round(p*100)+'%');});
gif.on('finished',function(b){resolve(b);});
gif.on('abort',function(){reject(new Error('aborted'));});
gif.render();
});
encoderNote='high-quality encoder';
}catch(e){blob=null;}
}
if(!blob){
setProg(80,'Encoding with the built-in encoder…');
blob=gifFallback(frames,width,h,delayCs);
encoderNote='built-in encoder (CDN encoder unavailable — colors are simpler, the GIF still plays everywhere)';
}
gifBlob=blob;
var out=document.getElementById('vgOut');
out.innerHTML='';
var im=document.createElement('img');
im.src=URL.createObjectURL(blob);
im.alt='Your animated GIF';
im.style.cssText='max-width:100%;border-radius:8px';
out.appendChild(im);
var info=document.createElement('div');
info.style.cssText='font-size:13px;color:var(--muted);margin-top:8px';
info.textContent=n+' frames · '+width+' × '+h+' px · '+fmtBytes(blob.size)+' · '+encoderNote;
out.appendChild(info);
document.getElementById('vgDl').disabled=false;
document.getElementById('vgRun').disabled=false;
setProg(100,'Done');
say('GIF ready — '+fmtBytes(blob.size)+', '+n+' frames. Download it below.',true);
});
document.getElementById('vgDl').addEventListener('click',function(){
if(!gifBlob){say('Convert a clip first.',false);return;}
download(gifBlob,gifName);
say('GIF downloaded.',true);
});
document.getElementById('vgClear').addEventListener('click',function(){
video.removeAttribute('src');video.load();video.style.display='none';
gifBlob=null;
document.getElementById('vgRun').disabled=true;
document.getElementById('vgDl').disabled=true;
document.getElementById('vgProgWrap').style.display='none';
document.getElementById('vgOut').innerHTML='<span style="color:var(--muted);font-size:13.5px">Convert a clip to see your animated GIF here.</span>';
say('',true);
});
})();