# Creating daily weather forecast sensors

**v0.5.1 can make daily tiles directly from daily, twice-daily or hourly forecasts.** Select the weather entity in General and stop there if the card is your only goal. These optional templates make reusable entities for automations and other dashboards. [How the card chooses a forecast](forecast-sources.md) A separate forecast sensor is optional, but useful when you need to combine, customize or aggregate forecast data. These examples use Home Assistant's built-in Template integration; no external Jinja macros are needed.

Hourly conversion needs 18 distinct hours with temperatures per local day. Twice-daily conversion needs both daytime and nighttime temperatures. The templates omit incomplete dates.

## 1. Choose a forecast source

| Your existing weather entity supports | Recommended approach |
| --- | --- |
| Daily forecasts | Use the weather entity directly, or create the sensor in Example A. |
| Hourly forecasts but no daily forecasts (for example, the National Weather Service integration) | Select the entity directly. Example B optionally creates a reusable daily sensor. |
| Twice-daily (day/night) forecasts | Select the entity directly. Example D adds a choice of night assignment for a reusable sensor. |
| Local observations only | Obtain a forecast from a separate weather integration and optionally combine both sources using Example C. |

In **Developer tools → Actions**, switch to YAML mode and test your existing weather entity (replace the example entity ID):

```yaml
action: weather.get_forecasts
target:
  entity_id: weather.example_forecast
data:
  type: daily
```

Select **Perform action**. If the response contains a populated `forecast` list, use Example A. If daily forecasts are unsupported, try the same action with `type: hourly` and use Example B if it succeeds. If the source provides day/night forecasts, test `type: twice_daily` and use Example D. The NWS integration supports both hourly and twice-daily forecasts. A weather station that only measures current conditions cannot generate reliable forecasts by itself.

## 2. Example A — Retrieve an existing daily forecast

The sensor stores a list of forecast days in its `daily` attribute. It refreshes when Home Assistant starts, hourly, and when the source recovers from an unknown or unavailable state. It preserves the last successful list and its retrieval time if a subsequent request fails or returns an empty list. The number of forecast days and the available elements depend on the provider.

**Copy and paste:** replace all three occurrences of `weather.example_forecast` with your existing weather entity. The file is also available as `examples/daily-forecast-sensor.yaml`.

```yaml
# Weather Tiles Card — daily forecast sensor
# Change weather.example_forecast to your existing forecast weather entity.
# Install only one of the native daily, hourly, or twice-daily examples.

template:
  - triggers:
      - trigger: homeassistant
        event: start
      - trigger: time_pattern
        hours: "/1"
      - trigger: state
        entity_id: weather.example_forecast
        from: "unavailable"
      - trigger: state
        entity_id: weather.example_forecast
        from: "unknown"
    actions:
      - variables:
          source: weather.example_forecast
          response: {}
      - action: weather.get_forecasts
        target:
          entity_id: "{{ source }}"
        data:
          type: daily
        response_variable: response
        continue_on_error: true
      - variables:
          forecast: >-
            {{ response.get(source, {}).get('forecast', [])
               if response is mapping else [] }}
          fetched_at: "{{ now().isoformat() }}"
      - variables:
          daily: >-
            {{ forecast if forecast is sequence and forecast is not string
               and forecast is not mapping else [] }}
    sensor:
      - name: "Daily Weather Forecast"
        default_entity_id: sensor.daily_weather_forecast
        unique_id: daily_weather_forecast
        device_class: timestamp
        state: >-
          {{ fetched_at if daily | count > 0 else this.attributes.get('issued_at') }}
        attributes:
          daily: >-
            {{ daily if daily | count > 0
               else this.attributes.get('daily', []) }}
          issued_at: >-
            {{ fetched_at if daily | count > 0
               else this.attributes.get('issued_at') }}
          source_entity: "{{ source }}"
          source_available: "{{ daily | count > 0 }}"
          temperature_unit: >-
            {{ state_attr(source, 'temperature_unit') if daily | count > 0
               else this.attributes.get('temperature_unit') }}
          wind_speed_unit: >-
            {{ state_attr(source, 'wind_speed_unit') if daily | count > 0
               else this.attributes.get('wind_speed_unit') }}
          precipitation_unit: >-
            {{ state_attr(source, 'precipitation_unit') if daily | count > 0
               else this.attributes.get('precipitation_unit') }}
          pressure_unit: >-
            {{ state_attr(source, 'pressure_unit') if daily | count > 0
               else this.attributes.get('pressure_unit') }}
```

