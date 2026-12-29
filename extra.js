'use strict';
/* ---- 하루 돌아보기 ---- */
const CATS=[['sleep','잠'],['eat','식사'],['study','공부·독서'],['move','운동'],['screen','화면 보기'],['rest','쉬기·놀기'],['life','씻기·생활'],['etc','그 밖의 일']];
const CATW=[
 ['sleep',/(^|\s|낮|늦|꿀)잠($|\s|자|들)|취침|수면/],['rest',/보드 ?게임/],
 ['move',/운동|축구|농구|야구|수영|태권|줄넘기|자전거|산책|달리기|배드민턴|탁구|스트레칭|요가|헬스|체육|스케이트|스키|발레|댄스|춤|등산|조깅|훈련/],
 ['study',/공부|숙제|학원|독서|책|수학|영어|국어|과학|사회|코딩|문제집|학습|과외|한자|단어|일기|복습|예습|인강|논술|수업/],
 ['screen',/게임|유튜브|영상|TV|티비|텔레비전|영화|핸드폰|휴대폰|스마트폰|컴퓨터|넷플|틱톡|인스타|웹툰|애니/i],
 ['eat',/식사|밥|간식|점심|급식|^아침$|^저녁$/],
 ['rest',/휴식|쉬|놀|친구|가족|취미|자유|음악|그림|악기|피아노|기타|만들기|여행|수다/],
 ['life',/씻|샤워|세수|양치|목욕|준비|정리|청소|설거지|집안일|빨래|기상|이동|심부름/]];
const guess=t=>(CATW.find(([,r])=>r.test(t))||['etc'])[0];
const catOf=i=>i.g||guess(i.t);
function lookBack(p){
 const sum={};p.forEach(i=>{const c=catOf(i);sum[c]=(sum[c]||0)+len(i)});
 const total=Object.values(sum).reduce((a,b)=>a+b,0),q=[],v=c=>sum[c]||0;
 if(total>=1080){ // 18시간 넘게 채웠을 때만 물어봐요
  let run=0,best=0,end=-1;for(const i of sorted(p)){if(catOf(i)==='study'){run=(i.s===end?run:0)+len(i);end=i.s+len(i);best=Math.max(best,run)}}
  if(!v('sleep'))q.push('잠자는 시간이 안 보여요. 몇 시에 자고 몇 시에 일어날까요?');
  else if(v('sleep')<480)q.push(`잠자는 시간이 ${dur(v('sleep'))}이에요. 다음 날 개운하게 일어날 수 있을까요?`);
  if(!v('rest')&&!v('screen'))q.push('쉬거나 노는 시간이 없어요. 며칠 동안 계속 지킬 수 있을까요?');
  if(v('study')>=480)q.push(`공부가 ${dur(v('study'))}이에요. 방학 내내 지킬 수 있는 만큼인가요?`);
  else if(best>=180)q.push(`공부가 ${dur(best)} 동안 쉬지 않고 이어져요. 중간에 쉬는 시간을 넣어 볼까요?`);
  if(v('screen')>=180)q.push(`화면 보는 시간이 ${dur(v('screen'))}이에요. 이 가운데 다른 일로 바꾸고 싶은 시간이 있나요?`);
  if(!v('move'))q.push('몸을 움직이는 시간이 없어요. 짧은 산책이라도 넣어 볼까요?');
  if(!q.length)q.push('여러 가지 일이 골고루 들어 있어요. 가장 기대되는 시간은 언제인가요?');
 }
 return{rows:CATS.filter(([c])=>sum[c]).map(([c,n])=>[n,sum[c]]).sort((a,b)=>b[1]-a[1]),q:q.slice(0,3)};
}

