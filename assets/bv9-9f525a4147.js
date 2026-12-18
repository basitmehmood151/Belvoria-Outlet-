/* Belvoria Batch 8 — Bulk Domain Rating Checker */
(function(){
function say(m,ok){msg('bdMsg',m,ok);}
var lastCsv='';
document.getElementById('bdRun').addEventListener('click',async function(){
var raw=document.getElementById('bdList').value.trim();
if(!raw){say('Paste at least one domain first.',false);return;}
var domains=raw.split(/\n+/).map(function(s){return bvCleanDomain(s);}).filter(function(s){return s&&bvValidDomain(s);});
domains=domains.filter(function(s,i,a){return a.indexOf(s)===i;});
if(!domains.length){say('No valid domains found — paste domains one per line, for example example.com.',false);return;}
if(domains.length>10){say('Only the first 10 domains will be checked.',true); domains=domains.slice(0,10);}
var out=document.getElementById('bdOut');
out.innerHTML='<p>Checking '+domains.length+' domain'+(domains.length>1?'s':'')+' — this takes a few seconds...</p>';
say('Checking '+domains.length+' domain'+(domains.length>1?'s':'')+'...',true);
var rows=[];
for(var i=0;i<domains.length;i++){
var d=domains[i];
out.innerHTML='<p>Checking '+domains.length+' domains — '+(i+1)+' of '+domains.length+' ('+esc(d)+')...</p>';
var r=await bvDomainScore(d);
/* Honesty: bvDomainScore scores an unmeasured signal as 0 points, so
a domain whose lookups all failed would show "0/100 Very weak" —
a verdict from zero measured inputs. Count what was actually
measured instead: if nothing was measured, there is no score;
if only some signals were measured, the score is partial. */
var measured=0, measuredMax=0;
if(r.parts.agePts!==null){measured++;measuredMax+=30;}
if(r.parts.rankPts!==null){measured++;measuredMax+=30;}
if(r.parts.httpsPts!==null){measured++;measuredMax+=10;}
if(r.parts.indexed!==null){measured++;measuredMax+=20;}
if(r.parts.regPts!==null){measured++;measuredMax+=10;}
r.measured=measured; r.measuredMax=measuredMax;
if(measured===0){
r.score=null;
r.verdict='Could not be measured — none of the five signals (domain age, Tranco rank, HTTPS, index presence, registrar) could be read for this domain.';
}else if(measured<5){
r.partial=true;
r.verdict=r.verdict+' (Partial — only '+measured+' of 5 signals could be measured.)';
}
rows.push({domain:d,score:r.score,verdict:r.verdict,parts:r.parts,notes:r.notes,measured:measured,measuredMax:measuredMax,partial:!!r.partial});
}
rows.sort(function(a,b){return (b.score===null?-1:b.score)-(a.score===null?-1:a.score);});
var html='<table><tr><th>#</th><th>Domain</th><th>Score / 100</th><th>Verdict</th><th>Age</th><th>Tranco</th><th>HTTPS</th><th>Indexed</th><th>Registrar</th></tr>'
+rows.map(function(r,i){
return '<tr><td>'+(i+1)+'</td><td><b>'+esc(r.domain)+'</b></td><td>'+(r.score===null?'Not measured':'<b>'+r.score+' / 100'+(r.partial?' *':'')+'</b>')+'</td><td>'+esc(r.verdict)+'</td>'
+'<td>'+(r.parts.agePts===null?'—':r.parts.agePts+' pts')+'</td>'
+'<td>'+(r.parts.rankPts===null?'—':r.parts.rankPts+' pts')+'</td>'
+'<td>'+(r.parts.httpsPts===null?'—':(r.parts.httpsPts?'Yes':'No'))+'</td>'
+'<td>'+(r.parts.indexed===null?'—':(r.parts.indexed?'Yes':'No'))+'</td>'
+'<td>'+(r.parts.regPts===null?'—':(r.parts.regPts?'Yes':'No'))+'</td></tr>';
}).join('')
+'</table>'
+rows.map(function(r){
return '<p style="line-height:1.7"><b>'+esc(r.domain)+' — '+(r.score===null?'could not be measured':r.score+' / 100')+' ('+esc(r.verdict)+').</b> '+(r.notes.length?r.notes.map(esc).join(' '):'All five signals were measured.')+'</p>';
}).join('')
+'<p style="line-height:1.7">Scoring: domain age (up to 30 points), Tranco rank (up to 30), HTTPS (10), Common Crawl index presence (20), registrar (10). This is Belvoria&apos;s own estimate from public data — not Moz DA or Ahrefs DR.</p>'
+'<p style="line-height:1.7">* A partial score counts only the signals that could actually be measured — a signal that failed is left out, never scored as zero. A domain whose signals could not be measured at all gets no score, not 0 / 100.</p>';
out.innerHTML=html;
lastCsv='domain,score,verdict,age_points,tranco_points,https,indexed,registrar\n'
+rows.map(function(r){return [r.domain,r.score===null?'':r.score,'"'+r.verdict+'"',r.parts.agePts===null?'':r.parts.agePts,r.parts.rankPts===null?'':r.parts.rankPts,r.parts.httpsPts===null?'':(r.parts.httpsPts?'yes':'no'),r.parts.indexed===null?'':(r.parts.indexed?'yes':'no'),r.parts.regPts===null?'':(r.parts.regPts?'yes':'no')].join(',');}).join('\n');
if(rows[0].score===null) say('Done — '+rows.length+' domain'+(rows.length>1?'s':'')+' checked, but none of them could be measured — the lookup services could not be reached, so no score is shown.',false);
else say('Done — '+rows.length+' domain'+(rows.length>1?'s':'')+' rated. Best measured: '+rows[0].domain+' ('+rows[0].score+'/100'+(rows[0].partial?', partial':'')+').',true);
});
document.getElementById('bdCsv').addEventListener('click',function(){
if(!lastCsv){say('Nothing to download yet — check some domains first.',false);return;}
downloadText(lastCsv,'bulk-domain-ratings.csv');
});
document.getElementById('bdClear').addEventListener('click',function(){
document.getElementById('bdList').value='';
document.getElementById('bdOut').innerHTML='';
lastCsv='';
say('',true);
});
})();