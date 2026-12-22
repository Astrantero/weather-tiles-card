import { test } from "node:test";
import assert from "node:assert/strict";

// Minimal DOM for exercising the editor without a running HA instance.
class Element extends EventTarget {
  constructor(tag="root"){
    super(); this.tag=tag; this.children=[]; this.style={}; this.validity={valid:true};
  }
  attachShadow(){this.shadowRoot=new Element();}
  append(...nodes){this.children.push(...nodes);}
  add(node){this.append(node);}
  setAttribute(k,v){this[k]=String(v);}
  focus(){}
  get firstElementChild(){return this.children[0];}
  get firstChild(){return this.children[0];}
  get lastElementChild(){return this.children.at(-1);}
  get lastChild(){return this.children.at(-1);}
  get childElementCount(){return this.children.length;}
  getElementById(id){return this.querySelector("#"+id);}
  querySelector(css){
    for(const node of this.children){
      if(!node.tag)continue;
      if(css==="#"+node.id||css==="."+node.className||css===node.tag)return node;
      const result=node.querySelector(css);
      if(result)return result;
    }
  }
  set innerHTML(html){this.children=[];this.insertAdjacentHTML("beforeend",html);}
  insertAdjacentHTML(_,html){
    const stack=[this];
    for(const [,closing,tag,attrs] of html.matchAll(/<(\/?)([\w-]+)([^>]*)>/g)){
      if(closing){stack.pop();continue;}
      const child=new Element(tag);
      for(const [,key,value] of attrs.matchAll(/([\w-]+)="([^"]*)"/g))child[key==="class"?"className":key]=value;
      stack.at(-1).append(child);
      if(tag!=="input")stack.push(child);
    }
  }
}
const registered=new Map();
globalThis.HTMLElement=Element;
globalThis.Option=class {constructor(label,value){this.label=label;this.value=value;}};
globalThis.document={createElement(tag){const C=registered.get(tag);return C?new C():new Element(tag);}};
globalThis.window={};
globalThis.customElements={get:k=>registered.get(k),define(k,v){assert.ok(!registered.has(k));registered.set(k,v);}};
const {WeatherTilesCard}=await import("../weather-tiles-card.js");
const editor=(options={})=>{
  const e=WeatherTilesCard.getConfigElement();
  e.setConfig({type:"custom:weather-tiles-card",entity:"weather.home",...options});
  e.hass={states:{}};
  return e;
};
test("editor builds all tabs with sliders and paired numeric inputs for each number",()=>{
  const e=editor(),seen=new Set();
  const fields=WeatherTilesCard.getConfigForm().schema.flatMap(s=>s.schema||[s]);
  for(const tab of ["Weather","Appearance","Behavior"]){
    e.$("tab-"+tab).onclick();
    for(const f of fields){
      const row=e.$("row-"+f.name);if(!row)continue;
      assert(!seen.has(f.name));seen.add(f.name);
      if(f.selector.number){
        const [slider,input]=row.lastElementChild.children;
        assert.equal(slider.type,"range");assert.equal(input.type,"number");
        assert.equal(slider.value,input.value);
      }
    }
  }
  for(const f of fields.filter(x=>!seen.has(x.name))){
    if(["show_time","show_dates"].includes(f.name)){
      e.$("tab-Weather").onclick();const scope=f.name==="show_time"?"now":"forecast";
      e.$(scope+"-body").onclick();assert.ok(e.$("field-"+f.name));seen.add(f.name);continue;
    }
    const id=f.name.slice(0,-7);e.$("tab-Weather").onclick();e.$("now-body").onclick();
    e.$(e.kind+"-footer").onclick();
    const key=id.startsWith("wind_")?"wind":id==="observation_time"?"show_time":id;
    if(!e.$("edit-"+key))e.$(e.kind+"-body").onclick();
    e.$("edit-"+key).onclick();assert.ok(e.$("row-"+f.name),f.name);seen.add(f.name)
  }assert.equal(seen.size,fields.length);
});
test("freshness units, numeric entry, range input, disabling and restoring",()=>{
  const e=editor();e.$("tab-Behavior").onclick();
  const [s,n]=e.$("row-forecast_stale_minutes").lastElementChild.children;
  assert.equal(s.max,24);assert.equal(n.value,6);
  s.value=12;s.oninput();assert.equal(e.config.forecast_stale_minutes,720);
  n.value="3.5";n.oninput();assert.equal(e.config.forecast_stale_minutes,210);assert.equal(+s.value,3.5);
  const obs=e.$("input-now_stale_minutes");assert.equal(obs.max,180);assert.equal(obs.value,60);
  const toggle=()=>e.$("row-forecast_stale_minutes").firstChild.lastChild;
  toggle().checked=false;toggle().onchange();assert.equal(e.config.forecast_stale_minutes,0);
  toggle().checked=true;toggle().onchange();assert.equal(e.config.forecast_stale_minutes,210);
});
test("swatches, hex input, conditional fields, reset and undo preserve sources",()=>{
  const e=editor({now_path:"/home/now",now_stale_minutes:30,alert_entity:"sensor.alert"});
  let last;
  e.addEventListener("config-changed",ev=>{last=ev.detail.config;e.setConfig(last);});
  e.$("tab-Appearance").onclick();
  assert.equal(e.$("input-now_color").value,"#0085CA");
  assert.equal(e.$("input-forecast_color").value,"#071A40");
  assert.equal(e.$("input-border_color").value,"#FFD700");
  assert.equal(e.$("input-now_primary_color").value,"#FFFFFF");
  const code=e.$("row-now_color").lastChild.lastChild;
  code.value="#FFAABB";code.oninput();
  assert.deepEqual(last.now_color,[255,170,187]);assert.equal(last.alert_entity,undefined);
  e.$("reset-bg").onclick();assert.equal(last.now_color,undefined);
  e.$("undo").onclick();assert.deepEqual(last.now_color,[255,170,187]);
  e.edit("gradient_strength",0,true);assert.ok(e.$("row-gradient_direction").hidden);
  e.edit("text_mode","custom");assert.equal(e.$("row-now_icon_color").hidden,false);
  e.edit("corner_radius",20,true);
  e.$("all").onclick();
  assert.deepEqual(last,{type:"custom:weather-tiles-card",entity:"weather.home",now_path:"/home/now",now_stale_minutes:30});
});
test("native form forwards a sensor change and clearing the selection removes its key",()=>{
  registered.set("ha-form",Element);
  const e=editor();
  e.$(e.kind+"-body").onclick();e.$("edit-temperature").onclick();
  const setTemp=id=>e.$("input-temperature_entity").dispatchEvent(new CustomEvent("value-changed",{detail:{value:{temperature_entity:id}}}));
  setTemp("sensor.station_temperature");assert.equal(e.config.temperature_entity,"sensor.station_temperature");
  setTemp(undefined);assert.equal(e.config.temperature_entity,undefined);
});

