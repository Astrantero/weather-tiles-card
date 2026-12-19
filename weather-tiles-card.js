/* Weather Tiles Card 0.1.1. The source file is also the release asset. */
const STYLES = `
:host { display: block; width: 100%; min-width: 0; }
ha-card { background: none; border: 0; box-shadow: none; }
#rows { display: grid; gap: 8px; }
.wx-row { display: flex; justify-content: center; gap: 8px; }
.wx-tile {
  display: block;
  flex: 0 1 var(--tile-width);
  max-width: 140px;
  min-width: 0;
  color: inherit;
  text-decoration: none;
}
a.wx-tile:focus-visible {
  outline: 2px solid var(--primary-color, #2196f3);
  outline-offset: 2px;
  border-radius: 11px;
}
#status {
  margin: 0;
  padding: 8px 4px;
  color: var(--secondary-text-color);
  font-size: 0.875rem;
}
/* All measurements have pixel fallbacks. The inner grid scales with its actual tile. */
.wx-frame {
  width: 100%; height: 120px;
  --radius: 11px;
  --title: 18;
  --stamp: 9.5;
  --symbol: 27;
  --amount: 12;
  --main: 30;
  --low: 15;
  --wind: 11;
  --sky-light: linear-gradient(154deg, #197fc4 0%, #0b6fb4 51%, #085398 100%);
  --sky-dark: linear-gradient(154deg, #0a539e 0%, #053b8a 51%, #082f69 100%);
  border-radius: var(--radius);
  overflow: hidden;
  container-type: size;
}
.wx {
  display: grid;
  grid-template-rows: 24fr 26fr 32fr 17fr 21fr;
  grid-template-columns: minmax(0,1fr);
  width: 100%; height: 100%;
  background: var(--sky-dark);
  color: white;
  text-align: center;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  white-space: nowrap;
  box-sizing: border-box;
  --scale: min(1.3px, 0.83333cqh, 1.064cqw);
}
.wx-now { background: var(--sky-light); }
.wx > div {
  display: flex; align-items: center; justify-content: center;
  min-height: 0; min-width: 0;
}
.wx-header {
  font-size: calc(var(--title) * 1px); font-weight: 700; letter-spacing: .07em;
  gap: 5px;
}
.wx .wx-header { letter-spacing: .01em; gap: 3px; }
.wx-time, .wx-stale {
  font-size: calc(var(--stamp) * 1px); font-weight: 500; color: #d7efff; letter-spacing: 0;
}
.wx-stale { color: #ffe1a6; font-weight: 700; }
/* The icon gets a fixed box. Only the content-width pair is centered. */
.wx .wx-sky {
  display: grid !important; grid-template-columns: max-content;
  place-content: center !important; place-items: center;
  font-size: calc(var(--amount) * 1px); font-weight: 500; color: #d4ecff;
  --wx-ico: calc(var(--symbol) * 1px);
}
.wx .wx-sky .wx-pair {
  display: inline-grid !important; grid-auto-flow: column;
  grid-auto-columns: max-content; align-items: center; justify-content: center;
  width: max-content !important; gap: 5px; margin: 0; padding: 0;
}
.wx .wx-pair .wx-symbol {
  display: block; position: relative; line-height: 0;
  width: var(--wx-ico) !important; height: var(--wx-ico) !important;
}
.wx .wx-symbol > ha-icon {
  position: absolute !important; inset: 0 !important;
  display: block !important; margin: 0 !important; padding: 0 !important;
  width: var(--wx-ico) !important; height: var(--wx-ico) !important;
  --mdc-icon-size: var(--wx-ico) !important; color: white;
}
.wx .wx-pair .wx-pop {
  display: inline-block; margin: 0 !important; padding: 0 !important;
  width: max-content !important; text-align: left; line-height: 1;
}
.wx-main { font-size: calc(var(--main) * 1px); font-weight: 700; letter-spacing: -.025em; }
.wx-sub { font-size: calc(var(--low) * 1px); font-weight: 500; color: #bddfff; padding-bottom: 3px; }
.wx-now .wx-sub { color: #c6e6ff; }
.wx-max { color: #f2f9ff; }
.wx-slash { color: #9ecff8; margin: 0 .25em; font-size: .9em; }
.wx-wind {
  font-size: calc(var(--wind) * 1px); font-weight: 500; font-style: normal; color: #edf6ff;
  background: #072c64; border-top: 1px solid #365b93; box-sizing: border-box;
}
.wx-now .wx-wind { background: #094d8c; border-color: #407eb5; }
@supports (width: 1cqw) {
  .wx-header { font-size: calc(var(--title) * var(--scale)); gap: min(5px,4cqw); }
  .wx-time, .wx-stale { font-size: calc(var(--stamp) * var(--scale)); }
  /* Give two-digit local times a margin and reserve room for the age label. */
  .wx-now .wx-time { font-size: min(calc(var(--stamp) * var(--scale)), 9.7cqw); }
  .wx .wx-header.wx-expired {
    font-size: min(calc(var(--title) * var(--scale)), 16.5cqw);
    letter-spacing: .01em;
    gap: min(3px, 3cqw);
  }
  .wx-expired .wx-stale { font-size: min(calc(var(--stamp) * var(--scale)), 9cqw); }
  .wx .wx-sky { font-size: calc(var(--amount) * var(--scale)); --wx-ico: calc(var(--symbol) * var(--scale)); }
  .wx .wx-sky .wx-pair { gap: min(5px, 5cqw); }
  .wx-main { font-size: calc(var(--main) * var(--scale)); }
  .wx-sub { font-size: min(calc(var(--low) * var(--scale)), var(--fit-sub)); }
  .wx-now .wx-sub { font-size: min(calc(var(--low) * var(--scale) * .933), var(--fit-sub)); }
  .wx-wind { font-size: min(calc(var(--wind) * var(--scale)), var(--fit-wind)); }
}
`;

