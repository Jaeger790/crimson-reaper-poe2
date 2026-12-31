# Crimson Reaper VIII

A browser-local, single-target planning tool based on the December 2026 Crimson Reaper V snapshot. Download the repository ZIP, extract it and open [dist/index.html](dist/index.html) in a modern browser. The standalone HTML includes the Rust WebAssembly engine and all required data. No installation or account is needed. Use full character JSON to move builds between devices or between the hosted and offline copies.

To run a local web server from the project root, use `python3 -m http.server 8000 --bind 127.0.0.1 --directory dist` and open [the builder](http://127.0.0.1:8000/). Saves are local to the browser and origin. Export a character before moving between copies.

## What changed in VIII

VII profiles, import files and local storage remain compatible.

### Export and restore

Use **Export** at the top of the builder or on any saved character under **Builds**. Exporting a different build leaves the active character unchanged.

- **Download build** saves editable JSON, including equipment, stash, staged changes, progress, gems, notes and encounter settings. Review private notes and pasted item text before sharing.
- **Share build sheet** creates printable, self-contained HTML with artwork, projected stats, equipped item names and active skills. It leaves out notes, raw item text and stash contents. Use your browser’s print dialog to save a PDF.
- **Passive route** saves an Atlas JSON file for the passive tree, attributes, specialization and progress.
- **Builds → Export all** backs up all profiles in this browser to one JSON file. **Import** validates the collection, adds copies without replacing previous characters and opens the backed-up active build. JSON files up to 32 MiB are supported. Keep the downloaded backup if your browser reports insufficient local storage.

### Class portraits

**New build** offers portraits for the 10 class starters. Select **Ascendancy** to preview the specializations for your class. All 26 ascendancies in this snapshot have their own original AI-generated portraits. The portrait follows your selection on Overview, Armoury, Builds and exported sheets. The artwork is embedded for offline use. Ascendancy calculations retain their existing coverage.

### Compare gear

Open **Overview → Compare gear**. Copy an item in game and paste its English text into either card. A starts with your equipped gear. Paste a second item into B or choose from the stash and examples. The builder tests each item in the same slot on your current character. Swap reverses the comparison. Only **Equip B** and **Stash B** save changes. Equipping moves replaced gear into the stash. Use Armoury for multiple staged changes.

Read the changes as B minus A. Resistance changes show uncapped points, with a note when the cap limits the benefit. Effective HP uses the selected incoming hit. Expand unscored lines to see which effects the estimate omits.

Balanced gives equal weight to projected DPS and defence. Damage or Survival gives the chosen priority 75% weight. Half the defence score comes from effective HP against the selected damage type and the rest is divided evenly across the other four types. Each change is measured relative to the mean of both values, so swapping cards reverses the score. A+, A and B indicate upgrades, C a sidegrade, and D and F downgrades. Recovery, utility and conditional effects outside the model can affect your choice.

### Passive tree

Passives → Symbols filters by effect. The outer frame encodes rank, the small upper badge indicates a second effect, and the numbered tab shows allocation order. Each node has its own seeded facets and grain. The atlas infers its symbols from names and modifiers. The exact text remains available in the panel. Symbols do not imply that a modifier is scored. The route and selection animations follow the reduced motion preference.

## Moving from VI

VII uses a separate autosave key. On first load, compatible VI characters and staged gear are copied without changing the original records. Open Builds → Open VI manual planner on the hosted site to use the original manual attack and spell sheets, or import those profiles there. The original app is preserved at dist/classic/index.html. Use Classic/build.py within its original source folder if you need to rebuild the VI bundle.

The Armoury lets you preview multiple changes, sort examples by DPS or effective HP, review per-type damage, equip the staged set or save it as a separate build. Other pages calculate from equipped gear.

## Planning a build

1. Create a class starter or load a template under Builds. The two Exsanguinate routes start with Primary only. Blood rotation spends corruption using Bonestorm. On the Overview page, toggle between them to compare rates at the same uptime.
2. Under Equipment, preview the sample items, paste an English item description or edit stats. An equipped replacement moves the previous item to the stash. Verify local rolls and unrecognized modifiers. Physical attack weapons need a range, base crit and attacks per second. Set hit chance based on the character sheet. Use effective speed for crossbows.
3. Under Gems, set the primary skill and test levels and supports. Additional effects outside the catalog can be represented with a Custom skill. The custom calculation accepts a single damage type, fixed additional DPS and up to five support adjustments.
4. Allocate regular points under Passives. The original atlas covers the shared starts and the Blood Mage ascendancy. Other specializations accept manual named point modifiers through Ascendancy. These do not enforce connections. Profiles include these inputs. The old Atlas format only supports the original subset of route fields.
5. In Combat, set enemy defences, damage, attack rate and life. Save the scenario to carry it through to Compare. Replay simulates landed hits and resource depletion, with animated playback, pause and a time slider. Its conservative incoming model excludes block and avoidance. Combat shows average avoidance separately.
6. The current build's encounter settings apply to both sides of Compare. Isolate equipment, gems or passives and save a candidate copy. JSON import creates a separate profile.

## Scope

The supplied tree, example equipment, budgets and gem data form a planning snapshot. Sample items and additional starter attributes are illustrative. No account sync or automatic patch updates. The atlas is filtered for the original Witch export. Class-specific variants, most keystones and complex modifiers are incomplete. A point can be connected but have no modeled effect. Review the coverage list. When using manual modifiers, avoid entering effects that are already scored.

The 51 catalog entries include spells, attacks, utility, granted and Spirit skills. Some entries only reserve Spirit or record an effect. The added 29 skills model selected direct hits and physical attack weapons. Secondary hits, ailments, minions, infusions, triggers, special items, quality and support eligibility are partial. Consult each skill's notes. Direct DPS uses time spent casting, without stopping for mana shortfalls. Replay stops at resource depletion and uses averaged recovery. Time to kill, one-hit thresholds and average effective HP answer different questions. No live-client parity claim.

## Rebuild and checks

Rust 2021 compiled for wasm32-unknown-unknown supplies the numerical kernels, encounter timeline, route algorithms, item classification, comparison logic, shared layout components and several views. JavaScript handles browser events, profile storage, the existing modifier and skill adapters, Canvas drawing and additional screens. The offline version embeds the same binary and needs a WebAssembly-capable browser.

The WebAssembly binary is checked in for reproducible offline packaging. Rebuild it after Rust edits with rustc 1.85.1 or later and the wasm32-unknown-unknown standard library. Set WASM_LD to the wasm-ld executable if your environment lacks rust-lld. No Cargo dependencies are required.

```sh
python3 Source/rust/build.py
rustc --edition=2021 --test Source/rust/lib.rs -o /tmp/reaper-tests
/tmp/reaper-tests
```

To regenerate the optional slate texture, compile Source/rust/texture.rs with rustc -O, run that binary with a path to an output PPM, then encode the PPM as Source/assets/slate.webp at quality 86.

Run these checks from the repository root with Python 3.9+ and Node 20+.

```sh
python3 Source/build.py
node Source/check.cjs
node Source/ui-test.cjs
node acceptance.cjs dist Routes/*.json Profiles/*.json
```

The bundled page is self-contained. CSS, fonts, artwork, licenses and data are embedded. Keep the two route fixtures in Routes for the build. The checks include legacy import, class templates, one-point progressions, data validation, support scaling, armour, conversion, chaos damage and replay timing.

## References

- [Class roster and starting attributes](https://allthings.how/path-of-exile-2-classes-and-ascendancies-in-1-0/)
- [Defence model](https://gamerscalc.com/poe2/ehp/formula/)
- [PoE2DB skill levels](https://poe2db.tw/us/Skill_Gems). Individual reference links appear on each gem. The additional numeric level tables were checked December 13, 2026. See Source/expansion.js for the fields and excluded effects.
- The original kit supplies the atlas, portrait, fonts and icons. Font and icon license notices are preserved in Source/assets and in the HTML.

Independent fan project. Not affiliated with Grinding Gear Games.