The entity created is normally `sensor.daily_weather_forecast`. Its state is the last successful retrieval timestamp, not a temperature or a provider-issued forecast time. The `issued_at` attribute uses the same retrieval timestamp for compatibility with Weather Tiles Card. `source_available` indicates whether the latest retrieval produced a nonempty list; it is not a guarantee that every forecast value is present. A successful retrieval can still contain an older forecast cached by the provider.

## 3. Example B — Generate a daily forecast from hourly data

Use this **instead of Example A** when your weather entity provides hourly rather than daily forecasts. This approach follows the calendar-day aggregation concept of the author's original NWS-based configuration, but uses simpler, documented aggregation rules and does not require any custom macros or NWS-specific actions.

Replace all three occurrences of `weather.example_forecast`. Examples A, B, and D create the same sensor ID; install only one. The file is also available as `examples/daily-forecast-from-hourly.yaml`.

```yaml
# Weather Tiles Card — daily forecast sensor from hourly forecasts
# Change weather.example_forecast to your existing forecast weather entity.
# Install only one of the native daily, hourly, or twice-daily examples.

template:
  - triggers:
      - trigger: homeassistant
        event: start
      - trigger: time_pattern
        hours: "/1"
      - trigger: state
        entity_id: weather.example_forecast
        from: "unavailable"
      - trigger: state
        entity_id: weather.example_forecast
        from: "unknown"
    actions:
      - variables:
          source: weather.example_forecast
          response: {}
      - action: weather.get_forecasts
        target:
          entity_id: "{{ source }}"
        data:
          type: hourly
        response_variable: response
        continue_on_error: true
      - variables:
          forecast: >-
            {{ response.get(source, {}).get('forecast', [])
               if response is mapping else [] }}
          fetched_at: "{{ now().isoformat() }}"
      - variables:
          daily: >-
            {% set groups = namespace(days={}) %}
            {% set items = forecast if forecast is sequence and forecast is not string
               and forecast is not mapping else [] %}
            {% for h in items if h is mapping %}
              {% set dt = as_datetime(h.get('datetime'), none) %}
              {% if dt is not none %}
                {% set local = as_local(dt) %}
                {% set day = local.date().isoformat() %}
                {% if local.date() >= now().date() %}
                  {% set groups.days = dict(groups.days, **{
                    day: groups.days.get(day, []) + [h]}) %}
                {% endif %}
              {% endif %}
            {% endfor %}

            {% set result = namespace(rows=[]) %}
            {% for day, hours in groups.days | dictsort %}
              {% set midnight = today_at('00:00') +
                 timedelta(days=(as_datetime(day).date() - now().date()).days) %}
              {% set row = dict(datetime=midnight.isoformat()) %}
              {% set temps = hours | map(attribute='temperature') | select('number') | list %}
              {% set pops = hours | map(attribute='precipitation_probability') | select('number') | list %}
              {% set winds = hours | map(attribute='wind_speed') | select('number') | list %}
              {% set gusts = hours | map(attribute='wind_gust_speed') | select('number') | list %}
              {% if temps %}
                {% set row = dict(row, temperature=temps | max, templow=temps | min) %}
              {% endif %}
              {% if pops %}
                {% set row = dict(row, precipitation_probability=pops | max) %}
              {% endif %}
              {% if winds %}
                {% set row = dict(row, wind_speed=((winds | sum) / (winds | count)) | round(1)) %}
              {% endif %}
              {% if gusts %}
                {% set row = dict(row, wind_gust_speed=gusts | max) %}
              {% endif %}

              {# Direction from the strongest sustained wind with a direction. #}
              {% set wind = namespace(speed=-1, bearing=none) %}
              {# Prefer significant weather, otherwise the most common daytime condition. #}
              {% set sky = namespace(all=[], daytime=[]) %}
              {% set valid = ['exceptional','hail','lightning-rainy','lightning',
                'snowy-rainy','snowy','pouring','rainy','fog','windy-variant',
                'windy','partlycloudy','cloudy','sunny','clear-night'] %}
              {% for h in hours %}
                {% set speed = h.get('wind_speed') %}
                {% set bearing = h.get('wind_bearing') %}
                {% if speed is number and speed > wind.speed and bearing is not none %}
                  {% set wind.speed = speed %}
                  {% set wind.bearing = bearing %}
                {% endif %}
                {% set c = h.get('condition') %}
                {% if c in valid %}
                  {% set sky.all = sky.all + [c] %}
                  {% set dt = as_local(as_datetime(h.datetime)) %}
                  {% if 6 <= dt.hour < 18 %}
                    {% set sky.daytime = sky.daytime + [c] %}
                  {% endif %}
                {% endif %}
              {% endfor %}
              {% if wind.bearing is not none %}
                {% set row = dict(row, wind_bearing=wind.bearing) %}
              {% endif %}
              {% set pick = namespace(condition=none, count=0) %}
              {% for c in valid[:11] if c in sky.all %}
                {% if pick.condition is none %}
                  {% set pick.condition = c %}
                {% endif %}
              {% endfor %}
              {% if pick.condition is none %}
                {% set basis = sky.daytime if sky.daytime else sky.all %}
                {% for c in valid %}
                  {% set n = basis | select('equalto', c) | list | count %}
                  {% if n > pick.count %}
                    {% set pick.condition = c %}
                    {% set pick.count = n %}
                  {% endif %}
                {% endfor %}
              {% endif %}
              {% if pick.condition is not none %}
                {% set row = dict(row, condition=pick.condition) %}
              {% endif %}
              {% set valid_hours = namespace(ids=[]) %}
              {% for item in hours if item.get('temperature') is number %}
                {% set slot = (as_timestamp(item.datetime) / 3600) | int %}
                {% if slot not in valid_hours.ids %}
                  {% set valid_hours.ids = valid_hours.ids + [slot] %}
                {% endif %}
              {% endfor %}
              {% if valid_hours.ids | count >= 18 %}
                {% set result.rows = result.rows + [row] %}
              {% endif %}
            {% endfor %}
            {{ result.rows }}
    sensor:
      - name: "Daily Weather Forecast"
        default_entity_id: sensor.daily_weather_forecast
        unique_id: daily_weather_forecast
        device_class: timestamp
        state: >-
          {{ fetched_at if daily | count > 0 else this.attributes.get('issued_at') }}
        attributes:
          daily: >-
            {{ daily if daily | count > 0
               else this.attributes.get('daily', []) }}
          issued_at: >-
            {{ fetched_at if daily | count > 0
               else this.attributes.get('issued_at') }}
          source_entity: "{{ source }}"
          source_available: "{{ daily | count > 0 }}"
          temperature_unit: >-
            {{ state_attr(source, 'temperature_unit') if daily | count > 0
               else this.attributes.get('temperature_unit') }}
          wind_speed_unit: >-
            {{ state_attr(source, 'wind_speed_unit') if daily | count > 0
               else this.attributes.get('wind_speed_unit') }}
          precipitation_unit: >-
            {{ state_attr(source, 'precipitation_unit') if daily | count > 0
               else this.attributes.get('precipitation_unit') }}
          pressure_unit: >-
            {{ state_attr(source, 'pressure_unit') if daily | count > 0
               else this.attributes.get('pressure_unit') }}
```

