/* Belvoria Batch 8 — What Is My Browser */
(function(){
function say(m,ok){msg('wbMsg',m,ok);}
function parseBrowser(ua){
var m;
if((m=ua.match(/Edg\/([\d.]+)/))) return {name:'Microsoft Edge',version:m[1]};
if((m=ua.match(/OPR\/([\d.]+)/))) return {name:'Opera',version:m[1]};
if((m=ua.match(/Chrome\/([\d.]+)/))) return {name:'Google Chrome',version:m[1]};
if((m=ua.match(/Firefox\/([\d.]+)/))) return {name:'Mozilla Firefox',version:m[1]};
if((m=ua.match(/Version\/([\d.]+).*Safari/))) return {name:'Apple Safari',version:m[1]};
if((m=ua.match(/Safari\/([\d.]+)/))) return {name:'Safari',version:m[1]};
if((m=ua.match(/MSIE ([\d.]+)/))) return {name:'Internet Explorer',version:m[1]};
if(/Trident\//.test(ua)) return {name:'Internet Explorer',version:'11'};
return {name:'Unknown browser',version:'—'};
}
function parseOs(ua){
if(/Windows NT 10/.test(ua)) return 'Windows 10 / 11';
if(/Windows NT 6\.3/.test(ua)) return 'Windows 8.1';
if(/Windows NT 6\.1/.test(ua)) return 'Windows 7';
if(/Windows/.test(ua)) return 'Windows';
if(/Mac OS X (\d+)[_.](\d+)/.test(ua)){var m=ua.match(/Mac OS X (\d+)[_.](\d+)/); return 'macOS '+m[1]+'.'+m[2];}
if(/Android (\d+(?:\.\d+)?)/.test(ua)){var a=ua.match(/Android (\d+(?:\.\d+)?)/); return 'Android '+a[1];}
if(/iPhone|iPad/.test(ua)) return 'iOS';
if(/Linux/.test(ua)) return 'Linux';
return 'Unknown';
}
var lastReport='';
async function read(){
var ua=navigator.userAgent||'';
var b=parseBrowser(ua);
var os=parseOs(ua);
document.getElementById('wbBrowser').textContent=b.name;
document.getElementById('wbVersion').textContent=b.version;
document.getElementById('wbOs').textContent=os;
var ip='Not measured', geo='';
try{
var g=await bvCall('/api/geoip');
if(g&&g.query){ ip=g.query; geo=[g.city,g.regionName,g.country].filter(function(s){return s;}).join(', '); }
else if(g&&g.ip){ ip=g.ip; }
}catch(e){ ip='Not measured — the Belvoria API could not be reached.'; }
document.getElementById('wbIp').textContent=ip;
var rows=[];
var row=function(k,v){rows.push('<tr><td><b>'+k+'</b></td><td>'+v+'</td></tr>');};
row('Browser',esc(b.name));
row('Version',esc(b.version));
row('Operating system',esc(os));
row('User agent',esc(ua||'Not available'));
row('Platform',esc(navigator.platform||'Not available'));
row('Language',esc(navigator.language||'Not available')+(navigator.languages&&navigator.languages.length?' ('+navigator.languages.map(esc).join(', ')+')':''));
row('Screen size',window.screen.width+' × '+window.screen.height+' px');
row('Viewport (window)',window.innerWidth+' × '+window.innerHeight+' px');
row('Device pixel ratio',String(window.devicePixelRatio||1));
row('Touch support',('ontouchstart' in window||navigator.maxTouchPoints>0)?('Yes ('+navigator.maxTouchPoints+' touch points)'):'No');
row('Cookies enabled',navigator.cookieEnabled?'Yes':'No');
row('JavaScript enabled','Yes — this page runs JavaScript to read these details');
row('Online',navigator.onLine?'Yes':'No — you appear to be offline');
row('Do Not Track',navigator.doNotTrack==='1'?'On':(navigator.doNotTrack==='0'?'Off':'Not set'));
row('Your public IP',esc(ip));
if(geo) row('IP location (approx.)',esc(geo));
var html='<table><tr><th>Detail</th><th>Value</th></tr>'+rows.join('')+'</table>'
+'<p style="line-height:1.7">These details were read live from the browser you are using right now. Copy the report and paste it into a support ticket whenever a site asks "what browser are you using?" — it answers the question in one go.</p>';
document.getElementById('wbOut').innerHTML=html;
lastReport=rows.map(function(r){return r.replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();}).join('\n');
say('Done — details read from your browser'+(ip.indexOf('Not measured')===0?' (the IP lookup could not run).':'.'),true);
}
document.getElementById('wbRefresh').addEventListener('click',read);
document.getElementById('wbCopy').addEventListener('click',function(){
if(!lastReport){say('Nothing to copy yet — the details are still loading.',false);return;}
copyText(lastReport,'Browser report copied');
});
window.addEventListener('resize',function(){
var out=document.getElementById('wbOut');
if(out&&out.innerHTML) read();
});
read();
})();