const DAY_MS = 86_400_000;
const GAP = 8;
const LOWEST_TILE = 72;
const WIDEST_TILE = 140;
const FORECAST_DAILY = 1;
const CARD_TYPE = "weather-tiles-card";
const DASH = "—";
const ICONS = {
  "clear-night": "night", cloudy: "cloudy", fog: "fog", hail: "hail",
  lightning: "lightning", "lightning-rainy": "lightning-rainy",
  partlycloudy: "partly-cloudy", pouring: "pouring", rainy: "rainy",
  snowy: "snowy", "snowy-rainy": "snowy-rainy", sunny: "sunny",
  windy: "windy", "windy-variant": "windy-variant",
};
const DIRECTIONS = "N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW".split(" ");
const WIND_TO_MPH = new Map([
  ["mph", 1], ["mi/h", 1], ["km/h", 1 / 1.609344], ["kph", 1 / 1.609344],
  ["m/s", 2.23693629], ["kn", 1.15077945], ["kt", 1.15077945],
  ["kts", 1.15077945], ["knots", 1.15077945],
]);
const RAIN_TO_IN = new Map([["in", 1], ["inch", 1], ["inches", 1], ['"', 1],
  ["mm", 1 / 25.4], ["cm", 1 / 2.54]]);

function numeric(value) {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function setting(value, fallback, min, max) {
  return Math.min(max, Math.max(min, Math.floor(numeric(value) ?? fallback)));
}

function firstNumber(...values) {
  return values.map(numeric).find((value) => value !== null) ?? null;
}

function available(entity) {
  return entity && !["unknown", "unavailable", ""].includes(entity.state);
}

function unitKey(unit) {
  return String(unit ?? "").trim().toLowerCase().replace(/\s/g, "");
}

function temperatureUnit(unit) {
  const aliases = { "°f": "°F", f: "°F", fahrenheit: "°F",
    "°c": "°C", c: "°C", celsius: "°C", k: "K" };
  const key = unitKey(unit);
  return Object.hasOwn(aliases, key) ? aliases[key] : null;
}

function convertTemperature(value, fromUnit, toUnit) {
  if (value === null) return null;
  const from = temperatureUnit(fromUnit);
  if (!from) return null;
  if (from === toUnit) return value;
  let celsius = value;
  if (from === "°F") celsius = (value - 32) / 1.8;
  if (from === "K") celsius = value - 273.15;
  if (toUnit === "°F") return celsius * 1.8 + 32;
  if (toUnit === "K") return celsius + 273.15;
  return celsius;
}

function convertDistance(value, sourceUnit, targetUnit, ratios) {
  const from = ratios.get(unitKey(sourceUnit));
  const to = ratios.get(unitKey(targetUnit));
  return value !== null && value >= 0 && from && to ? value * from / to : null;
}

function instant(value) {
  const text = String(value ?? "").trim();
  let ms;
  if (typeof value === "number" || /^\d{10,13}$/.test(text)) {
    const n = Number(value);
    ms = n < 1e11 ? n * 1000 : n;
  } else if (/[T ]\d\d:\d\d.*(?:Z|[+-]\d\d:?\d\d)$/i.test(text)) {
    ms = Date.parse(text);
  }
  return Number.isFinite(ms) && ms > 0 && ms < 8.64e15 ? ms : null;
}

function homeCalendar(zone) {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
  });
  const keyFor = (ms) => {
    const parts = Object.fromEntries(format.formatToParts(ms).map(({ type, value }) => [type, value]));
    return `${parts.year}-${parts.month}-${parts.day}`;
  };
  const keyForValue = (value, utcMidnightIsDate = false) => {
    const text = String(value ?? "").trim();
    if (/^\d{4}-\d\d-\d\d(?:[T ]\d\d:\d\d(?::\d\d(?:\.\d+)?)?)?$/.test(text)) {
      return text.slice(0, 10);
    }
    if (utcMidnightIsDate && /^\d{4}-\d\d-\d\dT00:00(?::00(?:\.0+)?)?(?:Z|\+00:?00)$/i.test(text)) {
      return text.slice(0, 10);
    }
    const ms = instant(value);
    return ms === null ? null : keyFor(ms);
  };
  return { keyFor, keyForValue };
}

