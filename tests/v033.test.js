import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {WeatherTilesCard,weatherTiles} from "../weather-tiles-card.js";

// Exercise private SVG helpers in a fresh module without publishing test hooks.
const src=await readFile(new URL("../weather-tiles-card.js",import.meta.url),"utf8");
const testBody=src+"\nexport {dimensionalIcon,iconTone,motionLevel,PRESETS,NOW_DETAILS,FUTURE_DETAILS,SkyAnimator};";
const {dimensionalIcon,iconTone,motionLevel,PRESETS,NOW_DETAILS,FUTURE_DETAILS,SkyAnimator}=
  await import("data:text/javascript;base64,"+Buffer.from(testBody).toString("base64"));
const conditions="clear-night cloudy fog hail lightning lightning-rainy partlycloudy pouring rainy snowy snowy-rainy sunny windy windy-variant exceptional unknown unavailable".split(" ");
const now=Date.parse("2026-12-20T17:00:00Z");
const entity="weather.home";
const record=(state,attrs={},age=1)=>({state:String(state),attributes:attrs,last_updated:new Date(now-age*60000).toISOString()});
const provider={temperature:43,temperature_unit:"°F",apparent_temperature:41,humidity:67,dew_point:39,pressure:1002,pressure_unit:"hPa",cloud_coverage:0,uv_index:2,visibility:12,visibility_unit:"mi",ozone:300,ozone_unit:"DU",wind_speed:8,wind_gust_speed:18,wind_speed_unit:"mph",wind_bearing:90,precipitation:0.15,precipitation_unit:"in",precipitation_probability:0};
const daily={...provider,datetime:"2026-12-20T12:00:00Z",is_daytime:false,condition:"cloudy",templow:27,solar_flux:0,solar_flux_unit:"W/m²"};
const render=(opts={},sensors={},row=daily,sky="cloudy")=>weatherTiles({
  config:{time_zone:"UTC",unit_system:{length:"mi",temperature:"°F"}},locale:{language:"en-US",time_format:"24"},
  states:{[entity]:record(sky,provider),...sensors}},{entity,...opts},{rows:[row]},now);
