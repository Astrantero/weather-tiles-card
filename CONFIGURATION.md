# Weather Tiles Card configuration

[Quick start and gallery](README.md) · [Release notes](CHANGELOG.md)

Use the visual editor for everyday changes. Open a section for its controls. Numeric fields have both sliders and text boxes. Reset an individual field or a whole section, or use **Undo** during the current editing session. Save in Home Assistant to keep the result.

## Three starting points

### A weather station without a forecast provider

```yaml
type: custom:weather-tiles-card
temperature_entity: sensor.station_temperature
humidity_entity: sensor.station_humidity
dew_point_entity: sensor.station_dew_point
pressure_entity: sensor.station_pressure
uv_index_entity: sensor.station_uv
wind_speed_entity: sensor.station_wind_speed
wind_bearing_entity: sensor.station_wind_direction
rain_today_entity: sensor.rain
forecast_days: 0
```

### A local station plus a daily forecast

```yaml
type: custom:weather-tiles-card
entity: weather.home
icon_style: dimensional
icon_motion: subtle
temperature_entity: sensor.station_temperature
observed_high_entity: sensor.high_today
observed_low_entity: sensor.low_today
rain_today_entity: sensor.rain
forecast_days: 3
```

### A five-day forecast for a campsite

Choose a weather entity for the destination. Leave your home station’s daily sensors out of this card.

```yaml
type: custom:weather-tiles-card
entity: weather.campsite
show_current: false
forecast_days: 5
preset: clear
forecast_elements: [icon, high, low, precipitation_probability]
```

Replace the example IDs with your own. Clear all sources to leave the card blank.

## Plan a ride

To compare daytime conditions, keep wind and precipitation chance next to each high. The station’s observed low still corrects TODAY if you turn forecast lows back on.

```yaml
type: custom:weather-tiles-card
entity: weather.home
temperature_entity: sensor.station_temperature
observed_high_entity: sensor.high_today
observed_low_entity: sensor.low_today
wind_gust_entity: sensor.gust
forecast_days: 4
now_elements: [temperature, icon, observed_high, wind, wind_bearing, wind_speed, wind_gust]
forecast_elements: [high, icon, precipitation_probability, wind, wind_bearing, wind_speed, wind_gust]
```

For a cycling dashboard, set `now_path` to your station view and `forecast_path` to your local radar view. Use paths from your own dashboard.

## Watch the garden

Compare what your rain gauge recorded with the provider’s predicted precipitation. NOW shows the measured low for the current calendar day. The dates that follow show daily forecast lows. Your provider must supply humidity and forecast amounts to display those fields.

```yaml
type: custom:weather-tiles-card
entity: weather.home
temperature_entity: sensor.station_temperature
observed_low_entity: sensor.low_today
rain_today_entity: sensor.rain
forecast_days: 4
now_elements: [temperature, icon, rain_today, observed_low, humidity]
forecast_elements: [low, icon, precipitation_probability, precipitation]
```

A percentage is the probability of precipitation. The amount is the predicted accumulation. The card keeps both separate from your rain gauge total.

## Weather and Sources

| Setting | What it does |
| --- | --- |
| `entity` | Primary weather entity. Supplies current attributes and, when supported, daily forecasts. |
| `show_current`, `forecast_days` | NOW defaults to on. The forecast covers up to 7 days by default, including TODAY. Choose 0–14. Zero selects NOW only. Hiding NOW requires at least one forecast day. |
| `temperature_entity`, `wind_speed_entity`, `wind_gust_entity`, `wind_bearing_entity` | Override one current value per sensor. Use matching measurement units. Direction accepts degrees or compass points such as WNW. |
| `condition_entity` | Sets the current sky icon and optional description. Use a Home Assistant condition such as `sunny` or `partlycloudy`. An unknown condition leaves other measurements usable. |
| `observation_time_entity` | Optional timestamp with time zone or Unix seconds. Otherwise NOW uses the temperature timestamp or the latest available reading time. |
| `observed_high_entity`, `observed_low_entity`, `rain_today_entity` | Supply today's measured extremes and accumulated rain. Use sensors that reset daily. The card does not calculate extremes from recorder history. |
| `adjust_high`, `adjust_low` | Both default to true. TODAY takes the higher high and lower low, even if the observations are hidden. Other dates stay unchanged. |
| `forecast_weather_entity` | Optional second weather provider for daily forecasts. |
| `forecast_entity` | Optional sensor with a `daily` attribute containing a list of dated objects. Each needs `date` or `datetime`. Common values include `temperature`, `templow`, `condition` and `precipitation_probability`. |
| `utc_midnight_is_date` | Defaults to false. Turn on if your provider uses midnight UTC as a calendar date and forecasts appear one day early. |

### More station readings

Use **Weather → More station readings** to override any of the following on NOW. A newly assigned override enables that reading in the editor. Turn it off under **Elements → NOW** to hide it without deleting its source. With YAML, an explicit `now_elements` list always determines visibility.