/* ---- 실천 체크표 ---- */
const day=d=>{const[y,m,x]=d.split('-').map(Number);return new Date(y,m-1,x)};
const MAXDAYS=100;
function vacDays(s){if(!s.from||!s.to)return 0;const n=Math.round((day(s.to)-day(s.from))/864e5)+1;return n>0?n:0}
function drawTracker(s){
 const n=vacDays(s),st=day(s.from),lead=st.getDay(),weeks=Math.ceil((lead+n)/7),per=11,pages=Math.ceil(weeks/per),out=[];
 const goals=textOf(s,{type:'goal'}).split('\n').filter(Boolean),f=s.font,ink='#1c2733',sub='#4d6274',M=100,W=1654,cw=(W-2*M)/7;
 for(let pg=0;pg<pages;pg++){
  const cv=document.createElement('canvas');cv.width=W;cv.height=2339;const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,W,2339);
  c.fillStyle=ink;c.textBaseline='alphabetic';c.font=fstr(f,72);c.fillText(`${s.name?s.name+'의 ':''}방학 실천 체크표`,M,170);
  c.fillStyle=sub;c.font=fstr(f,36);c.fillText(textOf(s,{type:'period'})+(pages>1?`   ${pg+1}/${pages}`:''),M,232);
  let y=290;c.textBaseline='middle';const list=goals.length?goals:['계획표대로 보낸 날'];
  c.fillStyle=ink;c.font=fstr(f,34);c.fillText('지킨 날에 색칠해요',M,y);y+=58;
  list.forEach((g,i)=>{c.beginPath();c.arc(M+22,y,21,0,7);c.fillStyle=palOf(s)[i];c.fill();c.strokeStyle=ink;c.lineWidth=2;c.stroke();c.textAlign='center';if(list.length>1){c.fillStyle=inkOn(palOf(s)[i]);c.font=fstr(f,26);c.fillText(i+1,M+22,y+1)}c.textAlign='left';c.fillStyle=ink;let z=36;while(tw(f,g,z)>W-2*M-70&&z>18)z--;c.font=fstr(f,z);c.fillText(g,M+60,y);y+=58});
  y+=14;c.textAlign='center';c.font=fstr(f,32);[...'일월화수목금토'].forEach((t,i)=>{c.fillStyle=i===0?'#c0392b':i===6?'#2563a8':ink;c.fillText(t,M+cw*(i+.5),y+18)});y+=48;
  const rows=Math.min(per,weeks-pg*per),last=pg===pages-1,rh=Math.min(200,(2339-(last?400:110)-y)/rows);
  for(let r=0;r<rows;r++)for(let k=0;k<7;k++){
   const idx=(pg*per+r)*7+k-lead,x=M+k*cw,yy=y+r*rh;c.strokeStyle='#b9c7cb';c.lineWidth=2;
   if(idx<0||idx>=n){c.fillStyle='#f3f6f6';c.fillRect(x,yy,cw,rh);c.strokeRect(x,yy,cw,rh);continue}
   c.strokeRect(x,yy,cw,rh);const d=new Date(st.getFullYear(),st.getMonth(),st.getDate()+idx);
   c.fillStyle=k===0?'#c0392b':k===6?'#2563a8':ink;c.textAlign='left';c.font=fstr(f,32);c.fillText(idx===0||d.getDate()===1?`${d.getMonth()+1}/${d.getDate()}`:d.getDate(),x+14,yy+30);
   const q=list.length,rad=Math.min(q>1?27:38,(rh-60)/2-6),gap=cw/q;c.textAlign='center';
   list.forEach((_,i)=>{const cx=x+gap*(i+.5),cy=yy+48+(rh-54)/2;c.beginPath();c.arc(cx,cy,rad,0,7);c.strokeStyle='#6b7f8a';c.lineWidth=2.5;c.stroke();if(q>1){c.fillStyle='#93a4ac';c.font=fstr(f,24);c.fillText(i+1,cx,cy+1)}});
  }
  if(last){let q=y+rows*rh+72;c.textAlign='left';['방학 동안 가장 잘 지킨 것','다음 방학에 바꾸고 싶은 것'].forEach(t=>{c.fillStyle=ink;c.font=fstr(f,36);c.fillText(t,M,q);const x=M+tw(f,t,36)+30;c.beginPath();c.moveTo(x,q+22);c.lineTo(W-M,q+22);c.strokeStyle='#93a4ac';c.lineWidth=2;c.stroke();q+=110})}
  out.push(cv);
 }
 return out;
}

