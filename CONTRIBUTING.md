# Working on Weather Tiles Card

Install the ready-to-use `weather-tiles-card.js` through Marketplace or follow the [manual setup](README.md). The steps below are for people who want to change the code or contribute translations.

## Build and test

Use Node.js 22 from the repository root. The build uses only Node’s built-in modules. You can skip `npm install`.

```sh
npm run build
npm test
npm run build:dev
```

- **Build** regenerates `weather-tiles-card.js` from the files below. Commit that file with the source so a Marketplace install still needs only one module.
- **Test** checks the production file against the source before running the tests. Rebuild if they differ.
- **Build DEV** writes `../local-testing/weather-tiles-card-dev.js` alongside the repository. This registers `custom:weather-tiles-card-dev` so you can test it next to your installed card. Keep the DEV file outside the repository.

## Find the right file

| Change | Start here |
| --- | --- |
| English wording and translated labels | `translations/en.json` and `src/i18n.js` |
| Selectors, defaults and field groups | `src/settings.js` and `src/form.js` |
| Weather data, sensor overrides and forecasts | `src/weather.js` and `src/sources.js` |
| Conversions, number formats, calendar dates and time | `src/units.js` and `src/calendar.js` |
| Styles, presets and dimensional artwork | `src/appearance.js`, `src/card-style.js` and `src/icons.js` |
| Tile markup, layout and forecast subscriptions | `src/tiles.js` and `src/card.js` |
| Footer choices, calendar matching and selection dialog | `src/footer.js` |
| Temperature bands, forecast accents and daily bars | `src/temperature.js` |
| Theme schema, tokens, validation, library | `src/themes.js` |
| Theme management and customization | `src/theme-editor.js` and `src/studio.js` |
| Visual editor | `src/editor.js` and `src/editor-style.js` |
| Registration, version and build order | `src/register.js`, `package.json` and `scripts/build.mjs` |

The script combines source files in a fixed order into one ES module. They share a scope. Add new source files to the script’s `names` list and keep initialization after the declarations it needs. Set the release version in `package.json`. The development suffix lives in the build script.

## Add a translation

Start small. The production language file for v0.5.2 is English. A partial translation works, so you can check wording in context before translating the entire editor.

1. Create a UTF-8 JSON file under `translations/` using a canonical language tag such as `fr.json`. Use `fr-CA.json` when a regional variant needs different wording.
2. Copy the keys you want from `en.json`. Translate only their values. Keep named placeholders such as `{value}` and `{count}` intact. You may move them within the sentence. Use plain text and keep tile headings short.
3. Run all three commands above. The build checks unknown keys, blank strings, angle brackets and placeholder mismatches. Include the updated production file in your pull request.

Example for `translations/fr.json`

```json
{
  "tile.today": "Auj.",
  "tab.Weather": "Météo",
  "tile.low": "Min. {value}",
  "summary.days.one": "{count} jour",
  "summary.days.other": "{count} jours"
}
```

Each viewer’s Home Assistant profile determines the language. A viewer using `fr-CA` gets each message from `fr-CA` first, then `fr`. For headings, conditions and wind directions the card can also use available Home Assistant wording. English fills remaining gaps. The card picker description uses English before a viewer profile is available.

For counts, use the plural categories selected by `Intl.PluralRules`. Include `.other` and any other forms the language needs, such as `.few`. Keep YAML keys, entity IDs, weather state codes and option values unchanged. Provider-specific field names come from the provider.

## Check a change in Home Assistant

Copy the DEV module into `/config/www/` and load `/local/weather-tiles-card-dev.js?v=0.4.1-dev1` as a JavaScript module. Edit the existing DEV resource if one is already present. Refresh the dashboard. Use the DEV card type on a copy of your card.

- Switch profile languages with a weather entity, a station sensor and a fallback reading. Verify the dashboard and the **View all sources** panel agree.
- Check a long weekday, a long heading, one forecast day and several days on a narrow screen. Verify the time or date remains readable.
- Check the selected sensors and display options after switching back. A language change should leave the stored card configuration untouched.
- Keep sample translations in test fixtures until they are ready to ship. Every JSON file under `translations/` goes into the production module.