| Measurement | Sensor setting | Element key |
| --- | --- | --- |
| Feels like | `apparent_temperature_entity` | `apparent_temperature` |
| Relative humidity | `humidity_entity` | `humidity` |
| Dew point | `dew_point_entity` | `dew_point` |
| Pressure | `pressure_entity` | `pressure` |
| Cloud cover | `cloud_coverage_entity` | `cloud_coverage` |
| UV index | `uv_index_entity` | `uv_index` |
| Visibility | `visibility_entity` | `visibility` |
| Ozone | `ozone_entity` | `ozone` |
| Precipitation amount | `precipitation_entity` | `precipitation` |
| Precipitation chance | `precipitation_probability_entity` | `precipitation_probability` |

Use a sensor or numeric helper reporting the appropriate units. Percentages use 0–100. Temperatures, wind speeds and precipitation amounts follow dashboard units. Beaufort stays on its native scale. Pressure and visibility follow the Home Assistant pressure and distance settings when the source unit is known. Ozone and extra fields retain their source units. For sensors lacking units, set the proper unit in Home Assistant to avoid an incorrect assumption. Precipitation amount is a depth such as mm or inches. Use `rain_today_entity` for a gauge that totals rainfall since midnight.

**Current readings** resolve independently. The selected sensor takes priority. A missing, invalid or unavailable value can fall back to the weather provider. If a current sensor is stale and the provider is fresh, the provider wins. A missing value with no fallback stays blank. **Sources** shows the entity and any fallback reason in the editor.

**Daily measurements** must belong to today in Home Assistant’s time zone. The card checks measurement date, date, observation time, last reset and last update in that order for sensors. An unchanged daily high can remain useful for hours. Rain displays from 0.01 inch or its metric equivalent.

**Forecasts** use the first usable daily list from the daily sensor, the separate forecast provider or the primary provider, in that order. The card skips missing dates. It does not combine dates from multiple feeds.

## Automatic measurement units

Home Assistant supplies temperature, wind speed, accumulated precipitation, pressure and distance units. The card uses distance for visibility. Each setting is read independently. The account’s number format controls decimal and grouping separators separately from physical units. Your profile can use a decimal comma with °F or a decimal point with °C. No additional YAML is needed.

The card converts each available source before displaying the chosen reading. For reliable conversions, supply unit metadata on sensors and forecast rows. A sensor without units may inherit the provider’s units. When the pressure or visibility unit cannot be converted, the source value and any supplied unit remain visible. Beaufort winds remain on their own scale.

## Language and region

The card reads each viewer’s Home Assistant language. There is no extra language setting in YAML. Where available, Home Assistant supplies translated condition names, wind directions and headings. Weekdays use the viewer’s language. The card ships with an English catalog for its own labels and help. The offline guide includes partial language samples for testing.

Changing the profile language leaves the system measurement units, selected sensors and stored configuration intact. Choose a number format in your profile if you want a specific decimal separator. See [contributing translations](CONTRIBUTING.md) to add a language.

## Elements

Choose **NOW** or **Forecasts**. Uncheck a row to give its space back to the remaining content. On NOW, a single observed extreme reads **High 51°** or **Low 19°**. With both present you see **51° / 19°**. TODAY and later forecasts always show the numbers without labels. The wind footer switch remembers your direction, speed and gust choices. Restore defaults separately for each tile type.

In YAML, `now_elements` and `forecast_elements` each replace the corresponding list. With Signature, the default selections are equivalent to the following example.

```yaml
type: custom:weather-tiles-card
entity: weather.home
show_time: true
show_dates: true
now_elements: [temperature, icon, rain_today, observed_high, observed_low, wind, wind_bearing, wind_speed, wind_gust]
forecast_elements: [high, low, icon, precipitation_probability, wind, wind_bearing, wind_speed, wind_gust]
```

