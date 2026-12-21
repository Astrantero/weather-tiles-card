import { test } from "node:test";
import assert from "node:assert/strict";
import { balancedRows, weatherTiles } from "../weather-tiles-card.js";

const now = Date.parse("2026-12-31T23:30:00-07:00");
const weather = {
  entity_id: "weather.home",
  state: "partlycloudy",
  last_updated: "2026-12-31T23:25:00-07:00",
  attributes: { temperature: 35, temperature_unit: "°F", wind_speed: 12, wind_gust_speed: 21,
    wind_speed_unit: "mph", wind_bearing: 292.5, supported_features: 1 },
};
const hass = { config: { time_zone: "America/Denver", unit_system: { temperature: "°F", length: "mi" } },
  states: { "weather.home": weather } };
const config = { entity: "weather.home", forecast_days: 7 };
const rows = [
  { datetime: "2026-12-31", temperature: 48, templow: 26, condition: "windy", precipitation_probability: 0 },
  { datetime: "2027-01-01", temperature: 46, templow: 25, condition: "sunny", precipitation_probability: 10 },
  { datetime: "2027-01-02", temperature: 54, templow: 28, condition: "partlycloudy" },
];

test("balances 7, 8 and 10 tiles and respects the measured width", () => {
  assert.deepEqual(balancedRows(7, 400), [3, 4]);
  assert.deepEqual(balancedRows(8, 400), [4, 4]);
  assert.deepEqual(balancedRows(8, 727), [4, 4]);
  assert.deepEqual(balancedRows(8, 728), [8]);
  assert.deepEqual(balancedRows(10, 480), [5, 5]);
  assert.deepEqual(balancedRows(10, 320), [2, 2, 3, 3]);
  assert.deepEqual(balancedRows(8, 344, 80), [4, 4]);
  assert.deepEqual(balancedRows(0, 0), []);
  for (let n = 1; n <= 15; n++) {
    for (let w = 250; w < 1200; w++) {
      const rows = balancedRows(n, w);
      assert.equal(rows.reduce((total, n) => total + n, 0), n);
      assert.ok(84 * rows.at(-1) + (rows.at(-1) - 1) * 8 <= w);
      assert.ok(rows.at(-1) - rows[0] <= 1);
      assert.ok(rows.every((x, i) => !i || rows[i - 1] <= x));
    }
  }
});

test("NOW keeps time and forecast labels carry short dates over New Year's", () => {
  const { tiles } = weatherTiles(hass, config, { rows }, now);
  assert.deepEqual(tiles.map((t) => [t.label, t.stamp]), [
    ["NOW", "11:25 PM"], ["TODAY", "12/31"], ["FRI", "1/1"], ["SAT", "1/2"],
  ]);
  assert.equal(tiles[0].wind, "WNW 12G21 mph");
  assert.equal(tiles[1].high, 48);
  assert.equal(tiles[1].precip, "0%");
});

test("observed high compares in the same units and skips out-of-date values", () => {
  const states = { ...hass.states, "sensor.high": { state: "12", attributes: { unit_of_measurement: "°C",
    measurement_date: "2026-12-31" } } };
  const cfg = { ...config, observed_high_entity: "sensor.high" };
  assert.equal(weatherTiles({ ...hass, states }, cfg, { rows }, now).tiles[1].high, 53.6);
  states["sensor.high"].state = "2";
  assert.equal(weatherTiles({ ...hass, states }, cfg, { rows }, now).tiles[1].high, 48);
  states["sensor.high"].state = "99";
  states["sensor.high"].attributes.measurement_date = "2026-12-30";
  assert.equal(weatherTiles({ ...hass, states }, cfg, { rows }, now).tiles[1].high, 48);
});

test("optional high-only TODAY, missing source, native metric and NOW toggle", () => {
  assert.equal(weatherTiles(hass, config, undefined, now).tiles.length, 1);
  const noNow = { ...config, show_current: false };
  assert.equal(weatherTiles(hass, noNow, { rows: [null, {}, rows[2], rows[2]] }, now).tiles[0].label, "SAT");
  const metric = { ...hass, config: { ...hass.config, unit_system: { temperature: "°C", length: "km" } },
    states: { ...hass.states, "sensor.high": { state: "63", attributes: { date: "2026-12-31", unit_of_measurement: "°F" } } } };
  const metricTiles = weatherTiles(metric, { ...noNow, observed_high_entity: "sensor.high" }, { rows: [] }, now);
  assert.equal(metricTiles.temperatureUnit, "°C");
  assert.equal(metricTiles.tiles[0].label, "TODAY");
  assert.ok(Math.abs(metricTiles.tiles[0].high - 17.222) < 0.01);
});