### How hourly data is summarized

| Forecast element | Calculation |
| --- | --- |
| High temperature | Maximum of available hourly temperatures |
| Low temperature | Minimum of available hourly temperatures |
| Precipitation chance | Highest available hourly probability |
| Wind speed | Arithmetic mean of available hourly sustained wind speeds |
| Wind gust | Maximum available hourly gust; omitted if gust data is missing |
| Wind direction | Direction from the strongest hourly sustained wind having a direction |
| Weather condition | Highest-priority significant condition, otherwise most common daytime (06:00–18:00 local time, end exclusive) condition; all hours used if daytime conditions are absent |
| Date | Local calendar date, represented by local midnight with an offset |

Missing fields are omitted rather than filled with zeros. The sample intentionally does not sum precipitation amounts, because accumulation intervals and meanings vary by provider. It also does not synthesize humidity, dew point, pressure or other fields from hourly data. The native daily example retains all values supplied by the provider.

**Limitations:** The resulting forecast is a calculated summary, not a provider-issued daily forecast. Today's hourly forecast often starts at the current time, so highs and lows represent the remaining forecast hours rather than the entire day. The final day may also be incomplete. A maximum hourly precipitation probability is not a statistically equivalent full-day probability. The mean wind speed and selected direction are separate summaries, not a vector average. Significant weather prioritization is a display heuristic, not an official warning. Use the provider's daily forecast when one is available. Weather Tiles Card can optionally adjust today's displayed high and low with actual observed extremes when those sensors are configured.

