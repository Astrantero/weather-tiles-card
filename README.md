# Weather Tiles Card by Astrantero

**Your station outside. Your forecast ahead. One row of weather tiles that fits your dashboard.**

![Current conditions and a week of daily forecasts](preview.png)

Use your own thermometer for NOW, your favorite weather entity for the forecast, and a tap on the footer to switch from wind to humidity. Or choose one weather entity and let the card do the rest.

**New in v0.5.1** · Only have an hourly or day/night forecast? You can now get daily tiles directly. No conversion template or helper is required.

## Quick start

1. In Marketplace, install **Weather Tiles Card**. If it isn't listed, add `https://github.com/Astrantero/weather-tiles-card` as a custom dashboard repository.
2. Edit your dashboard and add **Weather Tiles Card**.
3. Open **Weather → General**, select your weather entity and save. **All available** shows every supplied day. Choose **Custom** to start with seven days and adjust from 0 to 14.

Prefer YAML? Replace `weather.home` with your entity.

```yaml
type: custom:weather-tiles-card
entity: weather.home
all_days: true
studio:
  mode: auto
  background: 0
```

## A daily outlook from three forecast formats

The card prefers **daily → hourly → twice daily**. If the preferred format is unavailable, the next usable forecast becomes one tile per local day. The editor shows which source won under **Forecast Entities → Primary Entities**.

You can also supply an existing sensor under **Forecast Entities → Forecast sensor**. Within the same format, the sensor takes priority over the separate forecast weather entity, then the main weather entity. A usable daily series takes priority. Otherwise, an hourly day needs at least 18 distinct hours with temperatures. A missing or short day can use paired day and night temperatures instead. Dates without either are omitted.

Even 18 hours can miss an early low or late high. The displayed precipitation chance is the highest individual period chance. [See the calculations, sensor formats and fallback examples](docs/forecast-sources.md).

## Choose what belongs on your dashboard

![NOW and three forecast tiles](images/three.png)

- **Kitchen display** — Show NOW and three days. Tap a footer to try another value. Pick your saved defaults under Footer Entities.
- **Weather station** — Set Custom to zero days. Under Current Conditions (NOW) Entities, expand Primary Entities and edit Temperature to select your outdoor sensor. Keep weather entity fallback enabled if desired.
- **Weekend plans** — Turn off Show NOW and choose five forecast days. Add a temperature bar to see the coldest morning and warmest afternoon at a glance.

![Five-day forecast](images/five.png)

Tiles wrap into balanced rows as the available width changes. Hide a row across all visible tile types to reclaim space. Under **Appearance**, choose a background, select a Light or Dark NOW or TODAY tile, and tailor the colors. TODAY styles every forecast day. Open **Appearance → Temperature Range Graphic** to show a color bar below the temperatures. Choose icons from 17 to 54 px. Text colors open with the tile’s current values. **Copy to → All** applies a palette across all four styles. Time and date visibility live under **Weather → Primary Entities** for the corresponding tile type.

![Dimensional weather icons](images/motion.gif)

## Optional Home Assistant templates

Use these if you want reusable entities for other dashboards or automations. Forecasts and measured weather are separate. The card needs actual observations to show today’s measured extremes and rainfall.

| Goal | Guide and sample YAML |
| --- | --- |
| Track observed high, low and rain | [Observation guide](docs/daily-weather-sensors-guide.md) · [Station sensors](examples/daily-weather-sensors.yaml) |
| Save a native daily forecast | [Forecast guide](docs/daily-forecast-sensor-guide.md) · [Daily sensor](examples/daily-forecast-sensor.yaml) |
| Reuse daily summaries elsewhere | [From twice daily](examples/daily-forecast-from-twice-daily.yaml) · [From hourly](examples/daily-forecast-from-hourly.yaml) |
| Combine local observations and a forecast into a weather entity | [Template weather entity](examples/weather-entity-with-forecast.yaml) |

**Before copying YAML**, replace the example entities and match the units. The three forecast sensor examples share an ID, so install only one. The rain template expects interval amounts. If your station already reports rain since midnight, select that sensor directly.

<details><summary>Manual installation and local testing</summary>

Copy `weather-tiles-card.js` to `/config/www/` and register `/local/weather-tiles-card.js?v=0.5.1` as a JavaScript module. Avoid registering a second production copy if Marketplace manages the card.

To test alongside Marketplace, use the ZIP's `local-testing/weather-tiles-card-dev.js` instead. Copy it to `/config/www/`, update the DEV resource to `/local/weather-tiles-card-dev.js?v=0.5.1-dev2` and use `type: custom:weather-tiles-card-dev` on a test dashboard. Reload the browser. The offline editor included in the package uses simulated weather.

</details>

[Configuration reference](CONFIGURATION.md) · [Release notes](CHANGELOG.md) · [Contributing](CONTRIBUTING.md)
