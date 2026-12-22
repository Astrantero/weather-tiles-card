// Version 1 stores overrides on top of a stable base. Omitted properties stay live.
const TILE_BASES=Object.freeze({signature:"Signature",native:"Home Assistant Theme",transparent:"No Background"});
function tileBase(tile_theme){
  if(typeof tile_theme!=="string"||!hasOwn(TILE_BASES,tile_theme))throw Error("Unknown theme");
  return {tile_theme,studio:{mode:"auto",background:0},minimum_card_width:84,icon_style:"dimensional",precipitation_mode:"smart"};
}
// Additional design controls use the same metadata for editing and validation.
const DESIGN_FIELDS={
  surface:["custom","Base surface",["Theme","Home Assistant","Transparent"]],
  ink:["text","Base text",["Theme","Home Assistant"]],
  high:["text","High temperature","#ffba73"],low:["text","Low temperature","#75caff"],
  frame:["edges","Frame",["Theme","Home Assistant","None"]],
  line:["edges","Border style",["Solid","Dashed","Dotted","Double"]],
  blur:["edges","Backdrop blur (px)",0,0,24],
  family:["type","Font",["Theme","Home Assistant","System","Serif","Monospace"]],
  align:["type","Alignment",["Center","Start","End"]],
  leading:["type","Line height (%)",100,90,140],tracking:["type","Letter spacing (1/100 em)",0,-4,10],
  padding:["layout","Tile inset (px)",0,0,12],spacing:["layout","Between rows (px)",0,0,8],
  footSpace:["layout","Footer inset (px)",0,0,10],
  order:["icon","Icon position",["Before amount","After amount"]],speed:["icon","Motion speed (%)",100,25,200],
  paint:["range","Range colors",["Temperature bands","Smooth gradient","Home Assistant accent","Custom gradient"]],
  start:["range","Gradient start","#70d4ff"],end:["range","Gradient end","#ffc03a"],
  thickness:["range","Thickness (px)",8,2,12],marker:["range","Marker diameter (px)",10,4,16],
  dot:["range","Marker color","#ffffff"],alpha:["range","Opacity (%)",100,20,100],inset:["range","Side inset (%)",7,3,25]
};
const visualKeys=[...new Set([...groups.filter(g=>g.tab==="Appearance").flatMap(g=>g.list),
  "tile_theme","design","studio","default_styles","preset","follow_theme","show_time","show_dates",
  "range_position","precipitation_mode",...["now","forecast"].flatMap(k=>["elements","hidden","footer"].map(x=>k+"_"+x))])];
const validMap=o=>o&&typeof o==="object"&&!Array.isArray(o)&&Object.getPrototypeOf(o)===Object.prototype;
const inLimit=(a,b)=>x=>Number.isFinite(x)&&x>=a&&x<=b;
const isHex=x=>typeof x==="string"&&!!safeHex(x,"");
const boolValue=x=>typeof x==="boolean";
const choiceOf=list=>x=>list.includes(x);
const mapOf=rules=>o=>validMap(o)&&Object.keys(o).every(k=>hasOwn(rules,k)&&rules[k](o[k]));
const indexed=(n,test)=>Object.fromEntries(Array.from({length:n},(_,i)=>[i,test]));
const designRules=Object.fromEntries(Object.entries(DESIGN_FIELDS).map(([k,[,,v,min,max]])=>
  [k,Array.isArray(v)?choiceOf(v):typeof v==="number"?inLimit(min,max):isHex]));
