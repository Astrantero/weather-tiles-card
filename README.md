# Weather Tiles Card

A responsive weather forecast for Home Assistant. See current conditions, today’s forecast and the days ahead. Each tile groups precipitation with its weather icon and keeps wind in a separate footer.

![Eight blue tiles with current conditions, TODAY and six more days](preview.png)

*Example with sample data. At a width of 400 px these eight tiles form two rows of four.*

## Install

For NOW, choose a weather entity or individual sensors. For forecasts, use a weather entity with daily forecasts or a sensor with a dated `daily` list. This single JavaScript module includes the display and its configuration form. It works without button-card, card-mod, YAML packages, Jinja templates or a build step.

1. Copy this repository’s GitHub URL.
2. In **HACS → ⋮ → Custom repositories**, paste the URL, choose **Dashboard**, then **Add**. If the repository is already available, skip this step.
3. Find **Weather Tiles Card** in HACS, download the release and reload the browser. If you manage dashboard resources in YAML, use the JavaScript module URL shown by the installer.
4. Go to **Edit dashboard → Add card → Weather Tiles Card**. Choose a weather provider or sensors and save.

For a manual install, copy `weather-tiles-card.js` into `/config/www/`. Register `/local/weather-tiles-card.js?v=0.3.0` as a JavaScript module in dashboard resources. Reload your browser. Keep a single resource entry for the card.

## Upgrade from v0.2.0

Update the installed JavaScript module and reload each dashboard. Keep your existing card and YAML. The card still uses `custom:weather-tiles-card`, two blue gradients, a 120 px default tile and the same balanced rows. Automatic contrast can slightly change shades. The native editor requires a frontend with `getConfigForm()` support.

## Quick start

Choose a primary weather provider, individual sensors, or both. These examples use placeholder IDs. Replace them with your own. For a basic forecast only the first two lines are necessary.

```yaml
type: custom:weather-tiles-card
entity: weather.home
height_mode: auto
forecast_days: 7
```

### Mix sensors and weather attributes

```yaml
type: custom:weather-tiles-card
entity: weather.home
temperature_entity: sensor.temperature
wind_gust_entity: sensor.wind_gust
observed_high_entity: sensor.high_today
observed_low_entity: sensor.low_today
rain_today_entity: sensor.rain_today
forecast_weather_entity: weather.local_forecast
```

For example, the thermometer reports 45°F, the weather entity reports 42°F and west wind at 12 mph, and the gust sensor reports 22 mph. NOW displays **45°** and **W 12G22 mph**. If the thermometer becomes unavailable, NOW uses 42°. An unavailable weather condition removes the condition icon unless a condition sensor supplies it. The card still reads each available attribute.

### Use just sensors

```yaml
type: custom:weather-tiles-card
temperature_entity: sensor.outdoor_temperature
wind_speed_entity: sensor.wind_speed
wind_bearing_entity: sensor.wind_direction
```

Clear the suggested primary weather provider to use just sensors. With no forecast source, the card shows NOW without a missing-forecast warning. To show just a forecast, choose a forecast provider and disable NOW. Clearing every source leaves the card blank.

## How sources work

Each configured sensor takes precedence over its matching weather attribute. Missing, unknown, invalid or incompatible readings fall back individually. Zero remains valid. A fresh weather reading takes precedence over a sensor known to be stale. If both are stale, the preferred reading remains and NOW shows STALE. Set `now_stale_minutes` to 0 to disable this age comparison. Sensors without a timestamp have unknown freshness.

| Current conditions option | Values | Weather fallback |
| --- | --- | --- |
| `temperature_entity` | °C, °F or K | `temperature` |
| `condition_entity` | Standard Home Assistant condition such as `partlycloudy` | Weather state |
| `wind_speed_entity` | Speed | `wind_speed` or `wind` |
| `wind_gust_entity` | Speed | `wind_gust_speed` or `wind_gust` |
| `wind_bearing_entity` | Degrees from 0 to 360, compass point or VRB | `wind_bearing` or `wind_direction` |
| `observation_time_entity` | ISO timestamp with offset, Unix seconds or milliseconds | Displayed temperature time, then latest selected observation |
| `observed_high_entity` | Daily measured high | `observed_high` or `temperature_high_today` |
| `observed_low_entity` | Daily measured low | `observed_low` or `temperature_low_today` |
| `rain_today_entity` | Daily total in inches, mm or cm | `rain_today` or `precipitation_today` |

Use explicit units on sensors where possible. Unitless values inherit the corresponding provider or system units. The card converts wind speeds before comparing gusts. Supported wind units include mph, km/h, m/s and knots. A gust appears when it exceeds sustained speed by at least 5 mph or its equivalent. A lone direction or gust can still be displayed.

**Forecast priority** runs from `forecast_entity` (sensor with a dated `daily` list) to `forecast_weather_entity` (separate weather provider) to `entity` (primary provider). The first feed with usable data in the selected window supplies the forecast. Days from different feeds are never combined. A valid active subscription survives a change to an unknown weather condition. Failed subscriptions retry after a minute or when the provider changes.

