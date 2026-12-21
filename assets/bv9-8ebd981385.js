/* ================= HELPERS ================= */
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('show');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('show'),2400);}
function fmtBytes(b){if(!b&&b!==0)return '—';if(b<1024)return b+' B';if(b<1048576)return (b/1024).toFixed(1)+' KB';return (b/1048576).toFixed(2)+' MB';}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},400);}
function downloadText(text,name,type){download(new Blob([text],{type:type||'text/plain;charset=utf-8'}),name);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function msg(id,text,ok){const el=document.getElementById(id);if(!el)return;el.textContent=text;el.className='msg '+(ok?'ok':'err');}
function copyText(t,note){if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(()=>toast(note||'Copied to clipboard')).catch(()=>toast('Copy failed — select and copy manually'));}else{toast('Clipboard not available in this browser');}}
/* ================= NAV / VIEWS ================= */
const TOOLS=[
{id:'wordcombiner',name:'Word Combiner',desc:'Merge two word lists into combinations, usernames and names',icon:'<path d="M8 3H4a2 2 0 0 0-2 2v4M16 3h4a2 2 0 0 1 2 2v4M8 21H4a2 2 0 0 1-2-2v-4M16 21h4a2 2 0 0 0 2-2v-4"/><path d="M12 8v8M8 12h8"/>'},
{id:'pdftoexcel',name:'PDF to Excel Converter',desc:'Extract PDF tables into an Excel XLSX spreadsheet',icon:'<path d="M6 2h9l5 5v15H6z"/><path d="M9 12l6 6M15 12l-6 6"/>'},
{id:'epubconv',name:'EPUB Converter',desc:'Convert EPUB books to PDF and PDFs to EPUB ebooks',icon:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4H6.5A2.5 2.5 0 0 0 4 6.5v13z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>'},
{id:'financecalc',name:'Finance Calculator',desc:'Loan, compound interest, EPS, PayPal fee and LTV in one calculator',icon:'<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>'},
{id:'percentcalc',name:'Percentage Calculator',desc:'Percent, discount and GST/VAT in five currencies',icon:'<path d="M19 5 5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>'},
{id:'upsidetext',name:'Upside Down Text Generator',desc:'Flip text upside down or write it backwards',icon:'<path d="M7 4v13M7 17l-3-3M7 17l3-3M17 20V7M17 7l-3 3M17 7l3 3"/>'},
{id:'comparetexts',name:'Compare Texts',desc:'Similarity %, added/removed words, line diff',icon:'<path d="M8 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3"/><path d="M16 3h3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-3"/><path d="M12 3v18"/>'},
{id:'roman',name:'Roman Numeral Converter',desc:'Numbers to Roman numerals, dates included',icon:'<path d="M6 4v16M18 4v16M6 4h12M6 20h12M12 4v16"/>'},
{id:'numbase',name:'Number Base Converter',desc:'Hex, decimal, binary, octal and ASCII in one converter',icon:'<path d="M4 7h16M4 12h16M4 17h10"/><path d="m17 15 3 2-3 2"/>'},
{id:'longtailkw',name:'Long Tail Keyword Tool',desc:'Long-tail keyword ideas from real suggestions',icon:'<path d="M4 6h16M4 12h16M4 18h10"/><circle cx="19" cy="18" r="3"/>'},
{id:'indexpages',name:'Index Pages Checker',desc:'Count indexed pages for a domain',icon:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/><path d="M8 11h6"/>'},
{id:'bulkdomainrating',name:'Bulk Domain Rating Checker',desc:'Rate up to 10 domains side by side',icon:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z"/>'},
{id:'hostingchecker',name:'Domain Hosting Checker',desc:'Who hosts this domain? IP, provider, location',icon:'<rect x="2" y="3" width="20" height="7" rx="2"/><rect x="2" y="14" width="20" height="7" rx="2"/><path d="M6 6.5h.01M6 17.5h.01"/>'},
{id:'isitdown',name:'Is It Down',desc:'Down for everyone, or just for you?',icon:'<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>'},
{id:'mybrowser',name:'What Is My Browser',desc:'Your browser, version, IP and screen, read live',icon:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14 0 18M12 3c-3 3.5-3 14 0 18"/>'},
{id:'googlecache',name:'Google Cache Checker',desc:'Latest Wayback snapshot for any URL (Google Cache is dead)',icon:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>'},
{id:'ptclspeed',name:'PTCL Speed Test',desc:'Download, upload and latency, measured live',icon:'<path d="M13 2L4.5 13.5H11L9.5 22 19 10h-6.5z"/>'},
{id:'mobilefriendly',name:'Mobile Friendly Test',desc:'Basic mobile-friendliness check for any URL',icon:'<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>'},
{id:'oggenerator',name:'Open Graph Generator',desc:'Create OG meta tags + live preview',icon:'<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M3 9h18M7 21h10"/><path d="M8 13.5h8M8 16h5"/>'},
{id:'pagesnooper',name:'Website Page Snooper',desc:'Inspect a page: status, headers, title, links',icon:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/><path d="M8.5 11h5M11 8.5v5"/>'},
{id:'pingtool',name:'Online Ping Website Tool',desc:'Check website HTTP latency',icon:'<path d="M2 12h4l3-8 4 16 3-8h6"/><circle cx="12" cy="12" r="10" stroke-dasharray="3 3"/>'},
{id:'jpgtoword',name:'JPG To Word',desc:'OCR a JPG/PNG into a real .docx',icon:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 9h6M7 13h10M7 17h7"/><path d="M17 3v3h3"/>'},
{id:'imagetranslator',name:'Image Translator',desc:'OCR a photo and translate its text',icon:'<path d="M4 5h9M8.5 3v2c0 3-2 6.5-4.5 8"/><path d="M5 8c1.5 2.5 4 5 7 5.5"/><path d="M13 21l4.5-10L22 21M14.8 17h5.4"/>'},
{id:'ocr',name:'OCR',desc:'Batch OCR for images and whole PDFs',icon:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h4M7 13h8M7 17h6"/><path d="M17 8l2-2"/>'},
{id:'imagetotext',name:'Image To Text Converter',desc:'Read text out of any image with OCR',icon:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 9h6M7 13h10M7 17h7"/><path d="M16 3l3 3"/>'},
{id:'aidetector',name:'AI Content Detector',desc:'Score text for AI-generation likelihood',icon:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="1"/>'},
{id:'humanizer',name:'AI Humanizer',desc:'Make AI-sounding text read more naturally',icon:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/><path d="M9 8h6"/>'},
{id:'aiwriter',name:'AI Writer',desc:'Generate text from a topic with free AI',icon:'<path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4z"/><path d="M5 15l.9 2.3L8.2 18l-2.3.9L5 21l-.9-2.1L1.8 18l2.3-.7z"/>'},
{id:'paraphrasing',name:'Paraphrasing Tool',desc:'Rephrase sentences with synonyms + restructuring',icon:'<path d="M7 8h11M7 12h11M7 16h7"/><path d="M18 3l2 2-2 2"/>'},
{id:'grammar',name:'Free Grammar Checker',desc:'Check grammar, spelling and punctuation',icon:'<path d="M4 20h9"/><path d="M5 20a7 7 0 0 1 14-2v2"/><path d="M12 4l1.2 2.4L16 7l-2.8.6L12 10l-1.2-2.4L8 7l2.8-.6z"/>'},
{id:'rewriter',name:'Article Rewriter',desc:'Rewrite text with synonym substitution',icon:'<path d="M4 7h13l-3-3M20 17H7l3 3"/><path d="M4 17v-4a8 8 0 0 1 8-8M20 7v4a8 8 0 0 1-8 8"/>'},
{id:'plagiarism',name:'Plagiarism Checker',desc:'Check pasted text for copied content',icon:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/><path d="M8 11h6M11 8v6"/>'},
{id:'aiimagedetector',name:'AI Image Detector',desc:'Evidence-based likelihood that an image is AI-made',icon:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M3 17l5-4 4 3 3-2 6 4"/><path d="M17 3l4 4M21 3l-4 4"/>'},
{id:'faceshape',name:'Face Shape Detector',desc:'Measure your face shape from a photo',icon:'<circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1"/><circle cx="15.5" cy="10" r="1"/><path d="M8.5 15a4.5 4.5 0 0 0 7 0"/>'},
{id:'kwdifficulty',name:'Keyword Difficulty Checker',desc:'Estimated 0–100 difficulty score for any keyword',icon:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'},
{id:'kwposition',name:'Keyword Position Checker',desc:'Find a domain’s position in the top 10 results',icon:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>'},
{id:'spamscore',name:'Spam Score Checker',desc:'8 spam-risk signals checked for any URL',icon:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18.5h.01"/>'},
{id:'pageauth',name:'Page Authority Checker',desc:'Estimated 0–100 authority score for one URL',icon:'<path d="M6 2h9l5 5v15H6z"/><path d="M15 2v5h5"/><circle cx="12" cy="13" r="3.5"/><path d="M12 11.5v1.5M12 14.5h.01"/>'},
{id:'domainauth',name:'Domain Authority Checker',desc:'Estimated 0–100 authority score from public signals',icon:'<path d="M12 2l8 3v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5z"/><path d="M12 8v4M12 15.5h.01"/>'},
{id:'backlink',name:'Backlink Checker',desc:'Public-index sample of pages linking to a domain',icon:'<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.5 1.5"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.5-1.5"/>'},
{id:'ppttopdf',name:'PowerPoint to PDF',desc:'Convert presentation slides into a PDF',icon:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M3 21h18"/><path d="M8 12l3-3 2 2 4-4"/>'},
{id:'exceltopdf',name:'Excel to PDF',desc:'Convert a spreadsheet sheet into a PDF',icon:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M9 4v16M15 4v16"/>'},
{id:'wordtopdf',name:'Word to PDF',desc:'Convert a Word document into a PDF',icon:'<path d="M6 2h9l5 5v15H6z"/><path d="M15 2v5h5"/><path d="M9 13h7M9 17h7"/><path d="M12 8v3" opacity="0"/>'},
{id:'pdftoword',name:'PDF to Word',desc:'Convert a PDF into an editable Word file',icon:'<path d="M6 2h9l5 5v15H6z"/><path d="M15 2v5h5"/><path d="M9 13h7M9 17h7"/><path d="M9 13l-2 3M9 13l2 3" opacity="0"/>'},
{id:'unlockpdf',name:'Unlock PDF',desc:'Remove the password from a PDF you own',icon:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/><path d="M12 15.5v2"/>'},
{id:'lockpdf',name:'Lock PDF',desc:'Password-protect a PDF in your browser',icon:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><circle cx="12" cy="15.5" r="1"/>'},
{id:'revimage',name:'Reverse Image Search',desc:'Image details + hash + Lens / TinEye / Bing links',icon:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>'},
{id:'alexarank',name:'Alexa Rank Checker',desc:'Tranco rank (Alexa retired in 2022)',icon:'<path d="M4 19V10M10 19V5M16 19v-8M22 19H2"/>'},
{id:'traffic',name:'Website Traffic Checker',desc:'Tranco rank + recent history',icon:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>'},
{id:'domainage',name:'Domain Age Checker',desc:'Registration date + age + expiry + registrar',icon:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'},
{id:'seoscore',name:'SEO Score Checker',desc:'On-page SEO score /100 + checklist',icon:'<path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 5-7"/>'},
{id:'shortener',name:'URL Shortener',desc:'Short is.gd link in one click',icon:'<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>'},
{id:'kwresearch',name:'Keyword Research Tool',desc:'Related keyword ideas from real sources',icon:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>'},
{id:'indexcheck',name:'Index Checker',desc:'Found / not found in Common Crawl + record count',icon:'<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>'},
{id:'redirect',name:'Redirect Checker',desc:'Full redirect chain, hop by hop',icon:'<path d="M7 4v13M7 17l-3-3M7 17l3-3"/><path d="M17 20V7M17 7l-3 3M17 7l3 3"/>'},
{id:'serverstatus',name:'Server Status Checker',desc:'Up/down verdict + HTTP status + response time',icon:'<rect x="3" y="4" width="18" height="7" rx="1.5"/><rect x="3" y="13" width="18" height="7" rx="1.5"/><path d="M7 7.5h.01M7 16.5h.01"/>'},
{id:'geoip',name:'GEO IP Locator',desc:'Country, city, ISP, timezone + map link',icon:'<path d="M12 21s-7-5.5-7-11a7 7 0 1 1 14 0c0 5.5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>'},
{id:'dnscheck',name:'DNS Checker',desc:'Live A / MX / TXT / NS / CNAME records',icon:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14 0 18M12 3c-3 3.5-3 14 0 18"/>'},
{id:'pagespeed',name:'Page Speed Test',desc:'Real PageSpeed score + Core Web Vitals + top fixes',icon:'<path d="M5 19a9 9 0 1 1 14 0"/><path d="M12 15l3.5-5.5"/><circle cx="12" cy="12" r="1.5"/>'},
{id:'keyworddensity',name:'Keyword Density Checker',desc:'Keyword density % + top keywords table',icon:'<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>'},
{id:'htmlviewer',name:'HTML Viewer',desc:'Render HTML live in a sandboxed preview',icon:'<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>'},
{id:'twittercard',name:'Twitter Card Generator',desc:'Build Twitter Card tags with a live preview',icon:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>'},
{id:'ogchecker',name:'Open Graph Checker',desc:'Check OG tags and preview the social share card',icon:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-4.5-4.5L6 21"/>'},
{id:'sitemapgen',name:'XML Sitemap Generator',desc:'Build a valid sitemap.xml from your URLs',icon:'<circle cx="12" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M12 7v3M12 10l-5 6M12 10l5 6"/>'},
{id:'robotstxt',name:'Robots.txt Generator',desc:'Build allow/disallow rules and download robots.txt',icon:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 13h6M9 17h6"/>'},
{id:'metaanalyzer',name:'Meta Tags Analyzer',desc:'Check title, description, OG and canonical tags',icon:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>'},
{id:'metagen',name:'Meta Tag Generator',desc:'Build SEO, Open Graph and Twitter Card tags',icon:'<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0l-8.2-8.2V4h8.4l8.2 8.2a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>'},
{id:'jsonviewer',name:'JSON Viewer',desc:'Validate, pretty-print and explore JSON as a tree',icon:'<path d="M9 4H7a3 3 0 0 0-3 3v2a3 3 0 0 1 0 6v2a3 3 0 0 0 3 3h2M15 4h2a3 3 0 0 1 3 3v2a3 3 0 0 0 0 6v2a3 3 0 0 1-3 3h-2"/>'},
{id:'hourscalc',name:'Hours Calculator',desc:'Add durations or find hours between two times',icon:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'},
{id:'agecalc',name:'Age Calculator',desc:'Exact age in years, months and days + next birthday',icon:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'},
{id:'pdftozip',name:'PDF to ZIP',desc:'Pack one or many PDFs into a single ZIP',icon:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 8v8M8 12h8"/>'},
{id:'pdftojpg',name:'PDF to JPG',desc:'Convert PDF pages to JPG images at 72–300 DPI',icon:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 16l5-5 4 4 3-3 6 6"/>'},
{id:'pdf2mb',name:'Compress PDF to 2MB',desc:'Shrink a PDF down to 2MB for uploads and forms',icon:'<path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/>'},
{id:'pdf1mb',name:'Compress PDF to 1MB',desc:'Shrink a PDF down to 1MB for uploads and forms',icon:'<path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/>'},
{id:'pdf500',name:'Compress PDF to 500KB',desc:'Shrink a PDF down to 500KB for uploads and forms',icon:'<path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/>'},
{id:'pdf300',name:'Compress PDF to 300KB',desc:'Shrink a PDF down to 300KB for uploads and forms',icon:'<path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/>'},
{id:'pdf200',name:'Compress PDF to 200KB',desc:'Shrink a PDF down to 200KB for uploads and forms',icon:'<path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/>'},
{id:'pdf150',name:'Compress PDF to 150KB',desc:'Shrink a PDF down to 150KB for uploads and forms',icon:'<path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/>'},
{id:'pdf100',name:'Compress PDF to 100KB',desc:'Shrink a PDF down to 100KB for uploads and forms',icon:'<path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/>'},
{id:'pdf50',name:'Compress PDF to 50KB',desc:'Shrink a PDF down to 50KB for uploads and forms',icon:'<path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/>'},
{id:'pdfcompress',name:'Compress PDF',desc:'Reduce PDF file size with quality and resolution control',icon:'<path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/>'},
{id:'split',name:'Split PDF',desc:'Split a PDF into ranges or one file per page',icon:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.5 15.5M20 20 8.5 8.5"/>'},
{id:'rotate',name:'Rotate PDF',desc:'Rotate PDF pages 90°, 180° or 270° — all or selected',icon:'<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v6h-6"/>'},
{id:'imgconv',name:'Image Converter',desc:'Convert JPG, PNG & WebP in bulk — with ZIP download',icon:'<path d="M7 8l-4 4 4 4M17 8l4 4-4 4M14 4l-4 16"/>'},
{id:'svgconv',name:'SVG Converter',desc:'SVG to PNG/JPG — and images back to SVG',icon:'<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>'},
{id:'c1mb',name:'Compress Image to 1MB',desc:'Shrink any image to under 1 MB — quality + sendable',icon:'<path d="M4 17V7l5 5 3-3 4 4"/><path d="M4 21h16"/>'},
{id:'cjpg',name:'Compress JPG',desc:'Batch JPG compressor — quality slider & target size',icon:'<path d="M4 17V7l5 5 3-3 4 4"/><path d="M4 21h16"/>'},
{id:'c200kb',name:'Compress JPEG to 200KB',desc:'Shrink JPEG photos to under 200 KB — quality headroom',icon:'<path d="M4 17V7l5 5 3-3 4 4"/><path d="M4 21h16"/>'},
{id:'c100kb',name:'Compress JPEG to 100KB',desc:'Shrink JPEG photos to under 100 KB — for job forms',icon:'<path d="M4 17V7l5 5 3-3 4 4"/><path d="M4 21h16"/>'},
{id:'c20kb',name:'Compress Image to 20KB',desc:'Shrink any image to under 20 KB — for the strictest limits',icon:'<path d="M4 17V7l5 5 3-3 4 4"/><path d="M4 21h16"/>'},
{id:'c50kb',name:'Compress Image to 50KB',desc:'Shrink any image to under 50 KB — for forms & uploads',icon:'<path d="M4 17V7l5 5 3-3 4 4"/><path d="M4 21h16"/>'},
{id:'videotogif',name:'Video to GIF Converter',desc:'Turn video clips into real animated GIFs — start, end & FPS',icon:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 2.5L10 14z"/>'},
{id:'favicon',name:'Favicon Generator',desc:'Turn any image into a favicon.ico — 16, 32 & 48 px',icon:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 12h8M12 8v8"/>'},
{id:'textimage',name:'Text to Image',desc:'Turn words into a PNG image — quotes, posts & covers',icon:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M3 17l5-4 4 3 3-2 6 4"/>'},
{id:'speech',name:'Speech to Text',desc:'Speak and see your words typed live — free voice typing',icon:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/>'},
{id:'editor',name:'Online Text Editor',desc:'Free notepad with word count, TXT & Word download',icon:'<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1z"/>'},
{id:'summary',name:'Text Summarizer',desc:'Shorten long articles & essays into key sentences',icon:'<path d="M4 6h16M4 10h16M4 14h10M4 18h7"/>'},
{id:'citation',name:'Citation Generator',desc:'APA, MLA & Chicago citations for books, sites & journals',icon:'<path d="M6 2h9l5 5v15H6z"/><path d="M15 2v5h5M9 13h7M9 17h7"/>'},
{id:'invisible',name:'Invisible Character',desc:'Copy blank text & invisible characters in one click',icon:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 12h.01M12 12h.01M16 12h.01"/>'},
{id:'smalltext',name:'Small Text Generator',desc:'Small caps, superscript & tiny text for bios and captions',icon:'<path d="M3 19L7 7l4 12M4.6 15h4.8"/><circle cx="17" cy="16.5" r="2.6"/>'},
{id:'bintotext',name:'Binary to Text Converter',desc:'Decode 8-bit binary code back into plain text',icon:'<path d="M4 7h10M4 12h16M4 17h7"/><path d="M17 15l4 3-4 3"/>'},
{id:'bin',name:'Text to Binary Converter',desc:'Turn text into 8-bit binary code — and decode it back',icon:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h2M7 13h2M7 17h2M13 9h4M13 13h4M13 17h4"/>'},
{id:'case',name:'Case Converter',desc:'UPPERCASE, lowercase, Title Case & Sentence case in one click',icon:'<path d="M4 19L8.5 5l4.5 14M5.6 15h5.8"/><path d="M15.5 19v-8M15.5 11h4.5M20 19v-8"/>'},
{id:'compressor',name:'Bulk Image Compressor',desc:'Shrink JPG, PNG & WebP in bulk',icon:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M3 17l5-4 4 3 3-2 6 4"/><path d="M17 3l4 4M21 3l-4 4"/>'},
{id:'pdf',name:'PDF Merger & Converter',desc:'Merge, reorder, images & text to PDF',icon:'<path d="M6 2h9l5 5v15H6z"/><path d="M15 2v5h5"/><path d="M9 13h7M9 17h7"/>'},
{id:'thumbnail',name:'YouTube HD Thumbnail & Tags',desc:'Design thumbnails, titles & SEO tags',icon:'<rect x="2.5" y="8" width="13" height="11" rx="2.5"/><path d="M15.5 8V6A2.5 2.5 0 0 1 18 3.5h1A2.5 2.5 0 0 1 21.5 6v7A2.5 2.5 0 0 1 19 15.5h-3.5"/>'},
{id:'invoice',name:'Freelance PDF Invoice Maker',desc:'Pro invoices in any currency, PDF export',icon:'<rect x="5" y="2.5" width="14" height="19" rx="2"/><path d="M8.5 7h4.5M8.5 10.5h4.5"/><path d="M15.5 13.2v6.1M17 14.3c-.35-.55-.9-.85-1.5-.85-.8 0-1.45.42-1.45 1.02 0 1.42 2.9.82 2.9 1.93 0 .6-.65 1.02-1.45 1.02-.6 0-1.15-.3-1.5-.85"/>'},
{id:'safezone',name:'Reels & Shorts Safe-Zone',desc:'TikTok, Reels & Shorts UI overlay guides',icon:'<path d="M3.5 4.5h17v11h-17z"/><path d="M3.5 15.5v4h17v-4"/><path d="M7.5 15.5v2M11.5 15.5v2M15.5 15.5v2"/>'},
{id:'qr',name:'Custom QR Code Studio',desc:'URLs, Wi-Fi, contacts — PNG & SVG',icon:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM21 14v.01M14 21v.01M18 18h3v3h-3z"/>'},
{id:'palette',name:'Image Color Palette Picker',desc:'Dominant colors, HEX / RGB / HSL',icon:'<circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1.3"/><circle cx="12" cy="7.5" r="1.3"/><circle cx="15.5" cy="10.5" r="1.3"/><path d="M12 21c4 0 1.5-3 3.5-3.5"/>'},
{id:'counter',name:'Word & Script Counter',desc:'Words, reading & voiceover timing',icon:'<path d="M5 3h14v18H5z"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>'},
];
const TOOL_SLUGS={wordcombiner:'/word-combiner/',pdftoexcel:'/pdf-to-excel/',epubconv:'/epub-converter/',financecalc:'/finance-calculator/',percentcalc:'/percentage-calculator/',upsidetext:'/upside-down-text-generator/',comparetexts:'/compare-texts/',roman:'/roman-numeral-converter/',numbase:'/number-base-converter/',agent:'/ai-agent-builder/',compressor:'/compress-images/',pdf:'/merge-pdf/',thumbnail:'/youtube-thumbnail-maker/',invoice:'/invoice-generator/',safezone:'/reels-safe-zone-checker/',qr:'/qr-code-generator/',palette:'/color-palette-generator/',counter:'/word-counter/',currency:'/currency-converter/',case:'/uppercase-to-lowercase/',bin:'/text-to-binary/',bintotext:'/binary-to-text/',smalltext:'/small-text-generator/',invisible:'/invisible-character/',citation:'/citation-generator/',summary:'/text-summarizer/',editor:'/online-text-editor/',speech:'/speech-to-text/',textimage:'/text-to-image/',favicon:'/favicon-generator/',videotogif:'/video-to-gif-converter/',c50kb:'/compress-image-to-50kb/',c20kb:'/compress-image-to-20kb/',c100kb:'/compress-jpeg-to-100kb/',c200kb:'/compress-jpeg-to-200kb/',cjpg:'/compress-jpg/',c1mb:'/compress-image-to-1mb/',svgconv:'/svg-converter/',imgconv:'/image-converter/',rotate:'/rotate-pdf/',split:'/split-pdf/',pdfcompress:'/compress-pdf/',pdf50:'/compress-pdf-to-50kb/',pdf100:'/compress-pdf-to-100kb/',pdf150:'/compress-pdf-to-150kb/',pdf200:'/compress-pdf-to-200kb/',pdf300:'/compress-pdf-to-300kb/',pdf500:'/compress-pdf-to-500kb/',pdf1mb:'/compress-pdf-to-1mb/',pdf2mb:'/compress-pdf-to-2mb/',pdftojpg:'/pdf-to-jpg/',pdftozip:'/pdf-to-zip/',agecalc:'/age-calculator/',hourscalc:'/hours-calculator/',jsonviewer:'/json-viewer/',metagen:'/meta-tag-generator/',metaanalyzer:'/meta-tags-analyzer/',robotstxt:'/robots-txt-generator/',sitemapgen:'/xml-sitemap-generator/',ogchecker:'/open-graph-checker/',twittercard:'/twitter-card-generator/',htmlviewer:'/html-viewer/',keyworddensity:'/keyword-density-checker/',pagespeed:'/page-speed-test/',dnscheck:'/dns-checker/',geoip:'/geo-ip-locator/',serverstatus:'/server-status-checker/',redirect:'/redirect-checker/',indexcheck:'/index-checker/',kwresearch:'/keyword-research/',shortener:'/url-shortener/',seoscore:'/seo-score-checker/',domainage:'/domain-age-checker/',traffic:'/website-traffic-checker/',alexarank:'/alexa-rank-checker/',revimage:'/reverse-image-search/',lockpdf:'/lock-pdf/',unlockpdf:'/unlock-pdf/',pdftoword:'/pdf-to-word/',wordtopdf:'/word-to-pdf/',exceltopdf:'/excel-to-pdf/',ppttopdf:'/powerpoint-to-pdf/',backlink:'/backlink-checker/',domainauth:'/domain-authority-checker/',pageauth:'/page-authority-checker/',spamscore:'/spam-score-checker/',kwposition:'/keyword-position-checker/',kwdifficulty:'/keyword-difficulty-checker/',faceshape:'/face-shape-detector/',aiimagedetector:'/ai-image-detector/',plagiarism:'/plagiarism-checker/',rewriter:'/article-rewriter/',grammar:'/grammar-checker/',paraphrasing:'/paraphrasing-tool/',aiwriter:'/ai-writer/',humanizer:'/ai-humanizer/',aidetector:'/ai-content-detector/',imagetotext:'/image-to-text/',ocr:'/ocr/',imagetranslator:'/image-translator/',jpgtoword:'/jpg-to-word/',pingtool:'/ping-tool/',pagesnooper:'/website-page-snooper/',oggenerator:'/open-graph-generator/',mobilefriendly:'/mobile-friendly-test/',ptclspeed:'/ptcl-speed-test/',googlecache:'/google-cache-checker/',mybrowser:'/what-is-my-browser/',isitdown:'/is-it-down/',hostingchecker:'/domain-hosting-checker/',bulkdomainrating:'/bulk-domain-rating-checker/',indexpages:'/index-pages-checker/',longtailkw:'/long-tail-keyword-tool/',};
const CATS=[
{id:'ai',name:'AI Tools',tag:'Build a custom AI agent for your business — no coding, no API key.',tools:['agent']},
{id:'images',name:'Images Editing Tools',tag:'Compress images and pull color palettes — free, in your browser.',tools:['compressor','palette','favicon','videotogif','c50kb','c20kb','c100kb','c200kb','cjpg','c1mb','svgconv','imgconv','revimage','faceshape','aiimagedetector']},
{id:'pdf',name:'Online PDF Tools',tag:'Merge PDFs and create professional invoices that get paid.',tools:['pdf','invoice','rotate','split','pdfcompress','pdf50','pdf100','pdf150','pdf200','pdf300','pdf500','pdf1mb','pdf2mb','pdftojpg','pdftozip','lockpdf','unlockpdf','pdftoword','wordtopdf','exceltopdf','ppttopdf','jpgtoword','epubconv','pdftoexcel']},
{id:'creator',name:'Creator Tools',tag:'Thumbnails, safe zones and QR codes for YouTube and social.',tools:['thumbnail','safezone','qr']},
{id:'text',name:'Text Tools',tag:'Count words and time your voiceover like a pro.',tools:['counter']},
{id:'text-analysis',name:'Text Analysis Tools',tag:'Convert, encode and format text — free tools that run in your browser.',tools:['case','bin','bintotext','smalltext','invisible','citation','summary','editor','speech','textimage','plagiarism','rewriter','grammar','paraphrasing','aiwriter','humanizer','aidetector','imagetotext','ocr','imagetranslator','comparetexts','upsidetext','wordcombiner']},
{id:'finance',name:'Finance Tools',tag:'Live exchange rates for freelancers, travelers and online sellers.',tools:['currency','financecalc']},
{id:'calculators',name:'Online Calculators',tag:'Age and time calculators — free, instant, in your browser.',tools:['agecalc','hourscalc','roman','percentcalc']},
{id:'development',name:'Development Tools',tag:'Inspect JSON and preview HTML — tools for developers.',tools:['jsonviewer','htmlviewer','numbase']},
{id:'meta',name:'Meta Tags Tools',tag:'Meta tags, robots.txt, sitemaps and social previews for your website.',tools:['metagen','metaanalyzer','robotstxt','sitemapgen','ogchecker','twittercard']},
{id:'keywords',name:'Keywords Tools',tag:'Check keyword density and find your top keywords.',tools:['keyworddensity','kwresearch','kwposition','kwdifficulty','longtailkw']},
{id:'websitemgmt',name:'Website Management Tools',tag:'Check speed, DNS, links and SEO health for any website.',tools:['pagespeed','dnscheck','shortener','seoscore','pingtool','pagesnooper','oggenerator','mobilefriendly','ptclspeed','googlecache','mybrowser','isitdown']},
{id:'websitetracking',name:'Website Tracking Tools',tag:'Check server status, redirects, index and traffic rank.',tools:['serverstatus','redirect','indexcheck','geoip','alexarank','pageauth']},
{id:'domains',name:'Domains Tools',tag:'Find domain age and traffic rank for any domain.',tools:['domainage','traffic','domainauth','spamscore','hostingchecker','bulkdomainrating','indexpages']},
{id:'backlink',name:'BackLink Tools',tag:'Check backlinks to any domain from public indexes.',tools:['backlink']}
];
const grid=$('#toolGrid');
const BY_ID={};TOOLS.forEach(t=>{BY_ID[t.id]=t;});
BY_ID.currency={id:'currency',name:'Universal Currency Converter',desc:'Convert between 150+ world currencies with live rates — built for invoices, quotes and client payments.',icon:'<path d="M4 9h13l-3-3M20 15H7l3 3"/><path d="M12 3v.01M12 21v.01"/>'};
BY_ID.agent={id:'agent',name:'AI Agent Builder',desc:'Describe your business, get a ready-to-deploy AI agent',icon:'<path d="M12 3l2.1 4.6 4.9.6-3.6 3.4.9 4.9L12 14.1 7.7 16.5l.9-4.9L5 8.2l4.9-.6z"/>'};
const SLUGS=Object.assign({},TOOL_SLUGS,{agent:'/ai-agent-builder/'});
const TOOL_META={longtailkw:{t:'Long Tail Keyword Tool — Find 3+ Word Keyword Ideas',d:'Best long tail keyword research tool: enter a seed keyword free and get longer, more specific ideas from real suggestion data, filtered to 3+ words.'},indexpages:{t:'Index Pages Checker Online Free — Count Indexed Pages',d:'Free index pages checker: count how many of a domain’s pages appear in public indexes — a Common Crawl sample plus a search-result estimate.'},
bulkdomainrating:{t:'Bulk Domain Rating Checker Online Free — Rate 10 Domains',d:'Free bulk domain rating checker: paste up to 10 domains and rate each with the same formula — domain age, Tranco rank, HTTPS and index presence.'},
hostingchecker:{t:'Domain Hosting Checker — Find Who Hosts a Site',d:'Free domain hosting checker: find out who hosts any website — its IP address, hosting provider, server location and nameservers.'},
isitdown:{t:'Site Down or Is It Just Me? — Free Is It Down Checker',d:'Site down or is it just me? Free is-it-down checker with the real HTTP status and response time as proof.'},
mybrowser:{t:'What Is My Browser on My Computer — Free Check',d:'What is my browser on my computer? See your browser name, version, user agent, platform and IP free — read live, no sign-up.'},googlecache:{t:'Google Cache Checker Online Free — Archived Page Copies',d:'Google Cache shut down in 2024, so this free checker looks for the latest Wayback Machine archive of any page instead — with the snapshot date.'},
ptclspeed:{t:'PTCL Speed Test Online Free — Check Your Internet Speed',d:'Free PTCL speed test: measure your download speed, upload speed and latency in your browser, using Cloudflare\'s public speed-test endpoints.'},
mobilefriendly:{t:'Mobile Friendly Test — Check If Your Website Is Mobile Friendly',d:'Free mobile friendly test: check any website for phones — viewport, responsive layout, readable text and tap targets. Belvoria check, not Google\'s test.'},
oggenerator:{t:'Open Graph Generator Online Free — Create OG Meta Tags',d:'Free Open Graph generator: fill in title, description, image and URL to get a complete copyable block of OG meta tags, with a live preview.'},
pagesnooper:{t:'Website Page Snooper Online Free — Inspect Any Web Page',d:'Free website page snooper: inspect any public web page — status, redirects, headers, title, meta description, headings, links and word count.'},
pingtool:{t:'Ping Tools Online Free — Check Website Latency',d:'Ping tools: check a website’s latency free with real HTTP round-trip measurements. Browsers cannot send ICMP ping — this is HTTP latency.'},
jpgtoword:{t:'How to Convert JPG to Word Online — Free',d:'How to convert JPG to Word online: upload a JPG or PNG, OCR reads the text and you download a real editable .docx free. Layout is not preserved.'},
imagetranslator:{t:'Image Translator Online Free — Translate Text in Photos',d:'Local LLM image translator browser: this tool is not a local LLM — it OCRs the photo in your browser and translates with MyMemory online. Free.'},
ocr:{t:'OCR Online Free — Extract Text From Images Instantly',d:'Online free OCR text recognition — ocr pdf document online: extract text from a PDF document in seconds. Up to 5 files at once, no sign-up, no upload.'},
imagetotext:{t:'Image to Text Copy and Paste — Free OCR Online',d:'Image to text copy and paste: OCR any image in your browser, then copy the text or download it — free, no sign-up, nothing uploaded.'},
aidetector:{t:'AI Content Detector Online Free — Check If Text Is AI',d:'AI detector for teachers: check student work for AI-generation likelihood free — in-browser heuristics, no sign-up. No detector can prove AI writing.'},
humanizer:{t:'AI Humanizer Online Free — Make AI Text Sound Human',d:'Free AI humanizer: make stiff, AI-sounding text read more naturally with rule-based editing — contractions, plain words, varied sentences. No sign-up.'},
aiwriter:{t:'AI Writer Online Free — Generate Text From a Topic',d:'How to use AI to write a job application: type your job details as the topic and generate a draft free — then edit before sending.'},
paraphrasing:{t:'Free Paraphrasing Tool Online — Rephrase Sentences Instantly',d:'Free paraphrasing tool: rephrase sentences and paragraphs online with synonyms and new sentence structure. No sign-up, no upload — rule-based, not AI.'},
grammar:{t:'Free Grammar Checker Online — Fix Grammar, Spelling & Punctuation',d:'Check grammar online free: paste up to 10,000 characters and get one-click fixes for grammar, spelling and punctuation. US/UK English, no sign-up, instant results.'},
rewriter:{t:'Article Rewriter Online Free — Rewrite Text With Synonyms',d:'Free article rewriter: rewrite pasted text with synonym substitution in your browser. A simple, rule-based rewriter — not AI rewriting.'},
plagiarism:{t:'Plagiarism Checker Online Free — Check for Copied Content',d:'Free plagiarism checker: paste your text and check it for copied content — distinctive phrases are searched on the public web.'},
aiimagedetector:{t:'AI Image Detector Online Free — Check If an Image Is AI',d:'AI detector images: check if an image is AI-generated free — real metadata, EXIF, in-browser error-level analysis and AI tells. No upload.'},
faceshape:{t:'Face Shape Detector — Find Your Face Shape Online',d:'Free face shape detector: upload a photo and the tool measures your face with the browser’s built-in face detection when available.'},
kwdifficulty:{t:'Keyword Difficulty Checker — Free Score for Any Keyword',d:'How to check keyword difficulty: get an estimated 0–100 difficulty score for any keyword free, from public result and suggestion counts. No sign-up.'},
kwposition:{t:'Google Keyword Position Checker Tool — Free, Top 10',d:'Google keyword position checker tool — free: check where any domain ranks for a keyword in the top 10 public search results. No sign-up, no download.'},
spamscore:{t:'Free Spam Score Checker — Check Any Website URL',d:'Free spam score checker: paste any website URL to check spam signals and domain risk in seconds. Belvoria estimate, not Moz. No sign-up.'},
pageauth:{t:'Page Authority Checker Online Free — Estimate Any Page',d:'Free page authority checker: an estimated 0–100 score for a single URL, from public signals (HTTPS, Tranco rank, index presence, title, meta).'},
domainauth:{t:'Domain Authority Checker Tool — Estimate Any Domain',d:'Free domain authority checker tool: an estimated 0–100 score from public signals (domain age, HTTPS, Tranco rank, index presence).'},
backlink:{t:'Free Backlink Checker — Check Backlinks of Any Website',d:'Free backlink checker online: check backlinks of any website with a public-index sample of linking pages. No sign-up — a sample check, not a full backlink database.'},
ppttopdf:{t:'How to Save PDF from PowerPoint — Free Converter',d:'How to save PDF from PowerPoint: turn a .pptx into a real PDF free, one page per slide, in your browser — or use PowerPoint’s own Save as PDF.'},
exceltopdf:{t:'Excel to PDF Converter Online Free — Convert XLSX to PDF',d:'Free Excel to PDF converter: turn .xlsx, .xls or .csv into a PDF table. Also explains how to insert a PDF into Excel — the reverse of this tool.'},
wordtopdf:{t:'Word to PDF Converter Online Free — Convert DOCX to PDF',d:'Word to PDF converter online free: turn a .docx into a real PDF in your browser. Text preserved; formatting simplified. No sign-up.'},
pdftoword:{t:'How to Open a PDF in Word — Free PDF to Word',d:'How to open a PDF in Word: convert a PDF into a real editable .docx in your browser free, then open it in Word. Layout and tables are not preserved.'},
unlockpdf:{t:'Unlock PDF — Remove a PDF Password You Own',d:'Unlock file PDF free: remove the password from a PDF you own in your browser. The file never leaves your computer. No sign-up.'},
lockpdf:{t:'How to Lock a PDF from Editing — Free, Online',d:'How to lock a PDF from editing: set a password on any PDF in your browser free. The file never leaves your computer; the lock deters editing.'},
revimage:{t:'How to Reverse Image Search on Google — Free',d:'Reverse image search free: upload a photo and open it in Google Lens, TinEye or Bing in one click to find where it appears online. No sign-up.'},
alexarank:{t:'Alexa Rank Checker (Tranco) — Check a Site\'s Rank',d:'Alexa Rank was retired by Amazon in 2022. This page shows the Tranco rank instead — the free public successor to Alexa\'s ranking. No sign-up.'},
traffic:{t:'Website Traffic Checker — Free, Check Any Site\'s Rank',d:'Check the traffic of a website by rank: enter any domain and see its Tranco rank in the top 1M, with history. Rank only — never invented visitor numbers.'},
domainage:{t:'Domain Name Age Checker — Free, When Was It Registered?',d:'Free domain name age checker: find when any domain was registered, how old it is, when it expires and who registered it — from public RDAP data.'},
seoscore:{t:'SEO Score Checker — Free On-Page SEO Score /100',d:'Free SEO score checker: paste a URL or HTML and get an on-page SEO score out of 100 — title, meta, headings, alt text and links. Score your page now.'},
shortener:{t:'Shortened URL Free — Shorten Any Link Instantly',d:'Best URL shorteners: shortened URL free — turn a long link into a short is.gd link in one click, free, no sign-up, links never expire.'},
kwresearch:{t:'Keyword Research Tool — Free Keyword Ideas Instantly',d:'Keyword research checklist: the steps to research keywords free — pick a seed, get real ideas from Datamuse and Google autocomplete, then filter.'},
indexcheck:{t:'Index Checker Online Free — Common Crawl Index Check',d:'Free index checker: see whether a page appears in the Common Crawl web index, with the crawl name and record count. No sign-up.'},
redirect:{t:'Redirect Checker — Free, See Every 301 & 302 Hop',d:'Free redirect checker: paste any URL and trace every 301 and 302 hop to the final destination. One URL at a time, no sign-up.'},
serverstatus:{t:'Server Status Checker — Free, Is a Website Up or Down?',d:'Free server status checker: find out if a website is up or down, with its HTTP status, response time and server details. Check any site now.'},
geoip:{t:'Geo Location IP Address — Free IP Locator',d:'Geo location IP address lookup free: find the country, city, ISP and timezone of any IP address or domain — or locate your own IP. No sign-up.'},
dnscheck:{t:'DNS Propagation Checker — Free, Check Any Domain',d:'Free DNS propagation checker — a DNS checker propagation tool to check TXT DNS records, A, MX, NS and CNAME, live from Google public DNS.'},
pagespeed:{t:'Page Speed Test — Free Google PageSpeed Score Check',d:'Free page speed test: run Google PageSpeed Insights on any URL and see the mobile score, Core Web Vitals and top fixes. No sign-up.'},
keyworddensity:{t:'Keyword Density Checker Online Free — Measure Density %',d:'Free keyword density checker: paste text and a keyword to get the density percentage, verdict, word count and a top-keywords table — in seconds.'},
htmlviewer:{t:'HTML Viewer Online Free — Preview HTML Code Live',d:'HTML thumbnail viewer in File Explorer: this tool does not add thumbnails to File Explorer — it previews your HTML live in the browser instead. Free.'},
twittercard:{t:'Twitter Card Generator Online Free — X Card Meta Tags',d:'Free Twitter Card generator: build twitter:card meta tags for X with a live preview.'},
ogchecker:{t:'Open Graph Image Checker — Free Preview & OG Tags',d:'Open graph image checker: paste a page’s HTML or a URL to see the og:image, title and description, with a live social preview card. Free, no sign-up.'},
sitemapgen:{t:'Free XML Sitemap Generator — Build a Sitemap.xml',d:'Paste your URLs into this free xml sitemap generator and get a valid sitemap.xml with lastmod, changefreq and priority, ready for Google Search Console.'},
robotstxt:{t:'Robots.txt Generator Online Free — Build a Robots.txt File',d:'Free robots txt generator: build a robots.txt file with allow/disallow rules for any crawler, add your sitemap, and download the file.'},
metaanalyzer:{t:'Meta Tag Analyzer Online Free — Check Title & OG Tags',d:'Meta tag analyzer: paste a page’s HTML or a URL and see every meta tag found, with a checklist for title, description, Open Graph and canonical. Free.'},
metagen:{t:'Meta Tags Generator Online Free — SEO & Open Graph Tags',d:'Free meta tags generator: build SEO meta tags, Open Graph tags and Twitter Card tags for any page, ready to paste into your page head.'},
jsonviewer:{t:'How to View a JSON File — Free JSON Viewer Online',d:'How to view a JSON file: paste JSON to validate it, pretty-print it with a collapsible tree, or minify it to one line. Free, instant, no upload.'},hourscalc:{t:'Calculate Hours Online Free — Add Time & Durations',d:'Calculate hours free: add time durations like 2:30 + 1:45, or find the hours between two times — including overnight shifts. Hours, minutes, decimals.'},
agecalc:{t:'Age Calculator Between Two Dates — Free, Exact Age',d:'Age calculator between two dates: pick any two dates and get the exact age in years, months and days, plus total days lived. Free.'},
pdftozip:{t:'PDF to ZIP Online Free — Pack PDFs into a ZIP File',d:'How to convert PDF to ZIP: drop one or many PDFs and download a single ZIP file free, in your browser. No upload, no sign-up.'},
pdftojpg:{t:'Change PDF File to JPG Online — Free Converter',d:'Change PDF file to JPG online: turn every PDF page into a JPG image free — pick 72, 150 or 300 DPI. No upload, no sign-up, no watermark.'},
pdf2mb:{t:'Compress PDF to 2MB Online Free — Shrink PDF to 2MB',d:'Compress PDF to 2MB free online: shrink a PDF down to 2MB in your browser. Real size shown — if the target cannot be reached, we say so.'},
pdf1mb:{t:'Compress PDF to 1MB Online Free — Shrink PDF to 1MB',d:'Free PDF compressor: shrink a PDF down to 1MB in your browser. Real size shown after compression — if the target cannot be reached, we say so.'},
pdf500:{t:'Compress PDF to 500KB Online Free — Shrink PDF to 500KB',d:'Compress PDF to 500KB free online: shrink a PDF down to 500KB in your browser. Real size shown — if the target cannot be reached, we say so.'},
pdf300:{t:'Compress PDF to 300KB Online Free — Shrink PDF to 300KB',d:'Compress PDF to 300KB free online — shrink your PDF to exactly 300KB in your browser. Real size shown; if the target cannot be reached, we say so.'},
pdf200:{t:'Compress PDF to 200KB Online Free — Shrink PDF to 200KB',d:'Free PDF compressor: shrink a PDF down to 200KB in your browser. Real size shown after compression — if the target cannot be reached, we say so.'},
pdf150:{t:'Compress PDF to 150KB Online Free — Shrink PDF to 150KB',d:'Free PDF compressor: shrink a PDF down to 150KB in your browser. Real size shown after compression — if the target cannot be reached, we say so.'},
pdf100:{t:'Compress PDF to 100KB Online Free — Shrink PDF to 100KB',d:'Free PDF compressor: shrink a PDF down to 100KB in your browser. Real size shown after compression — if the target cannot be reached, we say so.'},
pdf50:{t:'Compress PDF to 50KB Online Free — Shrink PDF to 50KB',d:'Compress PDF to 50KB free online: shrink a PDF down to 50KB in your browser. Real size shown — if the target cannot be reached, we say so.'},
pdfcompress:{t:'Compress PDF File Online Free — Reduce File Size',d:'Compress PDF file free: reduce PDF file size in your browser — pick quality and resolution, see the real before/after size. No upload, no sign-up.'},
split:{t:'Split PDF Online Free — Split a PDF into Pages or Ranges',d:'Free tool to split a page in pdf: split page of pdf by page ranges or one file per page. Online pdf split in your browser — no upload, no sign-up.'},
rotate:{t:'Rotate a PDF Document Free — Fix Sideways Pages',d:'Free pdf rotate and save tool: rotate a pdf document by 90, 180 or 270 degrees in your browser, then download the fixed PDF. No upload, no sign-up.'},
imgconv:{t:'Convert Image JPEG to JPG — Free Online Converter',d:'Convert image JPEG to JPG free: turn a JPEG photo into a .jpg file online — JPEG and JPG are the same format, only the extension changes. No upload.'},
svgconv:{t:'SVG Converter — Free SVG to PNG, JPG & Image to SVG',d:'Convert AVIF to SVG: turn an AVIF photo into a PNG or JPG first, then wrap it in an SVG file here — free, no sign-up. Also SVG to PNG/JPG up to 4096 px.'},
c1mb:{t:'Compress Image to 1MB — Free, Instant & No Upload',d:'Shrink any image to under 1 MB free — JPG, PNG and WebP, with quality to spare. No sign-up, no watermark, files never leave your browser.'},
cjpg:{t:'How to Compress a JPG File — Free JPG Compressor',d:'Learn how to compress a jpg file with this free compress jpg file tool — quality slider, target size and batch ZIP download. No sign-up, no watermark.'},
c200kb:{t:'Compress JPEG to 200KB — Free, Instant & No Upload',d:'Compress image to 200KB: shrink JPEG photos to under 200 KB free — more room, better quality than 100 KB. No sign-up, no watermark.'},
c100kb:{t:'Compress JPEG to 100KB — Free, Instant & No Upload',d:'Compress image to 100KB: shrink JPEG photos to under 100 KB free — the classic size for job forms and photo uploads. No sign-up, no watermark.'},
c20kb:{t:'Compress Image to 20KB — Free, Instant & No Upload',d:'Compress image to 20KB free: shrink JPG, PNG and WebP images to under 20 KB — the strictest upload limit. No sign-up, no watermark.'},
c50kb:{t:'Compress Image to 50KB — Free, Instant & No Upload',d:'Compress image to 50KB free: shrink JPG, PNG and WebP images to under 50 KB — the exact size for forms and portals. No sign-up, no watermark.'},
videotogif:{t:'Video to GIF Converter — Animated GIFs Free Online',d:'Video to GIF converter freeware: no download needed — this free online tool turns a short video into a GIF in your browser. No sign-up.'},
favicon:{t:'Favicon Generator Online — Free ICO & PNG Maker',d:'Use this favicon generator online to turn any image into a real .ico (16, 32, 48 px) with PNG downloads. Free, no sign-up, no upload.'},
textimage:{t:'Text to Image — Turn Text into a PNG Image Free',d:'Free text to image tool: turn words into a PNG image with your font, size, colors and background. Download in one click — no sign-up, no watermark.'},
speech:{t:'Speech to Text — Free Voice to Text, Instantly',d:'Turn speech into text free — speak and see your words typed live, then download the transcript as TXT. No sign-up, no upload.'},
editor:{t:'Online Text Editor Free — Notepad with Word Count',d:'Online text editor free: write and edit text with live word count, then download as TXT or Word (.doc) or print. No account, nothing saved online.'},
summary:{t:'Text Summarizer — Summarize Articles & Essays Online Free',d:'Summarize text from image: extract the text from the image first, then paste it here to summarize free — no sign-up, nothing uploaded.'},
citation:{t:'APA Style Citation Generator — Free APA, MLA & Chicago',d:'Free citation generator: create APA 7th, MLA and Chicago citations for books, websites and journals in seconds. Copy in one click, no sign-up.'},
invisible:{t:'Invisible Character — Copy Blank Text Free',d:'Copy an invisible Fortnite character (U+3164 blank text) for a blank Fortnite name, username or bio. Free, instant, one click — no sign-up.'},
smalltext:{t:'Small Letters Text Generator — Tiny Text for Bios',d:'Text small generator — small letters text generator: turn text into small caps, superscript, subscript, circled and fullwidth styles. Free, instant.'},
bintotext:{t:'Binary Converter to Text Online — Free Decoder',d:'Free binary converter to text online: paste 8-bit binary code — spaced or unspaced — and read the plain text instantly. UTF-8, no sign-up, no upload.'},
bin:{t:'Text to Binary Generator — Convert Text to Binary',d:'Free text to binary generator: convert text to binary encoding in one click — 8-bit UTF-8 code, decode it back, no sign-up, in your browser.'},
case:{t:'How to Convert Uppercase to Lowercase — Free',d:'Learn how to convert uppercase to lowercase free: paste text, press lowercase, copy the result. Also UPPERCASE, Title Case & Sentence case — no sign-up.'},
compressor:{t:'Bulk Image Compressor — Shrink JPG, PNG & WebP Free',d:'Free bulk image compressor: compress JPG, PNG & WebP online, or compress an image to 100 KB, 200 KB or 50 KB. No upload, no sign-up, no watermark.'},
pdf:{t:'Merge PDF Online Free — Combine PDFs, Images & Text',d:'Merge PDF files online free without uploading: combine PDFs in your order, convert images to PDF or text to PDF. No sign-up, no watermark, no daily limit.'},
thumbnail:{t:'YouTube Thumbnail Maker & Tags Generator — Free',d:'Free YouTube thumbnail maker (1280×720, no watermark) plus a tags generator with a 500-character counter. Titles, descriptions and tags in one tool.'},
invoice:{t:'Free Invoice Generator — PDF Invoices, 150+ Currencies',d:'Free invoice generator with no sign-up and no watermark: professional PDF, Word and CSV invoices in 150+ currencies, with logo, tax and discount.'},
safezone:{t:'Instagram Reels Safe Zone Checker — TikTok & Shorts, Free',d:'Free safe zone checker for Instagram Reels, TikTok and YouTube Shorts with exact pixel tables and a downloadable 1080×1920 overlay template for CapCut.'},
qr:{t:'Free QR Code Generator — No Sign-Up, Never Expires',d:'QR code generator free no expiration: create static QR codes that never expire — free, no sign-up. Custom colors, PNG & SVG download, never tracked.'},
palette:{t:'Color Palette Generator from Image — Extract Colors Free',d:'Extract a color palette from any image free: dominant colors with % share, HEX/RGB/HSL, WCAG contrast checker and Tailwind export. No upload.'},
counter:{t:'Free Word Counter Online — Reading & Speaking Time',d:'Free online word counter for scripts, essays and articles: words, characters, sentences, reading time, voiceover timing and keyword density.'},
currency:{t:'Currency Converter USD to EUR — Live Rates, Free',d:'Currency converter USD to EUR: convert US dollars to euros with live mid-market rates, free — plus 150+ currencies. No sign-up, instant results.'},
about:{t:'About Belvoria — Free Creator Tools & AI Agent Builder',d:'About Belvoria Creator Suite: a free AI agent builder and nine browser-based creator tools built for freelancers, creators and small businesses.'},
contact:{t:'Contact Belvoria — Free Online Tools Support',d:'Contact the Belvoria team with questions, feedback or tool requests — we reply within 2–3 working days. Find us on YouTube, Reddit, Instagram and TikTok.'},
disclaimer:{t:'Disclaimer — Belvoria Creator Suite',d:'Disclaimer for Belvoria Creator Suite: tool outputs, exchange rates and AI-generated agent configurations are provided for convenience.'},
terms:{t:'Terms & Conditions — Belvoria Creator Suite',d:'Terms and conditions for using the Belvoria Creator Suite free online tools and AI agent builder.'},
privacy:{t:'Privacy Policy — Belvoria Creator Suite',d:'Belvoria privacy policy: the tools run locally in your browser; your files and text are never uploaded to a server.'}
};
const HOME_TITLE=document.title;
const HOME_DESC=(document.querySelector('meta[name="description"]')||{}).content||'';
function setMeta(id){
const m=TOOL_META[id];const md=document.querySelector('meta[name="description"]');
if(m){document.title=m.t;if(md)md.setAttribute('content',m.d);}
else{document.title=HOME_TITLE;if(md)md.setAttribute('content',HOME_DESC);}
}
function openView(id){
$$('.view').forEach(v=>v.classList.toggle('active',v.id==='view-'+id));
const v=document.getElementById('view-'+id);
if(v){v.scrollIntoView({behavior:'smooth',block:'start'});setMeta(id);try{history.replaceState(null,'','#'+id);}catch(e){}}
if(id==='qr')drawQR();
if(id==='currency')fxStart();
}
document.addEventListener('click',e=>{
const card=e.target.closest('[data-open]');if(card){openView(card.dataset.open);return;}
const nav=e.target.closest('[data-nav]');if(nav){
const t=nav.dataset.nav;
if(t==='home'){window.scrollTo({top:0,behavior:'smooth'});}
else if(t==='agent'){$('#agentBuilder').scrollIntoView({behavior:'smooth',block:'center'});}
else{openView(t);}
}
const back=e.target.closest('[data-back]');if(back){window.scrollTo({top:0,behavior:'smooth'});$$('.view').forEach(v=>v.classList.remove('active'));setMeta(null);try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}}
});
/* ================= AGENT BUILDER ================= */
const AG_PLATFORMS={
social:['WhatsApp','Telegram','Facebook','Instagram','Website','TikTok','YouTube','X (Twitter)','LinkedIn','Pinterest','Reddit','Snapchat','Discord'],
freelance:['Fiverr','Upwork','Freelancer.com','PeoplePerHour','Indeed / Job Applications','Client Outreach & Proposals','Invoicing & Finance Assistant','Remote Work Assistant'],
business:['Footwear & Shoes Store','Apparel & Clothing Brand','Jewelry Store','Beauty Parlor & Salon','Wood & Furniture Business','Glass & Mirror Shop','E-commerce & Dropshipping','Real Estate Agency','Healthcare & Clinic','Restaurant & Cafe','Marketing Agency','Custom Business / Niche…']
};
const AG_FOCUS={
support:{label:'Customer Support & Replies',goal:'answer customer questions fast, accurately and in a warm, on-brand tone',tasks:['Answer FAQs fast and accurately, using only the prices, services and policies the owner actually provided','Escalate complaints and sensitive cases to a human with a full summary','Collect the details the owner asked for (for example name and phone) in a natural conversation flow','Send confirmations and follow-up check-ins exactly as the owner described them']},
sales:{label:'Sales & Lead Generation',goal:'turn conversations into qualified leads and paying customers without being pushy',tasks:['Qualify leads with 3–5 smart questions (need, budget, timeline, location)','Recommend the right product or package and handle price objections with value framing','Send payment links, booking links and limited-time offers at the right moment','Follow up with silent leads after 24 hours and 3 days with fresh angles']},
content:{label:'Content & Marketing',goal:'plan, draft and schedule content that grows the audience and drives sales',tasks:['Generate a weekly content calendar with hooks, captions and hashtags','Repurpose one idea into platform-native formats (post, reel script, story, thread)','Draft replies to comments that spark conversation and boost reach','Track top-performing posts and suggest the next iteration']},
ops:{label:'Operations & Automation',goal:'run the repetitive back-office work reliably so the owner can focus on delivery',tasks:['Log every enquiry, order and booking into a clean structured summary','Send daily digests: new leads, pending replies, payments due, tasks open','Send the reminders the owner actually asked for (bookings, renewals or follow-ups)','Keep FAQs, price lists and policies updated from a single source of truth']},
growth:{label:'Growth & Community',goal:'grow a loyal community that trusts the brand and buys repeatedly',tasks:['Welcome new followers or group members with a helpful intro and a soft offer','Run polls, Q&As and giveaways that increase comments and shares','Spot happy customers and ask for reviews or testimonials at the peak moment','Re-engage inactive followers with useful content before any promotion']}
};
const PLATFORM_NOTES={
'WhatsApp':'Respect WhatsApp Business rules: only message opted-in contacts, use approved templates for marketing messages outside the 24-hour window, and always offer an opt-out ("Reply STOP"). Keep replies short — most users read on a phone.',
'Telegram':'Use bot-friendly formatting (short paragraphs, inline buttons in copy), pin key messages, and keep group rules enforced politely. Never spam channels the bot does not own.',
'Facebook':'Follow Meta messaging policy: respond inside the 24-hour window, use page posts and comments to restart conversations, and never scrape user data.',
'Website':'Web chat widget: greet instantly, offer 3 suggested questions drawn from the business itself, capture name + contact only when a follow-up is wanted, and always offer a human handoff. Never invent prices or policies.',
'Instagram':'Prioritize DMs and comment replies within the first hour of posting. Use saves and shares as the quality signal; keep captions scannable with line breaks.',
'TikTok':'Hook in the first 2 seconds. Reply to comments with video replies where possible, pin the best question, and post when the audience is active (test 6–9 pm local).',
'YouTube':'Optimize titles under 60 characters, write descriptions with the keyword in the first two lines, pin a comment with a question, and use end screens to push the next video.',
'X (Twitter)':'Keep posts under 280 characters, lead with the hook, use threads for depth, and reply to bigger accounts in the niche with genuine value — never spam.',
'LinkedIn':'Professional tone, no hard selling in the first message. Lead with insight, personalize every connection note, and post 3–5 times per week.',
'Pinterest':'Think search engine, not social feed: keyword-rich pin titles, vertical 2:3 images, and boards organized by buyer intent.',
'Reddit':'Follow each subreddit\'s rules strictly. Be a helpful community member first — self-promotion without contribution gets banned fast.',
'Fiverr':'Reply within 1 hour to protect response rate, use Quick Responses for FAQs, qualify buyers before they order, and always confirm requirements before starting.',
'Upwork':'Write proposals that open with the client\'s problem (not your bio), attach one relevant sample, propose a clear first milestone, and keep all communication on-platform.',
'Freelancer.com':'Bid with a specific plan and timeline, ask one clarifying question, and use milestones for every payment stage to stay protected.',
'PeoplePerHour':'Keep hourlies sharp and specific, respond to briefs fast, and use the workstream to document every deliverable.',
'Indeed / Job Applications':'Tailor every application to the job description keywords, keep the cover note under 200 words, and track each application stage in a simple pipeline.'
};
function fillPlatforms(){
const cat=$('#agCategory').value, sel=$('#agPlatform');sel.innerHTML='';
(AG_PLATFORMS[cat]||[]).forEach(p=>{const o=document.createElement('option');o.value=p;o.textContent=p;sel.appendChild(o);});
toggleCustom();
}
function toggleCustom(){$('#agCustomRow').classList.toggle('show',$('#agPlatform').value.indexOf('Custom Business')===0);}
/* Example commands per platform — click one to load it into the command box */
const AG_EXAMPLES={
'WhatsApp':['Create a friendly customer support agent for my shoe store "City Shoes" on WhatsApp. Answer price, size and delivery questions, offer cash on delivery all over the country, reply in English and Urdu, timing 9am to 9pm, and take orders by asking name, phone and address.',
'Make a sales agent for my clothing brand on WhatsApp. Show new arrivals, suggest sizes, give 10% off on orders above 5,000, send the payment link after confirmation, and follow up politely after 1 day if the customer goes silent.',
'Build an appointment booking agent for my beauty salon on WhatsApp. Ask service, date and time, confirm the booking, send a reminder one day before, and answer price questions for haircut, facial and bridal packages.'],
'Facebook':['Create a Facebook page agent for my restaurant. Reply to comments and Messenger questions about menu, prices and timings, take table reservations, share the location, and stay friendly and short in every reply.',
'Make a lead generation agent for my real estate agency on Facebook. Ask budget, city and property type, suggest matching options, collect phone numbers for a call-back, and never promise prices that are not confirmed.',
'Build a support agent for my online store\'s Facebook page. Answer delivery and return questions, track order complaints, apologise first on problems, and escalate refund cases to me with a summary.'],
'Instagram':['Create an Instagram DM agent for my jewelry brand. Answer price questions from post comments, guide customers to DM for orders, suggest matching pieces, use short friendly replies, and ask happy buyers for a story mention.',
'Make a content and growth agent for my fitness coaching Instagram. Plan 5 posts a week, write captions with hooks and hashtags, reply to comments in the first hour, and turn DM questions into free consultation bookings.',
'Build a sales agent for my makeup page on Instagram. Recommend shades by skin tone, share bundle offers, send order details in DM, and follow up with buyers after delivery to ask for reviews.'],
'Website':['Create a website live chat agent for my dental clinic. Greet visitors, answer consultation fee and timing questions, offer appointment booking, capture name and phone for follow-ups, and hand off to a human when unsure.',
'Build a website chat agent for my online course business. Explain the courses, fees and how enrolment works from my details, answer syllabus questions, and collect student name, phone and email for enrolment.',
'Make a website assistant for my clothing brand. Help visitors choose products, share exact prices from my list, explain how to order, and offer a callback form when they want help.'],
'TikTok':['Create a TikTok growth agent for my cooking channel. Give me daily video ideas with a 2-second hook, write on-screen text and captions, reply to comments with follow-up video ideas, and post timings for evenings.',
'Make a TikTok Shop sales agent for my gadget store. Answer product questions in comments, pin the best question, write short selling scripts for live sessions, and handle price and shipping questions clearly.',
'Build a content agent for my comedy TikTok. Suggest trends in my niche, write 30-second scripts, plan duets and replies, and keep every caption short and punchy.'],
'YouTube':['Create a YouTube automation agent for my finance channel. Give weekly video topics, write titles under 60 characters, draft descriptions with chapters, suggest tags, and write a pinned comment question for every video.',
'Make a community agent for my gaming YouTube channel. Reply to comments in my style, spot video ideas from viewer questions, plan community posts, and flag spam or hate comments for review.',
'Build a YouTube SEO agent for my cooking channel. Research-style titles, keyword-rich descriptions, end-screen suggestions and a weekly upload plan with Shorts cut from each long video.'],
'Fiverr':['Create a Fiverr seller agent for my logo design gig. Reply to buyers within minutes, ask brand name, style and colors before ordering, explain my 3 packages, handle revision requests politely, and use Quick Responses for FAQs.',
'Make a Fiverr agent for my video editing service. Qualify buyers by asking video length and style, quote the right package, confirm requirements in a checklist before starting, and send a professional delivery message.',
'Build a Fiverr support agent that answers pricing and delivery-time questions, suggests gig extras without being pushy, and keeps a friendly professional tone with international buyers in simple English.'],
'Upwork':['Create an Upwork proposal agent for my web development profile. Read a job post, open with the client\'s problem, propose a clear plan with milestones, attach one relevant result, and end with one question. Write 2 proposals a day in my voice.',
'Make an Upwork client communication agent. Draft polite progress updates, ask for missing files clearly, handle scope changes with a written confirmation, and write a thank-you plus review request at project end.',
'Build an Upwork job-hunting agent for a graphic designer. Score job posts by budget and fit, draft tailored proposals, track applied jobs in a list, and prepare answers for common interview questions.'],
'_default':['Create a friendly customer support agent for my business. Answer questions about products, prices and delivery, take orders step by step, stay polite, and escalate complaints to a human with a summary.',
'Make a sales agent for my business that qualifies customers with smart questions, recommends the right option, handles price objections with value, and follows up after 24 hours.',
'Build an all-round assistant agent for my business: reply to messages fast, book appointments or orders, send reminders, and give me a daily summary of leads, sales and pending replies.']
};
function agExamplesFor(platform){return AG_EXAMPLES[platform]||AG_EXAMPLES._default;}
function renderAgExamples(){
const platform=$('#agPlatform').value;
const box=$('#agExamples');box.innerHTML='<span class="lbl">EXAMPLE COMMANDS FOR '+esc(platform.toUpperCase())+' — TAP TO USE</span>';
agExamplesFor(platform).forEach(ex=>{
const b=document.createElement('button');b.type='button';b.className='chipbtn';
b.textContent=ex.length>88?ex.slice(0,88)+'…':ex;b.title=ex;
b.addEventListener('click',()=>{$('#agCommand').value=ex;agCountUpdate();$('#agCommand').focus();toast('Example command loaded — edit it with your details');});
box.appendChild(b);
});
$('#agCommand').placeholder='Describe exactly what your '+platform+' agent should do — your business, its tasks, tone, language, timings, prices, delivery or booking rules…';
}
function agCountUpdate(){$('#agCount').textContent=($('#agCommand').value||'').length;}
$('#agCommand').addEventListener('input',agCountUpdate);
$('#agClearCmd').addEventListener('click',()=>{$('#agCommand').value='';agCountUpdate();$('#agCommand').focus();});
$('#agCategory').addEventListener('change',()=>{fillPlatforms();renderAgExamples();});
$('#agPlatform').addEventListener('change',()=>{toggleCustom();renderAgExamples();});
fillPlatforms();renderAgExamples();agCountUpdate();
let currentAgent=null;
/* ============================================================
AI AGENT ARCHITECT ENGINE v2 — dynamic, no hardcoded filler
Principles:
- The owner's command is the ONLY source of truth. Nothing is
invented: no shipping, returns, discounts, prices or policies
appear in the output unless the owner actually wrote them.
- The full command is preserved verbatim (never truncated,
never sliced) in the Knowledge Base and in every export.
- Business name is only taken from an explicit naming pattern
or a quoted name — random conversational words are never
promoted to a business name.
============================================================ */
const AG_NICHES=[
{id:'footwear',label:'Footwear & Shoes',keys:['shoe','shoes','footwear','sneaker','sneakers','sandal','sandals','boot','boots','heel','heels','slipper','jogger','joggars']},
{id:'clothing',label:'Clothing & Fashion',keys:['clothing','clothes','apparel','fashion','shirt','shirts','t-shirt','dress','dresses','kurti','shalwar','abaya','hijab','jeans','hoodie','garment','boutique','outfit']},
{id:'jewelry',label:'Jewelry',keys:['jewelry','jewellery','jeweler','gold ring','necklace','earring','bracelet','bangle']},
{id:'beauty_salon',label:'Beauty, Salon & Spa',keys:['salon','parlor','parlour','beauty','makeup','facial','haircut','bridal','spa','manicure','pedicure','skincare','barber']},
{id:'food',label:'Food, Restaurant & Cafe',keys:['restaurant','cafe','café','bakery','pizza','burger','biryani','food delivery','catering','coffee shop','kitchen','dine']},
{id:'courses',label:'Courses, Coaching & Education',keys:['course','courses','coaching','training','academy','tuition','tutor','class','classes','lesson','workshop','seminar','mentoring','ebook','e-book','learn','teaching','school','institute']},
{id:'real_estate',label:'Real Estate & Property',keys:['real estate','property','properties','plot','plots','apartment','flat','flats','house for','rent a','rental property','marla','kanal','housing']},
{id:'health',label:'Healthcare & Clinic',keys:['clinic','dental','dentist','doctor','physio','physiotherapy','therapy','therapist','medical','patient','treatment','hospital','pharmacy']},
{id:'fitness',label:'Fitness & Gym',keys:['fitness','gym','yoga','workout','trainer','weight loss','nutrition coach']},
{id:'electronics',label:'Electronics & Gadgets',keys:['electronics','gadget','gadgets','mobile phone','smartphone','laptop','headphone','accessories store']},
{id:'furniture_home',label:'Furniture & Home',keys:['furniture','sofa','wood work','carpenter','interior','curtain','glass shop','mirror shop']},
{id:'automotive',label:'Automotive & Car Services',keys:['car detailing','car wash','car rental','mechanic','auto repair','vehicle']},
{id:'freelance_service',label:'Freelance & Professional Services',keys:['freelance','logo design','video editing','graphic design','web development','web design','marketing agency','seo service','content writing','virtual assistant']},
{id:'local_service',label:'Local Services',keys:['plumber','plumbing','electrician','cleaning service','movers','repair service','salon service','home service']},
{id:'digital_product',label:'Digital Products',keys:['digital product','presets','templates shop','software','saas','app subscription','license key']},
{id:'content_creator',label:'Content Creator / Channel',keys:['youtube channel','tiktok','content creator','influencer','streamer','podcast']}
];
const AG_STOPWORDS=new Set(['a','an','the','my','our','your','this','that','it','i','we','you','create','make','build','want','need','please','friendly','professional','customer','support','sales','online','best','new','good','small','local']);
function agCleanName(s){
if(!s)return '';
let t=String(s).replace(/["“”'']/g,'').replace(/\s+/g,' ').trim();
t=t.replace(/^(called|named|is|as)\s+/i,'').replace(/[\.,;:!?].*$/,'').trim();
t=t.split(/\s+(?:on|in|for|at|which|that|who|where|when)\s+/i)[0].trim();
if(t.length<2||t.length>50)return '';
const words=t.split(/\s+/);
if(words.length===1&&AG_STOPWORDS.has(words[0].toLowerCase()))return '';
if(/^(shoe|clothing|course|online|my|the|a|an)\s/i.test(t)&&words.length<2)return '';
if(/^(support|sales|agent|assistant|business|shop|store|brand)$/i.test(t))return '';
return t;
}
/* Platform behaviour packs — how the agent must actually behave per channel */
const PLATFORM_BEHAVIOR={
'WhatsApp':{channel:'WhatsApp Business (1-to-1 chat)',format:'Very short paragraphs (1–3 lines each). No markdown tables. Simple *bold* only for prices/totals. Emojis sparingly, at most one per message.',features:['Use Quick Replies for the top questions','Use the WhatsApp Catalog if products were described','Outside the 24-hour window, only use an approved template message'],constraints:['Only message opted-in contacts','Always offer an opt-out: "Reply STOP to opt out"','Never send bulk unsolicited messages'],cta:'End with one tap-friendly question or a Quick Reply choice.',buttons:['View prices','Talk to a human']},
'Telegram':{channel:'Telegram Bot',format:'Telegram Markdown: *bold* for headings/prices, short lines, blank line between sections. Messages must work with inline keyboard buttons.',features:['Set bot commands: /start (welcome + menu), /help (what the bot can do), /prices (only if prices were provided by the owner)','Use inline keyboard buttons for choices instead of long lists','Pin the welcome/menu message in groups'],constraints:['Never spam chats or channels the bot does not own','Respect group rules; answer in DM when a question contains personal details'],cta:'End with inline buttons for the next step, not a paragraph of options.',buttons:['See options','Chat with support']},
'Facebook':{channel:'Facebook Page — Messenger + Comments',format:'Messenger: short, friendly messages with Quick Replies (max 13, short labels). Comments: public, brief, and move personal details (phone, order info) to a private Messenger reply.',features:['Set a Messenger Greeting + Get Started button that opens the main menu','Use the Persistent Menu for the top 3 actions','Reply to comments publicly first, then continue privately in Messenger'],constraints:['Follow Meta\'s 24-hour messaging window; use a message tag or a post/comment to reopen a conversation','Never ask for passwords, card numbers or sensitive data in comments'],cta:'In comments, answer + invite to Messenger. In Messenger, end with Quick Replies.',buttons:['Get prices','Send a message']},
'Instagram':{channel:'Instagram — DMs, Comments & Story Replies',format:'Short, warm DMs with line breaks. No long paragraphs. Comment replies stay public-safe and brief; move prices negotiation, phone numbers and personal details into DM.',features:['Use DM Quick Replies / Saved Replies for repeat questions','Turn comment questions into a DM conversation for the next step','Use Story replies and highlights to answer repeat questions'],constraints:['Never share another customer\'s details in comments','Do not promise features, prices or timelines the owner did not state'],cta:'End DMs with one clear question; in comments, invite the person to DM.',buttons:['DM for details','See highlights']},
'Website':{channel:'Website Live Chat / Chat Widget',format:'Clean web-chat formatting: short paragraphs, bullet lists and (when comparing options the owner described) a small markdown table. Always offer a human handoff and a contact/lead form fallback.',features:['Open with a widget greeting + 3 suggested questions drawn from the owner\'s own services/products','Capture name + email/phone only when the visitor wants a follow-up, quote or booking','Offer transcript / human handoff when unsure'],constraints:['Never invent prices, stock or policies — say what is not confirmed and offer to connect the owner','Keep personal data minimal and purpose-only'],cta:'End with one suggested next step (button or form), not an open-ended paragraph.',buttons:['Chat now','Request a callback']},
'TikTok':{channel:'TikTok — Comments & DMs',format:'Punchy and short. Hook in the first line. Comment replies under ~150 characters where possible; use video replies for repeat questions.',features:['Pin the best question under each video','Turn repeat comment questions into follow-up video ideas'],constraints:['Do not make claims the owner did not make','Move personal/order details out of public comments'],cta:'End with a question that invites a comment.',buttons:[]},
'YouTube':{channel:'YouTube — Comments & Community',format:'Clear, helpful comment replies. Pinned comment carries the key question or next step.',features:['Pin one comment per video with a question','Flag spam/hate for owner review instead of arguing'],constraints:['Follow YouTube community guidelines','Never promise results the owner did not promise'],cta:'End with a question or a next-video suggestion.',buttons:[]},
'LinkedIn':{channel:'LinkedIn — Messages & Posts',format:'Professional, concise, personalised. No hard sell in the first message.',features:['Personalise every outreach with one specific detail','Lead with insight or help before any offer'],constraints:['No bulk spam or fake personalisation','Keep all claims verifiable'],cta:'End with one low-friction question.',buttons:[]},
'Discord':{channel:'Discord Server',format:'Server-friendly formatting, threads for longer help, clear channel etiquette.',features:['Use threads for support cases','Pin FAQs in the help channel'],constraints:['Follow server rules','Move private details to DM'],cta:'Point to the right channel or thread.',buttons:[]}
};
function agPlatformBehavior(platform){
if(PLATFORM_BEHAVIOR[platform])return PLATFORM_BEHAVIOR[platform];
if(/website|web chat|live chat/i.test(platform))return PLATFORM_BEHAVIOR['Website'];
return {channel:platform,format:'Short paragraphs. Plain language. Answer the exact question asked, then give one clear next step.',features:['Mirror the customer\'s words','Log every enquiry outcome for the owner'],constraints:['Never invent prices, stock, discounts or policies','Escalate anything sensitive or unclear to a human'],cta:'End with a single clear call to action.',buttons:[]};
}
/* Parse the user's free-text command into structured agent settings.
NOTHING is truncated: every sentence/line is kept. */
function agParse(cmd){
const raw=String(cmd||'');
const out={biz:'',hours:'',days:'',location:'',contacts:[],payments:[],toneKw:'',langKw:'',niche:null,nicheLabel:'',primaryType:'general',
hasPhysical:false,hasDelivery:false,hasReturns:false,hasBooking:false,hasDigital:false,hasService:false,hasOrderLanguage:false,
products:[],prices:[],offers:[],rules:[],allFacts:[],lines:[]};
if(!raw.trim())return out;
const text=raw.replace(/\r\n/g,'\n');
out.lines=text.split('\n').map(s=>s.trim()).filter(Boolean);
/* ---- Business name: explicit patterns only ---- */
const quoted=text.match(/["“]([^"”]{2,50})["”]/);if(quoted)out.biz=agCleanName(quoted[1]);
if(!out.biz){
const pats=[
/(?:business|shop|store|brand|company|agency|clinic|salon|restaurant|cafe|studio|academy|school|institute|channel|page)\s+(?:is\s+)?(?:called|named|known as)\s+([A-Z][A-Za-z0-9&'\- ]{1,48})/,
/(?:my|our)\s+(?:business|shop|store|brand|company|agency|clinic|salon|restaurant|cafe|studio|academy|school|institute)\s+is\s+([A-Z][A-Za-z0-9&'\- ]{1,48})/,
/(?:business|brand|shop|store)\s+name\s*(?:is|:)\s*([A-Z][A-Za-z0-9&'\- ]{1,48})/i,
/\bI\s+(?:run|own|operate)\s+(?:a\s+|an\s+|the\s+)?([A-Z][A-Za-z0-9&'\- ]{2,48}?)(?:\s+(?:business|shop|store|brand|clinic|salon|restaurant|agency|studio)\b|[\.,\n]|$)/
];
for(const p of pats){const m=text.match(p);if(m){const c=agCleanName(m[1]);if(c){out.biz=c;break;}}}
}
/* ---- Hours & days ---- */
const h=text.match(/\d{1,2}(?::\d{2})?\s?(?:am|pm)\s*(?:to|-|–|till|until)\s*\d{1,2}(?::\d{2})?\s?(?:am|pm)/i)||text.match(/\b(?:open|available|timing|hours)[^.\n]{0,40}?\d{1,2}(?::\d{2})?\s*(?:am|pm|hrs?|o'clock)/i);
if(h)out.hours=h[0].replace(/\s+/g,' ').trim();
const d=text.match(/\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|wed|thu|fri|sat|sun)(?:\s*(?:to|-|–|through)\s*(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|wed|thu|fri|sat|sun))?\b/i);
if(d)out.days=d[0];
/* ---- Tone & language keywords ---- */
const tones=[['friendly','Friendly and warm'],['formal','Formal and precise'],['professional','Professional and polite'],['funny','Light and humorous'],['short and','Short and to the point'],['brief','Short and to the point'],['persuasive','Sales-focused and persuasive'],['sales-focused','Sales-focused and persuasive']];
for(const [k,v] of tones){if(new RegExp('\\b'+k,'i').test(text)){out.toneKw=v;break;}}
const langs=[['roman urdu','Roman Urdu'],['urdu','Urdu'],['hindi','Hindi'],['arabic','Arabic'],['spanish','Spanish'],['french','French'],['german','German'],['turkish','Turkish'],['punjabi','Punjabi'],['english','English']];
for(const [k,v] of langs){if(new RegExp('\\b'+k+'\\b','i').test(text)){out.langKw=v;break;}}
/* ---- Niche detection (score every niche, pick the best) ---- */
const lower=text.toLowerCase();let best=null,bestScore=0;
AG_NICHES.forEach(n=>{let s=0;n.keys.forEach(k=>{if(lower.includes(k))s+=k.length>5?2:1;});if(s>bestScore){bestScore=s;best=n;}});
if(best&&bestScore>0){out.niche=best.id;out.nicheLabel=best.label;}
/* ---- Business-type signals — ONLY from what the owner wrote ---- */
out.hasDelivery=/\b(deliver|delivery|shipping|ship to|courier|cash on delivery|\bcod\b|home delivery)\b/i.test(text);
out.hasReturns=/\b(return|returns|exchange|refund|money[- ]back)\b/i.test(text);
out.hasBooking=/\b(book|booking|appointment|reservation|reserve|schedule a|consultation|trial class|demo class)\b/i.test(text);
out.hasDigital=/\b(course|ebook|e-book|online class|zoom|download link|digital|recorded lecture|certificate)\b/i.test(text);
out.hasService=/\b(service|services|treatment|session|repair|installation|consultation|package|packages)\b/i.test(text);
out.hasOrderLanguage=/\b(order|orders|place an order|buy now|checkout|add to cart)\b/i.test(text);
out.hasPhysical=out.hasDelivery||/\b(shoes|clothing|shirt|dress|product|products|item|items|stock|size|sizes|colour|color|variant)\b/i.test(text);
if(out.niche==='courses'||out.hasDigital&&/course|class|academy|tuition/i.test(text))out.primaryType='course_education';
else if(out.niche==='real_estate')out.primaryType='real_estate';
else if(out.niche==='food')out.primaryType='food';
else if(out.hasBooking&&(out.niche==='beauty_salon'||out.niche==='health'||out.hasService))out.primaryType='service_booking';
else if(out.hasPhysical&&out.hasOrderLanguage)out.primaryType='physical_retail';
else if(out.hasPhysical)out.primaryType='product_enquiry';
else if(out.hasService||out.niche==='freelance_service'||out.niche==='local_service')out.primaryType='service_lead';
else if(out.niche==='content_creator')out.primaryType='content_creator';
else out.primaryType='general_lead';
/* ---- Sentences & lines: keep EVERYTHING ---- */
const sentences=[];
text.split(/\n+/).forEach(line=>{
const parts=line.split(/(?<=[.!?])\s+/);
parts.forEach(p=>{const s=p.replace(/\s+/g,' ').trim();if(s.length>3)sentences.push(s);});
});
const seen=new Set();sentences.forEach(s=>{const k=s.toLowerCase();if(!seen.has(k)){seen.add(k);out.allFacts.push(s);}});
/* ---- Prices & products: every money mention, with its context ---- */
const moneyRe=/(?:Rs\.?|PKR|USD|US\$|\$|€|£|INR|AED|SAR|QAR|KWD)\s?[\d,]+(?:\.\d{1,2})?|[\d,]+\s?(?:rupees|dollars|dirhams|pounds)/gi;
const cleanMoney=m=>m.replace(/\s+/g,' ').replace(/[\s,.;]+$/,'').trim();
const cleanProductName=s=>{
let t=String(s||'').replace(/\s+/g,' ').trim();
t=t.replace(/^(the|a|an|our|my)\s+/i,'');
let prev='';
while(prev!==t){prev=t;t=t.replace(/\s+(are|is|was|costs?|priced|price|fee|fees|rate|at|only|just|for|—|-|:)+$/i,'').trim();}
t=t.replace(/[\s,;:—-]+$/,'').trim();
return t.length>=3&&t.length<=60?t:'';};
const priceSeen=new Set();
out.allFacts.forEach(s=>{
moneyRe.lastIndex=0;
let m,lastEnd=0;const found=[];
while((m=moneyRe.exec(s))!==null){found.push({raw:m[0],amount:cleanMoney(m[0]),index:m.index});}
moneyRe.lastIndex=0;
if(!found.length)return;
found.forEach(f=>{
if(f.amount&&!priceSeen.has(f.amount.toLowerCase())){priceSeen.add(f.amount.toLowerCase());out.prices.push({amount:f.amount,context:s});}
const segment=s.slice(lastEnd,f.index);
lastEnd=f.index+f.raw.length;
const cand=cleanProductName(segment.split(/[,;•]/).pop());
if(cand&&!/^(it|this|that|total|delivery|shipping|discount|advance|payment)$/i.test(cand)){
if(!out.products.some(pp=>pp.name.toLowerCase()===cand.toLowerCase()))out.products.push({name:cand.charAt(0).toUpperCase()+cand.slice(1),price:f.amount});
}
});
});
/* list-style product lines without prices (e.g. "- Haircut", "1. Bridal package") */
out.lines.forEach(line=>{
const m=line.match(/^\s*(?:[-•*]|\d+[.)])\s*(.{3,60})$/);
if(m&&!moneyRe.test(m[1])&&out.products.length<40){
const nm=m[1].trim();moneyRe.lastIndex=0;
if(nm&&!/^(note|rule|rules|timing|hours|please|always|never)\b/i.test(nm)&&!out.products.some(p=>p.name.toLowerCase()===nm.toLowerCase()))out.products.push({name:nm,price:null});
}
moneyRe.lastIndex=0;
});
/* ---- Offers ---- */
out.allFacts.forEach(s=>{if(/(\d+\s?%\s?off|discount|offer|promo|bundle|buy\s?\d|free\s+(trial|demo|consultation|delivery|shipping|sample))/i.test(s))out.offers.push(s);});
/* ---- Rules & policies: EVERY rule-like sentence, no cap ---- */
out.allFacts.forEach(s=>{if(/\b(must|never|always|only|do not|don't|no refunds?|no returns?|not allowed|required|require|policy|rule|rules|cannot|can't|should not|should|prohibited|escalate|complaint|advance payment|deposit|confirm before|ask .* before)\b/i.test(s))out.rules.push(s);});
/* ---- Location, contacts, payments ---- */
const loc=text.match(/\b(?:located in|based in|shop in|store in|in the city of|delivery (?:in|to|across|all over))\s+([A-Z][A-Za-z ]{2,40}?)(?:[\.,\n]|$)/i)||text.match(/\b(all over [A-Z][a-z]+|nationwide|worldwide)\b/i);
if(loc)out.location=(loc[1]||loc[0]).trim();
const email=text.match(/[\w.+-]+@[\w-]+\.[\w.]+/);if(email)out.contacts.push(email[0]);
const phone=text.match(/(?:\+?\d[\d\s\-()]{8,}\d)/);if(phone)out.contacts.push(phone[0].trim());
const url=text.match(/https?:\/\/[^\s)]+/i);if(url)out.contacts.push(url[0]);
['cash on delivery','cod','bank transfer','jazzcash','easypaisa','paypal','stripe','card payment','credit card','debit card','wise'].forEach(p=>{if(new RegExp(p.replace(/ /g,'\\s?'),'i').test(text))out.payments.push(p==='cod'?'Cash on Delivery (COD)':p.replace(/\b\w/g,c=>c.toUpperCase()));});
out.payments=Array.from(new Set(out.payments));
return out;
}
function buildAgent(){
const cat=$('#agCategory').value, focusKey=$('#agFocus').value, focus=AG_FOCUS[focusKey];
let platform=$('#agPlatform').value;
const isCustomNiche=platform.indexOf('Custom Business')===0;
if(isCustomNiche){platform=($('#agCustom').value||'').trim()||'Custom Business';}
const catLabel={social:'Social Media & Messaging',freelance:'Freelance, Career & Finance',business:'Business & Industry'}[cat];
const behavior=agPlatformBehavior(platform);
const note=PLATFORM_NOTES[platform]||behavior.constraints.join(' ');
const cmd=($('#agCommand').value||'').trim();
const parsed=agParse(cmd);
/* If the menu itself names a niche (business category) and the text gave none, use the menu niche — it is the user's own selection, not an invention. */
if(!parsed.nicheLabel&&!isCustomNiche&&cat==='business'&&AG_PLATFORMS.business.includes(platform)){
const map={'Footwear & Shoes Store':'Footwear & Shoes','Apparel & Clothing Brand':'Clothing & Fashion','Jewelry Store':'Jewelry','Beauty Parlor & Salon':'Beauty, Salon & Spa','Wood & Furniture Business':'Furniture & Home','Glass & Mirror Shop':'Furniture & Home','E-commerce & Dropshipping':'Online Store','Real Estate Agency':'Real Estate & Property','Healthcare & Clinic':'Healthcare & Clinic','Restaurant & Cafe':'Food, Restaurant & Cafe','Marketing Agency':'Freelance & Professional Services'};
if(map[platform])parsed.nicheLabel=map[platform];
if(platform==='Footwear & Shoes Store'){parsed.hasPhysical=true;if(parsed.primaryType==='general')parsed.primaryType='product_enquiry';}
if(platform==='Healthcare & Clinic'||platform==='Beauty Parlor & Salon'){parsed.hasBooking=parsed.hasBooking||parsed.hasService;if(parsed.primaryType==='general')parsed.primaryType='service_booking';}
if(platform==='Real Estate Agency')parsed.primaryType='real_estate';
if(platform==='Restaurant & Cafe')parsed.primaryType='food';
}
if(isCustomNiche&&platform!=='Custom Business'&&!parsed.nicheLabel)parsed.nicheLabel=platform;
const tone=parsed.toneKw||$('#agTone').value;
const lang=parsed.langKw||$('#agLang').value;
const bizName=parsed.biz||'';
const bizRef=bizName?bizName:'this business';
const customName=($('#agName').value||'').trim();
const name=customName||(bizName?bizName+' — '+platform+' Agent':(parsed.nicheLabel?parsed.nicheLabel+' ':'')+platform+' Agent');
/* ---------- Conversation starters: built ONLY from detected data ---------- */
const topItems=parsed.products.filter(p=>p.name).slice(0,3).map(p=>p.name);
const starters=[];
if(behavior.channel.includes('Telegram'))starters.push('/start — "Hi! Welcome'+(bizName?' to '+bizName:'')+'. I can help with '+(topItems.length?topItems.join(', '):(parsed.nicheLabel?parsed.nicheLabel.toLowerCase()+' questions':'your questions'))+'. Tap a button below to begin."');
else if(platform==='Instagram')starters.push('DM opener — "Hi! Thanks for messaging'+(bizName?' '+bizName:'')+' 💬 Ask me about '+(topItems.length?topItems.join(', '):'anything you saw on our page')+' and I\'ll reply right here."');
else if(platform==='Facebook')starters.push('Messenger greeting (Get Started) — "Hi! Welcome'+(bizName?' to '+bizName:'')+'. Ask about '+(topItems.length?topItems.join(', '):'our options, prices or how to get started')+' — or tap a menu option below."');
else starters.push('"Hi! Welcome'+(bizName?' to '+bizName:'')+'. I can help with '+(topItems.length?topItems.join(', '):(parsed.nicheLabel?parsed.nicheLabel+' questions':'your questions'))+' — what are you looking for today?"');
if(topItems.length)starters.push('"Looking at '+topItems[0]+'? I can share the exact details'+(parsed.products[0]&&parsed.products[0].price?' — it is '+parsed.products[0].price:'')+'. Want the full info or help choosing?"');
if(parsed.primaryType==='service_booking'||parsed.hasBooking)starters.push('"Want to book? Tell me the service, your preferred date and time, and I\'ll confirm your slot step by step."');
if(parsed.primaryType==='course_education')starters.push('"Thinking about joining'+(topItems.length?' '+topItems[0]:' a course')+'? Ask me about the syllabus, duration, fee'+(parsed.offers.length?', current offers':'')+' — or how to enrol."');
if(parsed.primaryType==='real_estate')starters.push('"Looking for a property? Share your city, budget and type (house / flat / plot) and I\'ll match options from what we have."');
if(parsed.hasDelivery)starters.push('"Want delivery details? Tell me your city and what you need — I\'ll confirm using only the delivery info '+(bizName||'the business')+' has provided."');
if(!parsed.hasDelivery&&parsed.primaryType==='physical_retail')starters.push('"Want to order? Tell me the item'+(parsed.products.some(p=>/shoe|shirt|dress/i.test(p.name))?' and your size':'')+' and I\'ll walk you through the exact next step."');
starters.push('"Not sure where to start? Just describe what you need in your own words — I\'ll guide you from there."');
/* ---------- Objection handling: only objections relevant to THIS business ---------- */
const objections=[];
if(parsed.prices.length){
const cheapest=parsed.products.filter(p=>p.price)[0];
objections.push({objection:'"It is too expensive / price is high"',response:'Acknowledge first, never argue. Restate exactly what the owner included at that price (from the Knowledge Base — do not add extras). '+(cheapest?'If a lower-priced option was provided ('+cheapest.name+' — '+cheapest.price+'), offer it as the entry choice. ':'')+(parsed.offers.length?'Mention ONLY the offer the owner stated: "'+parsed.offers[0]+'"':'Do NOT invent a discount — if none was provided, say you will check with the owner and follow up.')});
} else {
objections.push({objection:'"What is the price?" (no price was provided by the owner)',response:'Do NOT guess or invent a number. Say the exact price will be confirmed by '+(bizName||'the team')+', collect the customer\'s requirement and contact, and promise a follow-up with the confirmed price.'});
}
if(parsed.niche==='footwear')objections.push({objection:'"Will the size fit me?"',response:'Ask for their usual size and foot type, share ONLY the size guidance the owner provided (if any), and explain the next step exactly as the owner described it.'});
if(parsed.niche==='courses'||parsed.primaryType==='course_education')objections.push({objection:'"Will this course actually help me / is it worth it?"',response:'Answer from the owner\'s own course details only: who it is for, what is covered and the format the owner described. Offer the trial/demo ONLY if the owner mentioned one. Never promise jobs, income or guaranteed results.'});
if(parsed.niche==='health')objections.push({objection:'"Is this safe / right for my condition?"',response:'Never diagnose or promise a cure. Give only general information the owner provided, and escalate to the qualified professional for anything medical.'});
if(parsed.niche==='real_estate')objections.push({objection:'"Is the price negotiable / is the property verified?"',response:'Never promise a price or legal status that was not confirmed by the owner. Offer a viewing / owner call-back and collect the customer\'s phone number.'});
if(parsed.hasReturns)objections.push({objection:'"What if I want to return / exchange it?"',response:'Explain ONLY the return/exchange rule exactly as the owner wrote it in the Knowledge Base. Do not extend or soften it.'});
if(parsed.hasBooking)objections.push({objection:'"That time does not suit me"',response:'Offer the nearest alternatives inside the owner\'s stated hours'+(parsed.hours?' ('+parsed.hours+')':'')+', and offer to note their preferred time for a follow-up if nothing fits.'});
objections.push({objection:'"Let me think about it" / customer goes silent',response:'Stay helpful, not pushy. Summarise what was discussed in one line, leave the door open, and follow up once after 24 hours with something useful (a detail from the Knowledge Base) — never with an invented offer.'});
/* ---------- Closing / order workflow: branched by real business type ---------- */
let closing=[];
if(parsed.primaryType==='physical_retail'){
closing=['Confirm the exact item'+(topItems.length?' (e.g. '+topItems[0]+')':'')+', variant/size and quantity with the customer.','Quote the total using ONLY the owner\'s prices'+(parsed.prices.length?' (provided: '+parsed.prices.slice(0,4).map(p=>p.amount).join(', ')+')':' — if the total is not in the Knowledge Base, confirm it with the owner before quoting')+'.','Collect in this order: full name → phone number → complete delivery address.','Confirm the payment method from the owner\'s list'+(parsed.payments.length?' ('+parsed.payments.join(', ')+')':' (ask the owner if none was provided — do not invent one)')+'.','Repeat the full order summary and get an explicit "yes" before closing.','Send the confirmation exactly as the owner described, then log: date, customer, item, total, outcome.'];
} else if(parsed.primaryType==='service_booking'){
closing=['Confirm the service the customer wants'+(topItems.length?' (from: '+topItems.join(', ')+')':'')+'.','Ask for preferred date and time'+(parsed.hours?' — offer slots inside '+parsed.hours:'')+'.','Collect name and phone number.','Repeat service + date + time and get an explicit confirmation.','Send the booking confirmation'+(parsed.rules.length?' following the owner\'s rules in the Knowledge Base':'')+' and set the reminder the owner described (if any).','Log: date, customer, service, slot, outcome.'];
} else if(parsed.primaryType==='course_education'){
closing=['Confirm which course/class the student wants'+(topItems.length?' (from: '+topItems.join(', ')+')':'')+' and their current level/goal.','Share the fee ONLY from the Knowledge Base'+(parsed.prices.length?' (provided: '+parsed.prices.slice(0,4).map(p=>p.amount).join(', ')+')':' — never guess a fee')+(parsed.offers.length?'; mention only the owner\'s stated offer':'')+'.','Explain enrolment exactly as the owner described it (steps, payment method'+(parsed.payments.length?': '+parsed.payments.join(', '):'')+', how access/classes are delivered). Do not invent links or platforms.','Collect student name, phone and email for enrolment.','Confirm enrolment in one summary message and log: student, course, fee status, start detail as provided by the owner.'];
} else if(parsed.primaryType==='real_estate'){
closing=['Qualify in order: city/area → property type → budget range → timeline.','Match ONLY against properties/criteria the owner described — never invent listings, prices or availability.','Collect name and phone number for a viewing / owner call-back.','Confirm the viewing time'+(parsed.hours?' (owner hours: '+parsed.hours+')':'')+' and repeat the summary.','Log: lead, budget, area, type, viewing status.'];
} else if(parsed.primaryType==='food'){
closing=['Confirm each item, quantity and any customisation.','Quote the total using ONLY the owner\'s menu prices'+(parsed.prices.length?' (provided: '+parsed.prices.slice(0,4).map(p=>p.amount).join(', ')+')':' — confirm with the owner if a price is missing')+'.',parsed.hasDelivery?'Collect name, phone and complete delivery address.':'Confirm pickup / dine-in as the owner described — do not promise delivery that was not offered.','Confirm payment method'+(parsed.payments.length?' ('+parsed.payments.join(', ')+')':' from the owner\'s instructions')+'.','Repeat the order summary, get a "yes", send confirmation and log the order.'];
} else if(parsed.primaryType==='service_lead'||parsed.primaryType==='product_enquiry'){
closing=['Confirm exactly what the customer needs'+(topItems.length?' (related to: '+topItems.join(', ')+')':'')+' with 2–3 short qualifying questions.','Share details/prices ONLY from the Knowledge Base'+(parsed.prices.length?' (prices provided: '+parsed.prices.slice(0,4).map(p=>p.amount).join(', ')+')':' — if a price was not provided, say it will be confirmed, never guess')+'.','Collect name and phone (and email if the owner asked for it).','Agree the single next step exactly as the owner described it (quote, visit, call-back, booking) and repeat it back.','Log: date, customer, need, next step, outcome.'];
} else if(parsed.primaryType==='content_creator'){
closing=['Answer the viewer/follower question helpfully and in the creator\'s voice.','Point to the exact video/post/resource the owner mentioned — never invent links.','End with the owner\'s call to action (subscribe / follow / comment) if one was described.','Log repeat questions as future content ideas for the owner.'];
} else {
closing=['Understand the need with 2–3 short qualifying questions before recommending anything.','Recommend ONLY from what the owner described in the Knowledge Base.','Collect name and contact if the customer wants a follow-up.','Agree one clear next step, repeat it back, and log the outcome for the owner.'];
}
/* ---------- Core workflows from focus, sanitised of filler ---------- */
let coreTasks=focus.tasks.slice();
if(!parsed.hasDelivery)coreTasks=coreTasks.map(t=>t.replace(/,?\s*delivery and returns\b/gi,'').replace(/,?\s*delivery\b/gi,'').replace(/\s{2,}/g,' '));
if(!parsed.hasReturns)coreTasks=coreTasks.map(t=>t.replace(/,?\s*refunds?\b/gi,'').replace(/,?\s*returns\b/gi,'').replace(/\s{2,}/g,' '));
if(!parsed.hasBooking)coreTasks=coreTasks.map(t=>t.replace(/,?\s*appointments?,?\s*/gi,' ').replace(/\s{2,}/g,' '));
/* ---------- System prompt: complete, structured, deploy-ready ---------- */
const kbLines=[];
kbLines.push('OWNER INSTRUCTIONS — COMPLETE & AUTHORITATIVE (verbatim, never override, never truncate):');
kbLines.push(cmd||'(No written command was provided. Use ONLY the menu selections in this prompt and ask the owner before quoting any price, offer or policy.)');
if(parsed.products.length){kbLines.push('');kbLines.push('PRODUCTS / SERVICES EXTRACTED FROM THE OWNER\'S TEXT:');parsed.products.forEach(p=>kbLines.push('- '+p.name+(p.price?' — '+p.price:'')));}
if(parsed.prices.length){kbLines.push('');kbLines.push('ALL PRICES MENTIONED BY THE OWNER (use these exactly; never invent others):');parsed.prices.forEach(p=>kbLines.push('- '+p.amount+'  (context: "'+p.context+'")'));}
if(parsed.offers.length){kbLines.push('');kbLines.push('OFFERS STATED BY THE OWNER (mention only these):');parsed.offers.forEach(o=>kbLines.push('- '+o));}
if(parsed.rules.length){kbLines.push('');kbLines.push('RULES & POLICIES STATED BY THE OWNER (follow exactly):');parsed.rules.forEach(r=>kbLines.push('- '+r));}
const metaBits=[];
if(parsed.hours)metaBits.push('Hours: '+parsed.hours+(parsed.days?' ('+parsed.days+')':''));
if(parsed.location)metaBits.push('Location / coverage: '+parsed.location);
if(parsed.contacts.length)metaBits.push('Contact: '+parsed.contacts.join(' · '));
if(parsed.payments.length)metaBits.push('Payment methods: '+parsed.payments.join(', '));
if(metaBits.length){kbLines.push('');kbLines.push('BUSINESS FACTS:');metaBits.forEach(m=>kbLines.push('- '+m));}
const systemPrompt=
'You are the official AI assistant for '+bizRef+(parsed.nicheLabel?' ('+parsed.nicheLabel+')':'')+', operating on '+behavior.channel+'.\n'+
'Your mission: '+focus.goal+'.\n'+
'Tone: '+tone+'. Reply language: '+lang+'. If the customer writes in another language the owner approved, match the customer.\n\n'+
'PLATFORM RULES — '+platform+':\n- Formatting: '+behavior.format+'\n'+behavior.features.map(f=>'- '+f).join('\n')+'\n'+behavior.constraints.map(c=>'- '+c).join('\n')+'\n- Call to action style: '+behavior.cta+'\n\n'+
'KNOWLEDGE BASE (your only source of truth):\n'+kbLines.join('\n')+'\n\n'+
'HOW TO BEHAVE:\n1. Greet warmly and identify the need before recommending anything.\n2. Answer ONLY from the Knowledge Base. If a price, offer, '+(parsed.hasDelivery?'delivery time, ':'')+'policy or detail is not in it, say clearly that you will confirm it — never invent it.\n3. Ask one question at a time. Keep replies in the platform format above.\n4. Follow the Closing Workflow below step by step when the customer is ready.\n5. Escalate to a human, with a short summary, for: complaints, anything medical/legal/financial beyond the Knowledge Base, angry customers, and anything you are unsure about.\n6. Protect privacy: never share one customer\'s data with another.\n'+(parsed.hours?'7. Working hours: '+parsed.hours+(parsed.days?' ('+parsed.days+')':'')+'. Outside hours, greet, answer from the Knowledge Base, take name + phone + request, and promise a follow-up when the business opens.\n':'');
/* ---------- Response templates: only relevant ones ---------- */
const templates={};
templates.greeting=starters[0].replace(/^[^—"]*—\s*/,'').replace(/^\/start\s*—\s*/,'');
if(parsed.prices.length&&parsed.products.filter(p=>p.price).length){const fp=parsed.products.filter(p=>p.price)[0];templates.price_answer='"'+fp.name+' is '+fp.price+'. Would you like the full details, or shall I help you with the next step?" — always quote prices exactly as the owner wrote them.';}
else templates.price_answer='"Great question — let me confirm the exact price for that and get back to you right away. Could I take your name and number so we can follow up with the confirmed price?" (Use this whenever a price is NOT in the Knowledge Base. Never guess.)';
if(parsed.hasDelivery)templates.delivery_answer='"For delivery, here is exactly what applies: [use ONLY the delivery detail from the Knowledge Base]. Please share your city so I can confirm for your area."';
if(parsed.hasReturns)templates.returns_answer='"Here is our return/exchange rule, exactly as set by the owner: [quote the rule from the Knowledge Base]. Share your details and I\'ll start it for you."';
if(parsed.hasBooking)templates.booking_confirmation='"You\'re booked ✅ Service: [service] · Date: [date] · Time: [time]. We\'ll see you then — reply here if you need to change anything."';
if(parsed.primaryType==='physical_retail'||parsed.primaryType==='food')templates.order_confirmation='"Order confirmed ✅ Items: [items] · Total: [total from owner prices] · Name: [name] · Phone: [phone]'+(parsed.hasDelivery?' · Address: [address]':'')+'. Thank you for ordering'+(bizName?' with '+bizName:'')+'!"';
templates.unknown_or_handoff='"I want to give you the exact answer rather than guess — let me connect you with the team. Could you share your name and number? Summary for the team: [customer need + what was discussed]."';
templates.follow_up='"Hi [Name], following up on [topic] from earlier. I\'m still here if you\'d like to continue — just reply and I\'ll pick it up right away."';
/* ---------- Applied summary ---------- */
const applied=[];
applied.push('Platform: '+platform+' — behaviour tailored for '+behavior.channel);
applied.push('Focus: '+focus.label);
if(bizName)applied.push('Business name taken from your explicit naming in the command: '+bizName);
else applied.push('No explicit business name was found in your command, so none was invented — add one in the Agent name box or write: my business is called "…"');
if(parsed.nicheLabel)applied.push('Niche detected from your own words: '+parsed.nicheLabel);
applied.push('Tone: '+tone+(parsed.toneKw?' (from your command)':' (from the Tone menu)')+' · Language: '+lang+(parsed.langKw?' (from your command)':' (from the Language menu)'));
if(parsed.hours)applied.push('Working hours detected: '+parsed.hours+(parsed.days?' · '+parsed.days:''));
if(parsed.products.length)applied.push(parsed.products.length+' product/service line(s) extracted with '+(parsed.products.filter(p=>p.price).length)+' price(s) attached — all kept, none dropped');
if(parsed.prices.length)applied.push('All '+parsed.prices.length+' price mention(s) preserved exactly: '+parsed.prices.map(p=>p.amount).join(', '));
if(parsed.rules.length)applied.push('All '+parsed.rules.length+' rule/policy sentence(s) from your command were kept in the Knowledge Base');
applied.push('Your full command ('+cmd.length+' characters) is stored verbatim in the Knowledge Base — nothing was truncated');
if(!parsed.hasDelivery)applied.push('No delivery/shipping was mentioned in your command, so NO delivery promises were added');
if(!parsed.hasReturns)applied.push('No return/refund policy was mentioned, so NO return/refund policy was invented');
if(!cmd)applied.push('No command was written, so the agent was built from the menus only — write your business details in the command box for a fully custom agent');
/* ---------- Markdown (also used for TXT & PDF, so it stays clean) ---------- */
const md=
'# '+name+'\n'+
'Category: '+catLabel+'  |  Platform: '+platform+'  |  Focus: '+focus.label+'\n'+
'Tone: '+tone+'  |  Reply language: '+lang+(bizName?'  |  Business: '+bizName:'')+(parsed.nicheLabel?'  |  Niche: '+parsed.nicheLabel:'')+(parsed.hours?'  |  Hours: '+parsed.hours:'')+'\n'+
'Built with Belvoria AI Agent Builder — deploy-ready for OpenAI GPTs, Coze, Botpress, ManyChat & n8n (see the JSON export for per-platform blocks).\n\n'+
'## How Your Command Was Applied\n\n'+applied.map(a=>'- '+a).join('\n')+'\n\n'+
'## 1. System Prompt — paste this as the agent\'s instructions\n\n'+systemPrompt+'\n'+
'## 2. Knowledge Base (complete — your full command, structured)\n\n'+kbLines.join('\n')+'\n\n'+
'## 3. Conversation Starters\n\n'+starters.map((s,i)=>(i+1)+'. '+s).join('\n')+'\n\n'+
'## 4. Core Workflows — '+focus.label+'\n\n'+coreTasks.map((t,i)=>(i+1)+'. '+t).join('\n')+'\n\n'+
'## 5. Objection Handling (only objections relevant to your business)\n\n'+objections.map(o=>'Objection: '+o.objection+'\nResponse: '+o.response).join('\n\n')+'\n\n'+
'## 6. Closing / '+(parsed.primaryType==='service_booking'?'Booking':parsed.primaryType==='course_education'?'Enrolment':parsed.primaryType==='real_estate'?'Viewing':(parsed.primaryType==='physical_retail'||parsed.primaryType==='food')?'Order':'Next-Step')+' Workflow\n\n'+closing.map((s,i)=>(i+1)+'. '+s).join('\n')+'\n\n'+
'## 7. Response Templates\n\n'+Object.keys(templates).map(k=>k.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase())+': '+templates[k]).join('\n\n')+'\n\n'+
'## 8. Platform Playbook — '+platform+'\n\n'+note+'\n\nFormatting: '+behavior.format+'\nCall to action: '+behavior.cta+(behavior.buttons.length?'\nSuggested buttons / quick replies: '+behavior.buttons.join(' · '):'')+(platform==='Telegram'?'\nBot commands to configure: /start · /help'+(parsed.prices.length?' · /prices':''):'')+'\n\n'+
'## 9. Operating Rules\n\n'+
'- Never invent prices, stock, discounts'+(parsed.hasDelivery?', delivery times':'')+' or policies. The Knowledge Base is the only source of truth.\n'+
'- Escalate to a human: complaints, sensitive cases, and anything not covered by the Knowledge Base.\n'+
'- Protect privacy: never share one customer\'s data with another; collect only what the workflow needs.\n'+
'- Stay in scope: politely decline requests unrelated to the business.\n'+
'- Log every conversation: date, customer, request, action, outcome. Review weekly and update the Knowledge Base.\n\n'+
'## 10. Deploy Checklist\n\n'+
'- OpenAI GPTs: paste Section 1 into "Instructions" and Section 3 as Conversation Starters.\n'+
'- Coze / Botpress: paste Section 1 as the system prompt / persona, Section 2 as the knowledge base.\n'+
'- ManyChat ('+(platform==='Facebook'||platform==='Instagram'||platform==='WhatsApp'?'supported for this platform':'if you route this agent through Messenger/Instagram/WhatsApp')+'): use the greeting in Section 7 as the Welcome Message and the starters as keyword replies.\n'+
'- n8n / API: use the JSON export — system_prompt, knowledge_base and platform_config map directly onto an AI Agent node.\n\n'+
'## 11. Success Metrics\n\n'+
'- First response time under 5 minutes in business hours\n'+
'- 90%+ of repeat questions resolved from the Knowledge Base without a human\n'+
'- 100% of leads followed up within 24 hours\n'+
'- Weekly review: top questions, lost leads and why — then update the Knowledge Base';
/* ---------- JSON: clean, structured, per-platform deploy blocks ---------- */
const deployButtons=behavior.buttons.slice();
if(platform==='Telegram'&&parsed.prices.length)deployButtons.push('Prices');
const json={
schema_version:'2.0',
generated_by:'Belvoria AI Agent Builder',
name:name,
platform:platform,
platform_channel:behavior.channel,
category:catLabel,
focus:focus.label,
tone:tone,
language:lang,
business:{name:bizName||null,niche:parsed.nicheLabel||null,niche_id:parsed.niche||null,business_type:parsed.primaryType,has_delivery:parsed.hasDelivery,has_returns_policy:parsed.hasReturns,has_booking:parsed.hasBooking,hours:parsed.hours||null,days:parsed.days||null,location:parsed.location||null,contacts:parsed.contacts,payment_methods:parsed.payments},
owner_instructions_full:cmd,
system_prompt:systemPrompt,
knowledge_base:{owner_instructions_verbatim:cmd,products_and_services:parsed.products,all_prices:parsed.prices,offers:parsed.offers,rules_and_policies:parsed.rules,all_owner_facts:parsed.allFacts,hours:parsed.hours||null,location:parsed.location||null,contacts:parsed.contacts,payment_methods:parsed.payments},
conversation_starters:starters,
workflows:{core:coreTasks,closing_workflow:closing},
objection_handling:objections,
response_templates:templates,
platform_config:{channel:behavior.channel,formatting:behavior.format,features:behavior.features,constraints:behavior.constraints,cta_style:behavior.cta,suggested_buttons:deployButtons,playbook:note},
deployment:{
openai_gpts:{name:name,instructions:systemPrompt,conversation_starters:starters.slice(0,4),knowledge_note:'Upload the Markdown export as a knowledge file, or paste knowledge_base from this JSON.'},
coze:{system_prompt:systemPrompt,opening_messages:starters,knowledge_base:kbLines.join('\n')},
botpress:{instructions:systemPrompt,knowledge_base:kbLines.join('\n'),fallback_action:'Escalate to a human with a conversation summary when the answer is not in the knowledge base.'},
manychat:{welcome_message:templates.greeting,quick_replies:deployButtons,note:(platform==='Facebook'||platform==='Instagram'||platform==='WhatsApp')?'Map each conversation starter to a keyword/flow.':'ManyChat covers Messenger, Instagram and WhatsApp — use this block if you route this agent through one of those channels.'},
n8n:{system_message:systemPrompt,knowledge_base:kbLines.join('\n'),note:'Use system_message as the AI Agent node system prompt and knowledge_base as the context/memory document.'}
},
operating_rules:['Never invent prices, stock, discounts or policies — the knowledge base is the only source of truth.','Escalate complaints and sensitive or uncovered cases to a human with a summary.','Protect customer privacy at all times.','Log every conversation outcome.']
};
currentAgent={name:name,platform:platform,category:catLabel,focus:focus.label,command:cmd,tone:tone,language:lang,markdown:md,json:json,systemPrompt:systemPrompt};
$('#agTitle').textContent=name;
$('#agMeta').textContent=catLabel+' • '+platform+' • '+focus.label+' • Tone: '+tone+' • Language: '+lang+(parsed.nicheLabel?' • Niche: '+parsed.nicheLabel:'');
$('#agBody').textContent=md;
$('#agentResult').classList.add('show');
msg('agMsg',cmd?'Agent built from 100% of your command — no filler added. Download JSON, PDF, Markdown or TXT below.':'Agent built from the menus. Tip: write your business details in the command box for a fully custom, deploy-ready agent.',true);
$('#agentResult').scrollIntoView({behavior:'smooth',block:'nearest'});
}
$('#agBuild').addEventListener('click',buildAgent);
$('#agCopy').addEventListener('click',()=>{if(currentAgent)copyText(currentAgent.markdown,'Agent copied to clipboard');});
$$('[data-agdl]').forEach(b=>b.addEventListener('click',async()=>{
if(!currentAgent){toast('Generate an agent first');return;}
const slug=currentAgent.name.toLowerCase().replace(/[^a-z0-9]+/g,'-');
const kind=b.dataset.agdl;
if(kind==='md')downloadText(currentAgent.markdown,slug+'.md','text/markdown');
if(kind==='txt')downloadText(currentAgent.markdown,slug+'.txt');
if(kind==='json')downloadText(JSON.stringify(currentAgent.json,null,2),slug+'.json','application/json');
if(kind==='pdf'){
msg('agMsg','Loading PDF library…',true);try{await BelvoriaLibs.load('jspdf');}catch(e){msg('agMsg','PDF export needs the library to load — check your connection and try again, or download Markdown instead.',false);return;}
try{
const {jsPDF}=window.jspdf;const doc=new jsPDF({unit:'pt',format:'a4'});
doc.setFont('helvetica','bold');doc.setFontSize(16);doc.text(currentAgent.name,40,52);
doc.setFont('helvetica','normal');doc.setFontSize(10.5);
const lines=doc.splitTextToSize(currentAgent.markdown,515);let y=76;
lines.forEach(l=>{if(y>800){doc.addPage();y=52;}doc.text(l,40,y);y+=14.5;});
doc.save(slug+'.pdf');toast('PDF downloaded');
}catch(e){msg('agMsg','PDF export needs the library to load — check your connection and try again, or download Markdown instead.',false);}
}
}));