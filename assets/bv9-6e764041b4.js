/* Belvoria Batch 5 — SEO Score Checker */
(function(){
function say(m,ok){msg('scMsg',m,ok);}
var SAMPLE='<!DOCTYPE html><html><head><title>Free Image Compressor Online - Compress JPG and PNG</title><meta name="description" content="Compress JPG and PNG images online free. Reduce file size without losing quality, right in your browser."><meta property="og:title" content="Free Image Compressor Online"><link rel="canonical" href="https://example.com/compress-images/"></head><body><h1>Compress Images Online Free</h1><p>'+('Compressing images makes your website faster. '.repeat(40))+'</p><img src="a.jpg" alt="Image compressor tool"><img src="b.jpg" alt="Before and after compression"><a href="/merge-pdf/">Merge PDF</a> <a href="https://example.com/">Home</a></body></html>';
function scoreHtml(html){
var doc=new DOMParser().parseFromString(html,'text/html');
var checks=[];
function add(name,pass,note,pts){checks.push({name:name,pass:pass,note:note,pts:pass?pts:0,max:pts});}
var t=(doc.querySelector('title')||{}).textContent||'';
t=t.trim();
add('Title tag present',t.length>0,t?t.length+' characters':'No title tag found',15);
var tl=t.length;
add('Title length 30–60 chars',tl>=30&&tl<=60,tl===0?'No title to measure':(tl<30?'Too short ('+tl+' chars) — aim for 30–60':(tl>60?'Too long ('+tl+' chars) — aim for 30–60':tl+' chars, good length')),0);
var meta=doc.querySelector('meta[name="description"]');
var md=meta?(meta.getAttribute('content')||'').trim():'';
add('Meta description present',md.length>0,md?md.length+' characters':'No meta description found',15);
var mdl=md.length;
add('Meta description 120–160 chars',mdl>=120&&mdl<=160,mdl===0?'No description to measure':(mdl<120?'Too short ('+mdl+' chars) — aim for 120–160':(mdl>160?'Too long ('+mdl+' chars) — aim for 120–160':mdl+' chars, good length')),0);
var h1s=doc.querySelectorAll('h1');
add('Exactly one H1 heading',h1s.length===1,h1s.length===0?'No H1 found':(h1s.length===1?'One H1: "'+(h1s[0].textContent||'').trim().slice(0,60)+'"':h1s.length+' H1 headings — a page should have one'),15);
var imgs=doc.querySelectorAll('img');
var withAlt=0;
imgs.forEach(function(im){if((im.getAttribute('alt')||'').trim()) withAlt++;});
var altPct=imgs.length===0?100:Math.round(withAlt/imgs.length*100);
add('Images have alt text',imgs.length===0||altPct>=90,imgs.length===0?'No images on the page':withAlt+' of '+imgs.length+' images have alt text ('+altPct+'%)',15);
var bodyText=(doc.body?doc.body.textContent||'':'').replace(/\s+/g,' ').trim();
var words=bodyText?bodyText.split(' ').length:0;
add('Enough text (300+ words)',words>=300,words.toLocaleString('en-US')+' words on the page'+(words<300?' — thin pages rank worse':''),10);
var can=doc.querySelector('link[rel="canonical"]');
add('Canonical link present',!!can,can?'Canonical: '+(can.getAttribute('href')||''):'No canonical link — search engines may pick the wrong URL version',10);
var og=doc.querySelector('meta[property="og:title"]');
add('Open Graph title present',!!og,og?'OG title set — the page will preview well when shared':'No OG title — shared links will look plain',10);
var links=doc.querySelectorAll('a[href]');
var internal=0, external=0;
links.forEach(function(a){var h=a.getAttribute('href')||'';if(h.indexOf('http')===0) external++;else if(h && h.charAt(0)!=='#') internal++;});
add('Links present',links.length>0,links.length+' links ('+internal+' internal, '+external+' external)',10);
var total=0,max=0;
checks.forEach(function(c){total+=c.pts;max+=c.max;});
return {checks:checks,score:total,max:max,words:words,title:t,h1:h1s.length};
}
function render(res){
document.getElementById('scScore').textContent=res.score+' / '+res.max;
document.getElementById('scTitle').textContent=res.title?res.title.slice(0,28)+(res.title.length>28?'…':''):'—';
document.getElementById('scH1').textContent=res.h1;
document.getElementById('scWords').textContent=res.words.toLocaleString('en-US');
var rows=res.checks.map(function(c){
var mark=c.pass?'✓':'✗';
var col=c.pass?'#15803d':'#dc2626';
return '<tr><td><b style="color:'+col+'">'+mark+'</b> '+esc(c.name)+'</td><td>'+esc(c.note)+'</td><td>'+c.pts+' / '+c.max+'</td></tr>';
}).join('');
var verdict=res.score>=85?'Strong on-page SEO — fix the remaining items and move on.':(res.score>=60?'Decent — the failed items are worth fixing.':'Weak on-page SEO — start with the title, description and H1.');
document.getElementById('scOut').innerHTML='<p style="line-height:1.7"><b>Verdict:</b> '+esc(verdict)+'</p>'
+'<table><tr><th colspan="3">On-page checklist</th></tr><tr><th>Check</th><th>Result</th><th>Points</th></tr>'+rows+'</table>';
say('Done — on-page SEO score '+res.score+' out of '+res.max+'.',res.score>=60);
}
document.getElementById('scSample').addEventListener('click',function(){
document.getElementById('scHtml').value=SAMPLE;
say('Sample HTML loaded — press Score pasted HTML.',true);
});
document.getElementById('scRun').addEventListener('click',function(){
var html=document.getElementById('scHtml').value;
if(!html.trim()){say('Paste some HTML first, or load the sample.',false);return;}
try{render(scoreHtml(html));}catch(e){say('That HTML could not be scored: '+(e.message||'unknown error'),false);}
});
document.getElementById('scFetch').addEventListener('click',async function(){
var u=document.getElementById('scUrl').value.trim();
if(!u){say('Enter a page URL first, or paste the HTML below.',false);return;}
if(!/^https?:\/\//i.test(u)) u='https://'+u;
say('Fetching '+u+'...',true);
try{
var html=await bvFetchHtml(u);
document.getElementById('scHtml').value=html;
render(scoreHtml(html));
}catch(e){
say('Could not read that page: '+(e.message||'unknown error'),false);
}
});
document.getElementById('scClear').addEventListener('click',function(){
document.getElementById('scUrl').value='';document.getElementById('scHtml').value='';
['scScore','scTitle','scH1','scWords'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('scOut').innerHTML='';say('',true);
});
})();