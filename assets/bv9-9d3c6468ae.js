/* Belvoria Batch 2 — SVG Converter */
(function(){
var svgText=null, svgName='image', svgImg=null, svgW=0, svgH=0;
var imgData=null, imgName='image', imgW=0, imgH=0, imgType='image/png';
function say(m,ok){msg('svMsg',m,ok);}
function tab(which){
document.getElementById('svPaneR').style.display=which==='r'?'block':'none';
document.getElementById('svPaneI').style.display=which==='i'?'block':'none';
document.getElementById('svTabR').className='btn'+(which==='r'?' primary':'');
document.getElementById('svTabI').className='btn'+(which==='i'?' primary':'');
}
document.getElementById('svTabR').addEventListener('click',function(){tab('r');});
document.getElementById('svTabI').addEventListener('click',function(){tab('i');});
wireDrop('svDrop','svFile',function(files){
var f=files[0];
if(!f){return;}
if(!/\.svg$/i.test(f.name)&&f.type!=='image/svg+xml'){say('Please add an .svg file.',false);return;}
svgName=f.name.replace(/\.svg$/i,'');
var r=new FileReader();
r.onload=function(){
svgText=r.result;
var blob=new Blob([svgText],{type:'image/svg+xml'});
var url=URL.createObjectURL(blob);
var im=new Image();
im.onload=function(){
svgImg=im;svgW=im.naturalWidth||1024;svgH=im.naturalHeight||1024;
var prev=document.getElementById('svPrev');prev.innerHTML='';
var show=document.createElement('img');
show.src=url;show.style.cssText='max-width:100%;max-height:300px';
prev.appendChild(show);
var info=document.createElement('div');
info.style.cssText='font-size:13px;color:var(--muted);margin-top:8px';
info.textContent='SVG loaded — '+svgW+' × '+svgH+' px. Pick a width and format, then Rasterize.';
prev.appendChild(info);
document.getElementById('svGo').disabled=false;
say('SVG loaded.',true);
};
im.onerror=function(){say('That SVG could not be rendered. SVGs with external images or fonts may not rasterize in the browser.',false);};
im.src=url;
};
r.readAsText(f);
});
document.getElementById('svGo').addEventListener('click',function(){
if(!svgImg){say('Upload an SVG first.',false);return;}
var w=parseInt(document.getElementById('svWidth').value,10)||1024;
var fmt=document.getElementById('svFmt').value;
var h=Math.max(1,Math.round(w*svgH/svgW));
var c=document.createElement('canvas');c.width=w;c.height=h;
var ctx=c.getContext('2d');
if(fmt==='image/jpeg'){ctx.fillStyle='#ffffff';ctx.fillRect(0,0,w,h);}
ctx.drawImage(svgImg,0,0,w,h);
var ext=fmt==='image/png'?'png':'jpg';
c.toBlob(function(blob){
if(!blob){say('Could not rasterize this SVG in this browser.',false);return;}
download(blob,svgName+'-'+w+'px.'+ext);
say('Downloaded — '+w+' × '+h+' px '+ext.toUpperCase()+'.',true);
},fmt,0.92);
});
document.getElementById('svClear').addEventListener('click',function(){
svgText=null;svgImg=null;
document.getElementById('svGo').disabled=true;
document.getElementById('svPrev').innerHTML='<span style="color:var(--muted);font-size:13.5px">Upload an SVG to see it here.</span>';
say('',true);
});
wireDrop('svDrop2','svFile2',function(files){
var f=files[0];
if(!f||!/image\/(jpeg|png|webp)/.test(f.type)){say('Please add a JPG, PNG or WebP image.',false);return;}
imgType=f.type;imgName=f.name.replace(/\.[^.]+$/,'');
var r=new FileReader();
r.onload=function(){
imgData=r.result;
var im=new Image();
im.onload=function(){
imgW=im.naturalWidth;imgH=im.naturalHeight;
var prev=document.getElementById('svPrev2');prev.innerHTML='';
var show=document.createElement('img');
show.src=imgData;show.style.cssText='max-width:100%;max-height:300px';
prev.appendChild(show);
var info=document.createElement('div');
info.style.cssText='font-size:13px;color:var(--muted);margin-top:8px';
info.textContent='Image loaded — '+imgW+' × '+imgH+' px. Press Make SVG to wrap it in an SVG file.';
prev.appendChild(info);
document.getElementById('svGo2').disabled=false;
say('Image loaded.',true);
};
im.onerror=function(){say('That image could not be loaded.',false);};
im.src=imgData;
};
r.readAsDataURL(f);
});
document.getElementById('svGo2').addEventListener('click',function(){
if(!imgData){say('Upload an image first.',false);return;}
var svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+imgW+'" height="'+imgH+'" viewBox="0 0 '+imgW+' '+imgH+'"><image href="'+imgData+'" width="'+imgW+'" height="'+imgH+'"/></svg>';
download(new Blob([svg],{type:'image/svg+xml'}),imgName+'.svg');
say('SVG downloaded — your image embedded at '+imgW+' × '+imgH+' px.',true);
});
document.getElementById('svClear2').addEventListener('click',function(){
imgData=null;
document.getElementById('svGo2').disabled=true;
document.getElementById('svPrev2').innerHTML='<span style="color:var(--muted);font-size:13.5px">Upload an image to see it inside an SVG here.</span>';
say('',true);
});
})();