function firstValidStamp(now, values) {
  return values.map(instant).find((ms) => ms !== null && ms <= now + 300_000) ?? null;
}

function dayHelper(entity, today, calendar) {
  if (!available(entity)) return null;
  const attrs = entity.attributes || {};
  const date = [attrs.measurement_date, attrs.date, attrs.observation_time,
    attrs.last_reset, entity.last_updated].map((value) => calendar.keyForValue(value)).find(Boolean);
  return date === today ? attrs : null;
}

function compass(bearing) {
  const text = String(bearing ?? "").trim().toUpperCase();
  if (["VRB", "VARIABLE", "VAR"].includes(text)) return "VRB";
  const degrees = numeric(bearing);
  if (degrees === null) return DIRECTIONS.includes(text) ? text : "";
  if (degrees < 0 || degrees > 360) return "";
  return DIRECTIONS[Math.round(degrees / 22.5) % 16];
}

function windLabel(data, defaultSourceUnit, displayUnit) {
  const src = data.wind_speed_unit || defaultSourceUnit;
  const target = WIND_TO_MPH.has(unitKey(displayUnit)) ? unitKey(displayUnit) : "mph";
  const convert = (value) => convertDistance(value, src, target, WIND_TO_MPH);
  const speed = convert(firstNumber(data.wind_speed, data.wind));
  if (speed === null) return DASH;
  const gust = convert(firstNumber(data.wind_gust_speed, data.wind_gust));
  const limit = convertDistance(5, "mph", target, WIND_TO_MPH);
  const showGust = gust !== null && gust - speed + 1e-8 >= limit;
  if (Math.round(speed) === 0 && !showGust) return "Calm";
  const dir = compass(data.wind_bearing) || compass(data.wind_direction);
  const label = { kph: "km/h", "mi/h": "mph", kt: "kn", kts: "kn", knots: "kn" };
  return `${dir ? dir + " " : ""}${Math.round(speed)}${showGust ? "G" + Math.round(gust) : ""} ${label[target] || target}`;
}

function skyIcon(condition) {
  if (condition === "exceptional") return "mdi:alert-circle-outline";
  return Object.hasOwn(ICONS, condition) ? "mdi:weather-" + ICONS[condition] : "mdi:help-circle-outline";
}

// Each list entry is a row length. Short rows come first.
export function balancedRows(count, width, minimum = 84) {
  if (count < 1) return [];
  const capacity = Math.max(1, Math.floor((width + GAP) / (minimum + GAP)));
  const rows = Math.ceil(count / capacity);
  const base = Math.floor(count / rows);
  const extra = count % rows;
  return Array.from({ length: rows }, (_, i) => base + (i >= rows - extra ? 1 : 0));
}

