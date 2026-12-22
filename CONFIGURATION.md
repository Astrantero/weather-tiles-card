# Weather Tiles Card configuration

> For v0.5.2, see [Quick start](README.md) and [Themes](docs/THEMES.md) for the visual editor, portable settings and example YAML. This reference also documents classic YAML. The classic presets and flat palette keys apply to cards without `studio` or `tile_theme`.

[setup guide](README.md) · [Release notes](CHANGELOG.md)

Use the visual editor for everyday changes. Open a section for its controls. Numeric fields have both sliders and text boxes. Reset an individual field or a whole section, or use **Undo** during the current editing session. Save in Home Assistant to keep the result.

## One footer per tile

**Breaking change in 0.4.1.** Copy your YAML before upgrading. Old extra rows no longer render. Remove extra keys and wind components from `now_elements` and `forecast_elements`. Your sensor bindings can stay. If you previously hid wind, explicitly set the relevant footer to `none`. The Weather station preset now changes appearance only.

1. In **Weather → Quick setup**, choose the main weather entity and the number of days. Leave the weather entity blank for station-only use.
2. Under **Weather**, open **Current Conditions (NOW) Entities** or **Forecast Entities**, then **Primary entities** to set the fixed display. Expand rows to edit sensors and fallback, even when unchecked.
3. Open **Footer entities**. Check the values to offer, then choose **Default footer**. Use short labels for small screens. Wind groups direction, speed and gust. Each component has its own source.
4. Tap a footer on the dashboard. The picker only selects values with values on the tapped tile. Shared choices change both groups. A forecast-only choice changes all forecast days, preserving NOW. A NOW-only choice leaves the forecast alone. Selecting a disabled or missing counterpart is never required. Changes last until the card reloads or its configuration changes.

If a selected value is missing on one day, that date stays empty or shows a tappable ellipsis. When an entire group lacks the requested value, the card tries an available alternative. Choose **No footer** to turn a group off. The wind range divider appears only with a wind footer.

| YAML setting | Values |
| --- | --- |
| `now_elements` | `[temperature, icon, rain_today, observed_high, observed_low]` |
| `forecast_elements` | `[high, low, icon, precipitation_probability]` |
| `show_time`, `show_dates` | Default to true. |
| `now_footer`, `forecast_footer` | `wind` by default, `none` to hide, or a choice such as `humidity`, `dew_point`, `condition` or `attr:solar_radiation`. |
| `now_hidden`, `forecast_hidden` | Lists of built-in or weather entity choices to omit from each picker. |
| `now_labels`, `forecast_labels` | Optional footer names such as `{humidity: RH}`. |

## Custom forecast sensors

**Adding one measurement?** Keep your normal weather entity. Use **Weather → Forecast Entities → Footer entities → Add a custom sensor**. Choose a sensor, optionally name it, then select it as the default or tap a forecast footer. A custom measurement needs existing forecast days.

The sensor can have a state of `ready`. In Developer Tools → States, check its **attributes** for a real list like this. Dates below are examples.

```json
{
  "friendly_name": "Garden snow forecast",
  "daily": [
    {"date": "2026-12-31", "value": 2, "unit": "in"},
    {"date": "2027-01-01", "value": 0, "unit": "in"}
  ]
}
```

- Give each local Home Assistant calendar date one `YYYY-MM-DD` entry. Order is immaterial. Missing and duplicate dates have no value. Zero is valid.
- `value` can be a number or short text. `unit` is optional and defaults to the sensor’s `unit_of_measurement`. Custom measurements retain their own units. Omit `name` to inherit the friendly name.
- To synchronize with a custom NOW value, give both entries the same optional `link`, for example `snow_depth`. Use a unique lowercase key in each group. The link identifies the measurement even when labels differ.

```yaml
type: custom:weather-tiles-card
entity: weather.home
custom_forecasts:
  - entity: sensor.garden_snow_forecast
    name: Snow
    link: snow_depth
forecast_footer: "sensor:sensor.garden_snow_forecast"
custom_sensors:
  - entity: sensor.current_snow_depth
    name: Depth
    link: snow_depth
```

