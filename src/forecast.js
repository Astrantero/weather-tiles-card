// Prefer a native daily series to any reconstructed day. Each converted date retains its own source, units and age.
const forecastTypes=[["daily",1],["hourly",2],["twice_daily",4]];
const skyOrder="exceptional hail lightning-rainy lightning snowy-rainy snowy pouring rainy fog windy-variant windy partlycloudy cloudy sunny clear-night".split(" ");
function periodDays(rows,type,zone){
  if(type==="daily")return rows;
  const cal=homeCalendar(zone),clock=new Intl.DateTimeFormat("en-GB",{timeZone:zone,hour:"2-digit",hourCycle:"h23"});
  const twice=type==="twice_daily",groups=new Map(),seen=new Set();
  for(const r of rows){
    const ms=instant(r?.datetime);
    if(ms===null||twice&&typeof r.is_daytime!=="boolean"||!usableRow(r))continue;
    const hour=Number(clock.format(ms)),day=twice?r.is_daytime:hour>=6&&hour<18;
    const token=ms+":"+day;
    if(seen.has(token))continue;
    seen.add(token);
    let date=cal.keyFor(ms);
    // An evening period belongs to the following morning, even across a DST change.
    if(twice&&!day&&hour>=12)date=new Date(Date.parse(date)+DAY_MS).toISOString().slice(0,10);
    if(!groups.has(date))groups.set(date,[]);
    groups.get(date).push({r,day,ms});
  }
  const out=[];
  for(const date of [...groups.keys()].sort()){
    const list=groups.get(date).sort((a,b)=>a.ms-b.ms);
    // Count distinct elapsed hours. A repeated local clock hour at DST fall-back is real.
    const validTemps=list.filter(({r})=>numeric(r.temperature)!==null);
    if(twice){
      if(!validTemps.some(x=>x.day)||!validTemps.some(x=>!x.day))continue;
    }else if(new Set(validTemps.map(x=>Math.floor(x.ms/3600000))).size<18)continue;
    const result={date};
    const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
    for(const [key,op] of Object.entries({temperature:"max",templow:"min",wind_speed:"avg",wind_gust_speed:"max",
        precipitation_probability:"max",precipitation:"sum",humidity:"avg",cloud_coverage:"avg",uv_index:"max",
        pressure:"avg",dew_point:"avg",apparent_temperature:"max",visibility:"avg"})){
      const a=[];
      for(const {r,day} of list){
        if(twice&&(key==="temperature"&&!day||key==="templow"&&day))continue;
        const v=numeric(key==="templow"?r.templow??r.temperature:r[key]);
        if(v===null||key==="precipitation_probability"&&(v<0||v>100)||key==="precipitation"&&v<0)continue;
        a.push(v);
      }
      if(a.length)result[key]=op==="max"?Math.max(...a):op==="min"?Math.min(...a):
        op==="sum"?+a.reduce((x,y)=>x+y,0).toFixed(6):+mean(a).toFixed(1);
    }
    let best=-1;
    for(const {r} of list){
      const speed=numeric(r.wind_speed);
      if(speed!==null&&speed>best&&compass(r.wind_bearing)){best=speed;result.wind_bearing=r.wind_bearing}
    }
    const valid=list.filter(x=>skyOrder.includes(x.r.condition));
    const daylight=valid.filter(x=>x.day);
    const basis=daylight.length?daylight:valid;
    const significant=skyOrder.slice(0,11).find(c=>valid.some(x=>x.r.condition===c));
    if(valid.length){
      const count=c=>basis.filter(x=>x.r.condition===c).length;
      result.condition=significant||skyOrder.reduce((a,b)=>count(b)>count(a)?b:a);
    }
    for(const k of ["temperature_unit","wind_speed_unit","pressure_unit","precipitation_unit","visibility_unit"]){
      const unit=list.find(x=>typeof x.r[k]==="string")?.r[k];
      if(unit)result[k]=unit;
    }
    if(usableRow(result))out.push(result);
  }
  return out;
}
function sensorPeriods(sensor,type){
  const a=sensor?.attributes;
  if(!a||sensor.state==="unavailable")return [];
  for(const key of [type,"forecast_"+type,type+"_forecast"]){
    if(Array.isArray(a[key])&&a[key].length)return a[key];
  }
  if(!Array.isArray(a.forecast))return [];
  const label=a.forecast_type||a.forecast_period;
  if(label)return label===type?a.forecast:[];
  const dates=new Set();
  let inferred="daily";
  for(const r of a.forecast){
    if(typeof r?.is_daytime==="boolean"){inferred="twice_daily";break}
    const date=String(r?.datetime||r?.date||"").slice(0,10);
    if(dates.has(date))inferred="hourly";
    dates.add(date);
  }
  return inferred===type?a.forecast:[];
}
class ForecastSession {
  constructor(onChange){
    this._feeds=new Map();
    this._queueRender=onChange;
  }
  close(){
    for(const feed of this._feeds.values())this.release(feed);
    this._feeds.clear();
    this.chosen=undefined;
    this.status="";
    this.extras=[];
  }
  release(feed){
    feed.closed=true;
    clearTimeout(feed.timer);
    if(feed.unsubscribe)Promise.resolve().then(feed.unsubscribe).catch(()=>{});
  }
  subscribe(key,id,type,connection){
    const feed={status:"status.loading"};
    this._feeds.set(key,feed);
    feed.timer=setTimeout(()=>{
      if(!feed.closed&&!feed.data){feed.status="status.failed";this._queueRender()}
    },4000);
    Promise.resolve().then(()=>{
      if(feed.closed)return;
      return connection.subscribeMessage(event=>{
        if(feed.closed)return;
        clearTimeout(feed.timer);
        const rows=Array.isArray(event?.forecast)?event.forecast:[];
        const received=feed.data&&equal(rows,feed.data.rows)?feed.data.received:Date.now();
        feed.data={rows,received,issued:event?.issued_at??event?.generated_at??received};
        feed.status="";
        this._queueRender();
      },{type:"weather/subscribe_forecast",entity_id:id,forecast_type:type});
    }).then(fn=>{
      if(feed.closed)return fn?.();
      feed.unsubscribe=fn;
    }).catch(()=>{
      if(feed.closed)return;
      clearTimeout(feed.timer);
      feed.retryAt=Date.now()+60000;
      feed.failedState=this.hass.states[id];
      feed.status="status.failed";
      this._queueRender();
    });
    return feed;
  }
  sync(hass,c,now){
    this.hass=hass;
    const connection=hass.connection;
    if(connection!==this.connection)this.close();
    this.connection=connection;
    if(!forecastDays(c))return this.close();
    const zone=hass.config?.time_zone||"UTC",cal=homeCalendar(zone);
    const today=cal.keyFor(now),end=Date.parse(today)+forecastDays(c)*DAY_MS;
    const keep=new Set();
    this.chosen=undefined;this.extras=[];this.status="";this.hasPeriods=false;
    const choose=(id,type,data,meta)=>{
      if(type!=="daily"&&data.rows.length)this.hasPeriods=true;
      const rows=periodDays(data.rows,type,zone);
      if(type==="daily")this.extras=this.extras.concat(rows.filter(r=>r&&typeof r==="object"));
      if(!rows.some(r=>{
        const date=cal.keyForValue(r?.datetime||r?.date,c.utc_midnight_is_date);
        return date&&date>=today&&Date.parse(date)<end&&usableRow(r);
      }))return false;
      const series={...data,rows,id,type,meta,temperatureUnit:meta.temperature_unit,windUnit:meta.wind_speed_unit};
      if(!this.chosen)this.chosen=series;
      else{
        const taken=new Set(this.chosen.rows.map(r=>r.date));
        const more=rows.filter(r=>!taken.has(r.date));
        if(more.length){
          const sources=new Map(more.map(r=>[r,series]));
          this.chosen={...this.chosen,sources,rows:[...this.chosen.rows,...more].sort((a,b)=>a.date.localeCompare(b.date))};
        }
      }
      return true;
    };
    for(const [type,bit] of forecastTypes){
      const sensor=hass.states[c.forecast_entity];
      const fromSensor=c.forecast_entity&&sensor&&choose(c.forecast_entity,type,{...sensorForecast(sensor),rows:sensorPeriods(sensor,type)},sensor.attributes||{});
      let pending=false;
      if(!fromSensor)for(const id of new Set([c.forecast_weather_entity,c.entity])){
        if(!id)continue;
        const state=hass.states[id],meta=state?.attributes||{},flags=meta.supported_features;
        const key=id+"/"+type;
        let feed=this._feeds.get(key);
        if(!state&&!feed){this.status=this.status||"status.missing";continue}
        if(typeof flags==="number"&&!(flags&bit)){if(!(flags&7))this.status=this.status||"status.unsupported";continue}
        if(!connection?.subscribeMessage)continue;
        if(feed?.retryAt&&(now>=feed.retryAt||state!==feed.failedState)){
          this.release(feed);feed=null;
        }
        keep.add(key);
        feed=feed||this.subscribe(key,id,type,connection);
        if(meta.temperature_unit)feed.temp=meta.temperature_unit;
        if(meta.wind_speed_unit)feed.wind=meta.wind_speed_unit;
        if(feed.data&&choose(id,type,feed.data,{...meta,temperature_unit:feed.temp,wind_speed_unit:feed.wind}))break;
        if(feed.status==="status.loading")pending=true;
        this.status=this.status||feed.status;
      }
      if(type==="daily"&&(this.chosen||pending))break;
      if(type==="hourly"&&pending&&!this.chosen)break;
      if(type==="hourly"&&this.chosen&&this.chosen.rows.filter(r=>r.date>=today&&Date.parse(r.date)<end).length>=forecastDays(c))break;
    }
    for(const [key,feed] of this._feeds)if(!keep.has(key)){this.release(feed);this._feeds.delete(key)}
    if(this.chosen)this.status="";
  }
}
