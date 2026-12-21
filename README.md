# Weather Tiles Card by Astrantero

**Your station for NOW. Your favorite provider for the week. Tap a footer to see what matters next.**

![A single row of eight blue tiles showing current conditions and seven days of weather](preview.png)

Trust your weather station for temperature and wind, but prefer your local forecast provider for everything else? Use both. **Each sensor you choose overrides just its matching observation.** You can also build the whole card from a single weather entity or use sensors alone.

Your Home Assistant settings control units, numbers, dates and times. The card can also use translated weather conditions from Home Assistant. The editor currently ships in English.

Start with one **NOW** tile, fill a wall display with the week ahead, or build a compact forecast for your phone. Change the readings, layout and styling in the **visual editor** and watch the preview update. No templates, extra cards or YAML required.

[Quick start](#quick-start) · [Explore layouts](#what-would-you-put-on-your-dashboard) · [Browse the presets](#make-it-look-at-home) · [Configuration guide](CONFIGURATION.md)

## See the weather move

![Dynamic icon preview with drifting clouds, falling rain, lightning, snow, wind and a crescent moon](images/motion.gif)

Clouds drift across the sun, snow falls in layers and lightning lights up a storm. **Dynamic** brings the scene to life. **Subtle** keeps motion gentle for an always-on display. **Static** keeps the same depth and lighting in a still image.

Dimensional icons adapt to each tile’s background, even when NOW is light and the forecast is dark. They respect your device’s reduced-motion setting.

## Quick start

1. Search **Marketplace** for **Weather Tiles Card**, download it and reload your dashboard. [Missing from search?](#installation-options)
2. Choose **Edit dashboard → Add card → Weather Tiles Card**.
3. Under **Weather → General**, choose a weather entity with daily forecasts. Save for **NOW + up to seven days**, or customize it first.

| Want to use… | Set it up in the editor |
| --- | --- |
| **A weather provider** | Pick one weather entity. You can choose a different daily provider under **Weather → Forecast**. |
| **Your station alone** | Clear the suggested weather entity, set forecast days to **0** and select your sensors under **Weather → NOW**. |
| **Both together** | Keep your weather entity and select only the sensors you want to take over. Try your outdoor temperature first. |

**Upgrading from 0.3.x?** Save a copy of your card YAML. Extra rows have been retired. Choose a default footer for NOW and one for forecasts. [Review the changes](CONFIGURATION.md#one-footer-per-tile).

## Change the question without changing the layout

Planning a ride? Compare wind and gusts across the week. Checking the garden? Tap the same footer and switch to precipitation amount. The tiles stay the same height.

<img src="images/picker.png" width="355" alt="TODAY footer picker with live values and the tiles each selection will change">

A forecast choice updates **every forecast day**. A reading available on both sides, such as humidity, updates **NOW and the forecasts** together. The picker tells you which tiles will change. Reload to return to your defaults.

In **Weather → NOW or Forecasts**, use **Footer choices** to decide what appears in the picker. Open any row to edit the source, even when unchecked. Use **Tile elements** to choose what stays visible above the footer.

## What would you put on your dashboard?

In **Weather**, choose **NOW** and **Forecasts** separately. Show humidity and wind right now, then use the forecast tiles for temperatures and rain chances. Matching readings line up across each row, even when a measurement is missing.

| One tile beside your thermostat | Three days by the front door |
| --- | --- |
| <img src="images/now.png" width="172" alt="One NOW tile showing temperature, rain and wind"> | <img src="images/three.png" width="540" alt="NOW beside three daily forecasts"> |
| Set forecast days to **0**. | Keep **Show NOW** on and choose **3** days. |

**A week on your phone.** The same eight tiles shown at the top wrap into balanced rows as the available width changes. No separate mobile configuration needed.

<img src="images/mobile.png" width="428" alt="The eight tiles arranged in two rows of four">

**Five days at the campsite.** Choose a weather entity for your destination, switch off **Show NOW** and keep just the forecast. [Copy this setup](CONFIGURATION.md#a-five-day-forecast-for-a-campsite)

<img src="images/five.png" width="660" alt="Five daily forecasts with icons, precipitation chances, highs and lows on a transparent background">

<details>
<summary><strong>Compare two more layouts for a bike ride and the garden</strong></summary>

**Pick a day to ride.** Keep daytime highs, wind and rain chances together. Tuesday looks warmer, but Monday has lighter wind. [Ride setup](CONFIGURATION.md#plan-a-ride)

<img src="images/ride.png" width="702" alt="Current conditions and four daily highs with wind and rain chances">

**Decide whether to water.** See how much rain your gauge collected alongside the chance and amount of rain ahead. Keep overnight lows visible during frost season. [Garden setup](CONFIGURATION.md#watch-the-garden)

<img src="images/garden.png" width="702" alt="Station rainfall and dew point beside forecast lows and precipitation amounts">

</details>

## Make it look at home

**One preset, three dashboards.** Start with Daily Temperature Range. For a kitchen display, keep just the temperatures and sky. For a weather station, switch the footer to local humidity. For a hallway tablet, borrow your dashboard colors and put the temperature range just above the footer.

<img src="images/variations.png" width="660" alt="The same Daily Temperature Range preset with a compact layout, station readings and theme colors">

Choose the footer separately for NOW and forecasts. Use the divider to compare daily temperatures or show the gap between sustained wind and gusts. Wind, humidity and dew point are a few options. Change the name of an extra reading or add a custom sensor such as soil temperature. Leave the label blank to use its friendly name.

Start with **eight presets** or follow your Home Assistant theme. Try a transparent background over your dashboard, add a gold outline or compare daily temperature ranges. **Undo** takes you back to your previous look.

![All eight appearance presets including Signature, Minimal, Gold outline, Daylight, High contrast, No background, Daily Temperature Range and Weather station](images/presets.png)

Fine-tune gradients, text sizes, icon spacing, corners and tile height. Drag a slider or type an exact value. Reset one setting without losing the others.

<details>
<summary><strong>Look inside the visual editor and compare light and dark themes</strong></summary>

<img src="images/controls.png" width="540" alt="Appearance editor with theme tile, preset previews and Undo">

**Follow Home Assistant theme**

<img src="images/theme.png" width="556" alt="The same readings on light and dark dashboard themes">

**Gold outline**

<img src="images/gold-dark.png" width="548" alt="Gold accents on navy forecast tiles">

**No background**

<img src="images/clear.png" width="548" alt="Weather icons and readings directly on a light dashboard">

</details>

## Put your station to work

Your station reads **45°** and the weather provider reports **42°**. Select your station’s temperature sensor and NOW shows **45°**. If that sensor goes offline, NOW can fall back to **42°** while your other station readings stay in place.

Open **Weather → View all sources** to see which entity supplied each current reading and why a fallback happened. These details stay in the editor.

<details>
<summary><strong>See sensor fallbacks, extra readings and daily observations</strong></summary>

<img src="images/sources.png" width="465" alt="Sources showing a temperature fallback to weather.home alongside station readings">

Select **Weather station** for compact styling, then choose your station’s humidity sensor and set humidity as the default footer.

<img src="images/station.png" width="548" alt="Weather station styling with measured and forecast relative humidity">

**Bring your own forecast.** Add a dated snow depth sensor for the garden while keeping the provider’s weather icons and temperatures. You can also supply the entire daily forecast. [See both sensor formats](CONFIGURATION.md#custom-forecast-sensors).

<img src="images/custom.png" width="710" alt="Current humidity beside daily snow depth values of two, one and zero inches">

Set daily high and low sensors in **Weather → NOW → Tile elements**. Under **Daily observations**, you can let your station raise TODAY’s forecast high or lower its low when the measured temperature goes beyond the forecast. Each adjustment works independently, even when NOW is hidden.

Under **Behavior**, set freshness limits or make a tap on NOW open your full station dashboard.

</details>

## Installation options

<details>
<summary>Marketplace custom repository, manual installation and minimal YAML</summary>

If the card is missing from search, open **Marketplace → ⋮ → Custom repositories**. Add `https://github.com/Astrantero/weather-tiles-card` under **Dashboard**. Search again, download and reload.

For manual installation, copy [weather-tiles-card.js](https://github.com/Astrantero/weather-tiles-card/releases/latest/download/weather-tiles-card.js) into `/config/www/`. Under **Settings → Dashboards → ⋮ → Resources**, add `/local/weather-tiles-card.js?v=0.4.0` as a **JavaScript module**. Reload your browser. Use one production resource.

Replace `weather.home` with your weather entity.

```yaml
type: custom:weather-tiles-card
entity: weather.home
icon_style: dimensional
precipitation_mode: smart
```

</details>

[Configuration and examples](CONFIGURATION.md) · [Release notes](CHANGELOG.md) · [Contribute code or translations](CONTRIBUTING.md) · [Report an issue](https://github.com/Astrantero/weather-tiles-card/issues)

**Early release · v0.4.0.** Examples use sample readings. Available measurements and forecast length depend on your Home Assistant entities.
