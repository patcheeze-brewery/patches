// Penyimpanan versi mandiri: login Google + folder "Patches' Brewery" di Google Drive pemilik.
// Tiap device menulis file datanya sendiri (s.<device>.<bagian>), lalu semua file digabung: yang paling baru menang.
const Cloud=(()=>{
const CID=(window.PB_CONFIG||{}).clientId||'',SCOPE='https://www.googleapis.com/auth/drive.file';
const API='https://www.googleapis.com/drive/v3/',UP='https://www.googleapis.com/upload/drive/v3/files';
const ls={get(k){try{return localStorage.getItem('pbg-'+k)}catch{return null}},set(k,v){try{v==null?localStorage.removeItem('pbg-'+k):localStorage.setItem('pbg-'+k,v)}catch{}}};
const ss={get(k){try{return sessionStorage.getItem('pbg-'+k)}catch{return null}},set(k,v){try{sessionStorage.setItem('pbg-'+k,v)}catch{}}};
const wait=m=>new Promise(r=>setTimeout(r,m)),fail=(code,message)=>Object.assign(new Error(message),{code});

/* ---------- login ---------- */
const HOME=location.origin+location.pathname.replace(/index\.html$/,'');
let tok=null;try{tok=JSON.parse(ls.get('tok'))}catch{}
const live=()=>!!tok&&tok.exp>Date.now()+60000;
function loginUrl(prompt){const state=crypto.randomUUID();ss.set('state',state);ss.set('hash',location.hash);
  const p=new URLSearchParams({client_id:CID,redirect_uri:HOME,response_type:'token',scope:SCOPE,state});if(prompt)p.set('prompt',prompt);if(ls.get('mail')&&prompt!=='select_account')p.set('login_hint',ls.get('mail'));
  return'https://accounts.google.com/o/oauth2/v2/auth?'+p}
async function login(prompt){dispatchEvent(new Event('pagehide'));await wait(60);await saving.catch(()=>{});location.assign(loginUrl(prompt))}
let note='';
(function back(){const h=new URLSearchParams(location.hash.slice(1));if(!h.has('state'))return;const ok=h.get('state')===ss.get('state');ss.set('state','');ss.set('quiet',Date.now());
  if(ok&&h.get('access_token')){if((h.get('scope')||'').split(' ').includes(SCOPE)){tok={a:h.get('access_token'),exp:Date.now()+(+h.get('expires_in')||3600)*1000};ls.set('tok',JSON.stringify(tok));ls.set('in','1')}else note='Please tick the Google Drive box on the Google screen, so the app has a place to save your notes.'}
  else if(ok&&h.get('error')){ss.set('quiet',Date.now());if(!/interaction|login|consent|account_selection/.test(h.get('error')))note=h.get('error')==='access_denied'?'You closed the Google screen before finishing.':'Google could not sign you in ('+h.get('error')+').'}
  history.replaceState(null,'',HOME+(ss.get('hash')||''))})();
const quiet=()=>CID&&navigator.onLine&&!live()&&ls.get('in')&&Date.now()-(+ss.get('quiet')||0)>300000;

/* ---------- simpanan di device ---------- */
let dbp;const open=()=>dbp=dbp||new Promise((ok,no)=>{const r=indexedDB.open('patches-cloud',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(fail('storage','This browser does not allow the app to store data. Leave private mode and try again.'))});
const kv=async(m,f)=>{const d=await open();return new Promise((ok,no)=>{const t=d.transaction('kv',m),q=f(t.objectStore('kv'));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(fail('quota_exceeded','This device has no storage space left.'))})};
const kset=(k,v)=>kv('readwrite',s=>s.put(v,k)),kget=k=>kv('readonly',s=>s.get(k)),kdel=k=>kv('readwrite',s=>s.delete(k));

/* ---------- panggilan Drive ---------- */
async function api(url,o={},tries=5){if(!live()){status();throw fail('auth','Tap the button at the top right to reconnect Google.')}
  for(let i=0;;i++){let r;try{r=await fetch(url.startsWith('http')?url:API+url,{...o,headers:{Authorization:'Bearer '+tok.a,...o.headers}})}catch(e){if(e.name==='AbortError')throw e;if(i<1&&navigator.onLine){await wait(800);continue}throw fail('offline','You are offline. This opens again when the internet is back.')}
    if(r.ok||r.status===308)return r;let why='';try{why=(await r.json()).error?.errors?.[0]?.reason||''}catch{}
    if(r.status===401){tok=null;ls.set('tok',null);status();throw fail('auth','Tap the button at the top right to reconnect Google.')}
    if(/storageQuotaExceeded/.test(why))throw fail('quota_exceeded','Your Google Drive is full.');
    if((r.status===429||r.status>=500||/ateLimit/.test(why))&&i<tries){await wait(Math.min(30000,700*2**i)+Math.random()*500);continue}
    throw fail(r.status===404?'missing':'drive','Google Drive refused this ('+r.status+(why?', '+why:'')+').')}}
async function list(q,fields){let o=[],t='';do{const r=await(await api('files?'+new URLSearchParams({q,pageSize:1000,spaces:'drive',fields:`nextPageToken,files(${fields})`,...(t?{pageToken:t}:{})}))).json();o=o.concat(r.files||[]);t=r.nextPageToken}while(t);return o}
let dirs=null,dirp=null;
const folder=async(key,name,parent)=>{const f=(await list(`mimeType='application/vnd.google-apps.folder' and trashed=false and appProperties has { key='pb' and value='${key}' }`,'id,createdTime')).sort((a,b)=>a.createdTime<b.createdTime?-1:1)[0];if(f)return f.id;
  return(await(await api('files?fields=id',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,mimeType:'application/vnd.google-apps.folder',appProperties:{pb:key},...(parent?{parents:[parent]}:{})})})).json()).id};
