// Alat dasar: penyimpanan, AI, impor file, tanggal, rumus tabel.
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const h=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const iso=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const day=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const add=(s,n)=>{const d=day(s);d.setDate(d.getDate()+n);return iso(d)};
const nice=(s,o={weekday:'long',day:'numeric',month:'long'})=>day(s).toLocaleDateString('en-GB',o);
const short=s=>nice(s,{day:'numeric',month:'short'});
const rp=n=>'Rp'+Math.round(n||0).toLocaleString('id-ID');
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const local={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};

let tt;function toast(msg,act,fn,end){const t=$('#toast');clearTimeout(tt);if(t._end){const e=t._end;t._end=null;e()}
  t.textContent=msg;if(act){const b=document.createElement('button');b.textContent=act;b.className='x';b.onclick=()=>{t._end=null;t.hidden=true;fn()};t.append(b)}
  t._end=end;t.hidden=false;tt=setTimeout(()=>{t.hidden=true;const e=t._end;t._end=null;e&&e()},act?7000:4500)}
function busy(msg,cancel){const b=$('#busy');b.hidden=!msg;if(!msg)return;b.innerHTML=px('ramuan',72)+'<div></div>';b.lastChild.textContent=msg;if(cancel){const c=document.createElement('button');c.textContent='Cancel';c.onclick=cancel;b.append(c)}}

/* ---------- penyimpanan ---------- */
const COLS=['blocks','notes','brews','tasks','events','patients','visits','logs','facts','journal','stats','prefs','pins','drugs','terms','atlas','pet'];
const seen=new WeakMap(),S={},fresh={};COLS.forEach(c=>S[c]=new Map());
const all=c=>[...S[c].values()],one=(c,i)=>S[c].get(i);
let cap={},base=null,mode='load',pend=0,onData=()=>{},onUp=()=>{};
const use=n=>{try{return window.claude?.use?Promise.resolve(claude.use(n)).catch(()=>null):Promise.resolve(null)}catch{return Promise.resolve(null)}};
function sync(){const s=$('#sync');if(!s)return;const[a,b]=mode==='load'?['wait','Connecting']:mode==='off'?['off','Not saved']:mode==='slow'?['wait','Weak signal']:pend?['wait','Saving...']:({auth:['off','Reconnect Google'],offline:['wait','Offline, kept here'],problem:['off','Not uploaded'],up:['wait','Uploading']})[Cloud.state()]||['','Synced'];s.className=a;s.innerHTML='<i></i>'+b}
async function connect(){
  sync();
  for(const n of['mcp','sample','assets','downloads','dictation','tts','desktop'])use(n).then(v=>{cap[n]=v;if(n==='assets'&&v){v.settle=settle;v.owned=ownedUp;v.onup=()=>onUp()}onData()});
  const[db,user]=await Promise.all([use('db'),use('user')]);const id=user&&await user.id().catch(()=>null);
  if(!db||!id){mode='off';COLS.forEach(c=>fresh[c]=true);sync();onData();return}
  base=db.doc('data/users/'+id+'/lists');
  const timer=setTimeout(()=>{if(mode==='load'){mode='slow';sync();onData()}},10000);
  for(const c of COLS)base.collection(c).onSnapshot(s=>{
    S[c]=new Map(s.docs.map(d=>{let o=seen.get(d);if(!o)seen.set(d,o={...d.data(),id:d.id});return[d.id,o]}));
    if(!s.metadata.fromCache||c==='notes'&&s.docs.length)fresh[c]=true;
    if(COLS.every(x=>fresh[x])&&mode!=='on'){clearTimeout(timer);mode='on'}
    sync();onData(c)
  },e=>{clearTimeout(timer);mode='off';sync();onData();toast('Lost the data connection ('+e.code+'). Please reopen the app.')})}
const Q={};
function write(c,id,fn){
  if(mode==='off'&&!base)return Promise.resolve(true);
  const k=c+'/'+id;pend++;sync();
  const run=async()=>{try{await fn()}catch(e){if(e.code!=='unavailable')throw e;await new Promise(r=>setTimeout(r,800+Math.random()*800));await fn()}};
  return Q[k]=(Q[k]||Promise.resolve()).then(run).then(()=>true,e=>{toast(e.code==='quota_exceeded'?'Storage is full. Delete some files or recordings first.':'Could not save: '+(e.message||e.code));return false}).finally(()=>{pend--;sync()})}
const strip=o=>{const d=JSON.parse(JSON.stringify(o));delete d.id;return d};
const ref=(c,id)=>base.collection(c).doc(id);
function gate(){if(mode==='load'||mode==='slow'){toast('One moment, your data is still loading.');return false}return true}
function put(c,o){if(!gate())return null;o={...o,id:o.id||uid()};S[c].set(o.id,o);o._w=write(c,o.id,()=>ref(c,o.id).set(strip({...o,_w:undefined})));onData(c);return o}
function patch(c,id,f){const o=one(c,id);if(!o||!gate())return;S[c].set(id,{...o,...f});const w=write(c,id,()=>ref(c,id).update(strip(f)));onData(c);return w}
function drop(c,id,label,after){const o=one(c,id);if(!o||!gate())return;S[c].delete(id);write(c,id,()=>ref(c,id).delete());onData(c);toast((label||'Item')+' deleted.','Undo',()=>put(c,o),after)}

/* ---------- AI ---------- */
async function ai(msg,prompt,{json,...o}={}){
  if(!cap.sample){toast('AI is still loading. Try again in a moment.');return null}
  const ac=new AbortController();busy(msg,()=>{ac.abort();busy()});
  try{const f=json?cap.sample.json:cap.sample,r=await f(prompt,{signal:ac.signal,...o});if(ac.signal.aborted)return null;
    if(!json&&r.truncated)toast('The answer was cut off because it got too long. Try picking fewer notes.');return json?r:r.text}
  catch(e){if(!ac.signal.aborted&&e.code!=='cancelled')toast(/^(needs_key|ai|refused|offline)$/.test(e.code)?e.message:e.code==='rate_limited'?'You are out of AI quota for now. Try again later.':e.code==='not_granted'?'AI is not allowed for this page yet.':'The brew failed. Try once more, or pick fewer notes.');return null}
  finally{busy()}}
