/* Weather Tiles Card 0.3.3. The source file is also the release asset. */
const hasOwn = (obj,key) => Object.prototype.hasOwnProperty.call(obj,key);
const STYLES = `
:host { display: block; width: 100%; min-width: 0; }
ha-card { background: none; border: 0; box-shadow: none; }
#rows { display: grid; gap: var(--row-gap); grid-auto-rows: var(--tile-height); grid-template-columns: minmax(0,1fr); }
.wx-row { display: flex; justify-content: center; min-width: 0; }
.wx-tile + .wx-tile {margin-inline-start:var(--column-gap)}
:host([manual-height]) { height: 100%; min-height: 0; }
:host([manual-height]) ha-card {
  display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: auto;
}
:host([manual-height]) #rows {
  flex: 1 1 auto; height: var(--preferred-height); min-height: var(--minimum-height);
  grid-auto-rows: minmax(calc(80px + var(--expanded, 0px)), 1fr);
}
:host([manual-height]) #status { flex: none; }
.wx-tile {
  display: block;
  flex: 0 1 var(--tile-width);
  max-width: var(--tile-max);
  min-width: 0;
  color: inherit;
  text-decoration: none;
}
a.wx-tile:focus-visible {
  outline: 2px solid var(--primary-color, #2196f3);
  outline-offset: 2px;
  border-radius: var(--radius);
}
#status {
  margin: 0;
  padding: 8px 4px;
  color: var(--secondary-text-color);
  font-size: 0.875rem;
}
/* All measurements have pixel fallbacks. The inner grid scales with its actual tile. */
.wx-frame {
  width: 100%; height: 100%;
  position: relative;
  box-shadow: var(--shadow);
  border-radius: var(--radius);
  overflow: hidden;
  container-type: size;
}
.wx {
  display: grid;
  grid-template-rows: 24fr 26fr 32fr 17fr 21fr;
  grid-template-columns: minmax(0,1fr);
  width: 100%; height: 100%;
  --primary: var(--forecast-primary);
  --secondary: var(--forecast-secondary);
  --icon: var(--forecast-icon);
  --precip: var(--forecast-precip);
  --wind-color: var(--forecast-wind);
  --foot: var(--forecast-foot);
  --surface: var(--forecast-bg);
  position: relative;
  isolation: isolate; z-index:0;
  color: var(--primary);
  text-align: center;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  white-space: nowrap;
  box-sizing: border-box;
  --scale: min(1.3px, calc((100cqh - var(--expanded, 0px)) / 120), 1.064cqw);
}
/* Paint the body and footer independently so opacity is applied only once. */
.wx::before {
  content: ""; grid-row: 1 / var(--end); grid-column: 1; position: absolute;
  top:0;right:0;bottom:0;left:0; z-index: -1; background: var(--surface);
}
.wx-frame::after {
  content: ""; position: absolute; top:0;right:0;bottom:0;left:0; pointer-events: none;
  border: var(--outline); border-radius: inherit;
}
.wx-now {
  --primary: var(--now-primary);
  --secondary: var(--now-secondary);
  --icon: var(--now-icon);
  --precip: var(--now-precip);
  --wind-color: var(--now-wind);
  --foot: var(--now-foot);
  --surface: var(--now-bg);
}
.wx > div {
  display: flex; align-items: center; justify-content: center;
  min-height: 0; min-width: 0;
}
.wx-header {
  font-size: calc(var(--title) * 1px); font-weight: var(--title-weight); letter-spacing: .07em;
  gap: 5px;
}
.wx .wx-header { letter-spacing: .01em; gap:0; }
.wx-header>span{margin-inline-start:3px}
.wx-header > span { white-space: nowrap; }
.wx-time, .wx-stale {
  font-size: calc(var(--stamp) * 1px); font-weight: var(--body-weight); color: var(--secondary); letter-spacing: 0;
}
.wx-stale { color: var(--primary); font-weight: 700; }
/* The icon gets a fixed box. Only the content-width pair is centered. */
.wx .wx-sky {
  display: grid !important; grid-template-columns: max-content;
  place-content: center !important; place-items: center;
  font-size: calc(var(--amount) * 1px); font-weight: var(--body-weight); color: var(--precip);
  --wx-ico: calc(var(--symbol) * 1px);
}
.wx .wx-sky .wx-pair {
  display: inline-grid !important; grid-auto-flow: column;
  grid-auto-columns: max-content; align-items: center; justify-content: center;
  width: max-content !important; gap: var(--icon-gap); margin: 0; padding: 0;
}
.wx .wx-pair .wx-symbol {
  display: block; position: relative; line-height: 0;
  width: var(--wx-ico) !important; height: var(--wx-ico) !important;
}
.wx .wx-symbol > svg { display:block;width:100%;height:100%;overflow:visible;pointer-events:none }
.wx .wx-symbol > ha-icon {
  position: absolute !important; top:0!important;left:0!important;
  display: block !important; margin: 0 !important; padding: 0 !important;
  width: var(--wx-ico) !important; height: var(--wx-ico) !important;
  --mdc-icon-size: var(--wx-ico) !important; color: var(--icon) !important;
  --state-icon-color:var(--icon);--paper-item-icon-color:var(--icon);--icon-primary-color:var(--icon);
}
.wx .wx-pair .wx-pop {
  display: inline-block; margin: 0 !important; padding: 0 !important;
  width: max-content !important; text-align: left; line-height: 1;
}
.wx-main { font-size: calc(var(--main) * 1px); font-weight: var(--main-weight); letter-spacing: -.025em; }
.wx-sub { font-size: calc(var(--low) * 1px); font-weight: var(--body-weight); color: var(--secondary); padding-bottom: 3px; }
.wx-max { color: var(--primary); }
.wx-slash { color: var(--secondary); margin: 0 .25em; font-size: .9em; }
.wx-wind {
  font-size: calc(var(--wind) * 1px); font-weight: var(--body-weight); font-style: normal;
  color: var(--wind-color); background: var(--foot); border-top: var(--divider); box-sizing: border-box;
}
.wx-desc,.wx-detail {font-size:11px;font-weight:var(--body-weight)}
.wx .wx-detail {justify-content:space-between; margin:0 6%;border-top:1px solid #849cb555;gap:3px}
.wx-detail span,.wx-detail b,.wx-desc{overflow:hidden;text-overflow:ellipsis;min-width:0}
.wx-detail b {flex-shrink:0;margin-inline-start:2px;max-width:65%}
.wx-track{position:relative;width:80%;height:5px;border-radius:6px;background:#8da3ba54}
.wx-track span,.wx-track i{display:block;position:absolute;height:100%;border-radius:6px}
.wx-track span{background:linear-gradient(90deg,#7ed7ff,#ffd700)}
.wx-track i{height:7px;width:7px;top:50%;transform:translate(-50%,-50%);background:white;border:1px solid #071a40}
#rows.theme .wx-track span{background:var(--primary-color,#0085ca)}
#rows.theme .wx-now .wx-header,#rows.clear .wx-now .wx-header{color:var(--primary-color,#007bb5)}
#rows.clear .wx-detail{border:none}
#rows.theme:not(.clear) .wx-now{box-shadow:inset 0 0 0 2px var(--primary-color,#0085ca);border-radius:var(--radius)}
@supports(width:1cqw){
  .wx-desc,.wx-detail{font-size:clamp(9px,10.6cqw,13px)}
  .wx-main{max-height:100%}
}
#contrast-note { font-size: .875rem; color: var(--primary-text-color); padding: 6px; }
@supports (width: 1cqw) {
  .wx-header { font-size: min(calc(var(--title) * var(--scale)), var(--fit-title)); gap:0; }
  .wx-time, .wx-stale { font-size: calc(var(--stamp) * var(--scale)); }
  /* Give two-digit local times a margin and reserve room for the age label. */
  .wx-time { font-size: min(calc(var(--stamp) * var(--scale)), var(--fit-stamp)); }
  .wx-now .wx-time { font-size: min(calc(var(--stamp) * var(--scale)), var(--fit-stamp), 9.7cqw); }
  .wx .wx-header.wx-expired {
    font-size: min(calc(var(--title) * var(--scale)), 16.5cqw);
    letter-spacing: .01em;
    gap:0;
  }
  .wx-expired .wx-stale { font-size: min(calc(var(--stamp) * var(--scale)), 9cqw); }
  .wx .wx-sky { font-size: calc(var(--amount) * var(--scale)); --wx-ico: calc(var(--symbol) * var(--scale)); }
  .wx .wx-sky .wx-pair { gap: min(var(--icon-gap), 14cqw); }
  .wx-main { font-size: min(calc(var(--main) * var(--scale)), var(--fit-main), calc(var(--main) * 1.3px), 54px); }
  .wx-sub { font-size: min(calc(var(--low) * var(--scale)), 13.6cqh, var(--fit-sub)); }
  .wx-now .wx-sub { font-size: min(calc(var(--low) * var(--scale) * .933), 13.6cqh, var(--fit-sub)); }
  .wx-wind { font-size: min(calc(var(--wind) * var(--scale)), var(--fit-wind)); }
}
`;

// One definition drives editor defaults, validation, and reversible appearance resets.
const SIZE = (name, label, initial, min, max, step = 1, unit = "px", visible) =>
  ({ name, label, initial, selector: { number: { min, max, step, mode: "slider", unit_of_measurement: unit } }, visible });
const RGB = (name, label, initial, visible) => ({ name, label, initial, selector: { color_rgb: {} }, visible });
const PICK = (name, label, initial, choices, visible) => ({ name, label, initial, visible,
  selector: { select: { mode: "dropdown", options: Object.entries(choices).map(([value, label]) => ({ value, label })) } } });
const when = (field, value) => ({ field, value });
const weights = { 400: "Regular", 500: "Medium", 600: "Semibold", 700: "Bold", 800: "Extra bold" };
const customText = when("text_mode", "custom");
const customFoot = when("footer_mode", "custom");
const WHITE = [255, 255, 255];
const BLACK = [0, 0, 0];
const roles = [
  ["primary", "Heading and main temperature", WHITE],
  ["secondary", "Time, date and secondary temperatures", [198, 230, 255]],
  ["icon", "Weather icon", WHITE], ["precip", "Precipitation", [212, 236, 255]],
  ["wind", "Wind text", [237, 246, 255]],
];
const APPEARANCE = [
  ["colors", "Colors and gradients", [
    RGB("now_color", "NOW background", [0, 133, 202]),
    RGB("forecast_color", "Forecast background", [7, 26, 64]),
    SIZE("gradient_strength", "Gradient strength (0 for solid)", 100, 0, 150, 5, "%"),
    PICK("gradient_direction", "Gradient direction", "original", { original: "Original · 154°",
      vertical: "Down", horizontal: "Right", diagonal: "Down right", reverse: "Down left", custom: "Custom angle" }),
    SIZE("gradient_angle", "Custom angle", 154, 0, 360, 1, "°", when("gradient_direction", "custom")),
  ]],
  ["foreground", "Text and icon colors", [
    PICK("text_mode", "Text and icon colors", "auto", { auto: "Automatic", contrast: "High contrast", custom: "Custom" }),
    { name: "link_colors", label: "Use NOW colors for forecasts", selector: { boolean: {} }, initial: true, visible: customText },
    ...roles.map(([name, label, rgb]) => RGB("now_" + name + "_color", "NOW · " + label, rgb, customText)),
    ...roles.map(([name, label, rgb]) => RGB("forecast_" + name + "_color", "Forecast · " + label, rgb,
      when("link_colors", false))),
  ]],
  ["typography", "Typography", [
    SIZE("heading_size", "Headings", 18, 12, 21), SIZE("stamp_size", "Time and date", 9.5, 8, 12, 0.5),
    SIZE("temperature_size", "Primary temperature", 30, 22, 35), SIZE("secondary_size", "Secondary temperature", 15, 10, 18),
    SIZE("precip_size", "Precipitation", 12, 9, 16), SIZE("wind_size", "Wind", 11, 8, 13),
    PICK("heading_weight", "Heading weight", "700", weights),
    PICK("temperature_weight", "Primary temperature weight", "700", weights),
    PICK("support_weight", "Supporting text weight", "500", weights),
  ]],
  ["icons", "Weather icons", [
    PICK("icon_style","Icon style","classic",{classic:"Classic",dimensional:"Dimensional"}),
    PICK("icon_motion","Animation","subtle",{static:"Static",subtle:"Subtle",dynamic:"Dynamic"}),
    PICK("icon_contrast","Icon contrast","auto",{auto:"Automatic",light:"Light background",dark:"Dark background"}),
    SIZE("icon_size", "Weather icon size", 27, 17, 30), SIZE("icon_gap", "Gap before precipitation", 5, 0, 14),
  ]],
  ["styling", "Tile styling", [
    SIZE("corner_radius", "Corner radius", 11, 0, 28),
    SIZE("border_width", "Border width", 0, 0, 4), RGB("border_color", "Border color", [255, 215, 0]),
    SIZE("background_opacity", "Background opacity", 100, 30, 100, 5, "%"),
    SIZE("shadow_strength", "Shadow strength", 0, 0, 100, 5, "%"),
  ]],
  ["footer", "Wind footer", [
    PICK("footer_mode", "Footer backgrounds", "auto", { auto: "Automatic", custom: "Custom" }),
    RGB("now_footer_color", "NOW footer", [0, 99, 162], customFoot),
    RGB("forecast_footer_color", "Forecast footer", [9, 11, 26], customFoot),
    SIZE("divider_width", "Divider thickness", 1, 0, 4),
    SIZE("divider_opacity", "Divider opacity", 20, 0, 100, 5, "%"),
  ]],
];

