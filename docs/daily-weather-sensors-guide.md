# Creating daily weather observation sensors

Weather Tiles Card can display today's observed high temperature, low temperature and accumulated precipitation. If your weather integration already provides these values for the local calendar day, use those entities directly. Otherwise, create them with the following Home Assistant examples. No custom Jinja macros are required.

[Download the optional example](../examples/daily-weather-sensors.yaml). The precipitation portion assumes separate interval amounts. Remove that portion if you already have a daily total.

## 1. Identify your source entities

Open **Developer tools → States** and find your outdoor temperature sensor and precipitation sensor. Check the value and `unit_of_measurement` attribute. The temperature must represent the current outdoor temperature, not a forecast or daily average.

Precipitation sources differ. Use the example that matches your sensor:

| Source reports | Example values | Method |
| --- | --- | --- |
| Today's accumulated precipitation | 0, 0.10, 0.15, then 0 at midnight | Use directly if it covers the local calendar day |
| Individual interval amounts | 0, 0.10, 0.05, 0 | Interval template below, subject to the limitations described below |
| Cumulative gauge total | 10.00, 10.10, 10.15 | Utility Meter with `delta_values: false` |
| Precipitation rate (in/h or mm/h) | 0.25 in/h | Integrate the rate over time first; do not sum rate values |

## 2. Add the template sensors

Open `configuration.yaml`. Replace both occurrences of `sensor.outdoor_temperature` with your outdoor temperature entity and `sensor.precipitation_increment` with your interval precipitation entity. Set both temperature units to `°F` or `°C` and the precipitation unit to `in` or `mm` to match your respective sources. Changing a unit label does not convert the numbers.

If you already have a `template:` section, add the two list items beneath that existing section instead of adding a second `template:` key. If templates are in a separate included file, add the list items there. Omit the precipitation block if your integration provides a daily total or you use the Utility Meter alternative.

```yaml
# Daily observed weather sensors for Home Assistant.
# Replace the two example source entity IDs and match the source units.
# The precipitation example is ONLY for interval amounts (delta values).

template:
  # Daily high and low temperatures
  - triggers:
      - trigger: state
        entity_id: sensor.outdoor_temperature
        to: null
      - trigger: time
        at: "00:00:00"
      - trigger: homeassistant
        event: start
    actions:
      - variables:
          temperature: "{{ states('sensor.outdoor_temperature') | float(none) }}"
          today: "{{ now().date().isoformat() }}"
    sensor:
      - name: "Daily High Temperature"
        unique_id: daily_high_temperature
        device_class: temperature
        state_class: measurement
        unit_of_measurement: "°F"
        state: >-
          {% set previous = this.state | float(none)
             if this.attributes.get('date') == today else none %}
          {% if temperature is none %}
            {{ previous }}
          {% elif previous is none %}
            {{ temperature }}
          {% else %}
            {{ [temperature, previous] | max }}
          {% endif %}
        attributes:
          date: "{{ today }}"

      - name: "Daily Low Temperature"
        unique_id: daily_low_temperature
        device_class: temperature
        state_class: measurement
        unit_of_measurement: "°F"
        state: >-
          {% set previous = this.state | float(none)
             if this.attributes.get('date') == today else none %}
          {% if temperature is none %}
            {{ previous }}
          {% elif previous is none %}
            {{ temperature }}
          {% else %}
            {{ [temperature, previous] | min }}
          {% endif %}
        attributes:
          date: "{{ today }}"

  # Daily precipitation — interval amounts only, not cumulative totals or rates
  - triggers:
      - trigger: state
        entity_id: sensor.precipitation_increment
        to: null
        id: increment
      - trigger: time
        at: "00:00:00"
      - trigger: homeassistant
        event: start
    sensor:
      - name: "Daily Precipitation"
        unique_id: daily_precipitation
        device_class: precipitation
        state_class: total_increasing
        unit_of_measurement: "in"
        state: >-
          {% set total = this.state | float(0)
             if this.attributes.get('date') == now().date().isoformat() else 0 %}
          {% if trigger.id == 'increment'
                and trigger.from_state is not none
                and trigger.to_state is not none
                and is_number(trigger.from_state.state) %}
            {% set amount = trigger.to_state.state | float(none) %}
            {% if amount is not none and amount >= 0 %}
              {{ (total + amount) | round(6) }}
            {% else %}
              {{ total }}
            {% endif %}
          {% else %}
            {{ total }}
          {% endif %}
        attributes:
          date: "{{ now().date().isoformat() }}"
```

### How the sensors work

- The daily high and low start with the current valid temperature at local midnight and update as new temperature values arrive. During a same-day interruption, the previous extreme is retained. If the source is invalid at the beginning of a new day, the sensor remains unknown until a valid temperature arrives.
- The precipitation template adds nonnegative interval amounts on source state changes, starting a new total at local midnight. Attribute-only changes and startup do not add rainfall. The first numeric value after an unknown/unavailable source state is deliberately not counted, because it might be a replay of an old increment.
- Trigger-based template sensors restore their previous states and attributes after a restart. The stored date prevents yesterday's values from carrying into today's totals on startup.
- The increment template is only appropriate if each new amount can be identified by a distinct numeric state change. Identical successive amounts may not be counted. If available, prefer a cumulative gauge or a station-provided daily total. A zero total after installation or an outage is not proof that no rain fell.
- These sensors do not reconstruct earlier observations from history. Their first day may be incomplete; outages can also leave gaps. A valid but stale source value can seed a new temperature day; make sure your source updates reliably.

## 3. Alternative: cumulative precipitation gauge

If your source reports a running total, omit the precipitation template above and add this to `configuration.yaml` instead:

```yaml
utility_meter:
  daily_precipitation:
    source: sensor.precipitation_total
    cycle: daily
    delta_values: false
    periodically_resetting: false
```

Replace `sensor.precipitation_total` with your source entity. Set `periodically_resetting: true` if the source counter can reset to zero or a lower value. For a true interval-amount source, a Utility Meter is also an option: use `delta_values: true` instead, but verify that the integration delivers distinguishable increments; it cannot reconstruct missed observations. If you already have a `utility_meter:` section, merge the entry into it. The meter inherits the source unit. Do not define both the precipitation template and the meter using the same entity name.

## 4. Validate and restart

1. In **Developer tools → YAML**, select **Check configuration**.
2. Correct any reported errors, then restart Home Assistant.
3. In **Developer tools → States**, find the new sensors and confirm their values and units. The default entity IDs are `sensor.daily_high_temperature`, `sensor.daily_low_temperature`, and `sensor.daily_precipitation` (unless those IDs were already in use or were changed).
4. Confirm that the high never decreases and the low never increases during the same day, and that the precipitation total increases only as new amounts are received. Check the next midnight reset.

## 5. Configure Weather Tiles Card

Open **Weather → Current Conditions (NOW) Entities → Primary Entities** and choose Edit on each value. Confirm the actual entity IDs in your installation.

| Weather Tiles Card field | Entity |
| --- | --- |
| Today’s observed high | `sensor.daily_high_temperature` |
| Today’s observed low | `sensor.daily_low_temperature` |
| Rain today | `sensor.daily_precipitation` |

You can also use the observed temperatures to adjust TODAY's forecast high and low when observations exceed the forecast range.

## Further reading

- [Home Assistant Template integration](https://www.home-assistant.io/integrations/template/)
- [Home Assistant Utility Meter integration](https://www.home-assistant.io/integrations/utility_meter/)