The current timestamp prioritizes a configured time sensor. Each live observation retains a separate age so a recent wind update cannot refresh an older temperature. If no true observation time exists, the entity update time is an estimate. Daily extremes and precipitation use the home calendar day instead of the live age threshold. This card cannot recover data a provider has removed.

## Editor

- **Current conditions** and **Daily observations** select overrides. **Forecast** selects alternate feeds. **Advanced** sets the stale thresholds.
- **Layout** retains time, date, width, spacing and height controls. The first day is TODAY. Forecast days are a window of 1–14 days, constrained by the source.
- **Colors and gradients** controls the two base colors, strength and direction. Zero strength creates a solid background.
- **Text and icon colors** offers Automatic, High contrast or Custom. Automatic targets 4.5:1 and High contrast targets 7:1 for opaque tiles. Both can adjust background shades. Set Custom to keep exact colors, then unlink NOW and forecast colors if needed. Check the dashboard behind transparent tiles. Contrast warnings appear in editors that expose preview mode.
- **Typography**, **Weather icons**, **Tile styling** and **Wind footer** adjust sizes, weights, icon gap, borders, transparency, shadows and footer colors. Text and icons scale down to fit small tiles.
- **Appearance defaults** temporarily applies original settings to selected groups. Choose All to bypass all style overrides. Deselect to recover the saved custom values. Remove the corresponding YAML keys for a permanent reset. Sensors, layout, alerts and navigation are preserved.
- **Alerts** combines up to two NWS-style alert sensors. **Navigation** accepts local dashboard paths.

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

The following example lists the layout, observation and navigation options. See the source keys above and the styling reference below.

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

## Appearance reference

Use RGB lists such as `[11, 111, 180]` in YAML. Font weights are quoted strings. Sizes are nominal pixels before responsive scaling.

| Option | Default | Range or values |
| --- | --- | --- |
| `now_color` | `[11, 111, 180]` | RGB list |
| `forecast_color` | `[5, 59, 138]` | RGB list |
| `gradient_strength` | `100` | 0–150 % |
| `gradient_direction` | `"original"` | `original`, `vertical`, `horizontal`, `diagonal`, `reverse`, `custom` |
| `gradient_angle` | `154` | 0–360 ° |
| `text_mode` | `"auto"` | `auto`, `contrast`, `custom` |
| `link_colors` | `true` | true or false |
| `now_primary_color` | `[255, 255, 255]` | RGB list |
| `now_secondary_color` | `[198, 230, 255]` | RGB list |
| `now_icon_color` | `[255, 255, 255]` | RGB list |
| `now_precip_color` | `[212, 236, 255]` | RGB list |
| `now_wind_color` | `[237, 246, 255]` | RGB list |
| `forecast_primary_color` | `[255, 255, 255]` | RGB list |
| `forecast_secondary_color` | `[198, 230, 255]` | RGB list |
| `forecast_icon_color` | `[255, 255, 255]` | RGB list |
| `forecast_precip_color` | `[212, 236, 255]` | RGB list |
| `forecast_wind_color` | `[237, 246, 255]` | RGB list |
| `heading_size` | `18` | 12–21 px |
| `stamp_size` | `9.5` | 8–12 px |
| `temperature_size` | `30` | 22–35 px |
| `secondary_size` | `15` | 10–18 px |
| `precip_size` | `12` | 9–16 px |
| `wind_size` | `11` | 8–13 px |
| `heading_weight` | `"700"` | `400`, `500`, `600`, `700`, `800` |
| `temperature_weight` | `"700"` | `400`, `500`, `600`, `700`, `800` |
| `support_weight` | `"500"` | `400`, `500`, `600`, `700`, `800` |
| `icon_size` | `27` | 17–30 px |
| `icon_gap` | `5` | 0–14 px |
| `corner_radius` | `11` | 0–28 px |
| `border_width` | `0` | 0–4 px |
| `border_color` | `[159, 198, 255]` | RGB list |
| `background_opacity` | `100` | 30–100 % |
| `shadow_strength` | `0` | 0–100 % |
| `footer_mode` | `"auto"` | `auto`, `custom` |
| `now_footer_color` | `[9, 77, 140]` | RGB list |
| `forecast_footer_color` | `[7, 44, 100]` | RGB list |
| `divider_width` | `1` | 0–4 px |
| `divider_opacity` | `20` | 0–100 % |
| `default_styles` | `[]` | `all`, `colors`, `foreground`, `typography`, `icons`, `styling`, `footer` |

## Troubleshooting

- **Blank card** — Verify at least one configured source has valid data, and enable NOW if you only use observation sensors. If the card is missing from the picker, check the resource and reload the browser.
- **Only NOW** — Verify that your provider offers daily forecasts. Clear any unintended daily forecast override.
- **Old editor** — Verify the installed version and check for a second, older copy in dashboard resources. Completely close and reopen the companion app.
- **Reporting a problem** — Include the card version, Home Assistant frontend version, browser or companion app, weather integration and a redacted screenshot. Remove location and private identifiers.

## Development

`weather-tiles-card.js` is both the source and the release asset. Run `npm test` with Node.js 22 or newer. The tests use built-in Node tools with simulated entities, a dashboard DOM stub and a simulated subscription. Check the visual editor, mobile wrapping and Layout controls in Home Assistant before publishing. See [release notes](CHANGELOG.md).
