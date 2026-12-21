import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const code=await readFile(new URL("../weather-tiles-card.js",import.meta.url),"utf8");
const {weatherTiles,bandFor,fahrenheit,accentValue,TEMP_BANDS,temperaturePaint}=await import("data:text/javascript;base64,"+
  Buffer.from(code+"\nexport {bandFor,fahrenheit,accentValue,TEMP_BANDS,temperaturePaint};").toString("base64"));
const now=Date.parse("2026-12-20T12:00Z"),date="2026-12-20";
const sensor=state=>({state,attributes:{date,unit_of_measurement:"°F"}});
function run(config={},row={},unit="°F"){
 const states={"weather.home":{state:"sunny",attributes:{temperature:65,temperature_unit:"°F"}},
  "sensor.max":sensor(101),"sensor.min":sensor(15)};
 const hass={states,config:{time_zone:"UTC",unit_system:{temperature:unit}}};
 return weatherTiles(hass,{entity:"weather.home",forecast_days:1,preset:"temperature",...config},
  {temperatureUnit:"°F",rows:[{date,temperature:91,templow:32,condition:"sunny",...row}]},now).tiles;
}
test("all twelve bands are distinct and every upper bound is inclusive in F, C and K",()=>{
 const cuts=[-25,-18,0,20,32,45,60,72,82,92,105];
 assert.equal(new Set(TEMP_BANDS.map(x=>x[2])).size,12);
 assert.deepEqual(TEMP_BANDS.map(x=>x[1]),"extreme_cold severe_cold very_cold frigid cold chilly cool mild warm hot very_hot extreme_heat".split(" "));
 for(const [i,v] of cuts.entries()){
   for(const [unit,n] of [["°F",v],["°C",(v-32)/1.8],["K",(v-32)/1.8+273.15]]){
     assert.equal(bandFor(fahrenheit(n,unit)),TEMP_BANDS[i]);
     assert.equal(bandFor(fahrenheit(n+0.01,unit)),TEMP_BANDS[i+1]);
   }
 }
 assert.equal(bandFor(null),null);
});
test("farthest extreme wins, high breaks ties, single readings work",()=>{
 assert.equal(accentValue(95,35),95);
 assert.equal(accentValue(94,35),35);
 assert.equal(accentValue(95,null),95);
 assert.equal(accentValue(null,35),35);
 assert.equal(accentValue(null,null),null);
});
test("actual NOW temperature is independent of measured extremes and TODAY uses adjustments first",()=>{
 const config={observed_high_entity:"sensor.max",observed_low_entity:"sensor.min"};
 const [n,t]=run(config);
 assert.equal(n.accent,bandFor(65)[2]);assert.equal(t.accent,bandFor(15)[2]);
 assert.equal(run({...config,adjust_low:false})[1].accent,bandFor(101)[2]);
 assert.equal(run({...config,adjust_low:false,adjust_high:false})[1].accent,bandFor(32)[2]);
 assert.deepEqual(run(config,{},"°C").map(x=>x.range),[n.range,t.range]);
});
test("labels may be hidden, any preset can show bars and wind keeps a separate scale",()=>{
 const config={observed_high_entity:"sensor.max",observed_low_entity:"sensor.min",now_elements:["icon"],forecast_elements:["icon"]};
 for(const preset of ["signature","gold","clear","range","station","daylight","minimal","contrast","temperature"]){
   const tiles=run({...config,preset,range_position:"divider"});
   assert.ok(tiles.every(t=>t.high===null&&t.low===null&&t.range.paint&&t.divider));
   assert.equal(!!tiles[1].accent,preset==="temperature");
 }
 assert.ok(run({...config,range_position:"off"}).every(t=>!t.range&&t.accent));
 const wind=run({range_position:"wind"},{wind_speed:4,wind_gust_speed:11})[1];
 assert.ok(wind.range&&!wind.range.paint&&wind.accent);
});
test("one temperature gives an outline, equal values give a single color, missing bounds never invent a range",()=>{
 const t=run({},{templow:null})[1];
 assert.equal(t.accent,bandFor(91)[2]);assert.ok(!t.range);
 assert.equal(temperaturePaint(32,32),bandFor(32)[2]);
 const paint=temperaturePaint(-30,110);
 for(const [, ,hex] of TEMP_BANDS)assert.ok(paint.includes(hex));
});
test("Smart applies to the icon and forecast footer, with zero, small positive and explicit modes",()=>{
 for(const [condition,p,mode,expected] of [["sunny",0,undefined,""],["sunny",9,undefined,""],["sunny",10,undefined,"10%"],["snowy",0,"smart",""],["snowy",0.2,"smart","<1%"],["rainy",3,"smart","3%"],["rainy",80,"off",""],["sunny",0,"always","0%"]]){
   const row={condition,precipitation_probability:p,wind_speed:10},conf={precipitation_mode:mode};
   const t=run(conf,row)[1];assert.equal(t.precip,expected);
   const footer=run({...conf,forecast_footer:"precipitation_probability"},row)[1];
   assert.equal(footer.choices.find(o=>o.id==="precipitation_probability")?.value||"",expected);
   assert.equal(footer.precip,"");
 }
});
