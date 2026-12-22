// Theme-independent settings stay on the existing card. Only mode-specific
// choices use the nested studio object. Existing YAML keeps its original look.
const studioNames=["Light · NOW","Light · TODAY","Dark · NOW","Dark · TODAY"];
const studioPresets=["Signature","Home Assistant","Minimal","No background","Custom"];
const studioFonts=["Heading","Time & date","Temperature","High & low","Precipitation","Footer"];
const studioSlots=["heading","stamp","primary","secondary","precip","wind"];
const safeHex=(s,f)=>/^#[a-f0-9]{6}$/i.test(s)?s:f;
const channels=h=>h.slice(1).match(/../g).map(x=>parseInt(x,16));
const studioBands=c=>{
  const b=c.studio?.bands;
  if(!Array.isArray(b)||b.length!==12||!b.every((v,i)=>Array.isArray(v)&&safeHex(v[1],"")&&(i===11||Number.isFinite(v[0])&&(!i||v[0]>b[i-1][0]))))return TEMP_BANDS;
  return b.map(([f,color],i)=>[i===11?Infinity:f,TEMP_BANDS[i][1],color]);
};
function surfaceDefaults(index,presetIndex,host){
  const kind=index%2?"forecast":"now";
  const colors=[["#0085CA","#071A40","#A3DFFF","#D2EAFF"],["#254869","#203249","#B5DEF7","#E6F2FC"],["#D5EDFF","#F1F4F9","#20364C","#182738"]];
  let base=channels((colors[presetIndex]||colors[0])[index]);
  if(presetIndex===1&&host&&typeof getComputedStyle==="function"){
    const css=getComputedStyle(host);
    const primary=safeHex(css.getPropertyValue("--primary-color").trim(),"#0085CA");
    const paper=safeHex(css.getPropertyValue("--card-background-color").trim(),index>1?"#182738":"#FFFFFF");
    const target=index>1?WHITE:BLACK;
    base=blend(blend(channels(paper),channels(primary),index%2?.35:.65),target,index>1?.68:.54);
  }
  const strength=presetIndex===0?100:0;
  const p=palette({[kind+"_color"]:base,gradient_strength:strength,text_mode:"auto"},kind);
  return {main:hex(p.stops[1]),footer:hex(p.footer),gradient:strength,angle:154,opacity:presetIndex===3?0:100,footOpacity:presetIndex===3?0:100,divider:presetIndex===3?0:18};
}
function studioMode(s,hass){
  return s?.mode==="dark"||s?.mode!=="light"&&(hass?.themes?.darkMode??globalThis.matchMedia?.("(prefers-color-scheme: dark)")?.matches)?1:0;
}
function studioLook(c,hass,host,t=english,forced){
  const s=c.studio,look=appearance(c,t),v=look.vars;
  if(!s)return look;
  const m=forced??studioMode(s,hass),presetIndex=studioPresets[s.background]?Number(s.background):0;
  const edge=s.edges?.[m]||{},width=setting(edge.width,0,0,8);
  look.warnings=[];look.tones=[];
  v.shadow=presetIndex===3?"none":"0 4px 12px "+rgba(channels(safeHex(edge.shade,"#071A40")),setting(edge.shadow,12,0,60)/100);
  v.outline=width+"px solid "+safeHex(edge.color,m?"#CBDFFF":"#0B345A");
  v["accent-width"]=Math.max(width,3)+"px";
  for(const [j,slot] of ["title","stamp","main","sub","pop","foot"].entries()){
    const val=Number(s.weights?.[j]);
    v[slot+"-weight"]=[400,500,600,700,800,900].includes(val)?val:(j===0?v["title-weight"]:j===2?v["main-weight"]:v["body-weight"]);
  }
  for(const kind of ["now","forecast"]){
    const now=kind==="now",i=m*2+Number(!now),d=surfaceDefaults(i,presetIndex,host);
    const b=presetIndex===4?s.custom?.[i]||d:d;
    const base=channels(safeHex(b.main,d.main)),strength=setting(b.gradient,d.gradient,0,150)/100;
    const stops=[shade(base,now?[0,0,0]:[6,24,34],strength),base,shade(base,now?[-3,-28,-28]:[-3,-9,-18],strength)];
    const alpha=setting(b.opacity,100,0,100)/100,fa=setting(b.footOpacity,100,0,100)/100,foot=channels(safeHex(b.footer,d.footer));
    const wall=m?[20,30,47]:[240,245,250],surface=stops.map(x=>blend(wall,x,alpha)),bottom=[blend(wall,foot,fa)];
    const text=s.text?.[i]||{},ink=[];
    for(const [j,slot] of studioSlots.entries()){
      const bg=j===5?bottom:surface,score=x=>Math.min(...bg.map(y=>contrast(x,y)));
      const auto=score(WHITE)>=score(BLACK)?"#FFFFFF":"#061427";
      const color=text.custom?safeHex(text[j],auto):auto;
      if(score(channels(color))<4.48)look.warnings.push(studioNames[i]+" · "+studioFonts[j]+" contrast");
      v[kind+"-"+slot]=color;ink.push(color);
    }
    look.tones[Number(now)]=c.icon_contrast==="light"?"ink":c.icon_contrast==="dark"?"night":surfaceTone(surface[1]);
    v[kind+"-icon"]=ink[0];v[kind+"-divider"]="1px solid "+rgba(channels(ink[5]),setting(b.divider,18,0,100)/100);
    v[kind+"-bg"]="linear-gradient("+setting(b.angle,154,0,360)+"deg,"+stops.map(x=>rgba(x,alpha)).join(",")+")";
    v[kind+"-foot"]=rgba(foot,fa);
  }
  return look;
}
const studioCss=`
.studio-panel{container-type:inline-size;padding:12px 0}.studio-panel h3{font-size:16px;margin:10px 0 4px}.studio-line{display:flex;align-items:center;gap:8px;justify-content:space-between;min-height:42px;margin:4px 0}
.studio-line>span{flex:1}.studio-line input[type=number]{width:65px}.studio-line input[type=range]{min-width:50px;flex:1}.studio-line input[type=color]{padding:0;height:34px;width:47px}
.studio-panel button{border:1px solid var(--rule);min-height:38px;color:var(--ink);padding:7px}.studio-panel button[aria-pressed=true]{background:#07558b;color:white;box-shadow:inset 0 -3px #ffd454}
.studio-block{border:1px solid var(--rule);border-radius:14px;padding:10px;margin:9px 0}
.studio-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0}
.studio-thumb{display:grid;gap:3px;align-items:center;text-align:center;justify-items:center;border-radius:11px;padding:7px 0 0;overflow:hidden;line-height:1.2;min-width:0}
.studio-thumb .rich{height:25px;width:25px}.studio-thumb small{width:100%;padding:4px;color:inherit;margin:0}
.studio-mini{background:#edf2fa;color:#112344;padding:8px;border-radius:12px;font-size:12px;min-width:0}.studio-mini button{padding:5px;width:100%;display:block;border:0}.studio-mini button:focus-visible{outline:2px solid #0588ce}.studio-mini button.selected{outline:2px solid #038bd0}
.studio-mini.dark{background:#121c2a;color:white}.studio-mini .studio-grid{margin:4px 0;gap:3px}
.studio-mini button[aria-pressed=true]{background:none;box-shadow:none;outline:2px solid #119beb}
.studio-grid button:last-child:nth-child(odd){grid-column:1/-1}
.studio-line input[type=checkbox]{width:42px;height:26px}
.studio-panel summary{font-weight:600}.studio-panel details{padding:5px}.studio-panel details .studio-line{padding:0 5px}.studio-panel select{max-width:100%}
@container(max-width:380px){.studio-grid.comparison{grid-template-columns:1fr}}
`;
function studioNode(parent,tag,label,cls){
  const x=document.createElement(tag);if(label!=null)x.textContent=label;if(cls)x.className=cls;parent.append(x);return x
}
function studioButton(parent,label,action,on){
  const b=studioNode(parent,"button",label);b.type="button";b.onclick=action;
  if(on!=null)b.setAttribute("aria-pressed",String(on));return b
}
function studioLine(parent,title){
  const l=studioNode(parent,"div",null,"studio-line");studioNode(l,"span",title);return l
}
function studioCheck(parent,title,value,change){
  const x=studioNode(studioLine(parent,title),"input");x.type="checkbox";x.setAttribute("role","switch");x.checked=value;x.setAttribute("aria-label",title);x.onchange=()=>change(x.checked);return x
}
function studioNumber(parent,title,value,min,max,action){
  const row=studioLine(parent,title),slider=studioNode(row,"input"),n=studioNode(row,"input");
  for(const x of [slider,n]){
    x.type=x===slider?"range":"number";x.min=min;x.max=max;x.value=value;
    x.setAttribute("aria-label",title);
    x.oninput=()=>{if(x.value&&x.validity.valid){slider.value=n.value=x.value;action(+x.value,true)}};
    x.onchange=()=>{if(!x.value||!x.validity.valid)x.value=slider.value};
  }
}
function studioColor(parent,title,value,action){
  const l=studioLine(parent,title),code=studioNode(l,"small",value),x=studioNode(l,"input");
  x.type="color";x.value=value;x.setAttribute("aria-label",title);
  x.oninput=()=>{code.textContent=x.value;action(x.value,true)};
}
function studioPreview(ed){
  const el=ed.$("studio-preview");if(!el)return;
  const c=ed.config,s=c.studio||{},idx=ed.targetTile||0,issues=[];
  el.innerHTML="";
  for(const m of [0,1]){
    const look=themeLook(c,ed._hass,ed,ed.t,m),v=look.vars;
    issues.push(...look.warnings);
    const row=studioNode(el,"div",null,"studio-mini"+(m?" dark":""));
    studioNode(row,"b",(m?"Dark":"Light")+(studioMode(s,ed._hass)===m?" · In use":""));
    const g=studioNode(row,"div",null,"studio-grid");
    for(const j of [0,1]){
      const i=m*2+j,k=j?"forecast":"now";
      const b=studioButton(g,"",()=>{ed.targetTile=i;ed.studioPage=["custom","edges","text"].includes(ed.studioPage)?ed.studioPage:"tile";ed.render()},!!ed.studioPage&&idx===i);
      b.setAttribute("aria-label","Edit "+studioNames[i]);
      const tile=studioNode(b,"div",null,"studio-thumb");
      tile.style.background=v[k+"-bg"];tile.style.color=v[k+"-primary"];tile.style.boxShadow=v.shadow;
      tile.style.borderRadius=v.radius;tile.style.border=s.temperature?"3px solid "+bandFor(j?28:45,studioBands(c))[2]:v.outline;
      const metric=temperatureUnit(ed._hass?.config?.unit_system?.temperature)==="°C";
      const deg=f=>(metric?Math.round((f-32)/1.8):f)+"°";
      const font=(x,role,prop,w,scale=.8)=>{
        x.style.color=v[k+"-"+role];x.style.fontSize=Math.max(8,v[prop]*scale)+"px";x.style.fontWeight=v[w+"-weight"]||v["body-weight"];return x
      };
      const title=font(studioNode(tile,"b",j?"TODAY":"NOW"),"heading","title","title",.68);
      font(studioNode(title,"span",j?" 1/2":" 9:30"),"stamp","stamp","stamp");
      const sky=studioNode(tile,"div");sky.style.cssText="display:flex;align-items:center;gap:3px";
      const icon=studioNode(sky,"div");icon.innerHTML=dimensionalIcon(j?"rainy":"partlycloudy",0,0,look.tones?.[+!j]||"night",27).svg;
      const svg=icon.querySelector?.("svg");if(svg)svg.style.width=svg.style.height=v.symbol*.86+"px";
      font(studioNode(sky,"span",j?"35%":metric?"1 mm":"0.04″"),"precip","amount","pop");
      const main=font(studioNode(tile,"strong",deg(j?62:45)),"primary","main","main");
      if(j&&v["wt-high"])main.style.color=v["wt-high"];
      const sub=font(studioNode(tile,"span",j?deg(28):""),"secondary","low","sub");
      if(!j){
        studioNode(sub,"span","H "+deg(51)).style.color=v["wt-high"]||v[k+"-primary"];
        studioNode(sub,"span","  L "+deg(19));
      }
      if(v["wt-low"])sub.style.color=v["wt-low"];
      if(showGraphic(c)){
        const line=studioNode(tile,"div");line.style.cssText="height:6px;width:84%;border-radius:6px;background:"+temperaturePaint(j?28:19,j?62:51,studioBands(c));
      }
      const f=font(studioNode(tile,"small",j?"NW 12":"W 6"),"wind","wind","foot");f.style.background=v[k+"-foot"];f.style.color=v[k+"-wind"];
    }
  }
  ed.$("note").textContent=issues.length?"Check contrast · "+issues.join(", "):"";
}


