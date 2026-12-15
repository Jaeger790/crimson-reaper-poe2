//! In-memory passive graph and semantic glyph selection.
use std::{
    cell::RefCell,
    collections::{HashMap, HashSet, VecDeque},
};
type Id = u32;
#[derive(Default)]
struct Graph {
    edges: HashMap<Id, Vec<Id>>,
    route: Vec<Id>,
    buf: Vec<Id>,
}
thread_local! {static GRAPH:RefCell<Graph>=RefCell::new(Graph::default());}
#[no_mangle]
pub extern "C" fn buffer(len: usize) -> *mut Id {
    GRAPH.with_borrow_mut(|g| {
        g.buf.resize(len, 0);
        g.buf.as_mut_ptr()
    })
}
#[no_mangle]
pub extern "C" fn connect(id: Id) {
    GRAPH.with_borrow_mut(|g| {
        g.edges.insert(id, g.buf.clone());
    })
}
impl Graph {
    fn trace(&mut self, id: Id) {
        self.route.clear();
        let known: HashSet<_> = self.buf.iter().copied().collect();
        if known.contains(&id) {
            return;
        }
        let mut q = VecDeque::from([id]);
        let mut next = HashMap::from([(id, 0)]);
        while let Some(node) = q.pop_front() {
            if let Some(adj) = self.edges.get(&node) {
                for &j in adj {
                    if known.contains(&j) {
                        let mut i = node;
                        while i != 0 {
                            self.route.push(i);
                            i = next[&i]
                        }
                        return;
                    }
                    if !next.contains_key(&j) && self.edges.contains_key(&j) {
                        next.insert(j, node);
                        q.push_back(j);
                    }
                }
            }
        }
    }
}
#[no_mangle]
pub extern "C" fn trace(id: Id) -> usize {
    GRAPH.with_borrow_mut(|g| {
        g.trace(id);
        g.route.len()
    })
}
#[no_mangle]
pub extern "C" fn route() -> *const Id {
    GRAPH.with_borrow(|g| g.route.as_ptr())
}

// Codes index the browser's palette. Prefer the named effect over secondary text.
fn classify(s: &str) -> usize {
    let keywords: &[(&str, usize)] = &[
        ("remnant", 44),
        ("immobilis", 27),
        ("impale", 45),
        ("extraction", 45),
        ("pierce", 15),
        ("piercing", 15),
        ("slow", 16),
        ("debuff", 23),
        ("decay", 18),
        ("fissure", 35),
        ("combo", 46),
        ("blade", 36),
        ("ballista", 24),
        ("impales", 45),
        ("corpse", 47),
        ("corpses", 47),
        ("shockwave", 35),
        ("chain", 48),
        ("fork", 48),
        ("taunt", 49),
        ("warcry", 49),
        ("mark ", 14),
        ("minion", 19),
        ("companion", 19),
        ("totem", 24),
        ("trap", 25),
        ("grenade", 25),
        ("flask", 22),
        ("charm", 22),
        ("ailment", 26),
        ("bleed", 20),
        ("poison", 18),
        ("energy shield", 8),
        ("resist", 12),
        ("critical", 13),
        ("accuracy", 14),
        ("block", 11),
        ("deflect", 11),
        ("evasion", 10),
        ("armour", 9),
        ("projectile", 15),
        ("bow", 15),
        ("stun", 27),
        ("pin buildup", 27),
        ("movement", 16),
        ("sprint", 16),
        ("dodge", 16),
        ("speed", 17),
        ("regenerat", 21),
        ("recoup", 21),
        ("leech", 21),
        ("recover", 21),
        ("curse", 23),
        ("hex", 23),
        ("strength", 2),
        ("dexterity", 3),
        ("intelligence", 4),
        ("attribute", 5),
        ("life", 6),
        ("blood", 6),
        ("mana", 7),
        ("spirit", 28),
        ("cold", 29),
        ("freeze", 29),
        ("chill", 29),
        ("ice ", 29),
        ("fire", 30),
        ("ignite", 30),
        ("flammab", 30),
        ("burn", 30),
        ("lightning", 31),
        ("shock", 31),
        ("electroc", 31),
        ("chaos", 18),
        ("wither", 18),
        ("elemental", 32),
        ("physical", 33),
        ("spell", 34),
        ("casting", 34),
        ("area", 35),
        ("attack", 36),
        ("melee", 36),
        ("sword", 36),
        ("strike", 36),
        ("mace", 36),
        ("axe", 36),
        ("spear", 36),
        ("weapon", 36),
        ("duration", 37),
        ("cooldown", 37),
        ("charge", 38),
        ("damage", 39),
        ("defence", 9),
        ("rage", 40),
        ("shapeshift", 41),
        ("skill", 42),
        ("effect", 42),
    ];
    keywords
        .iter()
        .find(|(k, _)| s.contains(k))
        .map(|x| x.1)
        .unwrap_or(43)
}
#[no_mangle]
pub extern "C" fn glyph(name_len: usize) -> usize {
    GRAPH.with_borrow(|g| {
        let text: String = g.buf.iter().filter_map(|x| char::from_u32(*x)).collect();
        let name = text.get(..name_len).unwrap_or("");
        let a = classify(name);
        if a == 43 || name.contains(" and ") {
            classify(&text)
        } else {
            a
        }
    })
}
#[no_mangle]
pub extern "C" fn radius(z: f64, rank: usize) -> f64 {
    let r = match rank {
        0 => 53.,
        1 => 60.,
        _ => 66.,
    };
    (z * r).clamp(3., r * 0.94)
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn shapes() {
        assert_eq!(classify("cast speed"), 17);
        assert_eq!(classify("energy shield"), 8);
    }
    #[test]
    fn shortest() {
        let mut g = Graph::default();
        g.buf = vec![1];
        g.edges = HashMap::from([(5, vec![3, 4]), (3, vec![2]), (4, vec![1]), (2, vec![1])]);
        g.trace(5);
        assert_eq!(g.route, vec![4, 5]);
    }
}
// Validate serialised routes, or reconnect the remaining graph after refund.
#[no_mangle]
pub extern "C" fn order(roots: usize, reconnect: bool) -> i32 {
    GRAPH.with_borrow_mut(|g| {
        g.route.clear();
        if roots > g.buf.len() {
            return -1;
        }
        let mut known: HashSet<_> = g.buf[..roots].iter().copied().collect();
        let mut left = g.buf[roots..].to_vec();
        loop {
            let before = left.len();
            if before == 0 {
                return g.route.len() as i32;
            }
            let mut bad = false;
            left.retain(|i| {
                if known.contains(i) {
                    bad = true;
                    return false;
                }
                let Some(adj) = g.edges.get(i) else {
                    bad = true;
                    return false;
                };
                if adj.iter().any(|j| known.contains(j)) {
                    known.insert(*i);
                    g.route.push(*i);
                    return false;
                }
                if !reconnect {
                    bad = true
                }
                true
            });
            if bad || left.len() == before {
                return -1;
            }
        }
    })
}