export function weatherTiles(hass, config, forecast, now = Date.now()) {
  const state = hass.states;
  const weather = state[config.entity];
  const attrs = available(weather) ? weather.attributes || {} : {};
  const zone = hass.config?.time_zone || "UTC";
  const calendar = homeCalendar(zone);
  const today = calendar.keyFor(now);
  const base = Date.parse(today + "T00:00:00Z");
  const preferred = hass.config?.unit_system || {};
  const units = {
    temperature: temperatureUnit(preferred.temperature || attrs.temperature_unit) || "°C",
    wind: attrs.wind_speed_unit || (preferred.length === "mi" ? "mph" : "km/h"),
    rain: preferred.precipitation === "in" || preferred.length === "mi" ? "in" : "mm",
  };
  const steps = setting(config.forecast_days, 7, 1, 14);
  const map = new Map();
  for (const row of forecast?.rows || []) {
    const date = calendar.keyForValue(row?.datetime || row?.date, config.utc_midnight_is_date);
    if (date && !map.has(date)) map.set(date, row);
  }
  const observed = (entityId) => {
    const entity = state[entityId];
    const values = dayHelper(entity, today, calendar);
    if (!values) return null;
    return convertTemperature(
      numeric(entity.state), values.unit_of_measurement || attrs.temperature_unit || units.temperature, units.temperature,
    );
  };
  const observedHigh = observed(config.observed_high_entity);
  const observedLow = observed(config.observed_low_entity);
  const temperature = (value, from) => convertTemperature(value, from || units.temperature, units.temperature);
  const tiles = [];
  if (config.show_current !== false) {
    const time = firstValidStamp(now, available(weather) ? [
      attrs.observation_time, attrs.observation_timestamp, attrs.observed_at, attrs.obs_time, weather.last_updated,
    ] : []);
    const clock = time === null ? DASH : new Intl.DateTimeFormat("en-US", {
      timeZone: zone, hour: "numeric", minute: "2-digit", hour12: true,
    }).format(time).replace(/\s+/g, " ");
    let rain = null;
    const rainEntity = state[config.rain_today_entity];
    const rainAttrs = dayHelper(rainEntity, today, calendar);
    if (rainAttrs) {
      rain = convertDistance(numeric(rainEntity.state), rainAttrs.unit_of_measurement || units.rain, units.rain, RAIN_TO_IN);
    }
    let precip = "";
    if (rain !== null && units.rain === "in" && rain >= 0.01) precip = rain.toFixed(2) + "″";
    if (rain !== null && units.rain === "mm" && rain >= 0.254) precip = rain.toFixed(1) + " mm";
    tiles.push({
      label: "NOW", stamp: clock, icon: skyIcon(available(weather) ? weather.state : null),
      high: temperature(numeric(attrs.temperature), attrs.temperature_unit),
      low: observedLow, observedHigh, precip,
      wind: windLabel(attrs, units.wind, units.wind), current: true,
      stale: time !== null && now - time >= 90 * 60_000,
      path: config.now_path,
    });
  }

  const issued = firstValidStamp(now, [forecast?.issued]);
  for (let i = 0; i < steps; i++) {
    const date = new Date(base + i * DAY_MS);
    const key = date.toISOString().slice(0, 10);
    const row = map.get(key);
    if (!row && (i > 0 || observedHigh === null)) continue;
    const data = row || {};
    const source = data.temperature_unit || forecast?.temperatureUnit || attrs.temperature_unit;
    let high = temperature(firstNumber(data.temperature, data.high, data.temperature_high), source);
    if (i === 0 && observedHigh !== null && (high === null || observedHigh > high)) high = observedHigh;
    const low = temperature(firstNumber(data.templow, data.low, data.temperature_low), source);
    const pop = firstNumber(data.precipitation_probability, data.precip_probability, data.pop);
    tiles.push({
      label: i === 0 ? "TODAY" : date.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }).toUpperCase(),
      stamp: `${date.getUTCMonth() + 1}/${date.getUTCDate()}`, icon: skyIcon(data.condition),
      high, low, precip: pop !== null && pop >= 0 && pop <= 100 ? Math.round(pop) + "%" : "",
      wind: windLabel(data, forecast?.windUnit || units.wind, units.wind),
      stale: issued !== null && now - issued >= 12 * 60 * 60_000,
      path: i === 0 ? config.today_path : config.forecast_path,
    });
  }
  return { tiles, temperatureUnit: units.temperature, hasForecast: map.size > 0 };
}

const ALERT_STYLE = `
#alerts {
  display: grid;
  gap: 4px;
  margin-bottom: 8px;
  border-radius: 11px;
  padding: 6px 12px;
  text-align: center;
  font-size: 0.875rem;
  font-weight: 700;
}
#alerts[hidden] { display: none; }
`;
const EDITOR_STYLE = `
:host { display: block; }
fieldset { display: grid; gap: 10px; border: 0; margin: 12px 0; padding: 0; }
legend { font-weight: 700; padding: 0 0 8px; }
label { display: grid; gap: 5px; font-size: 0.875rem; }
label.toggle { display: flex; align-items: center; gap: 6px; }
select, input:not([type=checkbox]) {
  min-width: 0; width: 100%; min-height: 40px; box-sizing: border-box; padding: 8px;
  color: var(--primary-text-color); background: var(--card-background-color);
  border: 1px solid var(--divider-color); border-radius: 6px; font: inherit;
}
input[type=checkbox] { accent-color: var(--primary-color); }
details { margin: 12px 0; }
summary { cursor: pointer; font-weight: 600; }
`;