/* ---- 사진에서 색 뽑기 (OKLab에서 비슷한 색끼리 묶어요) ---- */
const toLin=v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4,toS=v=>Math.round(255*Math.min(1,Math.max(0,v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)));
function lab(r,g,b){r=toLin(r);g=toLin(g);b=toLin(b);const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);return[.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]}
function hex([L,a,b]){const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;return'#'+[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s].map(v=>toS(v).toString(16).padStart(2,'0')).join('')}
const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
function photoColors(img){
 const cv=document.createElement('canvas');cv.width=cv.height=64;const c=cv.getContext('2d',{willReadFrequently:true});c.drawImage(img,0,0,64,64);const d=c.getImageData(0,0,64,64).data,P=[];
 for(let i=0;i<d.length;i+=4)if(d[i+3]>128)P.push(lab(d[i],d[i+1],d[i+2]));
 if(!P.length)return null;
 let C=[P[P.length>>1]];while(C.length<10){let b=null,bd=.0;for(const p of P){const m=Math.min(...C.map(q=>dist(p,q)));if(m>bd){bd=m;b=p}}if(!b||bd<.03)break;C.push(b)}
 let N;for(let t=0;t<8;t++){const S=C.map(()=>[0,0,0,0]);for(const p of P){let k=0,m=9;C.forEach((q,i)=>{const x=dist(p,q);if(x<m){m=x;k=i}});const s=S[k];s[0]+=p[0];s[1]+=p[1];s[2]+=p[2];s[3]++}N=S.map(s=>s[3]);C=C.map((q,i)=>N[i]?[S[i][0]/N[i],S[i][1]/N[i],S[i][2]/N[i]]:q)}
 const rank=C.map((q,i)=>[q,(N[i]/P.length)**.5*(.25+Math.hypot(q[1],q[2])*6)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
 const out=[],fit=q=>[Math.min(.93,Math.max(.45,q[0])),q[1],q[2]],put=(q,min)=>{q=fit(q);if(out.every(o=>dist(o,q)>min))out.push(q)};
 for(const q of rank)if(out.length<6)put(q,.09);
 const base=out.slice();for(const min of[.08,.05,.025,0])for(const dl of[.16,-.16,.28,-.28,.08,-.08])for(const q of base)if(out.length<10)put([q[0]+dl,q[1]*(dl>0?.75:1),q[2]*(dl>0?.75:1)],min);
 while(out.length<10)out.push(out[out.length%base.length]);
 return out.map(hex);
}

/* ---- 손그림 ---- */
function strokePath(c,s,ox=0,oy=0){
 const p=s.p;c.save();c.globalAlpha=s.a||1;c.strokeStyle=c.fillStyle=s.c;c.lineWidth=s.w;c.lineCap=c.lineJoin='round';c.beginPath();
 if(p.length<4){c.arc(p[0]-ox,p[1]-oy,s.w/2,0,7);c.fill()}
 else{c.moveTo(p[0]-ox,p[1]-oy);for(let i=2;i<p.length-2;i+=2)c.quadraticCurveTo(p[i]-ox,p[i+1]-oy,(p[i]+p[i+2])/2-ox,(p[i+1]+p[i+3])/2-oy);c.lineTo(p[p.length-2]-ox,p[p.length-1]-oy);c.stroke()}
 c.restore();
}
function drawInk(c,el){c.save();c.translate(el.x,el.y);c.rotate(el.rot||0);c.scale(el.k,el.k);el.strokes.forEach(s=>strokePath(c,s));c.restore()}
function nearStroke(s,x,y,r){const p=s.p,R=r+s.w/2;for(let i=0;i<p.length;i+=2){const ax=p[i],ay=p[i+1],bx=p[i+2]??ax,by=p[i+3]??ay,dx=bx-ax,dy=by-ay,t=Math.min(1,Math.max(0,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));if(Math.hypot(x-ax-t*dx,y-ay-t*dy)<R)return true}return false}
