/* Belvoria Batch 6 shared helpers — PDF libraries, Worker calls, file helpers,
and the in-browser PDF lock encryptor (Standard security handler R=3/V=1,
40-bit RC4). */
var PDFJS_WORKER_URL='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
function bvPdfLib(){
if(window.PDFLib) return Promise.resolve(window.PDFLib);
return BelvoriaLibs.load('pdflib').then(function(){return window.PDFLib;});
}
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
function bvMammoth(){
if(window.mammoth) return Promise.resolve(window.mammoth);
return BelvoriaLibs.load('mammoth').then(function(){return window.mammoth;});
}
function bvXlsx(){
if(window.XLSX) return Promise.resolve(window.XLSX);
return BelvoriaLibs.load('xlsx').then(function(){return window.XLSX;});
}
function bvJsZip(){
if(window.JSZip) return Promise.resolve(window.JSZip);
return BelvoriaLibs.load('jszip').then(function(){return window.JSZip;});
}
/* Read a File/Blob as a Uint8Array. */
function bvReadBytes(file){
return new Promise(function(res,rej){
var r=new FileReader();
r.onload=function(){res(new Uint8Array(r.result));};
r.onerror=function(){rej(new Error('Could not read that file.'));};
r.readAsArrayBuffer(file);
});
}
/* Render one pdf.js page to a PNG blob (used by Unlock PDF). */
async function bvPagePng(doc,pageNum,scale){
var pg=await doc.getPage(pageNum);
var vp=pg.getViewport({scale:scale||2});
var cv=document.createElement('canvas');
cv.width=Math.floor(vp.width); cv.height=Math.floor(vp.height);
var ctx=cv.getContext('2d');
ctx.fillStyle='#ffffff'; ctx.fillRect(0,0,cv.width,cv.height);
await pg.render({canvasContext:ctx,viewport:vp}).promise;
return new Promise(function(res,rej){
cv.toBlob(function(b){ b?res(b):rej(new Error('Could not render page '+pageNum+'.')); },'image/png');
});
}
/* --- Worker calls (same helpers as Batch 5) --- */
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
async function bvTranco(domain){
var r=await bvTimedFetch('https://tranco-list.eu/api/ranks/domain/'+encodeURIComponent(domain),null,15000);
if(!r.ok) throw new Error('The Tranco list answered HTTP '+r.status+'.');
return await r.json();
}
async function bvRdap(domain){
var r=await bvTimedFetch('https://rdap.org/domain/'+encodeURIComponent(domain),null,15000);
if(!r.ok) throw new Error('RDAP answered HTTP '+r.status+' — the domain may not exist, or its registry does not publish RDAP data.');
var d=await r.json();
var reg=null, exp=null, registrar=null, status=[];
(d.events||[]).forEach(function(ev){
if(ev.eventAction==='registration') reg=ev.eventDate;
if(ev.eventAction==='expiration') exp=ev.eventDate;
});
(d.entities||[]).forEach(function(en){
if((en.roles||[]).indexOf('registrar')>=0&&en.vcardArray&&en.vcardArray[1]){
var props=en.vcardArray[1];
for(var i=0;i<props.length;i++){
if(props[i][0]==='fn'){registrar=props[i][3];break;}
}
}
});
(d.status||[]).forEach(function(s){status.push(s);});
if(!reg) throw new Error('RDAP returned a record for '+domain+' but with no registration date.');
return {registered:reg, expires:exp, registrar:registrar, status:status};
}
function bvCleanDomain(v){
v=(v||'').trim().toLowerCase();
v=v.replace(/^([a-z]+):\/\//,'').replace(/^www\./,'').split('/')[0].split('?')[0].split('#')[0].replace(/\.$/,'');
return v;
}
function bvValidDomain(v){
return /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/.test(v);
}
/* --- PDF lock encryptor (Standard security handler, R=3, V=1, 40-bit RC4) ---
Implemented in the browser so the file never leaves the user's computer.
Verified against pdf.js and pypdf: the right password opens the file,
a wrong password is rejected. Classic 40-bit RC4 stops casual opening
but is NOT strong encryption by modern standards — the Lock PDF page
says so plainly. */
/* Belvoria lock-pdf encryptor — PDF Standard security handler, R=3, V=1,
* 40-bit RC4. Pure JS, no dependencies. Input must be a PDF saved with
* classic xref table + trailer (pdf-lib: save({useObjectStreams:false})).
* Verified: pdf.js opens with the right password, rejects wrong/no password;
* pypdf decrypts and reads the text back.
*
* Fixes baked in (found by testing against pdf.js + pypdf):
* - MD5 is table-driven (an earlier hand-rolled round version was wrong).
* - computeU does the 19 extra RC4 rounds with fileKey XOR i (Algorithm 3.5).
* - encryptStringsInDictPart copies '<<' as a unit (the second '<' is NOT
*   a hex-string start — misreading it replaced whole dicts with one blob).
* - /P is written as an unsigned 32-bit value (as pypdf does).
*/
(function () {
'use strict';
/* ---------- MD5 (RFC 1321, table-driven) ---------- */
function md5(bytes) {
const S = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
const K = [0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee, 0xf57c0faf, 0x4787c62a, 0xa8304613, 0xfd469501,
0x698098d8, 0x8b44f7af, 0xffff5bb1, 0x895cd7be, 0x6b901122, 0xfd987193, 0xa679438e, 0x49b40821,
0xf61e2562, 0xc040b340, 0x265e5a51, 0xe9b6c7aa, 0xd62f105d, 0x02441453, 0xd8a1e681, 0xe7d3fbc8,
0x21e1cde6, 0xc33707d6, 0xf4d50d87, 0x455a14ed, 0xa9e3e905, 0xfcefa3f8, 0x676f02d9, 0x8d2a4c8a,
0xfffa3942, 0x8771f681, 0x6d9d6122, 0xfde5380c, 0xa4beea44, 0x4bdecfa9, 0xf6bb4b60, 0xbebfbc70,
0x289b7ec6, 0xeaa127fa, 0xd4ef3085, 0x04881d05, 0xd9d4d039, 0xe6db99e5, 0x1fa27cf8, 0xc4ac5665,
0xf4292244, 0x432aff97, 0xab9423a7, 0xfc93a039, 0x655b59c3, 0x8f0ccc92, 0xffeff47d, 0x85845dd1,
0x6fa87e4f, 0xfe2ce6e0, 0xa3014314, 0x4e0811a1, 0xf7537e82, 0xbd3af235, 0x2ad7d2bb, 0xeb86d391];
const rol = (x, c) => ((x << c) | (x >>> (32 - c))) | 0;
const add = (x, y) => (x + y) | 0;
const msg = new Uint8Array(((bytes.length + 9 + 63) >> 6 << 6));
msg.set(bytes, 0);
msg[bytes.length] = 0x80;
const bitLen = bytes.length * 8;
for (let i = 0; i < 8; i++) msg[msg.length - 8 + i] = (bitLen / Math.pow(2, i * 8)) & 0xff;
let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
for (let off = 0; off < msg.length; off += 64) {
const M = new Int32Array(16);
for (let i = 0; i < 16; i++) {
M[i] = (msg[off + i * 4] | (msg[off + i * 4 + 1] << 8) | (msg[off + i * 4 + 2] << 16) | (msg[off + i * 4 + 3] << 24)) | 0;
}
let a = a0, b = b0, c = c0, d = d0;
for (let i = 0; i < 64; i++) {
let f, g;
if (i < 16) { f = (b & c) | (~b & d); g = i; }
else if (i < 32) { f = (d & b) | (~d & c); g = (5 * i + 1) % 16; }
else if (i < 48) { f = b ^ c ^ d; g = (3 * i + 5) % 16; }
else { f = c ^ (b | ~d); g = (7 * i) % 16; }
const tmp = d;
d = c;
c = b;
b = add(b, rol(add(add(add(a, f), K[i]), M[g]), S[i]));
a = tmp;
}
a0 = add(a0, a); b0 = add(b0, b); c0 = add(c0, c); d0 = add(d0, d);
}
const out = new Uint8Array(16);
[a0, b0, c0, d0].forEach((v, i) => { for (let j = 0; j < 4; j++) out[i * 4 + j] = (v >>> (j * 8)) & 0xff; });
return out;
}
/* ---------- RC4 ---------- */
function rc4(key, data) {
const S = new Uint8Array(256);
for (let i = 0; i < 256; i++) S[i] = i;
let j = 0;
for (let i = 0; i < 256; i++) {
j = (j + S[i] + key[i % key.length]) & 0xff;
const t = S[i]; S[i] = S[j]; S[j] = t;
}
const out = new Uint8Array(data.length);
let i = 0; j = 0;
for (let n = 0; n < data.length; n++) {
i = (i + 1) & 0xff;
j = (j + S[i]) & 0xff;
const t = S[i]; S[i] = S[j]; S[j] = t;
out[n] = data[n] ^ S[(S[i] + S[j]) & 0xff];
}
return out;
}
/* ---------- Standard security handler, R=3, V=1, 40-bit RC4 ---------- */
const PADDING = new Uint8Array([0x28, 0xbf, 0x4e, 0x5e, 0x4e, 0x75, 0x8a, 0x41, 0x64, 0x00, 0x4e, 0x56, 0xff, 0xfa, 0x01, 0x08, 0x2e, 0x2e, 0x00, 0xb6, 0xd0, 0x68, 0x3e, 0x80, 0x2f, 0x0c, 0xa9, 0xfe, 0x64, 0x53, 0x69, 0x7a]);
function padPassword(pw) {
const bytes = new TextEncoder().encode(pw);
const out = new Uint8Array(32);
for (let i = 0; i < 32; i++) out[i] = i < bytes.length ? bytes[i] : PADDING[i - bytes.length];
return out;
}
function concat() {
let len = 0;
for (let i = 0; i < arguments.length; i++) len += arguments[i].length;
const out = new Uint8Array(len);
let p = 0;
for (let i = 0; i < arguments.length; i++) { out.set(arguments[i], p); p += arguments[i].length; }
return out;
}
function u32le(n) {
const u = n >>> 0;
return new Uint8Array([u & 0xff, (u >> 8) & 0xff, (u >> 16) & 0xff, (u >> 24) & 0xff]);
}
function toHex(bytes) {
let s = '';
for (let i = 0; i < bytes.length; i++) s += bytes[i].toString(16).padStart(2, '0');
return s;
}
function fromHex(hex) {
const out = new Uint8Array(hex.length / 2);
for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
return out;
}
/* Algorithm 3.3 (O entry): MD5(padded owner) + 50x MD5, key = first 5 bytes;
RC4(key, padded user) + 19x RC4(key XOR i). */
function computeO(userPw, ownerPw) {
const owner = ownerPw || userPw;
let digest = md5(padPassword(owner));
for (let i = 0; i < 50; i++) digest = md5(digest);
const key = digest.slice(0, 5);
let enc = rc4(key, padPassword(userPw));
for (let i = 1; i < 20; i++) {
const k = new Uint8Array(5);
for (let j = 0; j < 5; j++) k[j] = key[j] ^ i;
enc = rc4(k, enc);
}
return enc;
}
/* Algorithm 3.2 (file key): MD5(padded user + O + P + fileId), then 50x
MD5(first 5 bytes); file key = first 5 bytes. */
function computeFileKey(userPw, oEntry, pValue, fileId) {
let digest = md5(concat(padPassword(userPw), oEntry, u32le(pValue), fileId));
for (let i = 0; i < 50; i++) digest = md5(digest.slice(0, 5));
return digest.slice(0, 5);
}
/* Algorithm 3.5 (U entry, R>=3): MD5(PADDING+fileId), RC4 with file key,
then 19 more RC4 rounds with fileKey XOR i, then 16 bytes padding. */
function computeU(fileKey, fileId) {
const digest = md5(concat(PADDING, fileId));
let enc = rc4(fileKey, digest);
for (let i = 1; i < 20; i++) {
const k = new Uint8Array(fileKey.length);
for (let j = 0; j < fileKey.length; j++) k[j] = fileKey[j] ^ i;
enc = rc4(k, enc);
}
const out = new Uint8Array(32);
out.set(enc, 0);
return out;
}
/* Algorithm 3.1 (object key): MD5(fileKey + objNum LE + genNum LE)[:10]. */
function objectKey(fileKey, num, gen) {
const data = new Uint8Array(fileKey.length + 5);
data.set(fileKey, 0);
data[fileKey.length] = num & 0xff;
data[fileKey.length + 1] = (num >> 8) & 0xff;
data[fileKey.length + 2] = (num >> 16) & 0xff;
data[fileKey.length + 3] = gen & 0xff;
data[fileKey.length + 4] = (gen >> 8) & 0xff;
return md5(data).slice(0, 10);
}
const latin1 = {
enc: (s) => { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 0xff; return b; },
dec: (b) => { let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return s; },
};
/* Decode a PDF literal string body (escapes) to bytes. */
function decodeLiteralString(s) {
const out = [];
for (let i = 0; i < s.length; i++) {
const c = s[i];
if (c === '\\' && i + 1 < s.length) {
const n = s[i + 1];
if (n >= '0' && n <= '7') {
let oct = '', k = i + 1;
while (k < s.length && k < i + 4 && s[k] >= '0' && s[k] <= '7') { oct += s[k]; k++; }
out.push(parseInt(oct, 8) & 0xff);
i = k - 1;
} else if (n === 'n') { out.push(10); i++; }
else if (n === 'r') { out.push(13); i++; }
else if (n === 't') { out.push(9); i++; }
else if (n === 'b') { out.push(8); i++; }
else if (n === 'f') { out.push(12); i++; }
else if (n === '\n' || n === '\r') { i++; if (n === '\r' && s[i + 1] === '\n') i++; }
else { out.push(n.charCodeAt(0) & 0xff); i++; }
} else {
out.push(c.charCodeAt(0) & 0xff);
}
}
return new Uint8Array(out);
}
/* Encrypt literal strings (...) and hex strings <...> in a dict part.
Names (/...) and dict delimiters << >> are untouched. */
function encryptStringsInDictPart(part, key) {
let out = '';
let i = 0;
while (i < part.length) {
const ch = part[i];
if (ch === '(') {
let depth = 1, j = i + 1, content = '';
while (j < part.length && depth > 0) {
const c = part[j];
if (c === '\\' && j + 1 < part.length) { content += part[j] + part[j + 1]; j += 2; continue; }
if (c === '(') depth++;
if (c === ')') { depth--; if (depth === 0) break; }
content += c; j++;
}
if (depth !== 0) throw new Error('unbalanced literal string');
const bytes = decodeLiteralString(content);
const enc = rc4(key, bytes);
out += '<' + toHex(enc) + '>';
i = j + 1;
} else if (ch === '<') {
// '<<' is a dict delimiter, NOT a hex string — copy both chars.
if (part[i + 1] === '<') { out += '<<'; i += 2; continue; }
let j = i + 1, hex = '';
while (j < part.length && part[j] !== '>') { hex += part[j]; j++; }
if (j >= part.length) throw new Error('unbalanced hex string');
hex = hex.replace(/\s+/g, '');
if (hex.length % 2 === 1) hex += '0';
const bytes = fromHex(hex);
const enc = rc4(key, bytes);
out += '<' + toHex(enc) + '>';
i = j + 1;
} else {
out += ch; i++;
}
}
return out;
}
/* Minimal PDF byte parser: header, xref-table offsets, trailer refs + /ID. */
function parsePdfObjects(bytes) {
const text = latin1.dec(bytes);
const headerEnd = text.indexOf('\n');
const header = text.slice(0, headerEnd + 1);
const sx = text.lastIndexOf('startxref');
if (sx < 0) throw new Error('no startxref');
const xrefOff = parseInt(text.slice(sx + 9).trim().split(/\s/)[0], 10);
const trIdx = text.indexOf('trailer', xrefOff);
if (trIdx < 0) throw new Error('no trailer');
const trailer = text.slice(trIdx + 7);
function trailerRef(name) {
const m = trailer.match(new RegExp('/' + name + '\\s+(\\d+)\\s+(\\d+)\\s+R'));
return m ? { num: parseInt(m[1], 10), gen: parseInt(m[2], 10) } : null;
}
function trailerId() {
const m = trailer.match(/\/ID\s*\[\s*<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*\]/);
return m ? fromHex(m[1]) : null;
}
if (text.slice(xrefOff, xrefOff + 4) !== 'xref') throw new Error('xref table is a stream, not supported');
let pos = xrefOff + 4;
const offsets = {};
while (true) {
const line = text.slice(pos).match(/^\s*(\d+)\s+(\d+)\s*\n/);
if (!line) break;
const first = parseInt(line[1], 10), count = parseInt(line[2], 10);
pos += line[0].length;
for (let i = 0; i < count; i++) {
const entry = text.slice(pos, pos + 20);
const m = entry.match(/^(\d{10}) (\d{5}) ([nf])/);
if (!m) throw new Error('bad xref entry at ' + pos);
if (m[3] === 'n') offsets[first + i] = { offset: parseInt(m[1], 10), gen: parseInt(m[2], 10) };
pos += 20;
}
}
const nums = Object.keys(offsets).map(Number).sort((a, b) => offsets[a].offset - offsets[b].offset);
const objects = nums.map((num) => {
const { offset, gen } = offsets[num];
const endIdx = text.indexOf('endobj', offset);
if (endIdx < 0) throw new Error('object ' + num + ' has no endobj');
const head = text.slice(offset, endIdx);
const hm = head.match(/^(\d+)\s+(\d+)\s+obj\b/);
if (!hm) throw new Error('object ' + num + ' header mismatch: ' + JSON.stringify(head.slice(0, 40)));
return { num, gen, body: head.slice(hm[0].length) };
});
return { header, objects, root: trailerRef('Root'), info: trailerRef('Info'), id: trailerId() };
}
/* Lock a PDF (Uint8Array, classic xref) with a user password (+optional
owner password). Returns a new Uint8Array of the locked PDF. */
function encryptPdf(sourceBytes, userPassword, ownerPassword) {
const parsed = parsePdfObjects(sourceBytes);
const fileId = parsed.id || (() => { const b = new Uint8Array(16); for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256); return b; })();
const P = -4; // all permissions allowed
const oEntry = computeO(userPassword, ownerPassword);
const fileKey = computeFileKey(userPassword, oEntry, P, fileId);
const uEntry = computeU(fileKey, fileId);
const maxNum = Math.max.apply(null, parsed.objects.map(o => o.num));
const encNum = maxNum + 1;
const newObjects = parsed.objects.map((obj) => {
const key = objectKey(fileKey, obj.num, obj.gen);
const body = obj.body;
const sm = body.match(/stream(\r\n|\n)/);
if (!sm) {
return { num: obj.num, gen: obj.gen, body: encryptStringsInDictPart(body, key) };
}
const streamStart = sm.index + sm[0].length;
const endStreamIdx = body.lastIndexOf('endstream');
if (endStreamIdx < 0) throw new Error('stream without endstream in object ' + obj.num);
const dictPart = body.slice(0, sm.index);
const streamData = latin1.enc(body.slice(streamStart, endStreamIdx));
let dataEnd = streamData.length;
if (dataEnd >= 2 && streamData[dataEnd - 2] === 13 && streamData[dataEnd - 1] === 10) dataEnd -= 2;
else if (dataEnd >= 1 && (streamData[dataEnd - 1] === 10 || streamData[dataEnd - 1] === 13)) dataEnd -= 1;
const data = streamData.slice(0, dataEnd);
const encStream = rc4(key, data);
const newBody = encryptStringsInDictPart(dictPart, key) + 'stream\n' + latin1.dec(encStream) + '\nendstream' + body.slice(endStreamIdx + 9);
return { num: obj.num, gen: obj.gen, body: newBody };
});
const pUnsigned = (P >>> 0);
const encDict = '<< /Filter /Standard /V 1 /R 3 /Length 40 /P ' + pUnsigned +
' /O <' + toHex(oEntry) + '> /U <' + toHex(uEntry) + '> >>';
newObjects.push({ num: encNum, gen: 0, body: ' ' + encDict + ' ' });
let out = parsed.header;
const offsets = {};
for (const obj of newObjects) {
offsets[obj.num] = { offset: latin1.enc(out).length, gen: obj.gen };
out += obj.num + ' ' + obj.gen + ' obj' + obj.body + 'endobj\n';
}
const xrefPos = latin1.enc(out).length;
const size = encNum + 1;
let xref = 'xref\n0 ' + size + '\n';
xref += '0000000000 65535 f \n';
for (let n = 1; n < size; n++) {
if (offsets[n]) xref += String(offsets[n].offset).padStart(10, '0') + ' ' + String(offsets[n].gen).padStart(5, '0') + ' n \n';
else xref += '0000000000 65535 f \n';
}
out += xref;
let trailer = 'trailer\n<< /Size ' + size + ' /Root ' + parsed.root.num + ' ' + parsed.root.gen + ' R';
if (parsed.info) trailer += ' /Info ' + parsed.info.num + ' ' + parsed.info.gen + ' R';
trailer += ' /ID [<' + toHex(fileId) + '><' + toHex(fileId) + '>]';
trailer += ' /Encrypt ' + encNum + ' 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF\n';
out += trailer;
return latin1.enc(out);
}
window.bvLockPdf = encryptPdf;
window.bvMd5 = md5;
window.bvRc4 = rc4;
})();