const places=()=>dirs?Promise.resolve(dirs):dirp=dirp||(async()=>{const root=await folder('root',"Patches' Brewery"),d={root,files:await folder('files','Files',root),data:await folder('data','App data (do not edit)',root)};dirs=d;await kset('dirs',d);return d})().finally(()=>dirp=null);
async function putJson(name,text){const f=idx[name],T={'Content-Type':'application/json'};
  if(f)try{const r=await(await api(`${UP}/${f.id}?uploadType=media&fields=id,modifiedTime`,{method:'PATCH',headers:T,body:text})).json();idx[name]={id:r.id,m:r.modifiedTime};return}catch(e){if(e.code!=='missing')throw e;delete idx[name]}
  const make=async()=>{const b='pb'+Math.random().toString(36).slice(2),meta={name,parents:[(await places()).data],appProperties:{pb:'d'}};
    return(await api(UP+'?uploadType=multipart&fields=id,modifiedTime',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+b},body:`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${text}\r\n--${b}--`})).json()};
  let r;try{r=await make()}catch(e){if(e.code!=='missing')throw e;dirs=null;await kdel('dirs');r=await make()}idx[name]={id:r.id,m:r.modifiedTime}}
const getJson=async id=>(await api(`files/${id}?alt=media`)).json();
const trash=id=>api('files/'+id,{method:'PATCH',headers:{'Content-Type':'application/json'},body:'{"trashed":true}'}).catch(e=>{if(e.code!=='missing')throw e});

/* ---------- catatan: gabungan semua device ---------- */
let dev='',idx={},last='',full=0,ready=false,saving=Promise.resolve();
const W={},own={},dirty=new Set(),out=new Map(),subs={},outV={};
const col=c=>W[c]=W[c]||new Map();
const hash=s=>{let n=0;for(const c of s)n=(n*31+c.charCodeAt())>>>0;return n};
const shardOf=(c,id)=>c==='notes'?'notes-'+hash(id)%16:c==='brews'?'brews-'+hash(id)%8:c;
function merge(c,docs){let ch=false;const m=col(c);for(const id in docs){const e=docs[id],o=m.get(id);if(!o||e.t>o.t){m.set(id,e);ch=true}}return ch}
const seenDoc=new WeakMap();
const snap=c=>({metadata:{fromCache:false},docs:[...col(c)].filter(([,e])=>!e.x).map(([id,e])=>{let o=seenDoc.get(e);if(!o)seenDoc.set(e,o={id,data:()=>JSON.parse(JSON.stringify(e.d))});return o})});
function emit(c){if(!ready||!subs[c])return;if(typeof pend!=='undefined'&&pend>0)return void setTimeout(()=>emit(c),200);subs[c].forEach(f=>f(snap(c)))}
/* tulis ke device dulu (gabung per 40 ms), baru ke Drive */
let batch=null;const keep=new Set();
function store(s){keep.add(s);dirty.add(s);return batch=batch||(saving=(async()=>{await wait(40);const a=[...keep];keep.clear();batch=null;await kv('readwrite',st=>{for(const s of a)st.put(own[s],'own:'+s);return st.put([...dirty],'dirty')})})())}
async function put(c,id,d,x){const m=col(c),o=m.get(id),s=shardOf(c,id),e={t:Math.max(Date.now(),(o?.t||0)+1),...(x?{x:1}:{d})};m.set(id,e);const w=own[s]=own[s]||{c,docs:{}};w.docs[id]={t:e.t,...(x?{x:1}:{d})};const p=store(s);later();return p}
const SIDE=/^(bodies|audio)$/;
function docRef(c,id){
  if(!SIDE.test(c))return{set:d=>put(c,id,d),update:f=>put(c,id,{...(col(c).get(id)?.d||{}),...f}),delete:()=>put(c,id,null,1),get:async()=>{const e=col(c).get(id);return{exists:!!e&&!e.x,data:()=>e.d}}};
  const n=`b.${c}.${id}`,queue=async v=>{out.set(n,v);outV[n]=(outV[n]||0)+1;await kset('out:'+n,v);later()};
  return{set:d=>queue(JSON.stringify(d)),delete:()=>queue(null),async get(){
    if(out.has(n)){const v=out.get(n);return{exists:v!==null,data:()=>JSON.parse(v)}}
    if(!idx[n]&&live())await pull().catch(()=>{});if(!idx[n]){if(!live()||!navigator.onLine)throw fail('offline','This text is not on this device yet. Connect to the internet and try again.');return{exists:false}}
    const d=await getJson(idx[n].id);return{exists:true,data:()=>d}}}}
