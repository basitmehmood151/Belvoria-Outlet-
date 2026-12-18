/* Belvoria Batch 6 — Face Shape Detector */
(function(){
function say(m,ok){msg('fsMsg',m,ok);}
var imgEl=null, fileName='';
function drawBase(){
var cv=document.getElementById('fsCanvas');
var ctx=cv.getContext('2d');
ctx.clearRect(0,0,cv.width,cv.height);
ctx.fillStyle='#eef2f9'; ctx.fillRect(0,0,cv.width,cv.height);
if(!imgEl) return;
var s=Math.min(cv.width/imgEl.naturalWidth,cv.height/imgEl.naturalHeight);
var w=imgEl.naturalWidth*s, h=imgEl.naturalHeight*s;
var ox=(cv.width-w)/2, oy=(cv.height-h)/2;
ctx.drawImage(imgEl,ox,oy,w,h);
return {ox:ox,oy:oy,s:s};
}
document.getElementById('fsFile').addEventListener('change',function(e){
var f=e.target.files&&e.target.files[0];
if(!f) return;
fileName=f.name;
var url=URL.createObjectURL(f);
var im=new Image();
im.onload=function(){
imgEl=im;
drawBase();
document.getElementById('fsFace').textContent='Photo loaded';
document.getElementById('fsMethod').textContent='Not measured yet';
say('Photo loaded. Click Detect face.',true);
URL.revokeObjectURL(url);
};
im.onerror=function(){ say('That file could not be read as an image.',false); };
im.src=url;
});
document.getElementById('fsRun').addEventListener('click',async function(){
if(!imgEl){say('Choose a photo first.',false);return;}
say('Trying the browser\u2019s built-in face detection...',true);
document.getElementById('fsOut').innerHTML='';
var box=drawBase();
if(!('FaceDetector' in window)){
document.getElementById('fsFace').textContent='Not available';
document.getElementById('fsMethod').textContent='Manual guide';
document.getElementById('fsOut').innerHTML='<p style="line-height:1.7">Automatic face detection is <b>not available in this browser</b> — it is a built-in feature only some browsers (mainly Chrome on Android and ChromeOS) provide, and it does not exist in desktop Chrome (Windows, macOS or Linux), and there is no free service to replace it. Use the manual check below: measure your forehead, cheekbones and jawline with a tape or a ruler on the photo, and answer the five questions. The tool will suggest a likely shape from your answers.</p>';
say('Automatic detection is not available in this browser — use the manual check below.',false);
return;
}
try{
var det=new FaceDetector({fastMode:true});
var faces=await det.detect(document.getElementById('fsCanvas'));
if(!faces||!faces.length){
document.getElementById('fsFace').textContent='No face found';
document.getElementById('fsMethod').textContent='Manual guide';
document.getElementById('fsOut').innerHTML='<p style="line-height:1.7">No face was found in this photo. Use a front-facing, well-lit photo with the whole face visible, or use the manual check below.</p>';
say('No face was found in this photo.',false);
return;
}
var f=faces[0].boundingBox;
var cv=document.getElementById('fsCanvas');
var ctx=cv.getContext('2d');
var x=box.ox+f.x*box.s, y=box.oy+f.y*box.s, w=f.width*box.s, h=f.height*box.s;
ctx.strokeStyle='#16a34a'; ctx.lineWidth=3;
ctx.strokeRect(x,y,w,h);
ctx.fillStyle='#16a34a';
ctx.font='bold 13px sans-serif';
ctx.fillText('Face detected',x,y-6);
var ratio=f.height/Math.max(1,f.width);
document.getElementById('fsFace').textContent='Yes (1 face)';
document.getElementById('fsRatio').textContent=ratio.toFixed(2)+' : 1';
document.getElementById('fsMethod').textContent='Browser FaceDetector';
var interp=ratio>=1.35?'The face is noticeably longer than wide.':(ratio>=1.15?'The face is a little longer than wide.':(ratio>=0.95?'The face is about as long as wide.':'The face is wider than long.'));
document.getElementById('fsOut').innerHTML='<p style="line-height:1.7"><b>Measured:</b> face box '+Math.round(f.width)+' × '+Math.round(f.height)+' px — length ÷ width = <b>'+ratio.toFixed(2)+'</b>. '+esc(interp)
+' That is only one measurement: a face shape also depends on the forehead, cheekbones, jawline and chin, which this box does not measure. Answer the five questions below for a fuller suggestion.</p>';
say('Face detected — see the box and the measurement.',true);
}catch(e){
document.getElementById('fsFace').textContent='Not available';
document.getElementById('fsMethod').textContent='Manual guide';
document.getElementById('fsOut').innerHTML='<p style="line-height:1.7">Automatic face detection failed in this browser ('+esc(e.message||'unknown error')+'). Use the manual check below instead.</p>';
say('Automatic detection failed — use the manual check below.',false);
}
});
document.getElementById('fsQuiz').addEventListener('click',function(){
var q1=document.getElementById('fsQ1').value,
q2=document.getElementById('fsQ2').value,
q3=document.getElementById('fsQ3').value,
q4=document.getElementById('fsQ4').value,
q5=document.getElementById('fsQ5').value;
if(!q1||!q2||!q3||!q4||!q5){
document.getElementById('fsQuizOut').innerHTML='<p class="msg err">Answer all five questions first.</p>';
return;
}
var scores={Oval:0,Round:0,Square:0,Heart:0,Oblong:0,Diamond:0};
if(q1==='long'){scores.Oblong+=2;scores.Oval+=1;}
if(q1==='equal'){scores.Round+=2;scores.Square+=1;scores.Oval+=1;}
if(q1==='wide'){scores.Round+=2;}
if(q2==='fore'){scores.Heart+=2;scores.Oval+=1;}
if(q2==='equal'){scores.Oval+=1;scores.Square+=1;scores.Round+=1;}
if(q2==='jaw'){scores.Square+=1;}
if(q3==='pointed'){scores.Heart+=2;scores.Diamond+=1;}
if(q3==='round'){scores.Round+=2;scores.Oval+=1;}
if(q3==='square'){scores.Square+=2;}
if(q4==='high'){scores.Diamond+=2;scores.Heart+=1;}
if(q4==='soft'){scores.Round+=1;scores.Oval+=1;}
if(q4==='wide'){scores.Diamond+=2;scores.Square+=1;}
if(q5==='sharp'){scores.Square+=1;scores.Diamond+=1;}
if(q5==='soft'){scores.Round+=2;scores.Oval+=1;}
if(q5==='strong'){scores.Square+=2;}
var best=null, bestN=-1, second=null, secondN=-1;
Object.keys(scores).forEach(function(k){
if(scores[k]>bestN){second=best;secondN=bestN;best=k;bestN=scores[k];}
else if(scores[k]>secondN){second=k;secondN=scores[k];}
});
var notes={
Oval:'Balanced proportions — forehead and jawline similar, face a little longer than wide. Most hairstyles suit it.',
Round:'Full cheeks, soft jawline, face about as long as wide. Longer styles add definition.',
Square:'Strong, wide jawline and a square chin. Softer, layered styles balance the angles.',
Heart:'Wider forehead, narrower pointed chin. Styles that add width at the jawline suit it.',
Oblong:'Noticeably longer than wide, with a straight cheek line. Shorter styles and volume at the sides suit it.',
Diamond:'Narrow forehead and jawline with wide, prominent cheekbones. Styles that soften the cheekbones suit it.'
};
document.getElementById('fsQuizOut').innerHTML='<p style="line-height:1.7"><b>Likely face shape: '+esc(best)+'</b>'
+(second&&secondN>0?' (runner-up: '+esc(second)+')':'')
+'. '+esc(notes[best]||'')
+' This is a <b>rough guide from your answers, not a measurement</b> — most faces sit between two shapes, and no checklist can measure a face the way a person looking at it can.</p>';
});
document.getElementById('fsClear').addEventListener('click',function(){
document.getElementById('fsFile').value='';
imgEl=null;
['fsQ1','fsQ2','fsQ3','fsQ4','fsQ5'].forEach(function(id){document.getElementById(id).value='';});
['fsFace','fsRatio','fsMethod'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('fsOut').innerHTML='';
document.getElementById('fsQuizOut').innerHTML='';
drawBase();
say('',true);
});
drawBase();
})();