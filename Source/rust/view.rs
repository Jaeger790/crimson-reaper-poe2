//! Browser views, with pre-escaped text and trusted HTML fragments supplied by the host.
use std::cell::RefCell;
#[derive(Default)]
struct Renderer {
    input: Vec<u8>,
    html: String,
}
thread_local! {static VIEW:RefCell<Renderer>=RefCell::new(Renderer::default());}

#[no_mangle]
pub extern "C" fn begin_view(size: usize) -> *mut u8 {
    VIEW.with_borrow_mut(|v| {
        v.input.resize(size, 0);
        v.input.as_mut_ptr()
    })
}
#[no_mangle]
pub extern "C" fn view_size() -> usize {
    VIEW.with_borrow(|v| v.html.len())
}
#[no_mangle]
pub extern "C" fn render() -> *const u8 {
    VIEW.with_borrow_mut(|v| {
        let input = String::from_utf8_lossy(&v.input);
        let parts: Vec<_> = input.split('\0').collect();
        v.html = template(&parts);
        v.html.as_ptr()
    })
}
fn template(parts: &[&str]) -> String {
    match parts {
        ["heading", title, sub, buttons] => format!(
            r#"<div class="between headline"><div><h1>{title}</h1><p>{sub}</p></div><div class="wrap">{buttons}</div></div>"#
        ),
        ["panel", class, icon, title, actions, body] => format!(
            r#"<section class="panel {class}"><div class="between cardTitle"><h3>{icon}{title}</h3>{actions}</div>{body}</section>"#
        ),
        ["stat", name, value] => {
            format!(r#"<div class="between statrow"><span>{name}</span><b>{value}</b></div>"#)
        }
        ["metric", color, icon, title, value, detail] => format!(
            r#"<div class="metric" style="--t:{color}"><div class="row">{icon}{title}</div><strong>{value}</strong><small>{detail}</small></div>"#
        ),
        ["tree", classes, filters, controls] => format!(
            r#"<div class="treegrid">
 <div class="map" id="map">
 <canvas id="canvas" aria-label="Passive tree, drag to move and use the wheel to zoom"></canvas>
 <div class="floatbar">{classes}</div><div class="keybar">{filters}</div>
 <div class="mapfoot">{controls}<span id="zoom"></span></div>
 <div class="tip" id="tip" hidden></div></div>
 <div class="panel treepanel" id="side"></div></div>"#
        ),
        ["pickup", slots, types, left, swap, right] => format!(
            r#"<div class="duel">
 <div class="duelSettings">
 <label>Gear slot<select id="pickSlot">{slots}</select></label>
 <label>Incoming damage<select id="pickKind">{types}</select></label>
 <label>Priority<select id="pickFocus"><option value="0.5">Balanced</option><option value="0.75">Damage</option><option value="0.25">Survival</option></select></label>
 </div>
 <div class="duelGrid">{left}<div class="switcher">{swap}</div>{right}</div>
 <div id="pickResult" aria-live="polite" aria-atomic="true"></div></div>"#
        ),
        ["itemcard", key, heading, buttons, placeholder, selector, editor] => format!(
            r#"<section class="itemFrame" id="frame{key}">
 <div class="frameHead"><b>{key}</b><span>{heading}</span>{buttons}</div>
 <div class="itemFacts" id="facts{key}"></div>
 <label class="pasteArea">Paste item {key}<textarea id="paste{key}" rows="2" maxlength="30000" spellcheck="false" placeholder="{placeholder}"></textarea></label>
 <div class="cardMenu">{selector}{editor}</div>
 <div id="edit{key}" hidden></div></section>"#
        ),
        ["outcome", code, message, offence, defence] => {
            let verdict = match *code {
                "1" => "Upgrade",
                "2" => "Downgrade",
                "3" => "Trade-off",
                _ => "No change",
            };
            let (prefix, warning) = if message.is_empty() {
                ("", String::new())
            } else {
                (
                    "Check first · ",
                    format!(r#"<p class="gold">{message}</p>"#),
                )
            };
            format!(
                r#"<div class="outcome"><div class="between"><h3>{prefix}{verdict}</h3><small>Current → Preview</small></div>
    <div class="impactPair">{offence}{defence}</div>{warning}</div>"#
            )
        }
        ["change", direction, icon, label, percent, before, after, amount, sub] => {
            let (class, arrow) = match *direction {
                "1" => ("good", "↑ "),
                "-1" => ("bad", "↓ "),
                _ => ("dim", ""),
            };
            let change = if amount.is_empty() {
                String::new()
            } else {
                format!(" <b>({amount})</b>")
            };
            let value = if arrow.is_empty() {
                "No change"
            } else {
                percent
            };
            format!(
                r#"<div class="gainCard {class}"><div class="row">{icon}{label}</div><strong>{arrow}{value}</strong>
    <div class="numline">{before} → {after}{change}</div><small>{sub}</small></div>"#
            )
        }
        ["overview", animation, class, name, details, controls, dps, hp] => format!(
            r#"<section class="hero">{animation}<div><div class="eyebrow">{class}</div>
 <h1>{name}</h1><p>{details}</p><div class="row">{controls}</div></div></section>
 <div class="metrics summaryMetrics">{dps}{hp}</div>"#
        ),
        ["slot", class, previous] => slot(class, previous).to_owned(),
        _ => panic!("Unknown view or arguments"),
    }
}
fn slot<'a>(class: &str, previous: &'a str) -> &'a str {
    let c = class.to_lowercase();
    if c.contains("ring") && !c.contains("earring") {
        return if previous.starts_with("Ring ") {
            previous
        } else {
            "Ring I"
        };
    }
    if c.contains("charm") {
        return if previous.starts_with("Charm ") {
            previous
        } else {
            "Charm I"
        };
    }
    let groups: &[(&str, &[&str])] = &[
        ("Body armour", &["body armour", "body armor"]),
        ("Helmet", &["helmet"]),
        ("Gloves", &["gloves"]),
        ("Boots", &["boots"]),
        ("Belt", &["belt"]),
        ("Amulet", &["amulet"]),
        (
            "Off hand",
            &["focus", "foci", "shield", "quiver", "buckler"],
        ),
        ("Jewel", &["jewel"]),
        ("Life flask", &["life flask"]),
        ("Mana flask", &["mana flask"]),
        (
            "Main hand",
            &[
                "wand", "staff", "staves", "sceptre", "bow", "mace", "axe", "sword", "dagger",
                "claw", "spear", "flail", "talisman",
            ],
        ),
    ];
    groups
        .iter()
        .find(|(_, keys)| keys.iter().any(|s| c.contains(s)))
        .map(|(n, _)| *n)
        .unwrap_or("")
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn items() {
        assert_eq!(slot("Rings", "Ring II"), "Ring II");
        assert_eq!(slot("Quivers", "Gloves"), "Off hand");
        assert_eq!(slot("Body Armours", "Ring I"), "Body armour");
        assert_eq!(slot("unknown", "Belt"), "");
    }
    #[test]
    fn trade() {
        assert!(template(&["outcome", "3", "", "x", "y"]).contains("Trade-off"));
    }
}