/* kirim perubahan: isi catatan dulu, lalu daftar */
let pushT=0,pushing=null,again=false,problem='';
const later=(ms=2500)=>{clearTimeout(pushT);pushT=setTimeout(()=>push().catch(()=>{}),ms);status()};
function push(){if(pushing){again=true;return pushing}if(!ready||!live()||!navigator.onLine){status();return Promise.resolve()}
  return pushing=(async()=>{const jobs=[...out.keys()];let i=0;await Promise.all(Array.from({length:Math.min(4,jobs.length)},async()=>{while(i<jobs.length){const n=jobs[i++],v=out.get(n),k=outV[n];if(v===undefined)continue;
      if(v===null){if(idx[n]){await trash(idx[n].id);delete idx[n]}}else await putJson(n,v);if(outV[n]===k){out.delete(n);await kdel('out:'+n)}}}));
    for(const s of[...dirty]){const w=own[s];dirty.delete(s);try{for(const id in w.docs)if((col(w.c).get(id)?.t||0)>w.docs[id].t)delete w.docs[id];await putJson(`s.${dev}.${s}`,JSON.stringify(w))}catch(e){dirty.add(s);throw e}}
    await kv('readwrite',st=>{st.put(idx,'idx');return st.put([...dirty],'dirty')});problem=''})().catch(e=>{problem=e.code==='auth'||e.code==='offline'?'':e.message;if(problem)later(30000);throw e}).finally(()=>{pushing=null;status();if(again){again=false;later(1000)}})}
/* ambil perubahan dari device lain */
let pulling=null;
function pull(all){return pulling=pulling||(async()=>{const whole=all||!last||Date.now()-full>864e5;let q="trashed=false and appProperties has { key='pb' and value='d' }";if(!whole)q+=` and modifiedTime > '${new Date(Date.parse(last)-120000).toISOString()}'`;
    const fs=await list(q,'id,name,modifiedTime'),news=[],best={};for(const f of fs)if(!best[f.name]||f.modifiedTime>best[f.name].modifiedTime)best[f.name]=f;
    for(const n in best){const f=best[n],o=idx[n];if(o&&o.m>=f.modifiedTime)continue;if(n.startsWith('s.')&&!n.startsWith(`s.${dev}.`))news.push(f);else idx[n]={id:f.id,m:f.modifiedTime}}
    let i=0;const ch=new Set();await Promise.all(Array.from({length:Math.min(6,news.length)},async()=>{while(i<news.length){const f=news[i++],w=await getJson(f.id);if(!w?.c||!w.docs)continue;if(merge(w.c,w.docs))ch.add(w.c);await kset('st:'+f.name,w);idx[f.name]={id:f.id,m:f.modifiedTime}}}));
    if(whole)full=Date.now();last=fs.reduce((a,f)=>f.modifiedTime>a?f.modifiedTime:a,last);await kv('readwrite',st=>{st.put({last,full},'mark');return st.put(idx,'idx')});ch.forEach(emit);problem='';return ch.size})().catch(e=>{if(e.code!=='auth'&&e.code!=='offline')problem=e.message;throw e}).finally(()=>{pulling=null;status()})}

/* ---------- status dan layar masuk ---------- */
const state=()=>!navigator.onLine?'offline':!live()?'auth':problem?'problem':out.size||dirty.size||pushing||[...JOBS.values()].some(j=>!j.err)?'up':'ok';
const status=()=>{if(typeof sync==='function')try{sync()}catch{}};
function gate(){if(document.getElementById('gate'))return;const e=document.createElement('div');e.id='gate';e.innerHTML=`<section class="p"><h1>Patches' Brewery</h1><p>Your notes, files and calendar are kept in your own Google Drive, in a folder called "Patches' Brewery".</p><p class="soft">The app can only open files it saved itself. It cannot see the rest of your Drive.</p><p role="alert" id="gnote"></p><div>${CID?'<button class="go" id="gin">Sign in with Google</button>':'<p><b>Setup is not finished.</b> The Google client ID still has to go into config.js.</p>'}</div></section>`;
  document.body.append(e);e.querySelector('#gnote').textContent=note;const b=e.querySelector('#gin');if(b)b.onclick=()=>login('select_account')}
document.addEventListener('click',e=>{if(e.target.closest?.('#sync')&&ready&&!live()&&CID){e.stopImmediatePropagation();e.preventDefault();login()}},true);