// Presets supply defaults. Explicit styling always wins when reading YAML.
const PRESETS = {
  signature: ["Signature", "Astrantero blues", {}],
  minimal: ["Minimal", "Flat, soft colors", {now_color:[213,237,255], forecast_color:[241,244,249], gradient_strength:0, temperature_weight:"500", divider_opacity:0, corner_radius:6}],
  daylight: ["Daylight", "Light NOW tile", {now_color:[212,239,255],forecast_color:[11,50,95],gradient_strength:70}],
  gold: ["Gold outline", "Gold icons and trim", {now_color:[7,26,64],forecast_color:[11,33,72],border_width:1,gradient_strength:10}],
  contrast: ["High contrast", "Black and white", {now_color:WHITE,forecast_color:BLACK,gradient_strength:0,text_mode:"contrast",temperature_weight:"800",corner_radius:6}],
  clear: ["No background", "Keep weather icons", {}],
  range: ["Daily range", "Compare lows and highs", {now_color:[0,103,160],forecast_color:[10,37,76]}],
  station: ["Weather station", "Adds four readings", {now_color:[7,66,103],forecast_color:[16,43,78],gradient_strength:20,corner_radius:8}],
};
function preset(c) { return hasOwn(PRESETS,c.preset) ? c.preset : "signature"; }
const WINDS=["wind","wind_bearing","wind_speed","wind_gust"];
const BASE_FIELDS = {
  now:["temperature","icon","rain_today","observed_high","observed_low",...WINDS],
  forecast:["high","low","icon","precipitation_probability",...WINDS]
};
const FIELD_NAMES = {
  temperature:"Temperature", high:"Forecast high", low:"Forecast low", icon:"Weather icon",
  condition:"Condition text", observed_high:"Observed high", observed_low:"Observed low", rain_today:"Rain today",
  precipitation_probability:"Precipitation chance", precipitation:"Precipitation amount",
  wind:"Wind footer", wind_speed:"Wind speed", wind_gust:"Wind gust", wind_bearing:"Wind direction",
  apparent_temperature:"Feels like",humidity:"Humidity",dew_point:"Dew point",pressure:"Pressure",
  cloud_coverage:"Cloud cover",uv_index:"UV index",visibility:"Visibility",ozone:"Ozone",
  observation_time:"Observation time",is_daytime:"Day or night",forecast_time:"Forecast time"
};
const WEATHER_KEYS=["apparent_temperature","humidity","dew_point","pressure","cloud_coverage","uv_index"];
// Match frontend weather keys. Vendor-specific scalar attributes are discovered separately.
const NOW_DETAILS=[...WEATHER_KEYS,"visibility","ozone","precipitation","precipitation_probability"];
const FUTURE_DETAILS=[...WEATHER_KEYS,"precipitation","visibility","ozone","forecast_time","is_daytime"];
const detailKeys=kind=>kind==="now"?NOW_DETAILS:FUTURE_DETAILS;
const overrideKeys=NOW_DETAILS.map(k=>k+"_entity");
const percentages=["humidity","cloud_coverage","precipitation_probability"];
const asDetail=(key,raw,unit)=>{
  const v=numeric(raw);
  if(v===null)return null;
  const u=unitKey(unit);
  if(percentages.includes(key))return v>=0&&v<=100&&(!u||u==="%")?v:null;
  if(key==="pressure" && (v<=0 || u&&!["pa","hpa","kpa","bar","mbar","mb","inhg","mmhg","psi","cbar"].includes(u)))return null;
  if(key==="visibility" && u&&!["km","mi","ft","m","yd","nmi"].includes(u))return null;
  if(key==="uv_index" && u&&!["uv","uvi","index","uvindex"].includes(u))return null;
  return v>=0?v:null;
};
const STATION=["apparent_temperature","humidity","dew_point","uv_index"];
const shorthand = {apparent_temperature:"Feels",dew_point:"Dew pt",cloud_coverage:"Cloud",uv_index:"UV",
  precipitation_probability:"Chance",forecast_time:"Time",is_daytime:"Period",pressure:"Pressure",precipitation:"Precip",visibility:"Vis."};
const textValue = v => typeof v === "number" ? Number.isFinite(v) : typeof v === "boolean" ||
  (typeof v === "string" && v.trim() && !/^(unknown|unavailable|none|null)$/i.test(v.trim()));
function extraKey(key) {
  return /^[a-zA-Z][\w.-]{0,79}$/.test(key) && !hasOwn(FIELD_NAMES,key) &&
    !/(_unit$|^unit_of_measurement$|^(friendly_name|icon|entity_picture|attribution|supported_features|device_class|state_class|access_token|entity_id|date|datetime|measurement_date|observation_timestamp|observed_at|obs_time|temperature_high_today|temperature_low_today|precipitation_today|wind_gust_speed|wind_direction|templow|temperature_low|temperature_high|precip_probability|pop|constructor|prototype)$)/.test(key);
}
function fieldsFor(c,kind) {
  const arr=c[kind+"_elements"];
  const active=Array.isArray(arr) ? arr : BASE_FIELDS[kind];
  const result=new Set(active.filter(k=>typeof k==="string"));
  if (preset(c)==="station" && !Array.isArray(arr)) STATION.forEach(k=>result.add(k));
  if(kind==="now"&&!Array.isArray(arr))for(const k of NOW_DETAILS)if(c[k+"_entity"])result.add(k);
  // Preserve a previously selected provider-specific day/night value.
  if(kind==="forecast"&&result.delete("attr:is_daytime"))result.add("is_daytime");
  return result;
}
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
      if(stamp!==null && format)result.push(["Time",format.time(stamp)]);
      continue;
    }
    if(id==="is_daytime"){
      if(typeof data.is_daytime==="boolean")result.push(["Period",data.is_daytime?"Day":"Night"]);
      continue;
    }
    if(!hasOwn(data,id)||!textValue(data[id]))continue;
    const raw=data[id],value=numeric(raw);
    if(!custom && value===null)continue;
    let display=String(raw).trim();
    if(id==="apparent_temperature"||id==="dew_point"){
      const converted=convertTemperature(value,data[id+"_unit"]||tempUnit,units.temperature);
      if(converted===null)continue;
      display=degrees(converted);
    } else if(percentages.includes(id)){
      if(value<0||value>100)continue;
      display=Math.round(value)+"%";
    } else if(id==="precipitation"){
      const amount=convertDistance(value,data.precipitation_unit||meta.precipitation_unit||units.rain,units.rain,RAIN_TO_IN);
      if(amount===null)continue;
      display=units.rain==="in"?amount.toFixed(2)+"″":amount.toFixed(1)+" mm";
    } else {
      const unit=data[id+"_unit"]??meta[id+"_unit"];
      if(typeof unit==="string"&&unit)display+=" "+unit;
    }
    result.push([custom?weatherLabel(id):(shorthand[id]||FIELD_NAMES[id]),display.slice(0,128)]);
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
const html = v => String(v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");


function styleOptions(config) {
  const options = {};
  for (const [group, , fields] of APPEARANCE) {
    const reset = Array.isArray(config.default_styles) &&
      (config.default_styles.includes("all") || config.default_styles.includes(group));
    for (const { name, initial, selector } of fields) {
      const value = reset ? initial : (config[name] ?? PRESETS[preset(config)][2][name]);
      let result = initial;
      if (selector.number) {
        const { min, max, step } = selector.number;
        result = Math.min(max, Math.max(min, Math.round((numeric(value) ?? initial) / step) * step));
      } else if (selector.color_rgb && Array.isArray(value) && value.length === 3 &&
          value.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)) result = value;
      else if (selector.boolean && typeof value === "boolean") result = value;
      else if (selector.select?.options.some((opt) => opt.value === String(value))) result = String(value);
      options[name] = result;
    }
  }
  return options;
}

const rgba = (color, alpha = 1) => `rgba(${color.join(",")},${alpha})`;
const shade = (color, delta, amount) => color.map((n, i) => Math.max(0, Math.min(255, Math.round(n + amount * delta[i]))));
const blend = (a, b, t) => shade(a, b.map((x, i) => x - a[i]), t);
function luminance(color) {
  return color.reduce((sum, channel, i) => {
    const s = channel / 255;
    return sum + [0.2126, 0.7152, 0.0722][i] * (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
  }, 0);
}
function contrast(a, b) {
  const x = luminance(a) + 0.05, y = luminance(b) + 0.05;
  return Math.max(x, y) / Math.min(x, y);
}

// Check each color stop. The gradient uses these colors directly.
// A translucent card may sit above an arbitrary image, so never claim a guaranteed ratio.
function palette(o, kind) {
  const current = kind === "now";
  const base = o[kind + "_color"];
  const strength = o.gradient_strength / 100;
  const stops = [shade(base, current ? [0,0,0] : [6,24,34], strength), base,
    shade(base, current ? [-3,-28,-28] : [-3,-9,-18], strength)];
  const footer = o.footer_mode === "custom" ? o[kind + "_footer_color"] :
    o.text_mode === "contrast" ? base :
    base.every(channel => channel > 180) ? shade(base, [-14,-12,-6], 1) :
    shade(base, current ? [-2,-34,-40] : [2,-15,-38], 1);
  const custom = o.text_mode === "custom";
  const target = o.text_mode === "contrast" ? 7 : 4.5;
  const score = (text, surfaces) => Math.min(...surfaces.map((bg) => contrast(text, bg)));
  function ink(surfaces) {
    const color = score(WHITE, surfaces) >= score(BLACK, surfaces) ? WHITE : BLACK;
    if (!custom) {
      // A channel-wise bound covers intermediate shades, even when a channel
      // reverses direction. Shift every stop together to keep the gradient.
      const bound = color === WHITE ? Math.max : Math.min;
      const opposite = color === WHITE ? BLACK : WHITE;
      const edge = base.map((_, i) => bound(...surfaces.map((rgb) => rgb[i])));
      let amount = 0;
      while (amount < 100 && contrast(color, blend(edge, opposite, amount / 100)) < target) amount++;
      if (amount) for (let i = 0; i < surfaces.length; i++) surfaces[i] = blend(surfaces[i], opposite, amount / 100);
    }
    return color;
  }
  const foot = [footer];
  const main = ink(stops), wind = ink(foot);
  const text = {};
  const prefix = o.link_colors ? "now" : kind;
  const warnings = [];
  for (const [role, , hint] of roles) {
    const surfaces = role === "wind" ? foot : stops;
    const primary = role === "wind" ? wind : main;
    let color = primary;
    if (custom) {
      color = o[prefix + "_" + role + "_color"];
      if (score(color, surfaces) < (role === "icon" ? 3 : 4.5)) warnings.push(role);
    } else if (o.text_mode === "auto" && !["primary","icon"].includes(role)) {
      const tint = primary === WHITE ? hint : [34, 61, 87];
      for (let i = 0; i <= 20; i++) {
        color = blend(tint, primary, i / 20);
        if (score(color, surfaces) >= target) break;
      }
    }
    if (!current && role === "icon" && o.text_mode === "auto" &&
        ["7,26,64","10,37,76","16,43,78"].includes(base.join(",")) && score([255,215,0], surfaces) >= target) {
      color = [255,215,0];
    }
    text[role] = color;
  }
  return { stops, footer: foot[0], text, warnings };
}

export function appearance(config = {}) {
  const o = styleOptions(config);
  const angles = { original:154, vertical:180, horizontal:90, diagonal:135, reverse:225, custom:o.gradient_angle };
  const alpha = o.background_opacity / 100;
  const vars = {
    title:o.heading_size, stamp:o.stamp_size, main:o.temperature_size, low:o.secondary_size,
    amount:o.precip_size, wind:o.wind_size, symbol:o.icon_size, "icon-gap":o.icon_gap + "px",
    "title-weight":o.heading_weight, "main-weight":o.temperature_weight, "body-weight":o.support_weight,
    radius:o.corner_radius + "px", outline:`${o.border_width}px solid ${rgba(o.border_color)}`,
    shadow: o.shadow_strength ? `0 4px 12px ${rgba(BLACK, o.shadow_strength / 100)}` : "none",
    divider:`${o.divider_width}px solid ${rgba([255, 215, 0], o.divider_opacity / 100)}`,
  };
  const warnings = [];
  for (const kind of ["now", "forecast"]) {
    const p = palette(o, kind);
    const colors = p.stops.map((c) => rgba(c, alpha));
    vars[kind + "-bg"] = `linear-gradient(${angles[o.gradient_direction]}deg, ${colors[0]}, ${colors[1]} 51%, ${colors[2]})`;
    vars[kind + "-foot"] = rgba(p.footer, alpha);
    for (const [role, color] of Object.entries(p.text)) vars[kind + "-" + role] = rgba(color);
    if (p.warnings.length) warnings.push(`Low contrast on ${kind.toUpperCase()} (${p.warnings.join(", ")}).`);
  }
  if (alpha < 1) warnings.push("Check text contrast against the dashboard behind translucent tiles.");
  const mode=preset(config), theme=config.follow_theme===true, clear=mode==="clear";
  if(mode==="gold" && o.text_mode==="auto"){
    for(const kind of ["now","forecast"]){
      if(o[kind+"_color"][0]<64&&o[kind+"_color"][1]<100&&o[kind+"_color"][2]<150) vars[kind+"-icon"]=rgba([255,215,0]);
    }
    if(o.now_color.join(",")==="7,26,64") vars["now-primary"]=rgba([255,215,0]);
  }
  if(theme || clear) {
    const ink="var(--primary-text-color, #202d3c)";
    const accent="var(--primary-color, #0085ca)";
    for(const k of ["now","forecast"]){
      vars[k+"-bg"]=clear?"transparent":"var(--ha-card-background, var(--card-background-color, #ffffff))";
      vars[k+"-foot"]=clear?"transparent":"var(--secondary-background-color, var(--card-background-color, #ffffff))";
      for (const [role] of roles) vars[k+"-"+role]=role==="icon"?accent:ink;
    }
    vars.shadow="none";
    vars.divider=vars.outline=clear?"none":"1px solid var(--divider-color, #8999aa)";
    warnings.length=0;
  }
  return { vars, warnings };
}

const DAY_MS = 86_400_000;
const GAP = 8;
const LOWEST_TILE = 72;
const WIDEST_TILE = 140;
const FORECAST_DAILY = 1;
const CARD_TYPE = "weather-tiles-card";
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

function instant(value) {
  const text = String(value ?? "").trim();
  let ms;
  if (typeof value === "number" || /^\d{10,13}$/.test(text)) {
    const n = Number(value);
    ms = n < 1e11 ? n * 1000 : n;
  } else if (/[T ]\d\d:\d\d.*(?:Z|[+-]\d\d:?\d\d)$/i.test(text)) {
    ms = Date.parse(text);
  }
  return Number.isFinite(ms) && ms > 0 && ms < 8.64e15 ? ms : null;
}

function homeCalendar(zone) {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
  });
  const keyFor = (ms) => {
    const parts = Object.fromEntries(format.formatToParts(ms).map(({ type, value }) => [type, value]));
    return `${parts.year}-${parts.month}-${parts.day}`;
  };
  const keyForValue = (value, utcMidnightIsDate = false) => {
    const text = String(value ?? "").trim();
    if (/^\d{4}-\d\d-\d\d(?:[T ]\d\d:\d\d(?::\d\d(?:\.\d+)?)?)?$/.test(text)) {
      return text.slice(0, 10);
    }
    if (utcMidnightIsDate && /^\d{4}-\d\d-\d\dT00:00(?::00(?:\.0+)?)?(?:Z|\+00:?00)$/i.test(text)) {
      return text.slice(0, 10);
    }
    const ms = instant(value);
    return ms === null ? null : keyFor(ms);
  };
  return { keyFor, keyForValue };
}

