//! Crimson Reaper calculation engine. Each call has value arguments, with
//! small, fixed output vectors copied by the browser before the next call.
mod atlas;
mod encounter;
mod grade;
mod view;
type F = f64;
fn pct(n: F) -> F {
    1.0 + n / 100.0
}
fn reduction(a: F, d: F) -> F {
    (a.max(0.0) / (a.max(0.0) + 10.0 * d.max(0.00001))).min(0.9)
}
fn resist(r: F, pen: F) -> F {
    1.0 - r.min((r - pen).max(0.0)) / 100.0
}

thread_local! {static RESULTS:std::cell::UnsafeCell<[F;48]>=const{std::cell::UnsafeCell::new([0.;48])};}
fn reply<const N: usize>(values: [F; N]) -> *const F {
    RESULTS.with(|cell| {
        // One synchronous, non-reentrant instance per browser thread.
        let dst = cell.get().cast::<F>();
        unsafe { std::ptr::copy_nonoverlapping(values.as_ptr(), dst, N) };
        dst
    })
}
#[no_mangle]
pub extern "C" fn pools(
    lvl: F,
    s: F,
    d: F,
    i: F,
    sp: F,
    dp: F,
    ip: F,
    hp: F,
    hp_pct: F,
    mp: F,
    mp_pct: F,
    es: F,
    es_pct: F,
) -> *const F {
    let [strength, dexterity, intelligence] = [
        (s * pct(sp)).floor(),
        (d * pct(dp)).floor(),
        (i * pct(ip)).floor(),
    ];
    let life = ((28. + 12. * (lvl - 1.) + strength * 2. + hp) * pct(hp_pct))
        .floor()
        .max(1.);
    let mana = ((34. + 4. * (lvl - 1.) + intelligence * 2. + mp) * pct(mp_pct))
        .floor()
        .max(0.);
    reply([
        strength,
        dexterity,
        intelligence,
        life,
        mana,
        (es * pct(es_pct)).floor().max(0.),
    ])
}
#[no_mangle]
pub extern "C" fn defence(
    life: F,
    es: F,
    arm: F,
    ar_pct: F,
    ev: F,
    ev_pct: F,
    block: F,
    bl_pct: F,
    avoidable: bool,
    accuracy: F,
    impact: F,
    fire: F,
    cold: F,
    light: F,
    chaos: F,
    frequency: F,
    kind: usize,
) -> *const F {
    let armour = (arm * pct(ar_pct)).max(0.);
    let evasion = (ev * pct(ev_pct)).max(0.);
    let block = (block * pct(bl_pct)).clamp(0., 50.);
    let evade = if avoidable {
        0.95 * evasion / (evasion + 4. * accuracy)
    } else {
        0.
    };
    let landed = if avoidable {
        (1. - block / 100.) * (1. - evade)
    } else {
        1.
    };
    let mut out = [0.; 36];
    out[..5].copy_from_slice(&[armour, evasion, block, evade, 1. - landed]);
    for (i, r) in [0., fire, cold, light, chaos].into_iter().enumerate() {
        let p = life + if i == 4 { es / 2. } else { es };
        let cap = if i == 0 {
            1. - reduction(armour, impact)
        } else {
            1. - (r / 100.).min(0.75)
        };
        let limit = if i == 0 {
            (10. * p).min((p + (p * p + 0.4 * p * armour).sqrt()) / 2.)
        } else {
            p / cap
        };
        let off = 6 + 5 * i;
        out[off..off + 5].copy_from_slice(&[limit, impact * cap, p / cap / landed, cap, p]);
        if i == kind {
            out[5] = impact * cap * landed * frequency;
        }
    }
    reply(out)
}
#[no_mangle]
pub extern "C" fn weighted(raw: F, physical: bool, arm: F, r: F, pen: F, chance: F, mult: F) -> F {
    let hit = |d: F| {
        d * if physical {
            1. - reduction(arm, d)
        } else {
            resist(r, pen)
        }
    };
    hit(raw) * (1. - chance) + hit(raw * mult) * chance
}
#[no_mangle]
pub extern "C" fn custom(
    base: F,
    inc: F,
    more: F,
    physical: bool,
    arm: F,
    r: F,
    pen: F,
    chance: F,
    mult: F,
    speed: F,
    time: F,
    hits: F,
    accuracy: F,
    extra: F,
) -> *const F {
    let raw = base * pct(inc).max(0.) * more;
    let hit = weighted(raw, physical, arm, r, pen, chance / 100., mult.max(0.)).max(0.);
    let uses = speed.max(0.) / time;
    reply([raw, hit, uses, hit * uses * hits * accuracy / 100. + extra])
}
// Integrate recent crit windows, pinned state and crit rolls per hit.
// Armour is nonlinear so mitigation precedes the weighted average.
#[no_mangle]
pub extern "C" fn spell(
    physical: F,
    cold: F,
    fire: F,
    light: F,
    chaos: F,
    gain: F,
    brutality: F,
    pin_gain: F,
    extra: F,
    cold_gain: F,
    as_cold: F,
    attune: bool,
    pure: bool,
    inc: F,
    recent_inc: F,
    long_inc: F,
    pin_inc: F,
    phys_inc: F,
    element: F,
    cold_inc: F,
    fire_inc: F,
    light_inc: F,
    chaos_inc: F,
    more: F,
    area: F,
    arm: F,
    pierce: bool,
    cold_res: F,
    pen: F,
    frozen_pierce: bool,
    fire_res: F,
    light_res: F,
    chaos_res: F,
    freeze: F,
    frozen_inc: F,
    quality: F,
    recent: F,
    long: F,
    pin: F,
    chance: F,
    mult: F,
    time: F,
    speed0: F,
    speed1: F,
    cooldown: F,
) -> *const F {
    let total = physical + cold + fire + light + chaos;
    let cold_base = (cold
        + (cold + fire + light) * cold_gain / 100.
        + total * (as_cold + if attune { 25. } else { 0. }) / 100.)
        * if brutality != 0. { 0.5 } else { 1. };
    let mut out = [0.; 7];
    for (rec, l, w, speed) in [
        (0., 0., 1. - long, speed0),
        (0., 1., long - recent, speed0),
        (1., 1., recent, speed1),
    ] {
        for (p, prob) in [(0., 1. - pin), (1., pin)] {
            for (cm, pc) in [(1., 1. - chance), (mult, chance)] {
                let k = inc + rec * recent_inc + l * long_inc + p * pin_inc;
                let ph = (physical + total * (gain + brutality + p * pin_gain) / 100.)
                    * pct(k + phys_inc)
                    * more
                    * area
                    * cm
                    * if pure { 1.3 } else { 1. };
                let taken = if pierce && p != 0. {
                    1.
                } else {
                    1. - reduction(arm, ph.max(0.01))
                };
                let mut parts = [ph * taken, 0., 0., 0., 0.];
                if !pure {
                    let other = if brutality != 0. { 0.5 } else { 1. }
                        * if attune { 0.5 } else { 1. }
                        * cm
                        * more
                        * area;
                    let cr = resist(cold_res, pen);
                    let base = cold_base * pct(k + cold_inc + element) * cm * more * area * cr;
                    let frozen = cold_base
                        * pct(k + cold_inc + element + frozen_inc)
                        * cm
                        * more
                        * area
                        * if frozen_pierce { 1. } else { cr }
                        * pct(quality);
                    parts[1] = base * (1. - freeze) + frozen * freeze;
                    parts[2] = fire * pct(k + element + fire_inc) * other * (1. - fire_res / 100.);
                    parts[3] =
                        light * pct(k + element + light_inc) * other * (1. - light_res / 100.);
                    parts[4] = (chaos + physical * extra / 100.)
                        * pct(k + chaos_inc)
                        * more
                        * area
                        * cm
                        * (1. - chaos_res / 100.);
                }
                let mut sum = 0.;
                for j in 0..5 {
                    let v = parts[j].max(0.);
                    sum += v;
                    out[j] += v * w * prob * pc;
                }
                let amt = sum * w * prob * pc;
                out[5] += amt;
                out[6] += amt / (time / speed).max(cooldown);
            }
        }
    }
    reply(out)
}
#[no_mangle]
pub extern "C" fn rotation(
    rotating: bool,
    hit: F,
    rate: F,
    uses: F,
    lc: F,
    mc: F,
    first: F,
    second: F,
    first_time: F,
    step_time: F,
    steps: F,
    land: F,
    delay: F,
    lc1: F,
    lc2: F,
    mc1: F,
    mc2: F,
    curse_l: F,
    curse_m: F,
    uptime: F,
) -> *const F {
    let volley = second * steps * land / 100.;
    let consume = if rotating {
        (2. * first).min(volley)
    } else {
        0.
    };
    let duration = if rotating {
        first_time + step_time * steps + delay
    } else {
        0.
    };
    let cycle = if rotating {
        (first + volley + consume) / duration
    } else {
        0.
    };
    let cost = |single: F, a: F, b: F, curse: F| {
        let drain = if rotating {
            (a + b * step_time * steps) / duration
        } else {
            single * uses
        };
        (drain + curse) * uptime / 100.
    };
    reply([
        consume,
        duration,
        cycle,
        cost(lc, lc1, lc2, curse_l),
        cost(mc, mc1, mc2, curse_m),
        (if cycle != 0. { cycle } else { rate }) * uptime / 100.,
        if cycle != 0. { first } else { hit },
    ])
}
#[no_mangle]
pub extern "C" fn recovery(
    single: F,
    leech_pct: F,
    amount: F,
    res: F,
    up: F,
    globe: F,
    double: F,
    eff: F,
    pickups: F,
    flat: F,
    life: F,
    regen_pct: F,
    mana: F,
    mana_pct: F,
    drain: F,
    mdrain: F,
) -> *const F {
    let leech = single.min(40000.) * leech_pct / 100. * pct(amount) * (1. - res / 100.) * up / 100.;
    let globe = globe * pct(double) * pct(eff) * pickups;
    let regen = flat + life * regen_pct / 100.;
    reply([
        leech,
        globe,
        regen,
        regen + leech + globe - drain,
        mana * pct(mana_pct) - mdrain,
    ])
}
#[no_mangle]
pub extern "C" fn compare(old_damage: F, new_damage: F, old_pool: F, new_pool: F) -> *const F {
    let delta = |a: F, b: F| if (a - b).abs() < 0.005 { 0. } else { b - a };
    let percent = |d: F, a: F| if a > 0. { 100. * d / a } else { 0. };
    let x = delta(old_damage, new_damage);
    let y = delta(old_pool, new_pool);
    let verdict = if x * y < 0. {
        3.
    } else if x > 0. || y > 0. {
        1.
    } else if x < 0. || y < 0. {
        2.
    } else {
        0.
    };
    reply([verdict, x, percent(x, old_damage), y, percent(y, old_pool)])
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn physical_crit() {
        assert_eq!(weighted(100., true, 1000., 0., 0., 0., 2.), 50.);
    }
    #[test]
    fn resistances() {
        assert_eq!(resist(-25., 30.), 1.25);
        assert_eq!(resist(10., 30.), 1.);
    }
    #[test]
    fn tradeoff() {
        assert_eq!(unsafe { *compare(2., 4., 6., 4.) }, 3.);
    }
}