let begun=null;
const begin=()=>begun=begun||(async()=>{
  if(quiet()){ss.set('quiet',Date.now());location.assign(loginUrl('none'));return new Promise(()=>{})}
  if(!ls.get('in')||(!live()&&!await kget('acct'))){gate();return new Promise(()=>{})}
  if(live())try{const a=(await(await api('about?fields=user(permissionId,emailAddress)')).json()).user,old=await kget('acct');if(old&&old!==a.permissionId)await wipe();await kset('acct',a.permissionId);ls.set('mail',a.emailAddress)}catch(e){if(!await kget('acct')){note=e.message;gate();return new Promise(()=>{})}}
  const keys=await kv('readonly',s=>s.getAllKeys()),vals=await kv('readonly',s=>s.getAll());keys.forEach((k,i)=>{const v=vals[i];if(k==='dev')dev=v;else if(k==='idx')idx=v;else if(k==='mark'){last=v.last;full=v.full}else if(k==='dirs')dirs=v;else if(k==='dirty')v.forEach(s=>dirty.add(s));
    else if(k.startsWith('own:')){own[k.slice(4)]=v;merge(v.c,v.docs)}else if(k.startsWith('st:'))merge(v.c,v.docs);else if(k.startsWith('out:'))out.set(k.slice(4),v)});
  if(!dev){dev=crypto.randomUUID().slice(0,8);await kset('dev',dev)}
  navigator.storage?.persist?.().catch(()=>{});
  const go=()=>{if(ready)return;ready=true;Object.keys(subs).forEach(emit);later(500)};
  if(last)go();
  const first=async()=>{try{await pull();go()}catch(e){if(!ready){status();if(e.code!=='auth')setTimeout(first,5000)}}};first();
  const tick=()=>{if(document.hidden||!ready)return;if(quiet()&&![...JOBS.values()].some(j=>j.vol&&!j.done||j.keeping)&&document.body.dataset.v&&!document.querySelector('dialog[open],#view')&&!/INPUT|TEXTAREA/.test(document.activeElement?.tagName)){ss.set('quiet',Date.now());return login('none')}if(live()&&navigator.onLine){pull().catch(()=>{});if(out.size||dirty.size)push().catch(()=>{})}status()};
  setInterval(tick,30000);document.addEventListener('visibilitychange',()=>{if(document.hidden)push().catch(()=>{});else tick()});addEventListener('online',tick);addEventListener('offline',status);
  return true})();
async function wipe(){for(const j of [...JOBS.values()])await forget(j);await ut(['m','b'],'readwrite',(m,b)=>{m.clear();return b.clear()}).catch(()=>{});await kv('readwrite',s=>s.clear());try{for(const k of await caches.keys())if(k==='pb-files')await caches.delete(k)}catch{}await new Promise(ok=>{const r=indexedDB.deleteDatabase('patches');r.onsuccess=r.onerror=r.onblocked=ok})}
async function signOut(){if((out.size||dirty.size||JOBS.size)&&!confirm('Some changes or files have not reached Google Drive yet and will be lost. Sign out anyway?'))return;await wipe();for(const k of['tok','in','mail','ai','gem','model'])ls.set(k,null);try{localStorage.removeItem('pb-name');localStorage.removeItem('pb-ask')}catch{}location.replace(HOME)}

/* ---------- file asli ---------- */
const MB=1024*1024;
/* satu potongan lewat XHR supaya persennya jalan terus. Putus kalau 90 detik nggak ada gerakan */
const putPart=(u,part,range,onp,job={})=>new Promise(ok=>{const x=new XMLHttpRequest();let t;const end=v=>{clearTimeout(t);job.x=null;ok(v)},alive=()=>{clearTimeout(t);t=setTimeout(()=>{x.abort();end(null)},90000)};
  x.open('PUT',u);x.setRequestHeader('Content-Range',range);x.upload.onprogress=e=>{alive();onp?.(e.loaded)};
  x.onload=()=>end({status:x.status,range:x.getResponseHeader('Range')||'',json:()=>JSON.parse(x.responseText||'{}')});x.onerror=x.onabort=()=>end(null);job.x=x;alive();x.send(part)});
/* tidur sebentar, tapi langsung bangun begitu app dibuka lagi atau internet balik */
const wakers=new Set(),lull=ms=>new Promise(r=>{const f=()=>{clearTimeout(t);wakers.delete(f);r()},t=setTimeout(f,ms);wakers.add(f)}),nudge=()=>[...wakers].forEach(f=>f());
async function openUp(blob,name){const type=blob.type||'application/octet-stream',go=async()=>api(UP+'?uploadType=resumable&fields=id',{method:'POST',headers:{'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Type':type,'X-Upload-Content-Length':String(blob.size)},body:JSON.stringify({name:name||'File '+new Date().toISOString().slice(0,16).replace('T',' '),parents:[(await places()).files],appProperties:{pb:'f'}})});
  let r;try{r=await go()}catch(e){if(e.code!=='missing')throw e;dirs=null;await kdel('dirs');r=await go()}const u=r.headers.get('Location');if(!u)throw fail('drive','Google Drive did not start the upload.');return u}
