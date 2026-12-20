function weatherLabel(v){
  return textValue(v) ? String(v).replace(/[_-]/g," ").replace(/^partlycloudy$/,"partly cloudy").replace(/^./,x=>x.toUpperCase()) : "";
}
function detailsFor(c,kind,data,units,tempUnit,meta={},format) {
  const selected=fieldsFor(c,kind);
  const result=[];
  for(const key of [...detailKeys(kind),...Array.from(selected).filter(k=>k.startsWith("attr:"))]) {
    if(!selected.has(key))continue;
    const custom=key.startsWith("attr:"), id=custom?key.slice(5):key;
    if(custom && !extraKey(id))continue;
    if(id==="forecast_time"){
      const stamp=instant(data.datetime);
      if(stamp!==null && format)result.push([format.t("short.forecast_time"),format.time(stamp)]);
      continue;
    }
    if(id==="is_daytime"){
      if(typeof data.is_daytime==="boolean")result.push([format.t("short.is_daytime"),format.t(data.is_daytime?"tile.day":"tile.night")]);
      continue;
    }
    if(!hasOwn(data,id)||!textValue(data[id]))continue;
    const raw=data[id],value=numeric(raw);
    if(!custom && value===null)continue;
    let display=String(raw).trim();
    if(id==="apparent_temperature"||id==="dew_point"){
      const converted=convertTemperature(value,data[id+"_unit"]||tempUnit,units.temperature);
      if(converted===null)continue;
      display=degrees(converted,format);
    } else if(percentages.includes(id)){
      if(value<0||value>100)continue;
      display=format.number(Math.round(value))+"%";
    } else if(id==="precipitation"){
      const amount=convertDistance(value,data.precipitation_unit||meta.precipitation_unit||units.rain,units.rain,RAIN_TO_IN);
      if(amount===null)continue;
      display=units.rain==="in"?format.number(amount,2,2)+"″":format.number(amount,1,1)+" mm";
    } else {
      const unit=data[id+"_unit"]??meta[id+"_unit"];
      if(id==="visibility"||id==="pressure"){
        display=detailWithUnit(id,value,typeof unit==="string"?unit:"",units,format);
      }else{
        if(value!==null&&(!custom||typeof raw==="number"))display=format.number(value,0,12);
        if(typeof unit==="string"&&unit)display+=" "+unit;
      }
    }
    result.push([custom?weatherLabel(id):format.t((knows("short."+id)?"short.":"reading.")+id),display.slice(0,128)]);
  }
  return result;
}
function visibleWind(raw,fields,src,target){
  if(!fields.has("wind"))return "";
  return windLabel({
    wind_speed_unit:raw.wind_speed_unit,wind_gust_speed_unit:raw.wind_gust_speed_unit,
    wind_speed:fields.has("wind_speed")?firstNumber(raw.wind_speed,raw.wind):null,
    wind_gust_speed:fields.has("wind_gust")?firstNumber(raw.wind_gust_speed,raw.wind_gust):null,
    wind_bearing:fields.has("wind_bearing")?compass(raw.wind_bearing)||compass(raw.wind_direction):null,
  },src,target);
}
function skyFields(fields,config,format,entity,value){
  const skyLabel=value&&(fields.has("icon")||fields.has("condition"))?format.t.condition(value,entity):"";
  const condition=fields.has("condition")?skyLabel:"";
  if(!fields.has("icon")||!value)return {condition,icon:""};
  const key=skyState(value);
  if(config.icon_style==="dimensional")return {condition,icon:"svg",sky:key,skyLabel};
  return {condition,icon:skyIcon(value),skyLabel};
}

const CURRENT_KEYS = [...overrideKeys, "entity", "temperature_entity", "condition_entity", "wind_speed_entity",
  "wind_gust_entity", "wind_bearing_entity", "observed_high_entity", "observed_low_entity", "rain_today_entity"];
const forecastDays = config => setting(config.forecast_days, 7, config.show_current === false ? 1 : 0, 14);
const FORECAST_KEYS = ["forecast_entity", "forecast_weather_entity", "entity"];
const WATCHED = [...CURRENT_KEYS, "observation_time_entity", "forecast_entity",
  "forecast_weather_entity"];
const configured = (config) => config && WATCHED.some((key) => config[key]);