The `custom_sensors` block is optional. A NOW sensor supplies its current state. A forecast sensor supplies dated values. Set `enabled: false` on a custom entry to keep its settings while removing it from the picker.

**Supplying the entire forecast?** Set the forecast sensor under **Weather → Forecast Entities** using `forecast_entity`. Give the sensor a state such as `ready` and attributes like these.

```json
{
  "temperature_unit": "°F",
  "wind_speed_unit": "mph",
  "precipitation_unit": "in",
  "issued_at": "2026-12-31T07:00:00-07:00",
  "daily": [
    {"date": "2026-12-31", "temperature": 38, "templow": 21, "condition": "snowy", "precipitation_probability": 70, "wind_speed": 8, "wind_bearing": "NW", "wind_gust_speed": 15},
    {"date": "2027-01-01", "temperature": 44, "templow": 27, "condition": "sunny", "precipitation_probability": 0, "wind_speed": 4}
  ]
}
```

```yaml
type: custom:weather-tiles-card
forecast_entity: sensor.garden_daily_weather
forecast_days: 2
show_current: false
icon_style: dimensional
```

Use one object per day. A timestamp with zone in `datetime` also works for a full forecast. Include at least one weather value. `temperature` supplies the high and `templow` the low. Other supported fields include `humidity`, `apparent_temperature`, `dew_point`, `pressure`, `cloud_coverage`, `uv_index`, `precipitation` and `is_daytime`. Additional scalar fields can appear as footer choices. The first usable entry for a date wins. The first usable weather entity supplies the list as a whole.

**Try both with rolling dates.** The repository includes `examples/forecast.yaml` with two simulated Home Assistant template sensors. Merge its sensors into your template configuration, check configuration and reload template entities. Verify the assigned entity IDs and the `daily` lists in Developer Tools. Use the second card example, then add the first example’s `custom_forecasts` and `forecast_footer` to it. Replace the demonstration values with your actual data.

## Three starting points

