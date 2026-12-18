/* Belvoria Batch 4 — Meta Tags Analyzer */
(function(){
var SAMPLE='<!DOCTYPE html><html><head><title>Example Page — Belvoria Sample</title>'
+'<meta name="description" content="A short sample description for the meta tags analyzer, about one hundred characters long." />'
+'<meta name="keywords" content="sample, meta tags, analyzer" />'
+'<meta property="og:title" content="Example Page" />'
+'<meta property="og:description" content="Shared on social media with this text." />'
+'<meta property="og:image" content="https://example.com/og.jpg" />'
+'<meta property="og:type" content="website" />'
+'<meta name="twitter:card" content="summary_large_image" />'
+'<link rel="canonical" href="https://example.com/page/" />'
+'</head><body><h1>Hello</h1></body></html>';
function say(m,ok){msg('maMsg',m,ok);}
document.getElementById('maMode').addEventListener('change',function(){
var url=this.value==='url';
document.getElementById('maUrlWrap').style.display=url?'block':'none';
document.getElementById('maHtmlWrap').style.display=url?'none':'block';
});
document.getElementById('maSample').addEventListener('click',function(){
document.getElementById('maMode').value='paste';
document.getElementById('maMode').dispatchEvent(new Event('change'));
document.getElementById('maHtml').value=SAMPLE;
say('Sample HTML loaded — press Analyse meta tags.',true);
});
function analyse(html){
var meta=bvExtractMeta(html);
var checks=[];
function ck(label,ok,detail){checks.push({label:label,ok:ok,detail:detail});}
ck('Title tag present',!!meta.title,meta.title?'"'+meta.title+'" ('+meta.title.length+' characters)':'No <title> tag found.');
ck('Title length 30–60 characters',!!meta.title&&meta.title.length>=30&&meta.title.length<=60,
meta.title?(meta.title.length<30?'Only '+meta.title.length+' characters — a little short.':meta.title.length>60?meta.title.length+' characters — Google cuts titles at about 60.':'Good length.'):'Add a <title> tag.');
var desc=bvMetaVal(meta,'description');
ck('Meta description present',!!desc,desc?desc.length+' characters':'No meta description found.');
ck('Description length 50–160 characters',!!desc&&desc.length>=50&&desc.length<=160,
desc?(desc.length<50?'Only '+desc.length+' characters — a little short.':desc.length>160?desc.length+' characters — search results cut at about 160.':'Good length.'):'Add a meta description.');
var ogt=bvMetaVal(meta,'og:title');
ck('Open Graph title (og:title)',!!ogt,ogt?'"'+ogt+'"':'Missing — shared links will use the page title instead.');
var ogd=bvMetaVal(meta,'og:description');
ck('Open Graph description (og:description)',!!ogd,ogd?ogd.length+' characters':'Missing — shared links will use the meta description instead.');
var ogi=bvMetaVal(meta,'og:image');
ck('Open Graph image (og:image)',!!ogi,ogi?ogi:'Missing — shared links will show no preview image.');
ck('Canonical link present',!!meta.canonical,meta.canonical?meta.canonical:'No canonical link found.');
var passed=checks.filter(function(c){return c.ok;}).length;
document.getElementById('maScore').textContent=passed+' / '+checks.length;
document.getElementById('maFound').textContent=meta.metas.length+(meta.title?' + title':'');
var ch='<table><tr><th>Check</th><th>Result</th><th>Detail</th></tr>'+checks.map(function(c){
return '<tr><td>'+esc(c.label)+'</td><td>'+(c.ok?'✅ Pass':'❌ Missing')+'</td><td>'+esc(c.detail)+'</td></tr>';
}).join('')+'</table>';
document.getElementById('maChecks').innerHTML=ch;
var rows='';
if(meta.title) rows+='<tr><td><b>title</b></td><td>'+esc(meta.title)+'</td></tr>';
if(meta.canonical) rows+='<tr><td><b>canonical</b></td><td>'+esc(meta.canonical)+'</td></tr>';
meta.metas.forEach(function(m){
rows+='<tr><td><b>'+esc(m.kind+':'+m.key)+'</b></td><td>'+esc(m.value)+'</td></tr>';
});
document.getElementById('maTags').innerHTML=rows?'<table><tr><th colspan="2">All tags found</th></tr>'+rows+'</table>':'<p style="color:var(--muted)">No meta tags found in this HTML.</p>';
say('Done — '+passed+' of '+checks.length+' checks passed, '+meta.metas.length+' meta tag(s) found.',passed===checks.length);
}
document.getElementById('maRun').addEventListener('click',async function(){
var mode=document.getElementById('maMode').value;
if(mode==='url'){
var url=document.getElementById('maUrl').value.trim();
if(!url||!/^https?:\/\//i.test(url)){say('Enter a full URL starting with http:// or https://.',false);return;}
say('Fetching '+url+'…',true);
try{
var html=await bvFetchHtml(url);
analyse(html);
}catch(e){say(e.message,false);}
return;
}
var html=document.getElementById('maHtml').value;
if(!html.trim()){say('Paste the page HTML first — or press Load sample HTML.',false);return;}
analyse(html);
});
document.getElementById('maClear').addEventListener('click',function(){
document.getElementById('maHtml').value='';document.getElementById('maUrl').value='';
document.getElementById('maChecks').innerHTML='';document.getElementById('maTags').innerHTML='';
document.getElementById('maScore').textContent='—';document.getElementById('maFound').textContent='—';say('',true);
});
})();