'use strict';
const $=id=>document.getElementById(id);
const h=(tag,p={},...kids)=>{const e=document.createElement(tag);for(const k in p){const v=p[k];if(v==null||v===false)continue;if(k.startsWith('on'))e[k]=v;else if(k==='style')e.style.cssText=v;else e.setAttribute(k,v===true?'':v)}e.append(...kids.filter(x=>x!=null));return e};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),uid=()=>Math.random().toString(36).slice(2,9);
const KEY='vacation-planner-v1',assets={};
const touch=matchMedia('(pointer:coarse)').matches;
if(touch){const d=devicePixelRatio||1,a=Math.min(screen.width,screen.height)*d,b=Math.max(screen.width,screen.height)*d,k=Math.min(1,1600/a);SIZES.unshift({id:'auto',name:'지금 이 기기',w:Math.round(a*k),h:Math.round(b*k)})}
const sizeOf=()=>SIZES.find(z=>z.id===S.size)||SIZES[0];
const HH=()=>{const z=sizeOf();return 1000*z.h/z.w};

/* ---- 상태 ---- */
function layoutPos(H){
 const top=H*.295,bot=H*.88;
 const r=clamp((bot-top-H*.115-60)/2/1.14,150,400),ringY=top+H*.036+30+r*1.14;
 return{title:{x:500,y:top},period:{x:500,y:top+H*.031+4},ring:{x:500,y:ringY,r},goal:{x:500,y:H*.85,auto:true}};
}
function fresh(){
 const m=new Date().getMonth(),season=m>=3&&m<=8?'summer':'winter',size=SIZES[0].id,H=1000*SIZES[0].h/SIZES[0].w,P=layoutPos(H);
 return{name:'',season,from:'',to:'',goal:'',two:false,tab:'a',plans:{a:[],b:[]},theme:season==='summer'?'sea':'snow',themeSet:false,font:season==='summer'?'jua':'gaegu',fontSet:false,size,bg:{type:'theme',color:'#ffffff',dim:.25},
 els:[{id:'ring',type:'ring',style:'donut',hours:'3',...P.ring},{id:'title',type:'title',size:72,...P.title},{id:'period',type:'period',size:36,...P.period},{id:'goal',type:'goal',size:36,...P.goal}]};
}
let pen=null,S=fresh(),sel=null,step=1,editing=null,formColor=0,emojiOpen=false;
const hist={u:[],r:[],cur:''};
// 자동 자리인 목표의 y는 그릴 때 정해지므로 기록에서 빼요
const ser=()=>JSON.stringify({...S,els:S.els.map(e=>e.auto?{...e,y:0}:e)});
function commit(){const j=ser();if(j===hist.cur)return;$('toast').hidden=true;hist.u.push(hist.cur);if(hist.u.length>60)hist.u.shift();hist.r=[];hist.cur=j;save();histBtns()}
function save(){try{localStorage.setItem(KEY,hist.cur)}catch(e){toast('자동 저장이 안 되는 환경이에요. 완성하면 바로 저장해 주세요.')}}
function jump(a,b){if(!a.length)return;b.push(hist.cur);hist.cur=a.pop();S=JSON.parse(hist.cur);if(sel&&!find(sel))sel=null;editing=null;save();histBtns();syncAll()}
const undo=()=>jump(hist.u,hist.r),redo=()=>jump(hist.r,hist.u);
function histBtns(){$('undo').disabled=pen?!pen.st.length:!hist.u.length;$('redo').disabled=!hist.r.length}
const find=id=>S.els.find(e=>e.id===id);
let ctimer;const commitSoon=()=>{clearTimeout(ctimer);ctimer=setTimeout(commit,500)};
function change(fn,sync=true){clearTimeout(ctimer);commit();fn();commit();sync?syncAll():draw()}

/* ---- 이미지 보관(이 기기 안) ---- */
let dbp;const db=()=>dbp||(dbp=new Promise((ok,no)=>{const r=indexedDB.open(KEY,1);r.onupgradeneeded=()=>r.result.createObjectStore('a');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}));
const dbDo=async(mode,fn)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction('a',mode),q=fn(t.objectStore('a'));t.oncomplete=()=>ok(q.result);t.onerror=()=>no(t.error)})};
const loadImg=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src});
async function regAsset(id,src){const img=await loadImg(src);assets[id]={img,w:img.naturalWidth,h:img.naturalHeight}}
async function addFile(file,asBg){
 if(!file)return;if(!/^image\//.test(file.type)&&file.type){toast('이미지 파일만 넣을 수 있어요.');return}
 const url=URL.createObjectURL(file);
 try{
  const im=await loadImg(url),k=Math.min(1,(asBg?2600:1400)/Math.max(im.naturalWidth,im.naturalHeight)),cv=document.createElement('canvas');
  cv.width=Math.max(1,Math.round(im.naturalWidth*k));cv.height=Math.max(1,Math.round(im.naturalHeight*k));cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);
  const src=cv.toDataURL(/png|webp|gif|svg/.test(file.type)&&!asBg?'image/png':'image/jpeg',.9),id=uid();
  await regAsset(id,src);dbDo('readwrite',s=>s.put(src,id)).catch(()=>toast('이미지가 자동 저장되지 않았어요. 완성하면 바로 저장해 주세요.'));
  if(asBg)change(()=>{S.bg.type='image';S.bg.asset=id});
  else{const a=assets[id],w=a.h>a.w?300*a.w/a.h:300;addEl({type:'image',asset:id,w,shape:'none',border:true,no:1+Math.max(0,...S.els.map(e=>e.no||0))})}
 }catch(e){toast('이 이미지는 열 수 없어요. 화면을 캡처한 이미지로 다시 해 보세요.')}
 finally{URL.revokeObjectURL(url)}
}

/* ---- 글꼴 ---- */
{const l=h('link',{rel:'stylesheet',href:'https://fonts.googleapis.com/css2?'+FONTS.map(f=>'family='+f.q).join('&')+'&display=swap'});l.onload=()=>{loadedText={};needFonts()};document.head.append(l)}
let loadedText={};
async function needFonts(){
 const by={};const add=(f,t)=>by[f]=(by[f]||'')+t;
 S.els.forEach(el=>{const f=el.font||S.font;if(isText(el))add(f,textOf(S,el));if(el.type==='ring')add(f,'하루평일주말자정오전후낮밤0123456789:~ '+S.plans.a.concat(S.plans.b).map(i=>i.t).join(''))});
 add(S.font,'실천체크표지킨날에색칠해요대로보낸화수목금토동안가장잘것다음바꾸고싶은/계획표방학목표월일부터까지여름겨울나의 '+S.name+S.goal);
 const jobs=[];
 for(const f in by){const set=loadedText[f]||(loadedText[f]=new Set()),miss=[...new Set(Array.from(by[f]))].filter(x=>!set.has(x));if(!miss.length)continue;
  const F=fontOf(f);jobs.push(document.fonts.load(`${F.w} 40px "${F.css}"`,miss.join('')).then(r=>{if(r.length)miss.forEach(x=>set.add(x))}).catch(()=>{}))}
 if(!jobs.length)return;
 await Promise.race([Promise.all(jobs),new Promise(r=>setTimeout(r,6000))]);fontEpoch++;draw();
}

