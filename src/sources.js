// Capability checks use the actual payload for this entity or forecast day.
const weatherNames={high:"temperature",low:"templow",icon:"condition",wind_gust:"wind_gust_speed",forecast_time:"datetime"};
const observedOnly=["observed_high","observed_low"];
const precipitationSkies=new Set(["hail","lightning","lightning-rainy","pouring","rainy","snowy","snowy-rainy"]);
const sourceField=k=>k.startsWith("attr:")?k.slice(5):weatherNames[k]||k;
const sensorKey=k=>k==="icon"?"condition":k;
function watchedIds(c){
  return [...WATCHED.map(k=>c?.[k]),...["now","forecast"].flatMap(kind=>customItems(c||{},kind).map(x=>x.entity)),
    ...Object.values(c?.forecast_sensors||{}).flatMap(m=>Object.values(m||{})),
    ...Object.values(c?.attribute_sensors||{})].filter(Boolean);
}
function canSupply(kind,k,obj){
  if(!obj||observedOnly.includes(k))return false;
  if(kind==="now" && ["icon","condition"].includes(k))return hasOwn(obj,"state")&&textValue(obj.state);
  const a=kind==="now"?obj.attributes:obj;
  return !!a && hasOwn(a,sourceField(k)) && textValue(a[sourceField(k)]);
}
const nameFor=(c,kind,key,base)=>String(c[kind+"_labels"]?.[key]||base).trim().slice(0,80);
const choice=(label,value,id)=>({label,value:String(value),id});
function sensorText(sensor,format){
  if(!available(sensor)||!textValue(sensor.state))return "";
  const raw=sensor.state,unit=sensor.attributes?.unit_of_measurement||"";
  const n=numeric(raw);
  return (n===null?String(raw).slice(0,100):format.number(n,0,8))+(unit?" "+unit:"");
}
function dailyData(row,c,index,states,units,meta){
  const data={...row},sources={};
  for(const [key,id] of Object.entries(c.forecast_sensors?.[index]||{})){
    if(!id||!([...FUTURE_DETAILS,"condition","high","low","precipitation_probability",...WINDS.slice(1)].includes(key)||key.startsWith("attr:")&&extraKey(key.slice(5))))continue;
    const k=sourceField(key),sensor=states[id],u=sensor?.attributes?.unit_of_measurement;
    let v=available(sensor)?sensor.state:null;
    if(v!=null){
      if(["temperature","templow","apparent_temperature","dew_point"].includes(k)){
        v=convertTemperature(numeric(v),u||data.temperature_unit||meta.temperature_unit||units.temperature,units.temperature);
        data[k+"_override_unit"]=units.temperature;
      }else if(k==="condition")v=hasOwn(ICONS,v)||v==="exceptional"?v:null;
      else if(k==="wind_bearing")v=compass(v)||null;
      else if(k==="wind_gust_speed"||k==="wind_speed"){
        v=windValue(numeric(v),u||data.wind_speed_unit||meta.wind_speed_unit||units.wind,units.wind);
      }else if(k==="is_daytime")v=["true","on","1"].includes(v)?true:["false","off","0"].includes(v)?false:null;
      else if(k==="datetime")v=instant(v)?v:null;
      else if(k==="precipitation")v=numeric(v)!==null&&numeric(v)>=0&&(!u||RAIN_TO_IN.has(unitKey(u)))?numeric(v):null;
      else if(!key.startsWith("attr:"))v=asDetail(k,v,u);
    }
    const ok=v!==null&&v!==undefined&&v!=="";
    sources[key]={id,ok};
    if(ok){
      data[k]=v;
      if(["apparent_temperature","dew_point"].includes(k))data[k+"_unit"]=units.temperature;
      else if(k==="wind_gust_speed"||k==="wind_speed")data[k+"_override_unit"]=isBft(u)?"Bft":units.wind;
      else if(u&&!["temperature","templow","wind_bearing","condition","datetime"].includes(k))data[k+"_unit"]=u;
    }else{
      delete data[k+"_override_unit"];
      if(c.forecast_fallback?.[key]===false){
        for(const alias of [k,...({temperature:["high","temperature_high"],templow:["low","temperature_low"],wind_speed:["wind"],wind_gust_speed:["wind_gust"],wind_bearing:["wind_direction"],precipitation_probability:["precip_probability","pop"]}[k]||[])])delete data[alias];
      }
    }
  }
  return {data,sources};
}
// Keep sustained speed and gust on the same linear scale across displayed days.
function windInterval(row,src,target){
  const a=row.wind_speed_override_unit||row.wind_speed_unit||src;
  const b=row.wind_gust_speed_override_unit||row.wind_gust_speed_unit||row.wind_speed_unit||src;
  if(isBft(a)||isBft(b))return null;
  const speed=windValue(firstNumber(row.wind_speed,row.wind),a,target);
  const gust=windValue(firstNumber(row.wind_gust_speed,row.wind_gust),b,target);
  return speed!==null&&speed>=0&&gust!==null&&gust>speed?{speed,gust}:null;
}
