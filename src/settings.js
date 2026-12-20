// Single source for selectors, defaults and the editor. Titles live in translations.
const SCHEMA_SPEC=[
  {"name":"entity","selector":{"entity":{"filter":[{"domain":"weather"}]}}},
  {"name":"forecast_days","selector":{"number":{"min":0,"max":14,"step":1,"mode":"slider"}},"default":7},
  {"name":"show_current","selector":{"boolean":{}},"default":true},
  {name:"current_conditions",schema:[
    {"name":"temperature_entity","selector":{"entity":{"filter":[{"domain":["sensor","input_number"]}]}}},
    {"name":"condition_entity","selector":{"entity":{"filter":[{"domain":["sensor","input_select","input_text"]}]}}},
    {"name":"apparent_temperature_entity","selector":{"entity":{"filter":[{"domain":["sensor","input_number"]}]}}},
    {"name":"humidity_entity","selector":{"entity":{"filter":[{"domain":["sensor","input_number"]}]}}},
    {"name":"dew_point_entity","selector":{"entity":{"filter":[{"domain":["sensor","input_number"]}]}}},
    {"name":"pressure_entity","selector":{"entity":{"filter":[{"domain":["sensor","input_number"]}]}}},
    {"name":"cloud_coverage_entity","selector":{"entity":{"filter":[{"domain":["sensor","input_number"]}]}}},
    {"name":"uv_index_entity","selector":{"entity":{"filter":[{"domain":["sensor","input_number"]}]}}},
    {"name":"visibility_entity","selector":{"entity":{"filter":[{"domain":["sensor","input_number"]}]}}},
    {"name":"ozone_entity","selector":{"entity":{"filter":[{"domain":["sensor","input_number"]}]}}},
    {"name":"precipitation_entity","selector":{"entity":{"filter":[{"domain":["sensor","input_number"]}]}}},
    {"name":"precipitation_probability_entity","selector":{"entity":{"filter":[{"domain":["sensor","input_number"]}]}}},
    {"name":"wind_speed_entity","selector":{"entity":{"filter":[{"domain":["sensor","input_number"]}]}}},
    {"name":"wind_gust_entity","selector":{"entity":{"filter":[{"domain":["sensor","input_number"]}]}}},
    {"name":"wind_bearing_entity","selector":{"entity":{"filter":[{"domain":["sensor","input_number","input_select","input_text"]}]}}},
    {"name":"observation_time_entity","selector":{"entity":{"filter":[{"domain":"sensor"}]}}}
  ]},
  {name:"forecast_sources",schema:[
    {"name":"forecast_weather_entity","selector":{"entity":{"filter":[{"domain":"weather"}]}}},
    {"name":"forecast_entity","selector":{"entity":{"filter":[{"domain":"sensor"}]}}},
    {"name":"utc_midnight_is_date","selector":{"boolean":{}},"default":false}
  ]},
  {name:"layout",schema:[
    {"name":"show_time","selector":{"boolean":{}},"default":true},
    {"name":"show_dates","selector":{"boolean":{}},"default":true},
    {"name":"height_mode","selector":{"select":{"mode":"dropdown","options":[{"value":"auto"},{"value":"manual"}]}},"default":"auto"},
    {"name":"tile_size","selector":{"select":{"mode":"dropdown","options":[{"value":"compact"},{"value":"standard"},{"value":"large"},{"value":"extra_large"},{"value":"custom"}]}},"default":"standard"},
    {"name":"tile_height","selector":{"number":{"min":80,"max":320,"step":1,"mode":"slider"}},"default":120,"visible":{"field":"tile_size","value":"custom"}},
    {"name":"minimum_card_width","selector":{"number":{"min":72,"max":140,"step":1,"mode":"slider"}},"default":84},
    {"name":"maximum_card_width","selector":{"number":{"min":72,"max":360,"step":1,"mode":"slider"}},"default":140},
    {"name":"column_gap","selector":{"number":{"min":0,"max":32,"step":1,"mode":"slider"}},"default":8},
    {"name":"row_gap","selector":{"number":{"min":0,"max":32,"step":1,"mode":"slider"}},"default":8}
  ]},
  {name:"colors",schema:[
    {"name":"now_color","selector":{"color_rgb":{}},"default":[0,133,202]},
    {"name":"forecast_color","selector":{"color_rgb":{}},"default":[7,26,64]},
    {"name":"gradient_strength","selector":{"number":{"min":0,"max":150,"step":5,"mode":"slider","unit_of_measurement":"%"}},"default":100},
    {"name":"gradient_direction","selector":{"select":{"mode":"dropdown","options":[{"value":"original"},{"value":"vertical"},{"value":"horizontal"},{"value":"diagonal"},{"value":"reverse"},{"value":"custom"}]}},"default":"original"},
    {"name":"gradient_angle","selector":{"number":{"min":0,"max":360,"step":1,"mode":"slider","unit_of_measurement":"°"}},"default":154,"visible":{"field":"gradient_direction","value":"custom"}}
  ]},
  {name:"foreground",schema:[
    {"name":"text_mode","selector":{"select":{"mode":"dropdown","options":[{"value":"auto"},{"value":"contrast"},{"value":"custom"}]}},"default":"auto"},
    {"name":"link_colors","selector":{"boolean":{}},"default":true,"visible":{"field":"text_mode","value":"custom"}},
    {"name":"now_primary_color","selector":{"color_rgb":{}},"default":[255,255,255],"visible":{"field":"text_mode","value":"custom"}},
    {"name":"now_secondary_color","selector":{"color_rgb":{}},"default":[198,230,255],"visible":{"field":"text_mode","value":"custom"}},
    {"name":"now_icon_color","selector":{"color_rgb":{}},"default":[255,255,255],"visible":{"field":"text_mode","value":"custom"}},
    {"name":"now_precip_color","selector":{"color_rgb":{}},"default":[212,236,255],"visible":{"field":"text_mode","value":"custom"}},
    {"name":"now_wind_color","selector":{"color_rgb":{}},"default":[237,246,255],"visible":{"field":"text_mode","value":"custom"}},
    {"name":"forecast_primary_color","selector":{"color_rgb":{}},"default":[255,255,255],"visible":{"field":"link_colors","value":false}},
    {"name":"forecast_secondary_color","selector":{"color_rgb":{}},"default":[198,230,255],"visible":{"field":"link_colors","value":false}},
    {"name":"forecast_icon_color","selector":{"color_rgb":{}},"default":[255,255,255],"visible":{"field":"link_colors","value":false}},
    {"name":"forecast_precip_color","selector":{"color_rgb":{}},"default":[212,236,255],"visible":{"field":"link_colors","value":false}},
    {"name":"forecast_wind_color","selector":{"color_rgb":{}},"default":[237,246,255],"visible":{"field":"link_colors","value":false}}
  ]},
  {name:"typography",schema:[
    {"name":"heading_size","selector":{"number":{"min":12,"max":21,"step":1,"mode":"slider","unit_of_measurement":"px"}},"default":18},
    {"name":"stamp_size","selector":{"number":{"min":8,"max":12,"step":0.5,"mode":"slider","unit_of_measurement":"px"}},"default":9.5},
    {"name":"temperature_size","selector":{"number":{"min":22,"max":35,"step":1,"mode":"slider","unit_of_measurement":"px"}},"default":30},
    {"name":"secondary_size","selector":{"number":{"min":10,"max":18,"step":1,"mode":"slider","unit_of_measurement":"px"}},"default":15},
    {"name":"precip_size","selector":{"number":{"min":9,"max":16,"step":1,"mode":"slider","unit_of_measurement":"px"}},"default":12},
    {"name":"wind_size","selector":{"number":{"min":8,"max":13,"step":1,"mode":"slider","unit_of_measurement":"px"}},"default":11},
    {"name":"heading_weight","selector":{"select":{"mode":"dropdown","options":[{"value":"400"},{"value":"500"},{"value":"600"},{"value":"700"},{"value":"800"}]}},"default":"700"},
    {"name":"temperature_weight","selector":{"select":{"mode":"dropdown","options":[{"value":"400"},{"value":"500"},{"value":"600"},{"value":"700"},{"value":"800"}]}},"default":"700"},
    {"name":"support_weight","selector":{"select":{"mode":"dropdown","options":[{"value":"400"},{"value":"500"},{"value":"600"},{"value":"700"},{"value":"800"}]}},"default":"500"}
  ]},
  {name:"icons",schema:[
    {"name":"icon_style","selector":{"select":{"mode":"dropdown","options":[{"value":"classic"},{"value":"dimensional"}]}},"default":"classic"},
    {"name":"icon_motion","selector":{"select":{"mode":"dropdown","options":[{"value":"static"},{"value":"subtle"},{"value":"dynamic"}]}},"default":"subtle"},
    {"name":"icon_contrast","selector":{"select":{"mode":"dropdown","options":[{"value":"auto"},{"value":"light"},{"value":"dark"}]}},"default":"auto"},
    {"name":"icon_size","selector":{"number":{"min":17,"max":30,"step":1,"mode":"slider","unit_of_measurement":"px"}},"default":27},
    {"name":"icon_gap","selector":{"number":{"min":0,"max":14,"step":1,"mode":"slider","unit_of_measurement":"px"}},"default":5}
  ]},
  {name:"styling",schema:[
    {"name":"corner_radius","selector":{"number":{"min":0,"max":28,"step":1,"mode":"slider","unit_of_measurement":"px"}},"default":11},
    {"name":"border_width","selector":{"number":{"min":0,"max":4,"step":1,"mode":"slider","unit_of_measurement":"px"}},"default":0},
    {"name":"border_color","selector":{"color_rgb":{}},"default":[255,215,0]},
    {"name":"background_opacity","selector":{"number":{"min":30,"max":100,"step":5,"mode":"slider","unit_of_measurement":"%"}},"default":100},
    {"name":"shadow_strength","selector":{"number":{"min":0,"max":100,"step":5,"mode":"slider","unit_of_measurement":"%"}},"default":0}
  ]},
  {name:"footer",schema:[
    {"name":"footer_mode","selector":{"select":{"mode":"dropdown","options":[{"value":"auto"},{"value":"custom"}]}},"default":"auto"},
    {"name":"now_footer_color","selector":{"color_rgb":{}},"default":[0,99,162],"visible":{"field":"footer_mode","value":"custom"}},
    {"name":"forecast_footer_color","selector":{"color_rgb":{}},"default":[9,11,26],"visible":{"field":"footer_mode","value":"custom"}},
    {"name":"divider_width","selector":{"number":{"min":0,"max":4,"step":1,"mode":"slider","unit_of_measurement":"px"}},"default":1},
    {"name":"divider_opacity","selector":{"number":{"min":0,"max":100,"step":5,"mode":"slider","unit_of_measurement":"%"}},"default":20}
  ]},
  {name:"observations",schema:[
    {"name":"observed_high_entity","selector":{"entity":{"filter":[{"domain":["sensor","input_number"]}]}}},
    {"name":"observed_low_entity","selector":{"entity":{"filter":[{"domain":["sensor","input_number"]}]}}},
    {"name":"rain_today_entity","selector":{"entity":{"filter":[{"domain":["sensor","input_number"]}]}}},
    {"name":"adjust_high","selector":{"boolean":{}},"default":true},
    {"name":"adjust_low","selector":{"boolean":{}},"default":true}
  ]},
  {name:"navigation",schema:[
    {"name":"now_path","selector":{"text":{}}},
    {"name":"today_path","selector":{"text":{}}},
    {"name":"forecast_path","selector":{"text":{}}}
  ]},
  {name:"advanced",schema:[
    {"name":"now_stale_minutes","selector":{"number":{"min":0,"max":180,"step":1,"mode":"slider"}},"default":60},
    {"name":"forecast_stale_minutes","selector":{"number":{"min":0,"max":1440,"step":1,"mode":"slider"}},"default":360}
  ]}
];
const APPEARANCE=SCHEMA_SPEC.filter(g=>["colors","foreground","typography","icons","styling","footer"].includes(g.name));
const PRESETS={
  signature: {},
  minimal: {"now_color":[213,237,255],"forecast_color":[241,244,249],"gradient_strength":0,"temperature_weight":"500","divider_opacity":0,"corner_radius":6},
  daylight: {"now_color":[212,239,255],"forecast_color":[11,50,95],"gradient_strength":70},
  gold: {"now_color":[7,26,64],"forecast_color":[11,33,72],"border_width":1,"gradient_strength":10},
  contrast: {"now_color":[255,255,255],"forecast_color":[0,0,0],"gradient_strength":0,"text_mode":"contrast","temperature_weight":"800","corner_radius":6},
  clear: {},
  range: {"now_color":[0,103,160],"forecast_color":[10,37,76]},
  station: {"now_color":[7,66,103],"forecast_color":[16,43,78],"gradient_strength":20,"corner_radius":8}
};
const groups=[
  {"tab":"Weather","id":"general","glyph":"☀","list":["entity","forecast_days","show_current"]},
  {"tab":"Weather","id":"current","glyph":"◉","list":["temperature_entity","condition_entity","wind_speed_entity","wind_gust_entity","wind_bearing_entity","observation_time_entity"]},
  {"tab":"Weather","id":"more","glyph":"◈","list":["apparent_temperature_entity","humidity_entity","dew_point_entity","pressure_entity","cloud_coverage_entity","uv_index_entity","visibility_entity","ozone_entity","precipitation_entity","precipitation_probability_entity"]},
  {"tab":"Weather","id":"daily","glyph":"↕","list":["observed_high_entity","observed_low_entity","rain_today_entity","adjust_high","adjust_low"]},
  {"tab":"Weather","id":"forecast","glyph":"◷","list":["forecast_weather_entity","forecast_entity","utc_midnight_is_date"]},
  {"tab":"Appearance","id":"layout","glyph":"▦","list":["height_mode","tile_size","tile_height","minimum_card_width","maximum_card_width","column_gap","row_gap","show_time","show_dates"]},
  {"tab":"Appearance","id":"bg","glyph":"◩","list":["now_color","forecast_color","gradient_strength","gradient_direction","gradient_angle","background_opacity"]},
  {"tab":"Appearance","id":"type","glyph":"Aa","list":["text_mode","link_colors","heading_size","heading_weight","temperature_size","temperature_weight","stamp_size","secondary_size","precip_size","support_weight","now_primary_color","forecast_primary_color","now_secondary_color","forecast_secondary_color","now_precip_color","forecast_precip_color"]},
  {"tab":"Appearance","id":"icon","glyph":"☁","list":["icon_style","icon_motion","icon_contrast","icon_size","icon_gap","now_icon_color","forecast_icon_color"]},
  {"tab":"Appearance","id":"edges","glyph":"◯","list":["corner_radius","border_width","border_color","shadow_strength"]},
  {"tab":"Appearance","id":"footer","glyph":"≋","list":["wind_size","footer_mode","now_footer_color","forecast_footer_color","now_wind_color","forecast_wind_color","divider_width","divider_opacity"]},
  {"tab":"Behavior","id":"paths","glyph":"↗","list":["now_path","today_path","forecast_path"]},
  {"tab":"Behavior","id":"age","glyph":"◴","list":["now_stale_minutes","forecast_stale_minutes"]}
];
const roles=[["primary",[255,255,255]],["secondary",[198,230,255]],["icon",[255,255,255]],["precip",[212,236,255]],["wind",[237,246,255]]];
const WHITE=[255,255,255], BLACK=[0,0,0];
function preset(c) { return hasOwn(PRESETS,c.preset) ? c.preset : "signature"; }
const WINDS=["wind","wind_bearing","wind_speed","wind_gust"];
const BASE_FIELDS = {
  now:["temperature","icon","rain_today","observed_high","observed_low",...WINDS],
  forecast:["high","low","icon","precipitation_probability",...WINDS]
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
const textValue = v => typeof v === "number" ? Number.isFinite(v) : typeof v === "boolean" ||
  (typeof v === "string" && v.trim() && !/^(unknown|unavailable|none|null)$/i.test(v.trim()));
function extraKey(key) {
  return /^[a-zA-Z][\w.-]{0,79}$/.test(key) && !knows("reading."+key) &&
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
const styleKeys=groups.filter(g=>g.tab==='Appearance'&&g.id!=='layout').flatMap(g=>g.list);