/* ---- 그리기 ---- */
let raf=0;const draw=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;paint()})};
let vw=0,turning=false;
function paint(){
 const fit=$('fit').getBoundingClientRect(),z=sizeOf(),dpr=Math.min(3,devicePixelRatio||1);
 if($('phone').offsetParent){
  const mob=innerWidth<=860,mw=fit.width-(mob?30:50),mh=fit.height-(mob?10:18);vw=Math.max(60,Math.min(mw,mh*z.w/z.h));const vh=vw*z.h/z.w,cv=$('view');
  const pw=Math.round(vw*dpr),ph=Math.round(vh*dpr);if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph;cv.style.width=vw+'px';cv.style.height=vh+'px'}
  const vc=cv.getContext('2d');drawAll(vc,pen&&pen.id?{...S,els:S.els.filter(e=>e.id!==pen.id)}:S,HH(),pw);if(pen){vc.save();vc.scale(pw/1000,pw/1000);pen.st.forEach(s=>strokePath(vc,s));vc.restore()}$('lock').hidden=!$('clock').checked||step===1&&mob;placeSel();
 }
 const ro=$('ringOnly');if(ro.offsetParent){
  const q=Math.min(fit.width,fit.height);ro.style.width=ro.style.height=q+'px';ro.width=ro.height=Math.round(q*dpr);const c=ro.getContext('2d'),el={...find('ring'),x:500,y:500,r:430,plate:false,lab:Math.max(1,find('ring').lab||1)};
  c.scale(ro.width/1000,ro.width/1000);if(S.bg.type==='color')fill(c,1000,S.bg.color);else fill(c,1000,themeOf(S).light?'#ffffff':'#131a33');
  const rows=ringLayout(S,el).rows.length;if(rows){const b=boundsOf(S,el),k=1000/(b.y1-b.y0+10);c.translate(500*(1-k),0);c.scale(k,k);el.y=-b.y0+5}
  drawRing(c,S,el);
 }
}
new ResizeObserver(draw).observe($('fit'));
function placeSel(){
 const el=!pen&&sel&&step===2&&find(sel),box=$('sel');if(!el||!visible(S,el)){box.hidden=true;return}
 const b=boundsOf(S,el),k=vw/1000;box.hidden=false;$('rot').hidden=el.type==='ring';if(!turning)$('rot').classList.toggle('low',(el.y+b.y0)*k<46&&Math.abs(el.rot||0)<1.6);
 Object.assign(box.style,{left:(el.x+b.x0)*k-3+'px',top:(el.y+b.y0)*k-3+'px',width:(b.x1-b.x0)*k+6+'px',height:(b.y1-b.y0)*k+6+'px',transformOrigin:`${-b.x0*k+3}px ${-b.y0*k+3}px`,transform:`rotate(${el.rot||0}rad)`});
}

/* ---- 끌기, 크기 바꾸기 ---- */
const SZ={ring:['r',110,620],image:['w',60,1600],sticker:['size',40,700],draw:['k',.15,5]},szOf=el=>SZ[el.type]||['size',18,240];
const setSize=(el,v)=>{const[p,a,b]=szOf(el);el[p]=clamp(v,a,b)};
const pt=e=>{const r=$('view').getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*1000,y:(e.clientY-r.top)/r.width*1000}};
function hit(p){
 const slop=touch?22:8;
 for(let i=S.els.length-1;i>=0;i--){const el=S.els[i];if(!visible(S,el))continue;const a=-(el.rot||0),dx=p.x-el.x,dy=p.y-el.y,x=dx*Math.cos(a)-dy*Math.sin(a),y=dx*Math.sin(a)+dy*Math.cos(a),b=boundsOf(S,el);
  if(el.type==='ring'){if(Math.hypot(x,y)<b.x1||(y>0&&y<b.y1&&y>b.x1&&Math.abs(x)<b.x1))return el}
  else if(el.type==='draw'){if(el.strokes.some(s=>nearStroke(s,x/el.k,y/el.k,(slop+6)/el.k)))return el}
  else if(x>b.x0-slop&&x<b.x1+slop&&y>b.y0-slop&&y<b.y1+slop)return el}
 return null;
}
const ptr=new Map();let g=null;
const view=$('view');
function base(){const el=find(sel),a=[...ptr.values()];if(!el||!a.length)return g=null;const c=a.length>1?{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2}:a[0];g={c,x:el.x,y:el.y,z:el[szOf(el)[0]],rot:el.rot||0,d:a[1]?Math.hypot(a[1].x-a[0].x,a[1].y-a[0].y):0,a:a[1]?Math.atan2(a[1].y-a[0].y,a[1].x-a[0].x):0}}
view.addEventListener('pointerdown',e=>{
 if(pen){penDown(e);return}
 if(step!==2){if(step===3||innerWidth>860)go(2);else return}
 clearTimeout(ctimer);commit();const p=pt(e);
 if(!ptr.size){const el=hit(p);select(el?el.id:null)}
 if(!sel)return;ptr.set(e.pointerId,p);try{view.setPointerCapture(e.pointerId)}catch(_){}
 base();
});
view.addEventListener('pointermove',e=>{
 if(pen){penMove(e);return}
 if(!ptr.has(e.pointerId)||!g)return;ptr.set(e.pointerId,pt(e));const el=find(sel);if(!el)return;const a=[...ptr.values()],c=a.length>1?{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2}:a[0];
 let x=clamp(g.x+c.x-g.c.x,0,1000);const y=clamp(g.y+c.y-g.c.y,0,HH());const snap=Math.abs(x-500)<14;if(snap)x=500;$('snap').hidden=!snap;if(el.auto&&Math.hypot(x-g.x,y-g.y)>4)delete el.auto;el.x=x;el.y=y;
 if(a.length>1&&g.d>5){setSize(el,g.z*Math.hypot(a[1].x-a[0].x,a[1].y-a[0].y)/g.d);if(el.type!=='ring'){let r=g.rot+Math.atan2(a[1].y-a[0].y,a[1].x-a[0].x)-g.a;r=Math.atan2(Math.sin(r),Math.cos(r));el.rot=Math.abs(r)<.06?0:r}}
 draw();
});
const up=e=>{if(pen){if(pen.pid===e.pointerId){pen.pid=null;penBar()}return}if(!ptr.delete(e.pointerId))return;$('snap').hidden=true;if(ptr.size)base();else{g=null;commit();props()}};
view.addEventListener('pointerup',up);view.addEventListener('pointercancel',up);
$('handle').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();const el=find(sel),hd=$('handle');if(!el)return;hd.setPointerCapture(e.pointerId);const p=pt(e),d0=Math.max(8,Math.hypot(p.x-el.x,p.y-el.y)),z=el[szOf(el)[0]];
 hd.onpointermove=m=>{const q=pt(m);setSize(el,z*Math.hypot(q.x-el.x,q.y-el.y)/d0);draw()};
 hd.onpointerup=hd.onpointercancel=()=>{hd.onpointermove=hd.onpointerup=hd.onpointercancel=null;commit();props()}});
