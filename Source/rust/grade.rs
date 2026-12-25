//! Directional item grade. Symmetric relative change keeps swapping A and B
//! exactly reversible and permits zero damage without division by zero.
fn change(a: f64, b: f64) -> f64 {
    if a == b {
        0.
    } else {
        200. * (b - a) / (a.abs() + b.abs())
    }
}

#[no_mangle]
pub extern "C" fn grade(
    dps_a: f64,
    dps_b: f64,
    phys_a: f64,
    phys_b: f64,
    fire_a: f64,
    fire_b: f64,
    cold_a: f64,
    cold_b: f64,
    light_a: f64,
    light_b: f64,
    chaos_a: f64,
    chaos_b: f64,
    focus: usize,
    attack_weight: f64,
) -> *const f64 {
    let changes = [
        change(phys_a, phys_b),
        change(fire_a, fire_b),
        change(cold_a, cold_b),
        change(light_a, light_b),
        change(chaos_a, chaos_b),
    ];
    // Focused hits account for half the defence score. Otherwise use an even mix.
    let defense = match changes.get(focus) {
        Some(v) => 0.375 * v + 0.125 * changes.iter().sum::<f64>(),
        None => changes.iter().sum::<f64>() / 5.,
    };
    let damage = change(dps_a, dps_b);
    let w = attack_weight.clamp(0., 1.);
    let score = damage * w + defense * (1. - w);
    let tier = if score >= 10. {
        3.
    } else if score >= 5. {
        2.
    } else if score >= 0.05 {
        1.
    } else if score <= -5. {
        -2.
    } else if score <= -0.05 {
        -1.
    } else {
        0.
    };
    super::reply([tier, score, damage, defense])
}
#[cfg(test)]
mod tests {
    use super::*;
    fn score(d: f64, h: f64, focus: usize, w: f64) -> [f64; 4] {
        let p = grade(
            100., d, 100., 100., 100., h, 100., 100., 100., 100., 100., 100., focus, w,
        );
        unsafe { *p.cast::<[f64; 4]>() }
    }
    #[test]
    fn reversible() {
        assert_eq!(change(0., 0.), 0.);
        assert_eq!(change(0., 100.), 200.);
        assert_eq!(change(20., 40.), -change(40., 20.))
    }
    #[test]
    fn outcomes() {
        assert_eq!(score(100., 100., 5, 0.5)[0], 0.);
        assert_eq!(score(120., 100., 5, 0.5)[0], 2.);
        assert_eq!(score(50., 100., 5, 0.5)[0], -2.);
    }
    #[test]
    fn focus() {
        assert!(score(100., 140., 1, 0.5)[1] > score(100., 140., 5, 0.5)[1]);
        assert!(score(110., 60., 5, 0.75)[1] > 0.);
        assert!(score(110., 60., 5, 0.25)[1] < 0.);
    }
}
