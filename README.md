# Weather Tiles Card by Astrantero · v0.5.0

Build a Home Assistant dashboard from your weather station, a weather entity or both. Select which values appear, set a different footer for forecasts and tune the colors for light and dark themes.

![Weather Tiles Card](preview.png)

## Production module

Use **weather-tiles-card.js** in this folder. For a new manual installation, copy the module to `/config/www/weather-tiles-card.js` and register `/local/weather-tiles-card.js?v=0.5.0` as a JavaScript module. If Marketplace already supplies the card, use the separate test build below to avoid registering the same element twice.

```yaml
type: custom:weather-tiles-card
entity: weather.home
all_days: true
studio:
  mode: auto
  background: 0
```

Open **Weather → General** to choose All available or Custom. Custom starts at seven days. Set zero for NOW only. Existing explicit counts remain in effect. Under **Current Conditions (NOW) Entities** or **Forecast Entities**, expand Primary Entities or Footer Entities. Choose Edit to configure a source even when hidden. Adjust TODAY independently of the visible temperature fields.

## Testing alongside Marketplace

Open **Weather-Tiles-v0.5.0-Editor.html** in a browser to try the editor with sample data. No internet or Home Assistant connection is needed. Changes disappear when you reload.

1. Copy only `local-testing/weather-tiles-card-dev.js` to `/config/www/weather-tiles-card-dev.js`. If you created the www directory, restart Home Assistant.
2. In Settings → Dashboards → ⋮ → Resources, add or update one DEV JavaScript module at `/local/weather-tiles-card-dev.js?v=0.5.0-dev2`. If Resources is hidden, enable Advanced mode in your profile. Leave the existing Marketplace module alone.
3. Hard refresh the browser. Add a manual card to a test dashboard, substituting your weather entity below. Switch to the visual editor.

```yaml
type: custom:weather-tiles-card-dev
entity: weather.home
all_days: true
show_current: true
studio:
  mode: auto
  background: 0
```

To test your existing configuration, duplicate your installed card and change only its type to `custom:weather-tiles-card-dev`. Existing styles remain active until you select a new background or mode. Choose Signature to try the new controls. Save and reopen the copy to check persistence.

## What to test

- **Weather** lets you choose a weather entity, show NOW and set a fixed forecast count. Zero means NOW only. All available follows the dates in the daily forecast. Turn it off to restore the previous count.
- **Primary entities** follows the order on the tile. Edit the source of a hidden value without enabling it. Sensor overrides and Weather entity fallback are independent. Observed highs, lows and rain totals require sensors.
- **Footer entities** lets you choose a saved default for each tile type. Check which options to offer and use Edit to set their sources. Choose No footer on both sides to remove the row. Tap a dashboard footer to try a temporary selection. A shared choice changes both tile types when available. Forecast selections apply across days.
- **Automatic height** removes a row when all displayed tile types turn it off. A manual dashboard height can leave additional space. Try disabling both weather icons, rain today and precipitation chance together.
- **Appearance** uses four selectable tiles. Choose Light or Dark NOW to edit current conditions. Choose Light or Dark TODAY to style all forecast days. Auto follows Home Assistant’s active theme. Select Custom for four independent surfaces. Adjust borders and shadows by mode, text colors per tile, and typography and spacing across tiles. The temperature scale is shared by outlines and range bars. Apply scale before leaving the scale editor.
- Try Undo and Redo before saving. Confirm the native entity picker, dashboard theme changes, phone wrapping and any custom forecast sources on your own instance.

## Verify or remove

Run `customElements.get("weather-tiles-card-dev")?.version` in the browser console. Expect `0.5.0-dev2`. For a 404, open the resource URL directly and check the exact filename.

To remove the test, delete the DEV card, DEV resource and DEV file. The other JavaScript bundle in the source folder uses the normal element name. Do not register it alongside Marketplace.

The source folder includes the previous gallery and YAML reference for compatibility. Some screenshots show the older editor. Run `npm test` in that folder for the build check and tests. Run `npm run build:dev` to regenerate the isolated module.