function normalizedPath(path) {
  return typeof path === "string" && /^\/(?!\/)[^\\\s]*$/.test(path) ? path : null;
}

const degrees = (value) => value === null ? DASH : Math.round(value) + "°";

function tileElement(doc, tile, unit) {
  const path = normalizedPath(tile.path);
  const el = doc.createElement(path ? "a" : "article");
  if (path) el.setAttribute("href", path);
  el.className = "wx-tile";
  const high = degrees(tile.high);
  const low = degrees(tile.low);
  const obs = degrees(tile.observedHigh ?? null);
  const range = !tile.current || (tile.observedHigh === null && tile.low === null)
    ? low
    : `<span class="wx-max">${obs}</span><span class="wx-slash"> / </span>${low}`;
  const rangeLength = tile.current ? obs.length + low.length + 3 : low.length;
  const timeOrDate = tile.stale
    ? '<span class="wx-stale" title="Last update is older than expected">STALE</span>'
    : `<span class="wx-time">${tile.stamp}</span>`;
  el.setAttribute("aria-label", [
    tile.label, tile.stamp, tile.stale ? "Data is stale" : "",
    tile.high === null ? "Temperature unavailable" : `${tile.current ? "Temperature" : "High"} ${Math.round(tile.high)} ${unit}`,
    tile.low === null ? "" : `Low ${Math.round(tile.low)} ${unit}`,
    tile.precip ? (tile.current ? "Rain " : "Precipitation chance ") + tile.precip : "",
    tile.wind === DASH ? "" : "Wind " + tile.wind,
  ].filter(Boolean).join(", "));
  // The strings interpolated below derive from numbers and fixed labels.
  el.innerHTML = `
    <div class="wx-frame"><div class="wx ${tile.current ? "wx-now" : "wx-future"}" aria-hidden="true">
      <div class="wx-header${tile.stale ? " wx-expired" : ""}">${tile.label}${timeOrDate}</div>
      <div class="wx-sky"><span class="wx-pair"><span class="wx-symbol"><ha-icon icon="${tile.icon}"></ha-icon></span>${tile.precip ? '<span class="wx-pop">' + tile.precip + '</span>' : ''}</span></div>
      <div class="wx-main">${high}</div>
      <div class="wx-sub" style="--fit-sub:${Math.min(17, 165 / rangeLength)}cqw">${range}</div>
      <div class="wx-wind" style="--fit-wind:${Math.min(12.8, 154 / Math.max(1, tile.wind.length))}cqw">${tile.wind}</div>
    </div></div>`;
  return el;
}

function sensorForecast(sensor) {
  const data = sensor?.state !== "unavailable" ? sensor?.attributes : null;
  return {
    rows: Array.isArray(data?.daily) ? data.daily : [],
    issued: data?.issued_at || data?.generated_at || data?.updated_at || sensor?.last_updated,
    temperatureUnit: data?.temperature_unit,
    windUnit: data?.wind_speed_unit,
  };
}

const ALERT_COLORS = ["#ffffff", "#ffff00", "#ffa500", "#b22222", "#9400d3"];

export function weatherAlerts(states, config, now = Date.now()) {
  const events = new Map();
  const canceled = new Set();
  const records = [];
  for (const id of [config.alert_entity, config.secondary_alert_entity]) {
    const sensor = states[id];
    if (!available(sensor)) continue;
    const entries = sensor.attributes?.Alerts ?? sensor.attributes?.alerts;
    if (Array.isArray(entries)) records.push(...entries);
  }
  const key = (raw) => String(raw ?? "").trim().toLowerCase();
  const value = (row, name) => row?.[name] ?? row?.[name.toLowerCase()] ?? row?.properties?.[name.toLowerCase()];
  const active = (record) => {
    const status = key(value(record, "Status"));
    const ends = [value(record, "Expires"), value(record, "Ends")].map(instant).filter((t) => t !== null);
    return (!status || status === "actual") && ends.every((t) => t > now);
  };
  const levels = new Map([["extreme", 4], ["severe", 3], ["moderate", 2], ["minor", 1]]);
  for (const record of records) {
    if (!active(record)) continue;
    const type = key(value(record, "Type") ?? value(record, "messageType"));
    const refs = value(record, "References");
    if (["cancel", "update"].includes(type) && Array.isArray(refs)) {
      for (const ref of refs) {
        if (typeof ref === "string") canceled.add(key(ref));
        else if (ref?.identifier) canceled.add(key(ref.identifier));
      }
    }
  }
  for (const record of records) {
    const title = value(record, "Event");
    if (typeof title !== "string" || !title.trim() || /\b(test|test message|administrative message)\b/i.test(title)) continue;
    const type = key(value(record, "Type") ?? value(record, "messageType"));
    if (!active(record) || type === "cancel") continue;
    const id = key(value(record, "ID") || value(record, "Identifier"));
    if (id && canceled.has(id)) continue;
    const severity = key(value(record, "Severity"));
    const certainty = key(value(record, "Certainty"));
    let tier = levels.get(severity) ?? 0;
    if (certainty === "possible") tier = Math.min(tier, 1);
    else if (!["likely", "observed"].includes(certainty)) tier = 0;
    if (/\bwatch\b/i.test(title) && tier < 4) tier = Math.min(tier, 1);
    if (title.trim().toLowerCase() === "special weather statement") tier = Math.max(tier, 1);
    const current = events.get(key(title));
    if (!current || tier > current.tier) events.set(key(title), { title: title.trim(), tier });
  }
  return [...events.values()].sort((a, b) => b.tier - a.tier || a.title.localeCompare(b.title));
}