/* job.u = alamat sesi upload (berlaku sekitar seminggu, tanpa login). Google yang ingat sudah sampai byte ke berapa */
async function send(blob,job,onp){
  const size=blob.size,at=x=>{const g=/-(\d+)$/.exec(x.range);return g?+g[1]+1:null},chk=()=>{if(job.stop)throw fail('cancelled','Cancelled.')};let a=0,ch=16*MB,bad=0,stall=0,fresh=0,ask=!!job.u;
  for(;;){chk();
    if(!job.u){if(++fresh>4)throw fail('drive','Google Drive keeps closing this upload.');job.u=await openUp(blob,job.name);await job.save?.();a=0;ask=false}
    const z=Math.min(size,a+ch),t0=Date.now(),x=ask?await putPart(job.u,new Blob([]),`bytes */${size}`,null,job):await putPart(job.u,blob.slice(a,z),size?`bytes ${a}-${z-1}/${size}`:'bytes */0',l=>onp?.(Math.min(1,(a+l)/size)),job);chk();
    if(x&&(x.status===200||x.status===201)){onp?.(1);const id=x.json().id;remember(id,blob);return id}
    if(x?.status===308){const was=a,p=at(x);if(ask){a=p??a;ask=false;bad=0;onp?.(a/size);continue}a=p??z;if(a>was)stall=0;else if(++stall>6)throw fail('drive','The upload got stuck.');if(a>was&&Date.now()-t0<8000&&ch<128*MB)ch*=2;bad=0;onp?.(a/size);continue}
    if(x&&(x.status===404||x.status===410)){job.u=null;continue}
    if(x&&x.status===403)throw fail('quota_exceeded','Google Drive refused the file. It may be full.');
    if(x&&x.status<500&&x.status!==429){job.u=null;if(fresh>3)throw fail('drive','Google Drive refused the file ('+x.status+').');continue}
    ch=Math.max(8*MB,ch/2);ask=true;await lull(Math.min(60000,1000*2**++bad))}}

/* ---------- antrean upload: disimpan di device, jalan di belakang, lanjut sendiri setelah app dibuka lagi ---------- */
let udb;const uopen=()=>udb=udb||new Promise((ok,no)=>{const r=indexedDB.open('patches-up',1);r.onupgradeneeded=()=>{r.result.createObjectStore('m');r.result.createObjectStore('b')};r.onsuccess=()=>ok(r.result);r.onerror=()=>{udb=null;no(fail('storage','No storage'))}});
const ut=async(st,m,f)=>{const d=await uopen();return new Promise((ok,no)=>{const t=d.transaction(st,m),q=f(...st.map(s=>t.objectStore(s)));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error||fail('storage','No storage'))})};
const JOBS=new Map(),PRE='up:',qid=r=>String(r||'').startsWith(PRE)?r.slice(3):'';
/* satu file cuma dikerjakan satu tab */
const hold=(id,o={})=>!navigator.locks?Promise.resolve(()=>{}):new Promise(ok=>{navigator.locks.request('pb-up-'+id,o,l=>l?new Promise(r=>ok(r)):ok(null)).catch(()=>ok(()=>{}))});
const saveJob=j=>j.vol||j.gone?Promise.resolve():ut(['m'],'readwrite',s=>s.put({id:j.id,name:j.name,size:j.size,t:j.t,u:j.u||'',done:j.done||''},j.id)).catch(()=>{});
const tell=()=>{status();try{assets.onup?.()}catch{}};
async function forget(j){j.gone=1;j.stop=1;j.x?.abort();JOBS.delete(j.id);await j.kept?.catch(()=>{});await ut(['m','b'],'readwrite',(m,b)=>{m.delete(j.id);return b.delete(j.id)}).catch(()=>{});j.free?.();j.fin?.();tell()}
const mkJob=o=>{const j={p:0,...o};j.end=new Promise(r=>j.fin=r);j.save=()=>saveJob(j);JOBS.set(j.id,j);return j};
async function link(j){if(!j.done||j.lk||j.gone)return;j.lk=1;try{const p=assets.settle?.(PRE+j.id,j.done);if(p&&await p)await forget(j)}finally{j.lk=0}}
async function run(j){j.run=1;j.err='';tell();try{
    const blob=j.blob||await ut(['b'],'readonly',b=>b.get(j.id));if(!blob){assets.settle?.(PRE+j.id,'');return void await forget(j)}
    j.done=await send(blob,j,p=>{j.p=p;tell()});j.p=1;j.blob=null;await j.kept?.catch(()=>{});await j.save();await ut(['b'],'readwrite',b=>b.delete(j.id)).catch(()=>{});j.fin();await link(j)}
  catch(e){if(!j.gone){if(/^(auth|offline)$/.test(e.code)||!navigator.onLine)j.next=Date.now()+4000;else if(e.name==='NotReadableError'||e.name==='NotFoundError')j.err='The file moved or changed. Import it again.';else j.err=e.message||'The upload failed.'}}
  finally{j.run=0;tell();awake();pump()}}