$('rot').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();const el=find(sel),hd=$('rot');if(!el)return;hd.setPointerCapture(e.pointerId);const at=q=>Math.atan2(q.y-el.y,q.x-el.x),a0=at(pt(e)),r0=el.rot||0;turning=true;
 hd.onpointermove=m=>{let r=r0+at(pt(m))-a0;const n=Math.round(r/(Math.PI/2))*Math.PI/2;if(Math.abs(r-n)<.06)r=n;el.rot=Math.atan2(Math.sin(r),Math.cos(r));if(Math.abs(el.rot)<1e-6)el.rot=0;draw()};
 hd.onpointerup=hd.onpointercancel=()=>{hd.onpointermove=hd.onpointerup=hd.onpointercancel=null;turning=false;commit();draw()}});
view.addEventListener('keydown',e=>{const el=find(sel);if(!el||step!==2)return;const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
 if(d){e.preventDefault();const k=e.shiftKey?30:6;delete el.auto;el.x=clamp(el.x+d[0]*k,0,1000);el.y=clamp(el.y+d[1]*k,0,HH());draw();commitSoon()}
 else if('+=-'.includes(e.key)&&!e.ctrlKey&&!e.metaKey){e.preventDefault();setSize(el,el[szOf(el)[0]]*(e.key==='-'?.95:1.05));draw();commitSoon()}
 else if('[]'.includes(e.key)&&el.type!=='ring'){e.preventDefault();el.rot=(el.rot||0)+(e.key==='['?-1:1)*Math.PI/36;draw();commitSoon()}
 else if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();removeEl(el)}else if(e.key==='Escape')select(null)});
addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.key.toLowerCase()!=='z'||/INPUT|TEXTAREA/.test(document.activeElement.tagName))return;e.preventDefault();if(pen){if(!e.shiftKey)penBack();return}e.shiftKey?redo():undo()});
function select(id){endPen();sel=id;props();layers();draw()}
function removeEl(el){change(()=>{if(['ring','title','period','goal'].includes(el.id))el.hidden=true;else S.els=S.els.filter(x=>x!==el);sel=null});toast('화면에서 뺐어요.',true)}
function addEl(o){change(()=>{const n=S.els.length%4;const el={id:uid(),x:500+(n-1.5)*40,y:HH()*.5+(n-1.5)*50,...o};S.els.push(el);sel=el.id});if(o.type==='text'){const t=$('elText');if(t){t.focus();t.select()}}}

/* 손그림: 그리는 동안은 화면 좌표, 다 그리면 가운데를 기준으로 한 요소가 돼요 */
let penSet={c:'#1c2733',w:12,m:'pen'};
function startPen(el){
 $('toast').hidden=true; endPen();const st=el?el.strokes.map(s=>{const a=el.rot||0,p=[];for(let i=0;i<s.p.length;i+=2){const x=s.p[i]*el.k,y=s.p[i+1]*el.k;p.push(el.x+x*Math.cos(a)-y*Math.sin(a),el.y+x*Math.sin(a)+y*Math.cos(a))}return{...s,w:s.w*el.k,p}}):[];
 clearTimeout(ctimer);commit();pen={st,id:el&&el.id,pid:null,n:JSON.stringify(st)};if(penSet.m==='era')penSet.m='pen';sel=null;props();layers();
 if(innerWidth<=860)document.body.classList.add('big','pen');view.style.cursor='crosshair';penBar();histBtns();$('stageHint').hidden=true;draw();
}
function endPen(){
 if(!pen)return;const P=pen;pen=null;$('penbar').hidden=true;$('stageHint').hidden=false;view.style.cursor='';document.body.classList.remove('pen','big');$('big').textContent='크게 보기';
 if(JSON.stringify(P.st)!==P.n||!P.id){
  if(P.st.length){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;P.st.forEach(s=>{for(let i=0;i<s.p.length;i+=2){const r=s.w/2;x0=Math.min(x0,s.p[i]-r);x1=Math.max(x1,s.p[i]+r);y0=Math.min(y0,s.p[i+1]-r);y1=Math.max(y1,s.p[i+1]+r)}});
   const x=(x0+x1)/2,y=(y0+y1)/2,o={x,y,rot:0,k:1,bw:x1-x0,bh:y1-y0,strokes:P.st.map(s=>({...s,p:s.p.map((v,i)=>Math.round((v-(i%2?y:x))*10)/10)}))};
   const el=P.id&&find(P.id);if(el)Object.assign(el,o);else S.els.push({id:P.id||uid(),type:'draw',...o});sel=(el||S.els[S.els.length-1]).id}
  else if(P.id)S.els=S.els.filter(e=>e.id!==P.id);
  commit();
 }else sel=P.id;
 histBtns();syncAll();
}
function penBack(){pen.st.pop();penBar();histBtns();draw()}
function penDown(e){if(pen.pid!=null)return;pen.pid=e.pointerId;try{view.setPointerCapture(e.pointerId)}catch(_){}const p=pt(e);if(penSet.m==='era')erase(p);else pen.st.push({c:penSet.c,w:penSet.w*(penSet.m==='hi'?3:1),...(penSet.m==='hi'?{a:.45}:penSet.m==='pencil'?{t:'pencil'}:{}),p:[p.x,p.y]});histBtns();draw()}
function penMove(e){if(pen.pid!==e.pointerId)return;for(const v of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){const p=pt(v);if(penSet.m==='era'){erase(p);continue}const q=pen.st[pen.st.length-1].p;if(Math.hypot(p.x-q[q.length-2],p.y-q[q.length-1])>3)q.push(p.x,p.y)}draw()}
function erase(p){pen.st=pen.st.filter(s=>!nearStroke(s,p.x,p.y,14))}
function penBar(){
 const box=$('penbar'),a=h('div',{class:'seg'}),b=h('div',{class:'seg'}),c=h('div',{class:'sw'});box.hidden=false;
 seg(a,[['pencil','연필'],['pen','펜'],['hi','형광펜'],['era','지우개']],penSet.m,v=>{penSet.m=v;if(v==='hi'&&penSet.c==='#1c2733')penSet.c='#ffb020';penBar()});seg(b,[[6,'가늘게'],[12,'보통'],[24,'굵게']],penSet.w,v=>{penSet.w=v;penBar()});
 swatches(c,['#1c2733','#ffffff','#e5484d','#ffb020','#2f9e5f','#2b7bd6','#9b5de5'].map(x=>[x,x]),penSet.c,v=>{penSet.c=v;if(penSet.m==='era')penSet.m='pen';penBar()});
 const bk=h('button',{type:'button',class:'btn',onclick:penBack},'한 획 취소');bk.disabled=!pen.st.length;
 box.replaceChildren(a,b,c,h('div',{class:'row'},bk,h('button',{type:'button',class:'btn main',onclick:endPen},'다 그렸어요')));
}