test("HA theme switches update the icon palette without resetting the draft",()=>{
  const e=editor();
  e.edit("forecast_days",3);
  e.hass={themes:{darkMode:true}};
  assert.equal(e["data-theme"],"dark");
  e.hass={themes:{darkMode:false}};
  assert.equal(e["data-theme"],"light");
  assert.equal(e.config.forecast_days,3);
});
test("choosing zero days enables NOW and hiding NOW restores forecasts",()=>{
  const e=editor({show_current:false});
  e.edit("forecast_days",0,true);
  assert.equal(e.values.show_current,true);
  assert.equal(e.values.forecast_days,0);
  assert.ok(e.$("input-show_current").checked);
  e.edit("show_current",false);
  assert.equal(e.values.forecast_days,7);
  assert.equal(e.values.show_current,false);
});

test("presets preserve source, visibility, theme and spacing, and undo restores styling",()=>{
 const e=editor({now_color:[22,55,77],temperature_entity:"sensor.station_temperature",now_elements:["temperature"],column_gap:15,follow_theme:true});
 const original=structuredClone(e.config);
 e.$("tab-Appearance").onclick();
 assert.equal(e.$("follow")["aria-pressed"],"true");
 assert.equal(e.$("preset-native"),undefined);
 e.$("preset-gold").onclick();
 assert.equal(e.config.now_color,undefined);
 assert.deepEqual(e.config.now_elements,["temperature"]);
 assert.equal(e.config.temperature_entity,"sensor.station_temperature");
 assert.equal(e.config.column_gap,15);
 assert.equal(e.config.follow_theme,true);
 e.$("undo").onclick();
 assert.deepEqual(e.config,original);
 e.selectPreset("station");
 assert.deepEqual(e.config.now_elements,["temperature"]);
 e.undo();
 assert.deepEqual(e.config,original);
});
test("separate element lists and master wind switch keep prior choices",()=>{
 const e=editor({adjust_low:false});
 const toggle=(key,val)=>{const el=e.$("field-"+key);el.checked=val;el.onchange()};
 e.$(e.kind+"-footer").onclick();
 toggle("wind",false);
 assert.ok(e.config.now_hidden.includes("wind"));
 e.$("edit-wind").onclick();assert.ok(e.$("row-wind_gust_entity"));
 toggle("wind",true);e.$(e.kind+"-body").onclick();
 toggle("icon",false);
 toggle("show_time",false);
 assert.equal(e.config.show_time,false);
 e.$("forecast-"+e.page).onclick();
 assert.ok(e.$("field-icon").checked);
 toggle("low",false);
 assert.ok(!e.config.forecast_elements.includes("low"));
 assert.ok(e.config.now_elements.includes("observed_low"));
 assert.ok(!e.config.now_elements.includes("icon"));
 assert.equal(e.config.adjust_low,false);
});
test("inspect daily extras only while editing forecasts and release on leaving",async()=>{
 const e=editor();
 let subscriptions=0,releases=0;
 e.hass={states:{"weather.home":{attributes:{supported_features:1}}},connection:{subscribeMessage(cb){
   subscriptions++;cb({forecast:[{snowfall:0,temperature:2,other:{},snowfall_unit:"in"}]});
   return ()=>{releases++};
 }}};
 assert.equal(subscriptions,0);
 e.$(e.kind+"-footer").onclick();
 e.$("forecast-"+e.page).onclick();
 await new Promise(setImmediate);
 assert.ok(e.$("field-attr:snowfall"));
 assert.ok(!e.$("field-attr:other"));
 assert.ok(!e.$("field-attr:snowfall_unit"));
 e.$("now-"+e.page).onclick();
 await new Promise(setImmediate);
 assert.deepEqual([subscriptions,releases],[1,1]);
});
test("gold survives opening the custom text and icon controls on both tiles",()=>{
 const e=editor({preset:"gold"});
 e.$("tab-Appearance").onclick();
 e.edit("text_mode","custom");
 for(const key of ["now_primary_color","now_icon_color","forecast_icon_color"])
  assert.deepEqual(e.config[key],[255,215,0]);
 assert.equal(e.$("input-forecast_icon_color").value,"#FFD700");
});
test("extra daily readings refresh if a sensor reports after the editor opens",()=>{
 const e=editor({forecast_entity:"sensor.forecast"});
 e.$(e.kind+"-footer").onclick();
 e.$("forecast-"+e.page).onclick();
 assert.ok(!e.$("field-attr:snowfall"));
 e.hass={states:{"sensor.forecast":{attributes:{daily:[{snowfall:0}]}}}};
 assert.ok(e.$("field-attr:snowfall"));
});

