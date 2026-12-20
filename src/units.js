const DAY_MS = 86_400_000;
const GAP = 8;
const LOWEST_TILE = 72;
const WIDEST_TILE = 140;
const FORECAST_DAILY = 1;

const HEIGHTS = { compact: 96, standard: 120, large: 152, extra_large: 184 };
const ICONS = {
  "clear-night": "night", cloudy: "cloudy", fog: "fog", hail: "hail",
  lightning: "lightning", "lightning-rainy": "lightning-rainy",
  partlycloudy: "partly-cloudy", pouring: "pouring", rainy: "rainy",
  snowy: "snowy", "snowy-rainy": "snowy-rainy", sunny: "sunny",
  windy: "windy", "windy-variant": "windy-variant",
};
const DIRECTIONS = "N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW".split(" ");
const WIND_TO_MPH = new Map([
  ["ft/s", 3600/5280], ["mph", 1], ["mi/h", 1], ["km/h", 1 / 1.609344], ["kph", 1 / 1.609344],
  ["m/s", 2.23693629], ["kn", 1.15077945], ["kt", 1.15077945],
  ["kts", 1.15077945], ["knots", 1.15077945],
]);
const RAIN_TO_IN = new Map([["in", 1], ["inch", 1], ["inches", 1], ['"', 1],
  ["mm", 1 / 25.4], ["cm", 1 / 2.54]]);

function numeric(value) {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function setting(value, fallback, min, max) {
  return Math.min(max, Math.max(min, Math.floor(numeric(value) ?? fallback)));
}

function firstNumber(...values) {
  return values.map(numeric).find((value) => value !== null) ?? null;
}

function available(entity) {
  return entity && !["unknown", "unavailable", ""].includes(entity.state);
}

function unitKey(unit) {
  return String(unit ?? "").trim().toLowerCase().replace(/\s/g, "");
}

function temperatureUnit(unit) {
  const aliases = { "°f": "°F", f: "°F", fahrenheit: "°F",
    "°c": "°C", c: "°C", celsius: "°C", k: "K" };
  const key = unitKey(unit);
  return hasOwn(aliases, key) ? aliases[key] : null;
}

function convertTemperature(value, fromUnit, toUnit) {
  if (value === null) return null;
  const from = temperatureUnit(fromUnit);
  if (!from) return null;
  if (from === toUnit) return value;
  let celsius = value;
  if (from === "°F") celsius = (value - 32) / 1.8;
  if (from === "K") celsius = value - 273.15;
  if (toUnit === "°F") return celsius * 1.8 + 32;
  if (toUnit === "K") return celsius + 273.15;
  return celsius;
}

function convertDistance(value, sourceUnit, targetUnit, ratios) {
  const from = ratios.get(unitKey(sourceUnit));
  const to = ratios.get(unitKey(targetUnit));
  return value !== null && value >= 0 && from && to ? value * from / to : null;
}

// Use Home Assistant's installation units for physics and its viewer profile for presentation.
const PRESSURE_PA=new Map([["pa",1],["hpa",100],["kpa",1000],["mbar",100],["mb",100],
  ["bar",100000],["cbar",1000],["inhg",3386.389],["mmhg",133.322387415],["psi",6894.757293]]);
const DISTANCE_M=new Map([["m",1],["km",1000],["mi",1609.344],["nmi",1852],["ft",.3048],["yd",.9144]]);
function rainUnit(preferred,attrs){
  const target=unitKey(preferred.accumulated_precipitation||preferred.precipitation);
  if(target==="mm"||target==="in")return target;
  if(preferred.length==="mi")return "in";
  if(preferred.length==="km")return "mm";
  return unitKey(attrs.precipitation_unit)==="in"?"in":"mm";
}
function numberPresenter(locale,language){
  const mode=locale.number_format;
  const lang=mode==="system"?undefined:mode==="decimal_comma"?"de-DE":
    mode==="space_comma"?"fr-FR":mode==="comma_decimal"||mode==="none"?"en-US":language;
  const formats=new Map();
  return (n,min=0,max=6)=>{
    const key=min+"-"+max;
    if(!formats.has(key)){
      const options={minimumFractionDigits:min,maximumFractionDigits:max,useGrouping:!!mode&&mode!=="none"};
      let fmt;
      try {fmt=new Intl.NumberFormat(lang,options)}
      catch {fmt=new Intl.NumberFormat("en-US",options)}
      formats.set(key,fmt);
    }
    return formats.get(key).format(n===0?0:n);
  };
}
function detailWithUnit(id,value,source,units,format){
  const table=id==="pressure"?PRESSURE_PA:DISTANCE_M;
  const target=units[id];
  const converted=convertDistance(value,source,target,table);
  if(converted===null)return format.number(value)+(source?" "+source:"");
  const precision=id==="visibility"?2:({pa:0,hpa:1,mbar:1,mb:1,bar:4})[unitKey(target)]??2;
  return format.number(converted,0,precision)+" "+target;
}


function compass(bearing) {
  const text = String(bearing ?? "").trim().toUpperCase();
  if (["VRB", "VARIABLE", "VAR"].includes(text)) return "VRB";
  const degrees = numeric(bearing);
  if (degrees === null) return DIRECTIONS.includes(text) ? text : "";
  if (degrees < 0 || degrees > 360) return "";
  return DIRECTIONS[Math.round(degrees / 22.5) % 16];
}

// Beaufort is an ordinal scale. Keep its native values instead of implying a precise speed.
const isBft=unit=>["beaufort","bft"].includes(unitKey(unit));
function windValue(value,unit,target){
  if(isBft(unit))return Number.isInteger(value)&&value>=0&&value<=12?value:null;
  return convertDistance(value,unit,target,WIND_TO_MPH);
}

function windLabel(data, defaultSourceUnit, displayUnit) {
  const src = data.wind_speed_unit || defaultSourceUnit;
  const target = WIND_TO_MPH.has(unitKey(displayUnit)) ? unitKey(displayUnit) : "mph";
  const gustUnit=data.wind_gust_speed_unit||src;
  const speed=windValue(firstNumber(data.wind_speed,data.wind),src,target);
  const gust=windValue(firstNumber(data.wind_gust_speed,data.wind_gust),gustUnit,target);
  const limit = convertDistance(5, "mph", target, WIND_TO_MPH);
  const dir = compass(data.wind_bearing) || compass(data.wind_direction);
  const label = { kph: "km/h", "mi/h": "mph", kt: "kn", kts: "kn", knots: "kn" };
  if((speed!==null&&isBft(src))||(gust!==null&&isBft(gustUnit))){
    const unit=u=>isBft(u)?"Bft":label[target]||target;
    if(speed!==null&&gust!==null&&unit(src)===unit(gustUnit))return (dir?dir+" ":"")+speed+"G"+gust+" Bft";
    return [dir,speed!==null?Math.round(speed)+" "+unit(src):"",gust!==null?"G"+Math.round(gust)+" "+unit(gustUnit):""].filter(Boolean).join(" ");
  }
  if (speed === null) return gust === null ? dir :
    `${dir ? dir + " " : ""}G${Math.round(gust)} ${label[target] || target}`;
  const showGust = gust !== null && gust - speed + 1e-8 >= limit;
  if (Math.round(speed) === 0 && !showGust) return "@calm";
  return `${dir ? dir + " " : ""}${Math.round(speed)}${showGust ? "G" + Math.round(gust) : ""} ${label[target] || target}`;
}