function presentation(hass, zone) {
  const locale = hass.locale || {};
  const language = locale.language || hass.language || "en-US";
  const formatter = (lang, options) => {
    try { return new Intl.DateTimeFormat(lang, options); }
    catch { return new Intl.DateTimeFormat("en-US", options); }
  };
  const timeMode = String(locale.time_format ?? "language").toLowerCase();
  const dateMode = String(locale.date_format ?? "language").toUpperCase();
  const time = formatter(timeMode === "system" ? undefined : language, {
    hour: "numeric", minute: "2-digit",
    timeZone: locale.time_zone === "local" ? undefined : zone,
    ...(["12", "12h"].includes(timeMode) ? { hourCycle: "h12" } :
      ["24", "24h"].includes(timeMode) ? { hourCycle: "h23" } : {}),
  });
  // A daily forecast is a calendar date. Do not shift it into the viewer's time zone.
  const dates = formatter(dateMode === "SYSTEM" ? undefined : language,
    { timeZone: "UTC", month: "numeric", day: "numeric" });
  const weekdays = formatter(language, { weekday: "short", timeZone: "UTC" });
  return {
    time: (ms) => time.format(ms).replace(/\s+/g, " "),
    date: (date) => {
      const order = dateMode.replace(/[^MDY]/g, "").replace(/([MDY])\1+/g, "$1");
      if (!["DMY", "MDY", "YMD", "YDM"].includes(order)) return dates.format(date);
      const parts = Object.fromEntries(dates.formatToParts(date).map((p) => [p.type, p.value]));
      const separator = dateMode.match(/[-./]/)?.[0] || (order === "YMD" ? "-" : "/");
      return (order.indexOf("D") < order.indexOf("M") ? [parts.day, parts.month] : [parts.month, parts.day]).join(separator);
    },
    weekday: (date) => weekdays.format(date).toLocaleUpperCase(weekdays.resolvedOptions().locale),
  };
}

// Locate the next home date even on 23-hour and 25-hour days.
export function nextMidnight(zone, now) {
  const calendar = homeCalendar(zone);
  const today = calendar.keyFor(now);
  let lo = Math.floor(now / 1000);
  let hi = lo + 36 * 3600;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (calendar.keyFor(mid * 1000) === today) lo = mid;
    else hi = mid;
  }
  return hi * 1000;
}

function staleAt(stamp, minutes, fallback, maximum) {
  const limit = setting(minutes, fallback, 0, maximum);
  return stamp !== null && limit > 0 ? stamp + limit * 60000 : Infinity;
}

function firstValidStamp(now, values) {
  return values.map(instant).find((ms) => ms !== null && ms <= now + 300_000) ?? null;
}

function dayHelper(entity, today, calendar) {
  if (!available(entity)) return null;
  const attrs = entity.attributes || {};
  const date = [attrs.measurement_date, attrs.date, attrs.observation_time,
    attrs.last_reset, entity.last_updated].map((value) => calendar.keyForValue(value)).find(Boolean);
  return date === today ? attrs : null;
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
  if (Math.round(speed) === 0 && !showGust) return "Calm";
  return `${dir ? dir + " " : ""}${Math.round(speed)}${showGust ? "G" + Math.round(gust) : ""} ${label[target] || target}`;
}

// One scene per condition. Palette and movement vary independently.
const dimensionalIcon=(()=>{
const PI=Math.PI,TAU=2*PI;
const fullPhase=(t,m=1,p=0)=>(t*m/6+p)%1;

const num=n=>Math.round(n*100)/100;
const move=(x,y)=>'translate('+num(x)+' '+num(y)+')';
const spin=(a,x=0,y=0)=>'rotate('+num(a)+' '+x+' '+y+')';
const zoom=z=>'scale('+num(z)+')';
const star='M0 -9Q1 -1 6 0Q1 1 0 9Q-1 1 -6 0Q-1 -1 0 -9Z';
let uid=0;
function rich(kind,clock=0,level=2,tone="original",size=27,trim=false,high=false){
 const adapt=tone!=="original", onLight=tone==="ink", middle=tone==="blue";
 const goldTrim=adapt&&trim&&!onLight, mono=adapt&&high;
 const ink=mono?"#07101e":"#214d78",ice=mono?"#ffffff":"#ddf7ff",warm=mono?"#24140a":"#984300";
 const edge=onLight?ink:goldTrim?"#ffda52":mono?"#ffffff":null;
 const cold=onLight?ink:goldTrim?"#ffdd62":middle||mono?"#ffffff":"#ddf7ff";
 const width=Math.min(7,Math.max(3.4,142/size))*(mono?1.2:1);
 const sunInk=onLight?warm:middle||mono?"#fff6c9":"#ffcb34";
 const gentle=level===1;
 const still=level===0?1.28:clock;
 const phase=(t,m=1,p=0)=>fullPhase(t,gentle?Math.max(1,Math.round(m*.36)):m,p);
 const wave=(t,m=1,p=0)=>Math.sin(TAU*phase(t,m,p));
 const sway=gentle?.34:1;
 const key='ic'+(++uid)+'_',defs=[],bindings=[];
 const url=id=>'url(#'+key+id+')';
 const stops=a=>a.map(([p,c,o=1])=>`<stop offset="${p}%" stop-color="${c}" stop-opacity="${o}"/>`).join('');
 const grad=(id,a,attr='x1="0" y1="0" x2="0.2" y2="1"')=>{defs.push(`<linearGradient id="${key+id}" ${attr}>${stops(a)}</linearGradient>`);return url(id)};
 const radial=(id,a,cx=.35,cy=.2,r=.8)=>{defs.push(`<radialGradient id="${key+id}" cx="${cx}" cy="${cy}" r="${r}">${stops(a)}</radialGradient>`);return url(id)};
 const path=(d,c,more="")=>`<path d="${d}" fill="${c}" ${more}/>`;
 const line=(d,c,w,more="")=>path(d,'none',`stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}`);
 const dot=(x,y,r,c,attr='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${attr}/>`;
 const group=(str,tr,opacity=1)=>`<g transform="${tr}" opacity="${opacity}">${str}</g>`;
 const anim=(str,fn)=>{
  const i=bindings.push(fn)-1,[tr,o=1,attrs={}]=fn(still);
  const ext=Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(" ");
  return `<g ${ext} data-p="${i}" transform="${tr}" opacity="${o}">${str}</g>`;
 };
 const each=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("");
 const halo=(name,c,o)=>radial(name,[[0,c,o],[44,c,o*.62],[100,c,0]],.5,.5,.5);
 const gold=grad("gold",[[0,"#fffeb2"],[42,"#ffdc30"],[100,"#ff9307"]]);
 const light=halo('glow','#ffd659',.8),mist=halo('mist','#a6d8ff',.5);
 const stellar=(x,y,z,p=0)=>anim(path(star,onLight?ink:'#ffed9c')+dot(0,0,3.1,onLight?ink:'white'),t=>[move(x,y)+zoom(z*(.82+.28*wave(t,2,p))),.74+.26*wave(t,2,p)]);
 function sun(x,y,z){
  const core=radial("core",[[0,'#fffeca'],[23,'#fff481'],[58,'#ffd130'],[82,'#ffac08'],[98,'#ff8400'],[100,'#ffcc18']],.35,.28,.78);
  const rays=each(12,i=>group(line('M0 -40L0 -'+(i%2?48:53),sunInk,adapt?7:5.6)+line('M-1 -41L-1 -'+(i%2?48:52),onLight?'#cd6400':'#fff390',2.2),spin(i*30)));
  const crown=each(12,i=>group(path('M-4 -29L0 -49L4 -29Z','#ffc52a'),spin(i*30+15),.4));
  return group(anim(dot(0,0,67,light),t=>[zoom(1+.07*wave(t,2)),.89+.11*wave(t,2)])+
    anim(crown,t=>[spin(gentle?-5*wave(t):-t*10)])+anim(rays,t=>[spin(gentle?7*sway*wave(t):t*10)])+
    dot(0,0,33,core,onLight?'stroke="'+warm+'" stroke-width="'+width+'"':'stroke="#ffda55" stroke-width="1.8"')+
    line('M-27 -7Q-20 -28 2 -28','#ffffce',3,'opacity=".7"')+
    anim(dot(-14,-15,13,halo('spec','#ffffff',.85)),t=>[move(3*sway*wave(t),-2*sway*wave(t)),.8+.2*wave(t,2)]),move(x,y)+zoom(z));
 }
 function moon(){
  const m=radial("moon",[[0,'#fffde2'],[57,'#fff5c9'],[83,'#b6daf8'],[100,'#799ad3']],.23,.4,.78);
  const body=path('M57 21C21 30 12 75 40 98C67 120 107 104 111 68C78 83 43 55 57 21Z',m,edge?'stroke="'+edge+'" stroke-width="'+width+'"':'stroke="#f6fbff" stroke-width="1.7"')+
    line('M49 27C33 34 24 53 28 69','#fffef8',3)+
    dot(41,58,6,'#b0bbee','opacity=".33"')+dot(51,74,3,'#a1b3da','opacity=".42"')+dot(66,89,7,'#b2bee4','opacity=".36"')+dot(63,78,2,'#9eb4dd','opacity=".48"');
  const tail=grad('tail',[[0,'#b3dbff',0],[100,'#fff']], 'x1="1" y1="0" x2="0" y2="1"');
  return dot(62,65,63,mist)+anim(body,t=>[spin(3*sway*wave(t),64,64)+move(0,2*sway*wave(t))])+stellar(85,32,1.45)+stellar(104,48,.75,.38)+stellar(67,12,.52,.6)+stellar(19,88,.48,.16)+
   anim(line("M24 -14L0 0",tail,1.6)+dot(0,0,1.5,"white"),t=>{let a=phase(t,1,.31);return [move(105-105*a,7+58*a),!gentle&&a<.4?Math.sin(a*PI/.4):0]});
 }
 const storm=kind.startsWith("lightning");
 const shade=storm?['#f1efff','#c9d5fe','#919ccf','#515b94']:['#fff','#f5fcff','#c8e0fa','#779ac7'];
 if(onLight){shade[1]='#e8f3ff';shade[2]='#9ac0e5';shade[3]='#5176a4'}
 const cloudBase=grad('base',[[0,shade[0]],[45,shade[1]],[80,shade[2]],[100,shade[3]]]);
 const puff=radial('puff',[[0,shade[0]],[35,shade[1],.86],[75,shade[2],.16],[94,shade[2],0]],.36,.32,.72);
 const underside=radial('under',[[0,'#334f92',.58],[100,'#396bb3',0]],.5,.5,.50);
 const rim=grad('rim',[[0,'#fff',.97],[70,'#e0fbff',.4],[100,'#bddbff',0]]);
 const bodyPath="M31 73C5 73 4 39 27 36C31 24 40 22 48 24C61 3 96 11 97 38C122 35 125 72 101 73Z";
 const cloudArt=`<ellipse cx="65" cy="74" rx="54" ry="9" fill="${underside}"/>`+path(bodyPath,cloudBase,'stroke="'+rim+'" stroke-width="1.9"')+
 dot(70,40,26,puff)+dot(41,40,15,puff)+dot(31,54,18,puff)+dot(100,56,16,puff)+
 path("M21 64C25 53 41 48 52 55C64 34 91 41 94 59C102 53 111 58 113 64C102 75 34 75 21 64Z",puff)+
 line('M50 24Q61 9 79 16M15 49Q18 40 29 39','#fff',2.4,'opacity=".78"')+
 (edge?line(bodyPath,edge,goldTrim?3.6:width):"");
 const vapor=(x,y,z,p=0,a=3)=>anim(cloudArt,t=>[move(x+a*sway*wave(t,1,p),y+1.7*sway*wave(t,2,p+.1))+zoom(z)]);
 function clouds(){
  const rear=group(cloudArt,'translate(14 -3) scale(.86)',.65);
  return anim(rear,t=>[move(-9*sway*wave(t),3*sway*wave(t,1,.37))])+vapor(1,20,1,.03,6);
 }
 function rain(n,wick=false){
  const drops=onLight?grad('drop',[[0,ink,.6],[41,ink],[100,'#003661']]):middle||mono||goldTrim?cold:grad('drop',[[0,'#53caff',.23],[64,'#40c6ff'],[98,'#cdffff']]);
  return each(n,i=>{
   const x=wick?(i%2?89:36)+((i%3)-1)*9:[27,70,49,93,36,80,58,103,45,89,65,99,60,75,31][i];
   const bold=(i%3)>0;
   const streak=adapt?line("M1 -14L0 0",drops,Math.max(5,width)):(path("M2 -17Q-5 -1 -1 1Q3 3 2 -17Z",drops)+dot(.2,-1,1.6,'#b5f9ff'));
   return anim(streak,t=>{
    const a=phase(t, (kind==='pouring'?11:7)+i%4,(i*.382+.07)%1);
    return [move(x-13*a,64+a*48)+spin(10)+zoom(bold?1.17:.85),num(Math.min(1,a*6,(1-a)*6)*(bold||adapt?1:.7))];
   });
  })
 }
 function snow(n,mix=false){
  const flake=each(6,i=>group(line('M0 0V-8M-3 -6L0 -3.4L3 -6',adapt?cold:'#e3faff',adapt?3.6:1.9),spin(i*60)));
  return each(n,i=>anim(i%2?dot(0,0,adapt?3.3:2.4,adapt?cold:'#c9faff'):flake,t=>{
    const a=phase(t,2+i%2,.15+i*.39),x=(mix?68:27)+(i*31%(mix?34:72));
    return [move(x+5*sway*wave(t,i%2+1,i*.21),65+48*a)+spin((gentle?30:120)*a)+zoom(i===2?1.07:.84),num(Math.min(1,6*a,(1-a)*6))];
  }));
 }
 function hail(){
  return each(7,i=>anim(dot(0,0,i%2?3.4:4.6,adapt?cold:cloudBase,adapt?'stroke="'+cold+'" stroke-width="1.4"':''),t=>{
   let a=phase(t,4+i%3,i*.385);
   return [move(30+i*11-9*a,a<.66?65+40*((a/.66)**2):105-9*Math.sin((a-.66)*PI/.34)),Math.min(1,7*a,(1-a)*6)];
  }));
 }
 function lightning(){
  const charge=t=>gentle?.27*(1+wave(t,1,-.14)):Math.pow(Math.max(0,wave(t,2,-.16)),8);
  const flash=anim(dot(64,72,42,light),t=>['',.11+.88*charge(t)]);
  const bolt="M61 53L44 85H61L52 114L86 75H68L81 53Z";
  return flash+path(bolt,gold,onLight?'stroke="'+warm+'" stroke-width="'+width+'" stroke-linejoin="round"':'stroke="#ffdc46" stroke-width="2" stroke-linejoin="round"')+anim(path(bolt,'#fff9cf'),t=>['',.09+.91*charge(t)])+
   anim(line("M62 56L49 82H65L58 101","#fffdec",2.4),t=>['',.5+.48*charge(t)]);
 }
 function winds(){
  const air=onLight||goldTrim||mono?cold:grad('air',[[0,'#c9f6ff',.06],[44,'#b0f2ff'],[100,'#feffff']],'x1="0" y1="0" x2="1" y2="0"');
  const streams=['M10 45H75C99 45 94 17 80 20Q69 21 70 31','M5 64H100C123 64 120 38 106 40Q99 41 99 48','M15 82H75C97 82 92 111 78 108Q68 106 69 97'];
  return streams.map((d,i)=>anim(line(d,air,adapt?Math.max(width,6.5):5),t=>[move(4*sway*wave(t,2,i*.3),1.7*sway*wave(t,3,i*.14))])+anim(line(d,onLight?'#478bbf':'white',2.8,'stroke-dasharray="19 170"'),t=>['',1,{'stroke-dashoffset':-189*phase(t,3+i,i*.2)}])).join('')+
   each(3,i=>anim(path("M-10 0 Q-3 -10 10 0 Q0 11 -10 0",gold)+line("M-9 0H6","#e39929",1),t=>{
    const a=phase(t,2+i%2,i*.358);
    return [move(7+111*a,29+i*31+9*sway*wave(t,3,i*.44))+spin((gentle?90:360)*a-30)+zoom(.78+i*.09),Math.min(1,a*6,(1-a)*6)];
   }));
 }
 function alertWeather(){
  const signal=grad('signal',[[0,'#fffab2'],[26,'#ffe35b'],[61,'#ffbf14'],[91,'#ff8914'],[100,'#ed5d0c']]);
  const outline="M56 24Q64 10 72 24L115 99Q122 111 108 111H20Q6 111 13 99Z";
  const symbols=path(outline,signal,onLight?'stroke="'+warm+'" stroke-width="'+(width+1)+'"':'stroke="#ffca38" stroke-width="2.8"')+
   line("M18 100L59 28Q64 19 69 28L100 82","#fff9ad",2.7,'opacity=".9"')+
   line("M22 106H106","#ffec86",2.3,'opacity=".66"')+
   path("M56 50Q56 43 64 43Q72 43 72 50L69 77Q68 81 64 81Q60 81 59 77Z","#162342")+
   dot(64,93,7,"#162342");
  const around=z=>move(64,71)+zoom(z)+move(-64,-71);
  const pulse=t=>(1+wave(t,2,-.17))*.5;
  const aura=anim(dot(64,68,65,halo('amber','#ffa026',.72)),t=>[around(.9+.15*pulse(t)),.45+.55*pulse(t)]);
  const ripple=each(2,i=>anim(line(outline,'#ffc44b',3.2),t=>{
    const a=phase(t,2,i*.5);
    return [around(.94+(gentle?.18:.29)*a),gentle?.36*(1-a):.9*(1-a)];
  }));
  const ray=each(3,i=>line("M0 -57L0 -65","#ffcf49",3.6,'transform="rotate('+(-49+i*17)+')"'));
  const sparks=anim(group(ray+group(ray,"scale(-1 1)"),move(64,74)),t=>[around(.9+.1*pulse(t)),(gentle?.32:.86)*pulse(t)]);
  const zip=anim(line(outline,"#ffffdf",3.1,'stroke-dasharray="36 274"'),t=>['',gentle?.42:.95,{'stroke-dashoffset':-310*phase(t,3)}]);
  return aura+ripple+sparks+anim(symbols,t=>[around(1+(gentle?.014:.047)*wave(t,2,-.42))])+zip;
 }
 function missing(disconnected){
  const edge=onLight?disconnected?'#172845':'#103e70':grad('edge',[[0,"#ffffff"],[42,disconnected?"#ebf1f7":"#bdefff"],[100,disconnected?"#acc1d7":"#59bdff"]]);
  const face=radial("face",[[0,disconnected?"#879bb4":"#328ad1"],[68,disconnected?"#415573":"#154783"],[100,disconnected?"#1e3051":"#071f46"]],.32,.18,.89);
  const outline=dot(64,64,46,"none",'stroke="'+edge+'" stroke-width="7" '+(disconnected?'stroke-dasharray="24.13 12" stroke-linecap="round"':''));
  const glint=line("M30 45Q42 24 68 26","white",2.5,'opacity=".52"');
  const sweep=anim(group(line("M64 18Q82 18 93 28","#ffffff",4.3),''),t=>[spin(360*phase(t,2),64,64),disconnected?0:.76]);
  const q=line("M48 51C48 29 83 29 81 52C80 65 63 62 63 76","#fff",10.5)+dot(63,92,5.8,'#fff');
  return dot(64,64,63,mist)+dot(64,64,onLight&&disconnected?38:45,face)+glint+(disconnected?anim(outline,t=>[spin(45*phase(t,3),64,64)]):outline)+sweep+
    anim(q,t=>[move(0,(gentle?.65:2.4)*wave(t,2))]);
 }


 let body;
 switch(kind){
  case 'sunny':body=sun(64,64,1);break;
  case 'clear-night':body=moon();break;
  case 'partlycloudy':body=sun(46,46,.75)+vapor(10,36,.97,0,6);break;
  case 'cloudy':body=clouds();break;
  case 'snowy':body=snow(8)+vapor(0,0,1);break;
  case 'hail':body=hail()+vapor(0,0,1);break;
  case 'snowy-rainy':body=rain(5,true)+snow(5,true)+vapor(0,0,1);break;
  case 'rainy':case 'pouring':body=rain(kind==="rainy"?8:15)+vapor(0,0,1);break;
  case 'lightning':case 'lightning-rainy':body=(kind==='lightning-rainy'?rain(8,true):'')+vapor(0,0,1)+lightning();break;
  case 'fog':body=vapor(3,3,.96)+each(3,i=>anim(line('M'+(19+i%2*9)+' '+(80+12*i)+'h82',cold,adapt?7:6),t=>[move(7*sway*wave(t,1+i%2,i*.35),0),.8+.2*wave(t,2,i*.35)]));break;
  case 'windy':body=winds();break;
  case 'windy-variant':body=vapor(12,-4,.83)+group(winds(),'translate(19 34) scale(.72)');break;
  case 'exceptional':body=alertWeather();break;
  case 'unknown':body=missing(false);break;
  case 'unavailable':body=missing(true);break;
  default:throw new Error('Unmapped condition '+kind);
 
 }
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" aria-hidden="true" class="rich"><defs>${defs.join('')}</defs>${body}</svg>`;
 return {svg,bindings};
}



  return rich;
})();

function skyState(value) {
  const key=String(value??"").trim().toLowerCase();
  return hasOwn(ICONS,key)||key==="exceptional"||key==="unavailable"?key:"unknown";
}
function skyFields(fields,config,value){
  const condition=fields.has("condition")?weatherLabel(value):"";
  if(!fields.has("icon")||!value)return {condition,icon:""};
  const key=skyState(value);
  if(config.icon_style==="dimensional")return {condition,icon:"svg",sky:key};
  return {condition,icon:skyIcon(value)};
}

function surfaceTone(rgb){
  const light=luminance(rgb);
  return light>.267?"ink":light>.069?"blue":"night";
}
function iconTone(config,current,backdrop){
  if(config.icon_contrast==="light")return "ink";
  if(config.icon_contrast==="dark")return "night";
  if(config.follow_theme || preset(config)==="clear")return surfaceTone(backdrop);
  const opts=styleOptions(config);
  const colors=palette(opts,current?"now":"forecast").stops;
  const stops=colors.map(c=>blend(backdrop,c,opts.background_opacity/100));
  return surfaceTone(stops.sort((a,b)=>luminance(b)-luminance(a))[0]);
}
// Read actual theme colors when available. Gradient and photo backgrounds may need a manual override.
function backdropFor(card,config){
  const base=card._hass?.themes?.darkMode?[25,28,32]:[255,255,255];
  if(typeof getComputedStyle!=="function")return base;
  function pixel(css){
    if(!css?.startsWith("rgb"))return null;
    const parts=css.match(/[\d.]+/g)?.map(Number);
    return parts?.length>=3?parts:null;
  }
  let background=base;
  for(let n=card;n;n=n.parentElement||n.getRootNode?.()?.host){
    const c=pixel(getComputedStyle(n).backgroundColor);
    if(c&&(c[3]??1)>.95){background=c.slice(0,3);break}
  }
  const clear=preset(config)==="clear";
  if(config.follow_theme&&!clear){
    const wx=card._rows.querySelector(".wx");
    const c=wx&&pixel(getComputedStyle(wx,"::before").backgroundColor);
    if(c)return blend(background,c.slice(0,3),c[3]??1);
  }
  return background;
}
function motionLevel(config,reduced){
  return reduced||config.icon_motion==="static"?0:config.icon_motion==="dynamic"?2:1;
}

// One clock per card, stopped when detached, hidden, offscreen or motion is disabled.
class SkyAnimator {
  constructor(card){
    this.card=card;
    this.parts=[];
    this.frame=0;
    this.tick=this.tick.bind(this);
    this.changed=()=>card._queueRender();
    this.visible=true;
  }
  connect(){
    this.motion=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
    this.motion?.addEventListener?.("change",this.changed);
    this.visible=true;
    if(globalThis.IntersectionObserver){
      this.viewport=new IntersectionObserver(([entry])=>{
        this.visible=entry.isIntersecting;
        this.schedule();
      });
      this.viewport.observe(this.card);
    }
    if(globalThis.MutationObserver){
      this.theme=new MutationObserver(this.changed);
      for(let node=this.card;node;node=node.parentElement||node.getRootNode?.()?.host)
        this.theme.observe(node,{attributes:true,attributeFilter:["class","style","theme","dark"]});
    }
    this.schedule();
  }
  disconnect(){
    this.viewport?.disconnect();
    this.theme?.disconnect();
    this.motion?.removeEventListener?.("change",this.changed);
    this.clear();
  }
  clear(){
    this.parts=[];
    this.schedule();
  }
  update(tiles,elements,config){
    this.parts=[];
    if(!tiles.some(t=>t.sky)){this.schedule();return}
    const level=motionLevel(config,this.motion?.matches);
    const size=styleOptions(config).icon_size;
    const backdrop=backdropFor(this.card,config);
    const tones=[false,true].map(now=>iconTone(config,now,backdrop));
    const mode=config.follow_theme?"theme":preset(config);
    const now=performance.now()/1000%6;
    tiles.forEach((tile,i)=>{
      if(!tile.sky)return;
      const host=elements[i].querySelector?.(".wx-symbol");
      if(!host)return;
      const tone=tones[Number(!!tile.current)];
      const signature=[tile.sky,tone,level,size,mode].join("/");
      if(host._wxKey!==signature){
        const {svg,bindings}=dimensionalIcon(tile.sky,now,level,tone,size,mode==="gold",mode==="contrast");
        host.innerHTML=svg;
        host._wxKey=signature;
        host._wxParts=level?Array.from(host.querySelectorAll("[data-p]"),n=>[n,bindings[+n.dataset.p]]):[];
      }
      this.parts.push(...host._wxParts);
    });
    this.schedule();
  }
  schedule(){
    const run=this.parts.length&&this.visible&&this.card.isConnected&&!this.card.ownerDocument.hidden&&!this.motion?.matches;
    if(!run&&this.frame){cancelAnimationFrame(this.frame);this.frame=0}
    if(run&&!this.frame&&globalThis.requestAnimationFrame)this.frame=requestAnimationFrame(this.tick);
  }
  tick(now){
    this.frame=0;
    this.schedule();
    if(!this.frame||now-this.last<(this.card._config.icon_motion==="dynamic"?33:60))return;
    this.last=now;
    const t=now/1000%6;
    for(const [el,calc] of this.parts){
      const [transform,opacity=1,attrs]=calc(t);
      if(transform&&el.getAttribute("transform")!==transform)el.setAttribute("transform",transform);
      const o=Math.round(opacity*100)/100;
      if(+el.getAttribute("opacity")!==o)el.setAttribute("opacity",String(o));
      if(attrs)for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(Math.round(v*100)/100));
    }
  }
}


