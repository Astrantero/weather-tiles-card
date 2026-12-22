# Make the tiles fit your dashboard

[Quick start](../README.md) · [Weather and YAML reference](../CONFIGURATION.md) · [Release notes](../CHANGELOG.md)

Choose **Weather → Quick setup** first. A single weather entity is enough. Set the forecast period and decide whether to show NOW. Open **Themes** and pick a starting point.

![The same station and three forecast days with the three themes on light and dark surfaces](../images/themes.png)

- **Signature** is the default for cards added through the picker. A brighter blue sets NOW apart from the forecast. Its dark dashboard variant uses pale blue tiles with dark type.
- **Home Assistant Theme** uses the active dashboard’s background, footer surface, text, font, corners, border and shadow when available. A dashboard theme change updates inherited styling.
- **No Background** removes the tile surface, footer fill, frame and shadow. Use it over a solid or quiet background. For busy wallpaper, choose a filled surface or set a higher contrast text color.

## Adjust one card

1. Choose **Themes → Backgrounds**. Select Light NOW, Light TODAY, Dark NOW or Dark TODAY. TODAY controls all forecast tiles. Set the body, footer, opacity and gradient separately. Choosing a color overrides the base for that surface.
2. In **Text colors**, tap a swatch to edit it. **↺** returns that role to the base. Use **Copy to → All → Copy** to reuse overrides in the other three slots. Inherited fields remain inherited. Copy replaces the destination overrides for the open category. **Reset selection** clears the selected tile’s overrides. High and low overrides are a separate pair shared by all tiles and modes.
3. **Borders & corners** sets a common radius and optional blur. Width, border color and shadow can differ by light and dark mode. Choose **Border by temperature** to use the temperature scale.
4. **Typography** controls the font, alignment and individual sizes and weights. **Layout and spacing** controls wrapping, height and spacing. **Weather icons** offers classic or dimensional art, static, subtle or dynamic motion and size up to 54 px. Devices requesting reduced motion get still artwork.
5. Use **Temperature Range Graphic** for a shared scale below the temperatures. Adjust thickness, marker, opacity, inset and color treatment. The graph needs both extremes. Use the scale editor to change the twelve bands. NOW outlines use the measured temperature. Forecast outlines use the extreme farther from 65°F (18.3°C).
6. Use Home Assistant’s **Save** to keep the design on this dashboard card. Naming a library theme is optional.

**Auto** selects your Light or Dark overrides using Home Assistant’s mode. **Light** and **Dark** pin the corresponding override set. Inherited colors always come from the active dashboard. The preview uses example weather and the current dashboard tokens for both sets. Toggle the actual dashboard mode to check both sets of inherited colors.

<details>
<summary>See the actual editor with simulated weather</summary>

| Quick setup | Theme selection | Text colors |
| --- | --- | --- |
| ![Weather settings](../images/quick-setup.png) | ![Theme editor on a dark phone](../images/theme-phone.png) | ![Four editable palette slots](../images/theme-colors.png) |

</details>

## Reuse your design

When you change a built-in or saved theme, the title shows **Modified**. A built-in can always be restored. Older cards and cards without their original library entry keep their own settings.

| Task | What to do |
| --- | --- |
| Make a reusable theme | Customize any look, choose **Save as new theme**, enter a unique name and choose **Save theme**. |
| Apply a saved theme | On another card, open **Themes → Saved themes** and select its name. Then save that card. |
| Replace the saved design | Modify a saved theme, choose **Update saved theme** and confirm **Overwrite**. Other cards keep their applied versions. |
| Make a variation | Choose **Save as new theme** or **Manage & transfer → Duplicate**. Both use the current appearance, including edits. |
| Rename or delete | Select the saved theme and open **Manage & transfer**. Deletion requires confirmation. A card using it still looks the same. |
| Restore | Choose **Restore original** for a modified built-in or **Restore saved** for a saved theme. To return an older card to the current default, select **Signature**. |
| Try a different theme | If your appearance differs, choose **Save as new, then switch**, **Discard and switch**, or **Cancel**. Undo and Redo operate on the card draft. |

**Library changes take effect immediately.** Cancelling a dashboard edit or undoing a card change does not reverse saves, renames, imports or deletions in the library. Dashboard Save is still required to keep the card’s own settings.

### Moving and backing up themes

The library uses local browser storage for the Home Assistant user and site address. It is shared across dashboards in that browser profile. Another browser, phone, app, private window or Home Assistant address can have a different library. Home Assistant dashboard backups retain the applied card configuration. Make a separate export for the library.

- **Manage & transfer → Export current** downloads one design, including unsaved edits. **Back up all** exports the saved collection.
- On another device, open **Manage & transfer → Import JSON** and select the file. Choose the imported design in **Saved themes**. Imports create new entries and append numbers to duplicate names.
- Version 1 accepts up to 100 themes and 1 MB per file. One invalid theme rejects the whole import. Use a unique, plain name without entity IDs. A blocked or damaged store uses temporary page memory. Export before closing the page. If storage is full or another tab has changed the library, export your draft and reopen Themes before retrying.
- Clearing browser data removes saved entries. Each applied card remains usable and can be saved back to the library.

### What travels with a theme?

Colors, mode, typography, icon presentation, range graphics, sizing, spacing, NOW and forecast element visibility, time and dates, precipitation display and portable footer choices travel together. Selecting a complete theme can change which details are visible. Choose the theme before refining those choices in **Weather**.

The card keeps its entity IDs, sensor mappings, labels, custom sensors, source priorities, fallback rules, observation adjustments, forecast duration, Show NOW, freshness and paths. Sensor-specific footer choices stay local. A destination card needs its own custom sensors. A theme never installs entities or templates.

## Upgrade from v0.5.1

Existing cards keep their earlier palette, including the old Home Assistant blend, Minimal and custom palettes. Opening a card creates no library entries. Save its existing appearance as a new theme before experimenting. To opt into live dashboard colors, choose **Home Assistant Theme**. To recreate Minimal, start with a flat pale background, set gradient to zero and reduce the shadow. Classic YAML settings remain documented in the [reference](../CONFIGURATION.md).

<details>
<summary>YAML examples for advanced users</summary>

**Live Home Assistant styling with a custom temperature size and animated icons**

```yaml
type: custom:weather-tiles-card
entity: weather.home
forecast_days: 3
tile_theme: native
temperature_size: 34
icon_motion: dynamic
range_position: body
design:
  paint: Home Assistant accent
  thickness: 6
  marker: 9
```

**A transparent, station-only NOW tile**

```yaml
type: custom:weather-tiles-card
tile_theme: transparent
temperature_entity: sensor.station_temperature
humidity_entity: sensor.station_humidity
forecast_days: 0
show_current: true
now_elements: [temperature]
now_footer: humidity
show_time: true
```

**Signature with a custom light NOW surface and a forecast high color**

```yaml
type: custom:weather-tiles-card
entity: weather.home
tile_theme: signature
studio:
  mode: auto
  background: 4
  custom:
    "0":
      main: "#09648A"
      gradient: 55
  text:
    "1":
      custom: true
      "2": "#FFE39A"
```

The four palette keys run from 0 to 3 in the order Light NOW, Light TODAY, Dark NOW and Dark TODAY. Text roles run from 0 to 5 in the order heading, time/date, primary temperature, secondary temperatures, precipitation and footer. The editor handles these numbers for you. Leave inherited properties out of YAML. Library IDs are optional metadata and should be omitted when sharing configurations.

</details>
