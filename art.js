// Pixel sprites (left half only, mirrored to the right), daily quotes, and the block-built dental clinic behind the app.
const PAL={k:'#1b1b1b',w:'#ffffff',g:'#5fb548',G:'#2f7a3b',b:'#9c6b41',B:'#5b3720',y:'#f7c948',r:'#d8345f',s:'#9aa7b4',c:'#4aedd9',C:'#1f9c94',p:'#f3a6b8',v:'#8b5fbf',o:'#e98a2e',e:'#cdd6dc'};
const ART={
logo:'..kkkk../.kwwwwk./kwwwwwwk/kwwcwwww/kwccwwww/kwwwwwww/kewwwwww/kewwwwww/.keewwww/.kewwwww/.kewwwkk/.keewk../..kewk../..keek../..kek.../...k....',
beranda:'....../..kkkk/..kccc/..kcwc/..kccc/..kccc/..kkkk/.kCCCC/kCCCCC/kccCCC/kkkkkk/..kk..',
blok:'....../CCCCC./CwwwwC/CwsswC/CwwwwC/CwsswC/CwwwwC/CwsswC/CwwwwC/CCCCCC/.BBBBB/......',
main:'....../....../.kkkkk/kvvvvv/kvwvvv/kwwwvv/kvwvvv/kvvvvv/kvvkkk/kvvk../.kk.../......',
kalender:'..k.../..k.../rrkrrr/rrkrrr/wwwwww/wsswws/wwwwww/wsswws/wwwwww/wsswws/wwwwww/kkkkkk',
pasien:'..kkk./.kwwwk/kwwwww/kwwwww/kwwwww/kwwwww/.kwwww/.kwwww/.kwwkk/.kwwk./.kwwk./..kk..',
lain:'....../.GG.../GggG../GgggG./.GgggG/..GGgg/.....G/.....G/.bbbbb/.bbbbb/..bbbb/..bbbb',
bakteri:'.....v/v..vvv/.vvvvv/.vvvvv/vvwwvv/vvwkvv/.vvvvv/.vvvkk/v.vvvv/...vvv/..v..v/......',
sel:'...rrr/.rrppp/.rpppp/rppppp/rppppv/rpppvv/rpppvv/rppppv/.rpppp/.rrppp/...rrr/......',
jantung:'....../..rr../.rrrr./rrwrrr/rrrrrr/rrrrrr/.rrrrr/..rrrr/...rrr/....rr/.....r/......',
otak:'....../...ppp/.ppprp/pprppr/pppprp/prpppr/pprprp/.ppppr/..pprp/....pr/.....b/.....b',
darah:'.....r/.....r/....rr/....rr/...rrr/..rrrr/..rwrr/..rwrr/..rrrr/...rrr/....rr/......',
obat:'....rr/...rrr/...rwr/...rrr/...rrr/...rrr/...www/...www/...wsw/...www/....ww/......',
tulang:'..ww../.wwwww/.wwwww/..wwww/....ww/....ww/....ww/....ww/..wwww/.wwwww/.wwwww/..ww..',
ramuan:'....kk/....ks/....ks/....ks/...kss/..kccc/..kcwc/.kcccc/.kcccw/kccccc/kkkkkk/......'};
ART.gigi=ART.pasien;ART.buku=ART.blok;ART.ref=ART.obat;
ART.pasien='BBBBBB/Bbbbbb/BrrByv/BrrByv/BrrByv/BbbbBb/Bbbbbb/BvyBrg/BvyBrg/BvyBrg/Bbbbbb/BBBBBB';
const rows=n=>(ART[n]||ART.ramuan).split('/').map(r=>r+[...r].reverse().join(''));
function px(n,size=24){
  const R=rows(n),w=R[0].length;let s='';
  R.forEach((r,y)=>{for(let x=0;x<w;){let e=x+1;while(e<w&&r[e]===r[x])e++;if(r[x]!=='.')s+=`<rect x="${x}" y="${y}" width="${e-x}" height="1" fill="${PAL[r[x]]}"/>`;x=e}});
  return `<svg class="i" aria-hidden="true" shape-rendering="crispEdges" width="${size}" height="${size*R.length/w}" viewBox="0 0 ${w} ${R.length}">${s}</svg>`}
