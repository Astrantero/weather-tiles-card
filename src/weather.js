function weatherLabel(v){
  return textValue(v) ? String(v).replace(/[_-]/g," ").replace(/^partlycloudy$/,"partly cloudy").replace(/^./,x=>x.toUpperCase()) : "";
}
function measurementChoices(kind,data,units,tempUnit,meta={},format) {
  const result=[];
  const extras=Object.keys(data).filter(extraKey).map(k=>"attr:"+k);
  for(const key of [...detailKeys(kind),...extras]) {
    const custom=key.startsWith("attr:"), id=custom?key.slice(5):key;
    if(id==="forecast_time"){
      const stamp=instant(data.datetime);
      if(stamp!==null && format)result.push(choice(format.t("short.forecast_time"),format.time(stamp),key));
      continue;
    }
    if(id==="is_daytime"){
      if(typeof data.is_daytime==="boolean")result.push(choice(format.t("short.is_daytime"),format.t(data.is_daytime?"tile.day":"tile.night"),key));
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
    result.push(choice(custom?weatherLabel(id):format.t((knows("short."+id)?"short.":"reading.")+id),display.slice(0,128),key));
  }
  return result;
}
function groupedWind(raw,src,target,format){
  const value=windLabel({
    wind_speed_unit:raw.wind_speed_override_unit||raw.wind_speed_unit,wind_gust_speed_unit:raw.wind_gust_speed_override_unit||raw.wind_gust_speed_unit||raw.wind_speed_unit||src,
    wind_speed:firstNumber(raw.wind_speed,raw.wind),
    wind_gust_speed:firstNumber(raw.wind_gust_speed,raw.wind_gust),
    wind_bearing:compass(raw.wind_bearing)||compass(raw.wind_direction),
  },src,target);
  return format.t.wind(value).replace(/\d+/g,d=>format.number(Number(d)));
}
function skyFields(fields,config,format,entity,value){
  const skyLabel=value?format.t.condition(value,entity):"";
  const condition=hasOwn(ICONS,value)||value==="exceptional"?skyLabel:"";
  if(!fields.has("icon")||!value)return {condition,icon:""};
  const key=skyState(value);
  if(config.icon_style==="dimensional")return {condition,icon:"svg",sky:key,skyLabel};
  return {condition,icon:skyIcon(value),skyLabel};
}

const CURRENT_KEYS = [...overrideKeys, "entity", "temperature_entity", "condition_entity", "wind_speed_entity",
  "wind_gust_entity", "wind_bearing_entity", "observed_high_entity", "observed_low_entity", "rain_today_entity"];
const allPeriods=c=>c.all_days===true||(c.all_days==null&&c.forecast_days==null);
const forecastDays = config => allPeriods(config)?Infinity:setting(config.forecast_days, 7, config.show_current === false ? 1 : 0, 14);
const FORECAST_KEYS = ["forecast_entity", "forecast_weather_entity", "entity"];
const WATCHED = [...CURRENT_KEYS, "observation_time_entity", "forecast_entity",
  "forecast_weather_entity"];
const configured = (config) => config && watchedIds(config).length>0;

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
    const fallback = (config[key+"_entity"] && config.now_fallback?.[key]===false) || (daily && weatherDay !== today) ? null : convert(raw, unit);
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
  const observedHigh = choose("observed_high", null, tempUnit, temp, true);
  const observedLow = choose("observed_low", null, tempUnit, temp, true);
  const rain = choose("rain_today", a.rain_today, a.precipitation_unit || units.rain,
    (v, u) => convertDistance(numeric(v), u, units.rain, RAIN_TO_IN), true);
  const condition = choose("condition", weather?.state, null, (v) => {
    const name = String(v ?? "").trim().toLowerCase();
    return hasOwn(ICONS, name) || name === "exceptional" ? name : null;
  });
  const windValues = {
    wind_speed: choose("wind_speed", a.wind_speed, windUnit, speed),
    wind_gust_speed: choose("wind_gust", a.wind_gust_speed, a.wind_gust_speed_unit || windUnit, speed),
    wind_bearing: choose("wind_bearing", compass(a.wind_bearing), "°",
      (v, u) => ["°", "deg", "degrees", "degree", "°true"].includes(unitKey(u)) ? compass(v) || null : null),
  };
  const shown=fieldsFor(config,"now");
  windValues.wind_speed_unit=sources.wind_speed.unit;
  windValues.wind_gust_speed_unit=sources.wind_gust.unit;
  const wind=groupedWind(windValues,units.wind,units.wind,format);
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
  }
  for(const key of Object.keys(config.attribute_sensors||{})){
    if(!key.startsWith("attr:")||!extraKey(key.slice(5)))continue;
    const id=key.slice(5),entity=config.attribute_sensors?.[key],sensor=state[entity];
    if(available(sensor)){
      merged[id]=sensor.state;merged[id+"_unit"]=sensor.attributes?.unit_of_measurement||"";
      readings[key]={source:entity,time:instant(sensor.last_updated),expires:deadline(instant(sensor.last_updated))};
    }else if(entity&&config.now_fallback?.[key]===false)delete merged[id];
  }
  const choices=measurementChoices("now",merged,units,units.temperature,{},format);
  for(const item of choices){
    if(sources[item.id])sources[item.id].display=item.value;
    if(item.id.startsWith("attr:")&&!readings[item.id])readings[item.id]={source:config.entity,time:weatherTime,expires:deadline(weatherTime)};
  }
  for(const item of customChoices(config,"now",state,today,format)){
    choices.push(item);
    const source=item.id.slice(7),stamp=instant(state[source].last_updated);
    readings[item.id]={source,time:stamp,expires:deadline(stamp)};
  }
  const footer=footerFor(config,"now");
  const values=Object.entries(readings).filter(([k])=>shown.has(k)||k===footer||
    (k==="condition"&&shown.has("icon"))||(footer==="wind"&&WINDS.includes(k))).map(([,v])=>v);
  const time = explicit ?? (shown.has("temperature")?readings.temperature?.time:null) ??
    (Math.max(0, ...values.map((r) => r.time || 0)) || readings.temperature?.time || null);
  const deadlines = [deadline(explicit), ...values.map((r) => r.expires)];
  sources.observation_time={value:time||null,source:explicit!==null?config.observation_time_entity:
      (readings.temperature?.time===time?readings.temperature.source:values.find(r=>r.time===time)?.source)||"",sensor:explicit!==null,
      reason:config.observation_time_entity&&explicit===null?format.t("reason.timestamp"):""};
  return { high, observedHigh, observedLow, rain, condition, wind, windValues, readings, sources, choices, time: time || null,
    stale: deadlines.some((d) => d <= now), expires: Math.min(Infinity, ...deadlines.filter((d) => d > now)) };
}