// Never infer attribute availability from the weather condition string.
function observations(state, config, units, today, calendar, now, format) {
  const weather = state[config.entity];
  const a = weather?.attributes || {};
  const weatherTime = firstValidStamp(now, [a.observation_time, a.observation_timestamp,
    a.observed_at, a.obs_time, weather?.last_updated]);
  const explicit = firstValidStamp(now, [state[config.observation_time_entity]?.state]);
  const deadline = (stamp) => staleAt(stamp, config.now_stale_minutes, 60, 180);
  const readings = {}, sources = {};
  function choose(key, raw, unit, convert, daily = false) {
    const sensor = state[config[key + "_entity"]];
    const attrs = sensor?.attributes || {};
    const sensorTime = firstValidStamp(now, [attrs.observation_time, attrs.observed_at, sensor?.last_updated]);
    const primary = (daily ? dayHelper(sensor, today, calendar) : available(sensor))
      ? convert(sensor.state, attrs.unit_of_measurement || unit) : null;
    const weatherDay = daily && [a.measurement_date, a.date, weatherTime].map((v) => calendar.keyForValue(v)).find(Boolean);
    const fallback = daily && weatherDay !== today ? null : convert(raw, unit);
    // Daily extremes are valid for the home day even if unchanged for hours.
    const preferWeather = !daily && sensorTime !== null && weatherTime !== null &&
      deadline(sensorTime) <= now && deadline(weatherTime) > now;
    const useSensor = primary !== null && (fallback === null || !preferWeather);
    const value = useSensor ? primary : fallback;
    const selected=config[key+"_entity"];
    const reason=!selected||useSensor ? "" : !sensor ? format.t("reason.missing") :
      !available(sensor) ? format.t(sensor.state==="unknown"?"reason.unknown":"reason.unavailable") :
      daily && !dayHelper(sensor,today,calendar) ? format.t("reason.day") :
      primary===null ? format.t("reason.invalid") : format.t("reason.stale");
    sources[key]={value,source:value===null?"":useSensor?selected:config.entity,
      sensor:useSensor,reason:reason?selected+" · "+reason:"",time:useSensor?sensorTime:weatherTime};
    if(key==="wind_speed"||key==="wind_gust"){
      sources[key].unit=isBft(useSensor?attrs.unit_of_measurement||unit:unit)?"Bft":units.wind;
    }
    if (value !== null && !daily) {
      const time = useSensor ? sensorTime : weatherTime;
      readings[key] = { source: useSensor ? config[key + "_entity"] : config.entity, time, expires: deadline(time) };
    }
    return value;
  }
  const temp = (v, u) => convertTemperature(numeric(v), u, units.temperature);
  const speed = (v, u) => windValue(numeric(v),u,units.wind);
  const tempUnit = a.temperature_unit || units.temperature;
  const windUnit = a.wind_speed_unit || units.wind;
  const high = choose("temperature", a.temperature, tempUnit, temp);
  const observedHigh = choose("observed_high", firstNumber(a.observed_high, a.temperature_high_today), tempUnit, temp, true);
  const observedLow = choose("observed_low", firstNumber(a.observed_low, a.temperature_low_today), tempUnit, temp, true);
  const rain = choose("rain_today", firstNumber(a.rain_today, a.precipitation_today), a.precipitation_unit || units.rain,
    (v, u) => convertDistance(numeric(v), u, units.rain, RAIN_TO_IN), true);
  const condition = choose("condition", weather?.state, null, (v) => {
    const name = String(v ?? "").trim().toLowerCase();
    return hasOwn(ICONS, name) || name === "exceptional" ? name : null;
  });
  const windValues = {
    wind_speed: choose("wind_speed", firstNumber(a.wind_speed, a.wind), windUnit, speed),
    wind_gust_speed: choose("wind_gust", firstNumber(a.wind_gust_speed, a.wind_gust), a.wind_gust_speed_unit || windUnit, speed),
    wind_bearing: choose("wind_bearing", compass(a.wind_bearing) || compass(a.wind_direction), "°",
      (v, u) => ["°", "deg", "degrees", "degree", "°true"].includes(unitKey(u)) ? compass(v) || null : null),
  };
  const shown=fieldsFor(config,"now");
  windValues.wind_speed_unit=sources.wind_speed.unit;
  windValues.wind_gust_speed_unit=sources.wind_gust.unit;
  const wind=format.t.wind(visibleWind(windValues,shown,units.wind,units.wind));
  // Merge each detail independently. Never convert a sensor in the provider's
  // unit after it has already been converted to the dashboard unit.
  const merged={...a};
  for(const id of NOW_DETAILS){
    const sensor=state[config[id+"_entity"]];
    const degreesField=id==="apparent_temperature"||id==="dew_point";
    const amount=id==="precipitation";
    const unit=a[id+"_unit"]||(degreesField?tempUnit:amount?units.rain:"");
    const convert=degreesField?temp:amount?
      (v,u)=>convertDistance(numeric(v),u,units.rain,RAIN_TO_IN):(v,u)=>asDetail(id,v,u);
    const value=choose(id,a[id],unit,convert);
    merged[id]=value;
    merged[id+"_unit"]=degreesField?units.temperature:amount?units.rain:
      sources[id].sensor?sensor.attributes?.unit_of_measurement||unit:unit;
    if(value!==null){
      const single=detailsFor({now_elements:[id]},"now",merged,units,units.temperature,{},format)[0];
      sources[id].display=single?.[1];
    }
  }
  const details=detailsFor(config,"now",merged,units,tempUnit,{},format);
  const extras=detailsFor({now_elements:[...shown].filter(k=>k.startsWith("attr:"))},"now",a,units,tempUnit,{},format);
  if(extras.length)readings.details={source:config.entity,time:weatherTime,expires:deadline(weatherTime)};
  const values = Object.entries(readings).filter(([k])=>k==="details"||k==="condition"&&shown.has("icon")||
    shown.has(k)&&(!WINDS.includes(k)||shown.has("wind"))).map(([,r])=>r);
  const time = explicit ?? (shown.has("temperature")?readings.temperature?.time:null) ??
    (Math.max(0, ...values.map((r) => r.time || 0)) || readings.temperature?.time || null);
  const deadlines = [deadline(explicit), ...values.map((r) => r.expires)];
  sources.observation_time={value:time||null,source:explicit!==null?config.observation_time_entity:
      (readings.temperature?.time===time?readings.temperature.source:values.find(r=>r.time===time)?.source)||"",sensor:explicit!==null,
      reason:config.observation_time_entity&&explicit===null?format.t("reason.timestamp"):""};
  return { high, observedHigh, observedLow, rain, condition, wind, readings, sources, details, extras, time: time || null,
    stale: deadlines.some((d) => d <= now), expires: Math.min(Infinity, ...deadlines.filter((d) => d > now)) };
}