function pump(){if(!ready||!live()||!navigator.onLine)return;const now=Date.now(),L=[...JOBS.values()];let n=L.filter(j=>j.run).length;
  for(const j of L.filter(j=>!j.run&&!j.done&&!j.err&&!j.gone&&(j.next||0)<=now).sort((a,b)=>a.size-b.size)){if(n>=2)break;n++;run(j)}awake()}
/* file dari sesi sebelumnya atau tab yang sudah ditutup */
let adopting=0;async function adopt(){if(adopting||!ready)return;adopting=1;try{for(const m of await ut(['m'],'readonly',s=>s.getAll())){if(JOBS.has(m.id))continue;const own=assets.owned?.(PRE+m.id);if(own==null)break;const free=await hold(m.id,{ifAvailable:true});if(!free)continue;
    if(JOBS.has(m.id)||!await ut(['m'],'readonly',s=>s.get(m.id))){free();continue}const j=mkJob({...m,free});if(!own){if(j.done&&live())await trash(j.done).catch(()=>{});await forget(j)}}}catch{}finally{adopting=0}tell();pump()}
/* layar jangan mati sendiri selama ada upload: layar mati = app dibekukan */
let wl=null,wlp=0;async function awake(){const want=!document.hidden&&[...JOBS.values()].some(j=>j.run);if(want&&!wl&&!wlp&&navigator.wakeLock){wlp=1;try{wl=await navigator.wakeLock.request('screen');wl.addEventListener('release',()=>wl=null)}catch{}wlp=0}else if(!want&&wl){wl.release().catch(()=>{});wl=null}}
let beat=0;setInterval(()=>{if(!ready)return;for(const j of JOBS.values())if(j.done)link(j);if(beat++%8===0)adopt();else pump()},4000);
document.addEventListener('visibilitychange',()=>{awake();if(!document.hidden){nudge();adopt()}});addEventListener('online',()=>{for(const j of JOBS.values())j.next=0;nudge();pump()});
addEventListener('beforeunload',e=>{if([...JOBS.values()].some(j=>j.vol&&!j.done||j.keeping))e.preventDefault()});
const assets={
  /* balikin alamat sementara "up:..." yang langsung bisa dibuka di device ini; diganti id Drive begitu selesai */
  async queue(blob,name){const id=crypto.randomUUID(),j=mkJob({id,name:name||'',size:blob.size,t:Date.now(),blob});j.free=await hold(id);
    let room=true;try{const e=await navigator.storage.estimate();room=blob.size<(e.quota-e.usage)*.8}catch{}
    if(room){j.keeping=1;j.kept=ut(['m','b'],'readwrite',(m,b)=>{b.put(blob,id);return m.put({id,name:j.name,size:j.size,t:j.t,u:j.u||'',done:''},id)}).then(()=>{if(!j.gone&&!j.run)j.blob=null;return saveJob(j)},()=>{j.vol=1}).finally(()=>{j.keeping=0});if(blob.size<150e6)await j.kept}else j.vol=1;
    tell();pump();if(j.vol&&[...JOBS.values()].some(o=>o!==j&&o.vol&&!o.done))await j.end;return PRE+id},
  jobs:()=>[...JOBS.values()].filter(j=>!j.done).map(j=>({id:j.id,name:j.name,size:j.size,p:j.p,run:!!j.run,err:j.err||'',vol:!!j.vol})),
  pending:r=>JOBS.has(qid(r)),kick(){for(const j of JOBS.values())link(j);pump()},
  retry(id){const j=JOBS.get(id);if(j){j.err='';j.next=0;pump();tell()}},
  async cancel(id){const j=JOBS.get(id);if(!j)return;assets.settle?.(PRE+id,'');await forget(j)},
  async blob(id){const q=qid(id);if(q){const b=JOBS.get(q)?.blob||await ut(['b'],'readonly',s=>s.get(q)).catch(()=>null);if(b)return b;if(JOBS.get(q)?.done)return assets.blob(JOBS.get(q).done);throw fail('waiting','This file is still uploading from another device. If it never arrives, import it again.')}
    try{const c=await caches.open('pb-files'),r=await c.match('/pb/'+id);if(r)return r.blob()}catch{}const b=await(await api(`files/${id}?alt=media`)).blob();remember(id,b);return b},
  async range(id,a,z){const r=await api(`files/${id}?alt=media`,{headers:{Range:`bytes=${a}-${z-1}`}}),b=new Uint8Array(await r.arrayBuffer());return r.status===206||b.length===z-a?b:b.slice(a,z)},
  cached:async id=>{if(qid(id))return true;try{return!!await(await caches.open('pb-files')).match('/pb/'+id)}catch{return false}},
  async list(){const q=(await(await api('about?fields=storageQuota')).json()).storageQuota||{};return{usage:{bytes:+q.usage||0,maxBytes:+q.limit||0}}},
  async delete(id){const q=qid(id);if(!q)return trash(id);const j=JOBS.get(q);if(!j)return;const d=j.done;await forget(j);if(d)await trash(d)}};