## 4. Configure Weather Tiles Card

In **Weather → Forecast Entities**, select `sensor.daily_weather_forecast` as the **Forecast sensor**. A native daily list takes priority, followed by hourly and then twice daily. Within each format the sensor wins, then the forecast weather entity, then the main weather entity. A template that publishes a calculated `daily` list counts as daily. For automatic conversion leave the sensor blank and choose your weather entity instead.

Equivalent card YAML (merge into your existing card configuration):

```yaml
entity: weather.example_forecast
forecast_weather_entity: weather.example_forecast
forecast_entity: sensor.daily_weather_forecast
```

The primary weather entity can instead be a different weather entity that supplies local observations. Configure individual station sensors in the card's current-condition settings if desired. If a provider uses `00:00:00+00:00` to label a calendar date rather than a real instant, the card's **Use the date of midnight UTC forecasts without conversion** option (`utc_midnight_is_date: true`) can prevent an off-by-one-day display. Leave this off for actual timestamps, including the local-midnight output of Examples B and D.

### Expected sensor format

In **Developer tools → States**, select `sensor.daily_weather_forecast`. An illustrative attribute list might look like this (dates and numbers are examples, not live weather):

```yaml
daily:
  - datetime: "2027-01-10T00:00:00-07:00"
    condition: partlycloudy
    temperature: 55
    templow: 34
    precipitation_probability: 20
    wind_speed: 9
    wind_gust_speed: 18
    wind_bearing: 270
  - datetime: "2027-01-11T00:00:00-07:00"
    condition: rainy
    temperature: 49
    templow: 31
    precipitation_probability: 70
    wind_speed: 12
    wind_bearing: 315
temperature_unit: "°F"
wind_speed_unit: "mph"
precipitation_unit: "in"
```

`temperature` is the forecast high when `templow` is present. Probability is expressed as 0–100 percent; direction is a bearing in degrees or a cardinal direction. Optional forecast elements may be absent. Units are copied from the weather entity on each successful retrieval.

## 5. Example C — Add forecast data to a custom weather entity

A personal weather station provides observations; a forecast integration provides predictions. A template weather entity can combine them without modifying either source integration. It exposes the forecast through `weather.get_forecasts`, allowing standard Home Assistant weather cards and other consumers to request daily forecasts.

Install Example A, B, or D first. Add the following optional template weather entity alongside it. Replace the example weather, temperature, and humidity entities. If you already have your own template weather entity, incorporate the `forecast_daily` template into that existing definition rather than creating another one. This example is also available as `examples/weather-entity-with-forecast.yaml`.

