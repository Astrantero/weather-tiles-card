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
  assert.ok(registered.has("weather-tiles-card-editor"));
  assert.equal(repoManifest.filename, "weather-tiles-card.js");
  assert.equal(registered.get("weather-tiles-card"), WeatherTilesCard);
  assert.deepEqual(window.customCards.map((entry) => entry.name), [repoManifest.name]);
  assert.equal(WeatherTilesCard.getStubConfig({
    states: { "weather.hourly": { entity_id: "weather.hourly", attributes: { supported_features: 2 } }, ...entities },
  }).entity, "weather.primary");
  const editor = WeatherTilesCard.getConfigElement();
  editor.hass = createHA();
  editor.setConfig({ entity: "weather.other", now_path: "/home/current" });
  assert.deepEqual(editor._controls.get("entity").children.map((x) => x.value),
    ["", "weather.other", "weather.primary"]);
  let changed;
  editor.addEventListener("config-changed", (evt) => { changed = evt.detail.config; });
  const change = (key, value) => {
    const control = editor._controls.get(key);
    if (control.type === "checkbox") control.checked = value;
    else control.value = value;
    control.dispatchEvent(new Event("change"));
  };
  change("forecast_days", "9");
  change("minimum_card_width", "80");
  change("show_current", false);
  change("observed_high_entity", "sensor.high");
  assert.deepEqual(changed, {
    type: "custom:weather-tiles-card", entity: "weather.other", now_path: "/home/current",
    forecast_days: 9, minimum_card_width: 80, show_current: false, observed_high_entity: "sensor.high",
  });
  change("observed_high_entity", "");
  assert.equal(changed.observed_high_entity, undefined);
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
  assert.equal(card._rows.children[0].children[0].attributes.get("href"), "/home/current");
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

test("uses optional local forecast and alert sensors without subscribing", async (t) => {
  const card = new WeatherTilesCard();
  t.after(() => { card.isConnected = false; card.disconnectedCallback(); });
  card.setConfig({ entity: "weather.primary", forecast_entity: "sensor.forecast", alert_entity: "sensor.alerts" });
  const hass = createHA({ subscribeMessage() { assert.fail("Should read local forecast sensor"); } });
  hass.states["sensor.forecast"] = { state: "1", attributes: { daily: [{ date: date(), temperature: 39 }] } };
  hass.states["sensor.alerts"] = { state: "1", attributes: { Alerts: [{ Event: "<Special Weather>", Severity: "Severe" }] } };
  card.hass = hass;
  card.connectedCallback();
  await wait();
  assert.equal(card._lastTileCount, 2);
  assert.equal(card._status.hidden, true);
  assert.equal(card._alerts.children[0].textContent, "<Special Weather>");
  assert.equal(card._alerts.children[0].innerHTML, undefined);
});