function skyIcon(condition) {
  if (!condition || condition === "unknown" || condition === "unavailable") return "";
  if (condition === "exceptional") return "mdi:alert-circle-outline";
  return hasOwn(ICONS, condition) ? "mdi:weather-" + ICONS[condition] : "mdi:help-circle-outline";
}

// Each list entry is a row length. Short rows come first.
export function balancedRows(count, width, minimum = 84, gap = GAP) {
  if (count < 1) return [];
  const capacity = Math.max(1, Math.floor((width + gap) / (minimum + gap)));
  const rows = Math.ceil(count / capacity);
  const base = Math.floor(count / rows);
  const extra = count % rows;
  return Array.from({ length: rows }, (_, i) => base + (i >= rows - extra ? 1 : 0));
}

const CURRENT_KEYS = [...overrideKeys, "entity", "temperature_entity", "condition_entity", "wind_speed_entity",
  "wind_gust_entity", "wind_bearing_entity", "observed_high_entity", "observed_low_entity", "rain_today_entity"];
const forecastDays = config => setting(config.forecast_days, 7, config.show_current === false ? 1 : 0, 14);
const FORECAST_KEYS = ["forecast_entity", "forecast_weather_entity", "entity"];
const WATCHED = [...CURRENT_KEYS, "observation_time_entity", "forecast_entity",
  "forecast_weather_entity"];
const configured = (config) => config && WATCHED.some((key) => config[key]);

