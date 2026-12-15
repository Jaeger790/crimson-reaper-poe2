# Crimson Reaper VI

An independent, browser-local Path of Exile 2 planning tool. This version extends the Crimson Reaper V Witch planner. It uses the existing PoE 2 1.0 data snapshot. No game credentials or remote player data are needed.

## Using the app

- In Armoury, choose a slot and try an example, paste English item text copied with Ctrl+C, or enter the stats manually. Each option shows the effect on the current preview relative to the equipped set. Examples are hypothetical, not a verified item database.
- Review the before and after values, warnings, active time and enemy settings. Details explains the modeled hit and shows damage by type. The selected skill and encounter apply to both sides.
- Save as build creates an independent profile with the new items equipped. Equip set moves displaced equipment into the current stash. Reset clears staged changes. Changes to gear elsewhere in the app affect the equipped set. The preview stays separate.
- The default Blood surge preset has Bonestorm off. Enable it in Gems to make the rotation available. Choose direct Exsanguinate to exclude the volley. The time fraction scales projected DPS and resource costs.
- For other characters choose New build and a manual attack or spell. Replace the example pre-gear values, including net passive bonuses. Set requirements and campaign penalties under Edit character. The starting weapon in an attack example is illustrative. Local weapon speed, critical chance and physical damage use the final header. Enter separate average elemental amounts manually if an item lists an ambiguous Elemental Damage header. The class name is descriptive. Enter class mechanics as numeric bonuses only where applicable.
- Export downloads a full profile including its preview. Imports accept VI profiles, V profiles and previous Atlas routes. Route imports need a Witch base. These are independent of game accounts or Path of Building. Export an offline copy of the app separately. The app file contains no local profiles. Profiles are saved to browser storage for the current origin and can be lost if it is cleared.

## Model scope

The Witch mode includes the prior interactive passive atlas, allocation order, selectable ascendancy and a focused collection of skills and supports. Physical mitigation uses armour divided by armour plus ten times hit size, capped at 90% in each modeled crit state. This is an approximation. The two-spell cycle includes an estimate for consuming Corrupted Blood. Rate assumes resources are available. A warning does not force DPS to zero. Manual profiles calculate expected direct damage after physical or elemental mitigation, crit, speed, effective hit count and active time. They omit automatic gem levels, bespoke unique mechanics, class trees and automated conversion. Neither mode models full combat, minion AI, ailments, additional chains, proc sequences, complete item legality or a 3D character appearance.

Reference data for this revision includes [Frostbolt](https://poe2db.tw/us/Frostbolt), [Exsanguinate](https://poe2db.tw/us/Exsanguinate), [Cold Attunement](https://poe2db.tw/us/Cold_Attunement) and [Brutality II](https://poe2db.tw/us/Brutality_II). Further coverage notes are in Guides under Model.

## Development

Run `python3 build.py` to assemble the standalone HTML in dist. Use `node check.cjs` and `node verify.cjs` for regression checks. The sources include the passive graph and level rows in atlas.json, catalog.js for definitions, engine.js and sheet.js for calculations, armoury.js for staged gear, and the previous planner modules. Third-party font and icon notices are in assets and included in the HTML.
