// Per-viewer localization. No shared mutable language, network calls or storage.
function languageFor(hass) {
  const raw=hass?.locale?.language || hass?.language || "en";
  try { return Intl.getCanonicalLocales(String(raw).replace(/_/g,"-"))[0] || "en"; }
  catch { return "en"; }
}
const knows = key => hasOwn(MESSAGES.en,key);
function localizer(hass, catalogs=MESSAGES) {
  const lang=languageFor(hass);
  const codes=lang.split("-");
  const lookup=[];
  while(codes.length){
    const code=codes.join("-");
    if(code!=="en" && hasOwn(catalogs,code))lookup.push(catalogs[code]);
    codes.pop();
  }
  const fallback=catalogs.en || MESSAGES.en;
  const translated=k=>lookup.find(c=>hasOwn(c,k)&&c[k]?.trim())?.[k];
  const value=k=>translated(k) || (hasOwn(fallback,k)?fallback[k]:undefined);
  function interpolate(message,params){
    return message.replace(/\{(\w+)\}/g,(tag,key)=>hasOwn(params,key)?String(params[key]):tag);
  }
  function t(key,params={}){
    return interpolate(value(key) || key,params);
  }
  // Frontend vocabulary can differ between releases. Ignore missing or echoed keys.
  function native(keys){
    if(typeof hass?.localize!=="function")return "";
    for(const id of keys){
      try {
        const v=hass.localize(id);
        if(typeof v==="string"&&v.trim()&&v!==id&&!v.includes("{"))return v.trim();
      }catch { /* A missing translation should never suppress a reading. */ }
    }
    return "";
  }
  t.count=(key,count)=>{
    const category=new Intl.PluralRules(lang).select(count);
    const msg=translated(key+"."+category)||translated(key+".other")||
      fallback[key+(count===1?".one":".other")];
    return interpolate(msg,{count});
  };
  t.header=key=>{
    const id="tile."+key;
    const text=translated(id)||native(["ui.common."+key,"ui.components.date-picker."+key,"ui.components.time-picker."+key,"ui.panel.lovelace.cards.weather_forecast."+key])||t(id);
    return text.toLocaleUpperCase(lang);
  };
  t.condition=(raw,entity)=>{
    if(!raw)return "";
    const state=skyState(raw),key="condition."+state;
    if(translated(key))return translated(key);
    if(entity?.entity_id?.startsWith("weather.") && typeof hass?.formatEntityState==="function"){
      try{
        const label=hass.formatEntityState(entity,state);
        if(typeof label==="string"&&label.trim()&&label!==state&&
          (entity.state===state||label!==hass.formatEntityState(entity)))return label;
      }catch { /* Sensor-only setups also work without a weather formatter. */ }
    }
    return native(["component.weather.entity_component._.state."+state,
      "state.weather."+state])||t(key);
  };
  t.wind=wind=>{
    if(!wind)return "";
    if(wind==="@calm")return translated("wind.calm")||native(["ui.card.weather.calm"])||t("wind.calm");
    return wind.replace(/^([A-Z]{1,3})(?= |$)/,code=>{
      if(!knows("wind."+code))return code;
      return translated("wind."+code)||native(["ui.card.weather.wind_bearing."+code.toLowerCase()])||t("wind."+code);
    }).replace(/G(?=\d)/g,()=>t("wind.gust"));
  };
  t.language=lang;
  return t;
}
const english=localizer();

