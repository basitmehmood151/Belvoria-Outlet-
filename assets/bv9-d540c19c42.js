/* ================= SHARED DROP HELPER ================= */
function wireDrop(dropId,inputId,onFiles){
const drop=document.getElementById(dropId),input=document.getElementById(inputId);
if(!drop||!input)return;
drop.addEventListener('click',()=>input.click());
input.addEventListener('change',()=>{if(input.files.length)onFiles(Array.from(input.files));input.value='';});
['dragover','dragenter'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add('over');}));
['dragleave','drop'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove('over');}));
drop.addEventListener('drop',e=>{const f=Array.from(e.dataTransfer.files||[]);if(f.length)onFiles(f);});
}
function loadImage(file){return new Promise((res,rej)=>{const url=URL.createObjectURL(file);const img=new Image();img.onload=()=>res({img,url});img.onerror=rej;img.src=url;});}
/* ================= 1. COMPRESSOR ================= */
let cpItems=[];
wireDrop('cpDrop','cpFiles',files=>{
const imgs=files.filter(f=>/image\/(jpeg|png|webp)/.test(f.type));
if(!imgs.length){msg('cpMsg','Please add JPG, PNG or WebP images.',false);return;}
imgs.forEach(f=>cpItems.push({file:f,out:null,outName:'',url:URL.createObjectURL(f)}));
renderCp();msg('cpMsg',imgs.length+' image(s) added. Adjust quality, then press Compress.',true);
});
function renderCp(){
const list=$('#cpList');list.innerHTML='';
let before=0;cpItems.forEach((it,i)=>{before+=it.file.size;
const row=document.createElement('div');row.className='filerow';
row.innerHTML='<img src="'+it.url+'" alt=""><span class="nm">'+esc(it.file.name)+'</span><span class="sz">'+fmtBytes(it.file.size)+(it.out?' → <b style="color:#7be495">'+fmtBytes(it.out.size)+'</b>':'')+'</span>';
const rm=document.createElement('button');rm.className='iconbtn';rm.textContent='✕';rm.title='Remove';rm.onclick=()=>{cpItems.splice(i,1);renderCp();};
row.appendChild(rm);
if(it.out){const dl=document.createElement('button');dl.className='iconbtn';dl.textContent='↓';dl.title='Download compressed';dl.onclick=()=>download(it.out,it.outName);row.appendChild(dl);}
list.appendChild(row);});
$('#cpCount').textContent=cpItems.length;$('#cpBefore').textContent=fmtBytes(before);
const outs=cpItems.filter(i=>i.out);
if(outs.length){const after=outs.reduce((s,i)=>s+i.out.size,0);$('#cpAfter').textContent=fmtBytes(after);$('#cpSaved').textContent=Math.max(0,Math.round((1-after/outs.reduce((s,i)=>s+i.file.size,0))*100))+'%';$('#cpZip').disabled=false;}
else{$('#cpAfter').textContent='—';$('#cpSaved').textContent='—';$('#cpZip').disabled=true;}
}
$('#cpQuality').addEventListener('input',e=>$('#cpQVal').textContent=e.target.value);
$('#cpRun').addEventListener('click',async()=>{
if(!cpItems.length){msg('cpMsg','Add at least one image first.',false);return;}
msg('cpMsg','Compressing…',true);
const q0=(parseInt($('#cpQuality').value,10)||80)/100, fmtSel=$('#cpFormat').value, maxW=parseInt($('#cpWidth').value,10)||0;
const targetBytes=(parseInt($('#cpTargetKb').value,10)||0)*1024;
for(const it of cpItems){
try{
const {img}=await loadImage(it.file);
let w=img.naturalWidth,h=img.naturalHeight;
if(maxW&&w>maxW){h=Math.round(h*maxW/w);w=maxW;}
const c=document.createElement('canvas');c.width=w;c.height=h;
c.getContext('2d').drawImage(img,0,0,w,h);
let type=fmtSel==='auto'?it.file.type:fmtSel;
/* Target-size mode: re-encode as JPEG/WebP and step quality down until the file fits */
if(targetBytes>0&&type==='image/png')type='image/jpeg';
let q=q0;
let blob=await new Promise(r=>c.toBlob(r,type,q));
if(targetBytes>0&&blob&&blob.size>targetBytes&&type!=='image/png'){
let lo=0.05,hi=q,best=blob;
for(let i=0;i<7;i++){
const mid=(lo+hi)/2;
const b=await new Promise(r=>c.toBlob(r,type,mid));
if(!b)break;
if(b.size<=targetBytes){best=b;lo=mid;}else{hi=mid;}
if(b.size<=targetBytes&&b.size>targetBytes*0.92)break;
}
blob=best;
}
if(blob){it.out=blob;const ext=type==='image/png'?'png':type==='image/webp'?'webp':'jpg';it.outName=it.file.name.replace(/\.[^.]+$/,'')+'-compressed.'+ext;}
}catch(e){/* skip broken file */}
}
renderCp();msg('cpMsg','Done — download files individually or grab the ZIP.',true);
});
$('#cpZip').addEventListener('click',async()=>{
const outs=cpItems.filter(i=>i.out);if(!outs.length)return;
msg('cpMsg','Loading ZIP library…',true);try{await BelvoriaLibs.load('jszip');}catch(e){msg('cpMsg','Could not load the ZIP library — check your connection and try again.',false);return;}
const zip=new JSZip();const used={};
outs.forEach(it=>{let n=it.outName;if(used[n]){n=n.replace(/(\.[^.]+)$/,'-'+(++used[it.outName])+'$1');}used[it.outName]=(used[it.outName]||0)+1;zip.file(n,it.out);});
const blob=await zip.generateAsync({type:'blob'});download(blob,'belvoria-compressed-images.zip');toast('ZIP downloaded');
});
$('#cpClear').addEventListener('click',()=>{cpItems=[];renderCp();msg('cpMsg','',true);});
/* ================= 2. PDF TOOLS ================= */
let pdfFiles=[],piFiles=[];
function renderFileList(listId,arr,onRemove,icon){
const list=document.getElementById(listId);list.innerHTML='';
arr.forEach((f,i)=>{const row=document.createElement('div');row.className='filerow';
row.innerHTML='<span class="nm">'+(icon||'📄')+' '+esc(f.name)+'</span><span class="sz">'+fmtBytes(f.size)+'</span>';
const up=document.createElement('button');up.className='iconbtn';up.textContent='↑';up.title='Move up';up.disabled=i===0;up.onclick=()=>{arr.splice(i-1,0,arr.splice(i,1)[0]);renderFileList(listId,arr,onRemove,icon);};
const dn=document.createElement('button');dn.className='iconbtn';dn.textContent='↓';dn.title='Move down';dn.disabled=i===arr.length-1;dn.onclick=()=>{arr.splice(i+1,0,arr.splice(i,1)[0]);renderFileList(listId,arr,onRemove,icon);};
const rm=document.createElement('button');rm.className='iconbtn';rm.textContent='✕';rm.title='Remove';rm.onclick=()=>onRemove(i);
row.appendChild(up);row.appendChild(dn);row.appendChild(rm);list.appendChild(row);});
}
wireDrop('pdfDrop','pdfFiles',files=>{const p=files.filter(f=>f.type==='application/pdf'||/\.pdf$/i.test(f.name));if(!p.length){msg('pdfMsg','Please add PDF files only.',false);return;}pdfFiles=pdfFiles.concat(p);renderFileList('pdfList',pdfFiles,i=>{pdfFiles.splice(i,1);renderFileList('pdfList',pdfFiles,x=>{pdfFiles.splice(x,1);renderFileList('pdfList',pdfFiles,()=>{},'📄');},'📄');},'📄');msg('pdfMsg',p.length+' PDF(s) added — total '+pdfFiles.length+'.',true);});
$('#pdfClear').addEventListener('click',()=>{pdfFiles=[];renderFileList('pdfList',pdfFiles,()=>{},'📄');msg('pdfMsg','',true);});
$('#pdfMerge').addEventListener('click',async()=>{
if(pdfFiles.length<1){msg('pdfMsg','Add at least one PDF first.',false);return;}
msg('pdfMsg','Loading PDF library…',true);try{await BelvoriaLibs.load('pdflib');}catch(e){msg('pdfMsg','Could not load the PDF library — check your connection and retry.',false);return;}
try{msg('pdfMsg','Merging…',true);
const out=await PDFLib.PDFDocument.create();
for(const f of pdfFiles){const buf=await f.arrayBuffer();const src=await PDFLib.PDFDocument.load(buf,{ignoreEncryption:true});const pages=await out.copyPages(src,src.getPageIndices());pages.forEach(p=>out.addPage(p));}
const bytes=await out.save();download(new Blob([bytes],{type:'application/pdf'}),'belvoria-merged.pdf');
msg('pdfMsg','Merged PDF downloaded ('+out.getPageCount()+' pages).',true);
}catch(e){msg('pdfMsg','One of the PDFs could not be read (it may be corrupt or password-protected). Remove it and try again.',false);}
});
wireDrop('piDrop','piFiles',files=>{const p=files.filter(f=>/^image\//.test(f.type));if(!p.length){msg('piMsg','Please add image files.',false);return;}piFiles=piFiles.concat(p);renderFileList('piList',piFiles,i=>{piFiles.splice(i,1);renderFileList('piList',piFiles,()=>{},'🖼');},'🖼');msg('piMsg',p.length+' image(s) added.',true);});
$('#piClear').addEventListener('click',()=>{piFiles=[];renderFileList('piList',piFiles,()=>{},'🖼');msg('piMsg','',true);});
$('#piMake').addEventListener('click',async()=>{
if(!piFiles.length){msg('piMsg','Add at least one image first.',false);return;}
msg('piMsg','Loading PDF library…',true);try{await BelvoriaLibs.load('pdflib');}catch(e){msg('piMsg','Could not load the PDF library — check your connection and try again.',false);return;}
try{msg('piMsg','Building PDF…',true);
const doc=await PDFLib.PDFDocument.create();
for(const f of piFiles){const buf=await f.arrayBuffer();let img;
if(f.type==='image/png')img=await doc.embedPng(buf);else img=await doc.embedJpg(buf).catch(async()=>{const {img:im}=await loadImage(f);const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext('2d').drawImage(im,0,0);const b=await new Promise(r=>c.toBlob(r,'image/jpeg',0.92));return doc.embedJpg(await b.arrayBuffer());});
const maxW=595,maxH=842;let w=img.width,h=img.height;const s=Math.min(maxW/w,maxH/h,1);w*=s;h*=s;
const page=doc.addPage([595,842]);page.drawImage(img,{x:(595-w)/2,y:(842-h)/2,width:w,height:h});}
download(new Blob([await doc.save()],{type:'application/pdf'}),'belvoria-images.pdf');
msg('piMsg','PDF created and downloaded.',true);
}catch(e){msg('piMsg','Could not build the PDF from those images. Try JPG or PNG files.',false);}
});
$$('[data-ptab]').forEach(b=>b.addEventListener('click',()=>{
$$('[data-ptab]').forEach(x=>x.classList.toggle('on',x===b));
['merge','images','text'].forEach(k=>document.getElementById('ptab-'+k).style.display=k===b.dataset.ptab?'block':'none');
}));
$('#ptMake').addEventListener('click',async()=>{
const text=$('#ptBody').value.trim();if(!text){msg('ptMsg','Type some text first.',false);return;}
msg('ptMsg','Loading PDF library…',true);try{await BelvoriaLibs.load('jspdf');}catch(e){msg('ptMsg','PDF library is still loading — retry in a moment.',false);return;}
try{const {jsPDF}=window.jspdf;const doc=new jsPDF({unit:'pt',format:'a4'});
doc.setFont('helvetica','bold');doc.setFontSize(17);doc.text($('#ptTitle').value||'Document',40,54);
doc.setFont('helvetica','normal');doc.setFontSize(11.5);
let y=82;text.split(/\n{2,}/).forEach(para=>{const lines=doc.splitTextToSize(para.replace(/\n/g,' '),515);lines.forEach(l=>{if(y>800){doc.addPage();y=54;}doc.text(l,40,y);y+=16;});y+=8;});
doc.save('belvoria-document.pdf');msg('ptMsg','PDF downloaded.',true);
}catch(e){msg('ptMsg','PDF library is still loading — retry in a moment.',false);}
});
/* ================= 3. THUMBNAIL STUDIO ================= */
let thBgImg=null;
function drawThumb(){
const c=$('#thCanvas'),ctx=c.getContext('2d');const W=1280,H=720;
ctx.fillStyle=$('#thBg').value;ctx.fillRect(0,0,W,H);
if(thBgImg){const s=Math.max(W/thBgImg.naturalWidth,H/thBgImg.naturalHeight);const w=thBgImg.naturalWidth*s,h=thBgImg.naturalHeight*s;ctx.drawImage(thBgImg,(W-w)/2,(H-h)/2,w,h);
const g=ctx.createLinearGradient(0,0,W,0);g.addColorStop(0,'rgba(0,0,0,.72)');g.addColorStop(.6,'rgba(0,0,0,.25)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
const size=parseInt($('#thSize').value,10)||86,layout=$('#thLayout').value;
const line1=$('#thText').value||'',line2=$('#thText2').value||'';
ctx.textBaseline='alphabetic';ctx.lineJoin='round';
function drawLine(text,y,color){ctx.font='800 '+size+'px Manrope, Arial, sans-serif';ctx.strokeStyle='rgba(0,0,0,.85)';ctx.lineWidth=size/6;let x=60;if(layout==='center'){ctx.textAlign='center';x=W/2;}else ctx.textAlign='left';ctx.strokeText(text.toUpperCase(),x,y);ctx.fillStyle=color;ctx.fillText(text.toUpperCase(),x,y);}
let y1=H/2-10;if(layout==='bottom')y1=H-170;if(layout==='center')y1=H/2-10;
if(line1)drawLine(line1,y1,$('#thColor').value);
if(line2)drawLine(line2,y1+size*1.12,$('#thAccent').value);
ctx.fillStyle=$('#thAccent').value;const bw=Math.min(340,size*3.4);if(layout==='bottom')ctx.fillRect(60,H-70,bw,14);else if(layout==='center')ctx.fillRect(W/2-bw/2,y1+ (line2?size*1.5:size*.4),bw,14);else ctx.fillRect(60,y1+(line2?size*1.5:size*.4),bw,14);
}
['thText','thText2','thColor','thAccent','thBg','thSize','thLayout'].forEach(id=>{document.getElementById(id).addEventListener('input',drawThumb);document.getElementById(id).addEventListener('change',drawThumb);});
$('#thImg').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{const {img}=await loadImage(f);thBgImg=img;drawThumb();msg('thMsg','Background photo added.',true);}catch(err){msg('thMsg','That image could not be loaded.',false);}});
$('#thClearImg').addEventListener('click',()=>{thBgImg=null;$('#thImg').value='';drawThumb();});
$('#thDownload').addEventListener('click',()=>{$('#thCanvas').toBlob(b=>{download(b,'belvoria-thumbnail-1280x720.png');toast('Thumbnail downloaded');},'image/png');});
drawThumb();
/* SEO generator */
$('#seoGen').addEventListener('click',()=>{
const topic=$('#seoTopic').value.trim();if(!topic){msg('seoMsg','Enter your video topic or main keyword first.',false);return;}
const T=topic.charAt(0).toUpperCase()+topic.slice(1), ch=$('#seoChannel').value.trim();
const titles=['How to '+topic.replace(/^how to\s+/i,'')+' (Step-by-Step Guide)','I Tried '+T+' for 30 Days — Honest Results',T+': 7 Mistakes Almost Everyone Makes','The Truth About '+T+' Nobody Tells You',topic+' — Beginner to Pro in One Video','Why '+T+' Fails for 90% of People (And the Fix)','5 '+T+' Secrets That Actually Work in 2026',T+' Explained in 10 Minutes'];
const box=$('#seoTitles');box.innerHTML='';
titles.forEach(t=>{const row=document.createElement('div');row.className='filerow';row.innerHTML='<span class="nm" style="white-space:normal">'+esc(t)+'</span>';const cp=document.createElement('button');cp.className='iconbtn';cp.textContent='⧉';cp.title='Copy title';cp.onclick=()=>copyText(t,'Title copied');row.appendChild(cp);box.appendChild(row);});
$('#seoDesc').value='In this video, we break down '+topic+' — what actually works, the mistakes to avoid, and a simple step-by-step plan you can start today.\n\n⏱ Watch till the end for the part most people get wrong.\n\n'+(ch?'Subscribe to '+ch+' for a new video every week.\n\n':'')+'👇 Comment below: what is your biggest question about '+topic+'?\n\n#'+topic.replace(/[^a-z0-9]+/gi,'')+' #HowTo #Guide';
const words=topic.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
/* Dedupe: build the "how to" tag from the topic with any leading "how to"
stripped first, so a topic like "how to save money…" never becomes
"how to how to save money…". Then collapse any repeated leading
"how to" and drop case-insensitive duplicates. */
const base=topic.replace(/^how to\s+/i,'').trim()||topic;
const tags=new Set([topic, 'how to '+base, base+' guide', base+' tips', base+' for beginners', base+' tutorial', base+' 2026', base+' explained', base+' mistakes', base+' step by step']);
words.forEach(w=>{if(w.length>3)tags.add(w);});
const dedupedTags=Array.from(tags).map(t=>t.replace(/^(how to\s+)+/i,'how to ').replace(/\s+/g,' ').trim()).filter((t,i,a)=>a.findIndex(x=>x.toLowerCase()===t.toLowerCase())===i);
$('#seoTags').value=dedupedTags.join(', ');
msg('seoMsg','Generated — click any title to copy it.',true);
});
$('#seoCopyDesc').addEventListener('click',()=>copyText($('#seoDesc').value,'Description copied'));
$('#seoCopyTags').addEventListener('click',()=>copyText($('#seoTags').value,'Tags copied'));
/* YouTube tags: live 500-character counter (commas and spaces count) + Fit to 500 */
function seoTagCountUpdate(){
const v=$('#seoTags').value||'';const el=$('#seoTagCount');if(!el)return;
el.textContent=v.length+' / 500 characters — YouTube counts commas and spaces too';
el.classList.toggle('over',v.length>500);
}
$('#seoGen').addEventListener('click',()=>setTimeout(seoTagCountUpdate,0));
$('#seoTags').addEventListener('input',seoTagCountUpdate);
$('#seoFitTags').addEventListener('click',()=>{
const raw=($('#seoTags').value||'').split(',').map(s=>s.trim()).filter(Boolean);
if(!raw.length){toast('Generate tags first');return;}
let out='';
for(const tag of raw){
const next=out?out+', '+tag:tag;
if(next.length>500)break;
out=next;
}
$('#seoTags').value=out;seoTagCountUpdate();
toast(out.length>=raw.join(', ').length?'Tags already fit within 500 characters':'Tags trimmed to fit YouTube\u2019s 500-character limit');
});
seoTagCountUpdate();
/* ================= 4. INVOICE ================= */
const CURRENCIES={USD:'US Dollar',EUR:'Euro',GBP:'British Pound',AED:'UAE Dirham',AFN:'Afghan Afghani',ALL:'Albanian Lek',AMD:'Armenian Dram',ANG:'Netherlands Antillean Guilder',AOA:'Angolan Kwanza',ARS:'Argentine Peso',AUD:'Australian Dollar',AWG:'Aruban Florin',AZN:'Azerbaijani Manat',BAM:'Bosnia-Herzegovina Convertible Mark',BBD:'Barbadian Dollar',BDT:'Bangladeshi Taka',BGN:'Bulgarian Lev',BHD:'Bahraini Dinar',BIF:'Burundian Franc',BMD:'Bermudian Dollar',BND:'Brunei Dollar',BOB:'Bolivian Boliviano',BRL:'Brazilian Real',BSD:'Bahamian Dollar',BTN:'Bhutanese Ngultrum',BWP:'Botswana Pula',BYN:'Belarusian Ruble',BZD:'Belize Dollar',CAD:'Canadian Dollar',CDF:'Congolese Franc',CHF:'Swiss Franc',CLP:'Chilean Peso',CNY:'Chinese Yuan',COP:'Colombian Peso',CRC:'Costa Rican Colón',CUP:'Cuban Peso',CVE:'Cape Verdean Escudo',CZK:'Czech Koruna',DJF:'Djiboutian Franc',DKK:'Danish Krone',DOP:'Dominican Peso',DZD:'Algerian Dinar',EGP:'Egyptian Pound',ERN:'Eritrean Nakfa',ETB:'Ethiopian Birr',FJD:'Fijian Dollar',FKP:'Falkland Islands Pound',GEL:'Georgian Lari',GHS:'Ghanaian Cedi',GIP:'Gibraltar Pound',GMD:'Gambian Dalasi',GNF:'Guinean Franc',GTQ:'Guatemalan Quetzal',GYD:'Guyanese Dollar',HKD:'Hong Kong Dollar',HNL:'Honduran Lempira',HUF:'Hungarian Forint',IDR:'Indonesian Rupiah',ILS:'Israeli New Shekel',INR:'Indian Rupee',IQD:'Iraqi Dinar',IRR:'Iranian Rial',ISK:'Icelandic Króna',JMD:'Jamaican Dollar',JOD:'Jordanian Dinar',JPY:'Japanese Yen',KES:'Kenyan Shilling',KGS:'Kyrgyzstani Som',KHR:'Cambodian Riel',KMF:'Comorian Franc',KRW:'South Korean Won',KWD:'Kuwaiti Dinar',KYD:'Cayman Islands Dollar',KZT:'Kazakhstani Tenge',LAK:'Laotian Kip',LBP:'Lebanese Pound',LKR:'Sri Lankan Rupee',LRD:'Liberian Dollar',LSL:'Lesotho Loti',LYD:'Libyan Dinar',MAD:'Moroccan Dirham',MDL:'Moldovan Leu',MGA:'Malagasy Ariary',MKD:'Macedonian Denar',MMK:'Myanmar Kyat',MNT:'Mongolian Tugrik',MOP:'Macanese Pataca',MRU:'Mauritanian Ouguiya',MUR:'Mauritian Rupee',MVR:'Maldivian Rufiyaa',MWK:'Malawian Kwacha',MXN:'Mexican Peso',MYR:'Malaysian Ringgit',MZN:'Mozambican Metical',NAD:'Namibian Dollar',NGN:'Nigerian Naira',NIO:'Nicaraguan Córdoba',NOK:'Norwegian Krone',NPR:'Nepalese Rupee',NZD:'New Zealand Dollar',OMR:'Omani Rial',PAB:'Panamanian Balboa',PEN:'Peruvian Sol',PGK:'Papua New Guinean Kina',PHP:'Philippine Peso',PKR:'Pakistani Rupee',PLN:'Polish Zloty',PYG:'Paraguayan Guarani',QAR:'Qatari Riyal',RON:'Romanian Leu',RSD:'Serbian Dinar',RUB:'Russian Ruble',RWF:'Rwandan Franc',SAR:'Saudi Riyal',SBD:'Solomon Islands Dollar',SCR:'Seychellois Rupee',SDG:'Sudanese Pound',SEK:'Swedish Krona',SGD:'Singapore Dollar',SHP:'Saint Helena Pound',SLL:'Sierra Leonean Leone',SOS:'Somali Shilling',SRD:'Surinamese Dollar',SSP:'South Sudanese Pound',STN:'São Tomé and Príncipe Dobra',SYP:'Syrian Pound',SZL:'Swazi Lilangeni',THB:'Thai Baht',TJS:'Tajikistani Somoni',TMT:'Turkmenistani Manat',TND:'Tunisian Dinar',TOP:'Tongan Paʻanga',TRY:'Turkish Lira',TTD:'Trinidad and Tobago Dollar',TWD:'New Taiwan Dollar',TZS:'Tanzanian Shilling',UAH:'Ukrainian Hryvnia',UGX:'Ugandan Shilling',UYU:'Uruguayan Peso',UZS:'Uzbekistani Som',VES:'Venezuelan Bolívar',VND:'Vietnamese Dong',VUV:'Vanuatu Vatu',WST:'Samoan Tala',XAF:'Central African CFA Franc',XCD:'East Caribbean Dollar',XOF:'West African CFA Franc',XPF:'CFP Franc',YER:'Yemeni Rial',ZAR:'South African Rand',ZMW:'Zambian Kwacha',ZWL:'Zimbabwean Dollar'};
const curSel=$('#invCur');Object.keys(CURRENCIES).forEach(k=>{const o=document.createElement('option');o.value=k;o.textContent=k+' — '+CURRENCIES[k];curSel.appendChild(o);});
let invLogoData=null,invItemsData=[{desc:'Video editing — 1 long-form video',qty:1,rate:150},{desc:'Thumbnail design',qty:2,rate:25}];
function renderInvItems(){
const box=$('#invItems');box.innerHTML='';
invItemsData.forEach((it,i)=>{
const row=document.createElement('div');row.className='cols-3';row.style.marginBottom='8px';
row.innerHTML='<div class="field" style="margin:0"><label>Description</label><input type="text" value="'+esc(it.desc)+'" data-ii="'+i+'" data-f="desc"></div><div class="field" style="margin:0"><label>Qty</label><input type="number" min="0" step="any" value="'+it.qty+'" data-ii="'+i+'" data-f="qty"></div><div class="field" style="margin:0"><label>Rate</label><input type="number" min="0" step="any" value="'+it.rate+'" data-ii="'+i+'" data-f="rate"></div>';
const rm=document.createElement('button');rm.className='btn small danger';rm.textContent='Remove item';rm.style.margin='0 0 10px';rm.onclick=()=>{invItemsData.splice(i,1);renderInvItems();renderInvPreview();};
box.appendChild(row);box.appendChild(rm);
});
box.querySelectorAll('input').forEach(inp=>inp.addEventListener('input',()=>{const i=+inp.dataset.ii,f=inp.dataset.f;invItemsData[i][f]=f==='desc'?inp.value:(parseFloat(inp.value)||0);renderInvPreview();}));
}
function invTotals(){
const sub=invItemsData.reduce((s,i)=>s+(i.qty*i.rate),0);
const discRate=parseFloat($('#invDisc').value)||0, taxRate=parseFloat($('#invTax').value)||0;
const disc=sub*discRate/100;
const tax=(sub-disc)*taxRate/100;
const ship=parseFloat($('#invShip').value)||0;
const total=sub-disc+tax+ship, paid=parseFloat($('#invPaid').value)||0;
return {sub,disc,tax,ship,total,paid,balance:total-paid,discRate,taxRate,taxLabel:($('#invTaxLabel').value||'Tax').trim()||'Tax'};
}
function invAccent(){const v=$('#invAccent').value||'#6d28d9';return /^#[0-9a-f]{6}$/i.test(v)?v:'#6d28d9';}
function hexRgb(h){h=h.replace('#','');return [parseInt(h.substr(0,2),16),parseInt(h.substr(2,2),16),parseInt(h.substr(4,2),16)];}
function invStatusColor(s){return s==='Paid'?'#16a34a':s==='Partially Paid'?'#d97706':s==='Draft'?'#6b7280':'#dc2626';}
function money(n){const cur=$('#invCur').value;try{return new Intl.NumberFormat('en-US',{style:'currency',currency:cur}).format(n);}catch(e){return cur+' '+n.toFixed(2);}}
function renderInvPreview(){
const t=invTotals(),A=invAccent(),status=$('#invStatus').value,sc=invStatusColor(status);
const gray='#5a5d78',line='#e4e5ef';
const rows=invItemsData.map((i,ix)=>'<tr style="background:'+(ix%2?'#f7f7fb':'#fff')+'"><td style="padding:9px 10px;border-bottom:1px solid '+line+'">'+esc(i.desc||'Item')+'</td><td style="padding:9px 10px;border-bottom:1px solid '+line+';text-align:right">'+i.qty+'</td><td style="padding:9px 10px;border-bottom:1px solid '+line+';text-align:right">'+money(i.rate)+'</td><td style="padding:9px 10px;border-bottom:1px solid '+line+';text-align:right;font-weight:600">'+money(i.qty*i.rate)+'</td></tr>').join('');
const fromMeta=[$('#invFromAddr').value,$('#invFromEmail').value].filter(Boolean).map(esc).join('<br>');
const toMeta=[$('#invToAddr').value,$('#invToEmail').value].filter(Boolean).map(esc).join('<br>');
const trow=(l,v,bold)=>'<tr><td style="padding:5px 10px;color:'+(bold?'#16182b':gray)+'">'+l+'</td><td style="padding:5px 10px;text-align:right;'+(bold?'font-weight:700':'')+'">'+v+'</td></tr>';
$('#invPreview').innerHTML=
'<div style="border-top:6px solid '+A+';margin:-26px -26px 0;height:0"></div>'+
'<div style="display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-top:20px">'+
'<div style="min-width:200px;flex:1">'+(invLogoData?'<img src="'+invLogoData+'" alt="Logo" style="max-height:52px;margin-bottom:8px;display:block">':'')+
'<div style="font-size:19px;font-weight:800;color:#16182b">'+esc($('#invFrom').value||'Your Company')+'</div>'+
(fromMeta?'<div style="color:'+gray+';white-space:pre-wrap;margin-top:3px">'+fromMeta+'</div>':'')+'</div>'+
'<div style="text-align:right"><div style="font-size:30px;font-weight:800;letter-spacing:.06em;color:'+A+'">INVOICE</div>'+
'<div style="margin-top:5px"><span style="background:'+sc+';color:#fff;font-size:11px;font-weight:800;padding:3px 10px;border-radius:999px;letter-spacing:.05em">'+esc(status.toUpperCase())+'</span></div></div>'+
'</div>'+
'<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;background:#f4f4f9;border:1px solid '+line+';border-radius:8px;padding:12px 14px;margin-top:18px">'+
'<div><div style="font-size:10px;font-weight:800;letter-spacing:.08em;color:'+gray+'">INVOICE NO.</div><div style="font-weight:700;margin-top:2px">'+esc($('#invNum').value||'—')+'</div></div>'+
'<div><div style="font-size:10px;font-weight:800;letter-spacing:.08em;color:'+gray+'">ISSUE DATE</div><div style="font-weight:700;margin-top:2px">'+esc($('#invDate').value||'—')+'</div></div>'+
'<div><div style="font-size:10px;font-weight:800;letter-spacing:.08em;color:'+gray+'">DUE DATE</div><div style="font-weight:700;margin-top:2px">'+esc($('#invDue').value||'—')+'</div></div>'+
'<div><div style="font-size:10px;font-weight:800;letter-spacing:.08em;color:'+gray+'">CURRENCY</div><div style="font-weight:700;margin-top:2px">'+esc($('#invCur').value)+' — '+esc(CURRENCIES[$('#invCur').value]||'')+'</div></div>'+
'</div>'+
'<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:18px">'+
'<div><div style="font-size:10.5px;font-weight:800;letter-spacing:.08em;color:'+A+'">FROM</div><div style="font-weight:700;margin-top:3px">'+esc($('#invFrom').value||'Your Company')+'</div>'+(fromMeta?'<div style="color:'+gray+';white-space:pre-wrap">'+fromMeta+'</div>':'')+'</div>'+
'<div><div style="font-size:10.5px;font-weight:800;letter-spacing:.08em;color:'+A+'">BILL TO</div><div style="font-weight:700;margin-top:3px">'+esc($('#invTo').value||'Client')+'</div>'+(toMeta?'<div style="color:'+gray+';white-space:pre-wrap">'+toMeta+'</div>':'')+'</div>'+
'</div>'+
'<table style="width:100%;border-collapse:collapse;margin-top:18px"><thead><tr style="background:'+A+';color:#fff"><th style="text-align:left;padding:10px;border-radius:6px 0 0 0">Description</th><th style="text-align:right;padding:10px">Qty</th><th style="text-align:right;padding:10px">Rate</th><th style="text-align:right;padding:10px;border-radius:0 6px 0 0">Amount</th></tr></thead><tbody>'+rows+'</tbody></table>'+
'<div style="display:flex;justify-content:flex-end;margin-top:14px"><table style="border-collapse:collapse;min-width:250px">'+
trow('Subtotal',money(t.sub))+
(t.disc?trow('Discount ('+t.discRate+'%)','− '+money(t.disc)):'')+
(t.tax?trow(esc(t.taxLabel)+' ('+t.taxRate+'%)',money(t.tax)):'')+
(t.ship?trow('Shipping',money(t.ship)):'')+
trow('Total',money(t.total),true)+
(t.paid?trow('Amount paid','− '+money(t.paid)):'')+
'<tr><td style="padding:9px 10px;background:'+A+';color:#fff;font-weight:800;border-radius:6px 0 0 6px">BALANCE DUE</td><td style="padding:9px 10px;background:'+A+';color:#fff;font-weight:800;text-align:right;border-radius:0 6px 6px 0">'+money(t.balance)+'</td></tr>'+
'</table></div>'+
'<div style="display:grid;grid-template-columns:1.4fr 1fr;gap:18px;margin-top:22px">'+
'<div>'+($('#invNotes').value?'<div style="font-size:10.5px;font-weight:800;letter-spacing:.08em;color:'+A+'">PAYMENT DETAILS</div><div style="color:'+gray+';white-space:pre-wrap;margin-top:4px">'+esc($('#invNotes').value)+'</div>':'')+
($('#invTerms').value?'<div style="font-size:10.5px;font-weight:800;letter-spacing:.08em;color:'+A+';margin-top:12px">TERMS</div><div style="color:'+gray+';white-space:pre-wrap;margin-top:4px">'+esc($('#invTerms').value)+'</div>':'')+'</div>'+
'<div style="text-align:right;align-self:end">'+($('#invSign').value?'<div style="border-top:1.5px solid #16182b;display:inline-block;padding-top:6px;min-width:170px;text-align:center"><b>'+esc($('#invSign').value)+'</b><div style="color:'+gray+';font-size:11px">Authorised signature</div></div>':'')+'</div>'+
'</div>'+
'<div style="text-align:center;color:'+gray+';margin-top:24px;border-top:1px solid '+line+';padding-top:12px">Thank you for your business.</div>';
}
['invFrom','invNum','invTo','invDate','invDue','invTax','invTaxLabel','invDisc','invShip','invPaid','invNotes','invTerms','invSign','invCur','invFromAddr','invToAddr','invFromEmail','invToEmail','invAccent','invStatus'].forEach(id=>{document.getElementById(id).addEventListener('input',renderInvPreview);document.getElementById(id).addEventListener('change',renderInvPreview);});
$('#invAddItem').addEventListener('click',()=>{invItemsData.push({desc:'',qty:1,rate:0});renderInvItems();renderInvPreview();});
$('#invLogo').addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{invLogoData=r.result;renderInvPreview();};r.readAsDataURL(f);});
(function(){const d=new Date(),due=new Date(Date.now()+14*864e5);$('#invDate').value=d.toISOString().slice(0,10);$('#invDue').value=due.toISOString().slice(0,10);})();
renderInvItems();renderInvPreview();
$('#invPdf').addEventListener('click',async()=>{
msg('invMsg','Loading PDF library…',true);try{await BelvoriaLibs.load('jspdf');}catch(e){msg('invMsg','PDF export failed — the library may still be loading. Try again in a moment.',false);return;}
try{const {jsPDF}=window.jspdf;const doc=new jsPDF({unit:'pt',format:'a4'});const t=invTotals();
const A=hexRgb(invAccent()),SC=hexRgb(invStatusColor($('#invStatus').value)),status=$('#invStatus').value;
const W=595,M=40,R=555;let y=0;
const gray=()=>doc.setTextColor(92,94,120), black=()=>doc.setTextColor(22,24,43);
const wrap=(txt,w)=>doc.splitTextToSize(String(txt||''),w);
/* accent bar */
doc.setFillColor(A[0],A[1],A[2]);doc.rect(0,0,W,8,'F');
/* header */
y=34;
if(invLogoData){try{doc.addImage(invLogoData,'PNG',M,y,120,42);y+=50;}catch(e){}}
doc.setFont('helvetica','bold');doc.setFontSize(17);black();doc.text($('#invFrom').value||'Your Company',M,y+12);
doc.setFont('helvetica','normal');doc.setFontSize(9.5);gray();let fy=y+27;
[$('#invFromAddr').value,$('#invFromEmail').value].filter(Boolean).forEach(part=>{wrap(part,250).forEach(l=>{doc.text(l,M,fy);fy+=12;});});
doc.setFont('helvetica','bold');doc.setFontSize(27);doc.setTextColor(A[0],A[1],A[2]);doc.text('INVOICE',R,y+12,{align:'right'});
doc.setFillColor(SC[0],SC[1],SC[2]);const stw=doc.getTextWidth(status.toUpperCase())*1.0+18;doc.setFontSize(8.5);const bw=doc.getTextWidth(status.toUpperCase())+20;doc.roundedRect(R-bw,y+20,bw,15,7,7,'F');doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.text(status.toUpperCase(),R-10,y+30.5,{align:'right'});
y=Math.max(fy,y+44)+14;
/* meta band */
doc.setFillColor(244,244,249);doc.setDrawColor(228,229,239);doc.roundedRect(M,y,515,38,5,5,'FD');
const cols=[[M+12,'INVOICE NO.',$('#invNum').value||'—'],[M+140,'ISSUE DATE',$('#invDate').value||'—'],[M+268,'DUE DATE',$('#invDue').value||'—'],[M+396,'CURRENCY',$('#invCur').value+' — '+(CURRENCIES[$('#invCur').value]||'')]];
cols.forEach(c=>{doc.setFont('helvetica','bold');doc.setFontSize(7.5);gray();doc.text(c[1],c[0],y+14);doc.setFontSize(10.5);black();doc.text(String(c[2]).slice(0,26),c[0],y+29);});
y+=56;
/* from / bill to */
const colBlock=(x,label,name,addr,email)=>{let yy=y;doc.setFont('helvetica','bold');doc.setFontSize(8);doc.setTextColor(A[0],A[1],A[2]);doc.text(label,x,yy);yy+=14;doc.setFontSize(11);black();doc.text(String(name||'').slice(0,34),x,yy);yy+=13;doc.setFont('helvetica','normal');doc.setFontSize(9.5);gray();[addr,email].filter(Boolean).forEach(p=>{wrap(p,240).forEach(l=>{doc.text(l,x,yy);yy+=12;});});return yy;};
const y1=colBlock(M,'FROM',$('#invFrom').value||'Your Company',$('#invFromAddr').value,$('#invFromEmail').value);
const y2=colBlock(310,'BILL TO',$('#invTo').value||'Client',$('#invToAddr').value,$('#invToEmail').value);
y=Math.max(y1,y2)+16;
/* items table */
doc.setFillColor(A[0],A[1],A[2]);doc.rect(M,y,515,24,'F');
doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(10);
doc.text('Description',M+10,y+16);doc.text('Qty',408,y+16,{align:'right'});doc.text('Rate',478,y+16,{align:'right'});doc.text('Amount',R-10,y+16,{align:'right'});
y+=24;doc.setFont('helvetica','normal');doc.setFontSize(10.5);
invItemsData.forEach((it,ix)=>{
const lines=wrap(it.desc||'Item',300);const rh=Math.max(22,lines.length*13+9);
if(y+rh>790){doc.addPage();y=50;}
if(ix%2){doc.setFillColor(247,247,251);doc.rect(M,y,515,rh,'F');}
black();lines.forEach((l,li)=>doc.text(l,M+10,y+16+li*13));
doc.text(String(it.qty),408,y+16,{align:'right'});doc.text(money(it.rate),478,y+16,{align:'right'});
doc.setFont('helvetica','bold');doc.text(money(it.qty*it.rate),R-10,y+16,{align:'right'});doc.setFont('helvetica','normal');
doc.setDrawColor(228,229,239);doc.line(M,y+rh,R,y+rh);y+=rh;
});
y+=16;
/* totals */
let tx=330;const trowPdf=(label,val,bold)=>{doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(10.5);if(bold)black();else gray();doc.text(label,tx,y);black();doc.text(val,R,y,{align:'right'});y+=17;};
trowPdf('Subtotal',money(t.sub));
if(t.disc)trowPdf('Discount ('+t.discRate+'%)','- '+money(t.disc));
if(t.tax)trowPdf(t.taxLabel+' ('+t.taxRate+'%)',money(t.tax));
if(t.ship)trowPdf('Shipping',money(t.ship));
doc.setDrawColor(200,201,220);doc.line(tx,y-12,R,y-12);
trowPdf('Total',money(t.total),true);
if(t.paid)trowPdf('Amount paid','- '+money(t.paid));
doc.setFillColor(A[0],A[1],A[2]);doc.roundedRect(tx-8,y-13,233,24,4,4,'F');
doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(11.5);
doc.text('BALANCE DUE',tx,y+2);doc.text(money(t.balance),R,y+2,{align:'right'});y+=34;
/* notes / terms / signature */
let ny=y;doc.setFontSize(10.5);
if($('#invNotes').value){doc.setFont('helvetica','bold');doc.setFontSize(8.5);doc.setTextColor(A[0],A[1],A[2]);doc.text('PAYMENT DETAILS',M,ny);ny+=13;doc.setFont('helvetica','normal');doc.setFontSize(9.5);gray();wrap($('#invNotes').value,290).forEach(l=>{doc.text(l,M,ny);ny+=12.5;});ny+=8;}
if($('#invTerms').value){doc.setFont('helvetica','bold');doc.setFontSize(8.5);doc.setTextColor(A[0],A[1],A[2]);doc.text('TERMS',M,ny);ny+=13;doc.setFont('helvetica','normal');doc.setFontSize(9.5);gray();wrap($('#invTerms').value,290).forEach(l=>{doc.text(l,M,ny);ny+=12.5;});}
if($('#invSign').value){const sy=Math.max(y,ny)+6;doc.setDrawColor(22,24,43);doc.line(385,sy,R,sy);doc.setFont('helvetica','bold');doc.setFontSize(10.5);black();doc.text($('#invSign').value,470,sy+15,{align:'center'});doc.setFont('helvetica','normal');doc.setFontSize(8.5);gray();doc.text('Authorised signature',470,sy+27,{align:'center'});}
/* footer */
doc.setDrawColor(228,229,239);doc.line(M,806,R,806);
doc.setFont('helvetica','normal');doc.setFontSize(9);gray();doc.text('Thank you for your business.',W/2,822,{align:'center'});
doc.save(($('#invNum').value||'invoice')+'.pdf');msg('invMsg','Professional invoice PDF downloaded.',true);
}catch(e){msg('invMsg','PDF export failed — the library may still be loading. Try again in a moment.',false);}
});
$('#invCsv').addEventListener('click',()=>{
const t=invTotals();const q=s=>'"'+String(s||'').replace(/"/g,'""')+'"';
let csv='Invoice,'+($('#invNum').value||'')+'\nStatus,'+$('#invStatus').value+'\nIssue Date,'+($('#invDate').value||'')+'\nDue Date,'+($('#invDue').value||'')+'\nFrom,'+q($('#invFrom').value)+'\nFrom Address,'+q($('#invFromAddr').value)+'\nFrom Email,'+($('#invFromEmail').value||'')+'\nTo,'+q($('#invTo').value)+'\nClient Address,'+q($('#invToAddr').value)+'\nClient Email,'+($('#invToEmail').value||'')+'\nCurrency,'+$('#invCur').value+'\n\nDescription,Qty,Rate,Amount\n';
invItemsData.forEach(i=>{csv+='"'+String(i.desc||'').replace(/"/g,'""')+'",'+i.qty+','+i.rate+','+(i.qty*i.rate)+'\n';});
csv+='\nSubtotal,'+t.sub.toFixed(2)+'\nDiscount,'+t.disc.toFixed(2)+'\n'+t.taxLabel+' Tax,'+t.tax.toFixed(2)+'\nShipping,'+t.ship.toFixed(2)+'\nTotal,'+t.total.toFixed(2)+'\nPaid,'+t.paid.toFixed(2)+'\nBalance Due,'+t.balance.toFixed(2)+'\n';
downloadText(csv,($('#invNum').value||'invoice')+'.csv','text/csv');toast('CSV downloaded');
});
$('#invWord').addEventListener('click',()=>{
const t=invTotals(),cur=$('#invCur').value;
const rows=invItemsData.map(i=>'<tr><td style="border:1px solid #ccc;padding:6px">'+esc(i.desc||'Item')+'</td><td style="border:1px solid #ccc;padding:6px;text-align:right">'+i.qty+'</td><td style="border:1px solid #ccc;padding:6px;text-align:right">'+money(i.rate)+'</td><td style="border:1px solid #ccc;padding:6px;text-align:right">'+money(i.qty*i.rate)+'</td></tr>').join('');
const html='<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>Invoice '+esc($('#invNum').value||'')+'</title></head><body style="font-family:Arial,sans-serif;color:#16182b">'
+'<h1 style="color:#6d28d9;margin:0">INVOICE</h1>'
+'<p><b>Invoice No:</b> '+esc($('#invNum').value||'—')+' &nbsp; <b>Issue date:</b> '+esc($('#invDate').value||'—')+' &nbsp; <b>Due date:</b> '+esc($('#invDue').value||'—')+' &nbsp; <b>Currency:</b> '+esc(cur)+' — '+esc(CURRENCIES[cur]||'')+' &nbsp; <b>Status:</b> '+esc($('#invStatus').value)+'</p>'
+'<table style="width:100%"><tr><td style="vertical-align:top"><b>From</b><br>'+esc($('#invFrom').value||'Your Company')+'<br>'+esc($('#invFromAddr').value||'').replace(/\n/g,'<br>')+'<br>'+esc($('#invFromEmail').value||'')+'</td>'
+'<td style="vertical-align:top"><b>Bill To</b><br>'+esc($('#invTo').value||'Client')+'<br>'+esc($('#invToAddr').value||'').replace(/\n/g,'<br>')+'<br>'+esc($('#invToEmail').value||'')+'</td></tr></table>'
+'<table style="width:100%;border-collapse:collapse;margin-top:14px"><tr style="background:#eee"><th style="border:1px solid #ccc;padding:6px;text-align:left">Description</th><th style="border:1px solid #ccc;padding:6px;text-align:right">Qty</th><th style="border:1px solid #ccc;padding:6px;text-align:right">Rate</th><th style="border:1px solid #ccc;padding:6px;text-align:right">Amount</th></tr>'+rows+'</table>'
+'<p style="text-align:right">Subtotal: '+money(t.sub)+'<br>Discount: '+money(t.disc)+'<br>'+esc(t.taxLabel)+' Tax: '+money(t.tax)+'<br>Shipping: '+money(t.ship)+'<br><b>Total: '+money(t.total)+'</b><br>Paid: '+money(t.paid)+'<br><b>Balance Due: '+money(t.balance)+'</b></p>'
+($('#invNotes').value?'<p><b>Payment details:</b><br>'+esc($('#invNotes').value).replace(/\n/g,'<br>')+'</p>':'')
+($('#invTerms').value?'<p><b>Terms:</b><br>'+esc($('#invTerms').value).replace(/\n/g,'<br>')+'</p>':'')
+($('#invSign').value?'<p>'+esc($('#invSign').value)+'</p>':'')
+'</body></html>';
download(new Blob(['\ufeff'+html],{type:'application/msword'}),($('#invNum').value||'invoice')+'.doc');
toast('Word invoice downloaded');
});
/* ================= 5. SAFE ZONE ================= */
function zoneHTML(color,label,zones){return zones.map(z=>'<div class="zone" style="left:'+z[0]+'%;top:'+z[1]+'%;width:'+z[2]+'%;height:'+z[3]+'%;border-color:'+color+';background:'+color+'22"></div>').join('')+'<div class="tag" style="left:8px;top:8px;background:'+color+'">'+label+'</div>';}
$('#ovTiktok').innerHTML=zoneHTML('#fe2c55','TikTok',[[0,0,100,9],[78,18,22,52],[0,74,76,20]]);
$('#ovReels').innerHTML=zoneHTML('#f5b83d','Reels',[[0,0,100,8],[80,30,20,42],[0,76,78,18]]);
$('#ovShorts').innerHTML=zoneHTML('#39c2d7','Shorts',[[0,0,100,7],[80,34,20,38],[0,80,80,14]]);
$('#ovSafe').innerHTML='<div class="zone" style="left:4%;top:11%;width:70%;height:60%;border-color:#22c55e;background:rgba(34,197,94,.13)"></div><div class="tag" style="left:4%;top:12%;background:#22c55e">SAFE ON ALL 3</div>';
function syncSz(){
$('#ovTiktok').classList.toggle('on',$('#szTiktok').checked);
$('#ovReels').classList.toggle('on',$('#szReels').checked);
$('#ovShorts').classList.toggle('on',$('#szShorts').checked);
$('#ovSafe').classList.toggle('on',$('#szSafe').checked);
}
['szTiktok','szReels','szShorts','szSafe'].forEach(id=>document.getElementById(id).addEventListener('change',syncSz));syncSz();
/* Downloadable transparent 1080x1920 safe-zone template for CapCut / Premiere / Canva / Figma */
$('#szDownloadTpl').addEventListener('click',()=>{
const W=1080,H=1920,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
const draw=(color,label,zones)=>{x.strokeStyle=color;x.fillStyle=color;x.lineWidth=4;x.setLineDash([18,12]);
zones.forEach(z=>{x.strokeRect(z[0]/100*W,z[1]/100*H,z[2]/100*W,z[3]/100*H);});
x.setLineDash([]);x.font='bold 34px Arial';x.fillText(label,24,52);};
draw('#fe2c55','TikTok — avoid',[[0,0,100,9],[78,18,22,52],[0,74,76,20]]);
draw('#f5b83d','Reels — avoid',[[0,0,100,8],[80,30,20,42],[0,76,78,18]]);
draw('#39c2d7','Shorts — avoid',[[0,0,100,7],[80,34,20,38],[0,80,80,14]]);
x.strokeStyle='#22c55e';x.lineWidth=6;x.setLineDash([]);
x.strokeRect(0.04*W,0.11*H,0.70*W,0.60*H);
x.fillStyle='#22c55e';x.font='bold 40px Arial';x.fillText('SAFE ON ALL 3',0.04*W+16,0.11*H+56);
x.font='bold 28px Arial';x.fillText('Belvoria safe-zone template — 1080 x 1920',24,H-24);
c.toBlob(b=>download(b,'belvoria-safe-zone-template-1080x1920.png'));toast('Safe-zone template PNG downloaded');
});
wireDrop('szDrop','szFile',files=>{
const f=files[0];if(!f)return;const url=URL.createObjectURL(f);const stage=$('#szStage');
stage.querySelectorAll('img,video').forEach(n=>n.remove());$('#szEmpty').style.display='none';
let el;
if(/^video\//.test(f.type)){el=document.createElement('video');el.src=url;el.autoplay=true;el.loop=true;el.muted=true;el.playsInline=true;el.controls=true;}
else if(/^image\//.test(f.type)){el=document.createElement('img');el.src=url;el.alt='Safe-zone preview';}
else{msg('szMsg','Please upload a video or image file.',false);return;}
stage.insertBefore(el,stage.firstChild);msg('szMsg','Loaded — toggle the platform overlays to check your framing.',true);
});
/* ================= 6. QR STUDIO ================= */
function qrPayload(){
const t=$('#qrType').value,g=id=>{const e=document.getElementById(id);return e?e.value.trim():'';};
if(t==='url')return g('qfUrl')||'https://belvoriaoutlet.shop';
if(t==='text')return g('qfText')||'Hello from Belvoria';
if(t==='email')return 'mailto:'+(g('qfEmail')||'hello@example.com')+'?subject='+encodeURIComponent(g('qfSubject'));
if(t==='wifi')return 'WIFI:T:'+(g('qfEnc')||'WPA')+';S:'+(g('qfSsid')||'MyWiFi')+';P:'+g('qfPass')+';;';
if(t==='vcard')return 'BEGIN:VCARD\nVERSION:3.0\nFN:'+g('qfName')+'\nTEL:'+g('qfPhone')+'\nEMAIL:'+g('qfMail')+'\nORG:'+g('qfOrg')+'\nEND:VCARD';
return 'https://belvoriaoutlet.shop';
}
function qrFieldsRender(){
const t=$('#qrType').value;const F={
url:'<div class="field"><label>Website URL</label><input type="url" id="qfUrl" value="https://belvoriaoutlet.shop" style="width:100%"></div>',
text:'<div class="field"><label>Text</label><textarea id="qfText" rows="3">Hello from Belvoria</textarea></div>',
email:'<div class="field"><label>Email address</label><input type="email" id="qfEmail" value="hello@example.com" style="width:100%"></div><div class="field"><label>Subject</label><input type="text" id="qfSubject" value="Hello" style="width:100%"></div>',
wifi:'<div class="field"><label>Network name (SSID)</label><input type="text" id="qfSsid" value="MyWiFi" style="width:100%"></div><div class="field"><label>Password</label><input type="text" id="qfPass" value="" style="width:100%"></div><div class="field"><label>Security</label><select id="qfEnc" aria-label="Security"><option>WPA</option><option>WEP</option><option>nopass</option></select></div>',
vcard:'<div class="field"><label>Full name</label><input type="text" id="qfName" value="Your Name" style="width:100%"></div><div class="field"><label>Phone</label><input type="text" id="qfPhone" value="+1 555 000 1234" style="width:100%"></div><div class="field"><label>Email</label><input type="email" id="qfMail" value="hello@example.com" style="width:100%"></div><div class="field"><label>Company</label><input type="text" id="qfOrg" value="Belvoria" style="width:100%"></div>'};
$('#qrFields').innerHTML=F[t]||F.url;
$('#qrFields').querySelectorAll('input,textarea,select').forEach(el=>{el.addEventListener('input',drawQR);el.addEventListener('change',drawQR);});
}
function drawQR(){
if(typeof QRCode==='undefined'){
var _v=document.getElementById('view-qr');
if(!_v||!_v.classList.contains('active'))return;
msg('qrMsg','Loading QR library…',true);
BelvoriaLibs.load('qrcode').then(drawQR).catch(function(){msg('qrMsg','Could not load the QR library — check your connection and try again.',false);});
return;
}
QRCode.toCanvas($('#qrCanvas'),qrPayload(),{width:512,margin:2,errorCorrectionLevel:$('#qrEcc').value,color:{dark:$('#qrFg').value,light:$('#qrBg').value}},err=>{msg('qrMsg',err?'Content is too long for a QR code at this error level — shorten it or lower the error correction.':'QR code ready — test-scan it before printing.',!err);});
}
$('#qrType').addEventListener('change',()=>{qrFieldsRender();drawQR();});
/* ---- QR Reader: decode a QR code from an uploaded or pasted image (jsQR, fully client-side) ---- */
async function qrReadDecode(img){
msg('qrReadMsg','Loading reader library…',true);try{await BelvoriaLibs.load('jsqr');}catch(e){msg('qrReadMsg','Could not load the reader library — check your connection and try again.',false);return;}
const maxSide=1800,s=Math.min(1,maxSide/Math.max(img.naturalWidth||1,img.naturalHeight||1));
const c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.naturalWidth*s));c.height=Math.max(1,Math.round(img.naturalHeight*s));
const ctx=c.getContext('2d');ctx.drawImage(img,0,0,c.width,c.height);
let code=null;
try{const data=ctx.getImageData(0,0,c.width,c.height);code=jsQR(data.data,c.width,c.height,{inversionAttempts:'attemptBoth'});}catch(e){}
const box=$('#qrReadResult');
if(code&&code.data){
$('#qrReadText').value=code.data;box.style.display='block';
const open=$('#qrReadOpen'),txt=code.data.trim();
if(/^https?:\/\/\S+$/i.test(txt)){open.href=txt;open.style.display='';}else{open.removeAttribute('href');open.style.display='none';}
msg('qrReadMsg','QR code decoded successfully.',true);
}else{
box.style.display='none';
msg('qrReadMsg','No QR code found in that image. Try a sharper image, crop closer around the code, and keep it straight-on.',false);
}
}
function qrReadHandle(file){
if(!file||!/^image\//.test(file.type)){msg('qrReadMsg','Please add an image file (PNG, JPG or WebP).',false);return;}
loadImage(file).then(({img,url})=>{
const prev=$('#qrReadPreview');prev.src=url;prev.style.display='';
msg('qrReadMsg','Scanning image…',true);qrReadDecode(img);
}).catch(()=>msg('qrReadMsg','That image could not be processed.',false));
}
wireDrop('qrReadDrop','qrReadFile',files=>qrReadHandle(files[0]));
document.addEventListener('paste',e=>{
const view=$('#view-qr');if(!view||!view.classList.contains('active'))return;
const items=(e.clipboardData&&e.clipboardData.items)||[];
for(let i=0;i<items.length;i++){
if(/^image\//.test(items[i].type)){const f=items[i].getAsFile();if(f){e.preventDefault();qrReadHandle(f);}break;}
}
});
$('#qrReadCopy').addEventListener('click',()=>{const v=$('#qrReadText').value;if(v)copyText(v,'Decoded text copied');});
$('#qrReadMake').addEventListener('click',()=>{
const v=$('#qrReadText').value.trim();if(!v)return;
const typeSel=$('#qrType');
if(/^https?:\/\//i.test(v)){if(typeSel.value!=='url'){typeSel.value='url';qrFieldsRender();}const f=document.getElementById('qfUrl');if(f)f.value=v;}
else{typeSel.value='text';qrFieldsRender();const f=document.getElementById('qfText');if(f)f.value=v;}
drawQR();toast('QR code generated from the decoded content');
$('#qrCanvas').scrollIntoView({behavior:'smooth',block:'center'});
});
/* ---- UTM Builder ---- */
function utmBuild(){
let b=($('#utmBase').value||'').trim();
if(!b)return '';
if(!/^https?:\/\//i.test(b))b='https://'+b;
let u;try{u=new URL(b);}catch(e){return '';}
[['utm_source','utmSource'],['utm_medium','utmMedium'],['utm_campaign','utmCampaign'],['utm_term','utmTerm'],['utm_content','utmContent']].forEach(pair=>{
const v=(document.getElementById(pair[1]).value||'').trim().replace(/\s+/g,'_');
if(v)u.searchParams.set(pair[0],v);else u.searchParams.delete(pair[0]);
});
return u.toString();
}
function utmRender(){
const out=utmBuild();$('#utmOut').value=out;
if(out)msg('utmMsg','Tagged URL ready — copy it, or generate a QR code for it below.',true);
else msg('utmMsg','Enter a valid website URL to build the tagged link.',false);
}
['utmBase','utmSource','utmMedium','utmCampaign','utmTerm','utmContent'].forEach(id=>{document.getElementById(id).addEventListener('input',utmRender);});
utmRender();
$('#utmCopy').addEventListener('click',()=>{const out=$('#utmOut').value;if(!out){toast('Add a website URL first');return;}copyText(out,'Tagged URL copied');});
$('#utmQr').addEventListener('click',()=>{
const out=$('#utmOut').value;
if(!out){msg('utmMsg','Enter a valid website URL first.',false);return;}
const typeSel=$('#qrType');
if(typeSel.value!=='url'){typeSel.value='url';qrFieldsRender();}
const f=document.getElementById('qfUrl');if(f)f.value=out;
drawQR();toast('QR code generated for your tagged URL');
$('#qrCanvas').scrollIntoView({behavior:'smooth',block:'center'});
});
['qrFg','qrBg','qrEcc'].forEach(id=>{document.getElementById(id).addEventListener('input',drawQR);document.getElementById(id).addEventListener('change',drawQR);});
$('#qrPng').addEventListener('click',async()=>{
msg('qrMsg','Loading QR library…',true);try{await BelvoriaLibs.load('qrcode');}catch(e){msg('qrMsg','Could not load the QR library — check your connection and try again.',false);return;}const size=parseInt($('#qrSize').value,10)||512;const c=document.createElement('canvas');
QRCode.toCanvas(c,qrPayload(),{width:size,margin:2,errorCorrectionLevel:$('#qrEcc').value,color:{dark:$('#qrFg').value,light:$('#qrBg').value}},err=>{if(err){msg('qrMsg','Could not generate — content too long.',false);return;}c.toBlob(b=>download(b,'belvoria-qr.png'));toast('QR PNG downloaded');});
});
$('#qrSvg').addEventListener('click',async()=>{
msg('qrMsg','Loading QR library…',true);try{await BelvoriaLibs.load('qrcode');}catch(e){msg('qrMsg','Could not load the QR library — check your connection and try again.',false);return;}
QRCode.toString(qrPayload(),{type:'svg',margin:2,errorCorrectionLevel:$('#qrEcc').value,color:{dark:$('#qrFg').value,light:$('#qrBg').value}},(err,svg)=>{if(err){msg('qrMsg','Could not generate SVG.',false);return;}downloadText(svg,'belvoria-qr.svg','image/svg+xml');toast('QR SVG downloaded');});
});
qrFieldsRender();drawQR();
/* ================= 7. PALETTE ================= */
let palColors=[];
function rgbToHsl(r,g,b){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b);let h=0,s=0,l=(mx+mn)/2;if(mx!==mn){const d=mx-mn;s=l>0.5?d/(2-mx-mn):d/(mx+mn);switch(mx){case r:h=(g-b)/d+(g<b?6:0);break;case g:h=(b-r)/d+2;break;default:h=(r-g)/d+4;}h*=60;}return [Math.round(h),Math.round(s*100),Math.round(l*100)];}
function hexOf(r,g,b){return '#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();}
function colorCard(r,g,b){
const hex=hexOf(r,g,b),hsl=rgbToHsl(r,g,b);
return {hex:hex,text:hex+'\nRGB '+r+', '+g+', '+b+'\nHSL '+hsl[0]+'°, '+hsl[1]+'%, '+hsl[2]+'%'};
}
let palImg=null;
function palLum(r,g,b){const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b);}
function palContrast(l1,l2){const a=Math.max(l1,l2),b=Math.min(l1,l2);return (a+0.05)/(b+0.05);}
function palRenderContrast(){
const box=$('#palContrast');if(!box)return;
if(palColors.length<2){box.innerHTML='';return;}
const lumW=palLum(255,255,255),lumB=palLum(0,0,0);
const rows=palColors.slice(0,4).map(col=>{
const L=palLum(col.r,col.g,col.b);
const cw=palContrast(L,lumW),cb=palContrast(L,lumB);
const badge=v=>v>=7?'AAA':v>=4.5?'AA':v>=3?'AA large':'Fail';
return '<tr><td><span style="display:inline-block;width:14px;height:14px;border-radius:4px;background:'+col.hex+';vertical-align:-2px;margin-right:6px"></span>'+col.hex+'</td><td>White text: '+cw.toFixed(2)+':1 ('+badge(cw)+')</td><td>Black text: '+cb.toFixed(2)+':1 ('+badge(cb)+')</td></tr>';
}).join('');
const sorted=palColors.slice().sort((a,b)=>palLum(a.r,a.g,a.b)-palLum(b.r,b.g,b.b));
const sat=c=>{const hsl=rgbToHsl(c.r,c.g,c.b);return hsl[1];};
const accent=palColors.slice().sort((a,b)=>sat(b)-sat(a))[0];
box.innerHTML='<h3 style="font-size:15px;margin:0 0 8px">WCAG contrast &amp; suggested roles</h3>'
+'<p style="font-size:13.5px;color:var(--muted);line-height:1.7;margin:0 0 8px">Primary: <b style="color:var(--text)">'+palColors[0].hex+'</b> (most dominant) · Accent: <b style="color:var(--text)">'+accent.hex+'</b> (most saturated) · Lightest: <b style="color:var(--text)">'+sorted[sorted.length-1].hex+'</b> · Darkest (text): <b style="color:var(--text)">'+sorted[0].hex+'</b></p>'
+'<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px"><tr><th style="text-align:left;padding:6px 8px;border:1px solid var(--border-soft)">Color</th><th style="text-align:left;padding:6px 8px;border:1px solid var(--border-soft)">On this color</th><th style="text-align:left;padding:6px 8px;border:1px solid var(--border-soft)">On this color</th></tr>'+rows.replace(/<td>/g,'<td style="padding:6px 8px;border:1px solid var(--border-soft)">').replace(/<tr>/g,'<tr>')+'</table></div>'
+'<p style="font-size:12.5px;color:var(--muted2);margin:8px 0 0">WCAG AA needs 4.5:1 for normal text (3:1 for large text); AAA needs 7:1.</p>';
}
function palExtract(){
if(!palImg)return;const img=palImg;const c=$('#palCanvas');const max=760;const s=Math.min(1,max/img.naturalWidth);
c.width=Math.round(img.naturalWidth*s);c.height=Math.round(img.naturalHeight*s);
const ctx=c.getContext('2d');ctx.drawImage(img,0,0,c.width,c.height);
const data=ctx.getImageData(0,0,c.width,c.height).data;const buckets={};let total=0;
for(let i=0;i<data.length;i+=16){const r=data[i]&0xF0,g=data[i+1]&0xF0,b=data[i+2]&0xF0;const k=r+','+g+','+b;buckets[k]=(buckets[k]||0)+1;total++;}
const count=parseInt($('#palCount').value,10)||8;
const top=Object.entries(buckets).sort((a,b)=>b[1]-a[1]).slice(0,count);
palColors=top.map(e=>{const [r,g,b]=e[0].split(',').map(Number);const card=colorCard(r+8,g+8,b+8);card.r=r+8;card.g=g+8;card.b=b+8;card.share=total?Math.round(e[1]/total*1000)/10:0;return card;});
const box=$('#palSwatches');box.innerHTML='';
palColors.forEach(col=>{const d=document.createElement('div');d.className='swatch';d.innerHTML='<div class="chip" style="background:'+col.hex+'"></div><small>'+col.hex+'<br>'+col.share+'%</small>';d.title=col.text+'\nShare of image: '+col.share+'%';d.onclick=()=>copyText(col.hex,'Copied '+col.hex);box.appendChild(d);});
palRenderContrast();
}
wireDrop('palDrop','palFile',async files=>{
const f=files[0];if(!f||!/^image\//.test(f.type)){msg('palMsg','Please add an image file.',false);return;}
try{const {img}=await loadImage(f);palImg=img;palExtract();
msg('palMsg','Palette extracted — click the image to pick an exact pixel, or click a swatch to copy.',true);
}catch(e){msg('palMsg','That image could not be processed.',false);}
});
$('#palCount').addEventListener('change',palExtract);
$('#palCanvas').addEventListener('click',e=>{
const c=$('#palCanvas');if(!c.width)return;const r=c.getBoundingClientRect();
const x=Math.floor((e.clientX-r.left)*c.width/r.width),y=Math.floor((e.clientY-r.top)*c.height/r.height);
try{const d=c.getContext('2d').getImageData(x,y,1,1).data;const col=colorCard(d[0],d[1],d[2]);
$('#palPicked').innerHTML='<div class="filerow" style="margin-top:14px"><span class="chip" style="width:40px;height:40px;border-radius:8px;background:'+col.hex+';border:1px solid rgba(255,255,255,.2)"></span><span class="nm" style="white-space:pre-line;font-family:ui-monospace,monospace;font-size:12.5px">'+esc(col.text)+'</span></div>';
const btn=document.createElement('button');btn.className='btn small';btn.textContent='Copy picked HEX';btn.style.marginTop='8px';btn.onclick=()=>copyText(col.hex,'Copied '+col.hex);$('#palPicked').appendChild(btn);
}catch(err){}
});
$('#palCopyAll').addEventListener('click',()=>{if(!palColors.length){toast('Extract a palette first');return;}copyText('Belvoria palette:\n'+palColors.map(c=>c.text.replace(/\n/g,' — ')+' — '+c.share+'% of image').join('\n'),'Palette copied');});
$('#palCss').addEventListener('click',()=>{if(!palColors.length){toast('Extract a palette first');return;}copyText(':root{\n'+palColors.map((c,i)=>'  --color-'+(i+1)+': '+c.hex+';').join('\n')+'\n}','CSS variables copied');});
$('#palTailwind').addEventListener('click',()=>{if(!palColors.length){toast('Extract a palette first');return;}copyText('colors: {\n  brand: {\n'+palColors.map((c,i)=>'    '+(i+1)+'00: \''+c.hex+'\',').join('\n')+'\n  }\n}','Tailwind config copied');});
$('#palPng').addEventListener('click',()=>{
if(!palColors.length){toast('Extract a palette first');return;}
const c=document.createElement('canvas');c.width=palColors.length*150;c.height=190;const ctx=c.getContext('2d');
palColors.forEach((col,i)=>{ctx.fillStyle=col.hex;ctx.fillRect(i*150,0,150,130);ctx.fillStyle='#111';ctx.fillRect(i*150,130,150,60);ctx.fillStyle='#fff';ctx.font='bold 15px Arial';ctx.fillText(col.hex,i*150+12,162);});
c.toBlob(b=>download(b,'belvoria-palette.png'));toast('Palette PNG downloaded');
});
/* ================= 8. WORD COUNTER ================= */
function fmtTime(min){const s=Math.round(min*60);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
function wcUpdate(){
const t=$('#wcText').value;
const words=(t.match(/\S+/g)||[]).filter(w=>w.length);const wc=words.length;
const chars=t.length,noSpace=t.replace(/\s/g,'').length;
const sent=(t.match(/[.!?…]+(\s|$)/g)||[]).length||(wc?1:0);
const para=t.split(/\n\s*\n/).filter(p=>p.trim()).length;
const pace=parseInt($('#wcPace').value,10)||150;
$('#wcWords').textContent=wc;$('#wcChars').textContent=chars;$('#wcNoSpace').textContent=noSpace;
$('#wcSent').textContent=wc?sent:0;$('#wcPara').textContent=para;
$('#wcRead').textContent=fmtTime(wc/200);$('#wcSpeak').textContent=fmtTime(wc/pace);
$('#wcAvg').textContent=wc&&sent?Math.round(wc/sent):0;
const target=parseInt($('#wcTarget').value,10)||0;
if(target){const pct=Math.round(wc/target*100);msg('wcTargetMsg','Progress: '+wc+' / '+target+' words ('+pct+'%)'+(wc>=target?' — target reached. 🎉':''),wc>=target);}
else msg('wcTargetMsg','',true);
/* Flesch Reading Ease + keyword density */
const fleschEl=$('#wcFlesch'),fleschLbl=$('#wcFleschLabel'),densEl=$('#wcDensity');
if(wc>=10&&sent>0){
const syll=words.reduce((sum,w)=>{
const lw=w.toLowerCase().replace(/[^a-z]/g,'');
if(!lw.length)return sum;
const groups=lw.replace(/e$/,'').match(/[aeiouy]+/g);
return sum+Math.max(1,groups?groups.length:1);
},0);
const score=Math.max(0,Math.min(100,Math.round(206.835-1.015*(wc/sent)-84.6*(syll/wc))));
fleschEl.textContent=score;
fleschLbl.textContent=score>=90?'Very easy — age 11':score>=80?'Easy — age 12':score>=70?'Fairly easy — age 13–15':score>=60?'Standard — age 15–18':score>=50?'Fairly difficult — college level':score>=30?'Difficult — graduate level':'Very difficult — professional level';
} else { fleschEl.textContent='—'; fleschLbl.textContent='Paste at least 10 words to score readability'; }
if(wc>0){
const stop=new Set(['the','a','an','and','or','but','of','to','in','on','for','with','is','are','was','were','be','been','it','its','this','that','these','those','you','your','i','we','they','he','she','as','at','by','from','not','no','do','does','did','have','has','had','will','would','can','could','should','my','me','him','her','us','them','their','our','so','if','then','than','too','very','just','about','into','over','after','before','how','what','when','where','which','who','all','any','each','more','most','other','some','such','only','own','same','also']);
const freq={};
words.forEach(w=>{const lw=w.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi,'');if(lw.length>2&&!stop.has(lw))freq[lw]=(freq[lw]||0)+1;});
const top=Object.entries(freq).sort((a,b)=>b[1]-a[1]).slice(0,8);
densEl.innerHTML=top.length?top.map(([w,n])=>'<b style="color:var(--text)">'+esc(w)+'</b> — '+n+'× ('+(n/wc*100).toFixed(1)+'%)').join('<br>'):'Not enough repeated words yet.';
} else { densEl.textContent='Your most-used words will appear here.'; }
}
$('#wcText').addEventListener('input',wcUpdate);$('#wcPace').addEventListener('change',wcUpdate);$('#wcTarget').addEventListener('change',wcUpdate);wcUpdate();
$('#wcCopy').addEventListener('click',()=>copyText($('#wcText').value,'Text copied'));
$('#wcDownload').addEventListener('click',()=>{if(!$('#wcText').value.trim()){toast('Nothing to download yet');return;}downloadText($('#wcText').value,'belvoria-script.txt');});
$('#wcClear').addEventListener('click',()=>{$('#wcText').value='';wcUpdate();});
/* ================= 9. CURRENCY ================= */
/* Built-in fallback rates per 1 USD — reference snapshot, 20 November 2026.
On page load these are replaced with live rates from the free ExchangeRate-API
open endpoint (open.er-api.com, no API key needed). If that service is
unreachable or returns incomplete data, the snapshot stays in use and the
tool labels it clearly as "Offline rates". */
const FX_SNAPSHOT={USD:1,EUR:0.92,GBP:0.79,PKR:278.5,INR:88.9,AED:3.6725,SAR:3.75,QAR:3.64,KWD:0.308,CAD:1.40,AUD:1.53,JPY:155.4,CNY:7.24,CHF:0.885,SGD:1.34,MYR:4.42,BDT:119.8,LKR:290.5,NPR:133.9,TRY:34.6,ZAR:18.1,NGN:1550,KES:129.2,EGP:48.6,BRL:5.72,MXN:20.3,PHP:58.9,IDR:15900,THB:34.9,KRW:1395};
let FX=Object.assign({},FX_SNAPSHOT);
let fxLive=false,fxStamp='';
const fxFrom=$('#fxFrom'),fxTo=$('#fxTo');
Object.keys(FX_SNAPSHOT).forEach(k=>{fxFrom.appendChild(new Option(k+' — '+(CURRENCIES[k]||k),k));fxTo.appendChild(new Option(k+' — '+(CURRENCIES[k]||k),k));});
fxFrom.value='USD';fxTo.value='PKR';
function fxSetStatus(){
const el=$('#fxStatus');if(!el)return;
if(fxLive){el.innerHTML='<span style="color:#22c55e;font-weight:700">● Live rates</span> <span style="color:var(--muted)">'+esc(fxStamp)+'</span>';}
else{el.innerHTML='<span style="color:#f5b83d;font-weight:700">● Offline rates</span> <span style="color:var(--muted)">— built-in reference snapshot, 20 Nov 2026. Reconnect and press Refresh rates for live rates.</span>';}
}
function fxConvert(){
const amt=parseFloat($('#fxAmount').value)||0,from=fxFrom.value,to=fxTo.value;
const usd=amt/FX[from],out=usd*FX[to];
const fmt=(v,c)=>{try{return new Intl.NumberFormat('en-US',{style:'currency',currency:c,maximumFractionDigits:c==='JPY'||c==='KRW'||c==='IDR'?0:2}).format(v);}catch(e){return c+' '+v.toFixed(2);}};
$('#fxResult').textContent=fmt(amt,from)+' = '+fmt(out,to);
$('#fxRate').textContent='1 '+from+' = '+(FX[to]/FX[from]).toFixed(4)+' '+to+'  •  1 '+to+' = '+(FX[from]/FX[to]).toFixed(4)+' '+from+'  •  '+(fxLive?'Live rates':'Offline rates — snapshot 20 Nov 2026');
$('#fxPopBase').textContent=from;
const pop=['USD','EUR','GBP','PKR','INR','AED','SAR','JPY'].filter(c=>c!==from);
$('#fxPopular').innerHTML=pop.map(c=>'<div class="stat"><b style="font-size:16px">'+fmt(usd*FX[c],c)+'</b><span>'+fmt(1,from)+' in '+c+'</span></div>').join('');
const qt=$('#fxQuickTable');
if(qt){
const amounts=[1,5,10,50,100,500,1000,10000];
const th='style="text-align:left;padding:8px 10px;border:1px solid var(--border-soft);background:var(--surface2);color:var(--text)"';
const td='style="padding:8px 10px;border:1px solid var(--border-soft);color:#c6c8de"';
let html='<tr><th '+th+'>'+from+'</th><th '+th+'>'+to+'</th><th '+th+'>'+to+'</th><th '+th+'>'+from+'</th></tr>';
amounts.forEach(a=>{
html+='<tr><td '+td+'>'+fmt(a,from)+'</td><td '+td+'>'+fmt(a/FX[from]*FX[to],to)+'</td><td '+td+'>'+fmt(a,to)+'</td><td '+td+'>'+fmt(a/FX[to]*FX[from],from)+'</td></tr>';
});
qt.innerHTML=html;
}
}
function fxLoadLive(){
const el=$('#fxStatus');if(el)el.textContent='Loading live rates…';
fetch('https://open.er-api.com/v6/latest/USD').then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}).then(d=>{
if(!d||d.result!=='success'||!d.rates)throw new Error('bad response');
const next={};let complete=true;
Object.keys(FX_SNAPSHOT).forEach(k=>{const v=parseFloat(d.rates[k]);if(isFinite(v)&&v>0){next[k]=v;}else{complete=false;}});
if(!complete||!next.USD)throw new Error('incomplete rates');
FX=next;fxLive=true;
let when='';
if(d.time_last_update_utc){const dt=new Date(d.time_last_update_utc);if(!isNaN(dt.getTime()))when=dt.toLocaleString('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});}
fxStamp='— rates last updated '+(when||'today')+' · Source: ExchangeRate-API (open.er-api.com)';
fxSetStatus();fxConvert();
}).catch(()=>{FX=Object.assign({},FX_SNAPSHOT);fxLive=false;fxSetStatus();fxConvert();});
}
['fxAmount','fxFrom','fxTo'].forEach(id=>{document.getElementById(id).addEventListener('input',fxConvert);document.getElementById(id).addEventListener('change',fxConvert);});
$('#fxSwap').addEventListener('click',()=>{const a=fxFrom.value;fxFrom.value=fxTo.value;fxTo.value=a;fxConvert();});
$('#fxCopy').addEventListener('click',()=>copyText($('#fxResult').textContent,'Conversion copied'));
$('#fxRefresh').addEventListener('click',fxLoadLive);
/* ---- 30-day rate history chart ----
Primary source: Frankfurter (api.frankfurter.app) — free, no API key,
European Central Bank reference rates, business days only.
Fallback: the fawazahmed0 currency API served via jsDelivr — also free
and keyless — fetched day by day, which covers pairs Frankfurter lacks
(e.g. PKR, AED, SAR). If both fail, the chart says so honestly. */
let fxChartSeq=0;
function fxFmtRate(v){return v>=100?v.toFixed(2):v>=1?v.toFixed(4):v.toFixed(6);}
function fxChartRender(points,from,to,sourceNote){
const chart=$('#fxChart'),stats=$('#fxChartStats'),meta=$('#fxChartMeta');
if(!chart)return;
if(!points||points.length<2){
chart.innerHTML='<p style="color:var(--muted);font-size:13.5px;margin:6px">The 30-day history could not be loaded for this pair right now — the live converter above still works. Check your connection and change the currency pair to retry.</p>';
stats.innerHTML='';meta.textContent=sourceNote||'';return;
}
const W=720,H=230,PL=10,PR=10,PT=18,PB=24;
const vals=points.map(p=>p.v);let mn=Math.min.apply(null,vals),mx=Math.max.apply(null,vals);
if(mx-mn<1e-12){const pad=Math.abs(mx)*0.01||0.01;mx+=pad;mn-=pad;}
const padY=(mx-mn)*0.12;mx+=padY;mn-=padY;
const X=i=>PL+(W-PL-PR)*(points.length===1?0.5:i/(points.length-1));
const Y=v=>PT+(H-PT-PB)*(1-(v-mn)/(mx-mn));
const line=points.map((p,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(p.v).toFixed(1)).join(' ');
const area=line+' L'+X(points.length-1).toFixed(1)+' '+(H-PB)+' L'+X(0).toFixed(1)+' '+(H-PB)+' Z';
const grid=[0.25,0.5,0.75].map(f=>{const y=(PT+(H-PT-PB)*f).toFixed(1);return '<line x1="'+PL+'" x2="'+(W-PR)+'" y1="'+y+'" y2="'+y+'" stroke="#23264a" stroke-width="1"/>';}).join('');
const first=points[0],last=points[points.length-1];
chart.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" style="width:100%;height:auto;display:block" role="img" aria-label="Line chart of the '+esc(from)+' to '+esc(to)+' exchange rate over the last 30 days">'
+grid
+'<path d="'+area+'" fill="rgba(124,140,255,.13)" stroke="none"/>'
+'<path d="'+line+'" fill="none" stroke="#8fa2ff" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>'
+'<circle cx="'+X(points.length-1).toFixed(1)+'" cy="'+Y(last.v).toFixed(1)+'" r="4" fill="#8fa2ff"/>'
+'<text x="'+PL+'" y="'+(PT-5)+'" fill="#7c7f9c" font-size="11">High '+fxFmtRate(Math.max.apply(null,vals))+'</text>'
+'<text x="'+(W-PR)+'" y="'+(PT-5)+'" fill="#7c7f9c" font-size="11" text-anchor="end">Low '+fxFmtRate(Math.min.apply(null,vals))+'</text>'
+'<text x="'+PL+'" y="'+(H-7)+'" fill="#7c7f9c" font-size="11">'+esc(first.d)+'</text>'
+'<text x="'+(W-PR)+'" y="'+(H-7)+'" fill="#7c7f9c" font-size="11" text-anchor="end">'+esc(last.d)+'</text>'
+'</svg>';
const chg=(last.v-first.v)/first.v*100;
stats.innerHTML='<div class="stat"><b style="font-size:16px">'+fxFmtRate(last.v)+'</b><span>Latest — 1 '+esc(from)+' in '+esc(to)+'</span></div>'
+'<div class="stat"><b style="font-size:16px">'+fxFmtRate(first.v)+'</b><span>30 days ago ('+esc(first.d)+')</span></div>'
+'<div class="stat"><b style="font-size:16px;color:'+(chg>0?'#7be495':chg<0?'#ff9d9a':'var(--text)')+'">'+(chg>0?'+':'')+chg.toFixed(2)+'%</b><span>Change over 30 days</span></div>'
+'<div class="stat"><b style="font-size:16px">'+fxFmtRate(Math.min.apply(null,vals))+' – '+fxFmtRate(Math.max.apply(null,vals))+'</b><span>30-day range</span></div>';
meta.textContent=sourceNote;
}
function fxChartFallback(from,to,seq,start,end){
const iso=d=>d.toISOString().slice(0,10);
const days=[];for(let t=new Date(start);t<=end;t.setDate(t.getDate()+1))days.push(new Date(t));
Promise.all(days.map(d=>{
const url='https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@'+iso(d)+'/v1/currencies/'+from.toLowerCase()+'.json';
return fetch(url).then(r=>r.ok?r.json():null).then(j=>{
if(!j)return null;const table=j[from.toLowerCase()];if(!table)return null;
const v=parseFloat(table[to.toLowerCase()]);return isFinite(v)&&v>0?{d:iso(d),v:v}:null;
}).catch(()=>null);
})).then(res=>{
if(seq!==fxChartSeq)return;
const pts=res.filter(Boolean);
if(pts.length>=2)fxChartRender(pts,from,to,'Source: fawazahmed0 currency API (via jsDelivr CDN) · daily rates for the last 30 days · loaded '+new Date().toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+'. Reference only — confirm the live rate before sending money.');
else fxChartRender(null,from,to,'Historical rate sources (Frankfurter and the jsDelivr currency API) could not be reached.');
});
}
/* Frankfurter serves only ECB reference currencies (verified against
https://api.frankfurter.dev/v1/currencies). Calling it for any other
currency (PKR, AED, SAR, …) returns HTTP 404 on every load, so pairs
involving a non-ECB currency skip Frankfurter entirely and go straight
to the fawazahmed0 fallback below. */
const FX_ECB_CURRENCIES=new Set(['AUD','BRL','CAD','CHF','CNY','CZK','DKK','EUR','GBP','HKD','HUF','IDR','ILS','INR','ISK','JPY','KRW','MXN','MYR','NOK','NZD','PHP','PLN','RON','SEK','SGD','THB','TRY','USD','ZAR']);
function fxChartLoad(){
const from=fxFrom.value,to=fxTo.value,seq=++fxChartSeq;
const pair=$('#fxChartPair');if(pair)pair.textContent=from+' → '+to;
const meta=$('#fxChartMeta');if(meta)meta.textContent='Loading 30 days of history for '+from+' → '+to+'…';
const end=new Date(),start=new Date();start.setDate(end.getDate()-29);
const iso=d=>d.toISOString().slice(0,10);
if(from===to){fxChartRender([{d:iso(start),v:1},{d:iso(end),v:1}],from,to,'Same currency selected — the rate is always 1. Pick two different currencies to see the 30-day trend.');return;}
if(!(FX_ECB_CURRENCIES.has(from)&&FX_ECB_CURRENCIES.has(to))){fxChartFallback(from,to,seq,start,end);return;}
fetch('https://api.frankfurter.dev/v1/'+iso(start)+'..'+iso(end)+'?from='+encodeURIComponent(from)+'&to='+encodeURIComponent(to))
.then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json();})
.then(j=>{
if(seq!==fxChartSeq)return;
const rates=(j&&j.rates)||{};
const pts=Object.keys(rates).sort().map(d=>({d:d,v:parseFloat(rates[d][to])})).filter(p=>isFinite(p.v)&&p.v>0);
if(pts.length<2)throw new Error('not enough data');
fxChartRender(pts,from,to,'Source: Frankfurter — European Central Bank reference rates (api.frankfurter.dev) · business days only · loaded '+new Date().toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+'. Reference only — confirm the live rate before sending money.');
})
.catch(()=>{if(seq===fxChartSeq)fxChartFallback(from,to,seq,start,end);});
}
['fxFrom','fxTo'].forEach(id=>{document.getElementById(id).addEventListener('change',fxChartLoad);});
$('#fxSwap').addEventListener('click',()=>setTimeout(fxChartLoad,0));
/* Lazy-start: live rates + 30-day chart fetch ONLY when the currency view is
actually shown. Every page ships this script (shared SPA template), so an
unconditional start fires 31 requests on pages that never show the widget. */
let fxStarted=false;
function fxStart(){if(fxStarted)return;fxStarted=true;fxLoadLive();fxChartLoad();}
fxSetStatus();fxConvert(); /* offline snapshot: converter renders immediately, no network */
if(document.getElementById('view-currency').classList.contains('active'))fxStart();