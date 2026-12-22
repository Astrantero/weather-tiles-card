# Weather Tiles Card v0.5.2 · Review build

**Release status** — Prepared for private review. No public release, tag, dashboard update or Marketplace submission has been made.

## What changed in the editor

The design review used the updated v0.5.1 sources, settings, preset definitions, CSS, rendering code, examples and regression tests. This was an implementation review and a task walkthrough. No participant usability study was conducted.

| What made v0.5.1 harder to use | Decision for v0.5.2 |
| --- | --- |
| Classic presets, the four-slot palette editor and individual overrides had different scopes. | The first decision in Themes is a complete starting look. A compact swatch and a selected-state description explain each. The classic controls are available to earlier flat configurations. |
| The four large examples appeared even when the user only wanted to change a shared setting. | Show the four selectors only for tile and mode edits. Leave shared spacing, icons, type and the temperature graphic accessible without selecting a tile. |
| Choosing a background could look like changing an entire design. | Separate a complete theme change from editing one surface. Show Modified, Restore and save actions in context. |
| Editing one color could freeze a whole palette. | Store individual overrides. A reset returns the role to its base. Copying preserves the inherited slots. Shared high/low overrides are available separately. |
| A long single list mixed setup with decisions about display and data. | Weather starts with Quick setup. Keep visibility, entity override, source explanation and fallback together for each item. Behavior holds navigation and freshness. Themes owns styling. |
| A user might confuse dashboard Save with library Save. | Save as new theme snapshots the current appearance immediately. Dashboard Save commits the edited card. Switching away from changes offers save, discard or cancel. Destructive library actions require confirmation. |

First use takes a weather entity, a forecast period and dashboard Save. Applying a built-in from an unmodified card takes opening Themes and one selection. A station owner can edit a source even if that item is hidden. A returning user can apply a saved design without seeing a long grid of management buttons.

[Quick setup](../images/quick-setup.png) · [Desktop editor](../images/theme-editor.png) · [Phone editor](../images/theme-phone.png) · [Color controls](../images/theme-colors.png) · [Theme comparison](../images/themes.png)

## Engineering decisions

**Single applied configuration.** The card keeps a stable base key and its visual settings in the existing configuration. No separate library lookup is needed to render. The visual allowlist derives from the existing field groups plus explicit display-only settings. The design metadata supplies editor groups, control types and constraints. The runtime validates nested settings. The JSON importer rejects unsupported visual keys and out-of-range values. A new visual field must have a default, validation and an application rule. Tests check the metadata round trip.

**Boundaries.** Theme definitions include primary element visibility, display of dates and observation time, precipitation presentation, portable footer selection, layout, icons, palettes, typography and the range scale. A station’s custom sensor references, labels, source ordering, forecast window, Show NOW, TODAY corrections, stale thresholds and navigation stay on that card. A sensor-specific footer reference is never placed in shared JSON. Neither the updated v0.5.1 card nor this build has an active alert feature. No alerts or new forecast calculations were added.

**CSS resolution.** A local override wins over the base. A live base uses Home Assistant custom properties with card fallbacks. Reusable designs retain the instruction to inherit. The editor samples computed swatches only for editing. The new native dashboard surfaces use CSS directly. Existing blended palettes retain their original calculation. A single outer `ha-card` is retained for dashboard integration. Its own surface is cleared so a second frame cannot surround the row. Each tile keeps the existing grid and interactive footer.

| Token family reviewed | Treatment |
| --- | --- |
| `--ha-card-background`, `--card-background-color`, `--secondary-background-color` | Main and footer surfaces with separate light/dark fallback colors. |
| `--ha-card-border-radius`, `--ha-border-radius-lg`, border width/color, divider, box shadow and backdrop filter | Map to tile frame tokens. No Background starts with a clear frame. |
| Primary and secondary text, state icon, primary and accent colors | Live text and classic icon roles. Use the accent for the optional graphic. Dimensional artwork retains its shading. |
| Body and heading families, named sizes, medium/bold weights and condensed line height | Native type with bounded sizing on narrow tiles. User sizes and weights override their respective slots. |
| HA spacing, animation duration, disabled and error colors | Use where appropriate for editor controls. Dashboard row capacity and tile widths share numeric gaps so wrapping is consistent. A separate grid gap override could desynchronize those calculations. |
| Warning, information, success colors | No extra semantic badges were introduced. Weather thresholds remain a user-editable scale. |

Home Assistant theme tokens beyond its public theme contract may evolve. Older or incomplete themes receive fallback values. The live card uses CSS for inherited properties, the existing Home Assistant mode signal for explicit palettes and the existing icon clock. Resize writes run on the next frame to avoid a second observer delivery inside the same layout cycle.