const plain=x=>{const d=new DOMParser().parseFromString(String(x||'').replace(/<(\/?(p|div|li|h\d|tr|blockquote)|br)\b/gi,'\n<$1'),'text/html');return d.body.textContent.replace(/\n{3,}/g,'\n\n').trim()};
const rowsText=r=>(r||[]).map(x=>x.join('\t').trimEnd()).filter(Boolean).join('\n');
const tcache=new Map();
function textOf(n){const k=n.id+(n.updated||'');if(!tcache.has(k))tcache.set(k,n.rows?.length?rowsText(n.rows):plain(n.html));return tcache.get(k)}
/* isi catatan disimpan terpisah (koleksi bodies) dan baru diambil waktu dibuka */
const textD=d=>d.rows?rowsText(d.rows):plain(d.html);
const lenOf=n=>n.len??textOf(n).length,snipOf=n=>n.snip??textOf(n).slice(0,160).replace(/\s+/g,' ');
const digest=d=>{const t=textD(d);return{snip:t.slice(0,160).replace(/\s+/g,' '),len:t.length}};
const nap=m=>new Promise(r=>setTimeout(r,m));
const pool=async(a,k,f)=>{const o=[];let i=0;await Promise.all(Array.from({length:Math.min(k,a.length)},async()=>{while(i<a.length){const j=i++;o[j]=await f(a[j],j)}}));return o};
const idb=(()=>{let d;const open=()=>d=d||new Promise(ok=>{try{const r=indexedDB.open('patches',1);r.onupgradeneeded=()=>r.result.createObjectStore('b');r.onsuccess=()=>ok(r.result);r.onerror=r.onblocked=()=>ok(null)}catch{ok(null)}});
  const op=(m,f)=>open().then(x=>x&&new Promise(ok=>{try{const q=f(x.transaction('b',m).objectStore('b'));q.onsuccess=()=>ok(q.result);q.onerror=()=>ok(null)}catch{ok(null)}}));
  return{get:k=>op('readonly',s=>s.get(k)),set:(k,v)=>op('readwrite',s=>s.put(v,k)),del:k=>op('readwrite',s=>s.delete(k))}})();
const B=new Map();
function remember(id,v,d){B.delete(id);B.set(id,{v,d});if(base){if(B.size>120)B.delete(B.keys().next().value);idb.set(id,{v,d})}}
async function body(n){if(!n.split)return{html:n.html||'',rows:n.rows};if(!n.has)return{html:''};
  let c=B.get(n.id);if(c?.v===n.updated)return c.d;if(!base)return c?.d||{html:''};
  c=await idb.get(n.id);if(c?.v===n.updated){B.set(n.id,c);return c.d}
  let s;for(let i=0;;i++)try{s=await ref('bodies',n.id).get();break}catch(e){if(i>3||!/unavailable|resource_exhausted/.test(e.code))throw e;await nap(600*2**i)}
  if(!s.exists)throw new Error('The text of this note has not arrived yet. Check your internet and try again.');
  const x=s.data(),d=x.rows?{rows:x.rows}:{html:x.html||''};remember(n.id,n.updated,d);return d}
async function addNote(meta,d){if(!gate())return null;const id=uid(),has=!!(d.rows||d.html),m={...meta,...digest(d),id,has,split:1};
  if(has){remember(id,m.updated,d);if(base&&!await write('bodies',id,()=>ref('bodies',id).set(strip(d))))return null}return put('notes',m)}
async function saveBody(id,d,f={}){const o=one('notes',id);if(!o||!gate())return;f={updated:Date.now(),...f,...digest(d),split:1,has:true};if(!o.split){f.html='';if(o.rows)f.rows=[]}
  S.notes.set(id,{...o,...f});remember(id,f.updated,d);onData('notes');
  if(base&&await write('bodies',id,()=>ref('bodies',id).set(strip(d))))await write('notes',id,()=>ref('notes',id).update(strip(f)))}
const dropBody=n=>{B.delete(n.id);idb.del(n.id);if(base&&n.split&&n.has)write('bodies',n.id,()=>ref('bodies',n.id).delete())};
async function context(ns,max=60000){let left=max,cut=0;if(ns.length>40){cut=1;ns=ns.slice(0,40)}const show=ns.length>3;if(show)busy('Opening your notes...');
  const got=await pool(ns,6,n=>body(n).then(textD).catch(()=>{cut++;return''}));if(show)busy();
  const xs=ns.map((n,i)=>({n,t:got[i]})).filter(x=>x.t).sort((a,b)=>a.t.length-b.t.length);
  const out=xs.map((x,i)=>{const share=left/(xs.length-i);let t=x.t;if(t.length>share){cut++;const z=5,l=share/z|0;t=Array.from({length:z},(_,j)=>t.slice(j*(t.length-l)/(z-1)|0).slice(0,l)).join('\n[...]\n')}left-=t.length;return`<catatan judul="${x.n.title||'Quick note'}">\n${t}\n</catatan>`});
  return{text:out.join('\n'),cut,n:xs.length}}
