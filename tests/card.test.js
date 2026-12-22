import assert from "node:assert/strict";
import { test } from "node:test";

class ElementStub extends EventTarget {
  constructor(tag = "") {
    super();
    this.tagName = tag.toUpperCase();
    this.children = [];
    this.attributes = new Map();
    this.style = { properties: new Map(), setProperty(k, v) { this.properties.set(k, v); } };
    this.isConnected = true;
    this.ownerDocument = globalThis.document;
  }
  set innerHTML(value) {
    this.html = value;
    this.ids = new Map([...value.matchAll(/id="([\w-]+)"/g)].map((m) => [m[1], new ElementStub()]));
  }
  get innerHTML() { return this.html; }
  getElementById(id) { return this.ids.get(id); }
  attachShadow() { this.shadowRoot = new ElementStub(); }
  setAttribute(key, value) { this.attributes.set(key, value); }
  toggleAttribute(key, enabled) {
    if (enabled) this.attributes.set(key, "");
    else this.attributes.delete(key);
  }
  append(...items) { this.children.push(...items); }
  replaceChildren(...items) { this.children = items; }
  getBoundingClientRect() { return { width: 400 }; }
}

const registered = new Map();
globalThis.HTMLElement = ElementStub;
globalThis.document = { createElement(tag) {
  const ElementClass = registered.get(tag);
  return ElementClass ? new ElementClass() : new ElementStub(tag);
} };
globalThis.window = {};
globalThis.customElements = {
  define(name, cls) { registered.set(name, cls); },
  get(name) { return registered.get(name); },
};
globalThis.ResizeObserver = class {
  constructor(callback) { this.width = (width) => callback([{ contentRect: { width } }]); }
  observe() {}
  disconnect() {}
};

const { WeatherTilesCard } = await import("../weather-tiles-card.js");
const repoManifest = JSON.parse(await (await import("node:fs/promises")).readFile(
  new URL("../hacs.json", import.meta.url), "utf-8",
));
const wait = () => new Promise((resolve) => setImmediate(resolve));
const date = (days = 0) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
const entities = {
  "weather.primary": { entity_id: "weather.primary", state: "clear", last_updated: new Date().toISOString(),
    attributes: { friendly_name: "Outdoor weather", temperature: 43, temperature_unit: "°F", supported_features: 1 } },
  "weather.other": { entity_id: "weather.other", state: "rainy",
    attributes: { friendly_name: "Other forecast", supported_features: 1 } },
  "sensor.high": { entity_id: "sensor.high", state: "60",
    attributes: { measurement_date: date(), unit_of_measurement: "°F", friendly_name: "Today's high" } },
};
const createHA = (connection) => ({ connection, config: { time_zone: "UTC", unit_system: { temperature: "°F" } },
  states: { ...entities } });