const ELEMENT = globalThis.HTMLElement ?? class {};

export class WeatherTilesCard extends ELEMENT {
  static getConfigElement() {
    return document.createElement(CARD_TYPE + "-editor");
  }

  static getStubConfig(hass) {
    const entities = Object.values(hass?.states || {}).filter((state) => state.entity_id?.startsWith("weather."));
    const entity = entities.find((state) => state.attributes?.supported_features & FORECAST_DAILY) ?? entities[0];
    return { entity: entity?.entity_id || "", forecast_days: 7, minimum_card_width: 84 };
  }

  constructor() {
    super();
    this._revision = 0;
    this._forecastStatus = "";
    this._width = 0;
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `<style>${STYLES}${ALERT_STYLE}</style><ha-card>
      <div id="alerts" hidden></div>
      <div id="rows" role="group" aria-label="Weather forecast"></div>
      <p id="status" role="status" hidden></p>
    </ha-card>`;
    this._rows = this.shadowRoot.getElementById("rows");
    this._alerts = this.shadowRoot.getElementById("alerts");
    this._status = this.shadowRoot.getElementById("status");
  }

  setConfig(config) {
    if (!config || typeof config !== "object") throw new Error("Weather card configuration is required.");
    const previous = this._config;
    this._config = { ...config };
    if (previous?.entity !== config.entity || previous?.forecast_entity !== config.forecast_entity) {
      this._disconnectForecast();
    }
    this._syncForecast();
    this._queueRender();
  }

  set hass(hass) {
    const previous = this._hass;
    this._hass = hass;
    this._syncForecast();
    const watched = ["entity", "forecast_entity", "observed_high_entity", "observed_low_entity",
      "rain_today_entity", "alert_entity", "secondary_alert_entity"];
    if (!previous || previous.config !== hass.config || watched.some((key) => {
      const id = this._config?.[key];
      return id && previous.states[id] !== hass.states[id];
    })) this._queueRender();
  }