function md(s){ // markdown dari AI jadi HTML aman
  const f=x=>h(x).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(^|\W)\*([^*\s][^*]*)\*/g,'$1<i>$2</i>').replace(/`([^`]+)`/g,'$1');
  let o='',ls=null,tb=null;const end=()=>{if(ls){o+=`</${ls}>`;ls=null}if(tb){o+='<table>'+tb.join('')+'</table>';tb=null}};
  for(const l of String(s).split('\n')){let m;
    if(/^\s*\|/.test(l)){if(ls)end();if(/^[\s|:-]+$/.test(l))continue;const t=tb?'td':'th';(tb=tb||[]).push('<tr>'+l.trim().replace(/^\||\|$/g,'').split('|').map(c=>`<${t}>${f(c.trim())}</${t}>`).join('')+'</tr>');continue}
    if(m=l.match(/^(#{1,4})\s+(.*)/)){end();const n=Math.min(3,m[1].length);o+=`<h${n}>${f(m[2])}</h${n}>`}
    else if(m=l.match(/^\s*([-*•]|\d+[.)])\s+(.*)/)){const t=/\d/.test(m[1])?'ol':'ul';if(ls!==t){end();o+=`<${t}>`;ls=t}o+=`<li>${f(m[2])}</li>`}
    else if(l.trim()&&!/^-{3,}$/.test(l.trim())){end();o+=`<p>${f(l)}</p>`}else if(!l.trim()&&tb)end()}
  end();return o}

/* ---------- pustaka & pembersih ---------- */
const libs={};
const lib=u=>libs[u]=libs[u]||new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>{delete libs[u];no(new Error('A file reader failed to load. Check your internet.'))};document.head.append(s)});
const CDN='https://cdnjs.cloudflare.com/ajax/libs/';
const purify=()=>lib('https://cdn.jsdelivr.net/npm/dompurify@3.5.0/dist/purify.min.js').then(()=>{if(!purify.on){purify.on=1;
  DOMPurify.addHook('uponSanitizeAttribute',(n,d)=>{if(d.attrName==='style')d.attrValue=(d.attrValue.match(/(^|;)\s*(color|background-color|text-align)\s*:\s*[\w#(),.%\s-]+/gi)||[]).join(';').replace(/;;+/g,';').replace(/^;/,'')})}});
const clean=async x=>{await purify();return DOMPurify.sanitize(x,{ALLOWED_TAGS:'p div br span b strong i em u s strike sub sup h1 h2 h3 h4 ul ol li blockquote table thead tbody tr td th a mark font hr pre code'.split(' '),ALLOWED_ATTR:['style','href','color','colspan','rowspan'],ALLOWED_URI_REGEXP:/^https?:/i})};
const paras=t=>t.split(/\n\s*\n+/).map(p=>p.trim()).filter(Boolean).map(p=>'<p>'+h(p).replace(/\n/g,'<br>')+'</p>').join('');

/* ---------- impor file ---------- */
const AUDIO=/^(mp3|m4a|wav|ogg|oga|opus|aac|webm|amr)$/,IMG=/^(png|jpe?g|webp|gif|heic|bmp)$/;
const b64=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=()=>no(r.error);r.readAsDataURL(b)});
async function saveAudio(blob,note){
  if(!gate())throw new Error('Your data is still loading.');
  if(cap.assets){const a=await upload(blob,(note.title||'Recording')+(/mp4/.test(blob.type)?'.m4a':/webm/.test(blob.type)?'.webm':'.mp3'));if(!a)throw new Error(upload.err);return put('notes',{...note,kind:'voice',html:'',audio:{asset:a,type:blob.type||'audio/mpeg'}})}
  const s=await b64(blob),id=uid(),n=Math.ceil(s.length/180000);
  for(let i=0;i<n;i++){const d={d:s.slice(i*180000,(i+1)*180000)};if(base){if(!await write('audio',id+'-'+i,()=>ref('audio',id+'-'+i).set(d)))throw new Error('The recording could not be saved.')}else(S.audio=S.audio||new Map()).set(id+'-'+i,d)}
  return put('notes',{...note,kind:'voice',html:'',audio:{id,n,type:blob.type||'audio/mpeg'}})}
async function loadAudio(a){if(a.asset)return URL.createObjectURL(new Blob([await blobOf(a.asset)],{type:a.type}));let s='';for(let i=0;i<a.n;i++){const d=base?(await ref('audio',a.id+'-'+i).get()).data():S.audio.get(a.id+'-'+i);if(!d)throw new Error('The recording is incomplete.');s+=d.d}
  const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return URL.createObjectURL(new Blob([u],{type:a.type}))}
const dropAudio=a=>{if(a.asset)cap.assets.delete(a.asset).catch(()=>{});else if(base)for(let i=0;i<a.n;i++)write('audio',a.id+'-'+i,()=>ref('audio',a.id+'-'+i).delete())};
async function shrink(blob,max=1600){const u=URL.createObjectURL(blob);try{const im=new Image();im.src=u;await im.decode();const k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(r,'image/jpeg',.82))}finally{URL.revokeObjectURL(u)}}
/* upload masuk antrean dan jalan di belakang (cloud.js). Hasilnya alamat sementara "up:...", diganti id Drive oleh settle */
async function upload(blob,name){if(!cap.assets)return null;try{return await cap.assets.queue(blob,name)}catch(e){upload.err=e.message||'upload failed';return null}}
const isUp=r=>typeof r==='string'&&r.startsWith('up:'),miss=r=>!r||isUp(r)&&!cap.assets?.pending(r);
const usesUp=r=>({notes:all('notes').filter(n=>n.asset===r||n.file===r||n.audio?.asset===r||n.parts?.some(p=>p.id===r)),patients:all('patients').filter(p=>p.files?.some(f=>f.asset===r)),atlas:all('atlas').filter(a=>a.asset===r)});
const ownedUp=r=>mode!=='on'?null:Object.values(usesUp(r)).some(a=>a.length);
function settle(r,id){if(mode!=='on')return null;const u=usesUp(r),w=[];
  for(const n of u.notes)w.push(patch('notes',n.id,{...(n.asset===r?{asset:id||null}:{}),...(n.file===r?{file:id||null,url:id?driveUrl(id):''}:{}),...(n.audio?.asset===r?{audio:id?{...n.audio,asset:id}:null}:{}),...(n.parts?.some(p=>p.id===r)?{parts:id?n.parts.map(p=>p.id===r?{...p,id}:p):null}:{})}));
  for(const p of u.patients)w.push(patch('patients',p.id,{files:id?p.files.map(f=>f.asset===r?{...f,asset:id}:f):p.files.filter(f=>f.asset!==r)}));
  for(const a of u.atlas)w.push(patch('atlas',a.id,{asset:id||''}));
  return w.length?Promise.all(w).then(x=>x.every(v=>v!==false)):null}
async function saveText(meta,html){ // dokumen maksimal 256 KB, jadi teks panjang dipecah
  if(html.length<110000&&new Blob([html]).size<220000)return[await addNote(meta,{html})];
  const t=plain(html),L=70000,n=Math.ceil(t.length/L),o=[];for(let i=0;i<n;i++)o.push(await addNote({...meta,asset:i?null:meta.asset||null,parts:i?null:meta.parts||null,title:`${meta.title} (${i+1}/${n})`,created:meta.created+i},{html:paras(t.slice(i*L,(i+1)*L))}));return o}
/* PDF: dibaca di worker kalau bisa, supaya layar nggak macet */
let pdfW=null,pdfOn;
const pdfReady=()=>pdfOn=pdfOn||(async()=>{await lib(CDN+'pdf.js/3.11.174/pdf.min.js');const U=CDN+'pdf.js/3.11.174/pdf.worker.min.js';
  const port=await new Promise(ok=>{let w;const no=()=>{clearTimeout(t);try{w?.terminate()}catch{}ok(null)},t=setTimeout(no,8000);
    try{w=new Worker(URL.createObjectURL(new Blob([`try{importScripts("${U}");postMessage("pb")}catch(e){postMessage("no")}`],{type:'text/javascript'})));w.onerror=no;w.onmessage=e=>{if(e.data==='pb'){clearTimeout(t);w.onmessage=w.onerror=null;ok(w)}else if(e.data==='no')no()}}catch{no()}});
  if(port)pdfW=new pdfjsLib.PDFWorker({port});else await lib(U)})().catch(e=>{pdfOn=null;throw e});
async function openPdf(data){await pdfReady();return pdfjsLib.getDocument({data,isEvalSupported:false,...(pdfW?{worker:pdfW}:{})}).promise}
async function pdfText(doc,onp){let o='';for(let i=1;i<=doc.numPages;i++){onp(i,doc.numPages);const p=await doc.getPage(i),c=await p.getTextContent();let t='';for(const x of c.items)t+=x.str+(x.hasEOL?'\n':'');if(t.trim())o+=`[p. ${i}]\n${t.trim()}\n\n`;p.cleanup()}return o}
async function pageJpg(doc,i,side,q){const p=await doc.getPage(i),a=p.getViewport({scale:1}),v=p.getViewport({scale:side/Math.max(a.width,a.height)}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;
  await p.render({canvasContext:c.getContext('2d'),viewport:v,background:'#fff',intent:'print'}).promise;const b=await new Promise(r=>c.toBlob(r,'image/jpeg',q)),o={blob:b,w:c.width,h:c.height,W:a.width,H:a.height};c.width=c.height=0;p.cleanup();return o}
function jpgPdf(ps){const enc=new TextEncoder,out=[],off=[];let n=0;const w=x=>{if(typeof x==='string')x=enc.encode(x);out.push(x);n+=x.length},obj=s=>{off.push(n);w(off.length+' 0 obj\n'+s)};
  w('%PDF-1.4\n');obj('<</Type/Catalog/Pages 2 0 R>>\nendobj\n');obj(`<</Type/Pages/Count ${ps.length}/Kids[${ps.map((_,i)=>3+3*i+' 0 R').join(' ')}]>>\nendobj\n`);
  ps.forEach((p,i)=>{const k=3+3*i,W=p.W.toFixed(2),H=p.H.toFixed(2),s=`q ${W} 0 0 ${H} 0 0 cm /I Do Q`;obj(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Contents ${k+1} 0 R/Resources<</XObject<</I ${k+2} 0 R>>>>>>\nendobj\n`);obj(`<</Length ${s.length}>>\nstream\n${s}\nendstream\nendobj\n`);
    obj(`<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.b.length}>>\nstream\n`);w(p.b);w('\nendstream\nendobj\n')});
  const x=n;w(`xref\n0 ${off.length+1}\n0000000000 65535 f \n${off.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${off.length+1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);return new Blob(out,{type:'application/pdf'})}
/* PDF besar: salinan ringan (halaman jadi gambar), dipecah per 26 MB */
async function compact(doc,say){const parts=[];let ps=[],z=0;const end=async()=>{const id=await upload(jpgPdf(ps));if(!id)throw new Error(upload.err);parts.push({id,n:ps.length});ps=[];z=0};
  try{for(let i=1;i<=doc.numPages;i++){say(i,doc.numPages);const p=await pageJpg(doc,i,1800,.72);p.b=new Uint8Array(await p.blob.arrayBuffer());p.blob=null;ps.push(p);z+=p.b.length;if(z>26e6)await end()}if(ps.length)await end();return parts}
  catch(e){parts.forEach(p=>cap.assets.delete(p.id).catch(()=>{}));throw e}}
const blobOf=id=>cap.assets.blob(id);
const driveUrl=id=>isUp(id)?'':`https://drive.google.com/file/d/${id}/view`;
/* PDF besar dibuka per potongan, jadi nggak perlu diunduh semua */
async function openAsset(id,size){if(size>12e6&&!await cap.assets.cached(id))try{await pdfReady();return await new Promise((ok,no)=>{const t=new pdfjsLib.PDFDataRangeTransport(size,null);t.requestDataRange=(a,z)=>cap.assets.range(id,a,z).then(b=>t.onDataRange(a,b),no);
  pdfjsLib.getDocument({range:t,length:size,rangeChunkSize:524288,disableAutoFetch:true,disableStream:true,isEvalSupported:false,...(pdfW?{worker:pdfW}:{})}).promise.then(ok,no)})}catch(e){if(/auth|offline/.test(e.code))throw e}
  return openPdf(new Uint8Array(await(await blobOf(id)).arrayBuffer()))}
async function scanPages(n,src){if(n.kind==='image')return[src||await blobOf(n.asset)];const doc=await openPdf(new Uint8Array(await(src||await blobOf(n.parts?n.parts[0].id:n.asset)).arrayBuffer())),o=[];
  try{for(let i=1;i<=Math.min(20,doc.numPages);i++)o.push((await pageJpg(doc,i,1400,.8)).blob);return o}finally{doc.destroy()}}
const zipLib=()=>lib(CDN+'jszip/3.10.1/jszip.min.js');
const xmlText=(x,tag)=>[...new DOMParser().parseFromString(x,'application/xml').getElementsByTagName(tag)].map(e=>e.textContent);
const BIGF=150e6;
/* ZIP dibaca langsung dari disk, satu file isi per giliran: ZIP berukuran GB nggak perlu dimuat sekaligus */
async function zipList(file){const u8=async(a,n)=>new Uint8Array(await file.slice(a,a+n).arrayBuffer());
  const tl=Math.min(file.size,65557),t=await u8(file.size-tl,tl),dv=new DataView(t.buffer);let e=-1;for(let i=t.length-22;i>=0;i--)if(dv.getUint32(i,true)===0x06054b50){e=i;break}if(e<0)throw new Error('this zip file is damaged or not a zip');
  let n=dv.getUint16(e+10,true),sz=dv.getUint32(e+12,true),off=dv.getUint32(e+16,true);
  if((n===0xffff||sz===0xffffffff||off===0xffffffff)&&e>=20&&dv.getUint32(e-20,true)===0x07064b50){const z=await u8(Number(dv.getBigUint64(e-12,true)),56),zv=new DataView(z.buffer);if(zv.getUint32(0,true)===0x06064b50){sz=Number(zv.getBigUint64(40,true));off=Number(zv.getBigUint64(48,true))}}
  const cd=await u8(off,sz),v=new DataView(cd.buffer),dec=new TextDecoder(),out=[];
  for(let p=0;p+46<=cd.length&&v.getUint32(p,true)===0x02014b50;){const fl=v.getUint16(p+8,true),m=v.getUint16(p+10,true),nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true);let cs=v.getUint32(p+20,true),us=v.getUint32(p+24,true),lo=v.getUint32(p+42,true);
    for(let x=p+46+nl,xe=x+xl;x+4<=xe;){const id=v.getUint16(x,true),l=v.getUint16(x+2,true);if(id===1){let q=x+4;if(us===0xffffffff){us=Number(v.getBigUint64(q,true));q+=8}if(cs===0xffffffff){cs=Number(v.getBigUint64(q,true));q+=8}if(lo===0xffffffff)lo=Number(v.getBigUint64(q,true))}x+=4+l}
    const name=dec.decode(cd.subarray(p+46,p+46+nl));out.push({name,dir:name.endsWith('/'),enc:fl&1,m,cs,us,lo});p+=46+nl+xl+cl}
  return out}
