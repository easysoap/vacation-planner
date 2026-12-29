'use strict';
// 모든 좌표는 가로 1000 단위. 미리보기, 이미지, PDF가 같은 함수를 써요.
const mctx=document.createElement('canvas').getContext('2d');
const fontOf=id=>FONTS.find(f=>f.id===id)||FONTS[0];
const FALL=',"Apple SD Gothic Neo","Malgun Gothic",sans-serif';
const fstr=(id,px)=>{const f=fontOf(id);return `${f.w} ${px*(f.k||1)}px "${f.css}"${FALL}`};
const tw=(id,t,px)=>{mctx.font=fstr(id,100);return mctx.measureText(t).width*px/100};
const lum=h=>{const n=parseInt(h.slice(1,7),16);return[n>>16,n>>8&255,n&255].map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)};
const inkOn=h=>lum(h)>.2?'#1c2733':'#ffffff';
const themeOf=s=>THEMES.find(t=>t.id===s.theme)||THEMES[0];
const palOf=s=>s.pal||themeOf(s).pal;
const colorOf=(s,c)=>typeof c==='number'?palOf(s)[c%10]:c;
const inkOf=s=>s.bg.type==='color'?inkOn(s.bg.color):themeOf(s).ink;
const planOf=(s,k)=>s.plans[s.two?k:'a'];
const PLAN={a:'하루',b:'주말'};
const planName=(s,k)=>!s.two?'하루':k==='a'?'평일':'주말';
const len=i=>((i.e-i.s+1440)%1440)||1440;
const clock=m=>{const h=Math.floor(m/60),n=m%60;return `${h===0?'밤':h===12?'낮':h<12?'오전':'오후'} ${h%12||12}:${String(n).padStart(2,'0')}`};
const chars=t=>window.Intl&&Intl.Segmenter?[...new Intl.Segmenter('ko').segment(t)].map(x=>x.segment):Array.from(t);

function textOf(s,el){
 if(el.type==='title')return el.text??`${s.name?s.name+'의 ':'나의 '}${s.season==='summer'?'여름':'겨울'}방학`;
 if(el.type==='period'){const f=d=>{const[,m,x]=d.split('-');return `${+m}월 ${+x}일`};return s.from&&s.to?`${f(s.from)} ~ ${f(s.to)}`:s.from?`${f(s.from)}부터`:s.to?`${f(s.to)}까지`:''}
 if(el.type==='goal')return s.goal.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,3).join('\n');
 if(el.type==='list')return sorted(planOf(s,s.tab)).map(i=>`${clock(i.s)}  ${i.t}`).join('\n');
 return el.text||'';
}
const sorted=p=>[...p].sort((a,b)=>a.s-b.s);
const isText=el=>['title','period','goal','text','list'].includes(el.type);
function wrap(font,text,px,max){
 const out=[];
 for(const ln of text.split('\n')){let cur='';for(const ch of chars(ln)){if(cur&&tw(font,cur+ch,px)>max){const sp=cur.lastIndexOf(' ');if(sp>0&&ch!==' '){out.push(cur.slice(0,sp));cur=cur.slice(sp+1)+ch}else{out.push(cur);cur=ch===' '?'':ch}}else cur+=ch}out.push(cur)}
 return out;
}

