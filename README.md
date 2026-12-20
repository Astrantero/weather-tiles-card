# Weather Tiles Card by Astrantero

**Your weather station knows what happened at home. Your forecast tells you what’s next. See both in one Home Assistant card.**

![A weather station’s current readings beside TODAY and six more days of forecasts](preview.png)

The forecast called for **48°**. Your station already recorded **51°**. Why should TODAY still say 48°?

Weather Tiles Card can raise today’s high and lower today’s low as your station breaks the forecast range. In the example above, a forecast of 48° / 24° has become **51° / 19°**. Tomorrow’s forecast stays untouched.

Use **a weather entity, individual sensors, or both**. Pick your station’s temperature, wind and rain, then let your favorite provider fill in the rest. No templates or extra cards required.

## Quick start

1. Download **Weather Tiles Card** in **Marketplace**. [Missing from search?](#installation-options)
2. Reload your browser. Choose **Edit dashboard → Add card → Weather Tiles Card**.
3. Under **Weather → General**, select a weather entity with daily forecasts and **Save**.

That gives you NOW and up to seven days, including TODAY. To bring in your station, open **Weather → Current conditions** for temperature and wind, then **Daily observations** for measured highs, lows and rain.

**Station only?** Clear the suggested weather entity and set forecast days to **0**. Select your station sensors and save. A single NOW tile is ready for your dashboard.

## One station, different dashboards

### Which day would you ride?

Monday is cooler with lighter wind. Tuesday reaches 54° with a 0% precipitation chance, but the wind picks up. Wednesday brings a 70% chance of precipitation. Compare the tradeoffs in one row.

<img src="images/ride.png" width="702" alt="Ride planning with the station’s High 51° on NOW, then four daily highs, precipitation chances and wind">

In **Elements**, keep the daily highs, weather icons, precipitation chances and wind. Hide the lows. [Copy this setup](CONFIGURATION.md#plan-a-ride)

### How cold did the garden get?

Your station measured **19°** overnight and **0.04 inches** of rain today. The next three daily lows are 24°, 37° and 33°. Wednesday’s forecast calls for another quarter inch of precipitation.

<img src="images/garden.png" width="702" alt="Garden view with the station’s low, rain and humidity beside daily lows, precipitation chances and amounts">

Choose the observed low, rain and humidity for NOW. Show daily lows and both precipitation fields on forecasts. [Copy this setup](CONFIGURATION.md#watch-the-garden)

### What belongs on the wall display?

| Station at a glance | Before leaving home |
| --- | --- |
| <img src="images/now.png" width="172" alt="Single current conditions tile"> | <img src="images/three.png" width="540" alt="Weather station with a three-day outlook"> |
| Set forecast days to **0**. | Keep NOW and choose **3** days. |

**Planning a trip?** Choose a daily provider for your destination and turn off **Show NOW**. Leave home station sensors unassigned so TODAY reflects the destination. [Copy the campsite setup](CONFIGURATION.md#a-five-day-forecast-for-a-campsite)

<img src="images/five.png" width="660" alt="A five-day forecast without the current conditions tile">

**On a phone**, the same eight tiles from the top of this page fit into two balanced rows. Seven tiles split three above four when four fit across.

<img src="images/mobile.png" width="428" alt="NOW and seven days wrapped into two rows of four">

## Make it yours

<details>
<summary>See all eight presets and the visual editor</summary>

**Appearance** opens with a switch to follow your Home Assistant theme. Leave it off for the Astrantero palette. Try a preset and use **Undo** to go back without reselecting your weather sources.

![Eight presets from Signature to Weather station](images/presets.png)

**Daily range** compares temperatures on a shared scale. **Weather station** adds feels like, humidity, dew point and UV index when available. **No background** keeps the weather icons.

<img src="images/controls.png" width="540" alt="Appearance editor with theme control, eight presets and Undo">

Fine-tune colors, gradients, type, icons, borders, height and spacing. Under **Behavior**, set freshness limits or make a tap on NOW open your station dashboard.

</details>

<details>
<summary>Build a station dashboard with more measurements</summary>

Use **Elements → NOW** and **Elements → Forecasts** to choose readings independently. Missing readings leave room for what’s available.

<img src="images/station.png" width="548" alt="Detailed station view with feels like, humidity, dew point and UV index">

Have a provider that reports solar radiation? Check **Provider extras**. Here, NOW shows sunlight and humidity while forecasts show humidity and precipitation amounts.

<img src="images/custom.png" width="710" alt="Station temperature, observed high, humidity and solar radiation beside daily forecasts">

</details>

<details>
<summary>See where a reading came from</summary>

Each valid station sensor overrides its matching weather reading. If your temperature sensor goes offline, NOW can use the provider’s **42°** and keep your station’s other measurements. Open **Sources** in the editor to see exactly what changed.

<img src="images/sources.png" width="510" alt="Sources showing the unavailable station temperature sensor and the fallback to weather.home">

An unknown sky condition can leave the icon blank while temperature and wind remain visible. The dashboard stays free of diagnostic messages about individual sensors.

</details>

<details>
<summary>Compare light, dark and background-free designs</summary>

**Follow Home Assistant theme** adapts to your dashboard colors.

<img src="images/theme.png" width="556" alt="The same forecast in light and dark Home Assistant themes">

**Gold outline** on a dark dashboard

<img src="images/gold-dark.png" width="548" alt="Gold icons and borders on navy tiles">

**No background** on a light dashboard

<img src="images/clear.png" width="548" alt="Weather icons and temperatures with transparent tile backgrounds">

</details>

## Installation options

<details>
<summary>Marketplace custom repository, manual installation and minimal YAML</summary>

If the card is missing from search, open **Marketplace → ⋮ → Custom repositories**. Add `https://github.com/Astrantero/weather-tiles-card` under **Dashboard**. Search again, download and reload.

For manual installation, copy [weather-tiles-card.js](https://github.com/Astrantero/weather-tiles-card/releases/latest/download/weather-tiles-card.js) into `/config/www/`. Under **Settings → Dashboards → ⋮ → Resources**, add `/local/weather-tiles-card.js?v=0.3.2-r2` as a **JavaScript module**. Reload your browser. Use one production resource.

Replace `weather.home` with your weather entity.

```yaml
type: custom:weather-tiles-card
entity: weather.home
```

</details>

[Configuration and examples](CONFIGURATION.md) · [Release notes](CHANGELOG.md) · [Report an issue](https://github.com/Astrantero/weather-tiles-card/issues)

**Early release · v0.3.2.** Examples use sample readings and simplified icons. Available measurements and forecast length depend on your Home Assistant entities.
