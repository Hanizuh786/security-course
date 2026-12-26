/* Tiny deterministic cartoon engine: draw(scene, t) -> SVG string. No dependencies. */
const INK='#f3eef6', RED='#ff6b81', GRN='#6fdc9f', AMB='#ffc866', MUT='#b9a9c6';
const X=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ease=p=>p<=0?0:p>=1?1:p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;
const R=(x,y,w,h,r,f,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${extra}/>`;
const C=(x,y,r,f,extra='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${extra}/>`;
const P=(d,f,extra='')=>`<path d="${d}" fill="${f}" ${extra}/>`;
const L=(d,c,w,extra='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const T=(x,y,s,txt,f=INK,extra='')=>`<text x="${x}" y="${y}" font-size="${s}" fill="${f}" ${extra}>${X(txt)}</text>`;

/* ---------- people (origin = between the feet) ---------- */
const PEOPLE={
  amira:{skin:'#c98d6a',hair:'#2a1a22',top:'#2fa8a0',dark:'#1f7f79',legs:'#33415f',style:'bun'},
  sam:{skin:'#8a5a3f',hair:'#191216',top:'#f0a43c',dark:'#c57f22',legs:'#3a3350',style:'short',glasses:1},
  chen:{skin:'#edc39f',hair:'#38303a',top:'#eef2f5',dark:'#c6d0d8',legs:'#4a6a86',style:'side',coat:1},
  mallory:{skin:'#dcae93',hair:'#1b1420',top:'#4b2f78',dark:'#352056',legs:'#221a2e',style:'hood'},
};
function person(kind,a,t){
  const k=PEOPLE[kind], m=a.mood||'happy', pose=a.pose||'idle', b=Math.sin(t*2.1+a.seed)*2.2;
  const blink=((t+a.seed*1.7)%3.7)<.12, talk=a.talk?Math.abs(Math.sin(t*13))*.8+.2:0;
  const bob=a.talk?Math.sin(t*6)*2:0, y=-b*.6;
  let s=`<ellipse cx="0" cy="4" rx="66" ry="10" fill="#000" opacity=".28"/>`;
  const step=a.walk?Math.sin(t*11)*16:0;
  s+=L(`M-16 -108 L${-18+step} -8`,k.legs,28)+L(`M16 -108 L${18-step} -8`,k.legs,28);
  s+=R(-38+step,-12,36,15,7,'#15101a')+R(4-step,-12,36,15,7,'#15101a');
  const w=Math.sin(t*7)*14;
  const arms={
    idle:[`M-42 -205 Q-66 -160 -52 -118`,`M42 -205 Q66 -160 52 -118`],
    wave:[`M-42 -205 Q-66 -160 -52 -118`,`M42 -205 Q82 -210 ${86+w} -276`],
    point:[`M-42 -205 Q-66 -160 -52 -118`,`M42 -205 Q84 -200 124 -${212+b*2}`],
    type:[`M-42 -205 Q-62 -160 -22 -${146+Math.sin(t*17)*4}`,`M42 -205 Q62 -160 22 -${146+Math.cos(t*19)*4}`],
    up:[`M-42 -205 Q-84 -230 -74 -${290+w*.5}`,`M42 -205 Q84 -230 74 -${290-w*.5}`],
    think:[`M-42 -205 Q-66 -160 -14 -156`,`M42 -205 Q72 -170 30 -230`],
    hold:[`M-42 -205 Q-64 -160 -20 -166`,`M42 -205 Q64 -160 20 -166`]}[pose];
  const hand=d=>{const p=d.trim().split(/\s+/);return [+p[p.length-2].replace('Q',''),+p[p.length-1]]};
  const arm=d=>{const [hx,hy]=hand(d);return L(d,k.dark,25)+C(hx,hy,14,k.skin)};
  s+=`<g transform="translate(0 ${y})">`+arm(arms[0]);
  s+=P('M-46 -205 Q-46 -228 -20 -230 L20 -230 Q46 -228 46 -205 L42 -100 Q0 -88 -42 -100Z',k.top)
    +P('M8 -230 L20 -230 Q46 -228 46 -205 L42 -100 Q26 -95 12 -94Z',k.dark,'opacity=".55"');
  if(k.coat) s+=L('M0 -226 L0 -96','#a9b6c0',3)+L('M-14 -230 L0 -204 L14 -230','#5b8fb0',7)+R(14,-190,18,22,3,'#fff')+L('M23 -186 V-172 M16 -179 H30','#e0526a',4);
  if(kind==='sam') s+=P('M-14 -230 L0 -206 L14 -230Z','#fff')+R(-32,-186,22,28,3,'#fff')+R(-28,-181,14,10,2,'#7bb6b0')+L('M-28 -165 H-14','#999',2);
  if(kind==='amira') s+=L('M-20 -230 Q0 -206 20 -230',k.dark,6);
  if(kind==='mallory') s+=L('M-9 -222 V-186 M9 -222 V-190','#b79ad6',3)+P('M-26 -140 H26 L20 -108 H-20Z',k.dark);
  s+=arm(arms[1]);
  /* head */
  s+=`<g transform="translate(0 ${-272+bob}) rotate(${Math.sin(t*1.3+a.seed)*2})">`;
  if(k.style==='hood') s+=P('M-56 34 Q-66 -62 0 -66 Q66 -62 56 34 Q30 52 0 52 Q-30 52 -56 34Z',k.top)+P('M-44 30 Q-50 -46 0 -48 Q50 -46 44 30Z','#20132f');
  if(k.style==='bun') s+=C(0,-56,20,k.hair)+P('M-48 14 Q-56 -52 0 -52 Q56 -52 48 14 L40 26 L-40 26Z',k.hair);
  s+=R(-13,28,26,22,8,k.skin)+P('M-39 -8 Q-39 -44 0 -44 Q39 -44 39 -8 Q39 40 0 42 Q-39 40 -39 -8Z',k.skin);
  if(k.style!=='hood') s+=C(-39,2,8,k.skin)+C(39,2,8,k.skin);
  if(k.style==='bun') s+=P('M-41 -6 Q-38 -50 6 -46 Q42 -42 41 -6 Q28 -28 2 -30 Q-24 -28 -41 -6Z',k.hair);
  if(k.style==='short') s+=P('M-42 -8 Q-44 -56 0 -56 Q44 -56 42 -8 Q36 -30 20 -30 L-20 -30 Q-36 -30 -42 -8Z',k.hair);
  if(k.style==='side') s+=P('M-43 0 Q-48 -56 4 -54 Q48 -50 42 -4 Q38 -26 14 -34 Q-20 -24 -43 0Z',k.hair);
  if(k.style==='hood') s+=P('M-38 -14 Q-20 -46 36 -22 Q20 -44 0 -45 Q-34 -44 -38 -14Z',k.hair);
  const ey=blink?.12:1, big=m==='shock'?1.35:1;
  for(const x of [-15,15]) s+=`<g transform="translate(${x} -2) scale(${big} ${ey*big})">`+C(0,0,7.5,'#fff')+C(a.flip?1.5:1.5,.5,4.2,'#1a1020')+`</g>`;
  const br={happy:[-19,-19],worried:[-23,-16],evil:[-14,-22],shock:[-27,-27],sad:[-22,-16]}[m]||[-19,-19];
  s+=L(`M-24 ${m==='evil'?br[1]:br[1]} L-7 ${m==='evil'?-13:br[0]}`,k.style==='hood'?'#6b4a3a':k.hair,4.5)+L(`M24 ${br[1]} L7 ${m==='evil'?-13:br[0]}`,k.style==='hood'?'#6b4a3a':k.hair,4.5);
  if(k.glasses) s+=L('M-27 -2 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0 M3 -2 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0 M-3 -3 H3','#f7e6c4',3);
  if(talk) s+=`<ellipse cx="0" cy="22" rx="10" ry="${2+talk*8}" fill="#5b1f2c"/>`;
  else s+=m==='worried'||m==='sad'?L('M-11 26 Q0 16 11 26','#5b1f2c',4):m==='shock'?`<ellipse cx="0" cy="24" rx="7" ry="9" fill="#5b1f2c"/>`:m==='evil'?L('M-13 19 Q2 30 15 14','#5b1f2c',4):L('M-12 18 Q0 30 12 18','#5b1f2c',4);
  return s+'</g></g>';
}
function robot(a,t){const b=Math.sin(t*2+a.seed)*4,m=a.mood,col=m==='evil'?RED:m==='worried'?AMB:'#7fe3ff',talk=a.talk?Math.abs(Math.sin(t*12)):0;
  return `<ellipse cx="0" cy="4" rx="60" ry="10" fill="#000" opacity=".28"/><g transform="translate(0 ${b-10})">`
  +R(-14,-46,28,40,8,'#6f6a93')+R(-44,-14,88,20,10,'#4d4870')+L('M-58 -140 Q-86 -110 -70 -76','#8a84b5',16)+L(a.pose==='point'||a.pose==='wave'?'M58 -140 Q92 -150 118 -176':'M58 -140 Q86 -110 70 -76','#8a84b5',16)
  +R(-60,-164,120,122,26,'#a29cd0')+R(-60,-164,120,40,20,'#b6b1e0')+R(-30,-120,60,46,10,'#2a2442')+L(`M-20 -96 l10 ${-10*Math.sin(t*5)} l10 ${16*Math.sin(t*4)} l10 -8 l10 4`,col,4)
  +L('M0 -268 V-292','#8a84b5',6)+C(0,-298,9+Math.sin(t*6)*1.5,col)+R(-56,-266,112,90,28,'#b6b1e0')+R(-44,-250,88,54,18,'#1e1833')
  +[-20,20].map(x=>R(x-8,-236-(m==='shock'?4:0),16,((t+a.seed)%4<.13)?3:m==='shock'?26:18,8,col)).join('')+(m==='evil'?L('M-32 -244 L-10 -236 M32 -244 L10 -236',col,4):'')+R(-12,-208,24,3+talk*8,3,col)+'</g>'}
function server(a,t){const m=a.mood||'happy',bad=m==='shock'||m==='sad'||m==='worried',col=m==='shock'?RED:bad?AMB:GRN;let s=`<ellipse cx="0" cy="4" rx="92" ry="11" fill="#000" opacity=".28"/>`+R(-80,-270,160,270,14,'#3c4670')+P('M40 -270 H66 Q80 -270 80 -256 V-14 Q80 0 66 0 H40Z','#2e3658')+R(-68,-258,136,96,10,'#141a30');
  const b=((t+a.seed)%3.3)<.12;
  s+=[-24,24].map(x=>`<ellipse cx="${x}" cy="-218" rx="9" ry="${b?1.5:m==='shock'?14:11}" fill="${col}"/>`).join('')+(a.talk?`<ellipse cx="0" cy="-184" rx="14" ry="${3+Math.abs(Math.sin(t*12))*8}" fill="${col}"/>`:bad?L('M-16 -180 Q0 -194 16 -180',col,5):L('M-16 -190 Q0 -174 16 -190',col,5));
  for(let i=0;i<4;i++){const y=-150+i*36;s+=R(-68,y,136,28,6,'#1d2442')+[0,1,2].map(j=>C(-54+j*14,y+14,4,Math.sin(t*(5+j*2)+i*2+a.seed)>0?col:'#3a446e')).join('')+R(4,y+10,52,8,4,'#3a446e')}
  return s}
/* ---------- objects (origin = centre) ---------- */
const O={
 laptop:(a,t)=>R(-78,-62,156,104,10,'#2a2f4a')+R(-70,-54,140,88,5,a.color||'#123a4a')+(a.text?T(0,-2,20,a.text,INK,'text-anchor="middle" font-weight="700"'):L('M-54 -34 H-4 M-54 -16 H30 M-54 2 H12','#5fd0c6',6))+P('M-96 42 H96 L108 58 H-108Z','#454c70'),
 phone:(a)=>R(-36,-66,72,132,14,'#20253d')+R(-30,-54,60,104,6,a.color||'#1b5566')+(a.text?T(0,4,17,a.text,INK,'text-anchor="middle" font-weight="700"'):'')+C(0,58,4,'#69719b'),
 card:(a)=>R(-62,-40,124,80,11,a.color||'#e0b15a')+R(-62,-24,124,14,0,'#3b2a18')+R(-50,0,26,18,4,'#fff3cf')+T(-50,33,13,a.text||'4242 4242 4242','#3b2a18','font-weight="700"'),
 mail:(a)=>R(-54,-36,108,72,8,a.color||'#f6ecd9')+L('M-50 -30 L0 10 L50 -30',a.bad?RED:'#b99b6a',5)+(a.bad?C(44,-30,14,RED)+T(44,-23,20,'!','#fff','text-anchor="middle" font-weight="800"'):''),
 key:(a)=>L('M-6 0 H56 M40 0 V18 M54 0 V22',a.color||AMB,12)+C(-28,0,26,a.color||AMB)+C(-28,0,11,'#2a1c33'),
 lock:(a)=>L(a.open?'M-22 -8 V-34 A22 22 0 0 1 22 -40':'M-22 -4 V-28 A22 22 0 0 1 22 -28 V-4','#cfd6ea',11)+R(-38,-8,76,60,12,a.color||'#6fdc9f')+C(0,18,9,'#173526')+R(-3.5,20,7,18,3,'#173526'),
 shield:(a)=>P('M0 -62 L50 -44 V-4 Q48 44 0 66 Q-48 44 -50 -4 V-44Z',a.color||'#57c78c')+P('M0 -62 L50 -44 V-4 Q48 44 0 66Z','#000','opacity=".16"')+L('M-20 2 L-4 20 L24 -18','#fff',11),
 db:(a)=>P('M-56 -44 V44 A56 20 0 0 0 56 44 V-44Z',a.color||'#7d72d1')+[-14,16].map(y=>L(`M-56 ${y} A56 20 0 0 0 56 ${y}`,'#5b51aa',4)).join('')+`<ellipse cx="0" cy="-44" rx="56" ry="20" fill="#a59cf0"/>`+(a.text?T(0,14,18,a.text,'#fff','text-anchor="middle" font-weight="700"'):''),
 cloud:(a)=>P('M-70 34 A34 34 0 0 1 -58 -30 A46 46 0 0 1 28 -42 A38 38 0 0 1 72 34Z',a.color||'#9fc2ea')+(a.text?T(0,14,18,a.text,'#17324f','text-anchor="middle" font-weight="700"'):''),
 doc:(a)=>P('M-42 -56 H20 L42 -34 V56 H-42Z',a.color||'#fbf6ea')+P('M20 -56 L42 -34 H20Z','#d8cbb0')+(a.text?T(0,8,17,a.text,'#3b2a3f','text-anchor="middle" font-weight="700"'):L('M-26 -22 H22 M-26 -4 H24 M-26 14 H12 M-26 32 H20','#b5a88e',6)),
 coin:(a)=>C(0,0,38,'#d99a2b')+C(-3,-3,33,'#ffd166')+T(-3,11,36,a.text||'£','#7a4d08','text-anchor="middle" font-weight="800"'),
 box:(a)=>P('M-54 -26 L0 -50 L54 -26 V34 L0 58 L-54 34Z',a.color||'#cf9a5b')+P('M0 -2 L54 -26 V34 L0 58Z','#a97638')+P('M-54 -26 L0 -50 L54 -26 L0 -2Z','#e6bb82')+(a.text?T(-27,24,16,a.text,'#4a2d0c','text-anchor="middle" font-weight="800"'):''),
 bug:(a,t)=>L(`M-24 -14 L-44 ${-26+Math.sin(t*14)*4} M-26 6 H-48 M-24 24 L-42 ${38-Math.sin(t*14)*4} M24 -14 L44 ${-26-Math.sin(t*14)*4} M26 6 H48 M24 24 L42 ${38+Math.sin(t*14)*4}`,'#7a1f35',7)+`<ellipse cx="0" cy="8" rx="27" ry="35" fill="${RED}"/>`+C(0,-30,16,'#7a1f35')+L('M0 -20 V42','#7a1f35',4)+C(-12,4,5,'#7a1f35')+C(12,18,5,'#7a1f35'),
 wall:(a,t)=>{let s='';for(let r=0;r<7;r++)for(let c=0;c<3;c++)s+=R(-66+c*44+(r%2?-11:0),-150+r*44,41,40,5,(r+c)%2?'#c9603f':'#b14f33');return s+P(`M-30 -150 Q-40 -186 -10 ${-206+Math.sin(t*8)*8} Q-4 -180 12 ${-190+Math.cos(t*9)*6} Q32 -168 26 -150Z`,AMB)},
 globe:(a,t)=>C(0,0,54,'#3b86c9')+P('M-38 -30 Q-10 -46 4 -26 Q-6 -2 -28 2 Q-44 -8 -38 -30Z M10 4 Q36 -4 40 16 Q26 42 12 34 Q2 18 10 4Z','#74cf96')+`<circle r="54" fill="none" stroke="#1d4e7c" stroke-width="4"/>`,
 bell:(a,t)=>`<g transform="rotate(${a.ring?Math.sin(t*24)*16:0} 0 -40)">`+P('M-44 26 Q-32 8 -32 -14 Q-30 -48 0 -50 Q30 -48 32 -14 Q32 8 44 26Z',AMB)+C(0,36,11,'#c98a1e')+C(0,-52,7,'#c98a1e')+'</g>',
 clock:(a,t)=>C(0,0,52,'#efe6f5')+`<circle r="52" fill="none" stroke="#8a6fae" stroke-width="8"/>`+L(`M0 0 L${Math.sin(t*(a.spin||1))*34} ${-Math.cos(t*(a.spin||1))*34}`,RED,5)+L('M0 0 L18 14','#3c2a4d',7),
 gift:()=>R(-46,-22,92,72,8,'#e5658a')+R(-52,-34,104,24,6,'#ff8fae')+R(-9,-34,18,84,0,'#ffe08a')+L('M0 -34 Q-32 -66 -30 -42 Q-22 -32 0 -34 Q32 -66 30 -42 Q22 -32 0 -34','#ffe08a',8),
 chip:(a)=>L('M-30 -56 V56 M0 -56 V56 M30 -56 V56 M-56 -30 H56 M-56 0 H56 M-56 30 H56','#c7a94f',7)+R(-42,-42,84,84,10,'#26304f')+T(0,9,26,a.text||'AI','#9fe8ff','text-anchor="middle" font-weight="800"'),
 vault:(a,t)=>R(-84,-84,168,168,16,'#5d6785')+R(-68,-68,136,136,10,'#7c88ab')+C(0,0,42,'#4a5371')+`<g transform="rotate(${a.spin?t*60:0})">`+L('M-32 0 H32 M0 -32 V32','#dfe5f5',9)+'</g>'+C(0,0,11,'#dfe5f5'),
 pc:(a)=>R(-92,-78,184,126,10,'#2a2f4a')+R(-82,-68,164,106,4,a.color||'#1b6fb8')+(a.text?T(0,-8,24,a.text,'#fff','text-anchor="middle" font-weight="700"'):'')+R(-14,48,28,20,0,'#454c70')+R(-46,66,92,10,5,'#454c70'),
 truck:()=>R(-84,-42,104,72,8,'#7ad6b0')+P('M20 -18 H56 L78 8 V30 H20Z','#4fae8a')+P('M30 -10 H52 L64 8 H30Z','#d9f6ff')+C(-50,32,16,'#241a2b')+C(48,32,16,'#241a2b')+C(-50,32,6,'#aaa')+C(48,32,6,'#aaa'),
 door:(a)=>R(-56,-120,112,240,8,'#6d4a35')+(a.open?P('M-56 -120 L10 -96 V108 L-56 120Z','#a9744f')+R(12,-112,40,224,0,'#ffe9a8','opacity=".55"'):R(-46,-110,92,220,5,'#a9744f')+C(32,4,8,AMB))+(a.text?T(0,-134,24,a.text,INK,'text-anchor="middle" font-weight="700"'):''),
 dot:(a)=>C(0,0,16,a.color||'#7fe3ff')+C(-4,-5,5,'#fff','opacity=".7"'),
 mag:()=>L('M22 22 L52 52','#c98a1e',16)+C(0,0,34,'#bfe8ff','opacity=".45"')+`<circle r="34" fill="none" stroke="#efe6f5" stroke-width="9"/>`,
};
const GROUND={server:1,robot:1,amira:1,sam:1,chen:1,mallory:1};
/* ---------- scenery ---------- */
function backdrop(bg,tint,t){
  const base={shop:['#3a2140','#54304f','#2a1730'],dc:['#141d38','#1f2c52','#0f1528'],clinic:['#1f3a44','#2c5560','#152830'],night:['#150d22','#271a3d','#0d0816'],office:['#33264d','#4a3a69','#231a37']}[bg]||['#33264d','#4a3a69','#231a37'];
  let s=`<defs><linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${base[0]}"/><stop offset="1" stop-color="${base[1]}"/></linearGradient></defs><rect width="1280" height="720" fill="url(#w)"/>`;
  if(bg==='shop') s+=[0,1,2,3,4,5,6,7,8].map(i=>P(`M${i*160-80} 0 H${i*160+80} V44 Q${i*160} 84 ${i*160-80} 44Z`,i%2?'#ff8fa3':'#f7e6ee','opacity=".75"')).join('')+[90,900].map(x=>R(x,190,290,10,4,'#7a4a66')+[0,1,2,3].map(i=>R(x+16+i*68,190-(44+i%2*18),46,44+i%2*18,6,['#d87ab0','#e0b15a','#7bb6b0','#9a8fd8'][i],'opacity=".5"')).join('')).join('');
  if(bg==='dc') s+=[0,1,2,3,4,5,6,7].map(i=>R(20+i*160,90,120,420,8,'#18223f')+[0,1,2,3,4,5,6,7,8].map(j=>R(34+i*160,110+j*44,92,26,4,'#101831')+C(48+i*160,123+j*44,3.5,Math.sin(t*3+i*3+j*5)>.2?tint:'#2c3a66')).join('')).join('');
  if(bg==='clinic') s+=R(90,110,250,210,10,'#8fd0d8','opacity=".35"')+L('M215 110 V320 M90 215 H340','#d6eef0',8,'opacity=".6"')+R(960,120,210,150,10,'#eef7f7','opacity=".85"')+L('M1065 150 V240 M1020 195 H1110','#e0526a',22);
  if(bg==='night') s+=C(1090,130,54,'#f1e3bd')+C(1068,118,48,base[0])+[...Array(26)].map((_,i)=>C((i*197)%1280,(i*83)%300+20,1.6+(i%3)*.7,'#fff',`opacity="${(.35+.35*Math.sin(t*2+i)).toFixed(2)}"`)).join('')+[...Array(11)].map((_,i)=>{const h=120+(i*67)%170;return R(i*122-20,560-h,104,h,0,'#1b1230')+[0,1,2,3].map(j=>R(i*122+(j%2)*44,560-h+24+Math.floor(j/2)*46,20,24,2,(i*j+i)%3?'#2e2048':AMB,'opacity=".7"')).join('')}).join('');
  if(bg==='office') s+=R(110,100,320,200,10,'#8c7bb8','opacity=".3"')+L('M270 100 V300','#cfc2ea',7,'opacity=".5"')+R(880,110,260,170,8,'#f3ecfa','opacity=".16"')+L('M905 150 H1080 M905 185 H1110 M905 220 H1030','#f3ecfa',7,'opacity=".35"');
  return s+`<rect y="548" width="1280" height="172" fill="${base[2]}"/><rect y="548" width="1280" height="6" fill="${tint}" opacity=".55"/>`;
}
function wrap(txt,n){const o=[''];for(const w of String(txt).split(' ')){if((o.at(-1)+' '+w).trim().length>n&&o.at(-1))o.push(w);else o[o.length-1]=(o.at(-1)+' '+w).trim()}return o}

/* ---------- timeline: compile once ---------- */
const INTRO=2.6, OUTRO=1.2, GAP=.45;
function compile(sc,durs){
  const acts={}; let n=0;
  for(const [id,[type,x,y,s=1,opt={}]] of Object.entries(sc.cast)) acts[id]={type,base:{x,y,s,o:0,r:0,seed:n++*1.31,...opt},k:[],lines:[],says:[]};
  const fx=[], beats=[]; let t=INTRO; const vis=new Set();
  sc.beats.forEach((b,i)=>{
    const [who,txt,ops=[]]=b, d=durs[i], at=f=>t+(f||0)*d;
    beats.push({who,txt,start:t,end:t+d});
    if(who!=='n'&&acts[who]) acts[who].k.push([t,'talk',1,0],[t+d,'talk',0,0]);
    for(const op of ops){
      const [c,id]=op, a=acts[id], K=(f,p,v,dur=.5)=>a.k.push([at(f),p,v,dur]);
      if(c==='clear'){for(const v of vis)acts[v].k.push([t-.3,'o',0,.35]);for(const f of fx)f.end=Math.min(f.end,t-.05);vis.clear()}
      else if(!['fly','stamp'].includes(c)&&!a) throw Error(sc.id+': no actor '+id);
      if(c==='in'){a.k.push([at(op[2]),'o',1,.4]);vis.add(id)}
      if(c==='out'){K(op[2],'o',0,.4);vis.delete(id)}
      if(c==='mv'){const du=op[5]||1;K(op[4],'x',op[2],du);if(op[3]!=null)K(op[4],'y',op[3],du);a.k.push([at(op[4]),'walk',1,0],[at(op[4])+du,'walk',0,0])}
      if(c==='set') K(op[4],op[2],op[3],op[5]??.4);
      if(c==='say') a.says.push({txt:op[2],start:at(op[3]),end:op[4]?at(op[4]):t+d+GAP*.6});
      if(c==='type') a.lines.push({txt:op[2],start:at(op[3])});
      if(c==='wipe') a.lines.forEach(l=>{l.end??=at(op[2])});
      if(c==='shake') a.k.push([at(op[2]),'shake',1,0],[at(op[2])+.6,'shake',0,0]);
      if(c==='fly') fx.push({kind:'fly',icon:id,from:op[2],to:op[3],label:op[4],start:at(op[5]),dur:op[6]||1.3,stop:op[7],end:1e9});
      if(c==='stamp') fx.push({kind:'stamp',txt:id,x:op[2],y:op[3],col:op[4]==='bad'?RED:op[4]==='warn'?AMB:GRN,start:at(op[5]),end:1e9});
    }
    t+=d+GAP;
  });
  for(const a of Object.values(acts)) a.k.sort((p,q)=>p[0]-q[0]);
  return {sc,acts,fx,beats,total:t+OUTRO};
}
function state(a,t){const s={...a.base};for(const [at,p,v,d] of a.k){if(t<at)break;s[p]=(typeof v==='number'&&d&&typeof s[p]==='number')?s[p]+(v-s[p])*ease((t-at)/d):v}return s}
function drawPanel(a,s,t){
  const w=s.w||520,h=s.h||300,ml=Math.max(8,...a.lines.map(l=>l.txt.replace(/^[-+!#] /,'').length)),fs=Math.min(31,(w-52)/(ml*(s.light?.56:.602)));let y=-h/2+(s.title?46+fs*1.35:46),o=R(-w/2+8,-h/2+10,w,h,16,'#000','opacity=".3"')+R(-w/2,-h/2,w,h,16,s.light?'#fbf6ee':'#120a18',`stroke="${s.light?'#d9cbb6':'#5a4670'}" stroke-width="2"`);
  if(s.title)o+=P(`M${-w/2} ${-h/2+44} V${-h/2+16} Q${-w/2} ${-h/2} ${-w/2+16} ${-h/2} H${w/2-16} Q${w/2} ${-h/2} ${w/2} ${-h/2+16} V${-h/2+44}Z`,s.light?'#eadfce':'#2d1c3d')+[RED,AMB,GRN].map((c,i)=>C(-w/2+24+i*20,-h/2+22,6,c)).join('')+T(0,-h/2+30,19,s.title,s.light?'#4a3a4f':MUT,'text-anchor="middle" font-weight="600"');
  for(const l of a.lines){if(t<l.start||(l.end&&t>l.end))continue;let x=l.txt,c=s.light?'#2c2030':INK;const m={'+':GRN,'-':RED,'!':AMB,'#':MUT}[x[0]];if(m&&x[1]===' '){c=m;x=x.slice(2);if(s.light)c={[GRN]:'#17794a',[RED]:'#b81f3b',[AMB]:'#94600a',[MUT]:'#7a6a80'}[m]}
    const n=Math.floor((t-l.start)*46),v=x.slice(0,n);o+=T(-w/2+24,y,fs,v,c,s.light?'font-weight="500"':'font-family="JetBrains Mono, DejaVu Sans Mono, monospace" xml:space="preserve"');
    if(n<x.length&&!s.light)o+=R(-w/2+24+v.length*fs*.602,y-fs*.8,fs*.5,fs,2,c,'opacity=".7"');y+=fs*1.55}
  return o}
function draw(m,t){
  const {sc}=m,tint=sc.tint;let s=backdrop(sc.bg,tint,t);
  const st={};for(const [id,a] of Object.entries(m.acts))st[id]=state(a,t);
  const top=id=>{const a=m.acts[id],q=st[id];return GROUND[a.type]?[q.x,q.y-190*q.s]:[q.x,q.y]};
  for(const [id,a] of Object.entries(m.acts)){const q=st[id];if(q.o<.01)continue;
    const sh=q.shake?Math.sin(t*60)*7:0,pop=.85+.15*q.o,ty=a.type,fl=!GROUND[ty]&&ty!=='panel'&&ty!=='label'&&ty!=='wall'&&ty!=='door'?Math.sin(t*1.8+q.seed)*4:0;
    const body=ty==='panel'?drawPanel(a,q,t):ty==='label'?q.text.split('|').map((l,i)=>T(0,i*(q.fs||34)*1.25,q.fs||34,l,q.color||INK,'text-anchor="middle" font-weight="700"')).join(''):PEOPLE[ty]?person(ty,q,t):ty==='robot'?robot(q,t):ty==='server'?server(q,t):O[ty](q,t);
    s+=`<g opacity="${q.o.toFixed(3)}" transform="translate(${(q.x+sh).toFixed(2)} ${(q.y+fl).toFixed(2)}) rotate(${q.r}) scale(${(q.s*pop*(q.flip?-1:1)).toFixed(3)} ${(q.s*pop).toFixed(3)})">${body}</g>`;
    if(q.name)s+=`<g opacity="${q.o.toFixed(3)}">`+T(q.x,GROUND[ty]?q.y+34:q.y+98*q.s,21,q.name,INK,'text-anchor="middle" font-weight="600"')+'</g>'}
  for(const f of m.fx){if(t<f.start||t>f.end)continue;const p=(t-f.start)/(f.dur||1);
    if(f.kind==='stamp'){const k=1+Math.max(0,1-(t-f.start)*5)*.8,w=f.txt.length*19+46;s+=`<g transform="translate(${f.x} ${f.y}) rotate(-5) scale(${k})" opacity="${Math.min(1,(t-f.start)*6)}">`+R(-w/2,-32,w,62,12,'#160c1c',`stroke="${f.col}" stroke-width="5"`)+T(0,11,31,f.txt,f.col,'text-anchor="middle" font-weight="800"')+'</g>';continue}
    if(p>1&&!f.stop)continue;if(f.stop&&p>1.9)continue;const A=top(f.from),B=top(f.to),lim=f.stop?(f.stop>0?f.stop:.6):1,e=ease(Math.min(p,1))*lim,x=A[0]+(B[0]-A[0])*e,y=A[1]+(B[1]-A[1])*e-Math.sin(e*Math.PI)*70,bl=f.stop&&p>=1;
    s+=L(`M${A[0]} ${A[1]} Q${(A[0]+B[0])/2} ${(A[1]+B[1])/2-140} ${B[0]} ${B[1]}`,tint,3,'stroke-dasharray="3 14" opacity=".5"')
     +`<g transform="translate(${x} ${y+(bl?(p-1)*70:0)}) scale(.72)" opacity="${bl?Math.max(0,1.9-p)/.9:1}">${O[f.icon]({color:null},t)}</g>`;
    if(f.label&&!bl){const w=f.label.length*12.4+26;s+=R(x-w/2,y-78,w,34,9,'#160c1c',`stroke="${tint}" stroke-width="2"`)+T(x,y-54,20,f.label,INK,'text-anchor="middle" font-weight="600"')}
    if(bl)s+=L(`M${x-26} ${y-26} L${x+26} ${y+26} M${x+26} ${y-26} L${x-26} ${y+26}`,RED,12)}
  for(const [id,a] of Object.entries(m.acts))for(const b of a.says){if(t<b.start||t>b.end)continue;const q=st[id],ls=wrap(b.txt,24),w=Math.max(...ls.map(l=>l.length))*12.6+44,h=ls.length*30+28,k=ease((t-b.start)/.3),g=GROUND[a.type],hy=q.y-(g?(a.type==='robot'?320:a.type==='server'?285:345)*q.s:80);
    const cx=Math.max(w/2+20,Math.min(1260-w/2,q.x)),cy=Math.max(24,hy-h-12);s+=`<g transform="translate(${cx} ${cy+h}) scale(${k})"><g transform="translate(0 ${-h})">`+P(`M${q.x-cx-14} ${h-3} L${q.x-cx} ${h+20} L${q.x-cx+14} ${h-3}Z`,'#fdf8ff')+R(-w/2,0,w,h,18,'#fdf8ff')+ls.map((l,i)=>T(0,36+i*30,22,l,'#2a1733','text-anchor="middle" font-weight="600"')).join('')+'</g></g>'}
  const io=t<INTRO?1-ease((t-INTRO+.6)/.6):0;
  if(io>0){const ls=wrap(sc.title,24);s+=`<g opacity="${io}"><rect width="1280" height="720" fill="#1a0f1f"/>`+C(1100,140,270,tint,'opacity=".16"')+C(150,660,210,tint,'opacity=".12"')+R(110,250,10,ls.length*80+20,5,tint)+T(150,215,30,sc.label,tint,'font-weight="700"')+ls.map((l,i)=>T(150,316+i*80,68,l,INK,'font-weight="700"')).join('')
    +`<g transform="translate(1030 640) scale(1.15)">${person(sc.host||'sam',{seed:1,pose:'wave',mood:'happy'},t)}</g></g>`}
  const oo=ease((t-(m.total-.5))/.5);if(t>m.total-.5)s+=`<rect width="1280" height="720" fill="#1a0f1f" opacity="${oo}"/>`;
  return s}
if(typeof module!=='undefined')module.exports={compile,draw,INTRO,GAP};
