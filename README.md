# Weather Tiles Card by Astrantero

**Your backyard temperature. Your preferred forecast. One Home Assistant card.**

![NOW and seven days of forecasts with daily highs, lows, precipitation chances and wind](preview.png)

Your porch thermometer says **45°**. The forecast provider says **42°**. Which one should appear on your dashboard? With Weather Tiles Card, you can use the reading from your porch and keep the provider’s wind, sky conditions and daily forecast.

Start with **one weather entity**, build a **sensor-only** display, or **mix both**. Choose everything in the visual editor. No templates or additional cards required.

[Quick start](#quick-start) · [Choose a layout](#choose-a-layout) · [Mix weather and sensors](#mix-weather-and-sensors) · [Release notes](CHANGELOG.md)

## Quick start

1. **Install through HACS.** Search for **Weather Tiles Card** and download it. If it’s missing, open **HACS → ⋮ → Custom repositories**, add `https://github.com/Astrantero/weather-tiles-card` under **Dashboard**, then search again.
2. **Reload your browser.** Open your dashboard and choose **Edit dashboard → Add card → Weather Tiles Card**.
3. **Choose a source.** Under **Weather → General**, select your primary weather provider. For sensors only, clear any suggested provider and open **Current conditions** to select your outdoor temperature sensor.
4. **Save.** A provider with daily forecasts gives you NOW and up to seven days by default. For a single NOW tile, set **Forecast days** to **0**.

<details>
<summary>Prefer YAML or a manual install?</summary>

Replace `weather.home` with your entity ID.

```yaml
type: custom:weather-tiles-card
entity: weather.home
```

For manual installation, download [weather-tiles-card.js](https://github.com/Astrantero/weather-tiles-card/releases/latest/download/weather-tiles-card.js) to `/config/www/`. Under **Settings → Dashboards → ⋮ → Resources**, add `/local/weather-tiles-card.js?v=0.3.1` as a JavaScript module. Reload your browser. Use a single installation method to avoid loading two copies.

</details>

## Choose a layout

The opening example shows **NOW + 7 days** on a wide dashboard. The forecast count includes **TODAY**. NOW is a separate tile. You can request up to 14 days, depending on your provider.

### NOW only

<img src="images/now.png" alt="Single NOW tile with a 30 degree reading, observed high and low, and wind" width="150">

**Show NOW on · Forecast days 0**  
A compact outdoor reading beside your thermostat. Add daily high and low sensors to see where the current temperature sits in today’s range.

### NOW + 3 days

<img src="images/three.png" alt="NOW, TODAY, Friday and Saturday in one row" width="590">

**Show NOW on · Forecast days 3**  
A short outlook for the kitchen dashboard. See the temperature outside, the chance of precipitation and how windy the next few days will be.

### 5 days of forecasts

<img src="images/five.png" alt="Five daily forecast tiles starting with TODAY, without a NOW tile" width="720">

**Show NOW off · Forecast days 5**  
Already have live observations on your dashboard? Give the entire row to the forecast.

### The same week on a phone

<img src="images/mobile.png" alt="The eight tiles from the opening example arranged in two rows of four" width="392">

The card fits as many tiles as it can in one row, then balances the rows to avoid a lone tile at the bottom. When four fit across, eight split **4 + 4** and seven split **3 + 4**. The width of the dashboard column determines the layout, so a narrow sidebar works the same way.

*Illustrations use sample observations and forecasts. Your units, dates, times and available readings depend on your Home Assistant settings and data sources.*

## Mix weather and sensors

**An individual sensor overrides the matching weather reading.** Set only the fields you want to replace. Leave the rest empty to keep using your provider.

| What you have | What to select under Weather |
| --- | --- |
| A weather integration | Choose it in **General**. For forecasts, use a provider that offers daily data. |
| A backyard station | Clear the primary provider. Add temperature, wind or sky conditions under **Current conditions**. Add daily highs, lows or rainfall under **Daily observations**. |
| A thermometer and a forecast provider | Choose the provider in **General** and your thermometer under **Current conditions → Temperature**. |
| A favorite forecast from another provider | Keep your observations and select the second provider under **Forecast**. |

If the thermometer goes offline, the card falls back to the provider’s temperature. A fresh provider reading also wins over a sensor known to be stale. If neither has a usable value, that field stays blank. A missing sky condition won’t hide valid temperature or wind readings.

**Already warmer than forecast?** If the forecast high is 48° and your station has measured 51° today, TODAY shows **51°**. Choose a daily high sensor that resets at local midnight. The equivalent adjustment for the low is optional.

<details>
<summary>See a mixed-source YAML example and forecast priority</summary>

```yaml
type: custom:weather-tiles-card
entity: weather.home
temperature_entity: sensor.porch_temperature
observed_high_entity: sensor.outdoor_high_today
forecast_days: 3
```

For a dedicated forecast, the card tries a sensor with a dated `daily` attribute (`forecast_entity`), then a separate weather provider (`forecast_weather_entity`), then the primary provider (`entity`). It uses the first usable feed for the whole outlook. A temperature sensor alone supplies current observations.

</details>

## Make it yours

- **Appearance** — Start with automatic height. Increase minimum tile width for roomier tiles or choose manual height for a fixed Home Assistant Sections layout. Adjust typography, icons, colors and gradients independently. Reset a single setting or undo a change while editing.
- **Behavior** — Let a tap on NOW open your station dashboard and a tap on TODAY open radar. Flag older data with **STALE** after 60 minutes for observations or 6 hours for forecasts. Limits extend to 3 and 24 hours respectively. Forecast age requires an issue time.

## Early development

Weather Tiles Card is in the 0.x series. **Upgrading from v0.3.0?** This version removes built-in alerts. Set up your preferred alert display separately. See the [release notes](CHANGELOG.md) before updating.

Missing a forecast? Check that your provider supplies daily forecasts and that **Forecast days** is above zero. If something still looks wrong, [open an issue](https://github.com/Astrantero/weather-tiles-card/issues) with your card version, weather integration and a screenshot with private information removed.
