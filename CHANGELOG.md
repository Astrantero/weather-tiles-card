# Release notes

## v0.2.0 · Native editor and adjustable height

- Search for entities using Home Assistant’s native pickers. Configure appearance, observations, alerts, navigation and advanced settings in separate expandable groups.
- Follow profile time and date preferences and localize weekday abbreviations. Show or hide times and dates separately.
- Leave missing values blank and distinguish a single observed high or low with an arrow. Preserve zero temperatures and 0% precipitation.
- Select automatic height or use the Sections layout controls. Choose four tile height presets or a custom size and adjust spacing and width limits.
- Control whether today’s observed high and low adjust TODAY. The high adjustment remains enabled and the low adjustment is off by default.
- Reuse unchanged tiles and update at midnight, at alert expiry and when observations or forecasts become stale. The age limits are configurable.
- Keep the v0.1.1 card type, YAML options and default 120 px tile height. Upgrade the module and reload the dashboard. The native editor requires a frontend supporting `getConfigForm()`.

## v0.1.1 · Weather Tiles Card

- Registered the dashboard card as `custom:weather-tiles-card` and the visual editor as `weather-tiles-card-editor`.
- Included the responsive forecast layout, compact time and day labels, and optional observation and alert sensors.
- Added an illustrated preview and automated checks for the release name, card picker and visual editor.

### Moving from a prototype

For a previous standalone card, install the new module and update the card type to `custom:weather-tiles-card`. The editor uses the same option names. For the original multi-card YAML dashboard, add Weather Tiles Card as a new card and choose your entities in its editor. Compare the views before removing the original.
