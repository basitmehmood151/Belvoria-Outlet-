/* Belvoria Batch 8 — Mobile Friendly Test */
(function(){
function say(m,ok){msg('mfMsg',m,ok);}
function analyse(html){
var out={viewport:null,media:0,smallFonts:0,smallTargets:0,wideImgs:0,totalBtns:0,totalLinks:0,horizScroll:null};
if(!html) return out;
var vm=html.match(/<meta[^>]+name=["']viewport["'][^>]*content=["']([^"']*)["']/i);
if(vm) out.viewport=vm[1].trim();
out.media=(html.match(/@media[^{]*\{/gi)||[]).length;
// font sizes in inline styles and style blocks
var fonts=[];
var sm=html.match(/font-size\s*:\s*(\d+(?:\.\d+)?)\s*px/gi)||[];
sm.forEach(function(m){var n=parseFloat(m.replace(/[^0-9.]/g,'')); if(!isNaN(n)) fonts.push(n);});
out.smallFonts=fonts.filter(function(n){return n>0&&n<12;}).length;
// tap targets: a/button with tiny inline padding or height
var btns=(html.match(/<(a|button)[\s>]/gi)||[]).length;
out.totalBtns=btns;
var tiny=0;
var tagRe=/<(a|button)[^>]*>/gi, tm;
while((tm=tagRe.exec(html))!==null){
var tag=tm[0];
var hm=tag.match(/height\s*:\s*(\d+)px/i), pm=tag.match(/padding\s*:\s*(\d+)px/i);
var h=hm?parseInt(hm[1],10):null, p=pm?parseInt(pm[1],10):null;
if((h!==null&&h<24)||(p!==null&&p<6)) tiny++;
}
out.smallTargets=tiny;
// images with a fixed pixel width wider than a phone
var imRe=/<img[^>]*>/gi, im;
while((im=imRe.exec(html))!==null){
var w=im[0].match(/width\s*=\s*["']?(\d+)/i);
if(w&&parseInt(w[1],10)>400) out.wideImgs++;
}
return out;
}
function render(url,fetchOk,onPage,note){
var checks=[];
var pts=0, max=0;
function add(label,ok,points,maxPts,detail){
max+=maxPts;
if(ok) pts+=points;
checks.push({label:label,ok:ok,points:points,max:maxPts,detail:detail});
}
if(fetchOk!==null){
add('Page loads over HTTPS',fetchOk,10,10,fetchOk?'The page answered over HTTPS.':'The page did not answer over HTTPS.');
}
if(onPage){
add('Viewport meta tag',!!onPage.viewport,25,25,onPage.viewport?('Found: '+onPage.viewport):'Missing — without it, phones render the desktop layout zoomed out.');
add('Responsive CSS (@media rules)',onPage.media>0,25,25,onPage.media>0?(onPage.media+' media query block'+(onPage.media>1?'s':'')+' found.'):'No @media rules found — the layout probably never adapts to small screens.');
add('Readable text (no tiny fonts)',onPage.smallFonts===0,15,15,onPage.smallFonts===0?'No font sizes under 12 px found.':(onPage.smallFonts+' font size(s) under 12 px found — hard to read on a phone.'));
add('Tappable links & buttons',onPage.smallTargets===0,15,15,onPage.totalBtns===0?'No links or buttons found to measure.':(onPage.smallTargets===0?(onPage.totalBtns+' links/buttons found, none too small.'):(onPage.smallTargets+' of '+onPage.totalBtns+' links/buttons look too small to tap reliably.')));
add('No wide fixed images',onPage.wideImgs===0,10,10,onPage.wideImgs===0?'No images with a fixed width over 400 px found.':(onPage.wideImgs+' image(s) wider than a phone screen — they force horizontal scrolling.'));
}
var score=max?Math.round(pts/max*100):0;
var verdict=score>=80?'Mobile friendly — the basics look right.':(score>=60?'Mostly friendly — fix the failed checks below.':(score>=40?'Not very friendly — several basic problems.':'Not mobile friendly — the page needs responsive work.'));
document.getElementById('mfScore').textContent=max?(score+' / 100'):'—';
document.getElementById('mfViewport').textContent=onPage?(onPage.viewport?'Yes':'No'):'—';
document.getElementById('mfMedia').textContent=onPage?String(onPage.media):'—';
document.getElementById('mfVerdict').textContent=max?verdict:'—';
var html='<table><tr><th>Check</th><th>Result</th><th>Points</th><th>Detail</th></tr>'
+checks.map(function(c){
return '<tr><td><b>'+c.label+'</b></td><td>'+(c.ok?'Pass':'Fail')+'</td><td>'+c.points+' / '+c.max+'</td><td>'+esc(c.detail)+'</td></tr>';
}).join('')
+'<tr><td><b>Total — mobile score</b></td><td><b>'+score+' / 100</b></td><td><b>'+pts+' / '+max+'</b></td><td>'+esc(verdict)+'</td></tr></table>'
+'<p style="line-height:1.7">'+(note?esc(note)+' ':'')+'This is Belvoria&apos;s own basic check — not Google&apos;s Mobile-Friendly Test, which has no public API. Use the phone preview above to see the page at phone width with your own eyes.</p>';
document.getElementById('mfOut').innerHTML=html;
return score;
}
document.getElementById('mfRun').addEventListener('click',async function(){
var raw=document.getElementById('mfUrl').value.trim();
if(!raw){say('Enter a page URL first.',false);return;}
var u=raw;
if(!/^https?:\/\//i.test(u)) u='https://'+u;
try{new URL(u);}catch(e){say('That address does not look like a valid URL.',false);return;}
document.getElementById('mfOut').innerHTML='';
['mfScore','mfViewport','mfMedia','mfVerdict'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('mfFrame').src=u;
say('Testing '+u+' — reachability from the Belvoria API, then the page HTML...',true);
var fetchOk=null;
try{
var f=await bvCall('/api/fetch?url='+encodeURIComponent(u));
fetchOk=!!(f&&f.ok&&f.finalStatus&&f.finalStatus<400);
}catch(e){ fetchOk=null; }
var onPage=null, note='';
try{
var html=await bvFetchText(u,15000);
onPage=analyse(html);
note='HTML read directly from the page.';
}catch(e){
var pasted=document.getElementById('mfHtml').value.trim();
if(pasted){ onPage=analyse(pasted); note='HTML analysed from the text you pasted.'; }
else note='The page HTML could not be read directly (the site blocks cross-origin reading). Paste the HTML above to run the on-page checks.';
}
render(u,fetchOk,onPage,note);
say(onPage?('Done — mobile score calculated. Check the phone preview too.'):'Done — reachability measured. Paste the page HTML to run the on-page checks.',true);
});
document.getElementById('mfAnalyse').addEventListener('click',function(){
var html=document.getElementById('mfHtml').value.trim();
if(!html){say('Paste the page HTML first.',false);return;}
var onPage=analyse(html);
render(document.getElementById('mfUrl').value.trim()||'(pasted HTML)',null,onPage,'HTML analysed from the text you pasted.');
say('Done — mobile score calculated from the pasted HTML.',true);
});
document.getElementById('mfClear').addEventListener('click',function(){
document.getElementById('mfUrl').value='';
document.getElementById('mfHtml').value='';
document.getElementById('mfFrame').removeAttribute('src');
['mfScore','mfViewport','mfMedia','mfVerdict'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('mfOut').innerHTML='';
say('',true);
});
})();