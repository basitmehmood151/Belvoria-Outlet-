/* Belvoria Batch 7 — AI Humanizer */
(function(){
function say(m,ok){msg('huMsg',m,ok);}
var STIFF=[
['It is important to note that','note that'],
['It is worth noting that','note that'],
['In conclusion,','to sum up,'],
['In today\'s fast-paced world','today'],
['In today’s fast-paced world','today'],
['Moreover,','also,'],
['Furthermore,','also,'],
['Additionally,','also,'],
['Nevertheless,','still,'],
['Consequently,','so,'],
['In order to','to'],
['Due to the fact that','because'],
['A large number of','many'],
['A wide range of','many'],
['It is crucial to','you need to'],
['It is essential to','you need to'],
['utilize','use'],
['utilise','use'],
['facilitate','help'],
['leverage','use'],
['delve into','look into'],
['delve','dig into'],
['tapestry','mix'],
['landscape','field'],
['spearhead','lead'],
['pivotal','key'],
['crucial','key'],
['commence','start'],
['terminate','end'],
['ascertain','find out'],
['endeavor','try'],
['endeavour','try'],
['demonstrate','show'],
['approximately','about'],
['subsequently','then'],
['nevertheless','still']
];
var CONTRACT=[
['do not','don\'t'],['does not','doesn\'t'],['did not','didn\'t'],
['cannot','can\'t'],['could not','couldn\'t'],['should not','shouldn\'t'],
['would not','wouldn\'t'],['will not','won\'t'],['is not','isn\'t'],
['are not','aren\'t'],['was not','wasn\'t'],['were not','weren\'t'],
['it is','it\'s'],['that is','that\'s'],['there is','there\'s'],
['I am','I\'m'],['you are','you\'re'],['we are','we\'re'],
['they are','they\'re'],['I will','I\'ll'],['you will','you\'ll'],
['it will','it\'ll'],['have not','haven\'t'],['has not','hasn\'t']
];
function splitLong(text){
var sents=bvSentences(text);
var out=[];
sents.forEach(function(s){
var words=s.split(/\s+/);
if(words.length>28){
var m=s.match(/^(.+?),\s+and\s+(.+)$/);
if(m){
out.push(m[1].trim()+'.');
out.push(m[2].charAt(0).toUpperCase()+m[2].slice(1).trim());
return;
}
var m2=s.match(/^(.+?);\s+(.+)$/);
if(m2){
out.push(m2[1].trim()+'.');
out.push(m2[2].charAt(0).toUpperCase()+m2[2].slice(1).trim());
return;
}
}
out.push(s);
});
return out.join(' ');
}
document.getElementById('huSample').addEventListener('click',function(){
document.getElementById('huText').value='It is important to note that in today\'s fast-paced world, it is crucial to leverage technology in order to facilitate better outcomes. Moreover, it is essential to utilize data effectively, because a large number of organizations do not understand the landscape. Furthermore, the results demonstrate that success does not happen by accident.';
say('Sample loaded — click Humanize Text.',true);
});
document.getElementById('huRun').addEventListener('click',function(){
var text=document.getElementById('huText').value;
var words=bvWords(text);
if(words.length<30){say('Paste at least 30 words first.',false);return;}
var before=bvFlesch(text);
var out=text, changed=0;
STIFF.forEach(function(pair){
var re=new RegExp(pair[0].replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi');
out=out.replace(re,function(m){
changed++;
if(m===m.toUpperCase()&&/[A-Z]/.test(m)) return pair[1].toUpperCase();
if(m[0]===m[0].toUpperCase()) return pair[1].charAt(0).toUpperCase()+pair[1].slice(1);
return pair[1];
});
});
CONTRACT.forEach(function(pair){
var re=new RegExp('\\b'+pair[0].replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','gi');
out=out.replace(re,function(m){
changed++;
if(m[0]===m[0].toUpperCase()) return pair[1].charAt(0).toUpperCase()+pair[1].slice(1);
return pair[1];
});
});
var beforeSplit=out;
out=splitLong(out);
if(out!==beforeSplit) changed+=2;
var after=bvFlesch(out);
var diffWords=bvWords(out).length;
var changedPct=words.length?Math.round(changed/words.length*100):0;
document.getElementById('huOut').value=out;
document.getElementById('huEaseB').textContent=before.ease;
document.getElementById('huEaseA').textContent=after.ease;
document.getElementById('huLenB').textContent=before.avgLen+' words';
document.getElementById('huChanged').textContent=changed+' ('+changedPct+'%)';
say('Done — readability '+before.ease+' → '+after.ease+', '+changed+' edits. Read it out loud and fix anything that still sounds stiff.',true);
});
document.getElementById('huCopy').addEventListener('click',function(){
var v=document.getElementById('huOut').value;
if(!v){say('Nothing to copy yet — humanize some text first.',false);return;}
copyText(v,'Humanized text copied');
});
document.getElementById('huDl').addEventListener('click',function(){
var v=document.getElementById('huOut').value;
if(!v){say('Nothing to download yet — humanize some text first.',false);return;}
downloadText(v,'humanized-text.txt');
});
document.getElementById('huClear').addEventListener('click',function(){
document.getElementById('huText').value='';
document.getElementById('huOut').value='';
['huEaseB','huEaseA','huLenB','huChanged'].forEach(function(id){document.getElementById(id).textContent='—';});
say('',true);
});
})();