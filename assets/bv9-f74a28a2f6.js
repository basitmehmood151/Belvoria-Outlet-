/* Belvoria Batch 7 — AI Content Detector */
(function(){
function say(m,ok){msg('adMsg',m,ok);}
var COMMON=new Set(('the of and a to in is you that it he was for on are as with his they i at be this have from or one had by word but not what all were we when your can said there use an each which she do how their if will up other about out many then them these so some her would make like him into time has look two more write go see number no way could people my than first water been call who oil its now find long down day did get come made may part over new sound take only little work know place year live me back give most very after thing our just name good sentence man think say great where help through much before line right too mean old any same tell boy follow came want show also around form three small set put end does another well large must big even such because turn here why ask went men read need land different home us move try kind hand picture again change off play spell air away animal house point page letter mother answer found study still learn should world high every near add food between own below country plant last school father keep tree never start city earth eye light thought head under story saw left few while along might close something seem next hard open example begin life always those both paper together got group often run').split(' '));
var OPENERS=['in today\'s','moreover','furthermore','it is important to note','in conclusion','it is worth noting','additionally','consequently','nevertheless','firstly','secondly','lastly','in summary','overall,'];
var TELLS=['delve','tapestry','landscape','crucial','pivotal','spearhead','leverage','utilize','facilitate','paradigm','holistic','robust','seamless','cutting-edge','game-changer','ever-evolving','in the realm of','a testament to','it is important to note','in today\'s fast-paced world'];
document.getElementById('adSample').addEventListener('click',function(){
document.getElementById('adText').value='In today\'s fast-paced world, it is important to note that technology plays a crucial role in our daily lives. Moreover, the landscape of modern communication has evolved significantly. Furthermore, it is essential to leverage digital tools to facilitate better outcomes. In conclusion, the tapestry of innovation continues to shape our ever-evolving society in a seamless and robust manner.';
say('AI-style sample loaded — click Detect AI Content.',true);
});
document.getElementById('adRun').addEventListener('click',function(){
var text=document.getElementById('adText').value;
var words=bvWords(text);
if(words.length<50){say('Paste at least 50 words first — a shorter text has too little signal to score.',false);return;}
var sents=bvSentences(text);
var signals=[],score=0;
// 1. sentence-length variety (burstiness)
var lens=sents.map(function(s){return s.split(/\s+/).length;});
var mean=lens.reduce(function(a,b){return a+b;},0)/lens.length;
var sd=Math.sqrt(lens.reduce(function(a,b){return a+Math.pow(b-mean,2);},0)/lens.length);
var cv=mean?sd/mean:0;
var pts=cv<0.45?18:(cv<0.7?8:0);
score+=pts;
signals.push(['Sentence-length variety (burstiness)','CV '+cv.toFixed(2)+' — AI text is usually very even',pts,'AI text keeps sentence lengths similar; human writing mixes short and long sentences.']);
// 2. word variety (type-token ratio)
var uniq={};
words.forEach(function(w){uniq[w.toLowerCase().replace(/[^a-z]/g,'')]=1;});
var ttr=Object.keys(uniq).length/words.length;
pts=ttr<0.45?15:(ttr<0.6?7:0);
score+=pts;
signals.push(['Word variety (unique words)','TTR '+ttr.toFixed(2)+' — '+(Object.keys(uniq).length)+' unique of '+words.length+' words',pts,'Low variety (same words again and again) leans AI.']);
// 3. average word length
var avgW=words.reduce(function(a,w){return a+w.replace(/[^a-z]/gi,'').length;},0)/words.length;
pts=avgW>5.2?8:0;
score+=pts;
signals.push(['Average word length',avgW.toFixed(1)+' letters',pts,'AI text often uses longer, more formal words.']);
// 4. AI opener phrases
var low=text.toLowerCase();
var foundOpen=OPENERS.filter(function(o){return low.indexOf(o)>=0;});
pts=Math.min(foundOpen.length*12,24);
score+=pts;
signals.push(['AI-style openers',foundOpen.length?foundOpen.join(', '):'none found',pts,'Phrases like "moreover" and "in conclusion" are common in AI text.']);
// 5. AI tell words
var foundTell=TELLS.filter(function(o){return low.indexOf(o)>=0;});
pts=Math.min(foundTell.length*6,18);
score+=pts;
signals.push(['AI tell words',foundTell.length?foundTell.join(', '):'none found',pts,'Words like "delve", "tapestry" and "leverage" appear far more in AI text than in human writing.']);
// 6. em-dash frequency
var dashes=(text.match(/—/g)||[]).length;
pts=dashes>2?8:0;
score+=pts;
signals.push(['Em-dash use',dashes+' em-dash'+(dashes===1?'':'es'),pts,'Heavy em-dash use is a known AI tell.']);
// 7. predictable-word ratio
var common=0;
words.forEach(function(w){if(COMMON.has(w.toLowerCase().replace(/[^a-z]/g,'')))common++;});
var ratio=common/words.length;
pts=ratio>0.55?10:0;
score+=pts;
signals.push(['Predictable words',(ratio*100).toFixed(0)+'% of words are among the most common English words',pts,'AI text leans on the most predictable words; humans use rarer ones.']);
// 8. sentences starting with "The"
var theStart=sents.filter(function(s){return /^the\s/i.test(s);}).length;
var theRatio=sents.length?theStart/sents.length:0;
pts=theRatio>0.4?6:0;
score+=pts;
signals.push(['Sentences starting with "The"',(theRatio*100).toFixed(0)+'% of sentences',pts,'AI text often starts sentence after sentence with "The".']);
score=Math.max(0,Math.min(100,score));
var band=score<30?'Low':(score<50?'Unclear':(score<75?'Medium':'High'));
document.getElementById('adScore').textContent=score+' / 100';
document.getElementById('adBand').textContent=band;
document.getElementById('adWords').textContent=words.length;
document.getElementById('adSents').textContent=sents.length;
var html='<h3 style="margin:4px 0 8px">Likelihood: '+band+' ('+score+' / 100)</h3>'
+'<p style="line-height:1.7">This is a <b>likelihood, not a verdict</b>. A '+band.toLowerCase()+' score means the text shows '+(band==='Low'?'few':(band==='Unclear'?'some mixed':(band==='Medium'?'several':'many')))+' of the patterns this tool measures. Human writers can sound robotic, and AI text can be edited to sound human.</p>'
+'<table><tr><th>Signal</th><th>Measured value</th><th>Points</th><th>Why it matters</th></tr>'
+signals.map(function(s){return '<tr><td><b>'+esc(s[0])+'</b></td><td>'+esc(s[1])+'</td><td>'+s[2]+'</td><td>'+esc(s[3])+'</td></tr>';}).join('')
+'</table>';
document.getElementById('adOut').innerHTML=html;
say('Done — likelihood '+band+' ('+score+'/100). Use it as a clue, not a verdict.',true);
});
document.getElementById('adClear').addEventListener('click',function(){
document.getElementById('adText').value='';
['adScore','adBand','adWords','adSents'].forEach(function(id){document.getElementById(id).textContent='—';});
document.getElementById('adOut').innerHTML='';
say('',true);
});
})();