function stamp(g,n,x,y,k=1){rows(n).forEach((r,j)=>[...r].forEach((c,i)=>{if(c!=='.'){g.fillStyle=PAL[c];g.fillRect(x+i*k,y+j*k,k,k)}}))}

const QUOTES=['Little by little becomes a mountain.','Every big tree was once a seed nobody noticed.','No need to be fast. Just keep walking tomorrow.','Mine one block at a time.','One page today beats a hundred pages planned.','Tired means you worked, not that you failed.','Roots grow first. Leaves show up later.','Practice makes it easy.','The hands that shake today will calm a patient one day.','Rest is part of studying, not the enemy of it.','Where there is a will, there is a way.','Better wrong in a quiz than wrong in the clinic.','What you water every day will grow.','Still water runs deep. Study slowly, go deep.','You are not late. You are in your own season.','Asking is a small bravery with big loot.','Even ordinary days add a ring to your tree.','One stroke of the paddle, two islands passed.','Start with the smallest thing. Just start.','Rain is also how trees grow.','The hard thing today is next week\u2019s easy recall.','No ivory without a crack.','Compare yourself with yesterday\u2019s you.','Diligence is the root of skill.','A future patient is lucky you did not quit today.','The best brews need time to steep.','One module at a time. Mountains are made of blocks too.','Leaning on others is fine. Even bamboo grows in clumps.','Slow and finished beats fast and abandoned.','Rest your eyes, keep your aim.','Tomorrow can wait for tomorrow.','A little every day beats one all-nighter.','Every expert once had no idea where to begin.'];