test("registers the exact download in the card picker and provides a normal editor", () => {
  assert.equal(repoManifest.name, "Weather Tiles Card");
  assert.equal(window.customCards[0].type, "weather-tiles-card");
  assert.equal(WeatherTilesCard.getConfigElement().constructor, registered.get("weather-tiles-card-editor"));
  assert.equal(repoManifest.filename, "weather-tiles-card.js");
  assert.equal(registered.get("weather-tiles-card"), WeatherTilesCard);
  assert.deepEqual(window.customCards.map((entry) => entry.name), [repoManifest.name]);
  assert.equal(WeatherTilesCard.getStubConfig({
    states: { "weather.hourly": { entity_id: "weather.hourly", attributes: { supported_features: 2 } }, ...entities },
  }).entity, "weather.primary");
  const form = WeatherTilesCard.getConfigForm();
  const groups = form.schema.filter((item) => item.type === "expandable");
  assert.deepEqual(groups.map((g) => g.title), ["Current conditions", "Forecast", "Layout", "Colors and gradients", "Text and icon colors", "Typography", "Weather icons", "Tile styling", "Footer", "Daily observations", "Navigation", "Advanced"]);
  assert.ok(groups.every((g) => g.flatten === true));
  const fields = form.schema.flatMap((item) => item.schema || [item]);
  const byName = Object.fromEntries(fields.map((f) => [f.name, f]));
  assert.equal(fields.length, Object.keys(byName).length);
  for (const f of fields) {
    assert.ok(form.computeLabel(f));
    assert.equal(Object.keys(f.selector).length, 1);
  }
  assert.match(form.computeHelper(byName.entity), /weather entity/);
  assert.equal(byName.entity.selector.entity.filter[0].domain, "weather");
  assert.equal(byName.entity.required, undefined);
  assert.equal(byName.forecast_days.default, 7);
  assert.equal(byName.show_current.default, true);
  assert.equal(byName.minimum_card_width.default, 84);
  assert.equal(byName.forecast_entity.selector.entity.filter[0].domain, "sensor");
  assert.deepEqual(byName.observed_high_entity.selector.entity.filter[0].domain, ["sensor", "input_number"]);
  for (const name of ["observed_low_entity", "rain_today_entity",
    "utc_midnight_is_date", "now_path", "today_path", "forecast_path"]) assert.ok(byName[name]);
  assert.equal(byName.tile_height.visible.value, "custom");
  assert.equal(byName.adjust_low.default, true);
  assert.equal(byName.adjust_high.default, true);
});

