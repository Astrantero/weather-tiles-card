# How Weather Tiles Card builds a daily forecast

Choose a weather entity under **Weather → Quick setup**. Open **Forecast Entities** only if you want a separate weather entity for forecasts or an existing forecast sensor. Expand Primary Entities to check which source and forecast type the editor selected.

## Which source wins?

The card looks for a usable date in the selected forecast window. It tries the following rows in order, from left to right within each row.

| Format | First | Second | Third |
| --- | --- | --- | --- |
| Daily | Forecast sensor | Forecast weather entity | General weather entity |
| Hourly | Forecast sensor | Forecast weather entity | General weather entity |
| Twice daily | Forecast sensor | Forecast weather entity | General weather entity |

For example, an hourly sensor and a weather entity with native daily forecasts will use the weather entity for forecasts. A daily sensor beats both. Individual station overrides for NOW work independently. A sensor that already publishes calculated daily values is treated as daily.

A usable daily series supplies the outlook. Otherwise, each local date needs 18 distinct hourly temperatures or both a daytime high and an overnight low. The card prefers qualifying hourly dates, fills gaps with qualifying twice-daily dates and skips any remaining gaps. Temperatures from different formats are never combined on one date. A cached series with usable dates can still win.

## Using an existing sensor

Set `forecast_entity: sensor.my_forecast` in the card. In Developer Tools → States, inspect the sensor's **attributes**. It needs a list of objects. A text state containing JSON is insufficient. Use one of these shapes with current dates. Include units on the sensor, especially if they differ from your dashboard units.

```yaml
temperature_unit: "°F"
daily:
  - date: "2027-01-10"
    temperature: 47
    templow: 24
    condition: partlycloudy
```

```yaml
temperature_unit: "°F"
twice_daily:
  - datetime: "2027-01-09T18:00:00-07:00"
    is_daytime: false
    temperature: 24
  - datetime: "2027-01-10T06:00:00-07:00"
    is_daytime: true
    temperature: 47
```

```yaml
temperature_unit: "°C"
wind_speed_unit: "km/h"
precipitation_unit: "mm"
hourly:
  - datetime: "2027-01-10T08:00:00+01:00"
    temperature: 2
    precipitation: 0.2
    wind_speed: 14
  - datetime: "2027-01-10T09:00:00+01:00"
    temperature: 4
    precipitation: 0
    wind_speed: 12
```

The card also accepts names such as `forecast_hourly` and `hourly_forecast`. For a generic `forecast` list, add a sibling attribute named `forecast_type` containing `daily`, `twice_daily` or `hourly`. Without a label, a Boolean `is_daytime` suggests twice daily, repeated date prefixes suggest hourly and other lists default to daily. Label sparse feeds explicitly. Use timestamp offsets or Z on all hourly and twice-daily entries. The midnight UTC date option only affects native daily labels.

## What a converted tile means

The two hourly entries above illustrate the format only. At least 18 distinct hours with numeric temperatures are needed for a tile.

The card groups timestamps using the Home Assistant time zone. Daylight saving transitions can produce 23 or 25 hourly periods. Repeated timestamps count once. A partial first or last day summarizes only the supplied periods.

| Value | Calculation |
| --- | --- |
| Twice-daily high and low | Daytime high and overnight low ending that morning. Night periods beginning at or after noon move to the next local date. A missing half disqualifies that date. |
| Hourly high and low | Highest and lowest temperatures supplied for the date. Duplicate timestamps do not count toward the 18-hour minimum. |
| Precipitation chance | Highest period probability. This is the peak chance for an individual period, not a full-day probability. |
| Precipitation amount | Sum of supplied interval amounts. Use only distinct period totals. Rates and cumulative gauge values need separate conversion. |
| Wind | Mean sustained speed, peak gust and direction from the strongest sustained wind with a direction. |
| Sky | Significant conditions such as hail or snow take priority. Otherwise use the most common daytime condition, falling back to all periods. Hourly daytime means 06:00 through 17:59 local. |
| Humidity, cloud cover, pressure, visibility, dew point | Mean of supplied values. |
| UV and apparent temperature | Highest supplied value. |

Keep units consistent within a series. Arbitrary custom fields have no universal aggregation rule. Use a custom daily sensor if you need specific calculations. TODAY can still incorporate observed extremes when configured. Forecast precipitation never populates the observed rain total.

[Optional forecast templates](daily-forecast-sensor-guide.md) · [Observed high, low and precipitation](daily-weather-sensors-guide.md) · [Back to setup](../README.md)