async function remember(id,b){if(b.size>40e6)return;try{const c=await caches.open('pb-files');await c.put('/pb/'+id,new Response(b));const k=await c.keys();for(const x of k.slice(0,Math.max(0,k.length-60)))await c.delete(x)}catch{}}

/* ---------- AI: kunci sendiri, atau salin-tempel ---------- */
const MODELS=[['gemini-3.8-flash','Gemini Flash (free)'],['gemini-3.5-flash-lite','Gemini Flash-Lite (free, simpler)'],['claude-opus-5-5','Claude Opus 5.5 (paid, best)'],['claude-haiku-5-5','Claude Haiku 5.5 (paid, cheapest)']];
/* model yang dipilih menentukan layanannya; kalau kuncinya kosong, pakai layanan yang ada kuncinya */
const isGem=m=>m.startsWith('gemini');
function aiPick(){const g=ls.get('gem'),c=ls.get('ai'),m=ls.get('model')||MODELS[0][0];if(!g&&!c)return null;if(isGem(m)?g:c)return{key:isGem(m)?g:c,model:m};return g?{key:g,model:MODELS[0][0]}:{key:c,model:MODELS[3][0]}}
const b64=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=()=>no(r.error);r.readAsDataURL(b)});
async function askGem({key,model},prompt,{signal,images,json}){
  const parts=[];for(const b of images||[])parts.push({inline_data:{mime_type:b.type||'image/jpeg',data:await b64(b)}});parts.push({text:prompt});
  const order=[model,...MODELS.map(m=>m[0]).filter(m=>isGem(m)&&m!==model)];let last;
  for(const m of order)for(let i=0;;i++){let r;try{r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+m+':generateContent',{method:'POST',signal,headers:{'content-type':'application/json','x-goog-api-key':key},body:JSON.stringify({contents:[{role:'user',parts}],generationConfig:{maxOutputTokens:32000,...(json?{responseMimeType:'application/json'}:{})}})})}catch(e){if(e.name==='AbortError')throw e;throw fail('offline','The AI could not be reached. Check your internet.')}
    const j=await r.json().catch(()=>({}));
    if(r.ok){const c=j.candidates?.[0],text=(c?.content?.parts||[]).filter(x=>x.text&&!x.thought).map(x=>x.text).join(''),why=c?.finishReason;if(!text){if(why==='MAX_TOKENS')throw fail('ai','The answer got too long. Try picking fewer notes.');throw fail('refused','The AI declined to answer this one. Try other notes.')}return{text,truncated:why==='MAX_TOKENS'}}
    const msg=j.error?.message||'',st=r.status;
    if(st===401||st===403||/api.?key/i.test(msg))throw fail('ai','Your Gemini key was not accepted. If you just made it, wait a minute. Otherwise check it in Options.');
    if(st>=500&&i<1){await wait(1500);continue}
    last=st===429?fail('quota','The free Gemini limit is used up for now. Wait a minute, or try again tomorrow.'):fail('ai','The AI answered with an error ('+st+'). '+msg.slice(0,160));
    if(st===429||st===404||st>=500)break;throw last}
  throw last}
async function ask(prompt,{signal,images,json}={}){const pk=aiPick();if(!pk){if(images?.length)throw fail('needs_key','Reading scans and photos needs an AI key. A Gemini key is free: add one in Options.');if(!signal)throw fail('needs_key','No key');return byHand(prompt,signal)}
  if(isGem(pk.model))try{return await askGem(pk,prompt,{signal,images,json})}catch(e){if(e.code==='quota'&&signal&&!images?.length&&!signal.aborted)return byHand(prompt,signal,e.message+' You can still do it by hand:');throw e.code==='quota'?fail('ai',e.message):e}
  const key=pk.key,model=pk.model,opus=model.includes('opus'),content=[];for(const b of images||[])content.push({type:'image',source:{type:'base64',media_type:b.type||'image/jpeg',data:await b64(b)}});content.push({type:'text',text:prompt});
  for(let i=0;;i++){let r;try{r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',signal,headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2026-10-21','anthropic-dangerous-direct-browser-access':'true',...(opus?{'anthropic-beta':'server-side-fallback-2026-07-01'}:{})},body:JSON.stringify({model,max_tokens:16000,output_config:{effort:'medium'},...(opus?{fallbacks:'default'}:{}),messages:[{role:'user',content}]})})}catch(e){if(e.name==='AbortError')throw e;throw fail('offline','The AI could not be reached. Check your internet.')}
    const j=await r.json().catch(()=>({}));if(r.ok){if(j.stop_reason==='refusal')throw fail('refused','The AI declined to answer this one. Try other notes.');return{text:(j.content||[]).filter(x=>x.type==='text').map(x=>x.text).join(''),truncated:j.stop_reason==='max_tokens'}}
    if((r.status===529||r.status>=500)&&i<2){await wait(1500*2**i);continue}
    const m=j.error?.message||'';throw fail('ai',r.status===401?'Your Claude API key was not accepted. Check it in Options.':/credit/i.test(m)?'Your Claude API account has no credit left.':r.status===429?'Too many AI requests right now. Wait a minute and try again.':'The AI answered with an error ('+r.status+'). '+m.slice(0,160))}}