/* ---------- klinik gigi dari blok ---------- */
const isDark=()=>{const t=document.documentElement.dataset.theme;return t==='dark'||t!=='light'&&matchMedia('(prefers-color-scheme:dark)').matches};
const TILE={quartz:['#ece8e1','#e6e1d9','#f2efe9','#e0dbd2'],mint:['#5fb9ae','#57aea4','#6ac4b8','#4ea298'],floorA:['#f0eeea','#e7e4de','#f7f5f2','#dedad3'],floorB:['#3f9d97','#38918b','#47a8a1','#31837e'],stone:['#7d7d7d','#747474','#878787','#6a6a6a'],dirt:['#866043','#79553a','#966c4a','#6b4a32'],planks:['#a5834f','#9b7a48','#b08d57','#8c6d3f'],leaf:['#4b9a3a','#3f8531','#5bb048','#357128'],log:['#5f4a2b','#6b5432','#53401f','#4a381b'],iron:['#d8d8d8','#cfcfcf','#e4e4e4','#c4c4c4']};
let bgCache=null;
function clinic(W,H,F,stage,dark){
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const q=(f,x,y,w,h)=>{g.fillStyle=f;g.fillRect(x|0,y|0,w|0,h|0)};
  const tex=(n,x,y,w=16,h=16)=>{const p=TILE[n];q(p[0],x,y,w,h);for(let i=0;i<w*h/5;i++)q(p[1+rnd()*3|0],x+(rnd()*w|0),y+(rnd()*h|0),rnd()<.4?2:1,1)};
  const block=(n,x,y,w=16,h=16,a=.16)=>{tex(n,x,y,w,h);q(`rgba(255,255,255,${a})`,x,y,w,1);q(`rgba(255,255,255,${a})`,x,y,1,h);q(`rgba(0,0,0,${a})`,x,y+h-1,w,1);q(`rgba(0,0,0,${a})`,x+w-1,y,1,h)};
  const box=(b,l,d,x,y,w,h)=>{q(b,x,y,w,h);q(l,x,y,w,1);q(l,x,y,1,h);q(d,x,y+h-1,w,1);q(d,x+w-1,y,1,h)};
  // dinding
  for(let y=F-16,r=0;y>-16;y-=16,r++)for(let x=0;x<W;x+=16)block(r<1?'mint':'quartz',x,y,16,16,r<1?.2:.09);
  q('#2f7f78',0,F-17,W,2);
  // lampu plafon
  for(let x=24;x<W;x+=80){box('#fff6c9','#ffffff','#e3cf86',x,0,32,6);q('rgba(255,248,205,.16)',x-6,6,44,22);q('rgba(255,248,205,.12)',x-14,28,60,26)}
  // lantai & tanah
  for(let x=0,i=0;x<W;x+=16,i++){block(i%2?'floorB':'floorA',x,F);for(let y=F+16,j=0;y<H;y+=16,j++){block(j<1?'dirt':'stone',x,y,16,16,.12);
    if(j>0&&rnd()<.2){const t=rnd();for(let n=0;n<5;n++){const a=x+2+(rnd()*10|0),b=y+2+(rnd()*10|0);q(t<.5?'#ffffff':t<.8?'#4aedd9':'#f7c948',a,b,3,2);q(t<.5?'#d8d3c6':t<.8?'#1f9c94':'#b88a1c',a,b+2,3,1)}}}}
  q('rgba(0,0,0,.18)',0,F,W,3);
  const wide=W>200,mid=W/2|0;
  // jendela
  const wx=wide?Math.max(8,mid-150):5,wy=F-(wide?80:78),ww=wide?56:48;
  q('rgba(0,0,0,.15)',wx+2,wy+2,ww,36);box('#8c6d3f','#b08d57','#5f4a2b',wx,wy,ww,36);
  const sky=dark?['#0f1433','#1b2354','#2a3270']:['#6db3f2','#8cc6f6','#b4dcfa'];sky.forEach((s,i)=>q(s,wx+3,wy+3+i*10,ww-6,10));
  if(dark){for(let i=0;i<12;i++)q('#fff',wx+4+i*13%(ww-8),wy+4+i*7%18,1,1);q('#e9eef5',wx+ww-15,wy+6,7,7);q('#c3cbd8',wx+ww-13,wy+8,2,2)}else{q('#fff7b0',wx+ww-16,wy+5,9,9);q('#fff',wx+8,wy+9,14,4);q('#fff',wx+11,wy+7,8,2)}
  for(let x=0;x<ww-6;x+=4){const a=4+Math.round(Math.sin(x/7)*2+Math.sin(x/3));q(dark?'#1f4a2b':'#5a9e42',wx+3+x,wy+33-a-3,Math.min(4,ww-6-x),a+3)}
  q('#8c6d3f',wx+ww/2-1,wy+3,2,30);q('#8c6d3f',wx+3,wy+17,ww-6,2);q('rgba(255,255,255,.25)',wx+6,wy+6,2,8);
  // rontgen panoramik
  const rx=wide?Math.min(W-66,mid+92):66,ry=wy,rw=wide?60:54;
  q('rgba(0,0,0,.15)',rx+2,ry+2,rw,34);box('#3c4248','#6a737b','#1f2327',rx,ry,rw,34);q('#0c1a24',rx+3,ry+3,rw-6,28);q('#16303f',rx+6,ry+6,rw-12,22);
  const n=wide?11:10;for(let i=0;i<n;i++){const u=(i-(n-1)/2)/((n-1)/2),tx=rx+rw/2-2+u*(rw/2-9),b=Math.round(u*u*-4);
    for(const[y,up]of[[ry+10+b+3,1],[ry+19+b+2,0]]){q('#cfe9f2',tx,up?y+2:y,4,4);q('#f4fdff',tx+1,up?y+3:y+1,2,2);q('#7fb3c6',tx,up?y-1:y+4,1,3);q('#7fb3c6',tx+3,up?y-1:y+4,1,3)}}
  // rak obat + lemari
  if(wide){const sx=Math.min(W-52,mid+100),cy=F-24;
    for(let i=0;i<3;i++){const x=sx+i*16;block('iron',x,cy+6,16,18,.2);q('#9aa3aa',x+3,cy+12,10,1);q('#5b646b',x+6,cy+14,4,1);q('#9aa3aa',x+3,cy+18,10,1)}
    box('#f7f5f2','#fff','#b9b3a7',sx-2,cy+2,52,4);q('#8b969e',sx+34,cy-8,2,10);q('#8b969e',sx+28,cy-8,7,2);q('#4aa8d8',sx+26,cy+2,12,2);
    stamp(g,'ramuan',sx+2,cy-9);stamp(g,'gigi',sx+14,cy-10);
    if(W>300){const px0=Math.max(4,mid-150);for(let i=0;i<3;i++)block('planks',px0+58+i*0,F-17,0,0)}}
  // pohon kehidupan dalam tong
  const T=wide?mid-104:16,th=10+stage*(wide?5:4),lr=1+Math.min(3,stage*.6|0);
  tex('log',T+5,F-14-th,6,th);
  const lf=(bx,by)=>{for(let y=0;y<8;y++)for(let x=0;x<8;x++)if(rnd()>.07)q(TILE.leaf[rnd()*4|0],bx+x,by+y,1,1);q('rgba(255,255,255,.16)',bx,by,8,1);q('rgba(0,0,0,.2)',bx,by+7,8,1)};
  const top=F-14-th;for(let y=0;y<=lr;y++){const r=y===lr?Math.max(0,lr-1):y?lr:lr;for(let x=-r;x<=r;x++)lf(T+4+x*8,top-(y*8)+2)}
  for(let i=0;i<stage*2;i++)q(i%2?'#ff5a7a':'#fff',T+8-lr*8+i*11%(lr*16+6),top-lr*8+6+i*7%(lr*8+2),2,2);
  tex('planks',T-1,F-14,18,14);for(let x=3;x<18;x+=4)q('rgba(0,0,0,.22)',T-1+x,F-14,1,14);q('#4a4a4a',T-2,F-12,20,2);q('#4a4a4a',T-2,F-4,20,2);q('#7c7c7c',T-2,F-12,20,1);q('rgba(0,0,0,.25)',T+13,F-14,4,14);
  // kursi gigi
  const X=wide?mid-26:46,cx=X+18;
  q('rgba(0,0,0,.22)',X+2,F-1,48,3);
  box('#5a646d','#7d8993','#39414a',cx-4,F-4,26,4);box('#a9b4bd','#cdd6dc','#7d8993',cx+4,F-13,9,9);
  const te=(x,y,w,h)=>{box('#21a39b','#5fd6cc','#13706a',x,y,w,h)};
  for(let i=0;i<7;i++)te(X+10-i*2,F-20-i*4,10,6);te(X-9,F-50,11,7);q('#fff',X-7,F-49,7,2);
  te(cx-6,F-20,28,7);te(cx+20,F-17,8,7);te(cx+26,F-12,8,7);q('#5fd6cc',cx-4,F-19,24,1);
  box('#dfe5e9','#fff','#98a4ad',cx+2,F-27,14,3);q('#98a4ad',cx+12,F-24,3,5);
  // lampu operasi
  const px1=cx+38;q('#8b969e',px1,F-74,3,74);q('#b9c3ca',px1,F-74,1,74);box('#5a646d','#7d8993','#39414a',px1-4,F-3,11,3);q('#8b969e',X+4,F-74,px1-X-4,3);q('#b9c3ca',X+4,F-74,px1-X-4,1);q('#8b969e',X+4,F-72,3,5);
  box('#eef2f4','#fff','#9aa7b0',X-6,F-68,22,6);q('#fff3a0',X-3,F-62,16,2);
  for(let i=0;i<14;i++)q('rgba(255,246,170,.11)',X-4-i*.4,F-60+i,18+i*.8,1);
  // meja alat
  q('#8b969e',px1-14,F-34,14,2);box('#dfe5e9','#fff','#98a4ad',px1-22,F-37,17,3);for(let i=0;i<4;i++){q('#7d8993',px1-20+i*4,F-43+i%2,1,6);q(['#4aedd9','#d8d8d8','#ff5a7a','#d8d8d8'][i],px1-21+i*4,F-44+i%2,2,2)}
  // dokter gigi
  const m=wide?px1+10:px1+7,y=F-32;q('rgba(0,0,0,.22)',m-1,F-1,18,3);
  q('#23635f',m+4,y+20,8,10);q('#1b4f4b',m+8,y+20,1,10);q('#f2f2f2',m+4,y+30,8,2);
  q('#fafafa',m,y+8,16,12);q('#e2e6e8',m,y+8,4,10);q('#e2e6e8',m+12,y+8,4,10);q('#cfd6da',m+4,y+8,1,12);q('#cfd6da',m+11,y+8,1,12);q('#2aa59d',m+6,y+8,4,5);q('#1f8a83',m+7,y+11,2,3);q('#4aedd9',m,y+18,4,3);q('#4aedd9',m+12,y+18,4,3);q('#ff5a7a',m+9,y+14,2,1);
  q('#c68e6a',m+4,y,8,8);q('#3a2418',m+4,y-1,8,3);q('#3a2418',m+3,y,1,5);q('#3a2418',m+12,y,1,5);q('#fff',m+5,y+3,2,1);q('#fff',m+9,y+3,2,1);q('#3b2a78',m+6,y+3,1,1);q('#3b2a78',m+9,y+3,1,1);q('#a8e6f0',m+4,y+5,8,3);q('#8ccfdc',m+4,y+6,8,1);q('#dfe5e9',m+7,y-2,2,2);
  if(dark){q('rgba(12,16,48,.42)',0,0,W,H);q('rgba(255,240,160,.16)',X-6,F-62,22,20)}
  return c}
