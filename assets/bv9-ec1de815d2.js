/* Belvoria Batch 4 — Twitter Card Generator */
(function(){
function say(m,ok){msg('tcMsg',m,ok);}
function attr(v){return String(v).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
document.getElementById('tcTitle').addEventListener('input',function(){
document.getElementById('tcTitleN').textContent=this.value.length;});
document.getElementById('tcDesc').addEventListener('input',function(){
document.getElementById('tcDescN').textContent=this.value.length;});
document.getElementById('tcRun').addEventListener('click',function(){
var type=document.getElementById('tcType').value;
var title=document.getElementById('tcTitle').value.trim();
var desc=document.getElementById('tcDesc').value.trim();
var img=document.getElementById('tcImg').value.trim();
var site=document.getElementById('tcSite').value.trim();
var creator=document.getElementById('tcCreator').value.trim();
if(!title){say('Enter a card title first.',false);return;}
var L=[];
L.push('<!-- Twitter Card -->');
L.push('<meta name="twitter:card" content="'+attr(type)+'" />');
L.push('<meta name="twitter:title" content="'+attr(title)+'" />');
if(desc) L.push('<meta name="twitter:description" content="'+attr(desc)+'" />');
if(img) L.push('<meta name="twitter:image" content="'+attr(img)+'" />');
if(site) L.push('<meta name="twitter:site" content="'+attr(site)+'" />');
if(creator) L.push('<meta name="twitter:creator" content="'+attr(creator)+'" />');
document.getElementById('tcOut').textContent=L.join('\n');
var h='';
if(type==='summary_large_image'){
if(img) h+='<div style="background:#eef2f9"><img src="'+esc(img)+'" alt="Twitter Card preview image" style="width:100%;max-height:260px;object-fit:cover;display:block" /></div>';
h+='<div style="padding:14px 16px"><div style="font-size:16px;font-weight:700;line-height:1.35">'+esc(title)+'</div>'
+'<div style="font-size:13.5px;color:var(--muted);line-height:1.5;margin-top:4px">'+esc(desc||'No description yet.')+'</div>'
+(site?'<div style="font-size:12.5px;color:var(--muted);margin-top:6px">'+esc(site)+'</div>':'')+'</div>';
}else{
h+='<div style="display:flex;gap:0">'
+(img?'<img src="'+esc(img)+'" alt="Twitter Card preview image" style="width:130px;height:130px;object-fit:cover;flex:none" />':'<div style="width:130px;height:130px;background:#eef2f9;flex:none;display:grid;place-items:center;color:var(--muted);font-size:12px">No image</div>')
+'<div style="padding:14px 16px"><div style="font-size:15px;font-weight:700;line-height:1.35">'+esc(title)+'</div>'
+'<div style="font-size:13px;color:var(--muted);line-height:1.5;margin-top:4px">'+esc(desc||'No description yet.')+'</div>'
+(site?'<div style="font-size:12px;color:var(--muted);margin-top:6px">'+esc(site)+'</div>':'')+'</div></div>';
}
document.getElementById('tcPreview').innerHTML=h;
var tcImgEl=document.getElementById('tcPreview').querySelector('img');
if(tcImgEl){
tcImgEl.addEventListener('error',function(){
if(type==='summary_large_image'){tcImgEl.parentNode.innerHTML='<div style="padding:16px;color:var(--muted);font-size:13.5px">Image URL found but the image could not be loaded from here.</div>';}
else{tcImgEl.style.display='none';}
});
}
var notes=[];
if(title.length>70) notes.push('Title is '+title.length+' characters — X usually shows about 70.');
if(desc.length>200) notes.push('Description is '+desc.length+' characters — X usually shows about 200.');
if(!img) notes.push('No image — the card will show text only.');
say('Done — Twitter Card tags generated.'+(notes.length?' '+notes.join(' '):''),true);
});
document.getElementById('tcCopy').addEventListener('click',function(){
var t=document.getElementById('tcOut').textContent;
if(!t||t==='—'){say('Generate the tags first, then copy.',false);return;}
copyText(t);say('Twitter Card tags copied.',true);
});
document.getElementById('tcDl').addEventListener('click',function(){
var t=document.getElementById('tcOut').textContent;
if(!t||t==='—'){say('Generate the tags first, then download.',false);return;}
downloadText(t,'twitter-card.html','text/html');say('Downloaded twitter-card.html.',true);
});
document.getElementById('tcClear').addEventListener('click',function(){
['tcSite','tcCreator','tcTitle','tcDesc','tcImg'].forEach(function(id){document.getElementById(id).value='';});
document.getElementById('tcTitleN').textContent='0';document.getElementById('tcDescN').textContent='0';
document.getElementById('tcOut').textContent='—';
document.getElementById('tcPreview').innerHTML='<div style="padding:16px;color:var(--muted);font-size:13.5px">The card preview will appear here after you generate the tags.</div>';
say('',true);
});
})();