### A weather station without a forecast weather entity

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
now_elements: [temperature, icon, observed_high]
forecast_elements: [high, icon, precipitation_probability]
```

For a cycling dashboard, set `now_path` to your station view and `forecast_path` to your local radar view. Use paths from your own dashboard.

## Watch the garden

Compare what your rain gauge recorded with the weather entity’s predicted precipitation. NOW shows the measured low for the current calendar day. The dates that follow show daily forecast lows. Your weather entity must supply humidity and forecast amounts to display those fields.

```yaml
type: custom:weather-tiles-card
entity: weather.home
temperature_entity: sensor.station_temperature
observed_low_entity: sensor.low_today
rain_today_entity: sensor.rain
forecast_days: 4
now_elements: [temperature, icon, rain_today, observed_low]
now_footer: dew_point
forecast_elements: [low, icon, precipitation_probability]
forecast_footer: precipitation
```

A percentage is the probability of precipitation. The amount is the predicted accumulation. The card keeps both separate from your rain gauge total.

## Weather and Sources

| Setting | What it does |
| --- | --- |
| `entity` | Primary weather entity. Supplies current attributes and, when supported, daily forecasts. |
| `show_current`, `forecast_days` | NOW defaults to on. The forecast covers up to 7 days by default, including TODAY. Choose 0–14. Zero selects NOW only. Hiding NOW requires at least one forecast day. |
| `temperature_entity`, `wind_speed_entity`, `wind_gust_entity`, `wind_bearing_entity` | Override one current value per sensor. Use matching measurement units. Direction accepts degrees or compass points such as WNW. |
| `condition_entity` | Sets the current sky icon and optional description. Use a Home Assistant condition such as `sunny` or `partlycloudy`. An unknown condition leaves other measurements usable. |
| `observation_time_entity` | Optional timestamp with time zone or Unix seconds. Otherwise NOW uses the temperature timestamp or the latest available value time. |
| `observed_high_entity`, `observed_low_entity`, `rain_today_entity` | Supply today's measured extremes and accumulated rain. Use sensors that reset daily. The card does not calculate extremes from recorder history. |
| `adjust_high`, `adjust_low` | Both default to true. TODAY takes the higher high and lower low, even if the observations are hidden. Other dates stay unchanged. |
| `forecast_weather_entity` | Optional second weather entity for forecasts. |
| `forecast_entity` | Optional sensor with a `daily`, `twice_daily` or `hourly` list. See [supported sensor formats](docs/forecast-sources.md). |
| `utc_midnight_is_date` | Defaults to false. Turn on if your weather entity uses midnight UTC as a calendar date and forecasts appear one day early. |

### More station values

Use **Weather → Current Conditions (NOW) Entities → Footer entities** to edit these sources. You can change a sensor without displaying it.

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

**Current values** resolve independently. The selected sensor takes priority. A missing, invalid or unavailable value can fall back to the weather entity. If a current sensor is stale and the weather entity is fresh, the weather entity wins. A missing value with no fallback stays blank. **View all sources** shows the entity and any fallback reason in the editor.

**Daily measurements** must belong to today in Home Assistant’s time zone. The card checks measurement date, date, observation time, last reset and last update in that order for sensors. An unchanged daily high can remain useful for hours. Rain displays from 0.01 inch or its metric equivalent.

**Forecasts** prefer daily, then hourly, then twice daily. For matching formats use the forecast sensor first, followed by the forecast weather entity and then the main entity. [Input formats and calculation rules](docs/forecast-sources.md).

## Automatic measurement units

Home Assistant supplies temperature, wind speed, accumulated precipitation, pressure and distance units. The card uses distance for visibility. Each setting is read independently. The account’s number format controls decimal and grouping separators separately from physical units. Your profile can use a decimal comma with °F or a decimal point with °C. No additional YAML is needed.

The card converts each available source before displaying the chosen value. For reliable conversions, supply unit metadata on sensors and forecast rows. A sensor without units may inherit the weather entity’s units. When the pressure or visibility unit cannot be converted, the source value and any supplied unit remain visible. Beaufort winds remain on their own scale.

## Language and region

The card reads each viewer’s Home Assistant language. There is no extra language setting in YAML. Where available, Home Assistant supplies translated condition names, wind directions and headings. Weekdays use the viewer’s language. The card ships with an English catalog for its own labels and help. The offline guide includes partial language samples for testing.

Changing the profile language leaves the system measurement units, selected sensors and stored configuration intact. Choose a number format in your profile if you want a specific decimal separator. See [contributing translations](CONTRIBUTING.md) to add a language.

## Weather editor and source rules

**View all sources** includes hidden entries for the selected group and page. Forecast inspection shows the selected day before TODAY’s corrections.

- NOW reads the weather entity state for its sky, independently of attributes. It checks actual measurements including `temperature`, `apparent_temperature`, `cloud_coverage`, `dew_point`, `humidity`, `pressure`, `uv_index`, `visibility`, `wind_bearing`, `wind_gust_speed` and `wind_speed`. A sensor-only field remains available for configuration if the weather entity lacks it.
- **Observed high and low require daily sensors.** The card never substitutes a forecast, current temperature or weather entity attribute. A station's daily rain total can come from a sensor or an actual dated `rain_today` attribute. Forecast precipitation never supplies a measured total.
- The fallback checkbox appears only with an override and a corresponding weather entity value. For NOW set `now_fallback: {temperature: false}` to prevent weather entity substitution for temperature. A valid but old value can still show its stale marker. Sensor-only values become blank if unavailable.
- Under Forecasts, choose a day before setting an override. Day 0 means today, day 1 means tomorrow, and so on. Use sensors that advance with the forecast. An override replaces just one field of an existing dated forecast. Forecast visibility, labels and fallback policy apply across all days. The icon and condition share the `condition` source.
- Additional scalar attributes appear when supplied. Set labels with `now_labels` or `forecast_labels`. Map weather entity extras under `attribute_sensors` by their `attr:` key. Use **Add a custom sensor** on NOW for an unrelated station value. Omit its name to inherit the friendly name.
- **Weather → Forecast Entities → Primary entities → Precipitation chance** controls forecast percentages. `precipitation_mode` defaults to `smart` even when omitted. Smart shows 10% and above, plus smaller positive values for hail, lightning, thunderstorms with rain, pouring, rain, snow or mixed rain and snow. Zero and missing values stay hidden. `always` includes reported zeros. `off` suppresses forecast chance throughout. The same filter applies to Footer entities. The separate checkboxes control where a value is offered. NOW rain totals and forecast amounts are independent.
- **Themes → Temperature Range Graphic** shows the bar below temperatures. Set `range_position` to `body` or `off`. Legacy `divider` moves below temperatures. Legacy `wind` is ignored.
- Under **Weather**, choose the NOW or Forecast section and open Primary Entities to show or hide observation time or dates. Icon size ranges from 17 to 54 px, subject to space on narrow tiles.

## Temperature Accents

Open **Themes → Borders & corners → Border by temperature**. Classic cards can still use `preset: temperature`. Keep the color cue on the outline and the temperature bar. The numbers and backgrounds retain the preset or theme styling.

NOW uses the current temperature. Forecasts compare the **unrounded** high and low after applying any TODAY corrections. The value farther from 65°F wins, with the high winning exact ties. A single available extreme can still color the outline. A missing temperature has no temperature accent. For example, 90° and 25° produces a cold outline because the low is 40° below 65°, while the high is only 25° above it.

Temperature bars and outlines share a customizable scale. A bar requires both endpoints, including daily station observations on NOW. Hide the labels if you like. All visible days share a scale, and a dot shows the current value on NOW. Setting `range_position: off` keeps just the outline on Temperature Accents. The wind divider keeps its own styling.

Units follow Home Assistant. Band limits below are inclusive upper bounds in Fahrenheit. Equivalent temperatures keep the same colors in Celsius.

| Up to | Band | Accent |
| ---: | --- | --- |
| -25°F | Extreme cold | `#FFB8EE` |
| -18°F | Severe cold | `#D69BFF` |
| 0°F | Very cold | `#998AFF` |
| 20°F | Frigid | `#548FFF` |
| 32°F | Cold | `#40C5FF` |
| 45°F | Chilly | `#96F1FF` |
| 60°F | Cool | `#45D3BA` |
| 72°F | Mild | `#96DB72` |
| 82°F | Warm | `#FFDA59` |
| 92°F | Hot | `#FF983D` |
| 105°F | Very hot | `#FF534C` |
| Above 105°F | Extreme heat | `#F73891` |

