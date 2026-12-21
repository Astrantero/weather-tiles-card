import {test} from "node:test";
import assert from "node:assert/strict";
import {weatherTiles} from "../weather-tiles-card.js";

const now=Date.parse("2026-12-20T17:00:00Z");
const metric={temperature:"°C",wind_speed:"km/h",length:"km",pressure:"hPa",accumulated_precipitation:"mm"};
const us={temperature:"°F",wind_speed:"mph",length:"mi",pressure:"inHg",accumulated_precipitation:"in"};
const metricData={temperature:20,temperature_unit:"°C",pressure:1013.25,pressure_unit:"hPa",visibility:16.09344,visibility_unit:"km",precipitation:25.4,precipitation_unit:"mm",wind_speed:16.09344,wind_speed_unit:"km/h"};
const usData={temperature:68,temperature_unit:"°F",pressure:29.92,pressure_unit:"inHg",visibility:10,visibility_unit:"mi",precipitation:1,precipitation_unit:"in",wind_speed:10,wind_speed_unit:"mph"};
const extra=["pressure","visibility","precipitation","wind","wind_speed"];
function run(data,unit_system,number_format="none",config={},states={}){
 const attrs={...data,rain_today:data.precipitation,date:"2026-12-20"};
 const provider={state:"unknown",attributes:attrs,last_updated:new Date(now).toISOString()};
 const hass={config:{time_zone:"UTC",unit_system},locale:{language:"de-DE",number_format},states:{"weather.home":provider,...states}};
 return weatherTiles(hass,{entity:"weather.home",now_elements:["temperature","rain_today",...extra],forecast_elements:["high",...extra],...config},{rows:[{...data,date:attrs.date}]},now);
}
test("US observations and forecast convert to metric with a German number profile",()=>{
 const {tiles}=run(usData,metric,"language");
 assert.equal(tiles.length,2);
 assert.equal(tiles[0].precip,"25,4 mm");
 for(const t of tiles){
   assert.equal(t.high,20);assert.equal(t.wind,"16 km/h");
   assert.ok(t.choices.some(({label:k,value:v})=>k==="Pressure"&&v==="1.013,2 hPa"));
   assert.ok(t.choices.some(({label:k,value:v})=>v==="16,09 km"));
 }
});
test("metric weather can display in US customary units",()=>{
 const {tiles}=run(metricData,us);
 for(const t of tiles){
   assert.equal(t.high,68);assert.equal(t.wind,"10 mph");
   assert.ok(t.choices.some(({label:k,value:v})=>v==="29.92 inHg"));
   assert.ok(t.choices.some(({label:k,value:v})=>v==="10 mi"));
   assert.ok(t.choices.some(({label:k,value:v})=>v==="1.00″"));
 }
});
test("mixed systems respect explicit precipitation and wind, regardless of distance",()=>{
 const mixed={...us,temperature:"°C",wind_speed:"m/s",accumulated_precipitation:"mm"};
 const result=run(usData,mixed,"decimal_comma");
 assert.equal(result.tiles[0].precip,"25,4 mm");
 assert.equal(result.tiles[1].wind,"4 m/s");
 assert.equal(result.tiles[0].high,20);
 assert.equal(run(metricData,{...metric,accumulated_precipitation:"in"},"comma_decimal").tiles[0].precip,"1.00″");
});
test("station pressure and visibility override provider units and fall back separately",()=>{
 const states={"sensor.p":{state:"100000",attributes:{unit_of_measurement:"Pa"}},"sensor.v":{state:"500",attributes:{unit_of_measurement:"m"}}};
 const cfg={pressure_entity:"sensor.p",visibility_entity:"sensor.v"};
 const cur=run(usData,metric,"decimal_comma",cfg,states).current;
 assert.equal(cur.sources.pressure.display,"1.000 hPa");
 assert.equal(cur.sources.visibility.display,"0,5 km");
 states["sensor.p"].state="unavailable";
 const fallback=run(usData,metric,"none",cfg,states).current;
 assert.equal(fallback.sources.pressure.display,"1013.2 hPa");
 assert.equal(fallback.sources.visibility.display,"0.5 km");
});
test("user profile overrides the language and keeps missing units honest",()=>{
 const data={...metricData,pressure_unit:undefined,visibility_unit:undefined};
 for(const [mode,expected] of [["none","1013.25"],["comma_decimal","1,013.25"],["decimal_comma","1.013,25"],["space_comma","1\u202f013,25"]]){
   const result=run(data,us,mode);
   assert.equal(result.current.sources.pressure.display,expected);
   assert.ok(!result.current.sources.visibility.display.endsWith("mi"));
 }
});
