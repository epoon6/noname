# Language overlays

Chinese is the source language. Packs still write Chinese into `lib.translate`.

When the language setting is English, `lib.translate` returns the matching key from `apps/core/locale/en/`. If a key is missing, the Chinese text is used.

## Switch language

Options → General → Language. The game restarts after a change.

## Add English text

1. Put `key: "English"` entries in a file under `apps/core/locale/en/`.
2. If you add a new file, import it from `loadLocale()` in `apps/core/noname/library/i18n.js`.
3. Use the same keys as the Chinese `translate` tables (`caocao`, `sha`, `jianxiong_info`, `identity`, and so on).

UI chrome that is not in `lib.translate` uses `uiText("name", "中文")` and keys named `ui_name`.

## Current English coverage

This is scaffolding, not a full translation:

- Engine dictionary: buttons, phases, factions, suits, seats
- Pack and mode names
- Menu tabs and the language setting
- Identity role labels
- A few Standard cards and characters, to prove the overlay works
