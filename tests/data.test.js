import { test } from "node:test";
import assert from "node:assert/strict";
import { balancedRows, weatherAlerts, weatherTiles } from "../weather-tiles-card.js";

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

test("optional NWS-style alert sensors combine titles and suppress expired/test entries", () => {
  const states = {
    "sensor.nws_one": { state: "3", attributes: { Alerts: [
      { ID: "x", Event: "Wind Warning", Severity: "Severe", Certainty: "Likely" },
      { Event: "Test Message", Severity: "Extreme", Status: "Test" },
      { Event: "Ice Warning", Severity: "Severe", Certainty: "Observed", Expires: "2026-12-30T00:00:00Z" },
    ] } },
    "sensor.nws_two": { state: "2", attributes: { alerts: [
      { Event: "Wind Warning", Severity: "Moderate", Certainty: "Likely" },
      { Event: "Fog Advisory", Severity: "Moderate", Certainty: "Likely" },
    ] } },
  };
  const cfg = { alert_entity: "sensor.nws_one", secondary_alert_entity: "sensor.nws_two" };
  assert.deepEqual(weatherAlerts(states, cfg, now), [
    { title: "Wind Warning", tier: 3 }, { title: "Fog Advisory", tier: 2 },
  ]);
  states["sensor.nws_two"].attributes.alerts.push({ Type: "Cancel", References: [{ identifier: "x" }] });
  assert.equal(weatherAlerts(states, cfg, now)[0].tier, 2);
});