const studioRules={
  mode:choiceOf(["light","dark","auto"]),background:choiceOf([0,1,2,3,4]),temperature:boolValue,
  lastBar:choiceOf(["divider","body","off"]),weights:mapOf(indexed(6,choiceOf([400,500,600,700,800,900]))),
  custom:mapOf(indexed(4,mapOf({main:isHex,footer:isHex,opacity:inLimit(0,100),footOpacity:inLimit(0,100),
    divider:inLimit(0,100),gradient:inLimit(0,150),angle:inLimit(0,360)}))),
  text:mapOf(indexed(4,mapOf({custom:boolValue,...indexed(6,isHex)}))),
  edges:mapOf(indexed(2,mapOf({color:isHex,shade:isHex,width:inLimit(0,8),shadow:inLimit(0,60)}))),
  bands:b=>b===null||Array.isArray(b)&&b.length===12&&b.every((x,i)=>Array.isArray(x)&&x.length===2&&isHex(x[1])&&
    (i===11?x[0]===null:inLimit(-10000,10000)(x[0])&&(!i||x[0]>b[i-1][0])))
};
const footerName=x=>typeof x==="string"&&/^(attr:)?[a-z_][a-z0-9_]{0,70}$/i.test(x);
function normalizedStyle(config){
  const next={...config};
  for(const key of ["studio","tile_theme","design"])if(config[key]!=null){
    const safe=visualSnapshot({[key]:config[key]})[key];
    if(safe)next[key]=safe;else delete next[key];
  }
  if(!next.tile_theme)return next;
  const base=tileBase(next.tile_theme);
  for(const key of Object.keys(base))if(next[key]==null)next[key]=base[key];
  return next;
}
function visualValue(k,x){
  if(k==="tile_theme")return typeof x==="string"&&hasOwn(TILE_BASES,x);
  if(k==="preset")return typeof x==="string"&&hasOwn(PRESETS,x);
  if(k==="follow_theme")return boolValue(x);
  if(k==="default_styles")return Array.isArray(x)&&x.every(choiceOf(["all",...APPEARANCE.map(g=>g.name)]));
  if(k==="range_position")return ["auto","body","divider","off"].includes(x);
  if(k==="precipitation_mode")return ["always","smart","off"].includes(x);
  if(k.endsWith("_elements"))return Array.isArray(x)&&x.every(choiceOf(BASE_FIELDS[k.split("_")[0]]));
  if(k.endsWith("_hidden"))return Array.isArray(x)&&x.every(footerName);
  if(["now_footer","forecast_footer"].includes(k))return footerName(x);
  const s=controls[k]?.selector;
  if(s?.number)return inLimit(s.number.min,s.number.max)(x);
  if(s?.select)return s.select.options.some(o=>o.value===x);
  if(s?.boolean)return boolValue(x);
  return !!s?.color_rgb&&Array.isArray(x)&&x.length===3&&x.every(inLimit(0,255));
}
function visualSnapshot(c,strict=false){
  const out={};
  const reject=k=>{if(strict)throw Error("Unsupported theme setting · "+k)};
  if(!validMap(c))throw Error("Expected a theme object.");
  if(strict)for(const k of Object.keys(c))if(!visualKeys.includes(k))reject(k);
  for(const k of visualKeys){
    let x=c[k];if(!hasOwn(c,k))continue;
    if(k==="design"||k==="studio"){
      if(!validMap(x)){reject(k);continue}
      const rules=k==="design"?designRules:studioRules,clean={};
      for(const name of Object.keys(x)){
        if(hasOwn(rules,name)&&rules[name](x[name]))clean[name]=x[name];
        else reject(k+"."+name);
      }
      if(Object.keys(clean).length)out[k]=clean;
    }else{
      if(!strict&&k.endsWith("_hidden")&&Array.isArray(x)){
        x=x.filter(footerName);if(!x.length)continue;
      }
      if(visualValue(k,x))out[k]=x;else reject(k);
    }
  }
  return JSON.parse(JSON.stringify(out));
}
function applyVisual(c,style,id,revision){
  const next={...c};
  for(const k of [...visualKeys,"theme_id","theme_revision"])delete next[k];
  Object.assign(next,visualSnapshot(style,true));
  for(const scope of ["now","forecast"]){
    const key=scope+"_footer",hidden=scope+"_hidden";
    if(!hasOwn(style,key)&&String(c[key]).startsWith("sensor:"))next[key]=c[key];
    const local=Array.isArray(c[hidden])?c[hidden].filter(x=>!footerName(x)):[];
    if(local.length)next[hidden]=[...next[hidden]||[],...local];
  }
  if(id)Object.assign(next,{theme_id:id,theme_revision:revision});
  return normalizedStyle(next);
}
function cleanThemeName(s){
  if(typeof s!=="string"||!s.trim()||s.length>56||/[<>\x00-\x1f]|\b[a-z_]+\.[a-z_0-9]+/i.test(s))throw Error("Use a short theme name without markup or entity IDs.");
  return s.trim();
}
const sameName=(a,b)=>a.toLowerCase()===b.toLowerCase();
function themeFile(list){
  return JSON.stringify({format:"weather-tiles",version:1,themes:list.map(({name,style})=>({name:cleanThemeName(name),style:visualSnapshot(style,true)}))},null,2);
}
function parseThemes(text,library=false){
  if(typeof text!=="string"||text.length>1048576)throw Error("Theme file exceeds 1 MB.");
  const o=JSON.parse(text);
  if(o?.format!=="weather-tiles"||o.version!==1||!Array.isArray(o.themes)||o.themes.length>100||(!library&&!o.themes.length))throw Error("Expected a Weather Tiles v1 file with up to 100 themes.");
  const seen=new Set();
  return o.themes.map(item=>{
    if(!validMap(item))throw Error("Invalid theme.");
    const {name,style,id,revision}=item;
    const result={name:cleanThemeName(name),style:normalizedStyle(visualSnapshot(style,true))};
    if(library){
      if(typeof id!=="string"||!/^wt-[a-z0-9-]+$/.test(id)||seen.has(id)||!Number.isSafeInteger(revision)||revision<1)throw Error("Invalid library entry.");
      seen.add(id);Object.assign(result,{id,revision});
    }
    return result;
  });
}
const themeSessions=new Map();
class TileLibrary{
  constructor(user,backend){
    this.key="weather-tiles:v1:"+encodeURIComponent(user||"local");
    try{
      this.store=backend||globalThis.localStorage;
      const raw=this.store.getItem(this.key);
      this.version=raw;
      this.items=raw==null?[]:parseThemes(raw,true);
    }catch{
      this.temporary=true;this.items=themeSessions.get(this.key)||[];
    }
  }
  commit(items){
    const raw=JSON.stringify({format:"weather-tiles",version:1,themes:items});
    if(raw.length>1048576||items.length>100)throw Error("Library full. Export a backup before removing themes.");
    if(!this.temporary){
      try{
        if(this.version!==this.store.getItem(this.key))throw Error("Library changed. Reopen Themes and try again.");
        this.store.setItem(this.key,raw);this.version=raw;
      }catch(e){
        if(e.message?.startsWith("Library changed"))throw e;
        throw Error("Storage unavailable or full. Export your changes instead.");
      }
    }else themeSessions.set(this.key,items);
    this.items=items;
  }
  save(name,style,id,rev){
    name=cleanThemeName(name);
    const old=id&&this.items.find(x=>x.id===id);
    if(id&&(!old||old.revision!==rev))throw Error("Select the latest saved copy first.");
    if([...Object.values(TILE_BASES),...this.items.filter(x=>x.id!==id).map(x=>x.name)].some(n=>sameName(n,name)))throw Error("That name is already in use.");
    const item={id:id||"wt-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2),revision:(rev||0)+1,name,style:visualSnapshot(style,true)};
    this.commit(old?this.items.map(x=>x===old?item:x):[...this.items,item]);
    return item;
  }
  remove(id){
    if(!this.items.some(x=>x.id===id))throw Error("Select a saved theme.");
    this.commit(this.items.filter(x=>x.id!==id));
  }
  import(text){
    const items=this.items.slice();
    for(const {name,style} of parseThemes(text)){
      let label=name,i=2;
      while([...Object.values(TILE_BASES),...items.map(x=>x.name)].some(s=>sameName(s,label)))label=name.slice(0,49)+" ("+(i++)+")";
      items.push({id:"wt-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2),revision:1,name:label,style});
    }
    this.commit(items);
  }
}

const WT_TOKENS=`
:host{--wt-fg:#212121;--wt-muted:#586371;--wt-bg:#fff;--wt-back:#f1f4f8;--wt-rule:#d6dce3;
 --wt-paper:var(--ha-card-background,var(--card-background-color,var(--wt-bg)));
 --wt-layer:var(--secondary-background-color,var(--wt-back));
 --wt-text:var(--primary-text-color,var(--wt-fg));--wt-quiet:var(--secondary-text-color,var(--wt-muted));
 --wt-divider:var(--divider-color,var(--wt-rule));--wt-border:var(--ha-card-border-color,var(--wt-divider));
 --wt-width:var(--ha-card-border-width,1px);--wt-radius:var(--ha-card-border-radius,var(--ha-border-radius-lg,12px));
 --wt-elevation:var(--ha-card-box-shadow,none);--wt-filter:var(--ha-card-backdrop-filter,none);
 --wt-body:var(--ha-font-family-body,Roboto,sans-serif);--wt-heading:var(--ha-font-family-heading,var(--wt-body));
 --wt-bold:var(--ha-font-weight-bold,700);--wt-medium:var(--ha-font-weight-medium,500);
 --wt-accent:var(--accent-color,var(--primary-color,#0085ca));--wt-icon:var(--state-icon-color,var(--wt-text));
 --wt-disabled:var(--disabled-text-color,var(--wt-quiet));
 --wt-duration:var(--ha-animation-duration-normal,180ms);--wt-space:var(--ha-space-2,8px)}
:host([data-theme=dark]){--wt-fg:#fafafa;--wt-muted:#ccd3db;--wt-bg:#202328;--wt-back:#181b21;--wt-rule:#444b53}
`;
const TILE_CSS=WT_TOKENS+`
ha-card{backdrop-filter:none}
#rows.wt .wx-frame{backdrop-filter:var(--wt-blur,none);-webkit-backdrop-filter:var(--wt-blur,none)}
#rows.wt .wx{font-family:var(--wt-font,inherit);row-gap:var(--wt-gap,0);line-height:var(--wt-leading,1);padding:var(--wt-inset,0) 0}
#rows.wt .wx::before{top:calc(-1 * var(--wt-inset,0px));bottom:calc(-1 * (var(--wt-gap,0px) + var(--wt-inset,0px)))}
#rows.wt .wx>div{justify-content:var(--wt-align,center);padding-inline:var(--wt-inset,0)}
#rows.wt .wx .wx-sky{justify-content:var(--wt-align,center)!important}
#rows.wt .wx .wx-symbol{order:var(--wt-order,0)}
#rows.wt .wx .wx-wind{padding-block:var(--wt-footpad,0);margin-bottom:calc(-1 * var(--wt-inset,0px));text-align:var(--wt-align,center)}
#rows.wt .wx .wx-header{font-family:var(--wt-title-font,inherit);letter-spacing:var(--wt-tracking,.01em)}
#rows.wt .wx .wx-main{letter-spacing:var(--wt-tracking,-.025em)}
#rows.wt .wx-future .wx-main,#rows.wt .wx-max,#rows.wt .wx-now .wx-sub.only-high{color:var(--wt-high,var(--primary))}
#rows.wt .wx-sub{color:var(--wt-low,var(--secondary))}
#rows.wt .wx-track{width:var(--wt-track,86%);height:var(--wt-thick,8px);opacity:var(--wt-alpha,1)}
#rows.wt .wx-track i{width:var(--wt-size,10px);height:var(--wt-size,10px);background:var(--wt-dot,white)}
#rows.wt.smooth .wx-track span{background:linear-gradient(90deg,var(--wt-start,#70d4ff),var(--wt-end,#ffc03a))!important}
#rows.wt.accent .wx-track span{background:var(--wt-accent)!important}

#rows.wt .wx-frame::after{pointer-events:none}

`;
function themeLook(c,hass,host,t=english,forced){
  const d=c.design||{},s=c.studio||{},mode=forced??studioMode(s,hass);
  const look=studioLook(c,hass,host,t,forced),v=look.vars;
  if(!c.tile_theme&&!c.design)return look;
  if(!look.tones)look.tones=[];
  const ha=c.tile_theme==="native",bare=c.tile_theme==="transparent";
  const base=d.surface==="Home Assistant"?"native":d.surface==="Transparent"?"transparent":c.tile_theme;
  const live=base==="native"||base==="transparent",clear=base==="transparent";
  const nativeFrame=d.frame==="Home Assistant"||(!d.frame&&ha),none=d.frame==="None"||(!d.frame&&bare);
  const e=s.edges?.[mode]||{};
  if(nativeFrame||none){
    const width=e.width!=null?setting(e.width,0,0,8)+"px":none?"0px":"var(--wt-width)";
    v.outline=width+" solid "+safeHex(e.color,"var(--wt-border)");
    if(e.shadow==null&&!e.shade)v.shadow=none?"none":"var(--wt-elevation)";
    if(c.corner_radius==null)v.radius=none?"0px":"var(--wt-radius)";
    if(nativeFrame)v["wt-blur"]="var(--wt-filter)";
  }
  if(d.line&&v.outline)v.outline=v.outline.replace(" solid "," "+d.line.toLowerCase()+" ");
  if(d.blur!=null)v["wt-blur"]="blur("+d.blur+"px)";

  if(live||d.ink==="Home Assistant")look.warnings=[];
  for(const [j,k] of ["now","forecast"].entries()){
    const i=mode*2+j,b=s.background===4?s.custom?.[i]||{}:{},text=s.text?.[i]||{},p=k+"-";
    if(live){
      if(!b.main)v[p+"bg"]=clear?"transparent":"var(--wt-paper)";
      if(!b.footer)v[p+"foot"]=clear?"transparent":"var(--wt-layer)";
      if(b.divider==null)v[p+"divider"]=clear?"0 solid transparent":"1px solid var(--wt-divider)";
      if(!b.main&&!["light","dark"].includes(c.icon_contrast))look.tones[1-j]=mode?"night":"ink";
    }
    for(const [n,slot] of studioSlots.entries()){
      if(text.custom&&text[n])continue;
      if(d.ink==="Home Assistant"||(live&&!(n===5?b.footer:b.main)))
        v[p+slot]=[1,3].includes(n)?"var(--wt-quiet)":"var(--wt-text)";
    }
    if(live&&!b.main)v[p+"icon"]="var(--wt-icon)";
  }
  const fonts={"System":"system-ui,sans-serif",Serif:"Georgia,serif",Monospace:"monospace"};
  if(d.family==="Home Assistant"||(!d.family&&(ha||bare))){
    v["wt-font"]="var(--wt-body)";v["wt-title-font"]="var(--wt-heading)";
  }else if(d.family)v["wt-font"]=fonts[d.family];
  if(ha||bare){
    for(const [j,[key,slot,size,px]] of [
      ["heading","title","l",16],["stamp","stamp","xs",10],["temperature","main","4xl",32],
      ["secondary","subsize","m",14],["precip","amount","s",12],["wind","wind","s",12]
    ].entries()){
      if(c[key+"_size"]==null)v["wt-"+slot]="var(--ha-font-size-"+size+","+px+"px)";
      if(s.weights?.[j]==null&&!c[j===0?"heading_weight":j===2?"temperature_weight":"support_weight"])
        v[["title","stamp","main","sub","pop","foot"][j]+"-weight"]=[0,2].includes(j)?"var(--wt-bold)":"var(--wt-medium)";
    }
    if(!d.dot)v["wt-dot"]="var(--wt-text)";
  }
  if(c.tile_theme==="native"&&!d.leading)v["wt-leading"]="var(--ha-line-height-condensed,1.2)";
  if(d.align)v["wt-align"]=d.align.toLowerCase();
  if(d.order)v["wt-order"]=1;
  for(const [key,target,unit,factor] of [["padding","inset","px"],["footSpace","footpad","px"],["spacing","gap","px"],
    ["tracking","tracking","em",.01],["leading","leading","",.01],["thickness","thick","px"],["marker","size","px"],["alpha","alpha","",.01]])
    if(d[key]!=null)v["wt-"+target]=d[key]*(factor||1)+unit;
  if(d.inset!=null)v["wt-track"]=(100-2*d.inset)+"%";
  for(const k of ["high","low","start","end","dot"])if(d[k]&&(!["start","end"].includes(k)||d.paint==="Custom gradient"))v["wt-"+k]=d[k];
  return look;
}

