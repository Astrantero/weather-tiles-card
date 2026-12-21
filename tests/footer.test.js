import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const code=await readFile(new URL("../weather-tiles-card.js",import.meta.url),"utf8");
const {weatherTiles,targetsFor,sensorForecast,watchedIds,tileElement}=await import("data:text/javascript;base64,"+
  Buffer.from(code+"\nexport {targetsFor,sensorForecast,watchedIds,tileElement};").toString("base64"));
const day=["2026-12-31","2027-01-01","2027-01-02"];
const daily=day.map((date,i)=>({date,temperature:40+i,templow:30,humidity:i+45,wind_speed:9,wind_gust_speed:20}));
const sensor=(state,attributes={})=>({state,attributes});
const s="sensor.snow",n="sensor.depth",key="sensor:"+s;
const base={forecast_entity:"sensor.outlook",entity:"weather.home",forecast_days:3,
  custom_forecasts:[{entity:s,name:"Snow"}],forecast_footer:key};
const records=[{date:day[2],value:0},{date:day[0],value:2,unit:"in"}];
function run(config={},rows=records,state="ready"){
 const states={"weather.home":sensor("unknown",{temperature:44,humidity:52,wind_speed:8}),
   "sensor.outlook":sensor("ready",{daily,temperature_unit:"°F",wind_speed_unit:"mph"}),
   [s]:sensor(state,{daily:rows,unit_of_measurement:"cm"}),[n]:sensor("4",{friendly_name:"Depth"})};
 const hass={states,config:{unit_system:{temperature:"°F",length:"mi"},time_zone:"America/Denver"}};
 return weatherTiles(hass,{...base,...config},sensorForecast(states["sensor.outlook"]),Date.parse("2027-01-01T02:00:00Z"));
}
function select(tiles,i,id){
 const tile=tiles[i],o=tile.choices.find(x=>x.id===id);assert.ok(o,id);
 return targetsFor(tiles,tile,o);
}
test("a complete daily sensor supplies tiles in the home time zone, including the year boundary",()=>{
 const {tiles}=run({entity:"",show_current:false});
 assert.deepEqual(tiles.map(t=>t.key),day);
 assert.deepEqual(tiles.map(t=>t.high),[40,41,42]);
});
test("out of order footer dates, a gap, per-day units, inherited units and zero",()=>{
 const {tiles}=run();
 assert.deepEqual(tiles.slice(1).map(t=>t.footer),["Snow 2 in","","Snow 0 cm"]);
 assert.ok(tiles.slice(1).every(t=>t.selected===key));
 assert.ok(watchedIds(base).includes(s));
});
test("duplicate, malformed or unavailable data never fills a different day",()=>{
 for(const bad of [[...records,records[1]],[records[0],{date:day[0],value:null}],{},null]){
   assert.ok(!run({},bad).tiles[1].choices.some(o=>o.id===key));
 }
 assert.ok(run({},records,"unavailable").tiles.every(t=>!t.choices.some(o=>o.id===key)));
});
test("shared choices work in either direction and one forecast changes every day",()=>{
 const {tiles}=run();
 for(const i of [0,2]){
   const patch=select(tiles,i,"humidity");
   assert.deepEqual(patch,{forecast_footer:"humidity",now_footer:"humidity"});
   assert.deepEqual(run(patch).tiles.map(t=>t.footer),["RH 52%","RH 45%","RH 46%","RH 47%"]);
 }
 assert.deepEqual(select(tiles,1,key),{forecast_footer:key});
});
test("hidden choices and disabled footers do not participate in sharing",()=>{
 for(const c of [{now_footer:"none"},{now_hidden:["humidity"]}]){
   assert.deepEqual(select(run(c).tiles,1,"humidity"),{forecast_footer:"humidity"});
 }
 assert.ok(!run({custom_forecasts:[{entity:s,enabled:false}]}).tiles[1].choices.some(o=>o.id===key));
});
test("custom observation and forecast link explicitly despite different labels",()=>{
 const config={custom_sensors:[{entity:n,link:"snow"}],custom_forecasts:[{entity:s,link:"snow",name:"Snow"}]};
 const {tiles}=run(config);
 assert.deepEqual(select(tiles,1,key),{forecast_footer:key,now_footer:"sensor:"+n});
 assert.deepEqual(select(tiles,0,"sensor:"+n),select(tiles,1,key));
});
test("retired element keys cannot render extra rows and wind is one option",()=>{
 const r=run({now_elements:["temperature","humidity","wind_speed"],preset:"station",now_path:"/weather"});
 const tile=r.tiles[0];
 const el=tileElement({createElement:()=>({setAttribute(){}})},tile,"°F",null,r.format);
 assert.equal(tile.choices.filter(o=>o.id.startsWith("wind")).length,1);
 assert.doesNotMatch(el.innerHTML,/52%|wx-detail/);
 assert.equal(el.innerHTML.match(/<button/g).length,1);
 assert.match(el.innerHTML,/<\/button>.*<a class="wx-link"/s);
});
