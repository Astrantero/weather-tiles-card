# Weather Tiles Card

A responsive weather forecast for Home Assistant. See current conditions, today’s forecast and the days ahead. Each tile groups precipitation with its weather icon and keeps wind in a separate footer.

![Eight blue tiles with current conditions, TODAY and six more days](preview.png)

*Example with sample data. At a width of 400 px these eight tiles form two rows of four.*

## Install

You need a weather entity with a daily forecast or an existing sensor with a dated `daily` list. This single JavaScript module includes the display and its configuration form. It works without button-card, card-mod, YAML packages, Jinja templates or a build step.

1. Copy this repository’s GitHub URL.
2. In **HACS → ⋮ → Custom repositories**, paste the URL, choose **Dashboard**, then **Add**. If the repository is already available, skip this step.
3. Find **Weather Tiles Card** in HACS, download the release and reload the browser. If you manage dashboard resources in YAML, use the JavaScript module URL shown by the installer.
4. Go to **Edit dashboard → Add card → Weather Tiles Card**. Select your weather entity and save.

For a manual install, copy `weather-tiles-card.js` into `/config/www/`. Register `/local/weather-tiles-card.js?v=0.2.0` as a JavaScript module in dashboard resources. Reload your browser. Keep a single resource entry for the card.

## Upgrade from v0.1.1

Update the installed card, then reload the dashboard in each browser or app. Existing flat YAML keys and the card type stay the same. The visual editor now uses Home Assistant’s native configuration form. Older frontends without `getConfigForm()` may require YAML editing.

## Set up the card

The card picker suggests an available weather entity, preferring one that provides daily forecasts. Clearing the weather entity leaves the card blank. A configured provider that stops responding shows a status message. Empty optional fields stay blank. A forecast of 0% is still shown.

| Editor area | Controls |
| --- | --- |
| Main settings | Choose the weather entity, 1–14 forecast days starting today, and whether to include NOW. The default is NOW plus up to seven forecast days. |
| Appearance | Show or hide the observation time and forecast dates independently. Choose height, width limits and spacing. |
| Observed weather | Select daily high, low and accumulated rain sensors. The high and low can also adjust TODAY’s forecast. |
| Alerts | Combine up to two NWS-style alert sensors. |
| Navigation | Enter local paths for NOW, TODAY and later days. For example, `/dashboard-home/weather`. Leave paths empty to disable navigation. |
| Advanced | Override the daily forecast feed, handle provider date labels and adjust the age limits for stale data. |

### Layout and height

**Automatic** is the default. The card uses the available width to choose the fewest rows that fit, then spreads the tiles evenly. Shorter rows come first. With an 84 px minimum, 140 px maximum and 8 px gaps, four tiles fit at 360 px and eight at 728 px. At 400 px, seven tiles split 3 + 4. The maximum width is always at least the chosen minimum.

Choose **Compact** (96 px), **Standard** (120 px), **Large** (152 px), **Extra large** (184 px), or **Custom** (80–320 px). This is the height of each tile row. These presets also work in Masonry.

**Manual (Sections)** gives control of the total card height to the dashboard. Save the setting, reopen the card and use **Layout**. Start with two grid rows for one row of tiles, or four grid rows for two. Allow extra room for an alert banner. A short container scrolls once tile rows reach 80 px. If a phone regularly wraps onto extra rows, Automatic is usually easier. When returning to Automatic, reset any saved row override in Layout.

### Dates and observations

NOW shows the observation time, falling back to the weather entity’s last update. Time format, short dates and weekdays use Home Assistant profile preferences. The local time-zone option affects the clock. The home time zone determines TODAY and the day assigned to measurements. Date-only forecasts keep their original date. If your provider uses midnight UTC as a date label, enable the corresponding option under **Advanced**. Labels such as NOW, TODAY and STALE remain in English.

Choose daily sensors that reset at home midnight. The card checks the measurement date or update date and converts temperatures before comparing them. A single high or low on NOW has an up or down arrow. With both readings it shows the high followed by the low. Today's observed high replaces a cooler forecast high by default. The equivalent low adjustment is optional and off by default. Neither adjustment changes later forecasts or writes to a sensor. Rain totals appear from 0.01 in (0.254 mm).

The default STALE limits are 90 minutes for observations and 720 minutes for forecasts. Forecasts need a known issue time. Zero turns off that limit. The card checks again at home midnight, when alerts expire and when a reading crosses its age limit.

### Optional sources

- **Daily forecast override** uses the selected sensor’s `daily` attribute, an array of records with `date` or `datetime`, `temperature`, `templow` and optional `condition`, `precipitation_probability`, `wind_speed`, `wind_gust_speed` and `wind_bearing`. Clear this field to return to the weather entity’s daily forecast.
- **Alerts** use an `Alerts` or `alerts` list with NWS-style `Event`, `Severity`, `Certainty`, `Expires` and `Ends` values. The card groups matching titles. A missing feed can leave this summary empty. Keep your usual warning notifications enabled.

## YAML reference

The visual editor is sufficient for normal setup. The minimal configuration is the first two lines. Replace the sample entity ID with your own.

```yaml
type: custom:weather-tiles-card
entity: weather.home
forecast_days: 7
show_current: true
show_time: true
show_dates: true
height_mode: auto       # auto or manual
tile_size: standard     # compact, standard, large, extra_large or custom
tile_height: 120        # used with tile_size: custom
minimum_card_width: 84
maximum_card_width: 140
column_gap: 8
row_gap: 8
adjust_high: true
adjust_low: false
now_stale_minutes: 90
forecast_stale_minutes: 720
utc_midnight_is_date: false
# observed_high_entity: sensor.high_today
# observed_low_entity: sensor.low_today
# rain_today_entity: sensor.rain_today
# alert_entity: sensor.local_alerts
# secondary_alert_entity: sensor.nearby_alerts
# forecast_entity: sensor.daily_forecast
# now_path: /dashboard-home/current
# today_path: /dashboard-home/today
# forecast_path: /dashboard-home/forecast
```

## Troubleshooting

- **Blank card** — Check the main weather entity. If the card is missing from the picker, check the resource and reload the browser.
- **Only NOW** — Verify that your provider offers daily forecasts. Clear any unintended daily forecast override.
- **Old editor** — Verify the installed version and check for a second, older copy in dashboard resources. Completely close and reopen the companion app.
- **Reporting a problem** — Include the card version, Home Assistant frontend version, browser or companion app, weather integration and a redacted screenshot. Remove location and private identifiers.

## Development

`weather-tiles-card.js` is both the source and the release asset. Run `npm test` with Node.js 22 or newer. The tests use built-in Node tools with simulated entities, a dashboard DOM stub and a simulated subscription. Check the visual editor, mobile wrapping and Layout controls in Home Assistant before publishing. See [release notes](CHANGELOG.md).