```yaml
# Optional: combine local observations with the forecast sensor.
# Install ONE of the daily forecast sensor examples first.
# Replace the example source entities and match all units to the data.

template:
  - weather:
      - name: "Local Weather"
        default_entity_id: weather.local_weather
        unique_id: local_weather_with_forecast

        # Local observations; condition may come from the forecast provider.
        condition: "{{ states('weather.example_forecast') }}"
        temperature: "{{ states('sensor.outdoor_temperature') | float(none) }}"
        humidity: "{{ states('sensor.outdoor_humidity') | float(none) }}"
        temperature_unit: "°F"
        wind_speed_unit: "mph"
        precipitation_unit: "in"
        pressure_unit: "hPa"

        # Publish the forecast list through the native weather entity API.
        forecast_daily: >-
          {% set days = state_attr('sensor.daily_weather_forecast', 'daily') or [] %}
          {% set allowed = ['datetime', 'condition', 'temperature', 'templow',
            'apparent_temperature', 'dew_point', 'humidity', 'cloud_coverage',
            'precipitation', 'precipitation_probability', 'pressure', 'uv_index',
            'wind_bearing', 'wind_speed', 'wind_gust_speed'] %}
          {# Set true only if your provider uses UTC midnight as a calendar-date label. #}
          {% set utc_midnight_is_date = false %}
          {% set result = namespace(rows=[]) %}
          {% for day in days if day is mapping %}
            {% set dt = as_datetime(day.get('datetime'), none) %}
            {% if dt is not none %}
              {% set utc_label = utc_midnight_is_date and dt.utcoffset() == timedelta(0)
                 and dt.hour == 0 and dt.minute == 0 and dt.second == 0 %}
              {% set day_date = dt.date() if utc_label else as_local(dt).date() %}
              {% if day_date >= now().date() %}
              {% set row = namespace(data={}) %}
              {% for key in allowed if key in day and day[key] is not none %}
                {% set row.data = dict(row.data, **{key: day[key]}) %}
              {% endfor %}
              {% set midnight = today_at('00:00') + timedelta(days=(day_date - now().date()).days) %}
              {% set result.rows = result.rows + [dict(row.data, datetime=midnight.isoformat())] %}
              {% endif %}
            {% endif %}
          {% endfor %}
          {{ result.rows }}
```

### Match the units

The weather entity's temperature, precipitation, wind and pressure unit declarations must match the numbers it receives, including the forecast sensor's corresponding unit attributes. Example C uses Fahrenheit, mph, inches and hPa only as an example. For Celsius, change the declaration to `°C` **and** ensure your station temperature and forecast temperatures are in Celsius. For metric rain and wind, use `mm` and the actual source wind unit (such as `km/h` or `m/s`). Changing a label is not a conversion. If station and forecast temperatures differ, convert one before combining. If the provider uses midnight UTC purely as a calendar label, set `utc_midnight_is_date` inside Example C to `true`; otherwise leave it `false`. The weather entity filters past dates and returns local-midnight timestamps and standard forecast fields. Provider-specific extra keys and null values are omitted. This wrapper does not invent missing current conditions or forecast fields. It only exposes daily forecasts; hourly and twice-daily forecasts would require separate data and templates.

The new entity is normally `weather.local_weather`. Do not use it as the source of Example A, B, or D, because that would create a circular dependency. Keep the source pointed to the original forecast provider.

Test the new weather entity in Developer tools → Actions:

```yaml
action: weather.get_forecasts
target:
  entity_id: weather.local_weather
data:
  type: daily
```

You can then use it directly in Weather Tiles Card or in the built-in weather forecast card:

```yaml
type: weather-forecast
entity: weather.local_weather
forecast_type: daily
show_current: true
show_forecast: true
```

## 6. Example D — Generate daily forecasts from twice-daily data

Use this **instead of Example A or B** when your weather provider offers day/night forecasts. This is particularly useful for the NWS integration. The `weather.get_forecasts` action returns a list with `datetime`, `is_daytime` and `temperature` for each period (plus other fields when available). The sample creates the same `sensor.daily_weather_forecast` entity as the other examples.

### Test your source

In **Developer tools → Actions**, use YAML mode and run:

```yaml
action: weather.get_forecasts
target:
  entity_id: weather.example_forecast
data:
  type: twice_daily
```