const byHand=(prompt,signal,note)=>new Promise((ok,no)=>{const d=document.createElement('dialog');d.innerHTML=`<form class="p" method="dialog"><h2>Brew with any AI app</h2>${note?`<p>${note}</p>`:''}<ol><li>Copy the request. It already contains your notes.</li><li>Paste it into Claude or another AI app and send it.</li><li>Copy the whole answer and paste it here.</li></ol><div><button type="button" class="go" data-k="copy">Copy the request</button></div><textarea aria-label="The AI answer" placeholder="Paste the answer here" style="min-height:140px"></textarea><p class="soft">To skip these steps, add a free Gemini key in Options.</p><div class="row"><button type="button" class="go" data-k="ok">Use this answer</button><button type="button" data-k="no">Cancel</button></div></form>`;document.body.append(d);
  const end=f=>{d.remove();f()},stop=()=>end(()=>no(fail('cancelled','Cancelled')));d.oncancel=e=>{e.preventDefault();stop()};signal?.addEventListener('abort',()=>d.isConnected&&stop());d.querySelector('form').onsubmit=e=>e.preventDefault();
  d.onclick=async e=>{const b=e.target.closest('[data-k]'),t=d.querySelector('textarea');if(!b)return;if(b.dataset.k==='copy'){try{await navigator.clipboard.writeText(prompt);b.textContent='Copied'}catch{t.value=prompt;t.select();b.textContent='Copy the selected text, then clear the box'}}else if(b.dataset.k==='no')stop();else if(t.value.trim())end(()=>ok({text:t.value.trim(),truncated:false}));else t.focus()};d.showModal()});
const sample=(p,o)=>ask(p,o);
sample.json=async(p,o)=>{const t=(await ask(p,{...o,json:1})).text,a=t.indexOf('{'),z=t.lastIndexOf('}');try{return JSON.parse(t.slice(a,z+1))}catch{throw fail('ai','The answer was not complete. Try again, or pick fewer notes.')}};
sample.limits=async()=>({images:aiPick()?20:0});

/* ---------- suara, dikte, unduhan ---------- */
let spk=null;const tts=window.speechSynthesis?{speak:t=>new Promise((ok,no)=>{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang=/\b(yang|dan|adalah|dengan|untuk|pada)\b/i.test(t)?'id-ID':'en-US';spk?.({code:'replaced'});spk=no;u.onend=()=>{if(spk===no)spk=null;ok()};u.onerror=()=>no({code:'failed'});speechSynthesis.speak(u)}),stop(){const s=spk;spk=null;speechSynthesis.cancel();s?.({code:'replaced'})}}:null;
const SR0=window.SpeechRecognition||window.webkitSpeechRecognition;let fin=()=>{},sta=()=>{},rec0=null;
const dictation=SR0?{onFinal:f=>fin=f,onState:f=>sta=f,start:async()=>{const r=rec0=new SR0();r.lang='id-ID';r.continuous=true;r.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)fin({text:e.results[i][0].transcript.trim()})};r.onend=()=>sta({state:'idle'});r.onstart=()=>sta({state:'listening'});r.start()},stop:()=>rec0?.stop()}:null;
const downloads={save:async({filename,data})=>{const u=URL.createObjectURL(data instanceof Blob?data:new Blob([data])),a=document.createElement('a');a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}};
const coll=c=>({doc:id=>docRef(c,id),onSnapshot(f){(subs[c]=subs[c]||[]).push(f);if(ready)setTimeout(()=>f(snap(c)),0)}});
const db={doc:()=>({collection:coll})};
window.claude={use:async n=>{if(n==='db'||n==='user'){await begin();return n==='db'?db:{id:async()=>'me'}}return{assets,sample,tts,dictation,downloads}[n]||null}};
if('serviceWorker'in navigator&&window.isSecureContext&&!window.PB_TEST)navigator.serviceWorker.register('sw.js').catch(()=>{});
return{state,login,loginUrl,signOut,push,pull,ls,MODELS,aiPick,problem:()=>problem,live,_:{W,own,out,dirty}}})();