test("provider UTC midnight setting changes the day label when selected", () => {
  const forecast = { rows: [{ datetime: "2027-01-01T00:00:00Z", temperature: 50 }] };
  assert.equal(weatherTiles(hass, config, forecast, now).tiles[1].label, "TODAY");
  const alternate = { ...config, utc_midnight_is_date: true };
  assert.equal(weatherTiles(hass, alternate, forecast, now).tiles[1].label, "FRI");
});

test("clocks, date ordering and weekday names respect separate locale preferences", () => {
  const localized = (locale) => weatherTiles({ ...hass, locale }, config, { rows }, now).tiles;
  const british = localized({ language: "en-GB", time_format: "24", date_format: "language", time_zone: "server" });
  assert.equal(british[0].stamp, "23:25");
  assert.equal(british[1].stamp, "31/12");
  const german = localized({ language: "de", time_format: "12", date_format: "MDY" });
  assert.match(german[0].stamp, /11:25/);
  assert.equal(german[1].stamp, "12/31");
  assert.match(german[2].label, /^FR/);
  assert.equal(localized({ language: "en", date_format: "DMY" })[1].stamp, "31/12");
  const local = localized({ language: "en", time_zone: "local", time_format: "24" });
  assert.equal(local[0].stamp, new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit", hourCycle: "h23" })
    .format(Date.parse(weather.last_updated)));
  assert.equal(local[1].key, "2026-12-31");
  const system = localized({ language: "de", date_format: "system" });
  assert.equal(system[1].stamp, new Intl.DateTimeFormat(undefined, { day: "numeric", month: "numeric", timeZone: "UTC" })
    .format(Date.parse("2026-12-31T00:00:00Z")));
  assert.doesNotThrow(() => localized({ language: "invalid!" }));
});

test("timestamps can be hidden and stale labels disabled or adjusted separately", () => {
  const forecast = { rows, issued: now - 13 * 3600000 };
  const hidden = { ...config, show_time: false, show_dates: false, now_stale_minutes: 4, forecast_stale_minutes: 0 };
  const { tiles } = weatherTiles(hass, hidden, forecast, now);
  assert.ok(tiles.every((tile) => tile.stamp === ""));
  assert.deepEqual(tiles.map((t) => t.stale), [true, false, false, false]);
  assert.deepEqual(weatherTiles(hass, { ...config, now_stale_minutes: 0 }, forecast, now).tiles.map((t) => t.stale),
    [false, true, true, true]);
});

test("adjustable high and low apply only to TODAY, with both adjustments on by default", () => {
  const states = { ...hass.states, "sensor.h": { state: "60", attributes: { date: "2026-12-31" } },
    "sensor.l": { state: "0", attributes: { date: "2026-12-31" } } };
  const options = { ...config, observed_high_entity: "sensor.h", observed_low_entity: "sensor.l" };
  const temps = (settings) => weatherTiles({ ...hass, states }, { ...options, ...settings }, { rows }, now).tiles
    .map((tile) => [tile.high, tile.low]);
  assert.deepEqual(temps({}), [[35, 0], [60, 0], [46, 25], [54, 28]]);
  assert.deepEqual(temps({ adjust_high: false, adjust_low: true }), [[35, 0], [48, 0], [46, 25], [54, 28]]);
  assert.deepEqual(weatherTiles(hass, {}, { rows }, now).tiles, []);
});

test("midnight scheduling respects both daylight saving transitions in Denver", async () => {
  const { nextMidnight } = await import("../weather-tiles-card.js");
  for (const [start, hours] of [["2026-03-08T00:00:00-07:00", 23], ["2026-11-01T00:00:00-06:00", 25]]) {
    const ms = Date.parse(start);
    assert.equal(nextMidnight("America/Denver", ms), ms + hours * 3600000);
  }
});

test("gap and minimum width are both included in wrap thresholds", () => {
  assert.deepEqual(balancedRows(8, 672, 84, 0), [8]);
  assert.deepEqual(balancedRows(8, 672, 84, 1), [4, 4]);
  assert.deepEqual(balancedRows(7, 360, 84, 8), [3, 4]);
});