async function zipBlob(file,f){const hd=new DataView(await file.slice(f.lo,f.lo+30).arrayBuffer());if(hd.getUint32(0,true)!==0x04034b50)throw new Error('this part of the zip is damaged');
  const a=f.lo+30+hd.getUint16(26,true)+hd.getUint16(28,true),raw=file.slice(a,a+f.cs);if(f.m===0)return raw;if(f.m!==8)throw new Error('packed in a way this app cannot open');
  return new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob()}
async function importFile(file,ctx,depth=0){
  const name=file.name||'file',ext=(name.match(/\.([^.]+)$/)||[])[1]?.toLowerCase()||'',title=name.replace(/\.[^.]+$/,''),now=Date.now();
  const meta={block:ctx.block||'',part:ctx.part||'',topic:ctx.topic||'',title,kind:'file',ext,size:file.size,created:now,updated:now};
  let pct=null,last='';const say=m=>{if(ctx.stop)throw new Error('cancelled');last=m;busy((ctx.pre||'')+m+(pct!=null&&pct<1?` (uploading ${Math.round(pct*100)}%)`:''),()=>{ctx.stop=1})};say('Reading '+name+'...');
  /* upload jalan di belakang sambil teksnya dibaca */
  const bg=b=>upload(b,name,p=>{pct=p;try{say(last||name)}catch{}});let early=null;const startUp=()=>early??=(cap.assets?bg(file):Promise.resolve(null));
  const drop1=pr=>pr?.then(id=>id&&cap.assets.delete(id).catch(()=>{}));
  const storeOnly=async why=>{if(!cap.assets)throw new Error(why||'this file type is not supported yet');if(!early)say(name);const id=await startUp();if(!id)throw new Error(upload.err);
    if(!put('notes',{...meta,...(ext==='pdf'?{asset:id}:{file:id,url:driveUrl(id)}),html:''})){drop1(early);throw new Error('your data is still loading')}ctx.ok++;if(why)(ctx.info||ctx.bad).push(name+': '+why)};
  if(file.size>BIGF&&cap.assets?.list){let q;try{q=(await cap.assets.list()).usage}catch{}if(q?.maxBytes&&file.size>q.maxBytes-q.bytes)throw new Error(`not enough space in your Google Drive (${((q.maxBytes-q.bytes)/1e9).toFixed(1)} GB free)`)}
  const same=n=>n.size===file.size&&n.ext===ext&&(n.title===title||n.title.startsWith(title+' (')||n.title.startsWith(title+': '));
  const bare=all('notes').filter(n=>/^(file|sheet)$/.test(n.kind)&&miss(n.asset)&&!n.parts&&miss(n.file)&&same(n)&&!all('notes').some(x=>x.block===n.block&&(!miss(x.asset)||x.parts||!miss(x.file))&&same(x))).sort((a,b)=>a.title.localeCompare(b.title,undefined,{numeric:true}))[0];
  if(bare&&cap.assets){const id=await upload(file,name);if(!id)throw new Error(upload.err);await patch('notes',bare.id,ext==='pdf'?{asset:id}:{file:id,url:driveUrl(id)});ctx.back=(ctx.back||0)+1;ctx.ok++;return}
  const keep=async()=>{if(!cap.assets)return;const id=await startUp();if(id){meta.file=id;meta.url=driveUrl(id)}else ctx.bad.push(name+': text saved, but not the file ('+upload.err+')')};
  if(all('notes').some(n=>n.size===file.size&&n.ext===ext&&n.block===meta.block&&(n.part||'')===meta.part&&(n.title===title||n.title.startsWith(title+' (')||n.title.startsWith(title+': '))))throw new Error('already imported');
  if(ext==='zip'){
    if(depth)throw new Error('zip inside a zip');const ZMAX=3000,skip=f=>f.dir||/__MACOSX|(^|\/)\./.test(f.name);let fs,get;
    if(typeof DecompressionStream==='function'){say('Opening '+name+'...');fs=(await zipList(file)).filter(f=>!skip(f));get=f=>zipBlob(file,f)}
    else{if(file.size>300e6)throw new Error('this browser is too old to open big zip files. Update it or use Chrome');await zipLib();const z=await JSZip.loadAsync(file);fs=Object.values(z.files).filter(f=>!skip(f));get=f=>f.async('blob')}
    const locked=fs.filter(f=>f.enc);if(locked.length)ctx.bad.push(`${name}: ${locked.length} password-protected files were skipped`);fs=fs.filter(f=>!f.enc);
    if(fs.length>ZMAX)ctx.bad.push(`${name}: only the first ${ZMAX} files were taken`);
    let k=0;for(const f of fs.slice(0,ZMAX)){if(ctx.stop)break;k++;try{const dir=f.name.split('/').slice(-2,-1)[0],sub={...ctx,topic:dir||title,ok:0,pre:`${ctx.pre||''}${k}/${fs.length} `};
      say(`${f.name.split('/').pop()}: unzipping...`);await importFile(new File([await get(f)],f.name.split('/').pop()),sub,1);ctx.ok+=sub.ok;if(sub.stop)ctx.stop=1}catch(e){if(e.message==='cancelled')ctx.stop=1;else ctx.bad.push(f.name+': '+e.message)}}return}
  if(file.size>BIGF)return storeOnly('saved as a file. It is too big to read the text inside, so search finds it by name');
  if(AUDIO.test(ext)||(file.type||'').startsWith('audio/')){const T={mp3:'audio/mpeg',m4a:'audio/mp4',wav:'audio/wav',ogg:'audio/ogg',opus:'audio/ogg',webm:'audio/webm',aac:'audio/aac'};await saveAudio(file.type?file:new Blob([file],{type:T[ext]||'audio/mpeg'}),meta);ctx.ok++;return}
  if(IMG.test(ext)){let s;try{s=await shrink(file)}catch{throw new Error('this image format cannot be read, save it as JPG')}
    const pic=await upload(s,name);if(cap.assets&&!pic)throw new Error(upload.err);const n=put('notes',{...meta,kind:'image',asset:pic,html:''});if(!n)throw new Error('your data is still loading');ctx.scans.push({n,src:s});ctx.ok++;return}
  let html='';
  if(ext==='pdf'){const fast=cap.assets&&(!ctx.light||file.size<=8e6),up=fast?bg(file.type==='application/pdf'?file:new Blob([file],{type:'application/pdf'})):null;let doc;
    try{doc=await openPdf(new Uint8Array(await file.arrayBuffer()))}catch(e){if(up&&!ctx.stop){early=up;return storeOnly('saved as a file. Its text could not be read')}drop1(up);throw e}try{
    const text=await pdfText(doc,(i,n)=>say(`${name}: page ${i} of ${n}`));html=paras(text);
    if(cap.assets){let why='';if(fast){if(pct!=null&&pct<1)say(name+': text read');meta.asset=await up;if(!meta.asset)why=upload.err}
      else try{meta.parts=await compact(doc,(i,n)=>say(`${name}: light copy, page ${i} of ${n}`))}catch(e){if(ctx.stop)throw e;why=e.message}
      if(why)ctx.bad.push(name+': text saved, but not the file ('+why+')')}
    const scan=text.length<doc.numPages*60,n=(await saveText(meta,html))[0];if(!n)throw new Error('it could not be saved');if(scan)ctx.scans.push({n,src:file});ctx.ok++;return}catch(e){drop1(up);throw e}finally{doc.destroy()}}
  startUp();try{
  if(ext==='docx'){await lib(CDN+'mammoth/1.6.0/mammoth.browser.min.js');html=await clean((await mammoth.convertToHtml({arrayBuffer:await file.arrayBuffer()})).value)}
  else if(ext==='epub'){await zipLib();const z=await JSZip.loadAsync(file);const P=new DOMParser(),opf=Object.keys(z.files).find(f=>/\.opf$/i.test(f));let list=[];
    if(opf){const x=P.parseFromString(await z.file(opf).async('string'),'application/xml'),dir=opf.replace(/[^/]*$/,''),m={};for(const i of x.getElementsByTagNameNS('*','item'))m[i.getAttribute('id')]=i.getAttribute('href');for(const i of x.getElementsByTagNameNS('*','itemref')){let p=m[i.getAttribute('idref')]||'';try{p=decodeURIComponent(p)}catch{}list.push(dir+p)}}
    if(!list.length)list=Object.keys(z.files).filter(f=>/\.x?html?$/i.test(f)).sort();
    for(const f of list){const e=z.file(f);if(e)html+=await clean(P.parseFromString(await e.async('string'),'text/html').body.innerHTML)}}
  else if(ext==='pptx'){await zipLib();const z=await JSZip.loadAsync(file);const num=f=>+f.match(/(\d+)\.xml$/)[1];
    for(const f of Object.keys(z.files).filter(f=>/^ppt\/slides\/slide\d+\.xml$/.test(f)).sort((a,b)=>num(a)-num(b))){const x=new DOMParser().parseFromString(await z.file(f).async('string'),'application/xml');const ps=[...x.getElementsByTagName('a:p')].map(p=>[...p.getElementsByTagName('a:t')].map(t=>t.textContent).join('')).filter(s=>s.trim());html+=`<h3>Slide ${num(f)}</h3>`+ps.map(p=>`<p>${h(p)}</p>`).join('')}}
  else if(/^(xlsx|xls|csv|tsv|ods)$/.test(ext)){await lib(CDN+'xlsx/0.18.5/xlsx.full.min.js');const w=XLSX.read(await file.arrayBuffer(),{type:'array'});await keep();
    for(const s of w.SheetNames){let r=XLSX.utils.sheet_to_json(w.Sheets[s],{header:1,raw:false,defval:''});if(!r.length)continue;let k=600;if(r.length>k||r.some(x=>x.length>26))ctx.bad.push(`${name}: table "${s}" was cut to 600 rows and 26 columns`);
      r=r.slice(0,k).map(x=>x.slice(0,26).map(String));while(new Blob([JSON.stringify(r)]).size>220000)r=r.slice(0,r.length*.8|0);
      if(!await addNote({...meta,kind:'sheet',title:w.SheetNames.length>1?`${title}: ${s}`:title},{rows:r}))throw new Error('your data is still loading')}ctx.ok++;return}
  else if(/^(html?|xhtml)$/.test(ext))html=await clean(await file.text());
  else if(ext==='md')html=md(await file.text());
  else if(/^(doc|ppt)$/.test(ext))return storeOnly('saved as a file. Old format: save it as .'+ext+'x if you want its text searchable');
  else{const t=file.size>40e6?'\u0000':await file.text();if(/\u0000|\uFFFD{3}/.test(t.slice(0,4000)))return storeOnly();html=ext==='rtf'?paras(t.replace(/\\par[d]?/g,'\n').replace(/\{\\\*[^}]*\}|\\[a-z]+-?\d* ?|[{}]/g,'')):paras(t)}
  }catch(e){if(ctx.stop||/still loading|cancelled/.test(e.message))throw e;return storeOnly('saved as a file. Its text could not be read')}
  if(!plain(html))return storeOnly();await keep();
  if(!(await saveText(meta,html))[0])throw new Error('your data is still loading');ctx.ok++}