/* ---- 1단계 ---- */
const tOpt=(id,arr)=>$(id).append(...arr.map(([v,t])=>h('option',{value:v},t)));
for(const p of['s','e']){tOpt(p+'h',Array.from({length:24},(_,i)=>[i,i===0?'밤 12시':i===12?'낮 12시':`${i<12?'오전':'오후'} ${i%12}시`]));tOpt(p+'m',[0,10,20,30,40,50].map(m=>[m,m+'분']))}
const setForm=(s,e)=>{s=(s+1440)%1440;e=(e+1440)%1440;$('sh').value=Math.floor(s/60);$('sm').value=s%60;$('eh').value=Math.floor(e/60);$('em').value=e%60};
const getForm=()=>({s:+$('sh').value*60+ +$('sm').value,e:+$('eh').value*60+ +$('em').value,t:$('task').value.trim(),c:formColor});

const plan=()=>planOf(S,S.tab);
const hits=(a,b)=>{const o=(b.s-a.s+1440)%1440;return o<len(a)||(o+len(b))>1440};
function carve(it,n){ // it에서 n이 차지하는 시간을 빼요
 const L=len(it),o=(n.s-it.s+1440)%1440,N=len(n);let seg=[[0,L]];
 for(const[a,b]of[[o,o+N],[o-1440,o-1440+N]])seg=seg.flatMap(([x,y])=>b<=x||a>=y?[[x,y]]:[[x,a],[b,y]].filter(([p,q])=>q>p));
 return seg.map(([x,y],i)=>({...it,id:i?uid():it.id,s:(it.s+x)%1440,e:(it.s+y)%1440}));
}
function nextColor(){const u=new Set(plan().map(i=>i.c));for(let i=0;i<10;i++)if(!u.has(i))return i;return plan().length%10}
function autoColor(){const t=$('task').value.trim(),m=t&&S.plans.a.concat(S.plans.b).find(i=>i.t===t);if(m){formColor=m.c;colors()}}
function submit(force){
 const n=getForm(),msg=$('formMsg');msg.hidden=true;const say=(t,...k)=>{msg.replaceChildren(t,...k);msg.hidden=false};
 if(!n.t){say('할 일을 써 주세요.');$('task').focus();return}
 if(n.s===n.e){say('시작 시간과 끝나는 시간이 같아요. 시간을 바꿔 주세요.');return}
 const others=plan().filter(i=>i.id!==editing),bad=others.filter(i=>hits(i,n));
 if(bad.length&&!force){say(`'${bad[0].t}'${bad.length>1?` 외 ${bad.length-1}개`:''} 계획과 시간이 겹쳐요. 시간을 바꾸거나, 겹치는 만큼 먼저 있던 계획을 줄일 수 있어요.`,h('button',{type:'button',class:'btn',onclick:()=>submit(true)},'먼저 있던 계획 줄이기'));return}
 const was=editing;
 change(()=>{const k=S.two?S.tab:'a';S.plans[k]=others.flatMap(i=>hits(i,n)?carve(i,n):[i]).concat({...n,id:editing||uid()});editing=null},false);
 $('task').value='';formColor=nextColor();const g=gaps();const gp=g.find(x=>x[0]===n.e);setForm(n.e,gp?Math.min(n.e+60,n.e+gp[1]):n.e+60);if(!gp&&g.length)setForm(g[0][0],g[0][0]+Math.min(60,g[0][1]));
 syncAll();if(!was&&!touch)$('task').focus();
}
function gaps(){ // [시작, 길이]
 const p=sorted(plan());if(!p.length)return[];const out=[];let end=p[0].s;
 for(const i of p){if(i.s>end)out.push([end,i.s-end]);end=Math.max(end,i.s+len(i))}
 const last=p[0].s+1440;if(end<last)out.push([end%1440,last-end]);return out;
}
const dur=m=>[Math.floor(m/60)?Math.floor(m/60)+'시간':'',m%60?m%60+'분':''].filter(Boolean).join(' ');
function colors(){swatches($('colors'),palOf(S).map((c,i)=>[i,c]),formColor,c=>{formColor=c;colors()})}
function swatches(box,arr,cur,fn,auto){
 const cust=typeof cur==='string';
 const inp=h('input',{type:'color',value:cust?cur:'#ff8a65','aria-label':'다른 색 고르기'});inp.onchange=()=>fn(inp.value);
 box.replaceChildren(...(auto?[h('button',{type:'button',class:'auto','aria-pressed':String(cur==null),onclick:()=>fn(null)},'테마 색')]:[]),...arr.map(([v,c],i)=>h('button',{type:'button',style:'background:'+c,'aria-label':`${i+1}번 색`,'aria-pressed':String(v===cur),onclick:()=>fn(v)})),h('label',{class:cust&&!arr.some(a=>a[0]===cur)?'on':'',title:'다른 색 고르기'},inp));
}
function seg(box,arr,cur,fn){box.replaceChildren(...arr.map(([v,t])=>h('button',{type:'button','aria-pressed':String(v===cur),onclick:()=>fn(v)},t)))}
function list(){
 const p=sorted(plan());$('listTitle').textContent=S.two?`${planName(S,S.tab)} 계획`:'내 계획';$('clearPlan').hidden=!p.length;
 $('list').replaceChildren(...p.map(i=>h('li',{class:i.id===editing?'on':''},h('button',{class:'it',title:'눌러서 고치기',onclick:()=>startEdit(i)},h('i',{style:'background:'+colorOf(S,i.c)}),h('span',{},`${clock(i.s)} ~ ${clock(i.e)}`),h('b',{},i.t)),h('button',{class:'x','aria-label':i.t+' 지우기',onclick:()=>{change(()=>{const k=S.two?S.tab:'a';S.plans[k]=plan().filter(x=>x.id!==i.id);if(editing===i.id)editing=null});toast(`'${i.t}' 계획을 지웠어요.`,true)}},'삭제'))));
 const G=gaps();$('gaps').replaceChildren(...(G.length?[h('p',{class:'note'},`아직 ${dur(G.reduce((a,x)=>a+x[1],0))}이 비어 있어요. 누르면 그 시간으로 맞춰 줘요.`),h('div',{class:'chips'},...G.map(([s,l])=>h('button',{type:'button',onclick:()=>{editing=null;syncForm();setForm(s,s+l);$('form').scrollIntoView({block:'center',behavior:'smooth'})}},`${clock(s)} ~ ${clock((s+l)%1440)}`)))]:p.length?[h('p',{class:'note'},'24시간을 모두 채웠어요.')]:[]));
 $('samples').replaceChildren(...(p.length?[]:[h('p',{class:'note'},'아직 계획이 없어요. 위에서 하나씩 넣거나, 예시로 시작해서 내 계획으로 고쳐 보세요.'),h('div',{class:'chips'},...SAMPLES.map(x=>h('button',{type:'button',onclick:()=>useSample(x)},x.name)))]));
 const o=S.tab==='a'?'b':'a';$('copyPlan').hidden=!(S.two&&!p.length&&S.plans[o].length);$('copyPlan').textContent=`${planName(S,o)} 계획 그대로 가져오기`;
}
function useSample(x){change(()=>{const n=v=>+v.slice(0,2)*60+ +v.slice(2);S.plans[S.two?S.tab:'a']=x.it.map((t,i)=>({id:uid(),s:n(t.slice(0,4)),e:n(t.slice(5,9)),t:t.slice(10),c:t.includes('식사')?3:i%10===3&&i>3?6:i%10===3?7:i%10}))});toast('예시를 넣었어요. 계획을 누르면 고칠 수 있어요.',true)}
function startEdit(i){editing=i.id;setForm(i.s,i.e);$('task').value=i.t;formColor=i.c;syncAll();$('form').scrollIntoView({block:'center',behavior:'smooth'})}
function syncForm(){$('add').textContent=editing?'고치기 완료':'계획 넣기';$('cancelEdit').hidden=!editing;colors()}
$('form').onsubmit=e=>{e.preventDefault();submit()};
$('cancelEdit').onclick=()=>{editing=null;$('task').value='';$('formMsg').hidden=true;syncAll()};
$('task').oninput=autoColor;['sh','sm','eh','em','task'].forEach(i=>$(i).addEventListener('change',()=>$('formMsg').hidden=true));
$('sh').addEventListener('change',()=>{const f=getForm();if(!editing)setForm(f.s,f.s+60)});
$('quick').append(...QUICK.map(q=>h('button',{type:'button',onclick:()=>{$('task').value=q;autoColor()}},q)));
$('clearPlan').onclick=()=>{change(()=>{S.plans[S.two?S.tab:'a']=[];editing=null});toast('계획을 비웠어요.',true)};
$('copyPlan').onclick=()=>change(()=>{S.plans[S.tab]=S.plans[S.tab==='a'?'b':'a'].map(i=>({...i,id:uid()}))});
$('two').onchange=e=>change(()=>{S.two=e.target.checked;S.tab='a';editing=null});
for(const k of['name','goal','from','to'])$(k).oninput=e=>{S[k]=e.target.value;draw();needFonts();commitSoon()};
$('goal').addEventListener('input',e=>{const l=e.target.value.split('\n');if(l.length>3){e.target.value=S.goal=l.slice(0,3).join('\n');draw()}});
$('to').addEventListener('change',()=>{if(S.from&&S.to&&S.to<S.from)toast('끝나는 날이 시작하는 날보다 빨라요.')});