function usableRow(row,config={}) {
  return row && ([...fieldsFor(config,"forecast")].some(k=>
    FUTURE_DETAILS.includes(k)&&numeric(row[k])!==null ||
    k==="is_daytime"&&typeof row.is_daytime==="boolean" ||
    k==="forecast_time"&&instant(row.datetime)!==null ||
    k.startsWith("attr:")&&extraKey(k.slice(5))&&textValue(row[k.slice(5)])) || hasOwn(ICONS, row.condition) || row.condition === "exceptional" ||
    firstNumber(row.temperature, row.high, row.temperature_high, row.templow, row.low, row.temperature_low,
      row.wind_speed, row.wind, row.wind_gust_speed, row.wind_gust) !== null ||
    !!(compass(row.wind_bearing) || compass(row.wind_direction)) ||
    [row.precipitation_probability, row.precip_probability, row.pop].some((v) => {
      const n = numeric(v);
      return n !== null && n >= 0 && n <= 100;
    }));
}

export function weatherTiles(hass, config, forecast, now = Date.now()) {
  const state = hass.states;
  const weather = state[config.entity];
  const attrs = weather?.attributes || {};
  const zone = hass.config?.time_zone || "UTC";
  const calendar = homeCalendar(zone);
  const today = calendar.keyFor(now);
  const base = Date.parse(today + "T00:00:00Z");
  const preferred = hass.config?.unit_system || {};
  const units = {
    temperature: temperatureUnit(preferred.temperature || attrs.temperature_unit) || "°C",
    wind: WIND_TO_MPH.has(unitKey(preferred.wind_speed)) ? preferred.wind_speed :
      preferred.length === "mi" ? "mph" : preferred.length === "km" ? "km/h" :
      WIND_TO_MPH.has(unitKey(attrs.wind_speed_unit)) ? attrs.wind_speed_unit : "km/h",
    rain: rainUnit(preferred,attrs),
    pressure:preferred.pressure,
    visibility:preferred.length,
  };
  if (!configured(config)) return { tiles: [], temperatureUnit: units.temperature, hasForecast: false };
  const format = presentation(hass, zone);
  const steps = forecastDays(config);
  const map = new Map();
  for (const row of forecast?.rows || []) {
    const date = calendar.keyForValue(row?.datetime || row?.date, config.utc_midnight_is_date);
    if (date && usableRow(row,config) && !map.has(date)) map.set(date, row);
  }
  const current = observations(state, config, units, today, calendar, now, format);
  const { observedHigh, observedLow, time, rain, condition, wind, high, readings, expires: nextChange } = current;
  const temperature = (value, from) => convertTemperature(value, from || units.temperature, units.temperature);
  const tiles = [];
  const todayFields=fieldsFor(config,"now"), futureFields=fieldsFor(config,"forecast");
  if (config.show_current !== false) {
    const clock = time === null || config.show_time === false ? "" : format.time(time);
    let precip = "";
    if (rain !== null && units.rain === "in" && rain >= 0.01) precip = format.number(rain,2,2) + "″";
    if (rain !== null && units.rain === "mm" && rain >= 0.254) precip = format.number(rain,1,1) + " mm";
    tiles.push({
      key: "now", label: format.t.header("now"), stamp: clock, ...skyFields(todayFields,config,format,weather,condition || (config.condition_entity||config.entity ?
        (weather?.state==="unavailable"||state[config.condition_entity]?.state==="unavailable"||
          !weather&&!state[config.condition_entity]?"unavailable":"unknown"):null)),details:current.details,
      high:todayFields.has("temperature")?high:null,low:todayFields.has("observed_low")?observedLow:null,
      observedHigh:todayFields.has("observed_high")?observedHigh:null,
      precip:todayFields.has("rain_today")?precip:"",wind,readings,current:true,
      stale: current.stale, expires: nextChange,
      path: config.now_path,
    });
  }

  const issued = firstValidStamp(now, [forecast?.issued]);
  const expires = staleAt(issued, config.forecast_stale_minutes, 360, 1440);
  const useHigh = config.adjust_high !== false && observedHigh !== null;
  const useLow = config.adjust_low !== false && observedLow !== null;
  for (let i = 0; i < steps; i++) {
    const date = new Date(base + i * DAY_MS);
    const key = date.toISOString().slice(0, 10);
    const row = map.get(key);
    if (!row && (i > 0 || !FORECAST_KEYS.some((k) => config[k]) || (!useHigh && !useLow))) continue;
    const data = row || {};
    const source = data.temperature_unit || forecast?.temperatureUnit || forecast?.meta?.temperature_unit || attrs.temperature_unit;
    let high = temperature(firstNumber(data.temperature, data.high, data.temperature_high), source);
    if (i === 0 && useHigh && (high === null || observedHigh > high)) high = observedHigh;
    let low = temperature(firstNumber(data.templow, data.low, data.temperature_low), source);
    if (i === 0 && useLow && (low === null || observedLow < low)) low = observedLow;
    const pop = firstNumber(data.precipitation_probability, data.precip_probability, data.pop);
    tiles.push({
      key, label: i === 0 ? format.t.header("today") : format.weekday(date),
      stamp: config.show_dates === false ? "" : format.date(date), ...skyFields(futureFields,config,format,state[config.forecast_weather_entity]||weather,data.condition),
      details:detailsFor(config,"forecast",data,units,source||units.temperature,forecast?.meta||attrs,format),
      high:futureFields.has("high")?high:null, low:futureFields.has("low")?low:null,
      precip: futureFields.has("precipitation_probability") && pop !== null && pop >= 0 && pop <= 100 ? format.number(Math.round(pop)) + "%" : "",
      wind: visibleWind(data, futureFields, forecast?.windUnit || attrs.wind_speed_unit || units.wind, units.wind),
      stale: now >= expires, expires,
      path: i === 0 ? config.today_path : config.forecast_path,
    });
  }
  for(const tile of tiles){
    if(tile.wind)tile.wind=(tile.current ? tile.wind : format.t.wind(tile.wind)).replace(/\d+/g,digits=>format.number(Number(digits)));
  }
  const visible=tiles.filter(t=>t.high!==null||t.low!==null||t.observedHigh!=null||t.wind||t.icon||t.condition||t.precip||t.details.length);
  if(preset(config)==="range"){
    const numbers=visible.flatMap(t=>[t.high,t.low,t.observedHigh]).filter(Number.isFinite);
    const start=Math.min(...numbers)-2,span=Math.max(...numbers)+2-start;
    const pos=v=>Math.round((v-start)/span*100);
    for(const t of visible){
      const top=t.current?t.observedHigh:t.high;
      if(Number.isFinite(top)&&Number.isFinite(t.low)&&top>=t.low)
        t.range={left:pos(t.low),width:Math.max(1,pos(top)-pos(t.low)),dot:t.current&&t.high!==null?pos(t.high):null};
    }
  }
  return {tiles:visible, temperatureUnit:units.temperature,hasForecast:map.size>0,current,units,format};
}

function sensorForecast(sensor) {
  const data = sensor?.state !== "unavailable" ? sensor?.attributes : null;
  return {
    rows: Array.isArray(data?.daily) ? data.daily : [],
    issued: data?.issued_at || data?.generated_at || data?.updated_at || sensor?.last_updated,
    temperatureUnit: data?.temperature_unit,
    windUnit: data?.wind_speed_unit, meta:data,
  };
}
