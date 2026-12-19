# Weather Tiles Card

Current conditions and a daily forecast for Home Assistant. The card fits as many days as it can in one row. As space narrows, it centers the shorter rows and keeps the days in order.

![Sample forecast with current conditions, today's forecast, and six more days](preview.png)

*Illustration with sample data. This example fits eight tiles on a wide dashboard. At 400 px it becomes two rows of four.*

## Install

Use a weather entity that provides daily forecasts. The card includes its own visual editor, layout, and weather display.

**Home Assistant Marketplace** — Copy this repository’s GitHub URL. In **Settings → Marketplace → Add from link**, paste the URL and select **Add**. Choose **Dashboard** if prompted. Open **Weather Tiles Card**, select **Install**, and reload the browser.

**HACS** — Open HACS, select **⋮ → Custom repositories**, add the GitHub URL as a **Dashboard** repository, and download **Weather Tiles Card**. Reload the browser.

Home Assistant normally adds the dashboard resource automatically. For YAML-managed resources, add the JavaScript module URL shown by the installer.

## Add the card

1. Open **Edit dashboard → Add card** and search for **Weather Tiles Card**.
2. Choose the **Weather entity**. Seven forecast days plus NOW display up to eight tiles, depending on the provider.
3. Use **Save**, then resize your dashboard or open it on a phone to see how the rows adjust.

### Visual editor

| Control | What it does |
| --- | --- |
| Forecast days | Requests a window of 1–14 calendar days starting today. The card shows the dated records available in that window. |
| Minimum tile width | Controls when rows wrap. The default is 84 px with an 8 px gap. Four tiles fit at 360 px. An 80 px minimum fits four at 344 px. |
| Show NOW tile | Displays current temperature, time of observation and wind. |
| Observed high and low | Displays measured values on NOW. If today’s measured high exceeds the forecast, TODAY shows the measured high. |
| Rain today | Displays a measured total on NOW. Forecast tiles show precipitation probability when available. |
| Weather alert sensors | Displays alert titles from up to two compatible sensors. |
| Daily forecast sensor | Uses an existing sensor with a dated `daily` list in place of the weather entity’s daily feed. |
| Provider date labels | Treats midnight UTC as a calendar label for providers that use this convention. |
| Dashboard paths | Opens a local dashboard path when someone selects NOW, TODAY or a later day. |

Use daily observation sensors that reset at local midnight. The card prefers a measurement date and falls back to the sensor’s last update. It uses the home time zone and converts temperatures to the configured temperature unit. The small date uses month/day. A STALE label appears for current conditions older than 90 minutes and forecasts with a known update time older than 12 hours.

Alert sensors must supply an `Alerts` or `alerts` list with NWS-style entries such as `Event`, `Severity`, `Certainty`, `Expires` and `Ends`. The optional banner summarizes those entries. Missing or unavailable alert data can leave the banner empty.

### YAML example

For dashboards managed in YAML, substitute the entity ID from your system.

```yaml
type: custom:weather-tiles-card
entity: weather.home
forecast_days: 7
minimum_card_width: 84
show_current: true
```

## Troubleshooting

- **Only NOW appears.** Check that the selected entity supplies daily forecasts. Clear the daily forecast sensor override to try the weather entity directly.
- **One day off.** Compare the provider’s first timestamp with the local date. Use the UTC midnight option only for date labels.
- **Card missing from the picker.** Reload the browser after installation. Verify that Home Assistant registered the JavaScript module for this release.
- **Reporting issues.** Include the card and Home Assistant versions, browser, weather integration, and a redacted screenshot. Remove private identifiers and location data.

## Development

The release asset is `weather-tiles-card.js`. It contains the card and editor. Run `npm test` with Node 22 or newer to test against simulated weather data, dashboard state, and editor events. The tests use Node’s built-in test runner.