  connectedCallback() {
    this._width = this.getBoundingClientRect().width;
    this._resize = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      if (width !== this._width) {
        this._width = width;
        this._queueRender();
      }
    });
    this._resize.observe(this);
    this._clockTimer = setInterval(() => this._queueRender(), 30_000);
    this._syncForecast();
    this._queueRender();
  }

  disconnectedCallback() {
    this._resize?.disconnect();
    clearInterval(this._clockTimer);
    this._disconnectForecast();
  }

  getGridOptions() {
    return { columns: "full", rows: "auto", min_columns: 3, min_rows: 1 };
  }

  getCardSize() {
    const tiles = this._lastTileCount ?? 1;
    const n = balancedRows(tiles, this._width, this._minimumWidth).length;
    return Math.max(1, Math.ceil((n * 120 + Math.max(0, n - 1) * GAP) / 50));
  }

  get _minimumWidth() {
    return setting(this._config?.minimum_card_width, 84, LOWEST_TILE, WIDEST_TILE);
  }

  _disconnectForecast() {
    this._revision++;
    const unsubscribe = this._unsubscribe;
    this._unsubscribe = undefined;
    if (unsubscribe) this._releaseSubscription(unsubscribe);
    this._source = undefined;
    this._connection = undefined;
    this._forecast = undefined;
    this._forecastStatus = "";
  }

  _releaseSubscription(unsubscribe) {
    Promise.resolve().then(() => unsubscribe()).catch(() => {
      // A closed socket already released its subscriptions.
    });
  }

  _syncForecast() {
    const hass = this._hass;
    const config = this._config;
    if (!this.isConnected || !hass || !config?.entity || config.forecast_entity) return;
    const weather = hass.states[config.entity];
    const connection = hass.connection;
    if (!connection || !available(weather)) {
      if (this._source) this._disconnectForecast();
      return;
    }
    if (this._connection === connection && this._source === config.entity) return;
    this._disconnectForecast();
    this._connection = connection;
    this._source = config.entity;
    const revision = this._revision;
    const features = weather.attributes?.supported_features;
    if (typeof features === "number" && !(features & FORECAST_DAILY)) {
      this._forecastStatus = "This weather entity does not provide a daily forecast.";
      this._queueRender();
      return;
    }
    this._forecastStatus = "Loading daily forecast…";
    this._queueRender();
    Promise.resolve().then(() => connection.subscribeMessage((event) => {
      if (revision !== this._revision || !this.isConnected) return;
      this._forecast = { rows: Array.isArray(event?.forecast) ? event.forecast : [],
        issued: event?.issued_at ?? event?.generated_at };
      this._forecastStatus = "";
      this._queueRender();
    }, { type: "weather/subscribe_forecast", entity_id: config.entity, forecast_type: "daily" }))
      .then((unsubscribe) => {
        if (revision !== this._revision || !this.isConnected) this._releaseSubscription(unsubscribe);
        else this._unsubscribe = unsubscribe;
      })
      .catch(() => {
        if (revision !== this._revision) return;
        this._forecastStatus = "Could not load the daily forecast. Check the selected weather entity.";
        this._queueRender();
      });
  }

  _queueRender() {
    if (this._queued) return;
    this._queued = true;
    queueMicrotask(() => {
      this._queued = false;
      if (this.isConnected) this._render();
    });
  }

  _render() {
    const config = this._config;
    const hass = this._hass;
    if (!hass || !config?.entity) {
      this._rows.replaceChildren();
      this._alerts.replaceChildren();
      this._alerts.hidden = true;
      this._status.textContent = "Choose a weather entity in the card editor.";
      this._status.hidden = false;
      return;
    }
    const doc = this.ownerDocument;
    const forecast = config.forecast_entity ? sensorForecast(hass.states[config.forecast_entity]) : this._forecast;
    const { tiles, temperatureUnit, hasForecast } = weatherTiles(hass, config, forecast);
    const alerts = weatherAlerts(hass.states, config);
    this._alerts.replaceChildren(...alerts.map(({ title }) => {
      const el = doc.createElement("div");
      el.textContent = title;
      return el;
    }));
    this._alerts.hidden = !alerts.length;
    if (alerts.length) {
      this._alerts.style.background = ALERT_COLORS[alerts[0].tier];
      this._alerts.style.color = alerts[0].tier >= 3 ? "#ffffff" : "#111111";
    }
    this._lastTileCount = tiles.length;
    const counts = balancedRows(tiles.length, this._width, this._minimumWidth);
    const longest = Math.max(1, ...counts);
    this._rows.style.setProperty("--tile-width", `calc((100% - ${(longest - 1) * GAP}px) / ${longest})`);
    let start = 0;
    const rows = counts.map((count) => {
      const el = doc.createElement("div");
      el.className = "wx-row";
      el.append(...tiles.slice(start, start + count).map((tile) => tileElement(doc, tile, temperatureUnit)));
      start += count;
      return el;
    });
    this._rows.replaceChildren(...rows);
    let status = "";
    if (!available(hass.states[config.entity])) status = "The selected weather entity is unavailable.";
    else if (this._forecastStatus && !config.forecast_entity) status = this._forecastStatus;
    else if (!hasForecast) status = "No dated forecast is available.";
    else if (!tiles.length) status = "No forecast falls within the selected dates.";
    this._status.textContent = status;
    this._status.hidden = !status;
  }
}

const EDITOR_FIELDS = [
  { key: "entity", label: "Weather entity", type: "entity", domains: ["weather"] },
  { key: "forecast_days", label: "Forecast days (including today)", type: "number", min: 1, max: 14, initial: 7 },
  { key: "minimum_card_width", label: "Minimum tile width (px)", type: "number", min: LOWEST_TILE, max: WIDEST_TILE, initial: 84 },
  { key: "show_current", label: "Show NOW tile", type: "checkbox", initial: true },
  { key: "observed_high_entity", label: "Today's observed high sensor", type: "entity", domains: ["sensor", "input_number"] },
  { key: "observed_low_entity", label: "Today's observed low sensor", type: "entity", domains: ["sensor", "input_number"] },
  { key: "rain_today_entity", label: "Rain today sensor", type: "entity", domains: ["sensor", "input_number"] },
  { key: "alert_entity", label: "Weather alert sensor", type: "entity", domains: ["sensor"] },
  { key: "secondary_alert_entity", label: "Second weather alert sensor", type: "entity", domains: ["sensor"] },
  { key: "forecast_entity", label: "Use an existing daily forecast sensor", type: "entity", domains: ["sensor"] },
  { key: "utc_midnight_is_date", label: "Treat UTC midnight as the provider's date label", type: "checkbox", initial: false },
  { key: "now_path", label: "NOW dashboard path", type: "text" },
  { key: "today_path", label: "TODAY dashboard path", type: "text" },
  { key: "forecast_path", label: "Later days dashboard path", type: "text" },
];

