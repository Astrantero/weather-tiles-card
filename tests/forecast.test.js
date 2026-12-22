import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const code=await readFile(new URL("../weather-tiles-card.js",import.meta.url),"utf8");
const {periodDays,ForecastSession}=await import("data:text/javascript;base64,"+Buffer.from(code+"\nexport {periodDays,ForecastSession};").toString("base64"));
const zone="America/Denver",now=Date.parse("2026-11-01T12:00:00Z");
const a={datetime:"2026-11-01T07:00:00Z",temperature:0,wind_speed:4,wind_bearing:0,precipitation:1,condition:"clear-night",precipitation_probability:0};
const b={datetime:"2026-11-01T08:00:00Z",temperature:-1,wind_speed:6,wind_bearing:"NW",precipitation:2,wind_gust_speed:12,condition:"snowy",precipitation_probability:25};
const h={datetime:"2026-11-01T21:00:00Z",temperature:12,condition:"sunny"};
const day={...h,is_daytime:true},night={...a,datetime:"2026-11-01T00:00:00Z",is_daytime:false};
const hours=(n=18,start="2026-11-01T07:00Z")=>Array.from({length:n},(_,i)=>({datetime:new Date(Date.parse(start)+3600000*i).toISOString(),temperature:4}));
test("Repeated local hour on fall back counts both instants once",()=>{
 const result=periodDays([h,b,a,a,null,{},...hours()],"hourly",zone);
 assert.deepEqual(result,[{date:"2026-11-01",temperature:12,templow:-1,wind_speed:5,wind_gust_speed:12,wind_bearing:"NW",precipitation:3,condition:"snowy",precipitation_probability:25}]);
});
test("Twice daily pairs evening with the next local morning and preserves zero",()=>{
 const [r]=periodDays([night,day,b],"twice_daily",zone);
 assert.equal(r.temperature,12);assert.equal(r.templow,0);assert.equal(r.condition,"sunny");assert.equal(r.wind_bearing,0);
});
test("Partial nights never become highs and day periods never create lows",()=>{
 assert.equal(periodDays([night],"twice_daily",zone).length,0);
 assert.equal(periodDays([day],"twice_daily",zone).length,0);
 assert.equal(periodDays([h],"twice_daily",zone).length,0);
});
test("Local midnight separates hours across the year boundary",()=>{
 assert.deepEqual(periodDays(hours(48,"2026-12-31T07:00Z"),"hourly",zone).map(r=>r.date),["2026-12-31","2027-01-01"]);
});
const cfg={forecast_entity:"sensor.fc",entity:"weather.test"};
const daily=[{date:"2026-11-01",temperature:13,templow:-2}];
const fixture=(attributes,flags=0)=>({config:{time_zone:zone},states:{"sensor.fc":{state:"ready",attributes},"weather.test":{attributes:{supported_features:flags}}}});
for(const [name,attributes,type] of [
 ["daily wins",{daily,hourly:hours(),twice_daily:[day]},"daily"],
 ["expired daily falls through",{daily:[{date:"2020-01-01",temperature:1}],twice_daily:[day,night],hourly:[a]},"twice_daily"],
 ["unusable twice daily falls through",{twice_daily:[{}],hourly:hours()},"hourly"],
 ["labelled generic list",{forecast_type:"hourly",forecast:hours()},"hourly"],
 ["inferred night flag",{forecast:[day,night]},"twice_daily"],
 ["inferred hourly duplicates",{forecast:hours()},"hourly"]]){
 test(name,()=>{const f=new ForecastSession(()=>{});f.sync(fixture(attributes),cfg,now);assert.equal(f.chosen.type,type);assert.equal(f.chosen.rows.length,1);f.close()})
}
const tick=()=>new Promise(setImmediate);
test("Weather subscriptions downgrade after empty and error, recover and release",async()=>{
 const hass=fixture({},7),events={},released=[];
 hass.connection={subscribeMessage(cb,{forecast_type:k}){events[k]=cb;if(k==="twice_daily")throw Error("offline");cb({forecast:k==="daily"?[]:hours()});return ()=>released.push(k)}};
 const f=new ForecastSession(()=>f.sync(hass,cfg,now));
 f.sync(hass,cfg,now);await tick();
 assert.deepEqual(Object.keys(events),["daily","hourly","twice_daily"]);assert.equal(f.chosen.type,"hourly");
 events.daily({forecast:daily});await tick();assert.equal(f.chosen.type,"daily");assert.deepEqual(released,["hourly"]);
 events.hourly({forecast:[]});assert.equal(f.chosen.type,"daily");f.close();
});
test("Native daily beats hourly sensor, matching sensor then takes priority",async()=>{
 const hass=fixture({hourly:hours()},1);
 hass.connection={subscribeMessage(cb){cb({forecast:daily});return ()=>{}}};
 const f=new ForecastSession(()=>f.sync(hass,cfg,now));
 f.sync(hass,cfg,now);await tick();assert.equal(f.chosen.id,cfg.entity);
 hass.states[cfg.forecast_entity].attributes.daily=daily;
 f.sync(hass,cfg,now);assert.equal(f.chosen.id,cfg.forecast_entity);assert.equal(f._feeds.size,0);f.close()
});

test("17 hours plus duplicates fail, 18 distinct temperatures pass",()=>{
 const short=hours(17);
 assert.equal(periodDays([...short,...short,{...hours()[17],temperature:null,humidity:50}],"hourly",zone).length,0);
 assert.equal(periodDays(hours(),"hourly",zone).length,1);
});
test("hourly wins over paired periods, incomplete next date falls back by date",()=>{
 const next=[night,day].map(x=>({...x,datetime:new Date(Date.parse(x.datetime)+86400000).toISOString()}));
 const f=new ForecastSession(()=>{});
 f.sync(fixture({hourly:[...hours(),...hours(17,"2026-11-02T07:00Z")],twice_daily:[day,night,...next]}),cfg,now);
 assert.equal(f.chosen.type,"hourly");
 assert.deepEqual(f.chosen.rows.map(r=>r.temperature),[4,12]);
 assert.equal(f.chosen.sources.get(f.chosen.rows[1]).type,"twice_daily");
 f.close();
});