Replace the example entity ID. Look for a forecast list with `is_daytime: true` or `false` and timezone-aware timestamps. The sample interprets the timestamps as actual period start times in the Home Assistant local timezone.

### Choose how overnight lows are assigned

| Period | Forecast temperature | `is_daytime` |
| --- | ---: | --- |
| Monday 6 PM | 28°F | false |
| Tuesday 6 AM | 52°F | true |
| Tuesday 6 PM | 34°F | false |

- `night_assignment: morning` (default): Tuesday high 52°F, low 28°F. Night periods beginning at noon or later are assigned to the next local date; night periods beginning before noon are assigned to the same date.
- `night_assignment: tonight`: Tuesday high 52°F, low 34°F. Night periods beginning before noon are assigned to the previous local date; night periods beginning at noon or later stay on their start date.

These conventions assume ordinary day/night periods that straddle or start near midnight; inspect your provider's timestamps if they use unusual period labels. Morning mode approximates the calendar-day high/low convention, but neither mode computes exact midnight-to-midnight extremes because a night period can span two dates. Use hourly forecasts when strict calendar-day grouping is preferred. The conversion does not infer a missing daytime high from a nighttime low (or vice versa). At the beginning or end of the forecast horizon, or when a provider drops an elapsed period, only one extreme may be available. Dates missing either half are omitted. Weather Tiles Card can adjust TODAY's high and low using observed values when available.

### Copy-and-paste YAML

Replace all three occurrences of `weather.example_forecast`. Choose `morning` or `tonight` in the `night_assignment` variable. The file is also available as `examples/daily-forecast-from-twice-daily.yaml`.

