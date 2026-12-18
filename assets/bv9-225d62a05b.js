/* Belvoria Batch 7 shared helpers — Worker calls, file helpers, Tesseract
OCR loader, .docx builder, synonym engine, readability stats. */
var BV_WORKER='https://belvoria-api.belvoria.workers.dev';
async function bvTimedFetch(url,opts,ms){
var c=new AbortController();
var t=setTimeout(function(){c.abort();},ms||20000);
try{return await fetch(url,Object.assign({},opts||{},{signal:c.signal}));}
finally{clearTimeout(t);}
}
async function bvCall(path){
var r;
try{
r=await bvTimedFetch(BV_WORKER+path,null,20000);
}catch(e){
if(e.name==='AbortError') throw new Error('The Belvoria API did not answer within 20 seconds.');
throw new Error('The Belvoria API could not be reached ('+(e.message||'network error')+').');
}
var d;
try{d=await r.json();}catch(e){throw new Error('The Belvoria API answered with something unreadable (HTTP '+r.status+').');}
if(!r.ok||(d&&d.error)){
var em=(d&&d.error)?(d.error.message||d.error):null;
throw new Error(em||('The Belvoria API answered HTTP '+r.status+'.'));
}
return d;
}
function bvReadBytes(file){
return new Promise(function(res,rej){
var r=new FileReader();
r.onload=function(){res(new Uint8Array(r.result));};
r.onerror=function(){rej(new Error('Could not read that file.'));};
r.readAsArrayBuffer(file);
});
}
function bvPdfLib(){
if(window.PDFLib) return Promise.resolve(window.PDFLib);
return BelvoriaLibs.load('pdflib').then(function(){return window.PDFLib;});
}
var PDFJS_WORKER_URL='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
function bvPdfJs(){
var p=window.pdfjsLib?Promise.resolve(window.pdfjsLib)
:BelvoriaLibs.load('pdfjs').then(function(){return window.pdfjsLib;});
return p.then(function(lib){
try{if(!lib.GlobalWorkerOptions.workerSrc)lib.GlobalWorkerOptions.workerSrc=PDFJS_WORKER_URL;}catch(e){}
return lib;
});
}
async function bvPdfDoc(bytes,opts){
var lib=await bvPdfJs();
var cfg={data:bytes};
if(opts&&opts.password) cfg.password=opts.password;
try{
return await lib.getDocument(cfg).promise;
}catch(e){
if(e&&e.name==='PasswordException') throw e;
return await lib.getDocument(Object.assign({},cfg,{disableWorker:true})).promise;
}
}
function bvJsZip(){
if(window.JSZip) return Promise.resolve(window.JSZip);
return BelvoriaLibs.load('jszip').then(function(){return window.JSZip;});
}
function bvTesseract(){
if(window.Tesseract) return Promise.resolve(window.Tesseract);
return BelvoriaLibs.load('tesseract').then(function(){return window.Tesseract;});
}
/* Run Tesseract.js OCR on an image (File, Blob, data URL or canvas).
window.BV_TESS_OPTS may override worker/core/lang paths (used by tests). */
async function bvOcr(image,lang,onProgress){
var Tess=await bvTesseract();
if(!Tess||!Tess.createWorker) throw new Error('The OCR engine did not load — check your connection and try again.');
var opts=window.BV_TESS_OPTS||{};
var o={};
if(opts.workerPath) o.workerPath=opts.workerPath;
if(opts.corePath) o.corePath=opts.corePath;
if(opts.langPath) o.langPath=opts.langPath;
if(typeof opts.gzip!=='undefined') o.gzip=opts.gzip;
if(onProgress) o.logger=onProgress;
var worker=await Tess.createWorker(lang||'eng',1,o);
try{
var res=await worker.recognize(image);
return res.data||{};
}finally{
try{await worker.terminate();}catch(e){}
}
}
function bvXmlEsc(s){
return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
/* Build a real .docx from pages (array of line-arrays). Same hand-written
OOXML as Batch 6 pdf-to-word; layout and images are not preserved. */
async function bvDocxFromLines(pages,appName){
var JSZip=await bvJsZip();
var zip=new JSZip();
var bodyXml='';
pages.forEach(function(lines,pi){
lines.forEach(function(ln){
bodyXml+='<w:p><w:r><w:t xml:space="preserve">'+bvXmlEsc(ln)+'</w:t></w:r></w:p>';
});
if(pi<pages.length-1) bodyXml+='<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
});
var docXml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
+'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
+'<w:body>'+bodyXml
+'<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr>'
+'</w:body></w:document>';
zip.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
+'<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
+'<Default Extension="xml" ContentType="application/xml"/>'
+'<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
+'<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>'
+'<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-package.extended-properties+xml"/>'
+'</Types>');
zip.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
+'<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>'
+'<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>'
+'<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>'
+'</Relationships>');
zip.file('word/document.xml',docXml);
zip.file('word/_rels/document.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>');
zip.file('docProps/core.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
+'<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Converted by Belvoria</dc:title><dc:creator>Belvoria</dc:creator></cp:coreProperties>');
zip.file('docProps/app.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
+'<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>'+bvXmlEsc(appName||'Belvoria')+'</Application></Properties>');
return await zip.generateAsync({type:'uint8array'});
}
/* --- text stats (used by the detector, humanizer and plagiarism tools) --- */
function bvSentences(text){
var parts=String(text||'').split(/(?<=[.!?])\s+/);
return parts.map(function(s){return s.trim();}).filter(function(s){return s.length>0;});
}
function bvWords(text){
return String(text||'').trim().split(/\s+/).filter(function(w){return w.length>0;});
}
function bvSyllables(word){
var w=String(word||'').toLowerCase().replace(/[^a-z]/g,'');
if(!w) return 0;
if(w.length<=3) return 1;
var m=w.match(/[aeiouy]+/g);
var n=m?m.length:1;
if(w.slice(-1)==='e') n-=1;
if(w.slice(-2)==='le'&&w.length>2) n+=1;
return Math.max(1,n);
}
function bvFlesch(text){
var words=bvWords(text);
var sents=bvSentences(text);
if(!words.length||!sents.length) return {ease:0,grade:0,words:0,sentences:0,avgLen:0};
var syl=0;
words.forEach(function(w){syl+=bvSyllables(w);});
var wps=words.length/sents.length;
var spw=syl/words.length;
var ease=206.835-1.015*wps-84.6*spw;
var grade=0.39*wps+11.8*spw-15.59;
return {ease:Math.round(ease*10)/10,grade:Math.round(grade*10)/10,words:words.length,
sentences:sents.length,avgLen:Math.round(wps*10)/10};
}
/* --- synonym engine (rule-based rewriting; NOT AI) --- */
var BV_SYN={
important:['vital','crucial','key'],quickly:['fast','rapidly','swiftly'],very:['extremely','highly','really'],
good:['great','excellent','fine'],bad:['poor','awful','terrible'],big:['large','huge','massive'],
small:['tiny','little','minor'],happy:['glad','pleased','delighted'],help:['assist','aid','support'],
show:['display','reveal','present'],use:['employ','apply'],make:['create','produce','build'],
start:['begin','launch'],new:['fresh','novel','recent'],
old:['aged','ancient','former'],many:['numerous','several','countless'],much:['considerable'],
people:['individuals','folks'],work:['job','task','effort'],
thing:['item','object','matter'],need:['require','demand'],
get:['obtain','receive','acquire'],give:['provide','offer','grant'],take:['grab','accept'],
think:['believe','consider','reckon'],know:['understand','recognize','realize'],
say:['state','mention','declare'],tell:['inform','notify','explain'],ask:['inquire','request'],
answer:['reply','respond'],learn:['study','discover','grasp'],
teach:['instruct','educate','train'],easy:['simple','straightforward','effortless'],
slow:['gradual','unhurried','leisurely'],strong:['powerful','sturdy','robust'],
weak:['feeble','fragile','frail'],beautiful:['lovely','gorgeous','stunning'],
interesting:['fascinating','engaging','captivating'],different:['distinct','diverse','varied'],
same:['identical','equal','similar'],first:['initial','primary','foremost'],
best:['finest','top','leading'],worst:['poorest','lowest'],
problem:['issue','challenge','difficulty'],solution:['answer','fix','remedy'],
result:['outcome','consequence','effect'],example:['instance','sample','illustration'],
idea:['concept','notion','thought'],story:['tale','narrative','account'],
business:['company','enterprise','firm'],
money:['cash','funds','currency'],
world:['globe','planet','earth'],country:['nation','state','land'],
today:['nowadays','currently'],always:['constantly','continually'],
often:['frequently','regularly'],sometimes:['occasionally'],
really:['truly','genuinely','actually'],just:['simply','merely','only'],
also:['additionally','likewise'],however:['nevertheless','nonetheless'],
therefore:['thus','hence','consequently'],
although:['though'],increase:['raise','boost','expand'],
decrease:['reduce','lower','diminish'],improve:['enhance','refine'],
create:['build','produce','generate'],develop:['grow','evolve','advance'],
support:['back','endorse','assist'],decide:['choose','determine','resolve'],
explain:['clarify','describe','outline'],understand:['comprehend','grasp','follow'],
remember:['recall','recollect','retain'],forget:['overlook','neglect','miss'],
find:['discover','locate','uncover'],
see:['observe','notice','spot'],try:['attempt','seek'],want:['desire','wish'],
love:['adore','cherish','treasure'],
hate:['dislike','despise','loathe'],
move:['shift','relocate','transfer'],
walk:['stroll','amble','march'],
talk:['speak','chat','converse'],write:['compose','draft','pen'],
read:['peruse','scan','study'],
live:['reside','dwell','exist'],buy:['purchase','acquire','obtain'],
sell:['offer','trade'],pay:['settle','compensate'],
save:['preserve','conserve','retain'],spend:['expend','invest'],
win:['triumph','prevail','succeed'],lose:['misplace','forfeit','surrender'],
build:['construct','erect','assemble'],break:['shatter','snap','fracture'],
fix:['repair','mend','resolve'],clean:['tidy','purify','wash'],
safe:['secure','protected','shielded'],
sure:['certain','confident','positive'],
true:['accurate','correct','genuine'],false:['untrue','incorrect','mistaken'],
wrong:['incorrect','mistaken','faulty'],
long:['lengthy','extended','prolonged'],short:['brief','concise','compact'],
young:['youthful','juvenile','fresh'],rich:['wealthy','affluent','prosperous'],
poor:['needy','impoverished'],hot:['warm','heated','scorching'],
cold:['chilly','freezing','frosty'],bright:['radiant','luminous','vivid'],
dark:['dim','gloomy','shadowy']
};
function bvApplySynonyms(text,strength){
var parts=String(text||'').split(/(\W+)/);
var changed=0,total=0,idx=0;
var out=parts.map(function(tok){
if(!/^[A-Za-z]+$/.test(tok)) return tok;
var low=tok.toLowerCase();
var alts=BV_SYN[low];
if(!alts||low.length<3) return tok;
total++;
var take=false;
if(strength==='moderate') take=(idx%2===0);
else take=(idx%4===0);
idx++;
if(!take) return tok;
var pick=alts[(total*7+idx)%alts.length];
changed++;
if(tok===tok.toUpperCase()&&tok.length>1) return pick.toUpperCase();
if(tok[0]===tok[0].toUpperCase()) return pick.charAt(0).toUpperCase()+pick.slice(1);
return pick;
});
return {text:out.join(''),changed:changed,total:total};
}
/* --- mechanical sentence restructuring (rule-based; NOT AI) --- */
var BV_PASSIVE={
wrote:['was written','were written'],made:['was made','were made'],
built:['was built','were built'],created:['was created','were created'],
designed:['was designed','were designed'],developed:['was developed','were developed'],
launched:['was launched','were launched'],published:['was published','were published'],
opened:['was opened','were opened'],closed:['was closed','were closed'],
fixed:['was fixed','were fixed'],broke:['was broken','were broken'],
sent:['was sent','were sent'],gave:['was given','were given'],
took:['was taken','were taken'],found:['was found','were found']
};
function bvPassiveFlip(sentence){
var m=sentence.match(/^((?:The|A|An|My|Our|His|Her|Their|This|That)\s+[^,;:.!?]{1,40}?)\s+(\w+)\s+((?:the|a|an|my|his|her|their|this|that)\s+[^,;:.!?]{1,60}?)\.?$/i);
if(!m) return null;
var subj=m[1],verb=m[2].toLowerCase(),obj=m[3];
var forms=BV_PASSIVE[verb];
if(!forms) return null;
var plural=/\band\b/i.test(subj)||/\b\w+s$/.test(subj.replace(/^(The|A|An)\s+/i,'').trim().split(/\s+/).pop());
var aux=plural?forms[1]:forms[0];
var capObj=obj.charAt(0).toUpperCase()+obj.slice(1);
var lowSubj=subj.charAt(0).toLowerCase()+subj.slice(1);
return capObj+' '+aux+' by '+lowSubj+'.';
}
function bvRestructure(text){
var sents=bvSentences(text);
var changed=0;
var out=sents.map(function(s){
var m2=s.match(/^(.+?)\s+because\s+(.+?),\s+and\s+(.+)$/i);
if(m2){
changed++;
var x=m2[1].trim(),y=m2[2].trim(),z=m2[3].trim();
return 'Because '+y.charAt(0).toLowerCase()+y.slice(1)+', '+x.charAt(0).toLowerCase()+x.slice(1)+', and '+z;
}
var m=s.match(/^(.+?),\s*because\s+(.+?)\.?$/i);
if(m){
changed++;
var a=m[1].trim(),b=m[2].trim();
return 'Because '+b.charAt(0).toLowerCase()+b.slice(1)+', '+a.charAt(0).toLowerCase()+a.slice(1)+'.';
}
var parts=s.split(/,\s+and\s+/);
if(parts.length===2&&parts[0].split(/\s+/).length>18){
changed++;
return parts[0].trim()+'. '+parts[1].charAt(0).toUpperCase()+parts[1].slice(1).trim();
}
var flip=bvPassiveFlip(s);
if(flip){changed++;return flip;}
return s;
});
var merged=[];
for(var i=0;i<out.length;i++){
var cur=out[i];
var nxt=out[i+1];
if(nxt&&cur.split(/\s+/).length<=7&&nxt.split(/\s+/).length<=7&&!/[?!]$/.test(cur)){
merged.push(cur.replace(/[.]$/,'')+', and '+nxt.charAt(0).toLowerCase()+nxt.slice(1));
i++; changed++;
}else merged.push(cur);
}
return {text:merged.join(' '),changed:changed};
}