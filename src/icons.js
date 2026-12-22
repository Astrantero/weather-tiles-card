// One scene per condition. Palette and movement vary independently.
const dimensionalIcon=(()=>{
const PI=Math.PI,TAU=2*PI;
const fullPhase=(t,m=1,p=0)=>(t*m/6+p)%1;

const num=n=>Math.round(n*100)/100;
const move=(x,y)=>'translate('+num(x)+' '+num(y)+')';
const spin=(a,x=0,y=0)=>'rotate('+num(a)+' '+x+' '+y+')';
const zoom=z=>'scale('+num(z)+')';
const star='M0 -9Q1 -1 6 0Q1 1 0 9Q-1 1 -6 0Q-1 -1 0 -9Z';
let uid=0;
function rich(kind,clock=0,level=2,tone="original",size=27,trim=false,high=false){
 const adapt=tone!=="original", onLight=tone==="ink", middle=tone==="blue";
 const goldTrim=adapt&&trim&&!onLight, mono=adapt&&high;
 const ink=mono?"#07101e":"#214d78",ice=mono?"#ffffff":"#ddf7ff",warm=mono?"#24140a":"#984300";
 const edge=onLight?ink:goldTrim?"#ffda52":mono?"#ffffff":null;
 const cold=onLight?ink:goldTrim?"#ffdd62":middle||mono?"#ffffff":"#ddf7ff";
 const width=Math.min(7,Math.max(3.4,142/size))*(mono?1.2:1);
 const sunInk=onLight?warm:middle||mono?"#fff6c9":"#ffcb34";
 const gentle=level===1;
 const still=level===0?1.28:clock;
 const phase=(t,m=1,p=0)=>fullPhase(t,gentle?Math.max(1,Math.round(m*.36)):m,p);
 const wave=(t,m=1,p=0)=>Math.sin(TAU*phase(t,m,p));
 const sway=gentle?.34:1;
 const key='ic'+(++uid)+'_',defs=[],bindings=[];
 const url=id=>'url(#'+key+id+')';
 const stops=a=>a.map(([p,c,o=1])=>`<stop offset="${p}%" stop-color="${c}" stop-opacity="${o}"/>`).join('');
 const grad=(id,a,attr='x1="0" y1="0" x2="0.2" y2="1"')=>{defs.push(`<linearGradient id="${key+id}" ${attr}>${stops(a)}</linearGradient>`);return url(id)};
 const radial=(id,a,cx=.35,cy=.2,r=.8)=>{defs.push(`<radialGradient id="${key+id}" cx="${cx}" cy="${cy}" r="${r}">${stops(a)}</radialGradient>`);return url(id)};
 const path=(d,c,more="")=>`<path d="${d}" fill="${c}" ${more}/>`;
 const line=(d,c,w,more="")=>path(d,'none',`stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}`);
 const dot=(x,y,r,c,attr='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${attr}/>`;
 const group=(str,tr,opacity=1)=>`<g transform="${tr}" opacity="${opacity}">${str}</g>`;
 const anim=(str,fn)=>{
  const i=bindings.push(fn)-1,[tr,o=1,attrs={}]=fn(still);
  const ext=Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(" ");
  return `<g ${ext} data-p="${i}" transform="${tr}" opacity="${o}">${str}</g>`;
 };
 const each=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("");
 const halo=(name,c,o)=>radial(name,[[0,c,o],[44,c,o*.62],[100,c,0]],.5,.5,.5);
 const gold=grad("gold",[[0,"#fffeb2"],[42,"#ffdc30"],[100,"#ff9307"]]);
 const light=halo('glow','#ffd659',.8),mist=halo('mist','#a6d8ff',.5);
 const stellar=(x,y,z,p=0)=>anim(path(star,onLight?ink:'#ffed9c')+dot(0,0,3.1,onLight?ink:'white'),t=>[move(x,y)+zoom(z*(.82+.28*wave(t,2,p))),.74+.26*wave(t,2,p)]);
 function sun(x,y,z){
  const core=radial("core",[[0,'#fffeca'],[23,'#fff481'],[58,'#ffd130'],[82,'#ffac08'],[98,'#ff8400'],[100,'#ffcc18']],.35,.28,.78);
  const rays=each(12,i=>group(line('M0 -40L0 -'+(i%2?48:53),sunInk,adapt?7:5.6)+line('M-1 -41L-1 -'+(i%2?48:52),onLight?'#cd6400':'#fff390',2.2),spin(i*30)));
  const crown=each(12,i=>group(path('M-4 -29L0 -49L4 -29Z','#ffc52a'),spin(i*30+15),.4));
  return group(anim(dot(0,0,67,light),t=>[zoom(1+.07*wave(t,2)),.89+.11*wave(t,2)])+
    anim(crown,t=>[spin(gentle?-5*wave(t):-t*10)])+anim(rays,t=>[spin(gentle?7*sway*wave(t):t*10)])+
    dot(0,0,33,core,onLight?'stroke="'+warm+'" stroke-width="'+width+'"':'stroke="#ffda55" stroke-width="1.8"')+
    line('M-27 -7Q-20 -28 2 -28','#ffffce',3,'opacity=".7"')+
    anim(dot(-14,-15,13,halo('spec','#ffffff',.85)),t=>[move(3*sway*wave(t),-2*sway*wave(t)),.8+.2*wave(t,2)]),move(x,y)+zoom(z));
 }
 function moon(){
  const m=radial("moon",[[0,'#fffde2'],[57,'#fff5c9'],[83,'#b6daf8'],[100,'#799ad3']],.23,.4,.78);
  const body=path('M57 21C21 30 12 75 40 98C67 120 107 104 111 68C78 83 43 55 57 21Z',m,edge?'stroke="'+edge+'" stroke-width="'+width+'"':'stroke="#f6fbff" stroke-width="1.7"')+
    line('M49 27C33 34 24 53 28 69','#fffef8',3)+
    dot(41,58,6,'#b0bbee','opacity=".33"')+dot(51,74,3,'#a1b3da','opacity=".42"')+dot(66,89,7,'#b2bee4','opacity=".36"')+dot(63,78,2,'#9eb4dd','opacity=".48"');
  const tail=grad('tail',[[0,'#b3dbff',0],[100,'#fff']], 'x1="1" y1="0" x2="0" y2="1"');
  return dot(62,65,63,mist)+anim(body,t=>[spin(3*sway*wave(t),64,64)+move(0,2*sway*wave(t))])+stellar(85,32,1.45)+stellar(104,48,.75,.38)+stellar(67,12,.52,.6)+stellar(19,88,.48,.16)+
   anim(line("M24 -14L0 0",tail,1.6)+dot(0,0,1.5,"white"),t=>{let a=phase(t,1,.31);return [move(105-105*a,7+58*a),!gentle&&a<.4?Math.sin(a*PI/.4):0]});
 }
 const storm=kind.startsWith("lightning");
 const shade=storm?['#f1efff','#c9d5fe','#919ccf','#515b94']:['#fff','#f5fcff','#c8e0fa','#779ac7'];
 if(onLight){shade[1]='#e8f3ff';shade[2]='#9ac0e5';shade[3]='#5176a4'}
 const cloudBase=grad('base',[[0,shade[0]],[45,shade[1]],[80,shade[2]],[100,shade[3]]]);
 const puff=radial('puff',[[0,shade[0]],[35,shade[1],.86],[75,shade[2],.16],[94,shade[2],0]],.36,.32,.72);
 const underside=radial('under',[[0,'#334f92',.58],[100,'#396bb3',0]],.5,.5,.50);
 const rim=grad('rim',[[0,'#fff',.97],[70,'#e0fbff',.4],[100,'#bddbff',0]]);
 const bodyPath="M31 73C5 73 4 39 27 36C31 24 40 22 48 24C61 3 96 11 97 38C122 35 125 72 101 73Z";
 const cloudArt=`<ellipse cx="65" cy="74" rx="54" ry="9" fill="${underside}"/>`+path(bodyPath,cloudBase,'stroke="'+rim+'" stroke-width="1.9"')+
 dot(70,40,26,puff)+dot(41,40,15,puff)+dot(31,54,18,puff)+dot(100,56,16,puff)+
 path("M21 64C25 53 41 48 52 55C64 34 91 41 94 59C102 53 111 58 113 64C102 75 34 75 21 64Z",puff)+
 line('M50 24Q61 9 79 16M15 49Q18 40 29 39','#fff',2.4,'opacity=".78"')+
 (edge?line(bodyPath,edge,goldTrim?3.6:width):"");
 const vapor=(x,y,z,p=0,a=3)=>anim(cloudArt,t=>[move(x+a*sway*wave(t,1,p),y+1.7*sway*wave(t,2,p+.1))+zoom(z)]);
 function clouds(){
  const rear=group(cloudArt,'translate(14 -3) scale(.86)',.65);
  return anim(rear,t=>[move(-9*sway*wave(t),3*sway*wave(t,1,.37))])+vapor(1,20,1,.03,6);
 }
 function rain(n,wick=false){
  const drops=onLight?grad('drop',[[0,ink,.6],[41,ink],[100,'#003661']]):middle||mono||goldTrim?cold:grad('drop',[[0,'#53caff',.23],[64,'#40c6ff'],[98,'#cdffff']]);
  return each(n,i=>{
   const x=wick?(i%2?89:36)+((i%3)-1)*9:[27,70,49,93,36,80,58,103,45,89,65,99,60,75,31][i];
   const bold=(i%3)>0;
   const streak=adapt?line("M1 -14L0 0",drops,Math.max(5,width)):(path("M2 -17Q-5 -1 -1 1Q3 3 2 -17Z",drops)+dot(.2,-1,1.6,'#b5f9ff'));
   return anim(streak,t=>{
    const a=phase(t, (kind==='pouring'?11:7)+i%4,(i*.382+.07)%1);
    return [move(x-13*a,64+a*48)+spin(10)+zoom(bold?1.17:.85),num(Math.min(1,a*6,(1-a)*6)*(bold||adapt?1:.7))];
   });
  })
 }
 function snow(n,mix=false){
  const flake=each(6,i=>group(line('M0 0V-8M-3 -6L0 -3.4L3 -6',adapt?cold:'#e3faff',adapt?3.6:1.9),spin(i*60)));
  return each(n,i=>anim(i%2?dot(0,0,adapt?3.3:2.4,adapt?cold:'#c9faff'):flake,t=>{
    const a=phase(t,2+i%2,.15+i*.39),x=(mix?68:27)+(i*31%(mix?34:72));
    return [move(x+5*sway*wave(t,i%2+1,i*.21),65+48*a)+spin((gentle?30:120)*a)+zoom(i===2?1.07:.84),num(Math.min(1,6*a,(1-a)*6))];
  }));
 }
 function hail(){
  return each(7,i=>anim(dot(0,0,i%2?3.4:4.6,adapt?cold:cloudBase,adapt?'stroke="'+cold+'" stroke-width="1.4"':''),t=>{
   let a=phase(t,4+i%3,i*.385);
   return [move(30+i*11-9*a,a<.66?65+40*((a/.66)**2):105-9*Math.sin((a-.66)*PI/.34)),Math.min(1,7*a,(1-a)*6)];
  }));
 }
 function lightning(){
  const charge=t=>gentle?.27*(1+wave(t,1,-.14)):Math.pow(Math.max(0,wave(t,2,-.16)),8);
  const flash=anim(dot(64,72,42,light),t=>['',.11+.88*charge(t)]);
  const bolt="M61 53L44 85H61L52 114L86 75H68L81 53Z";
  return flash+path(bolt,gold,onLight?'stroke="'+warm+'" stroke-width="'+width+'" stroke-linejoin="round"':'stroke="#ffdc46" stroke-width="2" stroke-linejoin="round"')+anim(path(bolt,'#fff9cf'),t=>['',.09+.91*charge(t)])+
   anim(line("M62 56L49 82H65L58 101","#fffdec",2.4),t=>['',.5+.48*charge(t)]);
 }
 function winds(){
  const air=onLight||goldTrim||mono?cold:grad('air',[[0,'#c9f6ff',.06],[44,'#b0f2ff'],[100,'#feffff']],'x1="0" y1="0" x2="1" y2="0"');
  const streams=['M10 45H75C99 45 94 17 80 20Q69 21 70 31','M5 64H100C123 64 120 38 106 40Q99 41 99 48','M15 82H75C97 82 92 111 78 108Q68 106 69 97'];
  return streams.map((d,i)=>anim(line(d,air,adapt?Math.max(width,6.5):5),t=>[move(4*sway*wave(t,2,i*.3),1.7*sway*wave(t,3,i*.14))])+anim(line(d,onLight?'#478bbf':'white',2.8,'stroke-dasharray="19 170"'),t=>['',1,{'stroke-dashoffset':-189*phase(t,3+i,i*.2)}])).join('')+
   each(3,i=>anim(path("M-10 0 Q-3 -10 10 0 Q0 11 -10 0",gold)+line("M-9 0H6","#e39929",1),t=>{
    const a=phase(t,2+i%2,i*.358);
    return [move(7+111*a,29+i*31+9*sway*wave(t,3,i*.44))+spin((gentle?90:360)*a-30)+zoom(.78+i*.09),Math.min(1,a*6,(1-a)*6)];
   }));
 }
 function alertWeather(){
  const signal=grad('signal',[[0,'#fffab2'],[26,'#ffe35b'],[61,'#ffbf14'],[91,'#ff8914'],[100,'#ed5d0c']]);
  const outline="M56 24Q64 10 72 24L115 99Q122 111 108 111H20Q6 111 13 99Z";
  const symbols=path(outline,signal,onLight?'stroke="'+warm+'" stroke-width="'+(width+1)+'"':'stroke="#ffca38" stroke-width="2.8"')+
   line("M18 100L59 28Q64 19 69 28L100 82","#fff9ad",2.7,'opacity=".9"')+
   line("M22 106H106","#ffec86",2.3,'opacity=".66"')+
   path("M56 50Q56 43 64 43Q72 43 72 50L69 77Q68 81 64 81Q60 81 59 77Z","#162342")+
   dot(64,93,7,"#162342");
  const around=z=>move(64,71)+zoom(z)+move(-64,-71);
  const pulse=t=>(1+wave(t,2,-.17))*.5;
  const aura=anim(dot(64,68,65,halo('amber','#ffa026',.72)),t=>[around(.9+.15*pulse(t)),.45+.55*pulse(t)]);
  const ripple=each(2,i=>anim(line(outline,'#ffc44b',3.2),t=>{
    const a=phase(t,2,i*.5);
    return [around(.94+(gentle?.18:.29)*a),gentle?.36*(1-a):.9*(1-a)];
  }));
  const ray=each(3,i=>line("M0 -57L0 -65","#ffcf49",3.6,'transform="rotate('+(-49+i*17)+')"'));
  const sparks=anim(group(ray+group(ray,"scale(-1 1)"),move(64,74)),t=>[around(.9+.1*pulse(t)),(gentle?.32:.86)*pulse(t)]);
  const zip=anim(line(outline,"#ffffdf",3.1,'stroke-dasharray="36 274"'),t=>['',gentle?.42:.95,{'stroke-dashoffset':-310*phase(t,3)}]);
  return aura+ripple+sparks+anim(symbols,t=>[around(1+(gentle?.014:.047)*wave(t,2,-.42))])+zip;
 }
 function missing(disconnected){
  const edge=onLight?disconnected?'#172845':'#103e70':grad('edge',[[0,"#ffffff"],[42,disconnected?"#ebf1f7":"#bdefff"],[100,disconnected?"#acc1d7":"#59bdff"]]);
  const face=radial("face",[[0,disconnected?"#879bb4":"#328ad1"],[68,disconnected?"#415573":"#154783"],[100,disconnected?"#1e3051":"#071f46"]],.32,.18,.89);
  const outline=dot(64,64,46,"none",'stroke="'+edge+'" stroke-width="7" '+(disconnected?'stroke-dasharray="24.13 12" stroke-linecap="round"':''));
  const glint=line("M30 45Q42 24 68 26","white",2.5,'opacity=".52"');
  const sweep=anim(group(line("M64 18Q82 18 93 28","#ffffff",4.3),''),t=>[spin(360*phase(t,2),64,64),disconnected?0:.76]);
  const q=line("M48 51C48 29 83 29 81 52C80 65 63 62 63 76","#fff",10.5)+dot(63,92,5.8,'#fff');
  return dot(64,64,63,mist)+dot(64,64,onLight&&disconnected?38:45,face)+glint+(disconnected?anim(outline,t=>[spin(45*phase(t,3),64,64)]):outline)+sweep+
    anim(q,t=>[move(0,(gentle?.65:2.4)*wave(t,2))]);
 }


 let body;
 switch(kind){
  case 'sunny':body=sun(64,64,1);break;
  case 'clear-night':body=moon();break;
  case 'partlycloudy':body=sun(46,46,.75)+vapor(10,36,.97,0,6);break;
  case 'cloudy':body=clouds();break;
  case 'snowy':body=snow(8)+vapor(0,0,1);break;
  case 'hail':body=hail()+vapor(0,0,1);break;
  case 'snowy-rainy':body=rain(5,true)+snow(5,true)+vapor(0,0,1);break;
  case 'rainy':case 'pouring':body=rain(kind==="rainy"?8:15)+vapor(0,0,1);break;
  case 'lightning':case 'lightning-rainy':body=(kind==='lightning-rainy'?rain(8,true):'')+vapor(0,0,1)+lightning();break;
  case 'fog':body=vapor(3,3,.96)+each(3,i=>anim(line('M'+(19+i%2*9)+' '+(80+12*i)+'h82',cold,adapt?7:6),t=>[move(7*sway*wave(t,1+i%2,i*.35),0),.8+.2*wave(t,2,i*.35)]));break;
  case 'windy':body=winds();break;
  case 'windy-variant':body=vapor(12,-4,.83)+group(winds(),'translate(19 34) scale(.72)');break;
  case 'exceptional':body=alertWeather();break;
  case 'unknown':body=missing(false);break;
  case 'unavailable':body=missing(true);break;
  default:throw new Error('Unmapped condition '+kind);
 
 }
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" aria-hidden="true" class="rich"><defs>${defs.join('')}</defs>${body}</svg>`;
 return {svg,bindings};
}



  return rich;
})();

function skyState(value) {
  const key=String(value??"").trim().toLowerCase();
  return hasOwn(ICONS,key)||key==="exceptional"||key==="unavailable"?key:"unknown";
}
function surfaceTone(rgb){
  const light=luminance(rgb);
  return light>.267?"ink":light>.069?"blue":"night";
}
function iconTone(config,current,backdrop){
  if(config.icon_contrast==="light")return "ink";
  if(config.icon_contrast==="dark")return "night";
  if(config.follow_theme || preset(config)==="clear")return surfaceTone(backdrop);
  const opts=styleOptions(config);
  const colors=palette(opts,current?"now":"forecast").stops;
  const stops=colors.map(c=>blend(backdrop,c,opts.background_opacity/100));
  return surfaceTone(stops.sort((a,b)=>luminance(b)-luminance(a))[0]);
}
// Read actual theme colors when available. Gradient and photo backgrounds may need a manual override.
function backdropFor(card,config){
  const base=card._hass?.themes?.darkMode?[25,28,32]:[255,255,255];
  if(typeof getComputedStyle!=="function")return base;
  function pixel(css){
    if(!css?.startsWith("rgb"))return null;
    const parts=css.match(/[\d.]+/g)?.map(Number);
    return parts?.length>=3?parts:null;
  }
  let background=base;
  for(let n=card;n;n=n.parentElement||n.getRootNode?.()?.host){
    const c=pixel(getComputedStyle(n).backgroundColor);
    if(c&&(c[3]??1)>.95){background=c.slice(0,3);break}
  }
  const clear=preset(config)==="clear";
  if(config.follow_theme&&!clear){
    const wx=card._rows.querySelector(".wx");
    const c=wx&&pixel(getComputedStyle(wx,"::before").backgroundColor);
    if(c)return blend(background,c.slice(0,3),c[3]??1);
  }
  return background;
}
function motionLevel(config,reduced){
  return reduced||config.icon_motion==="static"?0:config.icon_motion==="dynamic"?2:1;
}

// One clock per card, stopped when detached, hidden, offscreen or motion is disabled.
class SkyAnimator {
  constructor(card){
    this.card=card;
    this.parts=[];
    this.frame=0;
    this.tick=this.tick.bind(this);
    this.changed=()=>card._queueRender();
    this.visible=true;
  }
  connect(){
    this.motion=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
    this.motion?.addEventListener?.("change",this.changed);
    this.visible=true;
    if(globalThis.IntersectionObserver){
      this.viewport=new IntersectionObserver(([entry])=>{
        this.visible=entry.isIntersecting;
        this.schedule();
      });
      this.viewport.observe(this.card);
    }
    if(globalThis.MutationObserver){
      this.theme=new MutationObserver(this.changed);
      for(let node=this.card;node;node=node.parentElement||node.getRootNode?.()?.host)
        this.theme.observe(node,{attributes:true,attributeFilter:["class","style","theme","dark"]});
    }
    this.schedule();
  }
  disconnect(){
    this.viewport?.disconnect();
    this.theme?.disconnect();
    this.motion?.removeEventListener?.("change",this.changed);
    this.clear();
  }
  clear(){
    this.parts=[];
    this.schedule();
  }
  update(tiles,elements,config){
    this.parts=[];
    if(!tiles.some(t=>t.sky)){this.schedule();return}
    const level=motionLevel(config,this.motion?.matches);
    const size=styleOptions(config).icon_size;
    const backdrop=backdropFor(this.card,config);
    const tones=this.card._tones||[false,true].map(now=>iconTone(config,now,backdrop));
    const mode=config.follow_theme?"theme":preset(config);
    const now=performance.now()/1000%6;
    tiles.forEach((tile,i)=>{
      if(!tile.sky)return;
      const host=elements[i].querySelector?.(".wx-symbol");
      if(!host)return;
      const tone=tones[Number(!!tile.current)];
      const signature=[tile.sky,tone,level,size,mode].join("/");
      if(host._wxKey!==signature){
        const {svg,bindings}=dimensionalIcon(tile.sky,now,level,tone,size,mode==="gold",mode==="contrast");
        host.innerHTML=svg;
        host._wxKey=signature;
        host._wxParts=level?Array.from(host.querySelectorAll("[data-p]"),n=>[n,bindings[+n.dataset.p]]):[];
      }
      this.parts.push(...host._wxParts);
    });
    this.schedule();
  }
  schedule(){
    const run=this.parts.length&&this.visible&&this.card.isConnected&&!this.card.ownerDocument.hidden&&!this.motion?.matches;
    if(!run&&this.frame){cancelAnimationFrame(this.frame);this.frame=0}
    if(run&&!this.frame&&globalThis.requestAnimationFrame)this.frame=requestAnimationFrame(this.tick);
  }
  tick(now){
    this.frame=0;
    this.schedule();
    if(!this.frame||now-this.last<(this.card._config.icon_motion==="dynamic"?33:60))return;
    this.last=now;
    const t=(now/1000*((this.card._config.design?.speed??100)/100))%6;
    for(const [el,calc] of this.parts){
      const [transform,opacity=1,attrs]=calc(t);
      if(transform&&el.getAttribute("transform")!==transform)el.setAttribute("transform",transform);
      const o=Math.round(opacity*100)/100;
      if(+el.getAttribute("opacity")!==o)el.setAttribute("opacity",String(o));
      if(attrs)for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(Math.round(v*100)/100));
    }
  }
}


function skyIcon(condition) {
  if (!condition || condition === "unknown" || condition === "unavailable") return "";
  if (condition === "exceptional") return "mdi:alert-circle-outline";
  return hasOwn(ICONS, condition) ? "mdi:weather-" + ICONS[condition] : "mdi:help-circle-outline";
}
