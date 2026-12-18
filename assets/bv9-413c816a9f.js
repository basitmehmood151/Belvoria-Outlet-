/* Belvoria Batch 8 — Website Page Snooper */
(function(){
function say(m,ok){msg('snMsg',m,ok);}
var lastReport='';
function analyseHtml(html){
var out={title:null,desc:null,h1:[],h2:0,h3:0,links:0,imgs:0,words:0,viewport:null,charset:null,canonical:null};
if(!html) return out;
var tm=html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
if(tm) out.title=tm[1].replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
var dm=html.match(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i)
||html.match(/<meta[^>]+content=["']([^"']*)["'][^>]*name=["']description["']/i);
if(dm) out.desc=dm[1].trim();
var h1m=html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)||[];
out.h1=h1m.map(function(h){return h.replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();}).filter(function(s){return s;});
out.h2=(html.match(/<h2[\s>]/gi)||[]).length;
out.h3=(html.match(/<h3[\s>]/gi)||[]).length;
out.links=(html.match(/<a\s[^>]*href=/gi)||[]).length;
out.imgs=(html.match(/<img[\s>]/gi)||[]).length;
var vm=html.match(/<meta[^>]+name=["']viewport["'][^>]*content=["']([^"']*)["']/i);
if(vm) out.viewport=vm[1].trim();
var cm=html.match(/<meta[^>]+charset=["']?([^"'\s>]+)/i);
if(cm) out.charset=cm[1].trim();
var km=html.match(/<link[^>]+rel=["']canonical["'][^>]*href=["']([^"']*)["']/i);
if(km) out.canonical=km[1].trim();
var body=html.replace(/<script[\s\S]*?<\/script>/gi,' ').replace(/<style[\s\S]*?<\/style>/gi,' ');
body=body.replace(/<[^>]+>/g,' ');
out.words=body.split(/\s+/).filter(function(w){return w.length>0;}).length;
return out;
}
function renderReport(url,fetchData,onPage,htmlSource){
var rows=[];
var row=function(k,v){rows.push('<tr><td><b>'+k+'</b></td><td>'+v+'</td></tr>');};
row('URL',esc(url));
if(fetchData){
row('HTTP status','<b>'+fetchData.finalStatus+'</b>'+(fetchData.ok?' (OK)':' (error)'));
row('Final URL',esc(fetchData.finalUrl||url));
row('Redirects',(fetchData.chain&&fetchData.chain.length>1)?(fetchData.chain.length-1)+' hop'+(fetchData.chain.length>2?'s':'')+' — '+fetchData.chain.map(function(c){return c.status;}).join(' → '):'None');
row('Response time',fetchData.ms+' ms');
var hd=fetchData.headers||{};
row('Server',esc(hd.server||'Not shown'));
row('Content type',esc(hd['content-type']||'Not shown'));
}else{
row('HTTP status','Not measured — the request could not run');
}
if(onPage){
row('Title',onPage.title?esc(onPage.title):'Not found');
row('Meta description',onPage.desc?esc(onPage.desc):'Not found');
row('H1 headings',onPage.h1.length?onPage.h1.map(esc).join(' | '):'None');
row('H2 / H3 count',onPage.h2+' / '+onPage.h3);
row('Links',String(onPage.links));
row('Images',String(onPage.imgs));
row('Words on page',String(onPage.words));
row('Viewport meta',onPage.viewport?esc(onPage.viewport):'Not found');
row('Charset',onPage.charset?esc(onPage.charset):'Not found');
row('Canonical',onPage.canonical?esc(onPage.canonical):'Not found');
}else{
row('On-page facts','Not measured — '+(htmlSource||'the HTML could not be read'));
}
var html='<table><tr><th>Detail</th><th>Value</th></tr>'+rows.join('')+'</table>';
document.getElementById('snOut').innerHTML=html;
lastReport=rows.map(function(r){return r.replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();}).join('\n');
}
document.getElementById('snRun').addEventListener('click',async function(){
var raw=document.getElementById('snUrl').value.trim();
if(!raw){say('Enter a page URL first.',false);return;}
var u=raw;
if(!/^https?:\/\//i.test(u)) u='https://'+u;
try{new URL(u);}catch(e){say('That address does not look like a valid URL.',false);return;}
document.getElementById('snOut').innerHTML='';
['snStatus','snTitle','snH1','snWords'].forEach(function(id){document.getElementById(id).textContent='—';});
say('Snooping '+u+' — status and headers from the Belvoria API...',true);
var fetchData=null, fetchErr=null;
try{
fetchData=await bvCall('/api/fetch?url='+encodeURIComponent(u));
}catch(e){ fetchErr=e.message||'The request could not run.'; }
if(!fetchData){
renderReport(u,null,null,'the Belvoria API could not reach the page ('+fetchErr+')');
say('Snoop failed: '+fetchErr,false);
return;
}
document.getElementById('snStatus').textContent='HTTP '+fetchData.finalStatus;
// try a direct HTML read (works only when the site allows cross-origin reads)
var onPage=null, htmlNote='';
try{
var html=await bvFetchText(u,15000);
onPage=analyseHtml(html);
htmlNote='read directly';
}catch(e){
htmlNote='the site blocks direct reading (CORS) — paste the HTML below to analyse it';
var pasted=document.getElementById('snHtml').value.trim();
if(pasted){ onPage=analyseHtml(pasted); htmlNote='analysed from pasted HTML'; }
}
if(onPage){
document.getElementById('snTitle').textContent=onPage.title?onPage.title.slice(0,40):'—';
document.getElementById('snH1').textContent=String(onPage.h1.length);
document.getElementById('snWords').textContent=String(onPage.words);
}
renderReport(u,fetchData,onPage,onPage?null:htmlNote);
say(onPage?('Done — page snooped ('+htmlNote+').'):('Done — status and headers measured. On-page facts: '+htmlNote+'.'),true);
});
document.getElementById('snAnalyse').addEventListener('click',function(){
var html=document.getElementById('snHtml').value.trim();
if(!html){say('Paste the page HTML first.',false);return;}
var onPage=analyseHtml(html);
document.getElementById('snTitle').textContent=onPage.title?onPage.title.slice(0,40):'—';
document.getElementById('snH1').textContent=String(onPage.h1.length);
document.getElementById('snWords').textContent=String(onPage.words);
renderReport(document.getElementById('snUrl').value.trim()||'(pasted HTML)',null,onPage,null);
say('Done — on-page facts read from the pasted HTML.',true);
});
document.getElementById('snCopy').addEventListener('click',function(){
if(!lastReport){say('Nothing to copy yet — snoop a page first.',false);return;}
copyText(lastReport,'Report copied');
});
document.getElementById('snDl').addEventListener('click',function(){
if(!lastReport){say('Nothing to download yet — snoop a page first.',false);return;}
downloadText(lastReport,'page-snoop-report.txt');
});
document.getElementById('snClear').addEventListener('click',function(){
document.getElementById('snUrl').value='';
document.getElementById('snHtml').value='';
['snStatus','snTitle','snH1','snWords'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('snOut').innerHTML='';
lastReport='';
say('',true);
});
})();