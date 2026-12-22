import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const code=await readFile(new URL("../weather-tiles-card.js",import.meta.url),"utf8");
const {tileBase,visualSnapshot,applyVisual,TileLibrary,parseThemes,themeFile,themeLook,studioLook,PRESETS,DESIGN_FIELDS,sameVisual,controls,visualKeys,studioBands}=await import("data:text/javascript;base64,"+Buffer.from(code+"\nexport {tileBase,visualSnapshot,applyVisual,TileLibrary,parseThemes,themeFile,themeLook,studioLook,PRESETS,DESIGN_FIELDS,sameVisual,controls,visualKeys,studioBands};").toString("base64"));
function memory(){
  const m=new Map();
  return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
}
const ops={entity:"weather.home",temperature_entity:"sensor.outside",all_days:false,forecast_days:5,show_current:false,
  now_path:"/home/test",forecast_weather_entity:"weather.north",forecast_entity:"sensor.daily",adjust_high:true,adjust_low:false,
  now_stale_minutes:85,forecast_stale_minutes:240,utc_midnight_is_date:true,now_labels:{humidity:"Station RH"},
  custom_forecasts:[{entity:"sensor.snow",name:"Snow"}],forecast_sensors:{0:{high:"sensor.high"}},now_fallback:{temperature:false}};
