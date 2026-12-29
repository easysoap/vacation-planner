'use strict';
// 글꼴: 귀여운 느낌에서 진지한 느낌 순서
const FONTS=[
 {id:'jua',name:'동글동글',css:'Jua',w:400,q:'Jua'},
 {id:'gaegu',name:'개구쟁이',css:'Gaegu',w:700,q:'Gaegu:wght@700',k:1.18},
 {id:'melody',name:'수줍은',css:'Hi Melody',w:400,q:'Hi+Melody',k:1.15},
 {id:'pen',name:'손글씨',css:'Nanum Pen Script',w:400,q:'Nanum+Pen+Script',k:1.28},
 {id:'dohyeon',name:'씩씩한',css:'Do Hyeon',w:400,q:'Do+Hyeon'},
 {id:'dodum',name:'부드러운',css:'Gowun Dodum',w:400,q:'Gowun+Dodum'},
 {id:'plex',name:'깔끔한',css:'IBM Plex Sans KR',w:600,q:'IBM+Plex+Sans+KR:wght@400;500;600;700'},
 {id:'batang',name:'차분한',css:'Gowun Batang',w:700,q:'Gowun+Batang:wght@700'},
 {id:'myeongjo',name:'진지한',css:'Nanum Myeongjo',w:700,q:'Nanum+Myeongjo:wght@700'},
];
function rnd(seed){let s=seed;return()=>(s=(s*16807)%2147483647)/2147483647}
const fill=(c,H,f)=>{c.fillStyle=f;c.fillRect(0,0,1000,H)};
const grad=(c,H,...st)=>{const g=c.createLinearGradient(0,0,0,H);st.forEach(([o,x])=>g.addColorStop(o,x));fill(c,H,g)};
const disc=(c,x,y,r,f)=>{c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=f;c.fill()};
function wave(c,H,y,amp,len,ph,f){c.beginPath();c.moveTo(0,H);for(let x=0;x<=1000;x+=20)c.lineTo(x,y+Math.sin(x/len+ph)*amp);c.lineTo(1000,H);c.closePath();c.fillStyle=f;c.fill()}
const THEMES=[
 {id:'sea',name:'여름 바다',font:'jua',ink:'#0d3d5c',ring:'#fffdf5',line:'#0d3d5c',light:true,
  pal:['#ffd45e','#ff9b71','#7fd1c7','#5fb3e6','#ffb8c4','#b9e27d','#3f86c4','#f7ecc3','#c5b2ec','#f4705f'],
  bg(c,H){grad(c,H,[0,'#8fdcf2'],[.6,'#d3f3f4'],[1,'#eafaf3']);disc(c,850,H*.07,135,'#ffffff55');disc(c,850,H*.07,95,'#ffe27a');
   c.fillStyle='#ffffffcc';[[190,H*.06,1],[560,H*.14,.7]].forEach(([x,y,s])=>{c.beginPath();c.arc(x-60*s,y,38*s,0,7);c.arc(x,y-22*s,55*s,0,7);c.arc(x+62*s,y,42*s,0,7);c.rect(x-60*s,y,122*s,40*s);c.fill()});
   wave(c,H,H*.86,16,85,0,'#6fcbe0');wave(c,H,H*.9,16,70,2,'#3fa9d1');wave(c,H,H*.945,12,60,4,'#ffe9b8')}},
 {id:'snow',name:'겨울 눈',font:'gaegu',ink:'#1f3f6b',ring:'#ffffff',line:'#1f3f6b',light:true,
  pal:['#a9d3f5','#f6b8bd','#bfe3d3','#ffdf9a','#c9c3f0','#7fb0e0','#f28f8f','#e4eef8','#8fcfc4','#f9cfa6'],
  bg(c,H){grad(c,H,[0,'#a8cbee'],[.7,'#dcebf8'],[1,'#f4f9fd']);wave(c,H,H*.87,34,190,1,'#eef5fc');
   [[120,1],[215,.72],[880,1.1]].forEach(([x,s])=>{const y=H*.915;c.fillStyle='#5d8fa8';for(let i=0;i<3;i++){c.beginPath();c.moveTo(x,y-(190-i*50)*s);c.lineTo(x-(34+i*16)*s,y-(95-i*42)*s);c.lineTo(x+(34+i*16)*s,y-(95-i*42)*s);c.fill()}c.fillStyle='#7a5a4a';c.fillRect(x-8*s,y-12*s,16*s,34*s)});
   wave(c,H,H*.925,20,150,3,'#ffffff');const r=rnd(77);for(let i=0;i<75;i++)disc(c,r()*1000,r()*H*.9,3+r()*8,'#ffffffd0')}},
 {id:'pastel',name:'파스텔',font:'melody',ink:'#5b4470',ring:'#fffafd',line:'#8d74a5',light:true,
  pal:['#ffc9d9','#c9e4ff','#d6f0c8','#fff0b0','#dccbfa','#ffd9b8','#b7ebe3','#f3bfea','#bccdf8','#f7e3ec'],
  bg(c,H){fill(c,H,'#fff3f8');for(let y=0,i=0;y<H;y+=100,i++){if(i%2==0){c.fillStyle='#f6c6da66';c.fillRect(0,y,1000,100)}}for(let x=0;x<1000;x+=200){c.fillStyle='#d9ccf566';c.fillRect(x,0,100,H)}}},
 {id:'note',name:'노트',font:'pen',ink:'#2b3440',ring:'#ffffff',line:'#2b3440',light:true,
  pal:['#ffe36e','#a5d8f3','#f9b0b0','#b8e0a4','#f7c98b','#d0bdf0','#8fd3c8','#e9e9e4','#f58fa7','#89a9e0'],
  bg(c,H){fill(c,H,'#fbfcfa');c.strokeStyle='#cfe0ea';c.lineWidth=2;c.beginPath();for(let x=50;x<1000;x+=50){c.moveTo(x,0);c.lineTo(x,H)}for(let y=50;y<H;y+=50){c.moveTo(0,y);c.lineTo(1000,y)}c.stroke();
   const tape=(x,y,a,f)=>{c.save();c.translate(x,y);c.rotate(a);c.fillStyle=f;c.fillRect(-190,-34,380,68);c.fillStyle='#ffffff55';for(let i=-180;i<180;i+=40)c.fillRect(i,-34,16,68);c.restore()};
   tape(60,H*.05,-.65,'#ffd54fcc');tape(940,H*.96,-.6,'#7cc7e8cc')}},
 {id:'night',name:'밤하늘',font:'dodum',ink:'#f4f1ff',ring:'#26335f',line:'#c9d0f2',light:false,
  pal:['#f8d477','#8ea6f0','#f2a5b8','#7fd0cf','#b79af0','#4f68b8','#f0b27e','#a5d6a0','#6d86c9','#dfe4fa'],
  bg(c,H){grad(c,H,[0,'#0f1840'],[.65,'#2b3a78'],[1,'#5a5a9c']);const r=rnd(42);for(let i=0;i<120;i++)disc(c,r()*1000,r()*H*.85,1+r()*3.500,`rgba(255,250,220,${.4+r()*.6})`);
   disc(c,820,H*.075,72,'#ffe9a8');disc(c,790,H*.066,62,'#142049');wave(c,H,H*.9,30,170,0,'#1b2757');wave(c,H,H*.94,24,120,2,'#111a3f')}},
 {id:'retro',name:'레트로',font:'dohyeon',ink:'#4a2418',ring:'#fdf0d2',line:'#4a2418',light:true,
  pal:['#e9a13b','#d9583b','#3f8f88','#f3cf7a','#8a4b38','#7fb7a4','#ef8a5b','#c9b98f','#56707e','#f6e3b4'],
  bg(c,H){fill(c,H,'#f5dca6');const cy=H*1.02;['#e58f3a','#d9583b','#a63d2f'].forEach((f,i)=>{disc(c,500,cy,430-i*90,f)});disc(c,500,cy,160,'#f5dca6');
   c.save();c.translate(1000,0);['#3f8f88','#e9b44c','#d9583b'].forEach((f,i)=>{c.strokeStyle=f;c.lineWidth=44;c.beginPath();c.arc(0,0,150+i*46,Math.PI/2,Math.PI);c.stroke()});c.restore()}},
 {id:'mini',name:'미니멀',font:'plex',ink:'#22262b',ring:'#f3f4f4',line:'#22262b',light:true,
  pal:['#c9d2d6','#9fb3bd','#e3c9b4','#d8dcc6','#6e838e','#e9e2d6','#b9c4b0','#d4b7ad','#3e4c55','#c7c3d2'],
  bg(c,H){fill(c,H,'#fdfdfd')}},
 {id:'dark',name:'다크',font:'myeongjo',ink:'#f0ede6',ring:'#24262a',line:'#a8a69f',light:false,
  pal:['#c9a45c','#5d6f7c','#8a5a52','#6f8069','#a7a49b','#45505f','#b58a72','#7b7391','#3b4a45','#d8d2c2'],
  bg(c,H){fill(c,H,'#131416')}},
];
const EMOJI=['⭐','❤️','🌈','☀️','🌙','⛄','❄️','🌊','🏖️','🍉','🍦','🎧','🎮','⚽','🏀','🚲','🏊','⛸️','📚','✏️','🎨','🎹','🎬','✈️','🐶','🐱','🐰','🐻','🐧','🍀','🌸','💪'];
const QUICK=['잠','아침 식사','점심 식사','저녁 식사','공부','방학 숙제','독서','운동','학원','휴식','게임','친구 만나기','가족 시간','취미 활동','씻기'];
const SAMPLES=[
 {name:'골고루 보내는 하루',it:['2230-0800 잠','0800-0900 아침 식사','0900-1100 공부','1100-1200 독서','1200-1300 점심 식사','1300-1500 취미 활동','1500-1630 운동','1630-1800 방학 숙제','1800-1900 저녁 식사','1900-2100 가족 시간','2100-2200 휴식','2200-2230 씻기']},
 {name:'공부에 집중하는 하루',it:['2300-0730 잠','0730-0830 아침 식사','0830-1030 수학 공부','1030-1200 영어 공부','1200-1300 점심 식사','1300-1500 학원','1500-1600 휴식','1600-1800 방학 숙제','1800-1900 저녁 식사','1900-2030 독서','2030-2130 운동','2130-2230 자유 시간','2230-2300 씻기']},
 {name:'신나게 노는 하루',it:['2230-0830 잠','0830-0930 아침 식사','0930-1030 방학 숙제','1030-1200 자전거 타기','1200-1300 점심 식사','1300-1600 친구 만나기','1600-1700 간식과 휴식','1700-1800 게임','1800-1900 저녁 식사','1900-2100 영화 보기','2100-2200 독서','2200-2230 씻기']},
];
const SIZES=[
 {id:'ip17',name:'아이폰 17, 17·18 프로',w:1206,h:2622},{id:'ipm',name:'아이폰 17·18 프로 맥스',w:1320,h:2868},{id:'air',name:'아이폰 에어',w:1260,h:2736},{id:'ip',name:'아이폰 15·16',w:1179,h:2556},{id:'ipse',name:'아이폰 SE',w:750,h:1334},
 {id:'gs',name:'갤럭시 S',w:1080,h:2340},{id:'gu',name:'갤럭시 S 울트라',w:1440,h:3120},{id:'ga',name:'갤럭시 A',w:1080,h:2400},{id:'tab',name:'태블릿',w:1640,h:2360},
];