function drawClinic(cv,stage,t){
  const k=innerWidth<760?3:4,fl=Math.round(Math.min(460,Math.max(410,innerHeight*.5))/k)*k;document.documentElement.style.setProperty('--fl',fl+'px');
  const W=Math.ceil(innerWidth/k),H=Math.ceil(innerHeight/k),F=fl/k,dark=isDark(),key=[W,H,F,stage,dark].join();
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}cv.style.width=W*k+'px';cv.style.height=H*k+'px';
  if(bgCache?.key!==key)bgCache={key,c:clinic(W,H,F,stage,dark)};
  const g=cv.getContext('2d');g.drawImage(bgCache.c,0,0);
  // kuman slime mondar-mandir, dan gelembung ramuan
  const wide=W>200,span=wide?46:20,s=t%(span*2),d=s<span?s:span*2-s,x=(wide?(W/2|0)-84:28)+d*(wide?.8:.6)|0,j=t%2?4:0,y=F-11-j;
  g.fillStyle='rgba(0,0,0,.2)';g.fillRect(x,F-1,12,2);g.fillStyle='rgba(139,95,191,.75)';g.fillRect(x,y,12,j?11:10+1);g.fillStyle='#a97fd8';g.fillRect(x,y,12,1);g.fillStyle='#6a4399';g.fillRect(x+2,y+2,8,7);g.fillStyle='#fff';g.fillRect(x+3,y+3,2,2);g.fillRect(x+7,y+3,2,2);g.fillStyle='#1b1b1b';g.fillRect(x+4,y+4,1,1);g.fillRect(x+7,y+4,1,1);g.fillRect(x+5,y+7,3,1);
}
