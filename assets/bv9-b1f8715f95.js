/* Belvoria Batch 4 — Meta Tag Generator */
(function(){
function say(m,ok){msg('mgMsg',m,ok);}
function attr(v){return String(v).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function count(id,spanId){var el=document.getElementById(id);document.getElementById(spanId).textContent=el.value.length;}
document.getElementById('mgTitle').addEventListener('input',function(){count('mgTitle','mgTitleN');});
document.getElementById('mgDesc').addEventListener('input',function(){count('mgDesc','mgDescN');});
document.getElementById('mgRun').addEventListener('click',function(){
var title=document.getElementById('mgTitle').value.trim();
var desc=document.getElementById('mgDesc').value.trim();
if(!title){say('Enter a page title first.',false);return;}
var kw=document.getElementById('mgKw').value.trim();
var author=document.getElementById('mgAuthor').value.trim();
var robots=document.getElementById('mgRobots').value;
var canon=document.getElementById('mgCanon').value.trim();
var theme=document.getElementById('mgTheme').value.trim();
var ogTitle=document.getElementById('mgOgTitle').value.trim()||title;
var ogDesc=document.getElementById('mgOgDesc').value.trim()||desc;
var ogImg=document.getElementById('mgOgImg').value.trim();
var ogType=document.getElementById('mgOgType').value;
var twCard=document.getElementById('mgTwCard').value;
var twTitle=document.getElementById('mgTwTitle').value.trim()||title;
var twDesc=document.getElementById('mgTwDesc').value.trim()||desc;
var twImg=document.getElementById('mgTwImg').value.trim()||ogImg;
var twSite=document.getElementById('mgTwSite').value.trim();
var twCreator=document.getElementById('mgTwCreator').value.trim();
var L=[];
L.push('<!-- Primary meta tags -->');
L.push('<title>'+attr(title)+'</title>');
if(desc) L.push('<meta name="description" content="'+attr(desc)+'" />');
if(kw) L.push('<meta name="keywords" content="'+attr(kw)+'" />');
if(author) L.push('<meta name="author" content="'+attr(author)+'" />');
L.push('<meta name="robots" content="'+attr(robots)+'" />');
if(theme) L.push('<meta name="theme-color" content="'+attr(theme)+'" />');
if(canon) L.push('<link rel="canonical" href="'+attr(canon)+'" />');
L.push('');
L.push('<!-- Open Graph -->');
L.push('<meta property="og:title" content="'+attr(ogTitle)+'" />');
if(ogDesc) L.push('<meta property="og:description" content="'+attr(ogDesc)+'" />');
L.push('<meta property="og:type" content="'+attr(ogType)+'" />');
if(canon) L.push('<meta property="og:url" content="'+attr(canon)+'" />');
if(ogImg) L.push('<meta property="og:image" content="'+attr(ogImg)+'" />');
L.push('');
L.push('<!-- Twitter Card -->');
L.push('<meta name="twitter:card" content="'+attr(twCard)+'" />');
L.push('<meta name="twitter:title" content="'+attr(twTitle)+'" />');
if(twDesc) L.push('<meta name="twitter:description" content="'+attr(twDesc)+'" />');
if(twImg) L.push('<meta name="twitter:image" content="'+attr(twImg)+'" />');
if(twSite) L.push('<meta name="twitter:site" content="'+attr(twSite)+'" />');
if(twCreator) L.push('<meta name="twitter:creator" content="'+attr(twCreator)+'" />');
var out=L.join('\n');
document.getElementById('mgOut').textContent=out;
document.getElementById('mgPrevTitle').textContent=title;
document.getElementById('mgPrevDesc').textContent=desc||'No meta description yet — add one above.';
var notes=[];
if(title.length>60) notes.push('Title is '+title.length+' characters — Google usually shows about 60.');
if(desc&&desc.length>160) notes.push('Description is '+desc.length+' characters — search results usually show about 160.');
if(!desc) notes.push('No meta description — add one for a better search snippet.');
if(!ogImg) notes.push('No OG image — shared links will show no preview image.');
say('Done — '+L.length+' lines generated.'+(notes.length?' '+notes.join(' '):''),true);
});
document.getElementById('mgCopy').addEventListener('click',function(){
var t=document.getElementById('mgOut').textContent;
if(!t||t==='—'){say('Generate the tags first, then copy.',false);return;}
copyText(t);say('Meta tags copied.',true);
});
document.getElementById('mgDl').addEventListener('click',function(){
var t=document.getElementById('mgOut').textContent;
if(!t||t==='—'){say('Generate the tags first, then download.',false);return;}
downloadText(t,'meta-tags.html','text/html');say('Downloaded meta-tags.html.',true);
});
document.getElementById('mgClear').addEventListener('click',function(){
['mgTitle','mgCanon','mgDesc','mgKw','mgAuthor','mgOgTitle','mgOgDesc','mgOgImg','mgTwSite','mgTwCreator','mgTwTitle','mgTwDesc','mgTwImg'].forEach(function(id){document.getElementById(id).value='';});
document.getElementById('mgTitleN').textContent='0';document.getElementById('mgDescN').textContent='0';
document.getElementById('mgOut').textContent='—';
document.getElementById('mgPrevTitle').textContent='Your page title will appear here';
document.getElementById('mgPrevDesc').textContent='Your meta description will appear here.';
say('',true);
});
})();