The palette adapts the progression in the [proposed 2018 NWS temperature curve documented by Herbie](https://herbie.readthedocs.io/en/2026.9.0/_modules/herbie/paint.html#NWSTemperature) to small tiles. The bands are custom display categories and carry no official warning meaning.

## Appearance

### Weather icons

| Option | Choices |
| --- | --- |
| `icon_style` | `dimensional` for layered SVG artwork, `classic` for Home Assistant icons. Newly added cards from the picker request Dimensional. An omitted key preserves Classic on existing cards and manual YAML. |
| `icon_motion` | `static`, `subtle` (default) or `dynamic`. All three use the same shading. A device’s reduced-motion preference keeps icons still. Motion pauses when the card or page is out of view. |
| `icon_contrast` | `auto` (default) considers NOW and forecasts independently. Choose `light` for a light background or `dark` for a dark background if wallpaper or a custom theme interferes. |

The Dimensional set covers all 15 standard conditions. Exceptional uses a warning triangle. Unknown has a question mark in a solid ring and unavailable has a broken ring. A station without a sky source leaves the icon space free. Classic supports custom single-color icons. Presets preserve style, motion and contrast choices. A full appearance reset restores Classic.


### Classic palettes for existing cards

**Follow Home Assistant theme** (`follow_theme`) defaults to false. When enabled, dashboard colors take priority over preset colors. Turn it off to recover the preset palette. **No background** uses dashboard text and accent colors on the underlying surface.

| `preset` | Best for |
| --- | --- |
| `signature` | Astrantero blues and white type. Default. |
| `minimal` | Flat, soft backgrounds and lighter type. |
| `daylight` | A bright NOW tile beside navy forecasts. |
| `gold` | Navy tiles with gold icons and trim. |
| `contrast` | A white NOW tile and black forecast tiles. |
| `clear` | A transparent layout with icons and values. |
| `temperature` | Temperature-colored outline and daily range bar. |
| `range` | Daily low-to-high bars on a shared scale. The dot marks the current temperature when the measured range is present. |
| `station` | Compact navy styling for a station dashboard. |

Selecting a preset replaces style overrides and keeps sources, navigation and layout. Use Undo to recover your previous selection and styling. Explicit YAML element lists take priority.

### Fine tuning for classic cards

| Controls | Settings |
| --- | --- |
| Sizing | `height_mode` defaults to `auto`. For `manual` in Sections, save and reopen the dashboard Layout tab. `tile_size` supports `compact` (96 px), `standard` (120 px), `large` (152 px), `extra_large` (184 px) or `custom` with `tile_height` (80–320 px). Additional detail rows increase the space required. |
| Wrapping | `minimum_card_width` and `maximum_card_width` default to 84 and 140 px. `column_gap` and `row_gap` default to 8 px. Raise the minimum for long values. The card uses the fewest rows that fit, with shorter rows first. |
| Backgrounds | `now_color` and `forecast_color` accept RGB arrays such as `[7, 26, 64]`. Adjust `gradient_strength`, `gradient_direction`, `gradient_angle` and `background_opacity`. Zero gradient strength gives a solid color. |
| Text and icons | `text_mode` accepts `auto`, `contrast` or `custom`. In custom mode, turn off `link_colors` for separate palettes. Icon color overrides apply to Classic. Combine `now_` or `forecast_` with `primary_color`, `secondary_color`, `precip_color`, `icon_color` and `wind_color`. Check translucent colors on the actual dashboard. |
| Sizes and weights | `heading_size`, `stamp_size`, `temperature_size`, `secondary_size`, `precip_size`, `wind_size`, `icon_size` and `icon_gap`. Use `heading_weight`, `temperature_weight` and `support_weight` for emphasis. The layout scales text to fit. |
| Edges | `corner_radius`, `border_width`, `border_color` and `shadow_strength`. |
| Footer | Set `footer_mode` to `custom` for `now_footer_color` and `forecast_footer_color`. Adjust `divider_width` and `divider_opacity`. |

## Behavior

- Assign local dashboard paths to `now_path`, `today_path` and `forecast_path`. For example, use `/dashboard-home/weather`. Empty paths disable navigation.
- `now_stale_minutes` defaults to 60 with a maximum of 180. `forecast_stale_minutes` defaults to 360 with a maximum of 1440. The editor shows forecast ages in hours. Zero disables a limit.
- STALE replaces the time or date at its normal size. Forecasts use issue or generation time, then the sensor update time or, for an undated live feed, the time this card first received or last saw changed forecast data. Identical updates do not reset that timer. Reloading starts a new session for undated feeds. NOW uses visible observations. A missing observation timestamp cannot establish age.

## Troubleshooting

- **Forecast missing** Check that your weather entity supports daily, twice-daily or hourly forecasts, the selected days include data and at least one forecast value is enabled.
- **Unexpected temperature** Open Weather → Entities → View all sources, check sensor freshness and units, then check Daily observations for TODAY’s corrections.
- **Old editor** Reload the dashboard and check for duplicate production resources. In the browser console, `customElements.get("weather-tiles-card")?.version` should return `0.4.1`.
