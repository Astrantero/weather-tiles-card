import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const source=await readFile(new URL("../weather-tiles-card.js",import.meta.url),"utf8");
const {WeatherTilesCard,weatherTiles,canSupply,alignRows,tileElement}=await import("data:text/javascript;base64,"+Buffer.from(source+"\nexport {canSupply,alignRows,tileElement};").toString("base64"));
const now=Date.parse("2026-12-20T08:00Z");
const home={state:"unknown",attributes:{temperature:40,temperature_unit:"°F",humidity:0,observed_high:80,observed_low:1}};
const state=(state,unit)=>({state,attributes:{unit_of_measurement:unit},last_updated:new Date(now).toISOString()});
const feed=[{date:"2026-12-20",temperature:50,templow:20,condition:"windy",precipitation_probability:10},{date:"2026-12-21",temperature:51,templow:22,humidity:55}];
function run(c={},s={},rows=feed){
 return weatherTiles({states:{"weather.home":home,...s},config:{time_zone:"UTC",unit_system:{temperature:"°F",wind_speed:"mph"}}},{entity:"weather.home",...c},{rows,temperatureUnit:"°F"},now)
}
test("capabilities depend on actual payload including zero and false",()=>{
 for(const key of ["observed_high","observed_low","wind_gust","rain_today","uv_index"])assert.equal(canSupply("now",key,home),false);
 assert.equal(canSupply("now","humidity",home),true);
 assert.equal(canSupply("forecast","is_daytime",{is_daytime:false}),true);
 assert.equal(canSupply("forecast","low",feed[0]),true);
 assert.equal(canSupply("forecast","humidity",feed[0]),false);
 assert.equal(canSupply("forecast","humidity",feed[1]),true);
});
test("station extremes never come from weather attributes and still adjust hidden NOW",()=>{
 const c={observed_high_entity:"sensor.h",observed_low_entity:"sensor.l",show_current:false};
 assert.equal(run(c).tiles[0].high,50);
 const today=run(c,{"sensor.h":state("55","°F"),"sensor.l":state("15","°F")}).tiles[0];
 assert.deepEqual([today.high,today.low],[55,15])
});
test("strict mode leaves only failed station readings blank",()=>{
 const c={temperature_entity:"sensor.t",now_elements:["temperature","humidity"]};
 assert.equal(run(c).tiles[0].high,40);
 const t=run({...c,now_fallback:{temperature:false}}).tiles[0];
 assert.equal(t.high,null);assert.equal(t.choices.find(x=>x.id==="humidity").value,"0%");
});
test("new card smart threshold, explicit always, missing and storm conditions",()=>{
 const c=WeatherTilesCard.getStubConfig({states:{}});
 assert.equal(c.precipitation_mode,"smart");
 const chance=(condition,p,mode="smart")=>run({precipitation_mode:mode},{},[{...feed[0],condition,precipitation_probability:p}]).tiles[1].precip;
 assert.equal(run().tiles[1].precip,"10%");
 assert.equal(chance("windy",10),"10%");assert.equal(chance("sunny",11),"11%");
 for(const k of ["hail","lightning","lightning-rainy","pouring","rainy","snowy","snowy-rainy"]){
  assert.equal(chance(k,0),"");assert.equal(chance(k,0,"always"),"0%");assert.equal(chance(k,3),"3%");assert.equal(chance(k,null),"");assert.equal(chance(k,20,"off"),"");
 }
});
test("daily sensor overrides convert only the selected field and day",()=>{
 const c={forecast_sensors:{0:{high:"sensor.temp"}}};
 const [,a,b]=run(c,{"sensor.temp":state("20","°C")}).tiles;
 assert.deepEqual([a.high,a.low,b.high],[68,20,51]);
 assert.equal(run({...c,forecast_fallback:{high:false}}).tiles[1].high,null);
 assert.equal(run(c).tiles[1].high,50);
});
test("independent footer choices avoid duplicate readings and preserve zero",()=>{
 const t=run({now_footer:"humidity",now_labels:{humidity:"RH"},forecast_footer:"none",now_elements:["temperature","humidity"]}).tiles;
 assert.equal(t[0].footer,"RH 0%");assert.ok(!("details" in t[0]));assert.equal(t[1].footer,"")
});
test("custom-only configuration inherits a friendly name and escapes markup",()=>{
 const r=run({entity:"",custom_sensors:[{entity:"sensor.garden"}]},{"sensor.garden":{state:"0",attributes:{friendly_name:"<garden>",unit_of_measurement:"mm"}}});
 assert.deepEqual(r.tiles[0].choices.map(o=>[o.label,o.value]),[["<garden>","0 mm"]]);
 const el=tileElement({createElement:()=>({setAttribute(){}})},r.tiles[0],"°F",null,r.format);
 assert.match(el.innerHTML,/&lt;garden&gt;/);assert.doesNotMatch(el.innerHTML,/<garden>/)
});
test("row slots align with one footer and no extra rows",()=>{
 const r=run({range_position:"divider",now_elements:["temperature","humidity"],forecast_elements:["high","low","icon","humidity","wind","wind_speed"]});
 alignRows(r.tiles,[3]);const markup=r.tiles.map(tile=>tileElement({createElement:()=>({setAttribute(){}})},tile,"°F",null,r.format).innerHTML);
 assert.equal(new Set(markup.map(s=>s.match(/grid-template-rows:([^;]+)/)[1])).size,1);
 assert.doesNotMatch(markup.join(""),/wx-detail/);assert.match(markup[2],/wx-track.*wx-wind/s);
});


test("speed-to-gust divider uses one scale, skips incomplete wind and single values",()=>{
 const rows=feed.map((r,i)=>({...r,wind_speed_unit:"mph",wind_speed:10,wind_gust_speed:i?40:20}));
 const [,today,next]=run({range_position:"wind"},{},rows).tiles;
 assert.equal(today.range.width,25);assert.equal(today.range.left,25);
 assert.equal(next.range.width,75);assert.equal(today.divider,true);
 delete rows[0].wind_gust_speed;
 assert.equal(run({range_position:"wind"},{},rows).tiles[1].range,undefined);
 assert.equal(run({range_position:"wind",forecast_footer:"none"},{},rows).tiles[2].range,undefined);
});
test("daily sensor wind speed conversion does not reinterpret provider gust units",()=>{
 const rows=[{...feed[0],wind_speed_unit:"km/h",wind_gust_speed:32.18688}];
 const t=run({forecast_sensors:{0:{wind_speed:"sensor.wind"}},range_position:"wind"},{"sensor.wind":state("10","mph")},rows).tiles[1];
 assert.match(t.wind,/10G20 mph/);
 assert.ok(Math.abs(t.range.left-50)<0.001);
});