test("dimensional controls follow the icon style and survive all eight presets",()=>{
 const e=editor();
 e.$("tab-Appearance").onclick();
 assert.equal(e.$("row-icon_motion").hidden,true);
 e.edit("icon_style","dimensional");
 assert.equal(e.$("row-icon_motion").hidden,false);
 assert.equal(e.$("input-icon_motion").value,"subtle");
 e.edit("icon_motion","dynamic");
 e.edit("icon_contrast","light");
 for(const name of ["clear","range","temperature","station","minimal","daylight","gold","contrast","signature"]){
   e.selectPreset(name);
   assert.equal(e.config.icon_style,"dimensional");
   assert.equal(e.config.icon_motion,"dynamic");
   assert.equal(e.config.icon_contrast,"light");
 }
 e.edit("icon_style","classic");
 assert.equal(e.$("row-icon_contrast").hidden,true);
 e.undo();assert.equal(e.$("row-icon_contrast").hidden,false);
});
test("station overrides remain editable without changing the tile body",()=>{
 const e=editor({now_elements:["icon"]});
 const ids=["apparent_temperature","humidity","dew_point","pressure","uv_index","cloud_coverage","visibility","ozone","precipitation","precipitation_probability"];
 e.$(e.kind+"-footer").onclick();
 for(const id of ids)assert.ok(!e.$("edit-"+id).disabled);
 e.edit("humidity_entity","sensor.humidity");
 assert.deepEqual(e.config.now_elements,["icon"]);
 assert.equal(e.$("field-humidity").checked,true);
 for(const id of ids)assert.ok(e.$("field-"+id));
 e.$("forecast-"+e.page).onclick();
 for(const id of [...ids,"is_daytime","forecast_time"])assert.ok(e.$("field-"+id));
});