```yaml
# Weather Tiles Card — daily forecast sensor from twice-daily forecasts
# Install this OR the native daily OR the hourly example, not all three.
# Replace all three occurrences of weather.example_forecast.

template:
  - triggers:
      - trigger: homeassistant
        event: start
      - trigger: time_pattern
        hours: "/1"
      - trigger: state
        entity_id: weather.example_forecast
        from: "unavailable"
      - trigger: state
        entity_id: weather.example_forecast
        from: "unknown"
    actions:
      - variables:
          source: weather.example_forecast
          # morning: assign evening-starting nights to the next calendar date.
          # tonight: assign midnight/early-morning nights to the previous date.
          night_assignment: morning
          response: {}
      - action: weather.get_forecasts
        target:
          entity_id: "{{ source }}"
        data:
          type: twice_daily
        response_variable: response
        continue_on_error: true
      - variables:
          forecast: >-
            {{ response.get(source, {}).get('forecast', [])
               if response is mapping else [] }}
          fetched_at: "{{ now().isoformat() }}"
      - variables:
          daily: >-
            {% set groups = namespace(days={}) %}
            {% set items = forecast if forecast is sequence and forecast is not string
               and forecast is not mapping else [] %}
            {% for period in items if period is mapping %}
              {% set dt = as_datetime(period.get('datetime'), none) %}
              {% set daytime = period.get('is_daytime') %}
              {% if dt is not none and daytime is boolean %}
                {% set local = as_local(dt) %}
                {% set date = local.date() %}
                {% if not daytime %}
                  {% if night_assignment == 'morning' and local.hour >= 12 %}
                    {% set date = date + timedelta(days=1) %}
                  {% elif night_assignment == 'tonight' and local.hour < 12 %}
                    {% set date = date - timedelta(days=1) %}
                  {% endif %}
                {% endif %}
                {% if date >= now().date() %}
                  {% set day = date.isoformat() %}
                  {% set groups.days = dict(groups.days, **{
                    day: groups.days.get(day, []) + [period]}) %}
                {% endif %}
              {% endif %}
            {% endfor %}

            {% set result = namespace(rows=[]) %}
            {% set valid = ['exceptional','hail','lightning-rainy','lightning',
              'snowy-rainy','snowy','pouring','rainy','fog','windy-variant',
              'windy','partlycloudy','cloudy','sunny','clear-night'] %}
            {% for day, periods in groups.days | dictsort %}
              {% set midnight = today_at('00:00') +
                 timedelta(days=(as_datetime(day).date() - now().date()).days) %}
              {% set row = dict(datetime=midnight.isoformat()) %}
              {% set daytime = periods | selectattr('is_daytime', 'equalto', true) | list %}
              {% set nighttime = periods | selectattr('is_daytime', 'equalto', false) | list %}
              {% set highs = daytime | map(attribute='temperature') | select('number') | list %}
              {% set lows = nighttime | map(attribute='temperature') | select('number') | list %}
              {% if highs %}
                {% set row = dict(row, temperature=highs | max) %}
              {% endif %}
              {% if lows %}
                {% set row = dict(row, templow=lows | min) %}
              {% endif %}

              {% set pops = periods | map(attribute='precipitation_probability') | select('number') | list %}
              {% set winds = periods | map(attribute='wind_speed') | select('number') | list %}
              {% set gusts = periods | map(attribute='wind_gust_speed') | select('number') | list %}
              {% if pops %}
                {% set row = dict(row, precipitation_probability=pops | max) %}
              {% endif %}
              {% if winds %}
                {% set row = dict(row, wind_speed=((winds | sum) / (winds | count)) | round(1)) %}
              {% endif %}
              {% if gusts %}
                {% set row = dict(row, wind_gust_speed=gusts | max) %}
              {% endif %}

              {# Direction from the strongest sustained wind with a direction. #}
              {% set wind = namespace(speed=-1, bearing=none) %}
              {% for p in periods %}
                {% set speed = p.get('wind_speed') %}
                {% set bearing = p.get('wind_bearing') %}
                {% if speed is number and speed > wind.speed and bearing is not none %}
                  {% set wind.speed = speed %}
                  {% set wind.bearing = bearing %}
                {% endif %}
              {% endfor %}
              {% if wind.bearing is not none %}
                {% set row = dict(row, wind_bearing=wind.bearing) %}
              {% endif %}

              {# Significant weather first; otherwise prefer daytime conditions. #}
              {% set all_conditions = periods | map(attribute='condition') | list %}
              {% set day_conditions = daytime | map(attribute='condition') | list %}
              {% set pick = namespace(condition=none) %}
              {% for c in valid[:11] if c in all_conditions %}
                {% if pick.condition is none %}
                  {% set pick.condition = c %}
                {% endif %}
              {% endfor %}
              {% if pick.condition is none %}
                {% for c in day_conditions if c in valid %}
                  {% if pick.condition is none %}
                    {% set pick.condition = c %}
                  {% endif %}
                {% endfor %}
              {% endif %}
              {% if pick.condition is none %}
                {% for c in all_conditions if c in valid %}
                  {% if pick.condition is none %}
                    {% set pick.condition = c %}
                  {% endif %}
                {% endfor %}
              {% endif %}
              {% if pick.condition is not none %}
                {% set row = dict(row, condition=pick.condition) %}
              {% endif %}
              {% if highs and lows %}
                {% set result.rows = result.rows + [row] %}
              {% endif %}
            {% endfor %}
            {{ result.rows }}
    sensor:
      - name: "Daily Weather Forecast"
        default_entity_id: sensor.daily_weather_forecast
        unique_id: daily_weather_forecast
        device_class: timestamp
        state: >-
          {{ fetched_at if daily | count > 0 else this.attributes.get('issued_at') }}
        attributes:
          daily: >-
            {{ daily if daily | count > 0
               else this.attributes.get('daily', []) }}
          twice_daily: >-
            {{ forecast if daily | count > 0
               else this.attributes.get('twice_daily', []) }}
          issued_at: >-
            {{ fetched_at if daily | count > 0
               else this.attributes.get('issued_at') }}
          source_entity: "{{ source }}"
          source_available: "{{ daily | count > 0 }}"
          night_assignment: "{{ night_assignment }}"
          temperature_unit: >-
            {{ state_attr(source, 'temperature_unit') if daily | count > 0
               else this.attributes.get('temperature_unit') }}
          wind_speed_unit: >-
            {{ state_attr(source, 'wind_speed_unit') if daily | count > 0
               else this.attributes.get('wind_speed_unit') }}
          precipitation_unit: >-
            {{ state_attr(source, 'precipitation_unit') if daily | count > 0
               else this.attributes.get('precipitation_unit') }}
          pressure_unit: >-
            {{ state_attr(source, 'pressure_unit') if daily | count > 0
               else this.attributes.get('pressure_unit') }}
```