export class WeatherTilesCardEditor extends ELEMENT {
  constructor() {
    super();
    this._config = {};
    this._controls = new Map();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `<style>${EDITOR_STYLE}</style>
      <fieldset id="layout"><legend>Weather and layout</legend></fieldset>
      <details><summary>Observed weather and alerts</summary><fieldset id="sensors"></fieldset></details>
      <details><summary>Advanced forecast and navigation</summary><fieldset id="advanced"></fieldset></details>`;
    const root = this.shadowRoot;
    EDITOR_FIELDS.forEach((field, index) => {
      const label = this.ownerDocument.createElement("label");
      const caption = this.ownerDocument.createElement("span");
      caption.textContent = field.label;
      const input = this.ownerDocument.createElement(field.type === "entity" ? "select" : "input");
      if (field.type !== "entity") input.type = field.type;
      if (field.type === "number") {
        input.min = String(field.min);
        input.max = String(field.max);
        input.step = "1";
      }
      if (field.type === "checkbox") label.className = "toggle";
      if (field.type === "text") input.placeholder = "/dashboard/weather";
      input.addEventListener("change", () => this._change(field, input));
      label.append(...(field.type === "checkbox" ? [input, caption] : [caption, input]));
      root.getElementById(index < 4 ? "layout" : index < 9 ? "sensors" : "advanced").append(label);
      this._controls.set(field.key, input);
    });
  }

  setConfig(config) {
    this._config = { ...config };
    this._fillControls();
  }

  set hass(hass) {
    const previous = this._hass;
    this._hass = hass;
    if (!previous || Object.keys(previous.states).length !== Object.keys(hass.states).length
      || Object.keys(hass.states).some((id) => {
        const earlier = previous.states[id];
        return !earlier || earlier.attributes?.friendly_name !== hass.states[id].attributes?.friendly_name;
      })) this._fillControls();
  }

  _fillControls() {
    for (const field of EDITOR_FIELDS) {
      const input = this._controls.get(field.key);
      const value = this._config[field.key] ?? field.initial;
      if (field.type === "checkbox") {
        input.checked = Boolean(value);
      } else if (field.type === "entity") {
        const states = Object.entries(this._hass?.states || {});
        const options = states
          .filter(([id]) => field.domains.includes(id.split(".")[0]))
          .map(([id, state]) => {
            const name = state.attributes?.friendly_name;
            return [id, name ? `${name} (${id})` : id];
          });
        const labels = [[ "", field.key === "entity" ? "Select a weather entity" : "None" ],
          ...options.sort((a, b) => a[1].localeCompare(b[1]))];
        if (value && !options.some(([id]) => id === value)) labels.push([value, value]);
        input.replaceChildren(...labels.map(([id, label]) => {
          const option = this.ownerDocument.createElement("option");
          option.value = id;
          option.textContent = label;
          return option;
        }));
        input.value = value || "";
      } else {
        input.value = value ?? "";
      }
    }
  }

  _change(field, input) {
    const config = { ...this._config, type: "custom:" + CARD_TYPE };
    if (field.type === "checkbox") {
      config[field.key] = input.checked;
    } else if (field.type === "number") {
      config[field.key] = setting(input.value, field.initial, field.min, field.max);
      input.value = String(config[field.key]);
    } else if (input.value.trim()) {
      config[field.key] = input.value.trim();
    } else {
      delete config[field.key];
    }
    this._config = config;
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
  }
}

if (globalThis.customElements && globalThis.window) {
  const editorTag = CARD_TYPE + "-editor";
  if (!customElements.get(editorTag)) customElements.define(editorTag, WeatherTilesCardEditor);
  if (!customElements.get(CARD_TYPE)) customElements.define(CARD_TYPE, WeatherTilesCard);
  window.customCards = window.customCards || [];
  if (!window.customCards.some((card) => card.type === CARD_TYPE)) {
    window.customCards.push({
      type: CARD_TYPE, name: "Weather Tiles Card", preview: true,
      description: "Current weather and a daily forecast that balances its rows as the dashboard width changes.",
    });
  }
}