test("extra forecast parameters remain selectable when a secondary provider fails",async()=>{
 const e=editor({forecast_weather_entity:"weather.alt"});
 let released=0;
 e.hass={states:{"weather.alt":{attributes:{supported_features:1}},"weather.home":{attributes:{supported_features:1}}},connection:{subscribeMessage(cb,m){
   if(m.entity_id==="weather.alt")throw new Error("offline");
   cb({forecast:[{freezing_level:2500,freezing_level_unit:"m"}]});
   return ()=>{released++};
 }}};
 e.$(e.kind+"-footer").onclick();
 e.$("forecast-"+e.page).onclick();
 await new Promise(setImmediate);
 assert.ok(e.$("field-attr:freezing_level"));
 e.$("tab-Behavior").onclick();await new Promise(setImmediate);
 assert.equal(released,1);
});

test("fallback is offered only if the attribute exists and never for daily extremes",()=>{
 const e=editor({temperature_entity:"sensor.t",observed_high_entity:"sensor.h",observed_low_entity:"sensor.l",wind_gust_entity:"sensor.g"});
 e.hass={states:{"weather.home":{state:"unavailable",attributes:{temperature:0,observed_high:91,observed_low:10}}}};
 e.$(e.kind+"-body").onclick();e.$("edit-temperature").onclick();
 assert.ok(e.$("fallback-temperature"));
 for(const key of ["observed_high","observed_low","wind_gust"]){
  if(key==="wind_gust")e.$(e.kind+"-footer").onclick();
  e.$("edit-"+(key==="wind_gust"?"wind":key)).onclick();
  assert.equal(e.$("fallback-"+key),undefined);
 }
});

test("New cards start with all dates and remember the custom count",()=>{
 const e=editor(WeatherTilesCard.getStubConfig({states:{}}));
 const choose=v=>{const p=e.$("periods");p.value=v;p.onchange()};
 assert.equal(e.$("periods").value,"all");
 assert.ok(e.$("row-forecast_days").hidden);
 choose("custom");
 assert.equal(e.values.forecast_days,7);
 assert.equal(e.$("row-forecast_days").hidden,false);
 e.edit("forecast_days",12);
 choose("all");choose("custom");assert.equal(e.values.forecast_days,12);
 assert.equal(editor({forecast_days:3}).$("periods").value,"custom");
});
test("Primary and footer sections keep the current editor open across edits",()=>{
 const e=editor();
 for(const scope of ["now","forecast"]){
   e.$(scope+"-footer").onclick();
   e.$("edit-wind").onclick();
   assert.ok(e.sectionOpen&&e.open.has(scope)&&e.$("footer-content"));
   e.$(scope+"-body").onclick();
   assert.ok(e.sectionOpen&&e.$("field-icon"));
 }
});