test("subscribes to daily forecasts, fits on width changes and removes old subscriptions", async (t) => {
  const subscriptions = [];
  const connection = { subscribeMessage(callback, message) {
    const sub = { callback, message, unsubscribed: false };
    subscriptions.push(sub);
    return Promise.resolve(() => { sub.unsubscribed = true; });
  } };
  const card = new WeatherTilesCard();
  t.after(() => { card.isConnected = false; card.disconnectedCallback(); });
  card.setConfig({ entity: "weather.primary", observed_high_entity: "sensor.high", now_path: "//outside.example" });
  card.hass = createHA(connection);
  card.connectedCallback();
  await wait();
  assert.equal(subscriptions.length, 1);
  assert.deepEqual(subscriptions[0].message, {
    type: "weather/subscribe_forecast", forecast_type: "daily", entity_id: "weather.primary",
  });
  assert.match(card._status.textContent, /Loading/);
  const forecast = Array.from({ length: 7 }, (_, i) => ({ datetime: date(i), temperature: 48, templow: 22 }));
  subscriptions[0].callback({ forecast });
  await wait();
  assert.deepEqual(card._rows.children.map((r) => r.children.length), [4, 4]);
  assert.equal(card._rows.children[0].children[0].tagName, "ARTICLE");
  assert.match(card._rows.children[0].children[1].innerHTML, /wx-main">60°/);
  card._resize.width(760);
  await wait();
  assert.deepEqual(card._rows.children.map((r) => r.children.length), [8]);
  card.setConfig({ entity: "weather.other", forecast_days: 2, now_path: "/home/current" });
  await wait();
  assert.equal(subscriptions.length, 2);
  assert.equal(subscriptions[0].unsubscribed, true);
  assert.equal(subscriptions[1].message.entity_id, "weather.other");
  subscriptions[0].callback({ forecast });
  await wait();
  assert.equal(card._lastTileCount, 1);
  subscriptions[1].callback({ forecast });
  await wait();
  assert.equal(card._lastTileCount, 3);
  assert.equal(card._rows.children[0].children[0].innerHTML.match(/href="([^"]+)"/)?.[1], "/home/current");
});

test("reports a provider error and still renders NOW", async (t) => {
  const card = new WeatherTilesCard();
  t.after(() => { card.isConnected = false; card.disconnectedCallback(); });
  card.setConfig({ entity: "weather.primary" });
  card.hass = createHA({ subscribeMessage() { return Promise.reject(new Error("Connection closed")); } });
  card.connectedCallback();
  await wait();
  assert.equal(card._lastTileCount, 1);
  assert.match(card._status.textContent, /Could not load/);
});

test("uses optional local forecast without subscribing", async (t) => {
  const card = new WeatherTilesCard();
  t.after(() => { card.isConnected = false; card.disconnectedCallback(); });
  card.setConfig({ entity: "weather.primary", forecast_entity: "sensor.forecast" });
  const hass = createHA({ subscribeMessage() { assert.fail("Should read local forecast sensor"); } });
  hass.states["sensor.forecast"] = { state: "1", attributes: { daily: [{ date: date(), temperature: 39 }] } };
  card.hass = hass;
  card.connectedCallback();
  await wait();
  assert.equal(card._lastTileCount, 2);
  assert.equal(card._status.hidden, true);
});

function mounted(t, config, hass = createHA()) {
  const card = new WeatherTilesCard();
  t.after(() => { card.isConnected = false; card.disconnectedCallback(); });
  card.setConfig(config);
  card.hass = hass;
  card.connectedCallback();
  return card;
}

test("empty or cleared entity is blank, stops timers and disconnects", async (t) => {
  let released = 0;
  const card = mounted(t, {}, createHA({ subscribeMessage() { return () => { released++; }; } }));
  await wait();
  assert.equal(card._rows.children.length, 0);
  assert.equal(card._status.textContent, "");
  assert.ok(card._status.hidden);
  card.setConfig({ entity: "weather.primary" });
  await wait();
  assert.equal(card._lastTileCount, 1);
  assert.ok(card._clockTimer);
  card.setConfig({ entity: " " });
  await wait();
  assert.equal(released, 1);
  assert.equal(card._rows.children.length, 0);
  assert.equal(card._status.textContent, "");
  assert.equal(card._clockTimer, undefined);
});

test("omits absent observations, never shows partial separators and keeps zeros", async (t) => {
  const hass = createHA();
  hass.states["sensor.low"] = { state: "0", attributes: { date: date(), unit_of_measurement: "°F" } };
  hass.states["sensor.forecast"] = { state: "1", attributes: { daily: [{ date: date(), precipitation_probability: 0 }] } };
  const config = { precipitation_mode:"always", entity: "weather.primary", forecast_entity: "sensor.forecast" };
  const card = mounted(t, config, hass);
  const html = () => card._rows.children[0].children[0].innerHTML;
  await wait();
  assert.doesNotMatch(html(), /—|wx-slash|↑|↓/);
  assert.match(card._rows.children[0].children[1].innerHTML, /0%/);
  assert.doesNotMatch(card._rows.children[0].children[1].innerHTML, /—|help-circle/);
  card.setConfig({ ...config, observed_low_entity: "sensor.low" });
  await wait();
  assert.match(html(), /Low 0°/);
  card.setConfig({ ...config, observed_high_entity: "sensor.high" });
  await wait();
  assert.match(html(), /High 60°/);
  card.setConfig({ ...config, observed_low_entity: "sensor.low", observed_high_entity: "sensor.high" });
  await wait();
  assert.match(html(), /H 60°.*L 0°/);
});

test("Sections sizing, height presets, custom bounds, gaps and masonry estimate", async (t) => {
  const config = { entity: "weather.primary" };
  const card = mounted(t, config);
  await wait();
  assert.equal(card.getGridOptions().rows, "auto");
  assert.equal(card.getCardSize(), 3);
  for (const [tile_size, height] of [["compact", 96], ["standard", 120], ["large", 152], ["extra_large", 184], ["custom", 205]]) {
    card.setConfig({ ...config, tile_size, tile_height: 205 });
    await wait();
    assert.equal(card._rows.style.properties.get("--tile-height"), height + "px");
    assert.equal(card.getCardSize(), Math.ceil(height / 50));
  }
  card.setConfig({ ...config, height_mode: "manual", row_gap: 0, column_gap: 6, tile_size: "custom", tile_height: 999 });
  await wait();
  assert.deepEqual(card.getGridOptions(), { columns: "full", rows: 4, min_columns: 3, min_rows: 2 });
  assert.ok(card.attributes.has("manual-height"));
  assert.equal(card._rows.style.properties.get("--row-gap"), "0px");
  assert.equal(card._rows.style.properties.get("--column-gap"), "6px");
  assert.equal(card._rows.style.properties.get("--tile-height"), "320px");
  card.setConfig(config);
  await wait();
  assert.equal(card.attributes.has("manual-height"), false);
});

test("unchanged rows survive updates and locale changes refresh the affected tiles", async (t) => {
  const hass = createHA();
  hass.locale = { language: "en-US", time_format: "12" };
  hass.states["sensor.daily"] = { state: "1", attributes: { daily: [{ date: date(), temperature: 44 }] } };
  const config = { entity: "weather.primary", forecast_entity: "sensor.daily", now_path: "/weather" };
  const card = mounted(t, config, hass);
  await wait();
  const row = card._rows.children[0];
  const [current, today] = row.children;
  const original = today.ids;
  const timer = card._clockTimer;
  assert.match(current.innerHTML, /[AP]M/);
  card.hass = { ...hass, states: { ...hass.states, "sensor.other": { state: "1" } } };
  await wait();
  assert.equal(card._clockTimer, timer);
  card.hass = { ...hass, locale: { ...hass.locale, time_format: "24" } };
  await wait();
  assert.equal(card._rows.children[0], row);
  assert.equal(row.children[0], current);
  assert.doesNotMatch(current.innerHTML, /[AP]M/);
  assert.equal(row.children[1].ids, original);
  card.setConfig({ ...config, now_path: "" });
  await wait();
  assert.equal(card._rows.children[0].children[0].tagName, "ARTICLE");
  assert.equal(card._rows.children[0].children[1], today);
});

test("the next scheduled wake changes stale labels", async (t) => {
  const start = Date.parse("2026-02-01T08:00:00Z");
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: start });
  const hass = createHA();
  hass.states["weather.primary"] = { ...entities["weather.primary"], last_updated: new Date(start).toISOString() };
  const card = mounted(t, { entity: "weather.primary", now_stale_minutes: 1 }, hass);
  await wait();
  t.mock.timers.tick(30050);
  await wait();
  assert.doesNotMatch(card._rows.children[0].children[0].innerHTML, /STALE/);
  t.mock.timers.tick(30000);
  await wait();
  assert.match(card._rows.children[0].children[0].innerHTML, /STALE/);
});

