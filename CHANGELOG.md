# Release notes

## v0.5.2 · Themes you can reuse

- Start in Quick setup, choose a look in Themes and keep navigation and data freshness in Behavior.
- Choose Signature, Home Assistant Theme or No Background. Customize one card, or save a portable variation with a name.
- Save, restore, rename, duplicate, overwrite or delete custom themes. Switching away from a modified appearance offers a way to save first. Each card keeps its own settings.
- Export one design or back up the collection. Import validates version 1 JSON and creates new entries. The library is local to this site, user and browser.
- Mix live Home Assistant styling with individual overrides. Tune fonts, high and low colors, surfaces, frames, spacing, motion and the temperature range.
- Preserve previous appearance and source settings on upgrade. Older palettes remain available on existing cards. No automatic library migration or public release action.
- Known limits include browser-local storage, English theme controls and dependence on the dashboard’s contrast behind clear tiles. See [review and testing](docs/Review-v0.5.2.md).

## v0.5.1 · Automatic daily forecasts

- Prefer daily, hourly (18 distinct hours minimum) and then complete day/night pairs.
- Reduce footer height. Give the temperature range its own section and display it below temperatures. Remove wind and footer graphic positions.
- Open text colors directly with current values. Copy to all by default. Improve switches and support 54 px icons.
- Use the timestamp size for STALE and track changes to forecasts without issue times.

- Use daily, twice-daily or hourly weather entities and forecast sensors. The editor identifies the chosen source and format.
- Summarize periods by local date and return to daily forecasts when they recover.
- Include five optional templates and guides for forecasts and observed daily values.
- No changes to observed sensor requirements or the one-tile-per-day layout.

## 0.5.0 · Weather and Appearance editors

- Edit primary and footer entities in collapsible NOW and Forecast sections. Preserve the scroll position while editing.
- Choose a fixed count or all available forecast days.
- Collapse shared rows and select one of four theme tiles.
- Keep the installed card separate using the DEV resource.

## v0.4.1 · Temperature Accents and simpler setup

- Choose Temperature Accents for a temperature-colored outline and range bar. Compare the full daily span even with hidden temperature labels.
- Find **Range graphic** directly under Appearance. Add temperature bars to any preset or keep the wind divider.
- Smart forecast chance now includes 10%, hides reported zeros, and applies to footers. **Upgrade note** Cards without an explicit precipitation mode now use Smart. Choose Always to retain reported zeros. Explicit Always and Off are preserved.
- Open **Weather → Entities**. Select NOW or Forecasts, then Tile choices or Footer choices. Expand any row to edit its sources.
- Existing saved presets remain in place. Temperature bars adopt the new scale. The card type and resource filename are unchanged.

## v0.4.0 · Interactive footers

- **Breaking change** Extra rows are retired. Each tile has one optional footer. Review NOW and forecast defaults when upgrading. Wind stays together. Select No footer to hide it.
- Tap a footer to select an available reading. Compare the same measurement across all forecast days and NOW when supported. Reloading restores your defaults.
- Edit every source in Weather, including unchecked readings. Configure custom sensors and optional shared keys in the editor.
- Add custom daily measurements by calendar date. The configuration guide and examples/forecast.yaml cover both a single measurement and a complete daily forecast.
- Presets control appearance independently of readings. Existing station bindings and TODAY adjustments remain available.

## v0.3.5 · Weather editor and aligned tiles

- Pick the primary provider in Weather → General. Control visibility, sensor overrides, individual fallback and source inspection in Weather → NOW or Forecasts. Add named custom NOW sensors and set per-day forecast overrides.
- Align matching rows across tiles. NOW shows H and L together or High or Low alone. Daily extremes now require station sensors. If you previously relied on unofficial high or low attributes, configure daily sensors when upgrading.
- New cards from the picker use Smart precipitation. Saved cards retain Always unless changed. No probability symbol is added.
- Choose independent footers and a temperature or speed-to-gust range divider. Try the second preset, Daily Temperature Range, with the independent Home Assistant theme tile. Increase icon size up to 36 px.
- Update the visual guide and examples. The production filename and card type are unchanged.