/* ---- 2단계 ---- */
const NAMES={ring:'계획표',title:'제목',period:'방학 기간',goal:'방학 목표',image:'사진',draw:'손그림',text:'글',sticker:''};
const elName=el=>el.type==='sticker'?el.text:el.type==='text'?`글: ${chars(el.text).slice(0,6).join('')}`:el.type==='image'&&S.els.filter(e=>e.type==='image').length>1?`사진 ${el.no||''}`.trim():NAMES[el.type];
// 위에서부터 보이는 순서대로 받아서 저장해요 (숨긴 요소는 제자리)
function setOrder(ids){const q=[...ids].reverse().map(find);let i=0;change(()=>S.els=S.els.map(e=>visible(S,e)?q[i++]:e))}
let dragged=false;
function dragRow(e,li,el){
 const ul=$('layers'),rows=[...ul.children],from=rows.indexOf(li),box=rows.map(r=>({t:r.offsetTop,h:r.offsetHeight})),pn=document.querySelector('.panel'),y0=e.clientY,s0=pn.scrollTop;let y=y0,to=from,on=false,tm;
 dragged=false;
 const step=()=>{const d=y-y0+pn.scrollTop-s0;if(!on){if(Math.abs(d)<5)return;on=dragged=true;li.classList.add('drag')}
  const mid=box[from].t+box[from].h/2+d;to=box.filter((b,i)=>i!==from&&b.t+b.h/2<mid).length;li.style.transform=`translateY(${d}px)`;
  rows.forEach((r,i)=>{if(i!==from)r.style.transform=i>from&&i<=to?`translateY(${-box[from].h}px)`:i<from&&i>=to?`translateY(${box[from].h}px)`:''})};
 const mv=m=>{if(m.pointerId===e.pointerId){y=m.clientY;step()}},
 end=m=>{if(m.pointerId!==e.pointerId)return;removeEventListener('pointermove',mv);removeEventListener('pointerup',end);removeEventListener('pointercancel',end);clearInterval(tm);if(!on)return;
  const ids=rows.map(r=>r.dataset.id);ids.splice(to,0,ids.splice(from,1)[0]);if(to!==from&&m.type==='pointerup')setOrder(ids);else layers()};
 addEventListener('pointermove',mv);addEventListener('pointerup',end);addEventListener('pointercancel',end);
 tm=setInterval(()=>{if(!on)return;const r=pn.getBoundingClientRect(),v=y<r.top+36?-7:y>r.bottom-36?7:0;if(v){pn.scrollTop+=v;step()}},16);
}
function layers(){
 const vs=[...S.els].reverse().filter(el=>visible(S,el));
 $('layers').replaceChildren(...vs.map((el,i)=>{
  const grip=h('button',{type:'button',class:'grip','aria-label':`${elName(el)} 순서 바꾸기. 위아래 방향키로도 옮겨요.`,onkeydown:e=>{const d=e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0;if(!d)return;e.preventDefault();const j=i+d;if(j<0||j>=vs.length)return;const ids=vs.map(x=>x.id);ids.splice(j,0,ids.splice(i,1)[0]);setOrder(ids);$('layers').children[j].querySelector('.grip').focus()}});
  const li=h('li',{class:el.id===sel?'on':'','data-id':el.id},h('button',{type:'button',class:'nm','aria-pressed':String(el.id===sel),onclick:()=>{if(dragged){dragged=false;return}select(el.id===sel?null:el.id);if(sel)$('props').scrollIntoView({block:'nearest'})}},el.type==='image'&&assets[el.asset]?h('img',{src:assets[el.asset].img.src,alt:'',draggable:'false'}):null,elName(el)),grip);
  li.onpointerdown=e=>{if(e.button||e.pointerType!=='mouse'&&e.target!==grip)return;dragRow(e,li,el)};return li}));
 const back=S.els.filter(e=>e.hidden).map(e=>h('button',{type:'button',onclick:()=>change(()=>{e.hidden=false;sel=e.id})},NAMES[e.type]));
 $('adders').replaceChildren(h('button',{type:'button',onclick:()=>addEl({type:'text',text:'하고 싶은 말',size:48})},'글'),h('button',{type:'button',onclick:()=>startPen()},'손그림'),h('button',{type:'button','aria-pressed':String(emojiOpen),onclick:()=>{emojiOpen=!emojiOpen;layers()}},'그림 스티커'),h('button',{type:'button',onclick:()=>pick(false)},'사진 스티커'),...back);
 $('emojiBox').hidden=!emojiOpen;
}