for(const key of ["signature","native","transparent"]){
  test(key+" saves a modified copy, reopens on another card and leaves operating choices alone",()=>{
    const db=memory(),lib=new TileLibrary("u",db);
    const source={...ops,...tileBase(key),now_elements:["icon"],forecast_elements:["high","low"],show_time:false,
      forecast_hidden:["humidity","sensor:sensor.snow"],now_footer:"sensor:sensor.wind",forecast_footer:"wind",
      design:{padding:2,high:"#eeeeee"},range_position:"body",icon_motion:"dynamic",icon_size:54};
    const saved=lib.save("Station",visualSnapshot(source));
    const exported=themeFile([saved]);
    assert.doesNotMatch(exported,/sensor\.|weather\.|\/home|theme_id|entity|forecast_days|now_path/);
    assert.equal(new TileLibrary("other",db).items.length,0);
    const read=new TileLibrary("u",db).items[0];
    const other=applyVisual({...ops,now_footer:"sensor:sensor.own"},read.style,read.id,read.revision);
    for(const k of Object.keys(ops))assert.deepEqual(other[k],ops[k],k);
    assert.equal(other.now_footer,"sensor:sensor.own");
    assert.deepEqual(other.forecast_hidden,["humidity"]);
    assert.ok(sameVisual(other,source));
    assert.equal(other.icon_size,54);
    assert.equal(tileBase(key).icon_size,undefined);
    lib.save("Renamed",{...read.style,icon_size:29},read.id,1);
    assert.equal(other.icon_size,54);
    lib.remove(read.id);
    assert.equal(other.icon_size,54);
    lib.import(exported);lib.import(exported);
    assert.deepEqual(lib.items.map(i=>i.name),["Station","Station (2)"]);
    assert.notEqual(lib.items[0].id,read.id);
  });
}
test("built-ins are immutable and protected from name or identifier collisions",()=>{
 const lib=new TileLibrary("user",memory());
 for(const name of ["Signature","Home Assistant Theme","no background"]){
   assert.throws(()=>lib.save(name,{}));
   assert.throws(()=>lib.save("My copy",{},name));
   assert.throws(()=>lib.remove(name));
 }
 assert.throws(()=>tileBase("__proto__"));
});
test("storage failure, corrupted data, quota and stale tabs preserve the previous library",()=>{
 const db=memory(),lib=new TileLibrary("desk",db),other=new TileLibrary("desk",db);
 lib.save("Calm",{});assert.throws(()=>other.save("Sunny",{}));
 db.setItem(lib.key,"broken");
 const broken=new TileLibrary("desk",db);
 assert.ok(broken.temporary);broken.save("Temporary",{});assert.equal(db.getItem(lib.key),"broken");
 const blocked=new TileLibrary("mobile",{getItem(){throw Error()}});
 assert.ok(blocked.temporary);blocked.save("Draft",{});
 const quota=new TileLibrary("full",{getItem:()=>null,setItem(){throw Error()}});
 assert.throws(()=>quota.save("Entry",{}));assert.equal(quota.items.length,0);
});
test("all legacy presets and studio palettes preserve the v0.5.1 appearance path",()=>{
 const variants=[...Object.keys(PRESETS).map(preset=>({preset,icon_size:31,corner_radius:6})),
   {follow_theme:true},{default_styles:["all"],now_color:[15,66,108]},
   ...[0,1,2,3,4].map(background=>({studio:{mode:"auto",background,edges:{0:{width:3}},custom:{1:{main:"#332211",opacity:62,gradient:80}},text:{3:{custom:true,1:"#ffbbcc"}}}}))];
 for(const c of variants)for(const darkMode of [false,true]){
   const ha={themes:{darkMode}};
   const next=applyVisual(ops,visualSnapshot(c));
   assert.deepEqual(themeLook(next,ha),studioLook(c,ha));
   assert.equal(next.temperature_entity,ops.temperature_entity);
 }
});
test("live tokens stay references until a specific property is overridden",()=>{
 const base=tileBase("native");
 base.studio.text={0:{custom:true,2:"#124567"}};
 const light=themeLook(base,{themes:{darkMode:false}}).vars;
 const dark=themeLook(base,{themes:{darkMode:true}}).vars;
 assert.equal(light["now-primary"],"#124567");
 assert.equal(light["forecast-primary"],"var(--wt-text)");
 assert.equal(dark["now-primary"],"var(--wt-text)");
 assert.equal(light["now-bg"],"var(--wt-paper)");
 assert.equal(light.radius,"var(--wt-radius)");
 assert.equal(themeLook(tileBase("transparent"),{}).vars["now-foot"],"transparent");
 assert.equal(themeLook({...base,corner_radius:20},{}).vars.radius,"20px");
});
test("every registered style control round trips including all 12 scale limits",()=>{
 const style=tileBase("signature");
 for(const k of visualKeys)if(controls[k]?.default!==undefined)style[k]=controls[k].default;
 style.studio.bands=studioBands({}).map(([f,,hex])=>[Number.isFinite(f)?f:null,hex]);
 style.design=Object.fromEntries(Object.entries(DESIGN_FIELDS).map(([k,[,,d]])=>[k,Array.isArray(d)?d.at(-1):d]));
 assert.deepEqual(visualSnapshot(style,true),style);
 assert.deepEqual(parseThemes(themeFile([{name:"Test",style}]))[0].style,style);
});
test("invalid files fail atomically and cannot inject CSS, markup, paths or entity IDs",()=>{
 const lib=new TileLibrary("import",memory());
 const bad=[{entity:"weather.home"},{icon_size:500},{tile_theme:"constructor"},{studio:{custom:{0:{main:"url(https://bad)"}}}},
  {design:{family:"url(bad)"}},{studio:{text:{0:{0:"<script>"}}}},{forecast_footer:"sensor:sensor.daily"},
  {design:{padding:1e6}},JSON.parse('{"__proto__":{"polluted":true}}'),{studio:{bands:[]}}];
 for(const style of bad){
   assert.throws(()=>lib.import(JSON.stringify({format:"weather-tiles",version:1,themes:[{name:"Safe",style:{}},{name:"Bad",style}]})));
   assert.equal(lib.items.length,0);
 }
 for(const text of ["{}","null","", "A".repeat(1048577),themeFile([{name:"Nice",style:{}}]).replace('"version": 1','"version": 2')])assert.throws(()=>parseThemes(text));
 assert.equal({}.polluted,undefined);
});
test("malformed optional settings do not discard valid siblings",()=>{
 assert.deepEqual(visualSnapshot({design:{padding:7,family:"bad"},studio:{mode:"dark",edges:{0:{width:-9}}}}),{design:{padding:7},studio:{mode:"dark"}});
});

