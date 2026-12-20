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
  assert.equal(seen.size,fields.length);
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
  const setTemp=id=>e.$("input-temperature_entity").dispatchEvent(new CustomEvent("value-changed",{detail:{value:{temperature_entity:id}}}));
  setTemp("sensor.porch");assert.equal(e.config.temperature_entity,"sensor.porch");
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