function studioPanel(ed,pane){
  const node=studioNode,btn=studioButton,c=ed.config,s=c.studio||{},idx=ed.targetTile||0,m=idx>>1;
  const container=node(pane,"div",null,"studio-panel");
  const nav=p=>{ed.studioPage=p;ed.render()};
  const note=(p,text)=>node(p,"small",text);
  const group=p=>node(p,"div",null,"studio-grid");
  const heading=(p,text)=>node(p,"h3",text);
  const patch=(changes,continuous=false,key="")=>{
    ed.change({studio:{...ed.config.studio,...changes}},continuous?"studio."+key:"");
    
  };
  const sub=(name,i,field,v,continuous=false)=>{
    const map=ed.config.studio?.[name]||{};
    patch({[name]:{...map,[i]:{...map[i],[field]:v}}},continuous,name+i+field)
  };
  const page=ed.studioPage;
  if(!page)themeManager(ed,container);
  else btn(container,"‹ Themes",()=>nav(""));
  if(["custom","text","edges"].includes(page)){
    heading(container,"Select a tile");
    note(container,"TODAY styles every forecast. Inherited colors use the active dashboard.");
    group(container).id="studio-preview";
  }
  const box=node(container,"div",null,"studio-block");
  const paletteButton=p=>btn(p,"Edit temperature scale",()=>nav("scale"));
  if(!page){
    heading(box,"Theme mode");
    const chooser=group(box);chooser.style.gridTemplateColumns="repeat(3,1fr)";
    ["Auto","Light","Dark"].forEach((label,i)=>{
      const mode=["auto","light","dark"][i];
      btn(chooser,label,()=>patch({mode}),(s.mode||"auto")===mode).style.gridColumn="auto";
    });
    note(box,"Auto follows the active Home Assistant theme.");
    const range=node(box,"details");
    range.open=!!ed.rangeOpen;
    range.ontoggle=()=>{if(range.isConnected)ed.rangeOpen=range.open};
    const summary=node(range,"summary");
    node(summary,"span","↔","glyph");
    const label=node(summary,"span","Temperature Range Graphic");
    const on=showGraphic(c);
    node(label,"small",on?"On · Below temperatures":"Off");
    const body=node(range,"div",null,"body");
    studioCheck(body,"Show temperature range",on,x=>{ed.rangeOpen=true;ed.change({range_position:x?"body":"off"})});
    note(body,"Compare each day’s low and high on one scale. NOW needs both observed extremes.");
    paletteButton(body);
    if(on)designControls(ed,body,"range");
    for(const [key,title,help] of [
      ["custom","Backgrounds","Tile and footer surfaces · Gradients"],
      ["text","Text colors","NOW and forecasts · High and low"],
      ["edges","Borders & corners","Temperature outlines · Shadows"],
      ["type","Typography","Font, size, weight and alignment"]]){
      const b=btn(box,"",()=>nav(key));b.id="open-"+key;b.className="wt-route";
      const info=node(b,"span",title);note(info,help);node(b,"b","›");
    }
    if(!c.studio&&!c.tile_theme)note(box,"Classic style preserved. Choose a theme or edit a color to start a new palette.");
    if(c.tile_theme==="native"||c.tile_theme==="transparent")note(box,"Auto follows the dashboard. Light and Dark select your overrides. Inherited values always follow Home Assistant.");
  }else if(page==="scale"){
    heading(box,"Temperature scale");
    const metric=temperatureUnit(ed._hass?.config?.unit_system?.temperature)==="°C";
    note(box,"Inclusive limits in "+(metric?"°C":"°F")+" · Used by borders and bars. The last band includes all higher temperatures.");
    const base=studioBands(c).map(([n,,color])=>[Number.isFinite(n)?n:null,color]);
    const save=btn(box,"Apply scale",()=>{ed.studioPage="";patch({bands:base})});
    btn(box,"Reset scale",()=>{ed.studioPage="";patch({bands:null})});
    const message=note(box,"");
    for(const [i,b] of studioBands(c).entries()){
      const l=studioLine(box,b[1].split("_").join(" "));
      if(i<11){
        const x=node(l,"input");x.type="number";x.step="any";x.value=metric?+((b[0]-32)/1.8).toFixed(2):b[0];
        x.setAttribute("aria-label",b[1]+" upper limit");
        x.oninput=()=>{
          base[i][0]=x.value?(metric?+x.value*1.8+32:+x.value):null;
          save.disabled=!base.slice(0,11).every(([n],j)=>Number.isFinite(n)&&(!j||n>base[j-1][0]));
          message.textContent=save.disabled?"Enter limits in increasing order.":"";
        };
      }
      const chip=node(l,"input");chip.type="color";chip.value=b[2];chip.setAttribute("aria-label",b[1]+" color");chip.oninput=()=>base[i][1]=chip.value;
    }
    note(box,"Apply before leaving this section. Back cancels pending changes.");
  }else if(page==="type"){
    heading(box,"Typography · All tiles");
    designControls(ed,box,"type");
    const opts=styleOptions(c);
    for(const [i,k] of ["heading","stamp","temperature","secondary","precip","wind"].entries()){
      const d=node(box,"details");node(d,"summary",studioFonts[i]);d.open=ed.typography===i;
      d.ontoggle=()=>{if(d.open)ed.typography=i};
      d.append(ed.field(k+"_size"));
      if(s.weights?.[i])btn(d,"Reset weight",()=>{const weights={...s.weights};delete weights[i];patch({weights})});
      ed.dropdown(d,"weight-"+i,"Weight",["400","500","600","700","800","900"].map(x=>[x,x]),String(s.weights?.[i]||opts[i===0?"heading_weight":i===2?"temperature_weight":"support_weight"]),v=>patch({weights:{...s.weights,[i]:+v}}));
    }
  }else{
    const edges=page==="edges";
    heading(box,"Editing "+(edges?(m?"Dark":"Light")+" · All tiles":studioNames[idx]));
    if(edges){
      designControls(ed,box,"edges");
      box.append(ed.field("corner_radius"));
      const e=s.edges?.[m]||{};
      studioCheck(box,"Border by temperature",!!s.temperature,v=>patch({temperature:v}));
      if(s.temperature){note(box,"Both modes · NOW uses the current temperature. Forecasts use the extreme farthest from 65°F (18.3°C).");paletteButton(box)}
      const edit=k=>(v,live)=>sub("edges",m,k,v,live);
      const frameLive=c.design?.frame==="Home Assistant"||(!c.design?.frame&&c.tile_theme==="native");
      studioNumber(box,"Border width (px)",s.temperature?Math.max(3,e.width||0):e.width??(frameLive?1:0),s.temperature?3:0,8,edit("width"));
      if(!s.temperature)studioColor(box,"Border",e.color||frameLive&&editorHex(ed,"var(--wt-border)","#aaaabb")||(m?"#CBDFFF":"#0B345A"),edit("color"));
      studioNumber(box,"Shadow (%)",e.shadow??(frameLive||c.tile_theme==="transparent"?0:12),0,60,edit("shadow"));studioColor(box,"Shadow",e.shade||"#071A40",edit("shade"));
      btn(box,"Reset this mode",()=>patch({edges:{...s.edges,[m]:{}}}));
    }else{
      const custom=page==="custom",name=custom?"custom":"text",values=s[name]?.[idx]||{};
      designControls(ed,box,page);
      const liveBase=c.design?.surface==="Home Assistant"||(!c.design?.surface&&c.tile_theme==="native");
      const transparent=c.design?.surface==="Transparent"||(!c.design?.surface&&c.tile_theme==="transparent");
      const original=surfaceDefaults(idx,s.background===2?2:0,ed);
      const b={...original,...(liveBase||transparent?{main:editorHex(ed,"var(--wt-paper)","#ffffff"),footer:editorHex(ed,"var(--wt-layer)","#eeeeee"),gradient:0,opacity:transparent?0:100,footOpacity:transparent?0:100}:{}),...values};
      const edit=k=>(v,live)=>{
        const map={...ed.config.studio?.custom};
        if(ed.config.studio?.background!==4&&[1,2,3].includes(s.background)){
          for(let i=0;i<4;i++)map[i]=surfaceDefaults(i,s.background,ed);
        }
        const next={...map[idx],[k]:v};
        if(liveBase||transparent){
          if(["main","gradient","angle","opacity"].includes(k)){
            if(!next.main)next.main=b.main;
            if(next.gradient==null)next.gradient=0;
            if(next.opacity==null)next.opacity=100;
          }
          if(["footer","footOpacity"].includes(k)&&!next.footer)next.footer=b.footer;
        }
        map[idx]=next;patch({background:4,custom:map},live,"surface"+idx+k);
      };
      if(custom){
        note(box,"Changing a surface sets a local color. Reset selection returns to the base.");
        studioColor(box,"Main background",b.main,edit("main"));
        studioNumber(box,"Opacity (%)",b.opacity,0,100,edit("opacity"));
        studioNumber(box,"Gradient (%)",b.gradient,0,150,edit("gradient"));
        studioNumber(box,"Angle (°)",b.angle,0,360,edit("angle"));
        studioColor(box,"Footer background",b.footer,edit("footer"));
        studioNumber(box,"Footer opacity (%)",b.footOpacity,0,100,edit("footOpacity"));
        studioNumber(box,"Divider (%)",b.divider,0,100,edit("divider"));
      }else{
        const vars=themeLook(c,ed._hass,ed,ed.t,m).vars;
        const colors=studioSlots.map((slot,j)=>{
          const k=(idx%2?"forecast":"now")+"-";
          const value=vars[k+slot]||vars[k+(j===0?"primary":"secondary")];
          return editorHex(ed,value,"#FFFFFF");
        });
        studioFonts.forEach((title,j)=>{
          const wrap=node(box,"div");
          studioColor(wrap,title,colors[j],(color,live)=>{
            colors[j]=color;
            const map=ed.config.studio?.text||{};
            patch({text:{...map,[idx]:{...map[idx],custom:true,[j]:color}}},live,"text"+idx+j);
          });
          const reset=btn(wrap.lastElementChild,"↺",()=>{
            const map=ed.config.studio?.text||{},next={...map[idx]};
            delete next[j];patch({text:{...map,[idx]:next}});
          });
          reset.title="Use base color";reset.setAttribute("aria-label","Reset "+title);
        });
        note(box,"Use ↺ to return a color to its base. Copy transfers overrides and keeps inherited colors live.");
        box.currentColors=colors;
      }
      let dest="all";
      ed.dropdown(box,"studio-copy","Copy to",[["all","All"],...studioNames.map((n,i)=>[String(i),n]).filter(([i])=>+i!==idx)],dest,v=>dest=v);
      const copyRow=node(box,"div",null,"wt-actions");
      btn(copyRow,"Copy",()=>{
        const map={...ed.config.studio?.[name]};
        const source=map[idx]||{};
        for(let i=0;i<4;i++)if(i!==idx&&(dest==="all"||i===+dest))map[i]={...source};
        patch({[name]:map});
      });
      btn(copyRow,"Reset selection",()=>patch({[name]:{...s[name],[idx]:{}}}));
    }
  }
  if(page)btn(container,page==="scale"?"Cancel":"Done",()=>nav(""));
  studioPreview(ed);
}