async function readScans(list){let ok=0;
  for(const{n,src}of list){busy('Preparing '+n.title+'...');let bs;try{bs=await scanPages(n,src)}catch(e){busy();toast(e.message);break}let t='';for(let i=0;i<bs.length;i+=4){const r=await ai(`Reading the text in ${n.title} (${Math.min(i+4,bs.length)}/${bs.length})...`,'Salin semua tulisan di gambar ini apa adanya, urut, dalam markdown. Pertahankan judul, daftar, dan tabel. Untuk diagram tulis labelnya dan hubungannya secara singkat. Kalau ada kata yang nggak terbaca tulis [tidak terbaca], jangan ditebak. Balas isinya saja.',{images:bs.slice(i,i+4)});if(r===null)break;t+=r+'\n\n'}
    if(t){const old=(await body(one('notes',n.id)||n)).html||'';await saveBody(n.id,{html:(old+md(t)).slice(0,200000)});ok++}else break}
  if(ok)toast(`Images or scans read: ${ok}. Double-check the result, especially numbers.`)}

/* ---------- Google Drive (cuma baca) ---------- */
const GD='Google Drive',GMSG={needs_reauth:'Google Drive needs you to sign in again: the Claude version of this app.',server_not_connected:'Google Drive is not connected. Connect it in the Claude version of this app.',server_not_found:'Google Drive is not connected. Connect it in the Claude version of this app.',selection_required:'You have more than one Google Drive connected. Choose one when Claude asks, then try again.',not_in_manifest:'This app is not allowed to read your Google Drive. Reopen the app and choose Allow.',approval_required:'Google Drive needs your OK. Try again and choose Allow.',consent_required:'Google Drive needs your OK. Try again and choose Allow.',blocked_by_policy:'Google Drive is not available to this app.',response_too_large:'This file is too big to show inside the app.',cancelled:'Stopped.'};
async function drive(tool,input,o){if(!cap.mcp)throw new Error('Google Drive is not available here. ');
  for(let i=0;;i++)try{return await cap.mcp.callTool(GD,tool,input,o)}catch(e){if(e.retryable&&!i){await nap(Math.min(8000,e.retryAfterMs||900+Math.random()*900));continue}throw new Error(GMSG[e.code]||(/held_export|tool_error/.test(e.code)&&e.message)||'Google Drive did not answer. Try again in a moment.')}}
