const THEME_UI=WT_TOKENS+`
button:disabled{color:var(--wt-disabled);opacity:1}
.wt-library{border:1px solid var(--wt-divider);border-radius:var(--wt-radius);padding:12px;margin-bottom:10px}
.wt-library h3{margin:0}.wt-presets{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--wt-space);margin:8px 0}
.wt-presets button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;font-size:13px;min-width:0;overflow-wrap:anywhere;line-height:1.22}
.studio-panel .wt-presets button{padding:8px 2px;line-height:var(--ha-line-height-condensed,1.2)}
.studio-panel .wt-presets button span{font-size:12px}
@container(max-width:310px){.wt-presets{grid-template-columns:1fr}.studio-panel .wt-presets button{flex-direction:row;justify-content:flex-start;gap:12px;padding:6px 10px}.wt-presets button i{width:42px}}
@media(max-width:345px){.wt-presets{grid-template-columns:1fr}.studio-panel .wt-presets button{flex-direction:row;gap:12px}.wt-presets button i{width:42px}}
.wt-library h3{overflow-wrap:anywhere}
.studio-panel .wt-route{border-radius:0}
.studio-panel .studio-line button{min-width:34px}
.studio-panel .studio-line small{margin:0 6px}
.studio-panel .studio-line input[type=color]{margin-inline-end:4px}
.studio-panel .wt-actions{gap:6px}
.studio-panel select{width:100%}
.studio-panel .studio-mini button{color:inherit}
.wt-library details[open]{padding:0 8px 8px}
.wt-library button:hover:not([aria-pressed=true]),.studio-panel .wt-route:hover{background:var(--wt-layer)}
.wt-presets i{display:block;width:90%;height:16px;border-radius:5px;border:1px solid var(--wt-divider)}
.wt-actions{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}
.wt-actions button{flex:auto}.wt-library input[type=text]{box-sizing:border-box;width:100%;min-height:40px}
.wt-library [role=alert]{color:var(--error-color,#b22222)}
.wt-library [hidden],.studio-panel [hidden]{display:none!important}
.wt-library details{margin-top:6px;padding:0}.wt-library summary{min-height:38px;cursor:pointer}
.studio-panel button{transition:border-color var(--wt-duration);min-height:40px;overflow-wrap:anywhere}
.studio-panel button:focus-visible,.studio-panel summary:focus-visible{outline:2px solid var(--primary-color,#0085ca);outline-offset:2px}
.studio-panel .wt-route{display:flex;justify-content:space-between;width:100%;background:transparent;border:0;border-top:1px solid var(--wt-divider);padding:12px 4px;text-align:start;align-items:center}
.wt-route small{margin:2px 0;font-weight:400}.wt-route span{min-width:0}
.studio-panel .studio-line{flex-wrap:wrap}.studio-line>span{min-width:84px}.studio-line input[type=range]{max-width:42%}
.wt-library .wx-option{flex-wrap:wrap}.wt-library select,.studio-panel select{max-width:100%;min-width:0}
@media(prefers-reduced-motion:reduce){.studio-panel button{transition:none}}
`;
function sameVisual(a,b){
  const sort=x=>Array.isArray(x)?x.map(sort):validMap(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,sort(x[k])])):x;
  return equal(sort(visualSnapshot(a)),sort(visualSnapshot(b)));
}
function themeManager(ed,container){
  const lib=new TileLibrary(ed._hass?.user?.id),node=studioNode,btn=studioButton;
  const box=node(container,"div",null,"wt-library");
  const current=lib.items.find(x=>x.id===ed.config.theme_id);
  const base=ed.config.tile_theme,standard=hasOwn(TILE_BASES,base)&&!ed.config.theme_id;
  const original=current?.style||(standard?tileBase(base):null);
  const label=current?.name||(standard?TILE_BASES[base]:ed.config.theme_id?"Card copy":"Existing appearance");
  const dirty=()=>!original||!sameVisual(ed.config,original);
  const title=node(box,"h3");title.id="theme-state";title.setAttribute("aria-live","polite");
  const grid=node(box,"div",null,"wt-presets");
  const message=node(box,"small");message.setAttribute("role","alert");
  const promptBox=node(box,"div");promptBox.id="theme-task";promptBox.setAttribute("aria-live","polite");
  const act=(p,text,id,fn)=>{
    const b=btn(p,text,()=>{message.textContent="";try{fn()}catch(e){message.textContent=e.message}});
    b.id="theme-"+id;return b;
  };
  const actions=p=>node(p,"div",null,"wt-actions");
  function apply(item){
    ed.studioPage="";
    const next=applyVisual(ed.config,item.style,item.id,item.revision);
    if(equal(next,ed.config))ed.render();else ed.change(next,"","",true);
  }
  function ask(text,confirm,run,initial){
    promptBox.innerHTML="";node(promptBox,"strong",text);
    let input;
    if(initial!==undefined){
      input=node(promptBox,"input");input.type="text";input.id="theme-name";input.value=initial;
      input.maxLength=56;input.setAttribute("aria-label","Theme name");
    }
    const row=actions(promptBox);
    const go=act(row,confirm,"confirm",()=>run(input?.value));
    const cancel=act(row,"Cancel","cancel",()=>ed.render());
    promptBox.onkeydown=e=>{
      if(e.key==="Escape"){e.stopPropagation();cancel.click()}
      if(e.key==="Enter"&&e.target===input){e.preventDefault();go.click()}
    };
    (input||go).focus?.();
  }
  function saveAs(after,duplicate=false){
    ask(duplicate?"Duplicate this appearance":"Save this appearance in this browser","Save theme",name=>{
      const saved=lib.save(name,visualSnapshot(ed.config));apply(after||saved);
    },duplicate?label.slice(0,48)+" copy":"");
  }
  function choose(item){
    if(!dirty()||sameVisual(ed.config,item.style))return apply(item);
    ask("Keep your current appearance before switching?","Discard and switch",()=>apply(item));
    act(promptBox,"Save as new, then switch","keep",()=>saveAs(item));
  }
  const paints={signature:"linear-gradient(115deg,#0085ca 45%,#071a40 46%)",native:"linear-gradient(115deg,var(--wt-paper) 45%,var(--wt-layer) 46%)",transparent:"repeating-linear-gradient(135deg,transparent 0 5px,var(--wt-divider) 5px 7px)"};
  for(const [key,name] of Object.entries(TILE_BASES)){
    const b=act(grid,"",key,()=>choose({style:tileBase(key)}));
    b.setAttribute("aria-pressed",String(!!standard&&base===key));
    node(b,"i").style.background=paints[key];node(b,"span",name);
  }
  if(lib.items.length){
    ed.dropdown(box,"saved-themes","Saved themes",[["","Select a saved theme"],...lib.items.map(x=>[x.id,x.name])],current?.id||"",id=>{
      const item=lib.items.find(x=>x.id===id);
      ed.$("saved-themes").value=current?.id||"";
      if(item)choose(item);
    });
  }
  const help=node(box,"small");
  const row=actions(box);
  act(row,"Save as new theme","new",()=>saveAs());
  const restore=original&&act(row,current?"Restore saved":"Restore original","restore",()=>apply({style:original,id:current?.id,revision:current?.revision}));
  const save=current&&act(row,"Update saved theme","update",()=>ask("Replace “"+label+"” in this browser? Other cards keep their copies.","Overwrite",()=>apply(lib.save(label,visualSnapshot(ed.config),current.id,current.revision))));
  ed.updateThemeStatus=()=>{
    const modified=dirty();
    title.textContent=label+(modified&&original?" · Modified":"");
    if(restore)restore.hidden=!modified;
    if(save)save.hidden=!modified;
    help.textContent=modified?"Dashboard Save keeps this copy on the card. Save a theme to reuse it.":current?"This card has its own copy of the saved theme.":base==="native"?"Uses live dashboard colors, fonts and borders.":base==="transparent"?"Dashboard text and icons on a clear surface.":"Astrantero blues with a separate dark palette.";
  };
  ed.updateThemeStatus();
  const more=node(box,"details");node(more,"summary","Manage & transfer");
  node(more,"small","Saved themes stay in this browser for this user. Export a backup to move them.");
  const tools=actions(more);
  if(current){
    act(tools,"Rename","rename",()=>ask("Rename the saved copy","Rename",name=>{
      lib.save(name,current.style,current.id,current.revision);ed.render();
    },label));
    act(tools,"Duplicate","duplicate",()=>saveAs(null,true));
    act(tools,"Delete","delete",()=>ask("Delete “"+label+"” from this browser? All cards keep their appearance.","Delete theme",()=>{lib.remove(current.id);ed.render()}));
  }
  const download=list=>{
    const url=URL.createObjectURL(new Blob([themeFile(list)],{type:"application/json"}));
    const a=document.createElement("a");a.href=url;a.download="weather-tiles-themes.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
  };
  act(tools,"Export current","export",()=>download([{name:label,style:visualSnapshot(ed.config)}]));
  if(lib.items.length)act(tools,"Back up all","backup",()=>download(lib.items));
  const file=node(more,"input");file.type="file";file.accept=".json,application/json";file.hidden=true;file.id="theme-file";
  file.onchange=async()=>{
    try{
      const f=file.files[0];if(!f)return;
      if(f.size>1048576)throw Error("Choose a file under 1 MB.");
      lib.import(await f.text());ed.render();ed.$("message").textContent="Imported. Choose a saved theme.";
    }catch{message.textContent="Could not import. Check storage and use a valid Weather Tiles v1 JSON file."}
    file.value="";
  };
  act(tools,"Import JSON","import",()=>file.click());
  if(lib.temporary)node(box,"small","Browser storage unavailable or damaged. Themes last only for this page. Export before closing.");
}
function designControls(ed,box,section){
  let extremes;
  for(const [key,[group,title,value,min,max]] of Object.entries(DESIGN_FIELDS)){
    if(group!==section)continue;
    if(key==="order"&&ed.config.icon_style==="classic"&&!fieldsFor(ed.config,"now").has("icon")&&!fieldsFor(ed.config,"forecast").has("icon"))continue;
    const d=ed.config.design||{};
    if(["start","end"].includes(key)&&d.paint!=="Custom gradient")continue;
    if(key==="speed"&&(ed.config.icon_style!=="dimensional"||ed.config.icon_motion==="static"))continue;
    const change=(x,live)=>{
      const design={...ed.config.design};
      if(x==null||x===(Array.isArray(value)?value[0]:typeof value==="number"?value:null))delete design[key];else design[key]=x;
      ed.change({design:Object.keys(design).length?design:null},live?"design."+key:"");
    };
    if(Array.isArray(value)){
      ed.dropdown(box,"design-"+key,title,value.map(x=>[x,x]),d[key]||value[0],x=>change(x));
    }else if(typeof value==="number")studioNumber(box,title,d[key]??value,min,max,change);
    else{
      if(["high","low"].includes(key)&&!extremes){
        extremes=studioNode(box,"details");
        studioNode(extremes,"summary","High and low overrides");
        const selected=!!(d.high||d.low);
        extremes.open=ed.extremesOpen??selected;
        extremes.ontoggle=()=>{if(extremes.isConnected)ed.extremesOpen=extremes.open};
        studioNode(extremes,"small","Use one pair of colors for observed and forecast extremes across both modes.");
      }
      const row=studioNode(extremes||box,"div");
      let fallback=value;
      if(["high","low","dot"].includes(key)){
        const i=ed.targetTile||0,k=i%2?"forecast":"now";
        const v=themeLook(ed.config,ed._hass,ed,ed.t,i>>1).vars;
        fallback=editorHex(ed,key==="dot"?v["wt-dot"]||"#ffffff":v[k+(key==="high"?"-primary":"-secondary")],value);
      }
      studioColor(row,title,d[key]||fallback,change);
      const reset=studioButton(row.lastElementChild,"↺",()=>change(null));
      reset.setAttribute("aria-label","Reset "+title);reset.title="Use theme color";
    }
  }
}
// Read a swatch only inside the editor. No resolved HA value enters the saved definition.
function editorHex(ed,value,fallback){
  if(isHex(value))return value;
  if(!value||typeof getComputedStyle!=="function")return fallback;
  const probe=studioNode(ed.shadowRoot,"span");
  probe.style.color=value;probe.hidden=true;
  const rgb=getComputedStyle(probe).color.match(/\d+/g);probe.remove();
  return rgb?.length>=3?hex(rgb.slice(0,3).map(Number)):fallback;
}
