/* Belvoria Batch 1 — Citation Generator */
(function(){
var msg=document.getElementById('ctMsg'), out=document.getElementById('ctOut');
var plain='';
function say(m){msg.textContent=m;setTimeout(function(){msg.textContent='';},3000);}
function v(id){return document.getElementById(id).value.trim();}
function initials(first){return first.split(/\s+/).filter(Boolean).map(function(w){return w[0].toUpperCase()+'.';}).join(' ');}
function fmtDate(d){if(!d)return '';var p=d.split('-');if(p.length!==3)return '';
var months=['January','February','March','April','May','June','July','August','September','October','November','December'];
return months[parseInt(p[1],10)-1]+' '+parseInt(p[2],10)+', '+p[0];}
function fmtDateMLA(d){if(!d)return '';var p=d.split('-');if(p.length!==3)return '';
var months=['Jan.','Feb.','Mar.','Apr.','May','June','July','Aug.','Sept.','Oct.','Nov.','Dec.'];
return parseInt(p[2],10)+' '+months[parseInt(p[1],10)-1]+' '+p[0];}
function fmtDateAPA(d){if(!d)return '';var p=d.split('-');if(p.length!==3)return '';
var months=['January','February','March','April','May','June','July','August','September','October','November','December'];
return p[0]+', '+months[parseInt(p[1],10)-1]+' '+parseInt(p[2],10);}
document.getElementById('ctType').addEventListener('change',function(){
document.getElementById('ctJournalRow').style.display=
(this.value==='journal')?'grid':'none';});
document.getElementById('ctGen').addEventListener('click',function(){
var type=document.getElementById('ctType').value,
style=document.getElementById('ctStyle').value,
first=v('ctFirst'), last=v('ctLast'), title=v('ctTitle'),
year=v('ctYear'), pub=v('ctPub'), url=v('ctUrl'),
access=v('ctAccess'), vol=v('ctVol'), issue=v('ctIssue'), pages=v('ctPages');
if(!title){say('Add at least a title to generate a citation.');return;}
var html='', text='';
var authorAPA=last?(last+', '+initials(first)):(first||'');
var authorMLA=last?(last+', '+first):first;
var authorCHI=last?(last+', '+first):first;
if(style==='apa'){
if(type==='book'){
html=(authorAPA?authorAPA+' ':'')+'('+(year||'n.d.')+'). <i>'+title+'</i>'+(pub?'. '+pub:'')+'.';
text=html.replace(/<\/?i>/g,'');
}else if(type==='website'){
var d=access?fmtDateAPA(access):(year||'n.d.');
html=(authorAPA?authorAPA+' ':'')+'('+d+'). <i>'+title+'</i>'+(pub?'. '+pub:'')+(url?'. '+url:'');
text=html.replace(/<\/?i>/g,'');
}else{
html=(authorAPA?authorAPA+' ':'')+'('+(year||'n.d.')+'). '+title+'. <i>'+(pub||'Journal')+'</i>'+(vol?', <i>'+vol+'</i>':'')+(issue?'('+issue+')':'')+(pages?', '+pages:'')+(url?'. '+url:'');
text=html.replace(/<\/?i>/g,'');
}
}else if(style==='mla'){
if(type==='book'){
html=(authorMLA?authorMLA+'. ':'')+'<i>'+title+'</i>. '+(pub?pub+', ':'')+(year||'n.d.')+'.';
text=html.replace(/<\/?i>/g,'');
}else if(type==='website'){
html=(authorMLA?authorMLA+'. ':'')+'“'+title+'.” '+(pub?'<i>'+pub+'</i>, ':'')+(access?fmtDateMLA(access):(year||'n.d.'))+(url?', '+url:'')+(access?'. Accessed '+fmtDateMLA(access):'')+'.';
text=html.replace(/<\/?i>/g,'').replace(/“|”/g,'"');
}else{
html=(authorMLA?authorMLA+'. ':'')+'“'+title+'.” <i>'+(pub||'Journal')+'</i>'+(vol?', vol. '+vol:'')+(issue?', no. '+issue:'')+', '+(year||'n.d.')+(pages?', pp. '+pages:'')+(url?', '+url:'')+'.';
text=html.replace(/<\/?i>/g,'').replace(/“|”/g,'"');
}
}else{
if(type==='book'){
html=(authorCHI?authorCHI+'. ':'')+(year||'n.d.')+'. <i>'+title+'</i>. '+(pub||'')+'.';
text=html.replace(/<\/?i>/g,'');
}else if(type==='website'){
html=(authorCHI?authorCHI+'. ':'')+(year||'n.d.')+'. “'+title+'.” '+(pub?pub+'. ':'')+(access?fmtDate(access)+'. ':'')+(url||'');
text=html.replace(/<\/?i>/g,'').replace(/“|”/g,'"');
}else{
html=(authorCHI?authorCHI+'. ':'')+(year||'n.d.')+'. “'+title+'.” <i>'+(pub||'Journal')+'</i> '+(vol||'')+(issue?' ('+issue+')':'')+(pages?': '+pages:'')+'.';
text=html.replace(/<\/?i>/g,'').replace(/“|”/g,'"');
}
}
out.innerHTML=html;plain=text;say('Citation generated — copy it below.');});
document.getElementById('ctCopy').addEventListener('click',function(){
if(!plain){say('Generate a citation first.');return;}
bvCopy(plain,function(){say('Citation copied to clipboard.');});});
document.getElementById('ctDl').addEventListener('click',function(){
if(!plain){say('Generate a citation first.');return;}
bvDownload(plain,'belvoria-citation.txt','text/plain');say('TXT downloaded.');});
document.getElementById('ctClear').addEventListener('click',function(){
['ctFirst','ctLast','ctTitle','ctYear','ctPub','ctVol','ctIssue','ctPages','ctUrl','ctAccess'].forEach(function(id){document.getElementById(id).value='';});
out.textContent='Fill in the fields above and press Generate Citation.';plain='';say('Cleared.');});
})();