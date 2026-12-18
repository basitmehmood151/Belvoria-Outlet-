/* Belvoria Batch 8 — Google Cache Checker */
(function(){
function say(m,ok){msg('gcMsg',m,ok);}
document.getElementById('gcRun').addEventListener('click',async function(){
var raw=document.getElementById('gcUrl').value.trim();
if(!raw){say('Enter a page URL first.',false);return;}
var u=raw;
if(!/^https?:\/\//i.test(u)) u='https://'+u;
try{new URL(u);}catch(e){say('That address does not look like a valid URL.',false);return;}
document.getElementById('gcOut').innerHTML='';
['gcFound','gcDate','gcAge','gcLive'].forEach(function(id){document.getElementById(id).textContent='—';});
say('Checking the Wayback Machine for '+u+'...',true);
var live=null;
try{
var f=await bvCall('/api/fetch?url='+encodeURIComponent(u));
live=!!(f&&f.ok&&f.finalStatus&&f.finalStatus<400);
}catch(e){ live=null; }
document.getElementById('gcLive').textContent=live===null?'Unknown':(live?'Yes':'No');
var snap=null, snapErr=null;
try{
snap=await bvWaybackClosest(u);
}catch(e){ snapErr=e.message||'The Wayback Machine could not be reached.'; }
if(snapErr){
document.getElementById('gcFound').textContent='Unknown';
document.getElementById('gcOut').innerHTML='<p style="line-height:1.7"><b>The archive could not be checked.</b> '+esc(snapErr)+' The Wayback Machine may be busy — try again in a minute. Google Cache itself no longer exists (shut down January 2024), so there is no Google cache to check.</p>';
say('Cache check failed: '+snapErr,false);
return;
}
if(!snap||!snap.available){
document.getElementById('gcFound').textContent='None';
document.getElementById('gcDate').textContent='—';
document.getElementById('gcAge').textContent='—';
var saveUrl='https://web.archive.org/save/'+u;
document.getElementById('gcOut').innerHTML='<p style="line-height:1.7"><b>No archived copy found.</b> The Wayback Machine has never saved this page. Google Cache cannot help either — it was shut down in January 2024. You can save a snapshot yourself: <a href="'+esc(saveUrl)+'" target="_blank" rel="noopener">open the Wayback Machine save page</a> and it will archive the page as it looks right now.</p>';
say('No archived copy exists for this page yet.',false);
return;
}
var ts=snap.timestamp||'';
var dateStr='Unknown';
var ageDays=null;
if(/^\d{14}$/.test(ts)){
var y=+ts.slice(0,4), mo=+ts.slice(4,6)-1, da=+ts.slice(6,8);
var dt=new Date(y,mo,da);
dateStr=dt.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
ageDays=Math.floor((Date.now()-dt.getTime())/86400000);
}
document.getElementById('gcFound').textContent='Yes';
document.getElementById('gcDate').textContent=dateStr;
document.getElementById('gcAge').textContent=ageDays===null?'—':(ageDays===0?'Today':(ageDays===1?'Yesterday':(ageDays+' days ago')));
var link=snap.url||('https://web.archive.org/web/'+ts+'/'+u);
var freshness=ageDays===null?'':(ageDays<=7?'The snapshot is fresh — under a week old.':(ageDays<=30?'The snapshot is recent — under a month old.':(ageDays<=180?'The snapshot is a few months old — the live page may have changed since.':'The snapshot is old — over six months. The live page has probably changed a lot since.')));
document.getElementById('gcOut').innerHTML='<table><tr><th>Detail</th><th>Value</th></tr>'
+'<tr><td><b>Archived copy</b></td><td><b>Yes — in the Wayback Machine</b></td></tr>'
+'<tr><td><b>Snapshot date</b></td><td><b>'+esc(dateStr)+'</b></td></tr>'
+'<tr><td><b>How old</b></td><td>'+(ageDays===null?'Unknown':(ageDays+' day'+(ageDays===1?'':'s')+' ago'))+'</td></tr>'
+'<tr><td><b>Page live now</b></td><td>'+(live===null?'Unknown':(live?'Yes':'No — the live page did not answer'))+'</td></tr>'
+'<tr><td><b>Open the snapshot</b></td><td><a href="'+esc(link)+'" target="_blank" rel="noopener">View the archived copy on web.archive.org</a></td></tr></table>'
+'<p style="line-height:1.7">'+esc(freshness)+' Remember: this is the Wayback Machine\'s archive, not Google Cache — Google Cache was shut down in January 2024 and no longer exists.</p>';
say('Done — latest snapshot: '+dateStr+(ageDays!==null?' ('+ageDays+' days ago)':'')+'.',true);
});
document.getElementById('gcClear').addEventListener('click',function(){
document.getElementById('gcUrl').value='';
['gcFound','gcDate','gcAge','gcLive'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('gcOut').innerHTML='';
say('',true);
});
})();