const pay=r=>{let p=r?.payload??r?.structuredContent;if(typeof p==='string')try{p=JSON.parse(p)}catch{}return p||{}};
async function driveBlob(id){const r=await drive('download_file_content',{fileId:id},{cache:false}),p=pay(r),b=(r.content||[]).map(c=>c?.resource?.blob).find(Boolean)||p.content;
  let s;try{s=atob(String(b||'').replace(/-/g,'+').replace(/_/g,'/').replace(/\s/g,''))}catch{}if(!s)throw new Error('Google Drive did not send this file.');const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new Blob([u],{type:p.mimeType||'application/pdf'})}
const driveText=async id=>md(String(pay(await drive('read_file_content',{fileId:id})).fileContent||'').replace(/\\([-.*_()[\]{}#+!~>|`\\])/g,'$1'));
const FOLDER='application/vnd.google-apps.folder',PDF='application/pdf';
const driveReads=m=>/google-apps\.(document|presentation|spreadsheet)$|pdf$|msword|officedocument|opendocument|^image\/(png|jpe?g)$|^text\//.test(m||'');
const driveExt=f=>(f.fileExtension||{document:'Google Doc',spreadsheet:'Google Sheet',presentation:'Google Slides'}[(f.mimeType||'').split('google-apps.')[1]]||(f.mimeType||'file').split('/').pop().split('.').pop()).slice(0,20);

/* ---------- rumus tabel ---------- */
const colName=i=>String.fromCharCode(65+i);
function calc(rows,r,c,seen=new Set()){const raw=String(rows[r]?.[c]??'');if(raw[0]!=='=')return raw;const key=r+','+c;if(seen.has(key))return'#LOOP';seen=new Set(seen).add(key);
  const val=a=>{const m=a.match(/^([A-Z])(\d+)$/);return calc(rows,m[2]-1,m[1].charCodeAt()-65,seen)};
  const num=v=>{if(String(v)[0]==='#')throw v;return v===''?0:isNaN(v)?(()=>{throw'#VALUE'})():+v};
  const T=raw.slice(1).toUpperCase().replace(/\s/g,'').match(/[A-Z]\d+(?::[A-Z]\d+)?|[A-Z]+|\d+(?:\.\d+)?|[-+*\/(),;^]|./g)||[];let i=0;
  const F={SUM:a=>a.reduce((x,y)=>x+y,0),AVERAGE:a=>a.length?F.SUM(a)/a.length:0,MIN:a=>Math.min(...a),MAX:a=>Math.max(...a),COUNT:a=>a.length};
  const atom=()=>{const t=T[i++];if(t==='-')return-pow();if(t==='('){const v=ex();if(T[i++]!==')')throw'#FORMULA';return v}
    if(F[t]&&T[i++]==='('){const a=[];while(T[i]!==')'){if(i>=T.length)throw'#FORMULA';const m=T[i].match(/^([A-Z])(\d+):([A-Z])(\d+)$/);if(m){i++;for(let y=m[2]-1;y<Math.min(m[4],rows.length);y++)for(let x=m[1].charCodeAt()-65;x<=m[3].charCodeAt()-65;x++){const v=calc(rows,y,x,seen);if(v[0]==='#')throw v;if(v!==''&&!isNaN(v))a.push(+v)}}else a.push(ex());if(/[,;]/.test(T[i]))i++}i++;return F[t](a)}
    if(/^[A-Z]\d+$/.test(t))return num(val(t));if(/^\d/.test(t))return+t;throw'#FORMULA'};
  const pow=()=>{let v=atom();if(T[i]==='^'){i++;v=v**pow()}return v},mul=()=>{let v=pow();while(T[i]==='*'||T[i]==='/'){const o=T[i++],w=pow();if(o==='/'&&!w)throw'#DIV0';v=o==='*'?v*w:v/w}return v},ex=()=>{let v=mul();while(T[i]==='+'||T[i]==='-')v=T[i++]==='+'?v+mul():v-mul();return v};
  try{const v=ex();if(i<T.length)throw'#FORMULA';return String(Math.round(v*1e8)/1e8)}catch(e){return typeof e==='string'?e:'#FORMULA'}}

/* ---------- kalender keluar & kontak ---------- */
const stampT=(d,t)=>d.replace(/-/g,'')+'T'+(t||'08:00').replace(':','')+'00';
const plus1=(d,t)=>{const x=day(d);const[a,b]=(t||'08:00').split(':').map(Number);x.setHours(a+1,b);return[iso(x),String(x.getHours()).padStart(2,'0')+':'+String(x.getMinutes()).padStart(2,'0')]};
function ics(evs){const e=s=>String(s||'').replace(/[\\;,]/g,'\\$&').replace(/\n/g,'\\n'),now=new Date().toISOString().replace(/[-:]|\.\d+/g,'');
  return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Patches Brewery//ID',...evs.flatMap(v=>['BEGIN:VEVENT','UID:'+v.id+'@patches-brewery','DTSTAMP:'+now,'DTSTART:'+stampT(v.date,v.time),'DTEND:'+stampT(...plus1(v.date,v.time)),'SUMMARY:'+e(v.title),...(v.note?['DESCRIPTION:'+e(v.note)]:[]),...(v.rule?['RRULE:'+v.rule]:[]),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+e(v.title),'TRIGGER:-PT'+(v.remind||0)+'M','END:VALARM','END:VEVENT']),'END:VCALENDAR'].join('\r\n')}
const gcal=v=>'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(v.title)+'&dates='+stampT(v.date,v.time)+'/'+stampT(...plus1(v.date,v.time))+(v.rule?'&recur=RRULE:'+encodeURIComponent(v.rule):'');
const wa=p=>'https://wa.me/'+String(p).replace(/\D/g,'').replace(/^0/,'62');
function vcf(t){return t.replace(/\r?\n[ \t]/g,'').split(/BEGIN:VCARD/i).slice(1).map(c=>{const g=k=>(c.match(new RegExp('^(?:item\\d+\\.)?'+k+'[^:\\n]*:(.*)$','im'))||[])[1]?.trim()||'';let name=g('FN');if(/^FN[^:]*QUOTED-PRINTABLE/im.test(c))try{name=decodeURIComponent(name.replace(/=([0-9A-F]{2})/gi,'%$1'))}catch{}return{name,phone:g('TEL').replace(/[^\d+]/g,'')}}).filter(c=>c.name)}
async function save(filename,data){if(!cap.downloads)return toast('Downloads are not available here. Try opening the app in a browser.');try{await cap.downloads.save({filename,data})}catch(e){toast('The file was not saved: '+(e.message||e.code))}}
