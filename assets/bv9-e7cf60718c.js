/* Belvoria Batch 4 — Open Graph Checker */
(function(){
var SAMPLE='<!DOCTYPE html><html><head><title>Belvoria — Free Online Tools</title>'
+'<meta property="og:title" content="Belvoria — Free AI Agent Builder &amp; Creator Tools" />'
+'<meta property="og:description" content="100+ free tools that run in your browser — image compressor, PDF tools, calculators and more." />'
+'<meta property="og:image" content="https://belvoriaoutlet.shop/assets/logo.svg" />'
+'<meta property="og:type" content="website" />'
+'<meta property="og:url" content="https://belvoriaoutlet.shop/" />'
+'<meta property="og:site_name" content="Belvoria" />'
+'<meta name="twitter:card" content="summary_large_image" />'
+'</head><body></body></html>';
function say(m,ok){msg('ogMsg',m,ok);}
document.getElementById('ogMode').addEventListener('change',function(){
var url=this.value==='url';
document.getElementById('ogUrlWrap').style.display=url?'block':'none';
document.getElementById('ogHtmlWrap').style.display=url?'none':'block';
});
document.getElementById('ogSample').addEventListener('click',function(){
document.getElementById('ogMode').value='paste';
document.getElementById('ogMode').dispatchEvent(new Event('change'));
document.getElementById('ogHtml').value=SAMPLE;
say('Sample HTML loaded — press Check Open Graph tags.',true);
});
function render(html){
var meta=bvExtractMeta(html);
var ogt=bvMetaVal(meta,'og:title')||meta.title;
var ogd=bvMetaVal(meta,'og:description')||bvMetaVal(meta,'description');
var ogi=bvMetaVal(meta,'og:image');
var ogtype=bvMetaVal(meta,'og:type');
var ogurl=bvMetaVal(meta,'og:url');
var site=bvMetaVal(meta,'og:site_name');
var twc=bvMetaVal(meta,'twitter:card');
var prev=document.getElementById('ogPreview');
var h='';
if(ogi){
h+='<div style="background:#eef2f9"><img src="'+esc(ogi)+'" alt="Open Graph preview image" style="width:100%;max-height:260px;object-fit:cover;display:block" /></div>';
}
h+='<div style="padding:14px 16px">';
h+='<div style="font-size:11.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)">'+esc(site||(ogurl?ogurl.replace(/^https?:\/\//,'').split('/')[0]:'example.com'))+'</div>';
h+='<div style="font-size:16px;font-weight:700;line-height:1.35;margin:4px 0">'+esc(ogt||'No og:title found — the page title will be used instead.')+'</div>';
h+='<div style="font-size:13.5px;color:var(--muted);line-height:1.5">'+esc(ogd||'No og:description found — the meta description will be used instead.')+'</div>';
h+='</div>';
prev.innerHTML=h;
var ogImgEl=prev.querySelector('img');
if(ogImgEl){ogImgEl.addEventListener('error',function(){ogImgEl.parentNode.innerHTML='<div style="padding:16px;color:var(--muted);font-size:13.5px">Image URL found but the image could not be loaded from here: '+esc(ogi)+'</div>';});}
var keys=['og:title','og:description','og:image','og:type','og:url','og:site_name','twitter:card','twitter:title','twitter:description','twitter:image'];
var rows=keys.map(function(k){
var v=bvMetaVal(meta,k);
var shown=v||(k==='og:title'&&meta.title?'— (falls back to <title>: "'+meta.title+'")':'');
return '<tr><td><b>'+esc(k)+'</b></td><td>'+(v?esc(v):(shown||'<span style="color:var(--muted)">Missing</span>'))+'</td></tr>';
}).join('');
var miss=[];
if(!bvMetaVal(meta,'og:title')) miss.push('og:title');
if(!bvMetaVal(meta,'og:description')) miss.push('og:description');
if(!ogi) miss.push('og:image');
document.getElementById('ogTags').innerHTML='<table><tr><th colspan="2">Open Graph tags found</th></tr>'+rows+'</table>';
var score=3-miss.length;
say('Done — '+score+' of 3 key OG tags present ('+['og:title','og:description','og:image'].join(', ')+').'+(miss.length?' Missing: '+miss.join(', ')+'.':'')+(ogtype?' Type: '+ogtype+'.':'')+(twc?' Twitter card: '+twc+'.':''),miss.length===0);
}
document.getElementById('ogRun').addEventListener('click',async function(){
var mode=document.getElementById('ogMode').value;
if(mode==='url'){
var url=document.getElementById('ogUrl').value.trim();
if(!url||!/^https?:\/\//i.test(url)){say('Enter a full URL starting with http:// or https://.',false);return;}
say('Fetching '+url+'…',true);
try{
var html=await bvFetchHtml(url);
render(html);
}catch(e){say(e.message,false);}
return;
}
var html=document.getElementById('ogHtml').value;
if(!html.trim()){say('Paste the page HTML first — or press Load sample HTML.',false);return;}
render(html);
});
document.getElementById('ogClear').addEventListener('click',function(){
document.getElementById('ogHtml').value='';document.getElementById('ogUrl').value='';
document.getElementById('ogTags').innerHTML='';
document.getElementById('ogPreview').innerHTML='<div style="padding:16px;color:var(--muted);font-size:13.5px">The preview card will appear here after you check a page.</div>';
say('',true);
});
})();