const reading = (state, unit_of_measurement, age = 0) => ({ state, last_updated: new Date(now - age * 60000).toISOString(),
  attributes: { unit_of_measurement } });
const mixed = (overrides, sensors, condition = "unknown") => weatherTiles({ ...hass, states: {
  "weather.home": { ...weather, state: condition, attributes: { ...weather.attributes, wind_bearing: 270 } }, ...sensors,
} }, { ...config, ...overrides }, { rows }, now).tiles[0];

for (const condition of ["unknown", "unavailable"]) {
  test(condition + " conditions leave retained temperature, timestamp and wind available", () => {
    const tile = mixed({}, {}, condition);
    assert.equal(tile.icon, "");
    assert.equal(tile.high, 35);
    assert.equal(tile.wind, "W 12G21 mph");
    assert.equal(tile.stamp, "11:25 PM");
  });
}

test("independent overrides normalize units before combining speed, gust and direction", () => {
  const tile = mixed({ temperature_entity: "sensor.t", wind_gust_entity: "sensor.g",
    wind_bearing_entity: "sensor.b", condition_entity: "sensor.c" }, {
    "sensor.t": reading("0","°C"), "sensor.g": reading("35.4","km/h"),
    "sensor.b": reading("unavailable","°"), "sensor.c": reading("sunny") });
  assert.equal(tile.high, 32);
  assert.equal(tile.wind, "W 12G22 mph");
  assert.equal(tile.icon, "mdi:weather-sunny");
  assert.equal(tile.readings.wind_speed.source, "weather.home");
  assert.equal(tile.readings.wind_gust.source, "sensor.g");
});

test("invalid units and values fall back independently, including bad condition names", () => {
  const tile = mixed({temperature_entity:"sensor.t",wind_speed_entity:"sensor.w",condition_entity:"sensor.c",
    wind_bearing_entity:"sensor.b"}, {"sensor.t":reading("52","kWh"),"sensor.w":reading("-1","mph"),
    "sensor.c":reading("<unsafe>"),"sensor.b":reading("0","°")}, "rainy");
  assert.equal(tile.high,35);
  assert.equal(tile.wind,"N 12G21 mph");
  assert.equal(tile.icon,"mdi:weather-rainy");
});

test("sensor-only readings support negative temperature, calm wind, and explicit observation time", () => {
  const result = weatherTiles({ ...hass, states: { "sensor.t":reading("-5","°F"),
    "sensor.w":reading(0,"mph"), "sensor.time":reading("2026-12-31T23:09:00-07:00") }},
    {temperature_entity:"sensor.t", wind_speed_entity:"sensor.w", observation_time_entity:"sensor.time"}, undefined, now);
  assert.equal(result.tiles.length,1);
  assert.equal(result.tiles[0].high,-5);
  assert.equal(result.tiles[0].wind,"Calm");
  assert.equal(result.tiles[0].stamp,"11:09 PM");
});

test("fresh fallback wins over stale, both stale retain the preferred temperature", () => {
  const sensors={"sensor.t":reading("8","°F",100),"sensor.w":reading("7","mph")};
  const opts={temperature_entity:"sensor.t",wind_speed_entity:"sensor.w"};
  assert.equal(mixed(opts,sensors).high,35);
  const both=mixed(opts,{...sensors,"weather.home":{...weather,last_updated:new Date(now-110*60000).toISOString()}});
  assert.equal(both.high,8);
  assert.equal(both.stale,true);
  assert.equal(both.expires,now+60*60000);
  assert.equal(mixed({...opts,now_stale_minutes:0},sensors).high,8);
});

test("daily extremes always require station sensors", () => {
  const attrs={...weather.attributes,observed_high:63,temperature_low_today:10,rain_today:0.3};
  const obj={...weather,attributes:attrs,state:"unavailable"};
  const tile=mixed({},{"weather.home":obj});
  assert.equal(tile.observedHigh,null);
  assert.equal(tile.low,null);
  assert.equal(tile.precip,"0.30″");
  attrs.measurement_date="2026-12-30";
  assert.equal(mixed({},{"weather.home":obj}).observedHigh,null);
});

test("observation age defaults to 60 minutes and caps at three hours", () => {
  const check=(age,opt={})=>weatherTiles({...hass,states:{"weather.home":{...weather,
    last_updated:new Date(now-age*1000).toISOString()}}},{...config,...opt},undefined,now).tiles[0].stale;
  assert.equal(check(3599),false);
  assert.equal(check(3600),true);
  assert.equal(check(10799,{now_stale_minutes:180}),false);
  assert.equal(check(10800,{now_stale_minutes:10080}),true);
  assert.equal(check(11000,{now_stale_minutes:0}),false);
});