test("v0.1.1 flat configuration keeps its observations, links and forecast source", async (t) => {
  const hass = createHA();
  const config = Object.freeze({
    type: "custom:weather-tiles-card", entity: "weather.primary", show_current: true,
    forecast_days: 2, minimum_card_width: 80, forecast_entity: "sensor.daily",
    observed_high_entity: "sensor.high", observed_low_entity: "sensor.low", rain_today_entity: "sensor.rain",
    utc_midnight_is_date: true,
    now_path: "/local/now", today_path: "/local/today", forecast_path: "/local/days",
  });
  hass.states["sensor.daily"] = { state: "ok", attributes: { daily: [0, 1, 2].map((days) =>
    ({ datetime: date(days) + "T00:00:00Z", temperature: 44, templow: 32 })) } };
  hass.states["sensor.low"] = { state: "26", attributes: { date: date() } };
  hass.states["sensor.rain"] = { state: "1.5", attributes: { date: date(), unit_of_measurement: "mm" } };
  const card = mounted(t, config, hass);
  await wait();
  const tiles = card._rows.children[0].children;
  assert.deepEqual(tiles.map((tile) => tile.innerHTML.match(/href="([^"]+)"/)?.[1]), [config.now_path, config.today_path, config.forecast_path]);
  assert.match(tiles[0].innerHTML, /1.5 mm/);
  assert.match(tiles[0].innerHTML, /60°.*26°/);
  assert.match(tiles[1].innerHTML, /wx-main">60°/);
  assert.match(tiles[1].innerHTML, /26°/);
  assert.match(tiles[2].innerHTML, /wx-main">44°/);
  assert.equal(card._minimumWidth, 80);
  assert.equal(card._tileHeight, 120);
});

test("midnight advances TODAY without requiring a new provider message", async (t) => {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: Date.parse("2026-12-31T23:59:30Z") });
  const hass = createHA();
  hass.states["sensor.daily"] = { state: "ok", attributes: { daily: [
    { date: "2026-12-31", temperature: 45 }, { date: "2027-01-01", temperature: 48 }] } };
  const card = mounted(t, { entity: "weather.primary", forecast_entity: "sensor.daily", show_current: false }, hass);
  await wait();
  assert.equal(card._lastTileCount, 2);
  t.mock.timers.tick(30100);
  await wait();
  assert.equal(card._lastTileCount, 1);
  const today = card._rows.children[0].children[0];
  assert.match(today.innerHTML, /TODAY.*1\/1/);
  assert.match(today.innerHTML, /wx-main">48°/);
});

test("a provider gaining daily support can subscribe without reloading", async (t) => {
  let calls = 0;
  const hass = createHA({ subscribeMessage() { calls++; return () => {}; } });
  const unsupported = { ...entities["weather.primary"], attributes: { supported_features: 0 } };
  const card = mounted(t, { entity: "weather.primary" }, { ...hass, states: { "weather.primary": unsupported } });
  await wait();
  assert.equal(calls, 0);
  assert.match(card._status.textContent, /does not provide/);
  card.hass = hass;
  await wait();
  assert.equal(calls, 1);
});

test("sensor-only setup subscribes to nothing, updates and clears cleanly",async(t)=>{
  const hass=createHA({subscribeMessage(){assert.fail("No provider configured");}});
  hass.states["sensor.t"]={state:"45",attributes:{unit_of_measurement:"°F"}};
  const card=mounted(t,{temperature_entity:"sensor.t"},hass);
  await wait();
  assert.equal(card._status.hidden,true);
  assert.equal(card._lastTileCount,1);
  assert.match(card._rows.children[0].children[0].innerHTML,/45°/);
  card.hass={...hass,states:{"sensor.t":{state:"unknown"}}};
  await wait();
  assert.equal(card._lastTileCount,0);
  card.setConfig({observed_high_entity:"sensor.high"});
  card.hass=hass;
  await wait();
  assert.equal(card._lastTileCount,1);
  assert.match(card._rows.children[0].children[0].innerHTML,/High 60°/);
});

test("unavailable weather preserves its subscription and retained data through sensor recovery",async(t)=>{
  const callbacks=[];
  const hass=createHA({subscribeMessage(fn){callbacks.push(fn);return ()=>{};}});
  const card=mounted(t,{entity:"weather.primary",temperature_entity:"sensor.t"},hass);
  await wait();
  callbacks[0]({forecast:[{date:date(),temperature:60}]});
  const states={...hass.states,"weather.primary":{...entities["weather.primary"],state:"unavailable"}};
  card.hass={...hass,states};
  await wait();
  assert.equal(card._lastTileCount,2);
  assert.match(card._rows.children[0].children[0].innerHTML,/43°/);
  card.hass={...hass,states:{...states,"sensor.t":{state:"50",attributes:{unit_of_measurement:"°F"}}}};
  await wait();
  assert.match(card._rows.children[0].children[0].innerHTML,/50°/);
  assert.equal(callbacks.length,1);
});

test("switches sources in priority order and ignores obsolete lower-priority messages",async(t)=>{
  const send={};
  const hass=createHA({subscribeMessage(fn,msg){send[msg.entity_id]=fn;return ()=>{};}});
  const states={...hass.states,"weather.other":{...entities["weather.other"],attributes:{temperature_unit:"°C"}}};
  const card=mounted(t,{entity:"weather.primary",forecast_weather_entity:"weather.other",
    forecast_entity:"sensor.daily"},{...hass,states});
  await wait();
  const row=(temperature)=>[{date:date(),temperature}];
  send["weather.primary"]({forecast:row(44)});
  await wait();
  const today=()=>card._rows.children[0].children[1].innerHTML;
  assert.match(today(),/44°/);
  send["weather.other"]({forecast:row(10)});
  await wait();
  assert.match(today(),/50°/);
  card.hass={...hass,states:{...states,"sensor.daily":{state:"ok",attributes:{daily:row(56)}}}};
  await wait();
  send["weather.other"]({forecast:row(20)});
  await wait();
  assert.match(today(),/56°/);
  assert.equal(card._feeds.size,0);
});

test("appearance edits retain live data, existing DOM, and the forecast subscription",async(t)=>{
  let total=0;
  const hass=createHA({subscribeMessage(){total++;return ()=>{};}});
  const cfg={entity:"weather.primary"};
  const card=mounted(t,cfg,hass);
  await wait();
  const tile=card._rows.children[0].children[0];
  card.preview=true;
  card.setConfig({...cfg,heading_size:14,background_opacity:55});
  await wait();
  assert.equal(total,1);
  assert.equal(card._note.hidden,false);
  assert.equal(card._rows.style.properties.get("--title"),"14");
  assert.equal(card._rows.children[0].children[0],tile);
  card.preview=false;
  assert.equal(card._note.hidden,true);
});

test("failed forecast retries without reloading or losing NOW",async(t)=>{
  t.mock.timers.enable({apis:["Date","setTimeout"],now:Date.parse("2026-06-08T01:00:00Z")});
  let attempts=0;
  const card=mounted(t,{entity:"weather.primary"},createHA({subscribeMessage(fn){
    if(++attempts===1) throw Error("temporary error");
    fn({forecast:[{date:date(),temperature:55}]});
    return ()=>{};
  }}));
  await wait();
  assert.equal(card._lastTileCount,1);
  t.mock.timers.tick(60100);
  await wait();
  assert.equal(attempts,2);
  assert.equal(card._lastTileCount,2);
  assert.equal(card._status.hidden,true);
});

test("legacy alert keys neither render nor keep an empty card alive",async(t)=>{
  const hass=createHA();
  hass.states["sensor.old"]={state:"1",attributes:{Alerts:[{Event:"Test"}]}};
  const card=mounted(t,{alert_entity:"sensor.old",secondary_alert_entity:"sensor.old"},hass);
  await wait();
  assert.equal(card._lastTileCount,0);
  assert.equal(card._clockTimer,undefined);
  assert.equal(card.shadowRoot.getElementById("alerts"),undefined);
  assert.ok(!JSON.stringify(WeatherTilesCard.getConfigForm()).includes("alert_entity"));
});

test("NOW only skips forecasts, then releases a live feed when returning to zero days", async t => {
  let calls = 0, released = 0;
  const hass = createHA({subscribeMessage(){calls++; return () => {released++;};}});
  const config = {entity:"weather.primary",forecast_days:0};
  const card = mounted(t, config, hass);
  await wait();
  assert.equal(calls,0);
  assert.equal(card._lastTileCount,1);
  assert.ok(card._status.hidden);
  card.setConfig({...config,forecast_days:3});
  await wait();
  assert.equal(calls,1);
  card.setConfig(config);
  await wait();
  assert.equal(released,1);
  assert.equal(card._lastTileCount,1);
  assert.ok(card._status.hidden);
});

test("provider text is escaped and the diagnostic details stay off a stripped-down tile",async t=>{
 const h=createHA();
 const w=h.states["weather.primary"];
 h.states["weather.primary"]={...w,attributes:{...w.attributes,wind_speed:9,station_note:'<img src=x onerror="bad()">'}};
 const card=mounted(t,{entity:"weather.primary",forecast_days:0,now_footer:"attr:station_note",temperature_entity:"sensor.gone",now_elements:["temperature","attr:station_note"]},h);
 await wait();
 const markup=card._rows.children[0].children[0].innerHTML;
 assert.match(markup,/&lt;img/);
 assert.doesNotMatch(markup,/<img|sensor.gone|wx-sky/);
 assert.match(markup,/wx-main">43°/);
});
test("a single forecast temperature is visually unlabeled and has an accessible description",async t=>{
 const hass=createHA();
 hass.states["sensor.daily"]={state:"ok",attributes:{daily:[{date:date(),temperature:65,templow:31}]}};
 const cfg={forecast_entity:"sensor.daily",show_current:false,forecast_days:1};
 const card=mounted(t,{...cfg,forecast_elements:["high"]},hass);
 await wait();
 const markup=()=>card._rows.children[0].children[0].innerHTML;
 assert.match(markup(),/wx-main">65°</);
 assert.doesNotMatch(markup(),/High |Hi |Low /);
 assert.match(card._rows.children[0].children[0].attributes.get("aria-label"),/High 65/);
 card.setConfig({...cfg,forecast_elements:["low"]});
 await wait();
 assert.match(markup(),/wx-sub"[^>]*>31°</);
 assert.doesNotMatch(markup(),/High |Hi |Low /);
 assert.match(card._rows.children[0].children[0].attributes.get("aria-label"),/Low 31/);
});

for(const [flag,type] of [[4,"twice_daily"],[2,"hourly"]]){
 test("dashboard uses "+type+" as one local day without a helper",async t=>{
   const hass=createHA({subscribeMessage(cb,msg){
     assert.equal(msg.forecast_type,type);
     cb({forecast:flag===2?hourSeries(22,60):[{datetime:date()+"T04:00:00Z",temperature:22,is_daytime:false},{datetime:date()+"T13:00:00Z",temperature:60,is_daytime:true}]});
     return ()=>{};
   }});
   hass.states["weather.primary"]={...entities["weather.primary"],attributes:{supported_features:flag,temperature_unit:"°F"}};
   const card=mounted(t,{entity:"weather.primary",show_current:false},hass);
   await wait();
   assert.equal(card._lastTileCount,1);
   assert.equal(card._tiles[0].high,60);assert.equal(card._tiles[0].low,22);
 });
}
test("forecast sensor alone converts hourly Celsius to Fahrenheit",async t=>{
 const hass=createHA({subscribeMessage(){throw Error("no subscription expected")}});
 hass.states={"sensor.fc":{state:"ready",attributes:{temperature_unit:"°C",hourly:hourSeries(0,20)}}};
 const card=mounted(t,{forecast_entity:"sensor.fc",show_current:false},hass);
 await wait();
 assert.equal(card._lastTileCount,1);
 assert.equal(card._tiles[0].high,68);assert.equal(card._tiles[0].low,32);
});

function hourSeries(low,high){
 return Array.from({length:18},(_,i)=>({datetime:date()+"T"+String(i).padStart(2,"0")+":00:00Z",temperature:i?high:low}));
}
test("forecast without issue time expires on schedule, identical events don't reset age, fresh changes restore date",async t=>{
 const start=Date.parse("2026-02-01T08:00:00Z");
 t.mock.timers.enable({apis:["Date","setTimeout"],now:start});
 let send;
 const card=mounted(t,{entity:"weather.primary",show_current:false,forecast_stale_minutes:1},createHA({subscribeMessage(fn){send=fn;return ()=>{}}}));
 await wait();
 const update=async temperature=>{send({forecast:[{date:date(),temperature}]});await wait()};
 const header=()=>card._rows.children[0].children[0].innerHTML;
 await update(45);assert.doesNotMatch(header(),/STALE/);
 t.mock.timers.tick(45000);await update(45);t.mock.timers.tick(15100);await wait();
 assert.match(header(),/wx-time wx-stale[^>]*>STALE/);
 await update(46);assert.doesNotMatch(header(),/STALE/);assert.match(header(),/wx-time">2\/1/);
});
test("observed highs cannot create a forecast for a short hourly day",async t=>{
 const hass=createHA({});
 hass.states={"sensor.fc":{state:"ready",attributes:{hourly:hourSeries(0,20).slice(1)}},"sensor.high":{state:"75",attributes:{date:date()}}};
 const card=mounted(t,{forecast_entity:"sensor.fc",forecast_days:3,observed_high_entity:"sensor.high"},hass);
 await wait();assert.equal(card._tiles.some(tile=>!tile.current),false);
});