**Sources checked** — [Frontend theme documentation](https://www.home-assistant.io/integrations/frontend/), [custom card lifecycle and configuration](https://developers.home-assistant.io/docs/frontend/custom-ui/custom-card/), [ha-card source](https://github.com/home-assistant/frontend/blob/dev/src/components/ha-card.ts), [typography tokens](https://github.com/home-assistant/frontend/blob/dev/src/resources/theme/typography.globals.ts) and [frontend styles](https://github.com/home-assistant/frontend/blob/dev/src/resources/styles.ts). Development-branch source can change. Installed-version verification remains a release check.

**Library.** The library stores versioned recipes, stable IDs, names and revisions under a user-scoped browser key. It is available across dashboards on the same origin in that browser profile. No supported shared card-specific server store was established for this scope. The card avoids private server APIs, administrator credentials and an extra integration. Import copies entries with fresh IDs and handles duplicate names. Browser data clearing, a different device or a deleted entry cannot erase a card’s applied settings. Overwrite affects future selections. A stale writer must reopen the library after another tab changes it. If the store is unreadable, temporary memory protects the original contents. Export for backup. Library operations are independent of Home Assistant’s undo history.

**Migration.** No configuration database rewrite is required. Without the new base key, classic and studio configurations retain their respective rendering rules. Earlier preset names remain valid in existing YAML. Saving an existing appearance for reuse is opt-in. The prior release’s blended Home Assistant palette remains distinct from the new live theme until the user switches. The three permanent starting points are protected by the library as well as by the UI.

## Tests performed

| Check | Outcome |
| --- | --- |
| Node regression suite | 151 tests, including 141 carried forward and 10 new theme tests. Repeated from the extracted package under America/Denver, UTC and Australia/Sydney. |
| Browser workflows | 84 checks passed in Chromium via Qt WebEngine with simulated Home Assistant data. Ran with browser storage available and with storage inaccessible. The final instrumented runs showed no JavaScript errors. |
| Appearance regression | Rendered v0.5.1 and v0.5.2 with fixed timestamps and static artwork, using classic Gold, customized studio and Minimal in light and dark. Pixel comparison of the 1032 × 580 composite found zero differences. This covers those fixtures only. |
| Theme behavior | Three bases, built-in protection, modified state, cancel, save before switching, save as, overwrite confirmation, rename, duplicate, delete, card independence and reuse across editors. |
| Inheritance | Changed surface, type, radius, width, primary text and accent tokens while mounted. Verified explicit overrides remain fixed. Tested missing-token light/dark fallbacks, two additional simulated palettes and transparent surfaces. |
| Storage and validation | Tested re-opening a library, user separation, corruption, blocked access, quota failure, stale writes, version validation, atomic JSON import, duplicate names and exclusion of source IDs. File parsing and serialization were exercised in code. |
| Editor and layout | Inspected rendered light and dark screenshots including a 355 px phone editor. Tested 320 and 768 px card hosts, balanced rows, collapse behavior, undo/redo, copy to all, section state, scrolling and node retention. |
| Weather | Existing data and rendering tests cover station-only and mixed sources, unavailable values, observed extremes, forecast priority and completeness, locale, time, animated and static icons, footers, navigation, range and stale labels. Browser checks exercised daily, hourly and twice-daily feeds. |
| Packaging | Production module rebuilt from source. Package checks validate the archive, manifest, workflow declaration, embedded production code and both production/DEV registration orders. |

**Reproduce** — Run `npm test` from the repository. The archive also includes `local-testing/Browser-Checks.html`. Open it in a foreground desktop browser, leave the page active and check the tab title for the result. The offline editor uses simulated weather and a fallback entity picker.

## Before a public release

1. Install only the separate DEV module alongside the existing Marketplace card. Use the [manual test instructions](../README.md) and duplicate a real card, changing only its type. Verify the original and DEV cards together.
2. Check the actual Home Assistant entity picker, dashboard Save/Cancel, browser refresh and app restart. Switch the installed default light and dark themes and at least one community theme while the card is visible.
3. Try a real station, one hourly-only source and one twice-daily source. Test export and file selection on a second device, including the companion app if applicable.
4. Check keyboard traversal, reduced motion and contrast over the intended wallpaper. Run the hosted Marketplace validation workflow when publication is authorized.

**Environment limits** — No live Home Assistant instance, installed community themes, mobile companion app, screen reader, hosted GitHub Actions runner or physical weather station was available. The browser was a desktop engine with simulated tokens and inputs. On-screen contrast depends on the chosen dashboard and any explicit colors. The new theme controls are in English. These checks do not certify all Home Assistant versions or physical devices.