## v0.3.4 · Local units, number formats and language support

- Use available Home Assistant translations for weather conditions, headings and wind directions. English fills gaps. Long headings can place the date or time on a second line.
- Move card and editor text into an English catalog. Support partial translations and regional variants. The offline guide includes sample translations for testing.
- Organize the source by feature. A repeatable build still delivers a single JavaScript file through Marketplace.

- Inherit the Home Assistant unit system for NOW, daily forecasts and the Sources panel. Respect the explicit rainfall unit independently of distance. Convert pressure and visibility when units are available.
- Use the viewer’s number format for decimal and grouping separators. Keep the existing time, date and weekday preferences.
- Existing configurations require no new settings. The offline guide includes controls to simulate switching units and profile formats.

## v0.3.3 · Dimensional icons and weather station readings

- Choose Static, Subtle or Dynamic motion for 15 weather conditions plus separate unknown and unavailable icons. Automatic contrast adapts to each surface. Reduced motion disables animation.
- Connect independent station sensors for humidity, dew point, pressure, UV, feels like, cloud cover, visibility, ozone, precipitation amount and precipitation probability. See the source and fallback reason in the editor.
- Choose current and daily forecast readings separately. Show extra scalar fields when supplied. Forecasts can include a timestamp and day or night flag. Keep both observed adjustments to TODAY even with NOW hidden.
- **Upgrading** Existing cards keep Classic icons. Select **Appearance → Weather icons → Dimensional** to enable the artwork. New cards added through the picker request Dimensional with Subtle motion. The production filename and card type are unchanged.

## v0.3.2 · Choose your readings

- Choose NOW and forecast readings independently. Show provider extras, collapse unused rows and label a single observed extreme High or Low on NOW. TODAY and later forecasts keep temperatures free of visible labels.
- See the source of each current reading and fallback reasons in the editor. Sky condition controls the weather icon and optional condition text.
- Try eight appearance presets with Undo. Signature stays the default. No background keeps icons, Gold outline colors both sets of icons, and a single switch follows the active Home Assistant theme.
- Raise TODAY’s high and lower its low using same-day observations, even with the corresponding fields hidden.
- **Upgrade note** Both corrections now default to on. An explicit `adjust_low: false` or `adjust_high: false` stays off. If you relied on the previous low default, check Weather → Daily observations. Existing production card type and filename stay the same.
- The README includes fifteen rendered examples and a separate configuration reference.

## v0.3.1 · Editor and data freshness
- Editor icons and the selected tab use light blue on dark themes and navy on light themes. Set forecast days to zero for NOW only, including with a weather provider.

- **Removed weather alerts.** Use your separate warning display before upgrading. The card stops reading alert sources. The editor drops obsolete alert keys on the next change. Your sensors remain untouched.
- Weather, Appearance and Behavior group the controls. Adjust values with sliders or numeric fields. Use the swatches or enter a hex color. Individual resets, section resets and Undo stay inside the editor.
- Observation age defaults to 60 minutes with a maximum of 180. Forecast age defaults to 6 hours with a maximum of 24. Saved ages within range are retained. Zero still disables a limit. Reset a field to adopt its new default.
- Astrantero navy, blue, gold and white are the starting colors. Existing color overrides still apply.
- Retain the original card type and resource name for production. The version number appears in the editor.

## v0.3.0 · Appearance and flexible data sources

- Use a primary weather entity, individual sensors or both. Valid attributes remain available when the weather condition is unknown or unavailable.
- Resolve temperature, condition, gusts, wind speed and direction independently. Handle different units, stale readings and sensor recovery.
- Choose a separate daily forecast provider. Preserve live subscriptions across condition changes and retry failed subscriptions.
- Customize colors, contrast, gradients, text sizes and weights, icon spacing, borders, shadows, opacity and wind footers.
- Restore original appearance by group without losing saved settings or sources.
- Keep existing v0.2.0 YAML. Clear every data source to get a blank card. Clearing only the primary provider now leaves configured sensors active. Automatic contrast may adjust background shades.
- The visual editor keeps native selectors and moves height settings to Layout. A single JavaScript module remains the installation file.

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
