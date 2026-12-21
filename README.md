# Weather Tiles Card by Astrantero

**A customizable weather dashboard for Home Assistant, from one live observation to a two-week outlook.**

![NOW and seven forecast days on one row with dimensional icons, temperature, rain and wind](preview.png)

Use a weather entity, your own station sensors, or both. Get the temperature from your backyard, wind from your rooftop and the daily forecast from your favorite provider. **Each sensor overrides just its own reading.** If it goes offline, the provider can fill the gap.

- **See what matters today.** Tap a footer to compare wind, humidity, UV or another reading across the week without adding more rows.
- **Make it fit.** Show NOW alone, forecasts alone, or both. Tiles wrap into balanced rows as your screen changes.
- **Make it yours.** Start with nine presets or your dashboard theme. Fine-tune colors, type, spacing, motion and individual readings in the visual editor. No YAML required for everyday setup.

[Quick start](#quick-start) · [See layouts](#what-would-you-put-on-your-dashboard) · [Explore presets](#make-it-look-at-home) · [Configuration guide](CONFIGURATION.md)

## Quick start

1. In **Marketplace**, search for **Weather Tiles Card**. If it’s missing, open **⋮ → Custom repositories**, add `https://github.com/Astrantero/weather-tiles-card` as a **Dashboard** repository and search again.
2. Download the card, reload Home Assistant and choose **Edit dashboard → Add card → Weather Tiles Card**.
3. In **Weather → General**, select a weather entity with daily forecasts. Save to see your first tiles.

**Have a weather station?** Open **Weather → Entities → NOW → Tile choices**, expand **Temperature** and choose your outdoor sensor. For wind, open **Footer choices → Wind**. For a station-only dashboard, clear the weather provider and set forecast days to zero.

[Manual installation](#installation-options) · [Upgrading from an earlier release](CHANGELOG.md)

## Spot the cold morning or the hot afternoon

![Temperature Accents showing the change from freezing mornings to hot afternoons](images/temperature.png)

**Temperature Accents** outlines NOW by the current reading. Each forecast highlights whichever extreme is farther from 65°F (about 18°C). The bar shows the whole daily range on one shared scale. In this example, Wednesday’s 84° high is farther from 65° than its 49° low, so the outline turns orange.

Prefer your existing look? Choose **Appearance → Range graphic** to add just the bar to any preset. [See the temperature scale](CONFIGURATION.md#temperature-accents).

## See the weather move

![Dynamic icon preview with drifting clouds, falling rain, lightning, snow, wind and a crescent moon](images/motion.gif)

Clouds drift across the sun, snow falls in layers and lightning lights up a storm. **Dynamic** brings the scene to life. **Subtle** keeps motion gentle for an always-on display. **Static** keeps the same depth and lighting in a still image.

Dimensional icons adapt to each tile’s background, even when NOW is light and the forecast is dark. They respect your device’s reduced-motion setting.

## Change the question without changing the layout

Planning a ride? Compare wind and gusts across the week. Checking the garden? Tap the same footer and switch to precipitation amount. The tiles stay the same height.

<img src="images/picker.png" width="355" alt="TODAY footer picker with live values and the tiles each selection will change">

A forecast choice updates **every forecast day**. A reading available on both sides, such as humidity, updates **NOW and the forecasts** together. The picker tells you which tiles will change. Reload to return to your defaults.

In **Weather → Entities → NOW or Forecasts**, use **Footer choices** to decide what appears in the picker. Open any row to edit the source, even when unchecked. Use **Tile choices** to choose what stays visible above the footer.

<img src="images/entities.png" width="410" alt="Forecasts and Footer choices selected in the Entities section">

## What would you put on your dashboard?

In **Weather**, choose **NOW** and **Forecasts** separately. Show humidity and wind right now, then use the forecast tiles for temperatures and rain chances. Matching readings line up across each row, even when a measurement is missing.

| One tile beside your thermostat | Three days by the front door |
| --- | --- |
| <img src="images/now.png" width="172" alt="One NOW tile showing temperature, rain and wind"> | <img src="images/three.png" width="540" alt="NOW beside three daily forecasts"> |
| Set forecast days to **0**. | Keep **Show NOW** on and choose **3** days. |

**A week on your phone.** The eight tiles shown at the top wrap into balanced rows as the available width changes. No separate mobile configuration needed.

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

Start with **nine presets** or follow your Home Assistant theme. Try a transparent background over your dashboard, add a gold outline or compare daily temperature ranges. **Undo** takes you back to your previous look.

![Nine appearance presets including Temperature Accents, Signature, Minimal, Gold outline, Daylight, High contrast, No background, Daily Temperature Range and Weather station](images/presets.png)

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

Open **Weather → Entities → View all sources** to see which entity supplied each current reading and why a fallback happened. These details stay in the editor.

<details>
<summary><strong>See sensor fallbacks, extra readings and daily observations</strong></summary>

<img src="images/sources.png" width="465" alt="Sources showing a temperature fallback to weather.home alongside station readings">

Select **Weather station** for compact styling, then choose your station’s humidity sensor and set humidity as the default footer.

<img src="images/station.png" width="548" alt="Weather station styling with measured and forecast relative humidity">

**Bring your own forecast.** Add a dated snow depth sensor for the garden while keeping the provider’s weather icons and temperatures. You can also supply the entire daily forecast. [See both sensor formats](CONFIGURATION.md#custom-forecast-sensors).

<img src="images/custom.png" width="710" alt="Current humidity beside daily snow depth values of two, one and zero inches">

Set daily high and low sensors in **Weather → Entities → NOW → Tile choices**. Under **Daily observations**, you can let your station raise TODAY’s forecast high or lower its low when the measured temperature goes beyond the forecast. Each adjustment works independently, even when NOW is hidden.

Under **Behavior**, set freshness limits or make a tap on NOW open your full station dashboard.

</details>

## Installation options

<details>
<summary>Marketplace custom repository, manual installation and minimal YAML</summary>

If the card is missing from search, open **Marketplace → ⋮ → Custom repositories**. Add `https://github.com/Astrantero/weather-tiles-card` under **Dashboard**. Search again, download and reload.

For manual installation, copy [weather-tiles-card.js](https://github.com/Astrantero/weather-tiles-card/releases/latest/download/weather-tiles-card.js) into `/config/www/`. Under **Settings → Dashboards → ⋮ → Resources**, add `/local/weather-tiles-card.js?v=0.4.1` as a **JavaScript module**. Reload your browser. Use one production resource.

Replace `weather.home` with your weather entity.

```yaml
type: custom:weather-tiles-card
entity: weather.home
icon_style: dimensional
precipitation_mode: smart
```

</details>

[Configuration and examples](CONFIGURATION.md) · [Release notes](CHANGELOG.md) · [Contribute code or translations](CONTRIBUTING.md) · [Report an issue](https://github.com/Astrantero/weather-tiles-card/issues)

**Early release · v0.4.1.** Examples use sample readings. Available measurements and forecast length depend on your Home Assistant entities.
