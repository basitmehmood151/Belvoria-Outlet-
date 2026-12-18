/* Belvoria Batch 8 — PTCL Speed Test */
(function(){
function say(m,ok){msg('stMsg',m,ok);}
function bar(p){document.getElementById('stBar').style.width=p+'%';}
function mbps(bytes,ms){return (bytes*8)/(ms/1000)/1000000;}
function verdict(down){
if(down===null) return 'Unknown';
if(down>=100) return 'Excellent';
if(down>=50) return 'Very good';
if(down>=25) return 'Good';
if(down>=10) return 'Fair';
if(down>=5) return 'Slow';
return 'Very slow';
}
async function timeGet(url){
var t0=performance.now();
var r=await bvTimedFetch(url,null,30000);
if(!r.ok) throw new Error('Speed server answered HTTP '+r.status+'.');
await r.arrayBuffer();
return performance.now()-t0;
}
document.getElementById('stRun').addEventListener('click',async function(){
var btn=document.getElementById('stRun');
btn.disabled=true;
['stDown','stUp','stPing','stVerdict'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('stOut').innerHTML='';
bar(2);
try{
// 1. latency: 3 tiny requests, take the fastest
say('Step 1 of 3: measuring latency...',true);
var lats=[];
for(var i=0;i<3;i++){
try{ lats.push(await timeGet('https://speed.cloudflare.com/__down?bytes=0')); }catch(e){}
bar(5+i*5);
}
if(!lats.length) throw new Error('The speed server could not be reached.');
var lat=Math.round(Math.min.apply(null,lats));
document.getElementById('stPing').textContent=lat+' ms';
// 2. download: 10 MB
say('Step 2 of 3: measuring download speed (10 MB)...',true);
bar(25);
var downMs=await timeGet('https://speed.cloudflare.com/__down?bytes=10000000');
var down=mbps(10000000,downMs);
document.getElementById('stDown').textContent=down.toFixed(1)+' Mbps';
bar(65);
// 3. upload: 1 MB POST
say('Step 3 of 3: measuring upload speed (1 MB)...',true);
var payload=new Uint8Array(1000000);
for(var j=0;j<payload.length;j+=997) payload[j]=j%251;
var t0=performance.now();
var ur=await bvTimedFetch('https://speed.cloudflare.com/__up',{method:'POST',body:payload},30000);
if(!ur.ok) throw new Error('The upload test answered HTTP '+ur.status+'.');
await ur.text();
var upMs=performance.now()-t0;
var up=mbps(1000000,upMs);
document.getElementById('stUp').textContent=up.toFixed(1)+' Mbps';
bar(100);
var v=verdict(down);
document.getElementById('stVerdict').textContent=v;
var html='<table><tr><th>Measure</th><th>Result</th><th>What it means</th></tr>'
+'<tr><td><b>Download</b></td><td><b>'+down.toFixed(1)+' Mbps</b></td><td>How fast you can pull data down — streaming, downloads, web pages</td></tr>'
+'<tr><td><b>Upload</b></td><td><b>'+up.toFixed(1)+' Mbps</b></td><td>How fast you can send data up — video calls, file uploads, backups</td></tr>'
+'<tr><td><b>Latency</b></td><td><b>'+lat+' ms</b></td><td>Round-trip delay — low is better for calls and games</td></tr>'
+'<tr><td><b>Verdict</b></td><td><b>'+v+'</b></td><td>'+(down>=25?'Good enough for HD streaming and video calls.':(down>=10?'Fine for browsing and standard video; 4K will struggle.':'Slow — video will buffer and large downloads will take a while.'))+'</td></tr></table>'
+'<p style="line-height:1.7">Measured against Cloudflare&apos;s public speed-test servers. This is a snapshot of the connection you are on right now — PTCL or any other ISP — not a guarantee of your plan&apos;s advertised speed.</p>';
document.getElementById('stOut').innerHTML=html;
say('Done — download '+down.toFixed(1)+' Mbps, upload '+up.toFixed(1)+' Mbps, latency '+lat+' ms.',true);
}catch(e){
bar(0);
document.getElementById('stOut').innerHTML='<p style="line-height:1.7"><b>The speed test could not run.</b> '+esc(e.message||'The speed server could not be reached.')+' Check your connection and try again.</p>';
say('Speed test failed: '+(e.message||'the speed server could not be reached'),false);
}finally{
btn.disabled=false;
}
});
document.getElementById('stClear').addEventListener('click',function(){
['stDown','stUp','stPing','stVerdict'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('stOut').innerHTML='';
bar(0);
say('',true);
});
})();