### How the forecast periods are summarized

| Field | Method |
| --- | --- |
| High (`temperature`) | Maximum temperature of available daytime periods. |
| Low (`templow`) | Minimum temperature of available nighttime periods, according to the selected convention. |
| Condition | Significant weather first, otherwise the daytime condition; falls back to nighttime condition if needed. |
| Precipitation probability | Maximum probability across assigned periods, not a calculated full-day probability. |
| Wind speed | Arithmetic average of available period speeds; not a time-weighted mean. |
| Wind gust | Maximum reported gust. |
| Wind bearing | Direction of the strongest reported sustained wind with a direction. |
| Date (`datetime`) | Local midnight of the assigned date. |

Missing fields are omitted rather than filled with zero. No daily precipitation amount is inferred. The last successful forecast and units are retained when retrieval fails or produces no usable dates. The `issued_at` timestamp represents retrieval time, not the provider's issue time. As with the other examples, check the units in Developer tools → States.

### Configure Weather Tiles Card

Select `sensor.daily_weather_forecast` as the **Forecast sensor** in the forecast entity settings, or add the following to the card configuration:

```yaml
forecast_entity: sensor.daily_weather_forecast
```

The original day/night list is also available in the sensor's `twice_daily` attribute. If using Example C to create a template weather entity, you may expose that list in addition to the generated daily forecast:

```yaml
forecast_twice_daily: >-
  {{ state_attr('sensor.daily_weather_forecast', 'twice_daily') or [] }}
```

Add this property beside `forecast_daily` in the existing template weather definition. Ensure the custom weather entity's unit declarations match the source. Do not use the custom weather entity as the source of this sensor. If a source outage occurs, the original list is cached and may contain past periods; the daily wrapper in Example C filters old daily rows, not this optional raw day/night list.

## 7. Installation and troubleshooting

1. Back up `configuration.yaml`.
2. Choose Example A, B, or D. Optionally add Example C.
3. Replace the example entity IDs and check your units.
4. If a top-level `template:` key already exists, append the list entries (starting with `- triggers:` or `- weather:`) beneath it. Do not add duplicate top-level keys. For `template: !include ...`, add the list entries to the included file.
5. Open Developer tools → YAML and check the configuration; restart Home Assistant if valid.
6. In Developer tools → States, inspect `sensor.daily_weather_forecast`. Check that `daily` is a list, the timestamps and units are correct, and `source_available` is true. If the name is different because an entity ID was already in use, select the actual entity ID in the card and update Example C accordingly.
7. If using Example C, test `weather.get_forecasts` with the new weather entity as shown above.

If the list is empty, test the underlying provider action and verify the forecast type. If the last successful retrieval is old, inspect the source integration and Home Assistant logs. The cached list is retained during failures, but old forecast dates do not become new forecasts; check the retrieval timestamp and configure an appropriate stale-data age limit in the card if desired. After initial installation, no forecast will be available until a successful retrieval. The examples do not bypass the source provider's update interval, forecast horizon, or API restrictions.

## References

- [Home Assistant Template integration](https://www.home-assistant.io/integrations/template/)
- [Home Assistant weather.get_forecasts action](https://www.home-assistant.io/actions/weather.get_forecasts/)
- [National Weather Service integration](https://www.home-assistant.io/integrations/nws/)
- [Home Assistant weather forecast card](https://www.home-assistant.io/dashboards/weather-forecast/)

The sample files have been checked for YAML syntax and Jinja parsing and exercised with representative simulated data. A live Home Assistant installation has not been used for end-to-end integration testing.