test("forecast age defaults to six hours and caps at one day", () => {
  const check=(age,opt={})=>weatherTiles(hass,{...config,...opt},{issued:now-age*1000,rows},now).tiles[1].stale;
  assert.equal(check(21599),false);
  assert.equal(check(21600),true);
  assert.equal(check(86399,{forecast_stale_minutes:1440}),false);
  assert.equal(check(86400,{forecast_stale_minutes:10080}),true);
  assert.equal(check(90000,{forecast_stale_minutes:0}),false);
});

test("low and high adjustments are independent of NOW visibility and each other",()=>{
 const opts={...config,observed_high_entity:"sensor.high",observed_low_entity:"sensor.low",now_elements:["temperature"]};
 const data={...hass,states:{...hass.states,"sensor.high":{state:"51",attributes:{date:"2026-12-31"}},"sensor.low":{state:"19",attributes:{date:"2026-12-31"}}}};
 const render=changes=>weatherTiles(data,{...opts,...changes},{rows},now).tiles;
 assert.equal(render({})[0].low,null);
 assert.deepEqual(render({show_current:false}).map(t=>[t.high,t.low]),[[51,19],[46,25],[54,28]]);
 assert.equal(render({adjust_low:false})[1].low,26);
 assert.equal(render({adjust_high:false})[1].high,48);
});
test("wind stays grouped and the whole footer can be hidden",()=>{
 const a=weatherTiles(hass,{...config,now_elements:["wind","wind_speed"],forecast_elements:["low"]},{rows},now).tiles;
 assert.equal(a[0].footer,"WNW 12G21 mph");
 assert.equal(a[0].icon,"");assert.equal(a[1].high,null);assert.equal(a[1].low,26);
 const b=weatherTiles(hass,{...config,now_footer:"none",forecast_footer:"none",forecast_elements:[]},{rows},now).tiles;
 assert.equal(b[0].footer,"");assert.equal(b.length,1);
});
test("attribute-only observations and forecasts include zeros and convert units",()=>{
 const data={...hass,states:{"weather.home":{state:"unavailable",attributes:{temperature_unit:"°C",humidity:0,apparent_temperature:10,solar:0,solar_unit:"W"}}}};
 const c={...config,now_elements:["apparent_temperature","humidity","attr:solar"],forecast_elements:["uv_index","precipitation"]};
 const result=weatherTiles(data,c,{rows:[{date:"2026-12-31",uv_index:0,precipitation:25.4,precipitation_unit:"mm"}]},now);
 assert.deepEqual(result.tiles[0].choices.map(o=>[o.label,o.value]),[["Feels","50°"],["Humidity","0%"],["Solar","0 W"]]);
 assert.deepEqual(result.tiles[1].choices.map(o=>[o.label,o.value]),[["UV","0"],["Precip","1.00″"]]);
});
test("source explanation covers unavailable, stale, invalid and recovered readings",()=>{
 const c={...config,temperature_entity:"sensor.t"};
 function read(state,minutes){return weatherTiles({...hass,states:{...hass.states,"sensor.t":{state,last_updated:new Date(now-minutes*60000).toISOString()}}},c,null,now).current.sources.temperature}
 assert.match(read("unavailable",5).reason,/unavailable/);assert.match(read("38",120).reason,/stale/);
 assert.match(read("broken",2).reason,/invalid/);assert.equal(read("38",2).source,"sensor.t");assert.equal(read("38",120).source,"weather.home");
});
test("the ranges share a scale and station fields can be individually hidden",()=>{
 const result=weatherTiles(hass,{...config,preset:"range"},{rows},now);
 const [,today,tomorrow]=result.tiles;
 assert.ok(today.range.left>tomorrow.range.left);
 assert.ok(today.range.width>0);
 const sample={rows:[{...rows[0],humidity:44}]};
 assert.ok(weatherTiles(hass,{...config,preset:"station"},sample,now).tiles[1].choices.some(o=>o.value==="44%"));
 assert.ok(!weatherTiles(hass,{...config,forecast_hidden:["humidity"]},sample,now).tiles[1].choices.some(o=>o.id==="humidity"));
});
