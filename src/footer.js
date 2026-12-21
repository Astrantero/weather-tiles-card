// The choice ID is independent of its translated or user-supplied label.
const customList=kind=>kind==="now"?"custom_sensors":"custom_forecasts";
function customItems(c,kind){
  const rows=c[customList(kind)];
  return Array.isArray(rows)?rows.filter(x=>/^sensor\.[a-z0-9_]+$/.test(x?.entity||"")):[];
}
const customId=item=>"sensor:"+item.entity;
const linkedId=item=>/^[a-z][a-z0-9_]{0,39}$/.test(item.link||"")?"custom:"+item.link:"";
const footerEnabled=(c,kind,key)=>!Array.isArray(c[kind+"_hidden"])||!c[kind+"_hidden"].includes(key);
function footerFor(c,kind){
  return typeof c[kind+"_footer"]==="string"?c[kind+"_footer"]:"wind";
}
function dateValue(sensor,key,format){
  if(!sensor||sensor.state==="unavailable"||!Array.isArray(sensor.attributes?.daily))return "";
  const matches=sensor.attributes.daily.filter(r=>r?.date===key);
  if(matches.length!==1||!textValue(matches[0].value))return "";
  const {value,unit}=matches[0],u=unit??sensor.attributes.unit_of_measurement;
  const n=numeric(value);
  return (n===null?String(value).slice(0,100):format.number(n,0,8))+(typeof u==="string"&&u?" "+u:"");
}
function customChoices(c,kind,states,date,fmt){
  const list=[];
  for(const item of customItems(c,kind)){
    if(item.enabled===false)continue;
    const sensor=states[item.entity],id=customId(item);
    const value=kind==="now"?sensorText(sensor,fmt):dateValue(sensor,date,fmt);
    if(!value)continue;
    const label=String(item.name||sensor.attributes?.friendly_name||item.entity).trim().slice(0,80);
    list.push({id,label,value,link:linkedId(item)});
  }
  return list;
}
function finishTile(tile,c,format){
  const kind=tile.current?"now":"forecast",t=format.t;
  const choices=[];
  if(tile.wind)choices.push({id:"wind",label:t("reading.wind"),value:tile.wind});
  if(tile.rain)choices.push({id:"rain_today",label:t("reading.rain_today"),value:tile.rain});
  if(tile.chance)choices.push({id:"precipitation_probability",label:t("reading.precipitation_probability"),value:tile.chance});
  if(tile.condition)choices.push({id:"condition",label:t("reading.condition"),value:tile.condition});
  for(const item of tile.choices)if(!choices.some(x=>x.id===item.id))choices.push(item);
  tile.choices=choices.filter(o=>footerEnabled(c,kind,o.id)).map(o=>{
    const label=nameFor(c,kind,o.id,o.label);
    const link=o.id.startsWith("sensor:")?o.link:o.id;
    const short=c[kind+"_labels"]?.[o.id]||({"wind":"","condition":"","humidity":"RH","rain_today":t("foot.rain"),"precipitation_probability":t("foot.chance")}[o.id]??label);
    return {id:o.id,link,label,value:o.value,text:[short,o.value].filter(Boolean).join(" ")};
  });
  tile.selected=footerFor(c,kind);
  tile.divider=c.range_position==="divider"||c.range_position==="wind";
}
function resolveFooters(tiles){
  for(const current of [true,false]){
    const group=tiles.filter(tile=>!!tile.current===current);
    if(!group.length)continue;
    const key=group[0].selected;
    const available=group.flatMap(t=>t.choices);
    const selected=key==="none"?null:available.find(o=>o.id===key)||available.find(o=>!["rain_today","precipitation_probability"].includes(o.id))||available[0];
    for(const tile of group){
      tile.selected=selected?.id||"none";
      const reading=tile.choices.find(x=>x.id===tile.selected);
      tile.footer=reading?.text||"";
      tile.footerTitle=reading?[reading.label,reading.value].join(" · "):"";
      tile.hasFooter=!!selected;
      if(tile.selected==="rain_today"||(!current&&tile.selected==="precipitation_probability"))tile.precip="";
    }
  }
}
function targetsFor(tiles,tile,choice){
  const mine=tile.current?"now":"forecast",other=tile.current?"forecast":"now";
  const patch={[mine+"_footer"]:choice.id};
  if(choice.link){
    for(const t of tiles){
      if(!!t.current===!!tile.current||!t.hasFooter)continue;
      const match=t.choices.find(o=>o.link===choice.link);
      if(match){patch[other+"_footer"]=match.id;break}
    }
  }
  return patch;
}

// A native modal enters the browser top layer even inside a clipped dashboard.
function openFooter(card,key){
  const tile=card._tiles?.find(t=>t.key===key);
  if(!tile?.choices.length||card._dialog?.open)return;
  const t=localizer(card._hass),doc=card.ownerDocument;
  const dialog=doc.createElement("dialog");
  dialog.className="wx-picker";dialog.setAttribute("aria-labelledby","wx-picker-title");
  const title=[tile.label,tile.stamp].filter(Boolean).join(" · ");
  dialog.innerHTML=`<div class="picker-top"><strong id="wx-picker-title">${html(title)}</strong><button type="button">${html(t("foot.close"))}</button></div><p>${html(t("foot.choose"))}</p>`;
  dialog.querySelector("button").onclick=()=>dialog.close();
  for(const option of tile.choices){
    const action=targetsFor(card._tiles,tile,option);
    const scope=Object.keys(action).length===2?"all":tile.current?"now":"forecast";
    const b=doc.createElement("button");b.type="button";b.className="wx-pick";
    b.setAttribute("aria-pressed",String(option.id===tile.selected));
    b.innerHTML=`<span>${html(option.label)}<small>${html(t("foot."+scope))}</small></span><b>${html(option.value)}</b>`;
    b.onclick=()=>{
      const current=card._tiles?.find(o=>o.key===key);
      const latest=current?.choices.find(o=>o.id===option.id);
      dialog.close();
      if(!latest)return;
      Object.assign(card._selection,targetsFor(card._tiles,current,latest));
      card._queueRender();
    };
    dialog.append(b);
  }
  dialog.onclick=e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  };
  dialog.onclose=()=>{
    dialog.remove();
    if(card._dialog===dialog)card._dialog=null;
    if(card.isConnected)card._tileCache.get(key)?.element.querySelector(".wx-wind")?.focus({preventScroll:true});
  };
  card._dialog=dialog;card.shadowRoot.append(dialog);dialog.showModal();
}