/* ---- 원 안 글씨 자리 찾기 ---- */
function splits(t){
 const r=[[t]],w=t.split(' ').filter(Boolean);
 if(w.length>1)for(let i=1;i<w.length;i++)r.push([w.slice(0,i).join(' '),w.slice(i).join(' ')]);
 if(w.length>2)r.push(w.slice(0,3).concat(w.length>3?[w.slice(3).join(' ')]:[]));
 const c=chars(t);if(w.length===1&&c.length>4){const m=Math.ceil(c.length/2);r.push([c.slice(0,m).join(''),c.slice(m).join('')])}
 return r;
}
function place(font,t,mid,span,R,r0,base,pos){
 const half=span/2,opts=splits(t).map(l=>({l,w:Math.max(...l.map(x=>tw(font,x,1))),n:l.length}));
 const cand=pos==='in'?[.35,.45]:pos==='out'?[.75,.66,.58]:[.56,.64,.48,.72];
 const ok=(cx,cy,w,h)=>{
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){if(Math.abs(i)<2&&Math.abs(j)<2)continue;
   const x=cx+w*i/4,y=cy+h*j/4,r=Math.hypot(x,y);if(r<r0+5||r>R-7)return false;
   if(span<6.2){let d=Math.atan2(y,x)-mid;d=Math.abs(Math.atan2(Math.sin(d),Math.cos(d)));if(d+5/r>half)return false}}
  return true};
 let hor=null;
 for(let f=base;f>=20&&!hor;f-=2)for(const o of opts){for(const q of cand){const rc=r0+(R-r0)*q,cx=rc*Math.cos(mid),cy=rc*Math.sin(mid);if(ok(cx,cy,o.w*f,o.n*f*1.12)){hor={k:'h',f,l:o.l,x:cx,y:cy};break}}if(hor)break}
 let rad=null;const w1=opts[0].w;
 for(let f=base;f>=18;f-=1){const w=w1*f;if(w>R-r0-20)continue;
  const free=R-r0-20-w,out=R-10-(pos==='in'?free:pos==='out'?0:free*.35),inn=out-w;
  if(span>3||2*inn*Math.tan(half)>=f*1.02){rad={k:'r',f,l:[t],a:mid,r:(out+inn)/2};break}}
 if(hor&&(!rad||hor.f>=rad.f*.72))return hor;
 return rad;
}
let ringCache={k:'',v:null};
function ringLayout(s,el){
 const items=sorted(planOf(s,s.tab)),font=el.font||s.font,R=el.r,r0=R*(el.style==='pie'?.2:.36);
 const k=JSON.stringify([items.map(i=>[i.s,i.e,i.t]),font,R,el.style,el.lab,el.pos,fontEpoch]);
 if(ringCache.k===k)return ringCache.v;
 const base=R*.105*(el.lab||1),labels=[],notes=[];
 items.forEach(i=>{const span=len(i)/1440*2*Math.PI,a=i.s/1440*2*Math.PI-Math.PI/2;const p=place(font,i.t,a+span/2,span,R,r0,base,el.pos);p?labels.push([i,p]):notes.push(i)});
 const nf=Math.max(22,R*.07),rows=[];let row=[],x=0;
 notes.forEach(i=>{const t=`${clock(i.s)} ${i.t}`,w=nf*1.1+tw(font,t,nf);if(row.length&&x+w+nf>R*2.1){rows.push({row,w:x-nf});row=[];x=0}row.push({i,t,x});x+=w+nf});
 if(row.length)rows.push({row,w:x-nf});
 return(ringCache={k,v:{items,font,R,r0,labels,rows,nf,pad:R*.14}}).v;
}
let fontEpoch=0;
function drawRing(c,s,el){
 const T=themeOf(s),L=ringLayout(s,el),{R,r0,font,nf,pad}=L,ink=inkOf(s),TAU=2*Math.PI,ang=m=>m/1440*TAU-Math.PI/2;
 c.save();c.translate(el.x,el.y);c.textAlign='center';c.textBaseline='middle';
 const plate=el.plate??(s.bg.type==='image');
 if(plate){disc(c,0,0,R+pad,T.light?'#ffffffd9':'#10131cd0')}
 const hk=plate?(T.light?'#1c2733':'#ffffff'):ink;
 disc(c,0,0,R,T.ring);
 L.items.forEach(i=>{const a=ang(i.s),b=a+len(i)/1440*TAU;c.beginPath();c.moveTo(0,0);c.arc(0,0,R,a,b);c.closePath();c.fillStyle=colorOf(s,i.c);c.fill()});
 c.strokeStyle=T.ring;c.lineWidth=Math.max(2,R*.009);
 if(L.items.length)new Set(L.items.flatMap(i=>[i.s,i.e])).forEach(m=>{const a=ang(m);c.beginPath();c.moveTo(0,0);c.lineTo(R*Math.cos(a),R*Math.sin(a));c.stroke()});
 else{c.save();c.strokeStyle=T.line+'33';c.setLineDash([8,10]);for(let h=0;h<24;h+=3){const a=ang(h*60);c.beginPath();c.moveTo(0,0);c.lineTo(R*Math.cos(a),R*Math.sin(a));c.stroke()}c.restore()}
 c.beginPath();c.arc(0,0,R,0,TAU);c.strokeStyle=T.line;c.lineWidth=R*.012;c.stroke();
 L.labels.forEach(([i,p])=>{
  c.save();c.fillStyle=inkOn(colorOf(s,i.c));c.font=fstr(font,p.f);
  if(p.k==='h'){c.translate(p.x,p.y);p.l.forEach((t,n)=>c.fillText(t,0,(n-(p.l.length-1)/2)*p.f*1.12+p.f*.04))}
  else{c.translate(p.r*Math.cos(p.a),p.r*Math.sin(p.a));c.rotate(p.a+(Math.cos(p.a)<-1e-9?Math.PI:0));c.fillText(p.l[0],0,p.f*.04)}
  c.restore()});
 disc(c,0,0,r0,T.ring);c.beginPath();c.arc(0,0,r0,0,TAU);c.strokeStyle=T.line;c.lineWidth=R*.008;c.stroke();
 c.fillStyle=inkOn(T.ring);const ct=planName(s,s.tab),cf=el.style==='pie'?R*.12:R*.17;c.font=fstr(font,cf);c.fillText(ct,0,cf*.04);
 if(el.hours!=='none'){
  c.strokeStyle=c.fillStyle=hk;c.lineWidth=R*.008;
  for(let h=0;h<24;h++){const a=ang(h*60),big=h%3===0,l=big?R*.03:R*.016;c.beginPath();c.moveTo((R+4)*Math.cos(a),(R+4)*Math.sin(a));c.lineTo((R+4+l)*Math.cos(a),(R+4+l)*Math.sin(a));c.stroke();
   if(big||el.hours==='all'){const f=R*(big?.068:.05);c.font=fstr(font,f);c.fillText(h===0?'자정':h===12?'정오':h%12,(R+pad*.62)*Math.cos(a),(R+pad*.62)*Math.sin(a)+f*.04)}}
 }
 let y=R+pad+nf*.9;c.textAlign='left';c.font=fstr(font,nf);
 L.rows.forEach(({row,w})=>{if(plate){c.fillStyle=T.light?'#ffffffd9':'#10131cd0';c.beginPath();rr(c,-w/2-nf*.5,y-nf*.75,w+nf,nf*1.5,nf*.5);c.fill()}
  row.forEach(({i,t,x})=>{disc(c,-w/2+x+nf*.35,y,nf*.35,colorOf(s,i.c));c.fillStyle=hk;c.fillText(t,-w/2+x+nf*1.1,y)});y+=nf*1.55});
 c.restore();
}
function rr(c,x,y,w,h,r){r=Math.min(r,w/2,h/2);c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}