$('emojiBox').append(...EMOJI.map(x=>h('button',{type:'button','aria-label':'스티커 '+x,onclick:()=>addEl({type:'sticker',text:x,size:140})},x)));
let pickBg=false;const pick=b=>{pickBg=b;$('file').value='';$('file').multiple=!b;$('file').click()};
$('file').onchange=async e=>{const fs=[...e.target.files].slice(0,pickBg?1:10);for(const f of fs)await addFile(f,pickBg)};
addEventListener('paste',e=>{const f=[...(e.clipboardData?.files||[])].find(x=>x.type.startsWith('image/'));if(f){e.preventDefault();if(step!==2)go(2);addFile(f)}});
const dz=document.querySelector('.stage');dz.addEventListener('dragover',e=>e.preventDefault());dz.addEventListener('drop',e=>{e.preventDefault();const f=e.dataTransfer.files[0];if(f){if(step!==2)go(2);addFile(f)}else toast('이미지를 내 컴퓨터에 저장한 다음 넣어 주세요.')});
function range(label,min,max,st,val,fn){const i=h('input',{type:'range',min,max,step:st,'aria-label':label});i.value=val;i.oninput=()=>{fn(+i.value);draw();commitSoon()};return h('div',{class:'rng'},h('span',{},label),i)}
function fseg(label,arr,cur,fn){const d=h('div',{class:'seg'});seg(d,arr,cur,v=>change(()=>fn(v)));return h('div',{class:'f'},h('span',{},label),d)}
function props(){
 const el=sel&&find(sel),box=$('props');if(!el){box.hidden=true;return}box.hidden=false;const k=[];
 k.push(h('div',{class:'row between'},h('h2',{},elName(el)),h('button',{class:'link',onclick:()=>select(null)},'고르기 끝')));
 if(el.type==='title'||el.type==='text'){const t=h('textarea',{id:'elText',rows:2,maxlength:80,'aria-label':'내용'});t.value=textOf(S,el);t.oninput=()=>{el.text=t.value;draw();needFonts();layers();commitSoon()};k.push(t);if(el.type==='title'&&el.text!=null)k.push(h('button',{class:'link',style:'align-self:start',onclick:()=>change(()=>delete el.text)},'처음 제목으로'))}
 if(el.type==='period'||el.type==='goal')k.push(h('p',{class:'note'},"내용은 '계획 쓰기'에서 바꿔요."));
 if(touch||innerWidth<=860)k.push(h('p',{class:'note'},el.type==='ring'?'화면에서 파란 점을 끌면 크기가 바뀌어요.':'화면에서 파란 점을 끌면 크기가, 회전 화살표를 끌면 기울기가 바뀌어요.'));
 if(el.type==='ring'){
  k.push(fseg('모양',[['donut','도넛'],['pie','꽉 찬 원']],el.style,v=>el.style=v),range('글씨 크기',.7,1.6,.05,el.lab||1,v=>el.lab=v),fseg('글씨 위치',[['auto','알맞게'],['in','안쪽'],['out','바깥쪽']],el.pos||'auto',v=>el.pos=v),fseg('시각 표시',[['3','3시간마다'],['all','모두'],['none','숨기기']],el.hours,v=>el.hours=v),fseg('원 뒤 받침',[[true,'있음'],[false,'없음']],el.plate??(S.bg.type==='image'),v=>el.plate=v));
 }
 if(isText(el)){
  const sw=h('div',{class:'sw'});swatches(sw,['#1c2733','#ffffff',...palOf(S).slice(0,6)].map(c=>[c,c]),el.color??null,c=>change(()=>{if(c)el.color=c;else delete el.color}),true);k.push(h('div',{class:'f'},h('span',{},'글씨 색'),sw));
  k.push(fseg('글씨 뒤',[['none','없음'],['line','테두리'],['box','상자']],plateOf(S,el),v=>el.plate=v));
  const pl=plateOf(S,el);if(pl!=='none'){const w=h('div',{class:'sw'});swatches(w,['#1c2733','#ffffff',...palOf(S).slice(0,6)].map(c=>[c,c]),el.pc??null,c=>change(()=>{if(c)el.pc=c;else delete el.pc}),true);k.push(h('div',{class:'f'},h('span',{},pl==='box'?'상자 색':'테두리 색'),w))}
  if(el.type!=='period')k.push(fseg('정렬',[['left','왼쪽'],['center','가운데'],['right','오른쪽']],el.align||'center',v=>el.align=v));
 }
 if(isText(el)||el.type==='ring'){const s=h('select',{'aria-label':'이 글씨의 글꼴'},h('option',{value:''},'전체 글꼴과 같게'),...FONTS.map(f=>h('option',{value:f.id},f.name)));s.value=el.font||'';s.onchange=()=>change(()=>{if(s.value)el.font=s.value;else delete el.font});k.push(h('div',{class:'f'},h('span',{},'글꼴'),s))}
 if(el.type==='image'){
  k.push(h('div',{class:'f'},h('span',{},'모양'),h('div',{class:'chips'},...[['none','그대로'],['round','둥글게'],['circle','동그라미'],['heart','하트'],['star','별'],['frame','사진틀']].map(([v,t])=>h('button',{type:'button','aria-pressed':String((el.shape||'none')===v),onclick:()=>change(()=>el.shape=v)},t)))));
  if(el.shape!=='frame')k.push(fseg('흰 테두리',[[true,'있음'],[false,'없음']],!!el.border,v=>el.border=v));
  if(CUT.includes(el.shape))k.push(h('p',{class:'note'},'얼굴처럼 보여 주고 싶은 곳이 가운데 오게 맞춰요.'),range('확대',1,4,.05,el.z||1,v=>el.z=v),range('좌우 위치',0,1,.01,el.fx??.5,v=>el.fx=v),range('위아래 위치',0,1,.01,el.fy??.5,v=>el.fy=v));
  k.push(matchBtn(el.asset));
 }
 if(el.type==='draw')k.push(h('button',{class:'btn',onclick:()=>startPen(el)},'이어서 그리기'));
 k.push(h('div',{class:'chips'},h('button',{onclick:()=>change(()=>el.x=500)},'가로 가운데'),h('button',{onclick:()=>removeEl(el)},'빼기')));
 box.replaceChildren(...k);
}
const tBtns=THEMES.map(t=>{const cv=h('canvas',{width:200,height:300}),c=cv.getContext('2d');c.scale(.2,.2);t.bg(c,1500);c.translate(500,770);disc(c,0,0,300,t.ring);t.pal.slice(0,6).forEach((p,i)=>{c.beginPath();c.moveTo(0,0);c.arc(0,0,285,i*Math.PI/3-1.57,(i+1)*Math.PI/3-1.57);c.fillStyle=p;c.fill()});disc(c,0,0,110,t.ring);
 return h('button',{type:'button','data-t':t.id,onclick:()=>change(()=>{S.theme=t.id;S.themeSet=true;delete S.pal;if(!S.fontSet)S.font=t.font})},cv,t.name)});$('themes').append(...tBtns);
