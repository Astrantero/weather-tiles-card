# Weather Tiles Card by Astrantero

[![Open in Home Assistant Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=Astrantero&repository=weather-tiles-card&category=plugin)

**Put your weather station’s current conditions next to a forecast you trust. Choose the details, the layout and the look.**

Weather Tiles Card is a configurable Home Assistant dashboard card. Start with a single weather entity, use individual station sensors for NOW, or combine the two. Choose a station thermometer and keep everything else from your weather service. Tap a footer to swap wind for humidity across the outlook.

![Weather Tiles Card in Signature, Home Assistant Theme and No Background on light and dark dashboards](images/themes.png)

**One card can fit several dashboards.** Give a kitchen tablet a full week of animated weather, put just NOW on your phone, or use a quiet five-day forecast beside your calendar. Save any of those looks as a theme and reuse it with a different station.

## Quick start

1. In Marketplace, install **Weather Tiles Card**. If it isn't listed, add `https://github.com/Astrantero/weather-tiles-card` as a custom dashboard repository.
2. Edit your dashboard and add **Weather Tiles Card**.
3. Open **Weather → Quick setup**, select your weather entity. **All available** shows every supplied day. Choose **Custom** to start with seven days and adjust from 0 to 14.
4. Keep **Signature** or open **Themes** to try another look. Save the card.

Prefer YAML? Replace `weather.home` with your entity.

```yaml
type: custom:weather-tiles-card
entity: weather.home
all_days: true
tile_theme: signature
icon_style: dimensional
studio:
  mode: auto
  background: 0
```

## Choose a look

| Theme | Why choose it |
| --- | --- |
| **Signature** | Astrantero blue gradients, dimensional icons and a lighter blue palette for dark dashboards. |
| **Home Assistant Theme** | The dashboard supplies the surfaces, text, type and edges. Change Home Assistant’s theme and inherited values follow. |
| **No Background** | Place weather directly on a dashboard surface. The tiles have transparent bodies and footers with no default outlines or shadows. |

**Try this** — Start with Home Assistant Theme, open **Typography** and enlarge Temperature. Turn on **Temperature Range Graphic**. Save the card for a one-off design, or choose **Save as new theme** to reuse the look. Your weather entities stay on the card.

Saved themes live in this browser for this Home Assistant user and site. **Manage & transfer** backs them up or moves them to another device. Each dashboard card keeps its own appearance, even if the saved theme disappears.

[Customize, save and share a theme](docs/THEMES.md) · [Explore the editor](images/theme-editor.png)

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

Tiles wrap into balanced rows as the available width changes. Hide a row across all visible tile types to reclaim space. Under **Themes**, open Backgrounds or Text colors, select a Light or Dark NOW or TODAY tile, and tailor the colors. TODAY styles every forecast day. Open **Themes → Temperature Range Graphic** to show a color bar below the temperatures. Choose icons from 17 to 54 px. Text colors open with the tile’s current values. **Copy to → All** copies your overrides across all four styles. Time and date visibility live under **Weather → Primary Entities** for the corresponding tile type.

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

Copy `weather-tiles-card.js` to `/config/www/` and register `/local/weather-tiles-card.js?v=0.5.2` as a JavaScript module. Avoid registering a second production copy if Marketplace manages the card.

To test alongside Marketplace, use the ZIP's `local-testing/weather-tiles-card-dev.js` instead. Copy it to `/config/www/`, update the DEV resource to `/local/weather-tiles-card-dev.js?v=0.5.2-dev1` and use `type: custom:weather-tiles-card-dev` on a test dashboard. Reload the browser. The offline editor included in the package uses simulated weather.

</details>

[Configuration reference](CONFIGURATION.md) · [Release notes](CHANGELOG.md) · [Contributing](CONTRIBUTING.md)