function textBox(s,el){
 const font=el.font||s.font,lines=wrap(font,textOf(s,el),el.size,940),w=Math.max(10,...lines.map(l=>tw(font,l,el.size))),lh=el.size*1.32;
 return{font,lines,w,lh,h:lines.length*lh};
}
const plateOf=(s,el)=>el.plate??(el.type==='goal'?'box':s.bg.type==='image'?'line':'none');
// 가운데(el.x, el.y)를 기준으로 한 네모
function boundsOf(s,el){
 if(el.type==='ring'){const L=ringLayout(s,el),q=L.R+L.pad;return{x0:-q,y0:-q,x1:q,y1:q+(L.rows.length?L.rows.length*L.nf*1.55+L.nf*.4:0)}}
 let w,h;
 if(isText(el)){const b=textBox(s,el),p=plateOf(s,el)==='box'?el.size*.6:el.size*.1;w=b.w+p*2;h=b.h+p*1.2}
 else if(el.type==='sticker')w=h=el.size*1.15;
 else if(el.type==='draw'){w=el.bw*el.k;h=el.bh*el.k}
 else{const a=assets[el.asset],m=edge(el)*2;w=el.w+m;h=(CUT.includes(el.shape)?el.w:el.w*(a?a.h/a.w:1))+m}
 return{x0:-w/2,y0:-h/2,x1:w/2,y1:h/2};
}
function drawText(c,s,el){
 const b=textBox(s,el),T=themeOf(s),pl=plateOf(s,el),al=el.align||(el.type==='list'?'left':'center');
 if(!b.lines.join(''))return;
 c.save();c.translate(el.x,el.y);c.rotate(el.rot||0);
 let col=el.color?colorOf(s,el.color):pl==='box'?inkOn(T.ring):inkOf(s);
 if(pl==='box'){const p=el.size*.6;c.beginPath();rr(c,-b.w/2-p,-b.h/2-p*.6,b.w+2*p,b.h+p*1.2,el.size*.45);c.fillStyle=T.ring+'ee';c.fill()}
 c.font=fstr(b.font,el.size);c.textBaseline='middle';c.textAlign=al;const x=al==='left'?-b.w/2:al==='right'?b.w/2:0;
 b.lines.forEach((l,i)=>{const y=(i-(b.lines.length-1)/2)*b.lh+el.size*.04;if(pl==='line'){c.lineJoin='round';c.lineWidth=el.size*.22;c.strokeStyle=lum(col)>.35?'#10131cd9':'#ffffffe6';c.strokeText(l,x,y)}c.fillStyle=col;c.fillText(l,x,y)});
 c.restore();
}
const CUT=['circle','heart','star'],edge=el=>el.border&&el.shape!=='frame'?el.w*.045:0;
function shapePath(c,sh,w,h){
 c.beginPath();const r=w/2;
 if(sh==='circle')c.arc(0,0,r,0,7);
 else if(sh==='heart'){c.moveTo(0,r*.92);c.bezierCurveTo(-r*.55,r*.5,-r,r*.12,-r,-r*.36);c.bezierCurveTo(-r,-r*.98,-r*.24,-r*1.08,0,-r*.5);c.bezierCurveTo(r*.24,-r*1.08,r,-r*.98,r,-r*.36);c.bezierCurveTo(r,r*.12,r*.55,r*.5,0,r*.92);c.closePath()}
 else if(sh==='star'){for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,q=i%2?r*.56:r;c.lineTo(q*Math.cos(a),q*Math.sin(a)+r*.05)}c.closePath()}
 else rr(c,-w/2,-h/2,w,h,w*.1);
}
// 투명한 부분을 살려 모양을 따라가는 흰 테두리를 만들어 두고 다시 써요
function outlined(a){
 if(a.out)return a.out;const m=Math.ceil(a.w*.045),W=a.w+2*m,H=a.h+2*m,s=document.createElement('canvas'),o=document.createElement('canvas');s.width=o.width=W;s.height=o.height=H;
 const c=s.getContext('2d');for(let i=0;i<32;i++){const t=i*Math.PI/16;c.drawImage(a.img,m+m*Math.cos(t),m+m*Math.sin(t))}c.globalCompositeOperation='source-in';c.fillStyle='#fff';c.fillRect(0,0,W,H);
 const d=o.getContext('2d');d.drawImage(s,0,0);d.drawImage(a.img,m,m);return a.out=o;
}
function drawImg(c,s,el){
 const a=assets[el.asset];if(!a||!a.img)return;const m=edge(el),b=boundsOf(s,el),w=el.w,h=(b.y1-m)*2,sh=el.shape;
 c.save();c.translate(el.x,el.y);c.rotate(el.rot||0);
 if(sh==='frame'){const f=w*.045;c.fillStyle='#fff';c.shadowColor='#0004';c.shadowBlur=14;c.fillRect(-w/2,-h/2,w,h);c.shadowColor='transparent';c.drawImage(a.img,-w/2+f,-h/2+f,w-2*f,h-2*f)}
 else if(sh==='none'||!sh){if(m)c.drawImage(outlined(a),-w/2-m,-h/2-m,w+2*m,h+2*m);else c.drawImage(a.img,-w/2,-h/2,w,h)}
 else{shapePath(c,sh,w,h);if(m){c.strokeStyle=c.fillStyle='#fff';c.lineJoin='round';c.lineWidth=m*2;c.stroke();c.fill()}c.clip();
  if(CUT.includes(sh))cover(c,a,-w/2,-w/2,w,w,el.fx,el.fy,el.z);else c.drawImage(a.img,-w/2,-h/2,w,h)}
 c.restore();
}
function cover(c,a,x,y,w,h,fx=.5,fy=.5,z=1){const k=Math.max(w/a.w,h/a.h)*z,iw=a.w*k,ih=a.h*k;c.drawImage(a.img,x+(w-iw)*fx,y+(h-ih)*fy,iw,ih)}
function drawBg(c,s,H){
 const T=themeOf(s),a=s.bg.type==='image'&&assets[s.bg.asset];
 if(s.bg.type==='color')fill(c,H,s.bg.color);
 else if(a&&a.img){cover(c,a,0,0,1000,H);if(s.bg.dim)fill(c,H,(T.light?'rgba(255,255,255,':'rgba(12,16,28,')+s.bg.dim+')')}
 else T.bg(c,H);
}
const visible=(s,el)=>!el.hidden&&(!isText(el)||textOf(s,el)!==''||el.type==='text');
function drawAll(c,s,H,px){
 const g=s.els.find(e=>e.type==='goal'),q=s.els.find(e=>e.type==='ring');
 if(g&&g.auto){const gh=boundsOf(s,g).y1;g.y=q.hidden?H*.85:Math.min(H-gh-10,q.y+boundsOf(s,q).y1+gh+16)}
 c.save();c.scale(px/1000,px/1000);c.beginPath();c.rect(0,0,1000,H);c.clip();drawBg(c,s,H);
 s.els.forEach(el=>{if(!visible(s,el))return;
  if(el.type==='ring')drawRing(c,s,el);else if(isText(el))drawText(c,s,el);else if(el.type==='image')drawImg(c,s,el);else if(el.type==='draw')drawInk(c,el);
  else{c.save();c.translate(el.x,el.y);c.rotate(el.rot||0);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#000';c.font=`${el.size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;c.fillText(el.text,0,el.size*.06);c.restore()}});
 c.restore();
}
function drawA4(s,wall){
 const W=1654,A=2339,cv=document.createElement('canvas');cv.width=W;cv.height=A;const c=cv.getContext('2d'),f=s.font,ink='#1c2733';
 c.fillStyle='#fff';c.fillRect(0,0,W,A);c.fillStyle=ink;c.textBaseline='alphabetic';
 const title=textOf(s,s.els.find(e=>e.type==='title')).replace(/\n/g,' ');let tf=76;while(tw(f,title,tf)>W-200&&tf>36)tf-=2;c.font=fstr(f,tf);c.fillText(title,100,170);
 c.font=fstr(f,38);c.fillStyle='#4d6274';c.fillText([s.two?planName(s,s.tab)+' 계획표':'하루 계획표',textOf(s,{type:'period'})].filter(Boolean).join('   '),100,235);
 c.fillStyle=ink;c.fillRect(100,270,W-200,4);
 let iw=850,ih=iw*wall.height/wall.width;if(ih>1880){ih=1880;iw=ih*wall.width/wall.height}
 c.save();c.beginPath();rr(c,100,330,iw,ih,34);c.clip();c.drawImage(wall,100,330,iw,ih);c.restore();c.beginPath();rr(c,100,330,iw,ih,34);c.strokeStyle='#c9d6d8';c.lineWidth=3;c.stroke();
 const x=100+iw+60,w=W-100-x,items=sorted(planOf(s,s.tab)),goal=textOf(s,{type:'goal'});let y=350;
 const head=t=>{c.fillStyle=ink;c.font=fstr(f,46);c.textBaseline='middle';c.fillText(t,x,y+16);y+=70};
 const goalLines=goal?wrap(f,goal,34,w):[];
 head('하루 계획');const room=A-150-y-(goal?120+goalLines.length*52:0),rh=Math.min(104,room/Math.max(1,items.length)),tf2=Math.min(38,rh*.4);
 items.forEach(i=>{c.beginPath();rr(c,x,y+rh*.1,14,rh*.74,7);c.fillStyle=colorOf(s,i.c);c.fill();c.fillStyle='#4d6274';c.font=fstr(f,tf2*.72);c.fillText(`${clock(i.s)} ~ ${clock(i.e)}`,x+34,y+rh*.25);c.fillStyle=ink;let q=tf2;while(tw(f,i.t,q)>w-34&&q>14)q--;c.font=fstr(f,q);c.fillText(i.t,x+34,y+rh*.65);y+=rh});
 if(goal){y+=50;head('방학 목표');c.font=fstr(f,34);goalLines.forEach(l=>{c.fillText(l,x,y+10);y+=52})}
 return cv;
}
// 그림(JPEG) 한 장이 한 쪽인 PDF를 직접 만들어요
async function makePdf(cvs){
 const enc=new TextEncoder(),parts=[],off=[];let pos=0;const put=d=>{const b=typeof d==='string'?enc.encode(d):d;parts.push(b);pos+=b.length};
 const obj=(n,fn)=>{off[n]=pos;put(`${n} 0 obj\n`);fn();put('\nendobj\n')};
 put('%PDF-1.4\n');put(new Uint8Array([37,226,227,207,211,10]));
 obj(1,()=>put('<</Type/Catalog/Pages 2 0 R>>'));obj(2,()=>put(`<</Type/Pages/Count ${cvs.length}/Kids[${cvs.map((_,i)=>`${3+i*3} 0 R`).join(' ')}]>>`));
 for(let i=0;i<cvs.length;i++){const n=3+i*3,cv=cvs[i],bl=await new Promise(r=>cv.toBlob(r,'image/jpeg',.93)),j=new Uint8Array(await bl.arrayBuffer()),st='q 595.28 0 0 841.89 0 0 cm /I Do Q';
  obj(n,()=>put(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I ${n+1} 0 R>>>>/Contents ${n+2} 0 R>>`));
  obj(n+1,()=>{put(`<</Type/XObject/Subtype/Image/Width ${cv.width}/Height ${cv.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>\nstream\n`);put(j);put('\nendstream')});
  obj(n+2,()=>put(`<</Length ${st.length}>>\nstream\n${st}\nendstream`))}
 const x=pos,N=3+cvs.length*3;put(`xref\n0 ${N}\n0000000000 65535 f \n`);for(let i=1;i<N;i++)put(String(off[i]).padStart(10,'0')+' 00000 n \n');
 put(`trailer\n<</Size ${N}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);return new Blob(parts,{type:'application/pdf'});
}
