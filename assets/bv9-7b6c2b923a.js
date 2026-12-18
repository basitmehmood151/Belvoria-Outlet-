/* Belvoria Batch 6 — Spam Score Checker */
(function(){
function say(m,ok){msg('ssMsg',m,ok);}
function contentSignals(html){
var out={words:0,topWord:null,topPct:0,links:0,extLinks:0};
if(!html) return out;
var linkRe=/<a[^>]+href=["']([^"']*)["']/gi, m;
while((m=linkRe.exec(html))!==null){
out.links++;
if(/^https?:\/\//i.test(m[1])) out.extLinks++;
}
var body=html.replace(/<script[\s\S]*?<\/script>/gi,' ').replace(/<style[\s\S]*?<\/style>/gi,' ')
.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().toLowerCase();
var words=body?body.split(' ').filter(function(w){return /^[a-z]{3,}$/.test(w);}):[];
out.words=words.length;
var counts={};
words.forEach(function(w){ counts[w]=(counts[w]||0)+1; });
var top=null, topN=0;
Object.keys(counts).forEach(function(w){ if(counts[w]>topN){topN=counts[w];top=w;} });
out.topWord=top; out.topPct=words.length?Math.round(topN/words.length*100):0;
return out;
}
document.getElementById('ssRun').addEventListener('click',async function(){
var raw=document.getElementById('ssUrl').value.trim();
if(!raw){say('Enter a website URL or domain first.',false);return;}
var u=raw;
if(!/^https?:\/\//i.test(u)) u='https://'+u;
var domain='';
try{ domain=new URL(u).hostname.replace(/^www\./,''); }catch(e){ say('That URL does not look valid.',false); return; }
say('Checking spam signals for '+u+'...',true);
document.getElementById('ssOut').innerHTML='';
['ssScore','ssRisk','ssAge','ssRedirects'].forEach(function(id){document.getElementById(id).textContent='—';});
var flags=[]; // {name, raised, detail, measured} — a signal whose data
// fetch failed is unmeasured: it is never counted as raised, and if most
// signals are unmeasured no risk verdict is given at all.
function flag(name,raised,detail,measured){ flags.push({name:name,raised:!!raised,detail:detail||'',measured:measured!==false}); }
// 1. HTTPS
var httpsOk=null, fetchInfo=null;
try{
var f=await bvCall('/api/fetch?url='+encodeURIComponent(u));
fetchInfo=f;
httpsOk=!!(f&&f.ok&&f.finalStatus&&f.finalStatus<400);
}catch(e){ httpsOk=null; }
flag('No HTTPS',httpsOk===false,httpsOk===null?'Could not be checked.':(httpsOk?'The page loads over HTTPS.':'The page does not load over HTTPS.'),httpsOk!==null);
// 2. Redirect chain
var redirs=null;
if(fetchInfo&&fetchInfo.chain) redirs=fetchInfo.chain.length-1;
flag('Long redirect chain',redirs!==null&&redirs>2,redirs===null?'Could not be checked.':(redirs===0?'No redirects.':redirs+' redirect'+(redirs===1?'':'s')+' before the final page.'),redirs!==null);
// 3. Not indexed
var indexed=null, idxErr=null;
try{
var ix=await bvCall('/api/indexcheck?url='+encodeURIComponent(u));
indexed=!!(ix&&ix.found);
}catch(e){ idxErr=e.message||'The index check could not run.'; }
flag('Not in the public index',indexed===false,indexed===null?('Could not be checked'+(idxErr?' — '+idxErr:'.')):(indexed?'The page is in the public web index.':'The page was not found in the public web index.'),indexed!==null);
// 4. Very young domain
var ageYears=null, rdapErr=null;
try{
var rd=await bvRdap(domain);
if(rd.registered) ageYears=(Date.now()-new Date(rd.registered).getTime())/(365.25*24*3600*1000);
}catch(e){ rdapErr=e.message||'RDAP could not be read.'; }
flag('Very young domain',ageYears!==null&&ageYears<1,ageYears===null?('Could not be checked'+(rdapErr?' — '+rdapErr:'.')):('Registered '+ageYears.toFixed(1)+' year'+(ageYears<2?'':'s')+' ago.'),ageYears!==null);
// 5. No Tranco rank — a failed Tranco fetch is unmeasured, never a
// raised "no rank" signal: only a successful lookup with no rank counts.
var trancoRank=null, trancoErr=null;
try{
var tr=await bvTranco(domain);
if(tr&&tr.ranks&&tr.ranks.length) trancoRank=tr.ranks[tr.ranks.length-1].rank;
}catch(e){ trancoErr=e.message||'The Tranco list could not be read.'; }
flag('No traffic rank',trancoErr===null&&trancoRank===null,trancoErr?('Could not be checked — '+trancoErr):(trancoRank===null?'Not in the Tranco top 1 million.':'Tranco rank #'+trancoRank.toLocaleString('en-US')+'.'),trancoErr===null);
// 6-8. Content signals (need HTML)
var html=document.getElementById('ssHtml').value, htmlNote='';
if(!html){
try{
var r=await bvTimedFetch(u,{mode:'cors'},15000);
if(r.ok){
var ct=(r.headers.get('content-type')||'').toLowerCase();
if(ct.indexOf('text/html')>=0||ct.indexOf('text/plain')>=0) html=await r.text();
else htmlNote='That URL did not return an HTML page.';
}else htmlNote='That URL answered HTTP '+r.status+'.';
}catch(e){
htmlNote='The page HTML could not be read directly (most sites block cross-origin reading) — paste the HTML above to include the content signals.';
}
}
var cs=contentSignals(html);
var hasHtml=!!html;
flag('Keyword stuffing',hasHtml&&cs.topPct>5,hasHtml?(cs.topWord?('The most repeated word is "'+cs.topWord+'" at '+cs.topPct+'% of words.'):'No repeated-word signal found.'):('Not measured'+(htmlNote?' — '+htmlNote:'.')),hasHtml);
flag('Thin content',hasHtml&&cs.words<200,hasHtml?(cs.words.toLocaleString('en-US')+' words on the page.') :('Not measured'+(htmlNote?' — '+htmlNote:'.')),hasHtml);
var extPct=cs.links?Math.round(cs.extLinks/cs.links*100):0;
flag('Mostly external links',hasHtml&&cs.links>=10&&extPct>50,hasHtml?(cs.links+' links, '+extPct+'% of them external.'):('Not measured'+(htmlNote?' — '+htmlNote:'.')),hasHtml);
var measured=flags.filter(function(f){return f.measured;}).length;
var raised=flags.filter(function(f){return f.raised;}).length;
var risk=measured<4?'Not measured':(raised<=1?'Low':(raised<=3?'Medium':'High'));
document.getElementById('ssScore').textContent=measured<4?'Not measured':raised+' / 8';
document.getElementById('ssRisk').textContent=risk;
document.getElementById('ssAge').textContent=ageYears===null?'Unknown':(ageYears<1?Math.round(ageYears*12)+' months':ageYears.toFixed(1)+' years');
document.getElementById('ssRedirects').textContent=redirs===null?'Unknown':redirs;
var verdictLine=measured<4
?'The spam signals for this site could not be assessed — only '+measured+' of 8 signals could be checked, so no risk level is given. A Low/Medium/High verdict from near-zero evidence would be misleading.'
:(raised+' of 8 spam signals raised — risk level <b>'+risk+'</b>. '
+(risk==='Low'?'No strong spam clues were found.':(risk==='Medium'?'A few spam clues are present — worth a closer look before trusting or linking to this site.':'Several spam clues are present — treat this site with caution.'))
+(measured<8?' ('+(8-measured)+' of 8 signals could not be checked — see the table.)':''));
var htmlOut='<p style="line-height:1.7"><b>Verdict:</b> '+verdictLine
+'</p><table><tr><th>Spam signal</th><th>Raised?</th><th>What was measured</th></tr>';
flags.forEach(function(f){
htmlOut+='<tr><td><b>'+esc(f.name)+'</b></td><td>'+(f.measured?(f.raised?'<b style="color:#dc2626">Yes</b>':'No'):'Not measured')+'</td><td>'+esc(f.detail)+'</td></tr>';
});
htmlOut+='</table><p style="line-height:1.7">This is <b>Belvoria\u2019s own estimate</b> from 8 measurable signals. It is NOT Moz Spam Score (which uses 17 proprietary flags). A low count does not prove a site is safe, and a high count does not prove it is spam — the signals are clues, not a verdict.</p>';
document.getElementById('ssOut').innerHTML=htmlOut;
if(measured<4) say('The spam signals could not be assessed: only '+measured+' of 8 signals could be checked.',false);
else say('Done — '+raised+' of 8 spam signals raised ('+risk+' risk).',true);
});
document.getElementById('ssClear').addEventListener('click',function(){
document.getElementById('ssUrl').value='';
document.getElementById('ssHtml').value='';
['ssScore','ssRisk','ssAge','ssRedirects'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('ssOut').innerHTML='';
say('',true);
});
})();