function forecastChance(pop,condition,mode,format){
  if(mode==="off"||pop===null||pop<0||pop>100)return "";
  if(mode!=="always"&&(pop===0||(pop<10&&!precipitationSkies.has(condition))))return "";
  return pop>0&&pop<0.5?"<1%":format.number(Math.round(pop))+"%";
}

function usableRow(row) {
  return row && (FUTURE_DETAILS.some(k=>numeric(row[k])!==null)||
    typeof row.is_daytime==="boolean"||Object.keys(row).some(k=>extraKey(k)&&textValue(row[k])) || hasOwn(ICONS, row.condition) || row.condition === "exceptional" ||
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
  if (!configured(config)) return { tiles: [], temperatureUnit: units.temperature, hasForecast: false,units };
  const format = presentation(hass, zone);
  const steps = forecastDays(config);
  const map = new Map();
  for (const row of forecast?.rows || []) {
    const date = calendar.keyForValue(row?.datetime || row?.date, config.utc_midnight_is_date);
    if (date && usableRow(row) && !map.has(date)) map.set(date, row);
  }
  const current = observations(state, config, units, today, calendar, now, format);
  const { observedHigh, observedLow, time, rain, condition, wind, high, readings, expires: nextChange } = current;
  const temperature = (value, from) => convertTemperature(value, from || units.temperature, units.temperature);
  const tiles = [];
  const intervals=new Map();
  const todayFields=fieldsFor(config,"now"), futureFields=fieldsFor(config,"forecast");
  if (config.show_current !== false) {
    if(config.range_position==="wind")intervals.set("now",windInterval(current.windValues,units.wind,units.wind));
    const clock = time === null || config.show_time === false ? "" : format.time(time);
    let precip = "";
    if (rain !== null && units.rain === "in" && rain >= 0.01) precip = format.number(rain,2,2) + "″";
    if (rain !== null && units.rain === "mm" && rain >= 0.254) precip = format.number(rain,1,1) + " mm";
    tiles.push({
      temperatures:[high,observedHigh,observedLow],
      key: "now", label: format.t.header("now"), stamp: clock, ...skyFields(todayFields,config,format,weather,condition || (config.condition_entity||config.entity ?
        (weather?.state==="unavailable"||state[config.condition_entity]?.state==="unavailable"||
          !weather&&!state[config.condition_entity]?"unavailable":"unknown"):null)),choices:current.choices,
      rain:rain===null?"":format.number(rain,0,2)+" "+units.rain,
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
  // All means all dated days from the chosen entity. Never iterate the gaps.
  const offsets=steps===Infinity
    ? [...new Set([...Array.from(map.keys(),key=>(Date.parse(key)-base)/DAY_MS).filter(i=>Number.isInteger(i)&&i>=0)])].sort((a,b)=>a-b)
    : Array.from({length:steps},(_,i)=>i);
  for (const i of offsets) {
    const date = new Date(base + i * DAY_MS);
    const key = date.toISOString().slice(0, 10);
    const row = map.get(key);
    if (!row && (i > 0 || !FORECAST_KEYS.some((k) => config[k]) || (!useHigh && !useLow))) continue;
    const {data}=dailyData(row||{},config,i,state,units,{...attrs,...forecast?.meta,temperature_unit:forecast?.temperatureUnit||forecast?.meta?.temperature_unit||attrs.temperature_unit,wind_speed_unit:forecast?.windUnit||forecast?.meta?.wind_speed_unit||attrs.wind_speed_unit});
    const source = data.temperature_unit || forecast?.temperatureUnit || forecast?.meta?.temperature_unit || attrs.temperature_unit;
    let high = temperature(firstNumber(data.temperature, data.high, data.temperature_high), data.temperature_override_unit||source);
    if (i === 0 && useHigh && (high === null || observedHigh > high)) high = observedHigh;
    let low = temperature(firstNumber(data.templow, data.low, data.temperature_low), data.templow_override_unit||source);
    if (i === 0 && useLow && (low === null || observedLow < low)) low = observedLow;
    if(config.range_position==="wind")intervals.set(key,windInterval(data,forecast?.windUnit||attrs.wind_speed_unit||units.wind,units.wind));
    const pop = firstNumber(data.precipitation_probability, data.precip_probability, data.pop);
    const chance=forecastChance(pop,data.condition,config.precipitation_mode,format);
    tiles.push({
      key, label: i === 0 ? format.t.header("today") : format.weekday(date),
      stamp: config.show_dates === false ? "" : format.date(date), ...skyFields(futureFields,config,format,state[config.forecast_weather_entity]||weather,data.condition),
      choices:[...measurementChoices("forecast",data,units,source||units.temperature,forecast?.meta||attrs,format),
        ...customChoices(config,"forecast",state,key,format)],
      chance, temperatures:[null,high,low],
      high:futureFields.has("high")?high:null, low:futureFields.has("low")?low:null,
      precip:futureFields.has("precipitation_probability")?chance:"",
      wind: groupedWind(data,forecast?.windUnit||attrs.wind_speed_unit||units.wind,units.wind,format),
      stale: now >= expires, expires,
      path: i === 0 ? config.today_path : config.forecast_path,
    });
  }
  for(const tile of tiles)finishTile(tile,config,format);
  resolveFooters(tiles);
  temperatureGraphics(tiles,config,units.temperature);
  const visible=tiles.filter(t=>t.high!==null||t.low!==null||t.observedHigh!=null||t.footer||t.icon||t.precip||t.range);
  if(config.range_position==="wind"){
    const peak=Math.max(1,...visible.map(t=>intervals.get(t.key)?.gust||0));
    for(const tile of visible){
      const interval=intervals.get(tile.key);
      if(tile.selected!=="wind"||!interval)continue;
      const {speed,gust}=interval;
      tile.range={left:100*speed/peak,width:100*(gust-speed)/peak,dot:null};
      tile.rangeLabel=format.t("wx.interval",{speed:format.number(speed,0,1),gust:format.number(gust,0,1),unit:units.wind});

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