const fBtns=FONTS.map(f=>h('button',{type:'button','data-f':f.id,style:`font-family:"${f.css}",sans-serif;font-weight:${f.w}`,onclick:()=>change(()=>{S.font=f.id;S.fontSet=true;S.els.forEach(e=>delete e.font)})},'즐거운 방학',h('small',{},f.name)));$('fonts').append(...fBtns);
function matchBtn(id){return h('button',{type:'button',class:'btn',onclick:()=>{const a=assets[id],p=a&&photoColors(a.img);if(!p){toast('이 사진에서는 색을 뽑을 수 없어요.');return}change(()=>S.pal=p);toast('사진에서 뽑은 색으로 계획표를 바꿨어요.',true)}},'이 사진 색으로 계획표 맞추기')}
function bg(){
 seg($('bgType'),[['theme','테마 그림'],['color','한 가지 색'],['image','내 사진']],S.bg.type,v=>{if(v==='image'&&!S.bg.asset)pick(true);else change(()=>S.bg.type=v)});
 $('themes').hidden=S.bg.type!=='theme';const o=$('bgOpt');o.replaceChildren();
 if(S.bg.type==='color'){const d=h('div',{class:'sw'});swatches(d,['#ffffff','#fff4d6','#ffe1e6','#dff1ff','#e2f3e4','#e9e2fa','#17324d','#111315'].map(c=>[c,c]),S.bg.color,c=>change(()=>S.bg.color=c));o.append(d)}
 if(S.bg.type==='image')o.append(range(themeOf(S).light?'밝게 덮기':'어둡게 덮기',0,.8,.05,S.bg.dim,v=>S.bg.dim=v),h('button',{class:'btn',onclick:()=>pick(true)},'다른 사진 고르기'),matchBtn(S.bg.asset));
 if(S.pal)o.append(h('button',{class:'link',style:'align-self:start',onclick:()=>change(()=>delete S.pal)},'계획표를 테마 색으로 되돌리기'));
}
$('size').append(...SIZES.map(z=>h('option',{value:z.id},`${z.name} (${z.w}×${z.h})`)));
$('size').onchange=e=>change(()=>{const o=HH();S.size=e.target.value;const n=HH();S.els.forEach(x=>x.y=x.y*n/o);const r=find('ring');if(n<o)r.r=Math.min(r.r,layoutPos(n).ring.r*1.02)});
$('clock').onchange=draw;$('clock').checked=true;
$('big').onclick=()=>{const b=document.body.classList.toggle('big');$('big').textContent=b?'도구 보기':'크게 보기'};
{const d=new Date();document.querySelector('.lk-date').textContent=`${d.getMonth()+1}월 ${d.getDate()}일 ${'일월화수목금토'[d.getDay()]}요일`}

