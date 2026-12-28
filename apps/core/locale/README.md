# Language overlays

Chinese is the source language. Packs still write Chinese into `lib.translate`.

Hardcoded UI and settings strings live in keyed dictionaries:

- `apps/core/locale/zh/` holds the Chinese source
- `apps/core/locale/en/` holds the English overlay
- later languages add another folder with the same keys

When the language setting is English, the game looks up the matching key. If a key is missing, the Chinese text is used.

## Switch language

A **中文 / English** switch stays at the bottom center of the screen, including the start screen. The same setting is also under Options → General → Language. Changing it restarts the game.

## Add a translation

1. Copy the keys from `apps/core/locale/zh/` into `apps/core/locale/<lang>/`.
2. Translate the values.
3. If you add a new file, import it from `loadLocale()` in `apps/core/noname/library/i18n.js`.
4. Use the same keys as the Chinese `translate` tables (`caocao`, `sha`, `jianxiong_info`, `identity`, and so on).

Settings keys look like `cfg_general_config_language_name`. Hardcoded UI keys look like `txt_` plus a short hash of the Chinese source.

Display code pulls those keys through `t()`, `uiText()`, `configText()`, and `translateText()`. Game logic still compares the Chinese source.

## English layout

Chinese names are drawn in vertical boxes. English uses `apps/core/layout/default/en.css`, which draws card names, character names, and skill labels horizontally so the longer text stays inside the box.

## Current English coverage

- Engine dictionary: buttons, phases, factions, suits, seats
- Pack and mode names
- Menu tabs and the language setting
- A bottom-center 中文 / English switch that stays visible without opening Options
- Identity role labels
- Standard and Military Expansion cards, with rule text kept short and checked against how the cards work
- Character names, skill names, and skill text for every character pack
- Remaining card packs, mode text, voices, bios, titles, and help
- Hardcoded menus, settings, and in-match prompts, looked up from the same dictionaries
- Background, music, font, and theme names
- Rule tooltips, Guozhan tooltips, and Boss tactics