test("old cards keep Classic by default and the picker selects Dimensional",()=>{
 assert.equal(WeatherTilesCard.getStubConfig({states:{}}).icon_style,"dimensional");
 assert.equal(render().tiles[0].icon,"mdi:weather-cloudy");
 assert.ok(!("details" in render().tiles[0]));
 assert.ok(!("details" in render().tiles[1]));
 assert.equal(render({entity:"",icon_style:"dimensional"}).tiles.length,0);
});
test("all supported skies map independently for current and forecast data",()=>{
 for(const condition of conditions){
   const {tiles}=render({icon_style:"dimensional"},{},{...daily,condition},condition);
   assert.deepEqual(tiles.map(t=>t.sky),[condition,condition]);
   assert.equal(tiles[0].high,43);
   assert.equal(tiles[0].wind,"E 8G18 mph");
 }
 assert.equal(render({icon_style:"dimensional",now_elements:["temperature"]}).tiles[0].sky,undefined);
 assert.equal(render({condition_entity:"sensor.sky",icon_style:"dimensional"},{"sensor.sky":record("unavailable")}).tiles[0].sky,"cloudy");
});
test("all icons have finite animation bindings, unique gradients and static lighting",()=>{
 const ids=new Set();
 for(const condition of conditions)for(const motion of [0,1,2])for(const tone of ["blue","ink","night"]){
   const {svg,bindings}=dimensionalIcon(condition,.123,motion,tone,27);
   assert.doesNotMatch(svg,/NaN|undefined|Infinity|<script/);
   assert.match(svg,/<radialGradient/);
   for(const [,id] of svg.matchAll(/ id="([^"]+)"/g)){assert.ok(!ids.has(id),id);ids.add(id)}
   for(const [,id] of svg.matchAll(/url\(#([^)]+)\)/g))assert.ok(svg.includes('id="'+id+'"'));
   for(const [,i] of svg.matchAll(/data-p="(\d+)"/g)){
     for(const t of [0,1.275,5.99])assert.doesNotMatch(JSON.stringify(bindings[+i](t)),/NaN|undefined|Infinity/);
   }
 }
});
test("automatic contrast follows the surface of each tile and respects manual settings",()=>{
 const white=[255,255,255],black=[0,0,0];
 for(const [p,tones] of Object.entries({signature:["blue","night"],daylight:["ink","night"],contrast:["ink","night"],minimal:["ink","ink"],gold:["night","night"],station:["night","night"],range:["blue","night"],clear:["ink","ink"]})){
   assert.ok(PRESETS[p]);assert.deepEqual([true,false].map(v=>iconTone({preset:p},v,white)),tones);
 }
 assert.equal(iconTone({preset:"clear"},false,black),"night");
 assert.equal(iconTone({follow_theme:true},false,white),"ink");
 assert.equal(iconTone({now_color:white},true,black),"ink");
 assert.equal(iconTone({icon_contrast:"light"},false,black),"ink");
 assert.equal(iconTone({icon_contrast:"dark",preset:"minimal"},true,white),"night");
});
test("motion setting and accessibility preference are independent",()=>{
 assert.equal(motionLevel({},false),1);
 assert.equal(motionLevel({icon_motion:"static"},false),0);
 assert.equal(motionLevel({icon_motion:"dynamic"},false),2);
 assert.equal(motionLevel({icon_motion:"dynamic"},true),0);
 const a=new SkyAnimator({isConnected:true,ownerDocument:{hidden:true}});
 a.parts=[{}];a.schedule(); assert.equal(a.frame,0);a.disconnect();assert.deepEqual(a.parts,[]);
});
test("every optional NOW field can come from a station alone and be hidden independently",()=>{
 const attrs={apparent_temperature:[10,"°C","50°"],dew_point:[0,"°C","32°"],humidity:[0,"%","0%"],pressure:[29.93,"inHg","29.93 inHg"],uv_index:[0,"","0"],cloud_coverage:[0,"%","0%"],visibility:[0,"km","0 mi"],ozone:[310,"DU","310 DU"],precipitation:[25.4,"mm","1.00″"],precipitation_probability:[0,"%","0%"]};
 assert.deepEqual(Object.keys(attrs).sort(),[...NOW_DETAILS].sort());
 for(const [key,[v,u,expected]] of Object.entries(attrs)){
  const id="sensor."+key,opts={entity:"",forecast_days:0,[key+"_entity"]:id,icon_style:"dimensional"};
  const sensors={[id]:record(v,{unit_of_measurement:u})};
  const {tiles,current}=render(opts,sensors);
  assert.equal(tiles[0].choices.find(o=>o.id===key)?.value,expected,key);assert.equal(tiles[0].icon,"");
  assert.equal(current.sources[key].source,id);assert.equal(current.sources[key].display,expected);
  assert.equal(render({...opts,now_footer:"none",now_elements:[]},sensors).tiles.length,0);
 }
});
test("invalid, unavailable, stale and recovered readings fall back independently",()=>{
 const opts={humidity_entity:"sensor.h",pressure_entity:"sensor.p",uv_index_entity:"sensor.uv",dew_point_entity:"sensor.dew"};
 const sensors={"sensor.h":record(101),"sensor.p":record("unknown"),"sensor.uv":record(0,{},75),"sensor.dew":record(2,{unit_of_measurement:"°C"})};
 const {current,tiles}=render(opts,sensors,daily,"unavailable");
 assert.deepEqual(tiles[0].choices.filter(o=>["humidity","dew_point","pressure","uv_index"].includes(o.id)).map(o=>[o.label,o.value]),[["Humidity","67%"],["Dew pt","36°"],["Pressure","1002 hPa"],["UV","2"]]);
 assert.equal(current.sources.dew_point.source,"sensor.dew");
 assert.match(current.sources.pressure.reason,/unknown/);
 assert.match(current.sources.uv_index.reason,/stale/);
 assert.match(current.sources.humidity.reason,/invalid/);
 sensors["sensor.h"]=record(33,{unit_of_measurement:"%"});
 assert.equal(render(opts,sensors).current.sources.humidity.source,"sensor.h");
 sensors["sensor.p"]=record(31,{unit_of_measurement:"°C"});
 assert.equal(render(opts,sensors).current.sources.pressure.source,entity);
});
test("complete daily row supports all optional fields, day/night, extras and zero precipitation chance",()=>{
 const opts={precipitation_mode:"always",show_current:false,forecast_elements:[...FUTURE_DETAILS,"attr:solar_flux","high","low","condition","wind","wind_bearing","wind_speed","wind_gust","precipitation_probability"]};
 const [t]=render(opts).tiles;
 assert.deepEqual([t.high,t.low,t.condition,t.wind,t.precip],[43,27,"Cloudy","E 8G18 mph","0%"]);
 assert.deepEqual(t.choices.filter(o=>!["wind","condition","precipitation_probability"].includes(o.id)).map(o=>[o.label,o.value]),[["Feels","41°"],["Humidity","67%"],["Dew pt","39°"],["Pressure","1002 hPa"],["Cloud","0%"],["UV","2"],["Precip","0.15″"],["Vis.","12 mi"],["Ozone","300 DU"],["Time","12:00"],["Period","Night"],["Solar flux","0 W/m²"]]);
 assert.equal(render({...opts,forecast_elements:["is_daytime"]},{},{datetime:daily.datetime,is_daytime:false}).tiles[0].choices.find(o=>o.id==="is_daytime").value,"Night");
});
test("stale marker follows visible station values without inheriting hidden provider freshness",()=>{
 const sensors={"sensor.h":record(0,{unit_of_measurement:"%"}),[entity]:record("unknown",provider,120)};
 const options={humidity_entity:"sensor.h",now_elements:[],now_footer:"humidity"};
 assert.equal(render(options,sensors).tiles[0].stale,false);
 sensors["sensor.h"]=record(20,{unit_of_measurement:"%"},140);
 assert.equal(render(options,sensors).tiles[0].stale,true);
});

test("Beaufort stays native on both tile types and ft/s converts to local speeds",()=>{
 const a={...provider,wind_speed:3,wind_gust_speed:5,wind_speed_unit:"Beaufort"};
 const result=render({}, {[entity]:record("windy",a)},{...daily,...a});
 assert.deepEqual(result.tiles.map(t=>t.wind),["E 3G5 Bft","E 3G5 Bft"]);
 assert.equal(result.current.sources.wind_speed.unit,"Bft");
 assert.equal(render({wind_speed_entity:"sensor.speed"},{"sensor.speed":record(22,{unit_of_measurement:"ft/s"})}).tiles[0].wind,"E 15 mph");
});