- On either list, add `condition`, `apparent_temperature`, `humidity`, `dew_point`, `pressure`, `cloud_coverage` or `uv_index`.
- Both lists accept `visibility`, `ozone`, `precipitation` and `precipitation_probability`. Some providers supply these on only one type of tile. The card never copies NOW data into future days.
- Choose `forecast_time` for the local time of a forecast’s `datetime`, if it includes a time and zone. Choose `is_daytime` for Day or Night if a daily row includes that flag. It is more common in twice-daily feeds. The card still requests daily forecasts and shows at most one row per date.
- The main forecast fields `high` and `low` read `temperature` and `templow`. The `wind_gust` switch uses `wind_gust_speed`. With both speed and gust shown, the compact footer normally adds a gust when it exceeds the speed by at least 5 mph or its equivalent. Select gust alone for smaller gusts.
- The standard field names come from [Home Assistant’s weather entity reference](https://contributors.home-assistant.io/core/entities/weather/). Source units format readings. Resource identifiers and integration metadata stay out of the display.
- Under **Provider extras**, choose additional simple measurements exposed by the entity or daily rows. For example, if the provider supplies `solar_radiation`, add `"attr:solar_radiation"`. Units are taken from the matching `_unit` attribute when present. Nested lists, objects and administrative metadata are excluded.
- `show_time` and `show_dates` are independent switches. Displayed dates and times follow locale settings. The day boundary follows Home Assistant's home time zone.
- A selected reading appears only when supplied. With no displayable measurements, a tile is omitted.

## Appearance

### Weather icons

| Option | Choices |
| --- | --- |
| `icon_style` | `dimensional` for layered SVG artwork, `classic` for Home Assistant icons. Newly added cards from the picker request Dimensional. An omitted key preserves Classic on existing cards and manual YAML. |
| `icon_motion` | `static`, `subtle` (default) or `dynamic`. All three use the same shading. A device’s reduced-motion preference keeps icons still. Motion pauses when the card or page is out of view. |
| `icon_contrast` | `auto` (default) considers NOW and forecasts independently. Choose `light` for a light background or `dark` for a dark background if wallpaper or a custom theme interferes. |

The Dimensional set covers all 15 standard conditions. Exceptional uses a warning triangle. Unknown has a question mark in a solid ring and unavailable has a broken ring. A station without a sky source leaves the icon space free. Classic supports custom single-color icons. Presets preserve style, motion and contrast choices. A full appearance reset restores Classic.


**Follow Home Assistant theme** (`follow_theme`) defaults to false. When enabled, dashboard colors take priority over preset colors. Turn it off to recover the preset palette. **No background** uses dashboard text and accent colors on the underlying surface.

| `preset` | Best for |
| --- | --- |
| `signature` | Astrantero blues and white type. Default. |
| `minimal` | Flat, soft backgrounds and lighter type. |
| `daylight` | A bright NOW tile beside navy forecasts. |
| `gold` | Navy tiles with gold icons and trim. |
| `contrast` | A white NOW tile and black forecast tiles. |
| `clear` | A transparent layout with icons and readings. |
| `range` | Daily low-to-high bars on a shared scale. The dot marks the current temperature when the measured range is present. |
| `station` | Adds feels like, humidity, dew point and UV index when available. |

Selecting a preset replaces style overrides and keeps sources, navigation and layout. **Weather station** also adds those four readings to the selection. Use Undo to recover your previous selection and styling. Explicit YAML element lists take priority.

### Fine tuning

| Controls | Settings |
| --- | --- |
| Sizing | `height_mode` defaults to `auto`. For `manual` in Sections, save and reopen the dashboard Layout tab. `tile_size` supports `compact` (96 px), `standard` (120 px), `large` (152 px), `extra_large` (184 px) or `custom` with `tile_height` (80–320 px). Additional detail rows increase the space required. |
| Wrapping | `minimum_card_width` and `maximum_card_width` default to 84 and 140 px. `column_gap` and `row_gap` default to 8 px. Raise the minimum for long readings. The card uses the fewest rows that fit, with shorter rows first. |
| Backgrounds | `now_color` and `forecast_color` accept RGB arrays such as `[7, 26, 64]`. Adjust `gradient_strength`, `gradient_direction`, `gradient_angle` and `background_opacity`. Zero gradient strength gives a solid color. |
| Text and icons | `text_mode` accepts `auto`, `contrast` or `custom`. In custom mode, turn off `link_colors` for separate palettes. Icon color overrides apply to Classic. Combine `now_` or `forecast_` with `primary_color`, `secondary_color`, `precip_color`, `icon_color` and `wind_color`. Check translucent colors on the actual dashboard. |
| Sizes and weights | `heading_size`, `stamp_size`, `temperature_size`, `secondary_size`, `precip_size`, `wind_size`, `icon_size` and `icon_gap`. Use `heading_weight`, `temperature_weight` and `support_weight` for emphasis. The layout scales text to fit. |
| Edges | `corner_radius`, `border_width`, `border_color` and `shadow_strength`. |
| Wind | Set `footer_mode` to `custom` for `now_footer_color` and `forecast_footer_color`. Adjust `divider_width` and `divider_opacity`. |

## Behavior

- Assign local dashboard paths to `now_path`, `today_path` and `forecast_path`. For example, use `/dashboard-home/weather`. Empty paths disable navigation.
- `now_stale_minutes` defaults to 60 with a maximum of 180. `forecast_stale_minutes` defaults to 360 with a maximum of 1440. The editor shows forecast ages in hours. Zero disables a limit.
- STALE replaces the time or date when a known age exceeds its limit. A weather forecast needs an issue or generation time. A daily sensor can use its last update.

## Troubleshooting

- **Forecast missing** Check that your provider supports daily forecasts, the selected days include data and at least one forecast reading is enabled.
- **Unexpected temperature** Open Sources, check sensor freshness and units, then check Daily observations for TODAY’s corrections.
- **Old editor** Reload the dashboard and check for duplicate production resources. In the browser console, `customElements.get("weather-tiles-card")?.version` should return `0.3.4`.
- **Older dashboard** Existing explicit settings remain in effect. Verify both TODAY switches when upgrading from v0.3.1.