// Never infer attribute availability from the weather condition string.
function observations(state, config, units, today, calendar, now) {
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
    const reason=!selected||useSensor ? "" : !sensor ? "entity missing" :
      !available(sensor) ? String(sensor.state||"unavailable") :
      daily && !dayHelper(sensor,today,calendar) ? "not from today" :
      primary===null ? "invalid reading or unit" : "stale reading";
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
  const wind=visibleWind(windValues,shown,units.wind,units.wind);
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
      const single=detailsFor({now_elements:[id]},"now",merged,units,units.temperature)[0];
      sources[id].display=single?.[1];
    }
  }
  const details=detailsFor(config,"now",merged,units,tempUnit);
  const extras=detailsFor({now_elements:[...shown].filter(k=>k.startsWith("attr:"))},"now",a,units,tempUnit);
  if(extras.length)readings.details={source:config.entity,time:weatherTime,expires:deadline(weatherTime)};
  const values = Object.entries(readings).filter(([k])=>k==="details"||k==="condition"&&shown.has("icon")||
    shown.has(k)&&(!WINDS.includes(k)||shown.has("wind"))).map(([,r])=>r);
  const time = explicit ?? (shown.has("temperature")?readings.temperature?.time:null) ??
    (Math.max(0, ...values.map((r) => r.time || 0)) || readings.temperature?.time || null);
  const deadlines = [deadline(explicit), ...values.map((r) => r.expires)];
  sources.observation_time={value:time||null,source:explicit!==null?config.observation_time_entity:
      (readings.temperature?.time===time?readings.temperature.source:values.find(r=>r.time===time)?.source)||"",sensor:explicit!==null,
      reason:config.observation_time_entity&&explicit===null?"Invalid observation time. Using reading time.":""};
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
    rain: preferred.precipitation === "in" || preferred.length === "mi" ? "in" : "mm",
  };
  if (!configured(config)) return { tiles: [], temperatureUnit: units.temperature, hasForecast: false };
  const format = presentation(hass, zone);
  const steps = forecastDays(config);
  const map = new Map();
  for (const row of forecast?.rows || []) {
    const date = calendar.keyForValue(row?.datetime || row?.date, config.utc_midnight_is_date);
    if (date && usableRow(row,config) && !map.has(date)) map.set(date, row);
  }
  const current = observations(state, config, units, today, calendar, now);
  const { observedHigh, observedLow, time, rain, condition, wind, high, readings, expires: nextChange } = current;
  const temperature = (value, from) => convertTemperature(value, from || units.temperature, units.temperature);
  const tiles = [];
  const todayFields=fieldsFor(config,"now"), futureFields=fieldsFor(config,"forecast");
  if (config.show_current !== false) {
    const clock = time === null || config.show_time === false ? "" : format.time(time);
    let precip = "";
    if (rain !== null && units.rain === "in" && rain >= 0.01) precip = rain.toFixed(2) + "″";
    if (rain !== null && units.rain === "mm" && rain >= 0.254) precip = rain.toFixed(1) + " mm";
    tiles.push({
      key: "now", label: "NOW", stamp: clock, ...skyFields(todayFields,config,condition || (config.condition_entity||config.entity ?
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
      key, label: i === 0 ? "TODAY" : format.weekday(date),
      stamp: config.show_dates === false ? "" : format.date(date), ...skyFields(futureFields,config,data.condition),
      details:detailsFor(config,"forecast",data,units,source||units.temperature,forecast?.meta||attrs,format),
      high:futureFields.has("high")?high:null, low:futureFields.has("low")?low:null,
      precip: futureFields.has("precipitation_probability") && pop !== null && pop >= 0 && pop <= 100 ? Math.round(pop) + "%" : "",
      wind: visibleWind(data, futureFields, forecast?.windUnit || attrs.wind_speed_unit || units.wind, units.wind),
      stale: now >= expires, expires,
      path: i === 0 ? config.today_path : config.forecast_path,
    });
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
  return {tiles:visible, temperatureUnit:units.temperature,hasForecast:map.size>0,current,units};
}

function normalizedPath(path) {
  return typeof path === "string" && /^\/(?!\/)[^\\\s]*$/.test(path) ? path : null;
}

const degrees = (value) => value === null ? "" : Math.round(value) + "°";

function tileElement(doc, tile, unit, existing) {
  const path = normalizedPath(tile.path);
  const el = existing || doc.createElement(path ? "a" : "article");
  if (path) el.setAttribute("href", path);
  el.className = "wx-tile";
  const high = degrees(tile.high);
  const low = degrees(tile.low);
  const obs = degrees(tile.observedHigh ?? null);
  const range = !tile.current ? low : obs && low
    ? `<span class="wx-max">${obs}</span><span class="wx-slash"> / </span>${low}`
    : obs ? "High " + obs : low ? "Low " + low : "";
  const rangeLength = Math.max(1,obs.length + low.length + (obs&&low?3:obs?5:4));
  const mainFit = high.length >= 5 ? 29 : high.length === 4 ? 36 : 40;
  const titleFit = Math.min(19, (tile.stale || tile.stamp ? 90 : 130) / Math.max(1, tile.label.length));
  const stampFit = Math.min(10.5, (tile.current ? 78 : 64) / Math.max(1, tile.stamp.length));
  const timeOrDate = tile.stale
    ? '<span class="wx-stale" title="Last update is older than expected">STALE</span>'
    : tile.stamp ? `<span class="wx-time">${tile.stamp}</span>` : "";
  el.setAttribute("aria-label", [
    tile.label, tile.stamp, tile.stale ? "Data is stale" : "",
    tile.high === null ? "" : `${tile.current ? "Temperature" : "High"} ${Math.round(tile.high)} ${unit}`,
    tile.low === null ? "" : `Low ${Math.round(tile.low)} ${unit}`,
    tile.precip ? (tile.current ? "Rain " : "Precipitation chance ") + tile.precip : "",
    obs ? "Observed high " + obs : "", tile.condition || (tile.sky?weatherLabel(tile.sky)||tile.sky:""), ...tile.details.map(d=>d.join(" ")), tile.wind ? "Wind " + tile.wind : "",
  ].filter(Boolean).join(", "));
  const tracks=["minmax(0,24fr)"];
  const parts=[];
  function row(enabled,size,content) {
    if(!enabled)return;
    tracks.push(size);
    parts.push(content);
  }
  row(tile.icon||tile.precip,"minmax(0,26fr)",`<div class="wx-sky"><span class="wx-pair">${tile.icon ? `<span class="wx-symbol">${tile.sky?"":`<ha-icon icon="${tile.icon}"></ha-icon>`}</span>` : ""}${tile.precip ? '<span class="wx-pop">' + tile.precip + '</span>' : ''}</span></div>`);
  row(tile.condition,"17px",`<div class="wx-desc">${html(tile.condition)}</div>`);
  row(high,"minmax(0,32fr)",`<div class="wx-main">${high}</div>`);
  row(range,"minmax(0,17fr)",`<div class="wx-sub" style="--fit-sub:${Math.min(17,155/rangeLength)}cqw">${range}</div>`);
  const bar=tile.range;
  if(bar)row(true,"16px",`<div><div class="wx-track"><span style="left:${bar.left}%;width:${bar.width}%"></span>${bar.dot===null?"":`<i style="left:${bar.dot}%"></i>`}</div></div>`);
  for(const [label,value] of tile.details){
    row(true,"21px",`<div class="wx-detail"><span title="${html(label)}">${html(label)}</span><b title="${html(value)}">${html(value)}</b></div>`);
  }
  row(tile.wind,"minmax(0,21fr)",`<div class="wx-wind" style="--fit-wind:${Math.min(12.8,154/Math.max(1,tile.wind.length))}cqw">${tile.wind}</div>`);
  el.innerHTML = `
    <div class="wx-frame" style="--fit-main:${mainFit}cqw;--fit-title:${titleFit}cqw;--fit-stamp:${stampFit}cqw">
    <div class="wx ${tile.current?"wx-now":"wx-future"}" style="grid-template-rows:${tracks.join(" ")};--end:${tile.wind?-2:-1}" aria-hidden="true">
    <div class="wx-header${tile.stale?" wx-expired":""}">${html(tile.label)}${timeOrDate}</div>
    ${parts.join("")}</div></div>`;
  return el;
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

const ELEMENT = globalThis.HTMLElement ?? class {};

export class WeatherTilesCard extends ELEMENT {
  static get version() { return "0.3.3"; }
  static getConfigElement() {
    return document.createElement(CARD_TYPE + "-editor");
  }

  static getConfigForm() {
    return configForm();
  }

  static getStubConfig(hass) {
    const entities = Object.values(hass?.states || {}).filter((state) => state.entity_id?.startsWith("weather."));
    const entity = entities.find((state) => state.attributes?.supported_features & FORECAST_DAILY) ?? entities[0];
    return { entity: entity?.entity_id || "", forecast_days: 7, minimum_card_width: 84, icon_style:"dimensional" };
  }

  constructor() {
    super();
    this._sky = new SkyAnimator(this);
    this._feeds = new Map();
    this._tileCache = new Map();
    this._forecastStatus = "";
    this._width = 0;
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `<style>${STYLES}</style><ha-card>
      <div id="rows" role="group" aria-label="Weather forecast"></div>
      <p id="status" role="status" hidden></p>
      <div id="contrast-note" role="status" hidden></div>
    </ha-card>`;
    this._note = this.shadowRoot.getElementById("contrast-note");
    this._rows = this.shadowRoot.getElementById("rows");
    this._status = this.shadowRoot.getElementById("status");
  }

  setConfig(config) {
    if (!config || typeof config !== "object") throw new Error("Weather card configuration is required.");
    this._config = { ...config };
    const look = appearance(config);
    this._rows.className=[config.follow_theme===true?"theme":"",preset(config)==="clear"?"clear":""].join(" ");
    for (const [key, value] of Object.entries(look.vars)) this._rows.style.setProperty("--" + key, String(value));
    this._note.textContent = look.warnings.join(" ");
    this._note.hidden = !this.preview || !look.warnings.length;
    for (const key of WATCHED) this._config[key] = typeof config[key] === "string" ? config[key].trim() : "";
    this.toggleAttribute("manual-height", config.height_mode === "manual" && configured(this._config));
    this._queueRender();
  }

  set preview(value) {
    this._preview = Boolean(value);
    if (this._note) this._note.hidden = !this._preview || !this._note.textContent;
  }

  get preview() { return this._preview; }

  set hass(hass) {
    const previous = this._hass;
    this._hass = hass;
    if (!previous || previous.config !== hass.config || previous.connection !== hass.connection ||
        previous.themes !== hass.themes || previous.locale !== hass.locale || previous.language !== hass.language || WATCHED.some((key) => {
      const id = this._config?.[key];
      return id && previous.states[id] !== hass.states[id];
    })) this._queueRender();
  }

  connectedCallback() {
    this._sky.connect();
    this._width = this.getBoundingClientRect().width;
    this._resize = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      if (width !== this._width) {
        this._width = width;
        this._queueRender();
      }
    });
    this._resize.observe(this);
    this._onVisible = () => {
      this._sky.schedule();
      if (!this.ownerDocument.hidden) {
        this._midnight = undefined;
        this._queueRender();
      }
    };
    this.ownerDocument.addEventListener?.("visibilitychange", this._onVisible);
    this._queueRender();
  }

  disconnectedCallback() {
    this._sky.disconnect();
    this._resize?.disconnect();
    this.ownerDocument.removeEventListener?.("visibilitychange", this._onVisible);
    clearTimeout(this._clockTimer);
    this._clockTimer = undefined;
    this._disconnectForecast();
  }

  getGridOptions() {
    const manual = this._config?.height_mode === "manual";
    return { columns: "full", rows: manual ? 4 : "auto", min_columns: 3, min_rows: manual ? 2 : 1 };
  }

  getCardSize() {
    const tiles = this._lastTileCount ?? 1;
    const n = balancedRows(tiles, this._width, this._minimumWidth, this._gap).length;
    const extra = (this._status.offsetHeight || 0);
    return Math.max(1, Math.ceil((n * this._tileHeight + Math.max(0, n - 1) * this._rowGap + extra) / 50));
  }

  get _gap() { return setting(this._config?.column_gap, GAP, 0, 32); }
  get _rowGap() { return setting(this._config?.row_gap, GAP, 0, 32); }
  get _tileHeight() {
    const size = this._config?.tile_size;
    const base=size==="custom"?setting(this._config.tile_height,120,80,320):
      hasOwn(HEIGHTS,size)?HEIGHTS[size]:HEIGHTS.standard;
    return base+(this._expanded||0);
  }

  get _minimumWidth() {
    return setting(this._config?.minimum_card_width, 84, LOWEST_TILE, WIDEST_TILE);
  }

  _disconnectForecast() {
    for (const feed of this._feeds.values()) this._release(feed);
    this._feeds.clear();
    this._forecast = undefined;
    this._forecastStatus = "";
  }

  _release(feed) {
    feed.closed = true;
    if (feed.unsubscribe) Promise.resolve().then(() => feed.unsubscribe()).catch(() => {});
  }

  _subscribe(id, connection) {
    const feed = { status: "Loading daily forecast…" };
    this._feeds.set(id, feed);
    Promise.resolve().then(() => {
      if (feed.closed) return;
      return connection.subscribeMessage((event) => {
        if (feed.closed) return;
        feed.data = { rows: Array.isArray(event?.forecast) ? event.forecast : [],
          issued: event?.issued_at ?? event?.generated_at };
        feed.status = "";
        this._queueRender();
      }, { type: "weather/subscribe_forecast", entity_id: id, forecast_type: "daily" });
    }).then((unsubscribe) => {
      if (feed.closed) return unsubscribe?.();
      feed.unsubscribe = unsubscribe;
    }).catch(() => {
      if (feed.closed) return;
      feed.retryAt = Date.now() + 60_000;
      feed.failedState = this._hass.states[id];
      feed.status = "Could not load the daily forecast. Check the selected weather entity.";
      this._queueRender();
    });
    return feed;
  }

  // Prefer one complete dated feed. Keep higher-priority subscriptions listening for recovery.
  _syncForecast(now) {
    const { _config: config, _hass: hass } = this;
    if (!forecastDays(config)) return this._disconnectForecast();
    const connection = hass.connection;
    if (connection !== this._connection) this._disconnectForecast();
    this._connection = connection;
    const calendar = homeCalendar(hass.config?.time_zone || "UTC");
    const today = calendar.keyFor(now);
    const end = Date.parse(today) + DAY_MS * forecastDays(config);
    const usable = (data) => data?.rows?.some((row) => {
      const key = calendar.keyForValue(row?.datetime || row?.date, config.utc_midnight_is_date);
      return key && key >= today && Date.parse(key) < end && usableRow(row,config);
    });
    const sensor = config.forecast_entity && sensorForecast(hass.states[config.forecast_entity]);
    let chosen = usable(sensor) ? sensor : undefined;
    const keep = new Set();
    let status = "";
    for (const id of new Set([config.forecast_weather_entity, config.entity])) {
      if (chosen || !id) continue;
      const weather = hass.states[id];
      const attrs = weather?.attributes || {};
      let feed = this._feeds.get(id);
      if (feed?.retryAt && (now >= feed.retryAt || weather !== feed.failedState)) {
        this._release(feed);
        this._feeds.delete(id);
        feed = undefined;
      }
      if (!weather && !feed) {
        status = status || "The selected forecast provider is unavailable.";
        continue;
      }
      const flags = attrs.supported_features;
      if (!feed && typeof flags === "number" && !(flags & FORECAST_DAILY)) {
        status = status || "This weather entity does not provide a daily forecast.";
        continue;
      }
      if (!connection) continue;
      keep.add(id);
      feed = feed || this._subscribe(id, connection);
      if (attrs.temperature_unit) feed.temperatureUnit = attrs.temperature_unit;
      if (attrs.wind_speed_unit) feed.windUnit = attrs.wind_speed_unit;
      if (usable(feed.data)) chosen = { ...feed.data, temperatureUnit: feed.temperatureUnit, windUnit: feed.windUnit, meta:attrs };
      else status = status || feed.status;
    }
    for (const [id, feed] of this._feeds) {
      if (!keep.has(id)) {
        this._release(feed);
        this._feeds.delete(id);
      }
    }
    this._forecast = chosen;
    this._forecastStatus = chosen ? "" : status;
  }

  _queueRender() {
    if (this._queued) return;
    this._queued = true;
    queueMicrotask(() => {
      this._queued = false;
      if (this.isConnected) this._render();
    });
  }

  _render() {
    clearTimeout(this._clockTimer);
    this._clockTimer = undefined;
    const config = this._config;
    const hass = this._hass;
    if (!hass || !configured(config)) {
      this._disconnectForecast();
      this._sky.clear();
      this._rows.replaceChildren();
      this._status.hidden = this._note.hidden = true;
      this._status.textContent = "";
      this._lastTileCount = 0;
      this._tileCache.clear();
      this._layout = undefined;
      return;
    }
    const now = Date.now();
    const doc = this.ownerDocument;
    const zone = hass.config?.time_zone || "UTC";
    if (zone !== this._zone || !this._midnight || now >= this._midnight) {
      this._zone = zone;
      this._midnight = nextMidnight(zone, now);
    }
    let wake = this._midnight;
    this._syncForecast(now);
    for (const feed of this._feeds.values()) if (feed.retryAt) wake = Math.min(wake, feed.retryAt);
    const { tiles, temperatureUnit, hasForecast } = weatherTiles(hass, config, this._forecast, now);
    this._expanded=Math.max(0,...tiles.map(t=>t.details.length*21+(t.range?16:0)+(t.condition?17:0)));
    this._rows.style.setProperty("--expanded",this._expanded+"px");
    // Keep links and unchanged icon nodes alive while temperatures or timestamps change.
    const cache = new Map();
    const elements = tiles.map((tile) => {
      if (tile.expires > now) wake = Math.min(wake, tile.expires);
      const prior = this._tileCache.get(tile.key);
      const signature = JSON.stringify([tile, temperatureUnit]);
      const path = normalizedPath(tile.path);
      const element = prior?.signature === signature ? prior.element :
        tileElement(doc, tile, temperatureUnit, prior?.path === path ? prior?.element : undefined);
      cache.set(tile.key, { signature, element, path });
      return element;
    });
    this._tileCache = cache;
    this._lastTileCount = tiles.length;
    const gap = this._gap;
    const counts = balancedRows(tiles.length, this._width, this._minimumWidth, gap);
    const longest = Math.max(1, ...counts);
    const maxWidth = setting(config.maximum_card_width, WIDEST_TILE, this._minimumWidth, 360);
    const style = this._rows.style;
    // With no fixed parent (e.g. masonry), keep the chosen preset as the natural height.
    const between = Math.max(0, counts.length - 1) * this._rowGap;
    style.setProperty("--preferred-height", counts.length * this._tileHeight + between + "px");
    style.setProperty("--minimum-height", counts.length * (80+this._expanded) + between + "px");
    style.setProperty("--column-gap", gap + "px");
    style.setProperty("--row-gap", this._rowGap + "px");
    style.setProperty("--tile-max", maxWidth + "px");
    style.setProperty("--tile-height", this._tileHeight + "px");
    style.setProperty("--tile-width", `calc((100% - ${(longest - 1) * gap}px) / ${longest})`);
    const layout = JSON.stringify([counts, tiles.map((t) => [t.key, normalizedPath(t.path)])]);
    if (layout !== this._layout) {
      const focused = this.shadowRoot.activeElement;
      this._layout = layout;
      let start = 0;
      this._rows.replaceChildren(...counts.map((count) => {
        const row = doc.createElement("div");
        row.className = "wx-row";
        row.append(...elements.slice(start, start + count));
        start += count;
        return row;
      }));
      if (focused && elements.includes(focused)) focused.focus({ preventScroll: true });
    }
    this._sky.update(tiles,elements,config);
    let status = "";
    if (forecastDays(config) && FORECAST_KEYS.some((key) => config[key]) && !hasForecast) {
      status = this._forecastStatus || "No dated forecast is available.";
    }
    if (this._status.textContent !== status) this._status.textContent = status;
    this._status.hidden = !status;
    // The time shown is the observation time. Only wake for a change in meaning.
    this._clockTimer = setTimeout(() => this._queueRender(), Math.max(20, wake - Date.now() + 10));
  }
}

// Flatten groups so existing dashboards and YAML keep their original keys.
function configForm() {
  const labels = new Map();
  const helpers = new Map();
  function field(name, label, selector, initial, help) {
    labels.set(name, label);
    if (help) helpers.set(name, help);
    return { name, selector, ...(initial !== undefined ? { default: initial } : {}) };
  }
  const group = (name, title, schema) => {
    labels.set(name, title);
    return { name, type: "expandable", flatten: true, title, schema };
  };
  const entity = (name, label, domain, help) =>
    field(name, label, { entity: { filter: [{ domain }] } }, undefined, help);
  const toggle = (name, label, initial, help) => field(name, label, { boolean: {} }, initial, help);
  const number = (name, label, min, max, initial, help) =>
    field(name, label, { number: { min, max, step: 1, mode: "slider" } }, initial, help);
  const choice = (name, label, initial, choices, help) =>
    field(name, label, { select: { mode: "dropdown",
      options: Object.entries(choices).map(([value, label]) => ({ value, label })) } }, initial, help);
  const readings = ["sensor", "input_number"];
  const path = (name, label) => field(name, label, { text: {} }, undefined, "Local path, e.g. /dashboard-home/weather");
  const schema = [
    entity("entity", "Weather entity", "weather", "Optional primary weather provider. You can use individual sensors alone."),
    number("forecast_days", "Forecast days including today", 0, 14, 7, "Choose 0 for NOW only."),
    toggle("show_current", "Show NOW", true),
    group("current_conditions", "Current conditions", [
      entity("temperature_entity", "Temperature", readings, "Optional sensors take priority. Missing readings fall back to the weather provider."),
      entity("condition_entity", "Sky condition override", ["sensor","input_select","input_text"], "Use a Home Assistant condition such as sunny or partlycloudy."),
      ...NOW_DETAILS.map(k=>entity(k+"_entity",FIELD_NAMES[k],readings)),
      entity("wind_speed_entity", "Wind speed", readings),
      entity("wind_gust_entity", "Wind gust", readings),
      entity("wind_bearing_entity", "Wind direction", [...readings,"input_select","input_text"], "Degrees or compass points such as WNW."),
      entity("observation_time_entity", "Observation timestamp", "sensor", "A timestamp with a time zone or Unix seconds."),
    ]),
    group("forecast_sources", "Forecast", [
      entity("forecast_weather_entity", "Forecast weather provider", "weather", "Optional. Falls back to the primary weather provider."),
      entity("forecast_entity", "Daily forecast sensor", "sensor", "A dated daily list takes priority over both weather providers."),
      toggle("utc_midnight_is_date", "Use the date of midnight UTC forecasts without conversion", false),
    ]),
    group("layout", "Layout", [
      toggle("show_time", "Show observation time", true),
      toggle("show_dates", "Show forecast dates", true),
      choice("height_mode", "Card height", "auto", { auto: "Automatic", manual: "Manual (Sections)" },
        "Automatic follows the number of tile rows. For manual resizing, save and reopen Layout."),
      choice("tile_size", "Tile height", "standard", {
        compact: "Compact · 96 px", standard: "Standard · 120 px", large: "Large · 152 px",
        extra_large: "Extra large · 184 px", custom: "Custom",
      }, "Used when the dashboard gives the card automatic height."),
      { ...number("tile_height", "Custom tile height (px)", 80, 320, 120),
        visible: { field: "tile_size", value: "custom" } },
      number("minimum_card_width", "Minimum tile width (px)", 72, 140, 84, "Smaller values fit more tiles in each row."),
      number("maximum_card_width", "Maximum tile width (px)", 72, 360, 140, "At least the minimum width is used."),
      number("column_gap", "Space between tiles (px)", 0, 32, 8),
      number("row_gap", "Space between rows (px)", 0, 32, 8),
    ]),
    ...APPEARANCE.map(([key, title, fields]) => group(key, title, fields.map((item) => {
      const { name, label, selector, initial, visible } = item;
      const description = selector.select?.options.find((opt) => opt.value === initial)?.label ??
        (selector.color_rgb ? "#" + initial.map((c) => c.toString(16).padStart(2, "0")).join("") :
          selector.boolean ? (initial ? "On" : "Off") : initial + " " + selector.number.unit_of_measurement);
      const help = name === "background_opacity" ? " Check contrast on the actual dashboard." :
        name === "text_mode" ? " Automatic aims for 4.5:1 on opaque tiles. Check custom colors in the preview." : "";
      return { ...field(name, label, selector, initial, "Default · " + description + help),
        ...(visible ? { visible } : {}) };
    }))),
    group("observations", "Daily observations", [
      entity("observed_high_entity", "Today’s observed high", readings),
      entity("observed_low_entity", "Today’s observed low", readings),
      entity("rain_today_entity", "Rain today", readings),
      toggle("adjust_high", "Raise TODAY’s high when observed", true),
      toggle("adjust_low", "Lower TODAY’s low when observed", true),
    ]),
    group("navigation", "Navigation", [
      path("now_path", "NOW dashboard path"), path("today_path", "TODAY dashboard path"),
      path("forecast_path", "Later days dashboard path"),
    ]),
    group("advanced", "Advanced", [
      number("now_stale_minutes", "Observation age limit (minutes)", 0, 180, 60, "Zero disables the STALE label."),
      number("forecast_stale_minutes", "Forecast age limit (minutes)", 0, 1440, 360, "Requires an issue time. Zero disables the STALE label."),
    ]),
  ];
  return { schema, computeLabel: (item) => labels.get(item.name), computeHelper: (item) => helpers.get(item.name) };
}

const keys=n=>n.split(' '), colors=keys('primary secondary precip').flatMap(r=>['now_'+r+'_color','forecast_'+r+'_color']);
const groups=[
['Weather','general','General','☀','entity forecast_days show_current'],
['Weather','current','Current conditions','◉','temperature_entity condition_entity wind_speed_entity wind_gust_entity wind_bearing_entity observation_time_entity'],
['Weather','more','More station readings','◈',overrideKeys.join(' ')],
['Weather','daily','Daily observations','↕','observed_high_entity observed_low_entity rain_today_entity adjust_high adjust_low'],
['Weather','forecast','Forecast','◷','forecast_weather_entity forecast_entity utc_midnight_is_date'],
['Appearance','layout','Layout and spacing','▦','height_mode tile_size tile_height minimum_card_width maximum_card_width column_gap row_gap show_time show_dates'],
['Appearance','bg','Backgrounds and gradients','◩','now_color forecast_color gradient_strength gradient_direction gradient_angle background_opacity'],
['Appearance','type','Text and typography','Aa','text_mode link_colors heading_size heading_weight temperature_size temperature_weight stamp_size secondary_size precip_size support_weight '+colors.join(' ')],
['Appearance','icon','Weather icons','☁','icon_style icon_motion icon_contrast icon_size icon_gap now_icon_color forecast_icon_color'],
['Appearance','edges','Borders and shadows','◯','corner_radius border_width border_color shadow_strength'],
['Appearance','footer','Wind footer','≋','wind_size footer_mode now_footer_color forecast_footer_color now_wind_color forecast_wind_color divider_width divider_opacity'],
['Behavior','paths','Navigation','↗','now_path today_path forecast_path'],
['Behavior','age','Data freshness','◴','now_stale_minutes forecast_stale_minutes']
].map(([tab,id,title,glyph,k])=>({tab,id,title,glyph,list:keys(k)}));
const styleKeys=groups.filter(g=>g.tab==='Appearance'&&g.id!=='layout').flatMap(g=>g.list);

// The editor owns a draft. Home Assistant owns saving, cancelling and the live preview.
const schema = configForm();
const controls = Object.fromEntries(schema.schema.flatMap(g => g.schema || [g]).map(f => [f.name, f]));
const defaults = Object.fromEntries(Object.values(controls).map(f => [f.name, f.default ?? ""]));
const hex = rgb => "#" + rgb.map(x => x.toString(16).padStart(2, "0")).join("").toUpperCase();
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const names = {
  entity:"Primary weather provider", forecast_days:"Forecast days (0 for NOW only)", now_stale_minutes:"Current observations",
  forecast_stale_minutes:"Forecast", minimum_card_width:"Minimum tile width", maximum_card_width:"Maximum tile width",
  tile_height:"Custom height", column_gap:"Column gap", row_gap:"Row gap", text_mode:"Text and icon colors",
};
const hints = {
  general:"Choose a weather provider or use individual sensors below.",
  current:"Each sensor overrides one reading. Sky condition supplies the icon and condition text. Missing readings fall back to the provider.",
  more:"Choose individual station sensors here. Under Elements → NOW, select which readings to show. Rain today is a separate daily total.",
  daily:"Use the warmer high or colder low for TODAY, even with NOW hidden.",
  forecast:"Daily sensor first, then the forecast provider, then the primary provider.",
  layout:"Manual height uses the dashboard Layout tab in Sections.",
  type:"Automatic colors adapt to each background. Custom unlocks individual color controls.",
  icon:"Dimensional icons use the tile background for contrast and respect reduced motion. Choose Classic to use custom icon colors.",
  footer:"Wind text follows the mode in Text and typography.",
  paths:"Use local paths such as /dashboard-home/weather.",
  age:"Turn off a limit to disable its STALE label. Forecasts need an issue time.",
};
const duration = m => !m ? "Off" : m % 60 ? m + " min" : m / 60 + " hr";

function editorValues(config) {
  const values = { ...defaults, ...config, ...styleOptions(config) };
  for (const [key, field] of Object.entries(controls)) {
    const spec = field.selector.number;
    if (spec) values[key] = Math.max(spec.min, Math.min(spec.max, numeric(values[key]) ?? defaults[key]));
  }
  return values;
}

function visibleField(key, v) {
  if (key === "icon_motion"||key === "icon_contrast")return v.icon_style==="dimensional";
  if (key.endsWith("_icon_color")&&v.icon_style==="dimensional")return false;
  if (key === "gradient_angle") return v.gradient_strength > 0 && v.gradient_direction === "custom";
  if (key === "gradient_direction") return v.gradient_strength > 0;
  if (key === "border_color") return v.border_width > 0;
  if (key === "divider_opacity") return v.divider_width > 0;
  if (key === "show_time") return v.show_current;
  if (key === "tile_size") return v.height_mode === "auto";
  if (key === "tile_height") return v.height_mode === "auto" && v.tile_size === "custom";
  if (key.endsWith("_footer_color")) return v.footer_mode === "custom";
  if (key === "link_colors") return v.text_mode === "custom";
  if (/^(now|forecast)_.+_color$/.test(key)) return v.text_mode === "custom" && (!v.link_colors || key.startsWith("now"));
  return true;
}

function summary(g, v) {
  const count = g.list.filter(k => v[k]).length;
  return {
    general: (v.entity || "Individual sensors") + (v.forecast_days ? " · " + v.forecast_days + (v.forecast_days === 1 ? " day" : " days") : " · NOW only"),
    current: count + " sensor overrides", more: count + " sensor overrides",
    daily: [v.observed_high_entity && "High", v.observed_low_entity && "Low", v.rain_today_entity && "Rain"].filter(Boolean).join(" · ") || "No daily sensors",
    forecast: v.forecast_entity || v.forecast_weather_entity || v.entity || "No source",
    layout: (v.height_mode === "auto" ? "Automatic" : "Manual") + " · " + String(v.tile_size).replace("_"," ") + " · " + v.column_gap + " px gap",
    bg: v.gradient_strength + "% gradient · " + v.background_opacity + "% opacity",
    type: ({auto:"Automatic",contrast:"High contrast",custom:"Custom"})[v.text_mode] + " · " + v.temperature_size + " px temperature",
    icon: (v.icon_style==="dimensional"?"Dimensional · "+v.icon_motion:"Classic")+" · "+v.icon_size+" px",
    edges: v.corner_radius + " px corners · " + v.border_width + " px border",
    footer: (v.footer_mode === "auto" ? "Automatic" : "Custom") + " · " + v.wind_size + " px wind",
    paths: count + " destinations", age: duration(v.now_stale_minutes) + " · " + duration(v.forecast_stale_minutes),
  }[g.id];
}

const EDITOR_CSS = `
:host{display:block;color:var(--primary-text-color);--ink:var(--primary-text-color,#071a40);
--muted:var(--secondary-text-color,#536882);--rule:var(--divider-color,#d9e2ec);--accent:#0085ca;
--badge:#071a40;--symbol:#fff;--active-symbol:#ffd700;
--paper:var(--card-background-color,#fff);font:inherit}
@media(prefers-color-scheme:dark){:host(:not([data-theme])){--badge:#0085ca;--symbol:#fff;--active-symbol:#fff}}
:host([data-theme="dark"]){--badge:#0085ca;--symbol:#fff;--active-symbol:#fff}
*{box-sizing:border-box}nav,.tools,.line,.head,.pair{display:flex;gap:8px;align-items:center}
nav{background:var(--secondary-background-color,#edf3fa);padding:4px;border-radius:12px;gap:3px}
nav button{flex:1;padding:10px 2px}button,select,input{font:inherit;color:var(--ink);accent-color:var(--accent)}
button,select,summary,input[type=range],input[type=color],input[type=checkbox]{cursor:pointer}
button{border:0;border-radius:9px;background:transparent;color:var(--primary-color,#0076b6);font-size:14px;font-weight:600;padding:8px}
button:hover{background:var(--secondary-background-color,#edf3fa)}button:disabled{opacity:.45;cursor:default}
nav button{color:var(--ink)}nav button[aria-pressed=true]{background:var(--badge);color:var(--symbol);box-shadow:inset 0 -3px #ffd700}
details{margin:10px 0;border-radius:14px;border:1px solid var(--rule);background:var(--paper)}
details[open]{border-color:var(--accent)}summary{display:flex;align-items:center;gap:12px;list-style:none;padding:14px;font-weight:600}
summary::-webkit-details-marker{display:none}summary:after{content:"";width:7px;height:7px;transform:rotate(45deg);border:solid var(--muted);border-width:0 2px 2px 0;margin-left:auto}
details[open] summary:after{transform:rotate(225deg)}small,p{display:block;color:var(--muted);font-size:13px;font-weight:400;overflow-wrap:anywhere;line-height:1.45}
small{margin-top:3px}summary span{min-width:0}.glyph{background:var(--badge);color:var(--symbol);display:grid;place-items:center;width:35px;height:35px;flex:none;border-radius:10px;font-size:17px}
details[open] .glyph{color:var(--active-symbol);box-shadow:inset 0 -3px #ffd700}.body{padding:0 14px 8px}.field{padding:11px 0;border-top:1px solid var(--rule)}
.head,.tools{justify-content:space-between}.head{min-height:32px;font-size:14px;font-weight:500}
.line{margin-top:5px}.line>*{min-width:0}input,select{border:1px solid var(--rule);background:var(--paper);padding:8px;border-radius:8px}
input[type=number]{width:78px;text-align:right}input[type=range]{flex:1;width:0;margin:0;padding:0;height:32px}
input[type=color]{width:64px;height:38px;padding:2px}.hex{width:110px;font-family:monospace}
select,ha-form,.wide{width:100%;min-width:0}.head label{flex:1}input[type=checkbox]{width:38px;height:23px;flex:none;appearance:none;border:0;background:#8392a2;border-radius:20px;padding:3px}
input:checked[type=checkbox]{background:#0085ca}input[type=checkbox]:before{content:"";display:block;border-radius:50%;background:white;width:17px;height:17px}
input:checked[type=checkbox]:before{transform:translateX(15px)}.pair span{border-radius:8px;padding:8px;font-weight:600}
.end{text-align:right}.reset{font-size:13px}.reset:hover{text-decoration:underline}
[hidden]{display:none!important}:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.tools{margin:6px 0}.tools small{max-width:78%}.note{color:var(--warning-color,#ac5710)}
nav{display:flex;flex-wrap:wrap;gap:3px}nav button{flex:1 0 78px}
nav button{font-size:13px;min-width:0;padding:11px 0}
input[type=checkbox]{-webkit-appearance:none;flex-shrink:0}
.glyph{margin-right:6px}
.switchline{display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;padding:12px;border-top:1px solid var(--rule);font-size:14px;overflow-wrap:anywhere}
#panels>.switchline{border:none;border-radius:12px;background:var(--secondary-background-color,#eef4fa);font-weight:600}
.presets,.choose{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:10px 0}
.presets button,.choose button{color:var(--ink);border:1px solid var(--rule);position:relative}
.presets button{padding:10px;text-align:left}
.presets b{display:block;margin-top:6px}
.presets span{display:inline-block;margin-right:4px;font-size:17px;line-height:2;padding:0 9px;border-radius:7px}
.presets [aria-pressed=true],.choose [aria-pressed=true]{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}
.presets [aria-pressed=true]::after{content:"✓";position:absolute;right:6px;top:6px;background:var(--accent);color:white;width:18px;text-align:center;border-radius:50%}
.reading{padding:12px 0;border-top:1px solid var(--rule);overflow-wrap:anywhere;font-size:14px}
.reading>div{display:flex;justify-content:space-between;flex-wrap:wrap;gap:5px}
.reading span{font-size:12px;color:var(--primary-color,#0872a4);font-weight:600}
summary>small{margin-left:12px}
`;

function discover(rows){
  return [...new Set(rows.flatMap(row=>Object.keys(row||{}).filter(k=>extraKey(k)&&textValue(row[k]))))].sort();
}
class WeatherEditor extends ELEMENT {
  constructor() {
    super();
    this.attachShadow({mode:"open"});
    this.tab = "Weather";
    this.open = new Set(["general","age","now-group-0","forecast-group-0"]);
    this.kind="now";
    this.history = [];
    this.ages = {};
    this.pickers = [];
    this.$ = id => this.shadowRoot.getElementById(id);
  }
  set hass(value) {
    this._hass = value;
    const mode = value?.themes?.darkMode;
    const theme = typeof mode === "boolean" ? (mode ? "dark" : "light") : "";
    if (theme !== this.editorTheme) {
      this.editorTheme = theme;
      if (theme) this.setAttribute("data-theme", theme);
      else this.removeAttribute?.("data-theme");
    }
    for (const picker of this.pickers) picker.hass = value;
    if (this.config && !this.ready && value) this.render();
    else if(this.ready&&value&&this.tab==="Sources")this.sourcesPanel();
    else if(this.ready&&value&&this.tab==="Elements"){
      const provider=value.states?.[this.config.entity];
      const daily=value.states?.[this.config.forecast_entity]?.attributes?.daily;
      const ids=this.kind==="now"?discover([provider?.attributes]):discover(Array.isArray(daily)?daily:[]);
      if(!equal(ids,this.availableExtras)){this.availableExtras=ids;this.render()}
      else this.watchExtras();
    }
  }
  setConfig(config) {
    if (equal(config, this.config)) return;
    if (this.config) {
      this.history = [];
      this.last = "";
      this.ages = {};
    }
    this.config = { ...config };
    this.values = editorValues(config);
    if (this._hass) this.render();
  }
  emit() {
    this.dispatchEvent(new CustomEvent("config-changed", {
      detail:{config:{...this.config}}, bubbles:true, composed:true,
    }));
  }
  change(patch, key = "", message = "") {
    const next = { ...this.config };
    // Retire the two obsolete source keys on the first saved edit.
    delete next.alert_entity;
    delete next.secondary_alert_entity;
    // Convert legacy group bypasses only when the corresponding styles are edited.
    if (Array.isArray(next.default_styles) && Object.keys(patch).some(k => styleKeys.includes(k))) {
      for (const [group,,list] of APPEARANCE) {
        if (next.default_styles.includes("all") || next.default_styles.includes(group)) {
          for (const field of list) delete next[field.name];
        }
      }
      delete next.default_styles;
    }
    for (const [name, value] of Object.entries(patch)) {
      if (value == null || value === "" || equal(value, PRESETS[preset(next)][2][name] ?? defaults[name])) delete next[name];
      else next[name] = value;
    }
    if (equal(this.config, next)) return;
    if (!key || key !== this.last || Date.now() - this.time > 1200) {
      this.history.push(this.config);
      if (this.history.length > 40) this.history.shift();
    }
    this.last = key;
    this.time = Date.now();
    this.config = next;
    this.values = editorValues(next);
    this.emit();
    if (key) this.refresh();
    else this.render();
    if (message) this.$("message").textContent = message;
  }
  undo() {
    if (!this.history.length) return;
    this.last = "";
    this.config = this.history.pop();
    this.values = editorValues(this.config);
    this.emit();
    this.render();
  }
  edit(key, value, continuous = false) {
    const patch = { [key]:value };
    const v = this.values;
    if(value && overrideKeys.includes(key) && Array.isArray(this.config.now_elements)){
      patch.now_elements=[...new Set([...this.config.now_elements,key.slice(0,-7)])];
    }
    if (key === "forecast_days" && value === 0 && !v.show_current) {
      patch.show_current = true;
      this.$("row-show_current").querySelector("input").checked = true;
    }
    if (key === "show_current" && !value && !v.forecast_days) patch.forecast_days = defaults.forecast_days;
    const vars = appearance(this.config).vars;
    const rgb = name => (vars[name].match(/\d+/g)||[]).slice(0,3).map(Number);
    if (key === "text_mode" && value === "custom" &&
        !styleKeys.some(k => /_(primary|secondary|wind|icon|precip)_color$/.test(k) && k in this.config)) {
      for (const kind of ["now","forecast"]) {
        for (const [role] of roles) patch[kind+"_"+role+"_color"] = rgb(kind+"-"+role);
      }
      patch.link_colors = false;
    }
    if (key === "footer_mode" && value === "custom") {
      for (const kind of ["now","forecast"]) {
        const name = kind+"_footer_color";
        if (!(name in this.config)) patch[name] = rgb(kind+"-foot");
      }
    }
    this.change(patch, continuous ? key : "");
  }
  reset(list, title) {
    this.change(Object.fromEntries(list.map(k => [k,null])), "", title + " restored");
  }
  entity(box, key, field, title) {
    const value = this.values[key];
    if (customElements.get("ha-form")) {
      const picker = document.createElement("ha-form");
      picker.hass = this._hass;
      picker.schema = [field];
      picker.data = value ? { [key]:value } : {};
      picker.computeLabel = () => title;
      picker.addEventListener("value-changed", event => {
        event.stopPropagation();
        const id = event.detail.value?.[key] || "";
        if (id !== this.values[key]) this.edit(key, id);
      });
      box.append(picker);
      this.pickers.push(picker);
      return;
    }
    // Searchable fallback for frontends that lazy-load the native form.
    const input = document.createElement("input");
    const list = document.createElement("datalist");
    list.id = "source-" + key;
    input.setAttribute("list", list.id);
    input.className = "wide";
    input.value = value;
    input.placeholder = "Search entities";
    const domains = [field.selector.entity.filter[0].domain].flat();
    input.onfocus = () => {
      if (list.childElementCount) return;
      for (const [id, state] of Object.entries(this._hass.states)) {
        if (domains.includes(id.split(".")[0])) list.append(new Option(state.attributes?.friendly_name || id, id));
      }
    };
    input.onchange = () => this.edit(key, input.value.trim());
    box.append(input,list);
  }
  field(key) {
    const f = controls[key], s = f.selector, value = this.values[key], title = names[key] || schema.computeLabel(f);
    const row = document.createElement("div");
    row.className = "field";
    row.id = "row-" + key;
    row.innerHTML = `<div class="head"><label for="input-${key}"></label><button type="button" class="reset">↶ Reset</button></div><div class="line"></div>`;
    const head = row.firstElementChild, box = row.lastElementChild, reset = head.lastElementChild;
    const native = s.entity && customElements.get("ha-form");
    head.firstElementChild.textContent = native ? "" : title;
    const d = PRESETS[preset(this.config)][2][key] ?? defaults[key];
    const defaultLabel = s.color_rgb ? hex(d) : s.select ? s.select.options.find(opt => opt.value === d)?.label :
      key.endsWith("_stale_minutes") ? duration(d) : d === "" ? "empty" : String(d);
    reset.title = "Restore " + defaultLabel;
    reset.setAttribute("aria-label", "Reset " + title + " to " + defaultLabel);
    reset.onclick = () => this.reset([key],title);
    if (s.number) {
      const age = key.endsWith("_stale_minutes");
      const hours = key === "forecast_stale_minutes";
      const spec = s.number;
      const unit = age ? (hours ? "hr" : "min") : spec.unit_of_measurement || (key === "forecast_days" ? "days" : "px");
      const factor = hours ? 60 : 1;
      box.innerHTML = '<input type="range"><input type="number"><small></small>';
      const [slider, number, suffix] = box.children;
      suffix.textContent = unit;
      for (const input of [slider, number]) {
        input.min = age ? (hours ? (input === slider ? 0.25 : 1/60) : 1) : spec.min;
        input.max = spec.max / factor;
        input.step = hours ? (input === slider ? 0.25 : "any") : spec.step;
        input.value = +(value / factor).toFixed(4);
        input.setAttribute("aria-label", title + " in " + unit);
      }
      const update = raw => this.edit(key, hours ? Math.round(raw * 60) : raw, true);
      slider.oninput = () => {
        const n = hours ? Math.max(1/60,Math.round(+slider.value * 4)/4) : +slider.value;
        number.value = +n.toFixed(4);
        update(n);
      };
      number.oninput = () => {
        if (number.value && number.validity.valid) {
          slider.value = number.value;
          update(+number.value);
        }
      };
      number.onblur = () => {
        if (!number.value || !number.validity.valid) this.$("message").textContent = "Outside range. Previous value restored.";
        number.value = +(this.values[key] / factor).toFixed(4);
      };
      number.onkeydown = e => { if (e.key === "Enter") number.blur(); };
      if (age) {
        const toggle = document.createElement("input");
        toggle.type = "checkbox";
        toggle.checked = !!value;
        toggle.setAttribute("aria-label","Enable " + title + " age limit");
        toggle.onchange = () => {
          if (!toggle.checked) this.ages[key] = this.values[key];
          this.edit(key, toggle.checked ? this.ages[key] || d : 0);
        };
        head.append(toggle);
        box.hidden = !value;
      }
    } else if (s.color_rgb) {
      box.innerHTML = '<input type="color"><input class="hex" type="text" maxlength="7">';
      const [swatch, code] = box.children;
      swatch.value = hex(value);
      code.value = hex(value);
      code.setAttribute("aria-label",title + " hex color");
      const setColor = str => this.edit(key, str.slice(-6).match(/../g).map(n => parseInt(n,16)), true);
      swatch.oninput = () => { code.value = swatch.value.toUpperCase(); setColor(code.value); };
      code.oninput = () => {
        if (/^#?[\da-f]{6}$/i.test(code.value)) {
          swatch.value = "#" + code.value.slice(-6);
          setColor(code.value);
        }
      };
      code.onblur = () => { code.value = hex(this.values[key]); };
    } else if (s.boolean) {
      box.innerHTML = '<input type="checkbox">';
      box.firstChild.checked = value;
      box.firstChild.onchange = e => this.edit(key, e.target.checked);
      head.append(box);
    } else if (s.entity) {
      this.entity(box,key,f,title);
    } else if (s.select) {
      const select = document.createElement("select");
      for (const opt of s.select.options) select.add(new Option(opt.label, opt.value));
      select.value = value;
      select.onchange = () => this.edit(key, select.value);
      box.append(select);
    } else {
      const input = document.createElement("input");
      input.className = "wide";
      input.value = value;
      input.placeholder = "/dashboard-home/weather";
      input.oninput = () => this.edit(key, input.value, true);
      box.append(input);
    }
    box.firstChild.id = "input-" + key;
    if (native) head.hidden = !value;
    return row;
  }
  refresh() {
    const v = this.values;
    const changed = k => styleKeys.includes(k)?k in this.config:!equal(v[k],defaults[k]);
    this.$("undo").disabled = !this.history.length;
    for (const g of groups.filter(g => g.tab === this.tab)) {
      this.$("sum-"+g.id).textContent = summary(g,v);
      const hiddenSurface=v.follow_theme===true||preset(v)==="clear";
      const group=this.$("sum-"+g.id).closest?.("details");
      if(group)group.hidden=hiddenSurface&&["bg","edges"].includes(g.id);
      this.$("reset-"+g.id).disabled = !g.list.some(changed);
      for (const k of g.list) {
        const row = this.$("row-"+k);
        row.hidden = !visibleField(k,v) ||
          (v.follow_theme===true||preset(v)==="clear") &&
          (k.includes("color")||k.startsWith("gradient")||["text_mode","footer_mode","border_width","background_opacity","shadow_strength","divider_width","divider_opacity"].includes(k));
        row.querySelector(".reset").hidden = !changed(k);
      }
    }
    if (this.tab === "Appearance") {
      const { vars, warnings } = appearance(this.config);
      this.$("note").textContent = warnings.join(" ");
      this.$("all").disabled = !this.config.preset && !this.config.follow_theme && !styleKeys.some(changed) && !this.config.default_styles?.length;
      for (const kind of ["now","forecast"]) {
        const sample = this.$("sample-"+kind);
        sample.style.background = vars[kind+"-bg"];
        sample.style.color = vars[kind+"-primary"];
      }
    }
  }
  disconnectedCallback(){
    this.stopPreview();
    clearTimeout(this.sourceWake);
  }
  connectedCallback(){
    if(this.ready)this.render();
  }
  stopPreview(){
    if(!this.pendingPreview)return;
    const session=this.pendingPreview;
    this.pendingPreview=null;
    session.closed=true;
    if(session.release)Promise.resolve().then(session.release).catch(()=>{});
  }
  // Only inspect provider-specific daily fields while the Forecasts panel is open.
  watchExtras(){
    const hass=this._hass, c=this.config;
    const ids=[...new Set([c.forecast_weather_entity,c.entity].filter(Boolean))];
    if(this.tab!=="Elements"||this.kind!=="forecast"||!ids.length||!hass.connection?.subscribeMessage){
      this.stopPreview();
      return;
    }
    const sensor=hass.states?.[c.forecast_entity];
    const rows=sensorForecast(sensor).rows;
    const calendar=homeCalendar(hass.config?.time_zone||"UTC");
    const today=calendar.keyFor(Date.now());
    const end=Date.parse(today)+forecastDays(c)*DAY_MS;
    if(rows.some(row=>{
      const key=calendar.keyForValue(row?.datetime||row?.date,c.utc_midnight_is_date);
      return key&&key>=today&&Date.parse(key)<end&&usableRow(row,c);
    })){
      this.stopPreview();
      return;
    }
    const key=ids.join(",");
    if(this.pendingPreview?.id===key&&this.pendingPreview.connection===hass.connection)return;
    this.stopPreview();
    const sub=this.pendingPreview={id:key,connection:hass.connection,keys:[]};
    const releases=[];
    sub.release=()=>Promise.allSettled(releases.map(fn=>Promise.resolve().then(fn)));
    const fields=new Map();
    for(const id of ids){
      const flags=hass.states?.[id]?.attributes?.supported_features;
      if(typeof flags==="number"&&!(flags&FORECAST_DAILY))continue;
      Promise.resolve().then(()=>sub.closed?null:sub.connection.subscribeMessage(event=>{
        if(sub.closed)return;
        fields.set(id,discover(Array.isArray(event?.forecast)?event.forecast:[]));
        const next=[...new Set([...fields.values()].flat())].sort();
        if(!equal(next,sub.keys)){sub.keys=next;this.render()}
      },{type:"weather/subscribe_forecast",entity_id:id,forecast_type:"daily"}))
        .then(fn=>{if(sub.closed)return fn?.();if(typeof fn==="function")releases.push(fn)}).catch(()=>{});
    }
  }
  selectPreset(key){
    if(!hasOwn(PRESETS,key))return;
    const patch=Object.fromEntries(styleKeys.filter(k=>!["icon_style","icon_motion","icon_contrast"].includes(k)).map(k=>[k,null]));
    patch.preset=key==="signature"?null:key;
    if(key==="station"){
      for(const kind of ["now","forecast"]){
        const k=kind+"_elements";
        if(Array.isArray(this.config[k]))patch[k]=[...new Set([...this.config[k],...STATION])];
      }
    }
    this.change(patch,"",PRESETS[key][0]+" applied. Undo restores your last settings.");
  }
  appearancePanel(){
    const pane=this.$("panels");
    pane.innerHTML=`<label class="switchline"><span>Follow Home Assistant theme<small>Use dashboard surfaces and colors. Turn off to use preset colors.</small></span><input id="follow" type="checkbox"></label>
      <div class="head">Appearance presets</div>
      <small>Presets keep your weather sources, layout, icon style, motion and contrast.</small>
      <div class="presets" id="presets"></div>
      <small>${this.config.follow_theme?"Theme colors override preset colors. ":""}Weather station adds feels like, humidity, dew point and UV when available.</small>`;
    this.$("follow").checked=this.config.follow_theme===true;
    this.$("follow").onchange=e=>this.change({follow_theme:e.target.checked||null});
    for(const [key,[title,caption]] of Object.entries(PRESETS)){
      const button=document.createElement("button");
      button.type="button";
      button.id="preset-"+key;
      button.setAttribute("aria-pressed",String(preset(this.config)===key));
      const {vars}=appearance({preset:key});
      for(const kind of ["now","forecast"]){
        const chip=document.createElement("span");
        chip.textContent=kind==="now"?"45°":"51°";
        chip.style.background=vars[kind+"-bg"];
        chip.style.color=vars[kind+"-primary"];
        button.append(chip);
      }
      button.insertAdjacentHTML("beforeend",`<b>${title}</b><small>${caption}</small>`);
      button.onclick=()=>this.selectPreset(key);
      this.$("presets").append(button);
    }
  }
  elementsPanel(){
    const pane=this.$("panels"),kind=this.kind,now=kind==="now",c=this.config;
    const field=kind+"_elements",clock=now?"show_time":"show_dates";
    const selected=fieldsFor(c,kind);
    pane.innerHTML=`<div class="choose"><button id="now-fields" type="button">NOW</button><button id="forecast-fields" type="button">Forecasts</button></div>
    <small>Only available readings appear. Hiding a measured high or low keeps TODAY’s adjustments active.</small>`;
    for(const k of ["now","forecast"]){
      const b=this.$(k+"-fields");
      b.setAttribute("aria-pressed",String(kind===k));
      b.onclick=()=>{this.kind=k;this.render()};
    }
    const states=this._hass.states||{};
    const days=states[c.forecast_entity]?.attributes?.daily;
    this.availableExtras=now?discover([states[c.entity]?.attributes]):discover(Array.isArray(days)?days:[]);
    const keys=now?this.availableExtras:[...this.availableExtras,...(this.pendingPreview?.keys||[])];
    const extras=new Set([...keys.map(k=>"attr:"+k),...[...selected].filter(k=>k.startsWith("attr:")&&extraKey(k.slice(5)))]);
    const menus=[
      ["Main readings",[clock,...BASE_FIELDS[kind].filter(k=>!WINDS.includes(k)),"condition"]],
      ["Wind",WINDS],
      ["More weather readings",[...detailKeys(kind)]],
      ["Provider extras",[...extras]]
    ];
    for(const [i,[title,options]] of menus.entries()){
      if(!options.length)continue;
      const id=kind+"-group-"+i, section=document.createElement("details");
      section.open=this.open.has(id);
      section.ontoggle=()=>{if(section.isConnected)section.open?this.open.add(id):this.open.delete(id)};
      const on=k=>k===clock?c[k]!==false:selected.has(k);
      section.innerHTML=`<summary>${title}<small>${options.filter(on).length} / ${options.length}</small></summary>`;
      for(const key of options){
        const label=document.createElement("label");
        label.className="switchline";
        const name=key===clock?(now?"Observation time":"Forecast date"):FIELD_NAMES[key]||weatherLabel(key.slice(5));
        const box=document.createElement("input");
        box.type="checkbox";box.id="field-"+key;box.checked=on(key);
        box.disabled=key!=="wind"&&WINDS.includes(key)&&!selected.has("wind");
        box.onchange=()=>{
          if(key===clock)this.edit(key,box.checked);
          else{
            if(box.checked)selected.add(key);else selected.delete(key);
            this.change({[field]:[...selected]});
          }
        };
        label.textContent=name;
        label.append(box);
        section.append(label);
      }
      pane.append(section);
    }
    const reset=document.createElement("button");
    reset.type="button";reset.textContent="↶ Restore "+(now?"NOW":"forecast")+" defaults";
    reset.onclick=()=>this.reset([field,clock],"Elements");
    pane.append(reset);
  }
  sourcesPanel(){
    clearTimeout(this.sourceWake);
    const pane=this.$("panels"), hass=this._hass;
    const {current,units}=weatherTiles(hass,this.config,null);
    if(!current){pane.innerHTML="<p>Choose a weather provider or sensor under Weather to see readings here.</p>";return}
    const rows=[];
    const item=(name,value,source,label,detail)=>{
      rows.push(`<div class="reading"><div><strong>${html(name)} · ${html(value)}</strong><span>${html(label)}</span></div>
        <small>${html(source||"No reading")}${detail?" · "+html(detail):""}</small></div>`);
    };
    for(const [key,entry] of Object.entries(current.sources)){
      const {value,source,sensor,reason}=entry;
      if(!source&&!reason&&!this.config[key+"_entity"]&&key!=="condition")continue;
      let display=value==null?"—":value;
      if(value!=null){
        if(entry.display!=null)display=entry.display;
        else if(key==="observation_time")display=presentation(hass,hass.config?.time_zone||"UTC").time(value);
        else if(["temperature","observed_high","observed_low"].includes(key))display=degrees(value);
        else if(["wind_speed","wind_gust"].includes(key))display=Math.round(value)+" "+(entry.unit||units.wind);
        else if(key==="rain_today")display=Number(value.toFixed(2))+" "+units.rain;
      }
      const role=!source?"Missing":reason?"Fallback":source===this.config.entity?"Provider":"Sensor";
      item(key==="condition"?"Sky condition":FIELD_NAMES[key],display,source,role,reason||
        (current.readings[key]?.expires<=Date.now()?"Stale":key==="condition"?"Icon and condition text":""));
    }
    for(const [name,value] of current.extras)item(name,value,this.config.entity,"Provider","");
    const output=`<p>Current observations · Read only. Change overrides under Weather. A missing sky condition does not hide valid readings.</p>${rows.join("")}`;
    if(pane!==this.sourcePane||this.sourceHTML!==output){
      pane.innerHTML=output;this.sourcePane=pane;this.sourceHTML=output;
    }
    if(this.isConnected)this.sourceWake=setTimeout(()=>{if(this.tab==="Sources")this.sourcesPanel()},Math.min(60000,Math.max(30,current.expires-Date.now()+20)));
  }

  render() {
    const active = this.shadowRoot.activeElement?.id;
    this.ready = true;
    this.pickers = [];
    this.shadowRoot.innerHTML = `<style>${EDITOR_CSS}</style>
      <nav aria-label="Weather Tiles settings"></nav>
      <div class="tools"><small id="message" role="status">Weather Tiles · ${WeatherTilesCard.version}</small><button type="button" id="undo">↶ Undo</button></div>
      <small id="note" class="note"></small><div id="panels"></div>`;
    this.$("undo").onclick = () => this.undo();
    for (const tab of ["Weather","Elements","Appearance","Behavior","Sources"]) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = tab;
      button.id = "tab-" + tab;
      button.setAttribute("aria-pressed", String(tab === this.tab));
      button.onclick = () => { this.tab = tab; this.render(); };
      this.shadowRoot.querySelector("nav").append(button);
    }
    this.watchExtras();
    if(this.tab==="Elements")this.elementsPanel();
    if(this.tab==="Sources")this.sourcesPanel();
    if(this.tab==="Appearance")this.appearancePanel();
    for (const g of groups.filter(g => g.tab === this.tab)) {
      const panel = document.createElement("details");
      panel.open = this.open.has(g.id);
      panel.ontoggle = () => {
        if (panel.isConnected) panel.open ? this.open.add(g.id) : this.open.delete(g.id);
      };
      panel.innerHTML = `<summary><span class="glyph" aria-hidden="true">${g.glyph}</span><span>${g.title}<small id="sum-${g.id}"></small></span></summary><div class="body"></div>`;
      const body = panel.lastElementChild;
      if (hints[g.id]) body.append(Object.assign(document.createElement("p"), {textContent:hints[g.id]}));
      for (const k of g.list) {
        body.append(this.field(k));
        if (k === "text_mode") body.insertAdjacentHTML("beforeend",
          '<div class="pair"><span id="sample-now">NOW 42°</span><span id="sample-forecast">TODAY 48°</span></div>');
      }
      const end = document.createElement("div");
      end.className = "end";
      end.innerHTML = `<button type="button" id="reset-${g.id}">↶ Reset section</button>`;
      end.firstChild.onclick = () => this.reset(g.list,g.title);
      body.append(end);
      this.$("panels").append(panel);
    }
    if (this.tab === "Appearance") {
      this.$("panels").insertAdjacentHTML("beforeend",
        '<button type="button" id="all">↶ Restore original appearance</button><small>Keeps your layout, data sources and behavior settings.</small>');
      this.$("all").onclick = () => this.reset([...styleKeys,"follow_theme","preset"],"Appearance");
    }
    this.refresh();
    if (active) this.$(active)?.focus({preventScroll:true});
  }
}

if (globalThis.customElements && globalThis.window) {
  if (!customElements.get(CARD_TYPE + "-editor")) customElements.define(CARD_TYPE + "-editor", WeatherEditor);
  if (!customElements.get(CARD_TYPE)) customElements.define(CARD_TYPE, WeatherTilesCard);
  window.customCards = window.customCards || [];
  if (!window.customCards.some((card) => card.type === CARD_TYPE)) {
    window.customCards.push({
      type: CARD_TYPE, name: "Weather Tiles Card", preview: true,
      description: "Pair your weather station with a daily forecast, or start with a single weather entity.",
    });
  }
}