/* ---- 3단계 ---- */
const keys=()=>S.two?['a','b']:['a'];
function checks(){
 const L=[],add=(ok,t)=>L.push(h('li',{class:ok?'':'warn'},t)),r=find('ring'),H=HH();
 for(const k of keys()){const n=S.two?planName(S,k)+' ':'',t=S.tab;S.tab=k;const p=plan(),gm=gaps().reduce((a,x)=>a+x[1],0);S.tab=t;add(p.length&&!gm,!p.length?`${n}계획이 아직 없어요.`:gm?`${n}계획에 빈 시간이 ${dur(gm)} 있어요.`:`${n}계획 24시간을 모두 채웠어요.`)}
 if(!r.hidden){const cl=r.y+boundsOf(S,r).y0<H*.255,ed=r.x-r.r*1.1<0||r.x+r.r*1.1>1000||r.y+r.r*1.1>H;add(!cl,cl?'계획표가 잠금화면 시계에 가려질 수 있어요.':'계획표가 잠금화면 시계와 겹치지 않아요.');if(ed)add(false,'계획표가 화면 밖으로 나가 있어요.')}
 else add(false,'계획표가 화면에서 빠져 있어요.');
 $('check').replaceChildren(...L);const z=sizeOf();$('sizeNote').textContent=`${z.name} 크기(${z.w}×${z.h})로 저장해요. 미리보기의 시계는 저장되지 않아요.`;
 $('pdfNote').textContent=S.two?'평일과 주말 계획표가 A4 한 쪽씩 들어가요.':'A4 한 쪽에 배경화면과 하루 계획, 방학 목표가 함께 들어가요.';
 const on=S.track!==false,d=vacDays(S),m=$('trackMsg');$('track').checked=on;m.hidden=!on||d>0&&d<=MAXDAYS;
 m.replaceChildren(!S.from||!S.to?'방학 기간을 넣으면 날짜마다 색칠하는 체크표가 함께 들어가요.':d>MAXDAYS?`방학 기간이 ${d}일이라 체크표를 만들 수 없어요. ${MAXDAYS}일까지 만들 수 있어요.`:'끝나는 날이 시작하는 날보다 빨라서 체크표를 만들 수 없어요.',h('button',{type:'button',class:'btn',onclick:()=>{go(1);$(S.from?'to':'from').focus()}},'방학 기간 고치기'));
 $('imgBtns').replaceChildren(...keys().map(k=>h('button',{class:'btn main full',onclick:e=>busy(e.currentTarget,()=>saveImage(k))},S.two?`${planName(S,k)} 이미지 저장`:'이미지 저장')));
}
async function busy(b,fn){b.disabled=true;try{await fn()}catch(e){console.error(e);toast('저장하지 못했어요. 다른 브라우저에서 다시 해 보세요.')}finally{b.disabled=false}}
function renderWall(k){const s={...S,tab:k},z=sizeOf(),cv=document.createElement('canvas');cv.width=z.w;cv.height=z.h;drawAll(cv.getContext('2d'),s,HH(),z.w);return cv}
const fname=k=>`${(S.name?S.name+'_':'')}${S.season==='summer'?'여름':'겨울'}방학계획표${k?'_'+k:''}`.replace(/[\\/:*?"<>|]/g,'');
const inapp=/KAKAOTALK|NAVER\(|Instagram|FBAN|FBAV|Line\//i.test(navigator.userAgent);
let out=null;
async function saveImage(k){await needFonts();const cv=renderWall(k),bl=await new Promise((ok,no)=>cv.toBlob(b=>b?ok(b):no(Error('blob')),'image/png'));present(bl,fname(S.two?planName(S,k):'')+'.png',cv.toDataURL('image/png'))}
function present(bl,name,src){
 if(out)URL.revokeObjectURL(out.url);const file=new File([bl],name,{type:bl.type}),url=URL.createObjectURL(bl);out={file,url};
 const pdf=!src;$('saveTitle').textContent=pdf?'PDF가 완성됐어요':'이미지가 완성됐어요';$('saveImg').hidden=pdf;if(!pdf)$('saveImg').src=src;$('saveNote').textContent=pdf?'인쇄하거나 과제로 낼 때 써요.':touch?'버튼이 안 되면 위 이미지를 길게 눌러 저장해요.':'휴대폰으로 옮겨서 배경화면으로 쓰세요.';
 let can=false;try{can=touch&&navigator.canShare&&navigator.canShare({files:[file]})}catch(e){}
 $('shareBtn').hidden=!can;$('shareBtn').textContent=pdf?'파일에 저장하거나 공유하기':'사진첩에 저장하거나 공유하기';$('dlBtn').href=url;$('dlBtn').download=name;$('dlBtn').classList.toggle('main',!can);$('saveDlg').showModal();
}
$('shareBtn').onclick=async()=>{try{await navigator.share({files:[out.file]})}catch(e){if(e.name!=='AbortError')toast('공유할 수 없어요. 아래 내려받기를 눌러 주세요.')}};
$('track').onchange=e=>change(()=>S.track=e.target.checked);
$('pdf').onclick=e=>busy(e.currentTarget,async()=>{await needFonts();const pages=keys().map(k=>drawA4({...S,tab:k},renderWall(k)));const d=vacDays(S);if(S.track!==false&&d&&d<=MAXDAYS)pages.push(...drawTracker(S));present(await makePdf(pages),fname('')+'.pdf')});
function ask(t,ok,fn){$('askText').textContent=t;$('askOk').textContent=ok;$('askOk').onclick=()=>{$('askDlg').close();fn()};$('askDlg').showModal()}
$('wipe').onclick=()=>ask('계획과 꾸민 화면, 넣은 사진을 이 기기에서 모두 지워요. 되돌릴 수 없어요.','모두 지우기',async()=>{clearTimeout(ctimer);await dbDo('readwrite',s=>s.clear()).catch(()=>{});localStorage.removeItem(KEY);for(const k in assets)delete assets[k];S=fresh();sel=null;editing=null;hist.u=[];hist.r=[];hist.cur=ser();histBtns();$('task').value='';setForm(480,540);go(1);toast('모두 지웠어요.')});
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());

/* ---- 공통 ---- */
let tt;function toast(t,u){const b=$('toast');b.firstElementChild.textContent=t;b.lastElementChild.hidden=!u;b.hidden=false;clearTimeout(tt);tt=setTimeout(()=>b.hidden=true,u?5000:3500)}
$('toast').lastElementChild.onclick=()=>{undo();$('toast').hidden=true};
$('undo').onclick=()=>{if(pen){penBack();return}clearTimeout(ctimer);commit();undo()};$('redo').onclick=()=>{endPen();redo()};
function go(n){endPen();step=n;$('toast').hidden=true;document.body.dataset.step=n;document.body.classList.remove('big');$('big').textContent='크게 보기';document.querySelectorAll('.steps button').forEach(b=>+b.dataset.go===n?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'));if(n!==2)sel=null;document.querySelector('.panel').scrollTop=0;$('stageHint').style.visibility=n===2?'':'hidden';syncAll()}
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(+b.dataset.go));
function syncAll(){
 for(const k of['name','goal','from','to'])if($(k).value!==S[k])$(k).value=S[k];
 $('two').checked=S.two;$('size').value=sizeOf().id;
 seg($('season'),[['summer','여름'],['winter','겨울']],S.season,v=>change(()=>{S.season=v;if(!S.themeSet){S.theme=v==='summer'?'sea':'snow';if(!S.fontSet)S.font=themeOf(S).font}}));
 const tabs=S.two?[['a','평일'],['b','주말']]:[],sw=v=>{S.tab=v;editing=null;commit();syncAll()};seg($('planTabs'),tabs,S.tab,sw);seg($('planTabsStage'),tabs,S.tab,sw);
 tBtns.forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===S.theme));fBtns.forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===S.font));
 syncForm();list();layers();props();bg();if(step===3)checks();needFonts();draw();
}
if(inapp){$('inapp').hidden=false;if(/KAKAOTALK/i.test(navigator.userAgent)){$('openExternal').hidden=false;$('openExternal').href='kakaotalk://web/openExternal?url='+encodeURIComponent(location.href)}}
addEventListener('pagehide',()=>{endPen();clearTimeout(ctimer);commit()});
(async()=>{
 try{const j=localStorage.getItem(KEY);if(j){const o=JSON.parse(j);if(o&&o.els&&o.plans){S={...fresh(),...o};S.els=S.els.filter(e=>e.type!=='list')}}}catch(e){}
 hist.cur=ser();histBtns();setForm(480,540);formColor=nextColor();go(1);
 const ids=[...S.els.map(e=>e.asset),S.bg.asset].filter(Boolean);
 for(const id of ids)try{const src=await dbDo('readonly',s=>s.get(id));if(src)await regAsset(id,src)}catch(e){}
 if(ids.length){draw();layers()}
})();
