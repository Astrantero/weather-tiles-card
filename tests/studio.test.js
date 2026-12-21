import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const code=await readFile(new URL("../weather-tiles-card.js",import.meta.url),"utf8");
const {weatherTiles,collapsedHeight,studioLook,studioBands,bandFor,BASE_FIELDS,studioMode,temperatureGraphics}=await import("data:text/javascript;base64,"+Buffer.from(code+"\nexport {collapsedHeight,studioLook,studioBands,bandFor,BASE_FIELDS,studioMode,temperatureGraphics};").toString("base64"));
const now=Date.parse("2026-12-30T14:00:00Z");
const rows=Array.from({length:19},(_,i)=>({date:new Date(now+i*86400000).toISOString().slice(0,10),temperature:50+i,templow:24,condition:"sunny"}));
const hass={states:{"weather.home":{state:"sunny",attributes:{temperature:53}}},config:{time_zone:"UTC",unit_system:{temperature:"°F"}}};
function days(opts,daily=rows){
 return weatherTiles(hass,{entity:"weather.home",show_current:false,...opts},{rows:daily,temperatureUnit:"°F"},now).tiles.map(x=>x.key)
}
test("All available respects dated gaps, year changes, duplicate rows and more than 14 days",()=>{
 assert.equal(days({forecast_days:99}).length,14);
 assert.equal(days({forecast_days:3}).length,3);
 assert.deepEqual(days({all_days:true,forecast_days:0},[...rows,rows[5]].reverse()),rows.map(r=>r.date));
 assert.deepEqual(days({all_days:true},[rows[18],rows[2]]),[rows[2].date,rows[18].date]);
 assert.deepEqual(days({all_days:true},[]),[]);
});
test("Primary source order follows tile position",()=>{
 assert.deepEqual(BASE_FIELDS.now,["icon","rain_today","temperature","observed_high","observed_low"]);
 assert.deepEqual(BASE_FIELDS.forecast,["icon","precipitation_probability","high","low"]);
});
for(const [n,f,size] of [[["icon","rain_today"],["icon","precipitation_probability"],27],[["temperature"],["high"],30],[["observed_high","observed_low"],["low"],17]]){
 test("Shared row only collapses after both sides hide "+n[0],()=>{
  const a={now_elements:BASE_FIELDS.now.filter(x=>!n.includes(x))},b={forecast_elements:BASE_FIELDS.forecast.filter(x=>!f.includes(x))};
  assert.equal(collapsedHeight(a),0);assert.equal(collapsedHeight(b),0);
  assert.equal(collapsedHeight({...a,...b}),size);
  assert.equal(collapsedHeight({...a,forecast_days:0}),size);
  assert.equal(collapsedHeight({...b,show_current:false}),size);
 });
}
test("Footer is independent by tile and removed across both when disabled",()=>{
 assert.equal(collapsedHeight({now_footer:"none"}),0);
 assert.equal(collapsedHeight({forecast_footer:"none",now_footer:"none"}),24);
 assert.equal(collapsedHeight({show_current:false,forecast_footer:"none"}),24);
 assert.equal(collapsedHeight({forecast_days:0,now_footer:"none"}),24);
});
test("Automatic mode uses the dashboard, forced mode wins, colors stay independent",()=>{
 const dark={themes:{darkMode:true}};
 assert.equal(studioMode({mode:"auto"},dark),1);assert.equal(studioMode({mode:"light"},dark),0);
 const c={studio:{background:4,custom:{2:{main:"#123456",gradient:0}}}};
 const v=studioLook(c,dark).vars;
 assert.match(v["now-bg"],/18,52,86/);
 assert.notEqual(v["now-bg"],v["forecast-bg"]);
 assert.notEqual(v["now-bg"],studioLook(c,hass,null,undefined,0).vars["now-bg"]);
});
test("Custom bands are shared by metric outlines and ranges and reject unordered limits",()=>{
 const bands=studioBands({}).map(([f,,h])=>[f===Infinity?null:f,h]);bands[4]=[33,"#123456"];
 const c={studio:{temperature:true,bands},range_position:"body"};
 const tile={temperatures:[0,-1,-3],current:true};
 temperatureGraphics([tile],c,"°C");assert.equal(tile.accent,"#123456");
 assert.match(tile.range.paint,/#123456/);bands[4][0]=10;
 assert.notEqual(bandFor(32,studioBands(c))[2],"#123456");
});
