//! Discrete encounter model. Damage lands before a simultaneous cast.
use super::{reduction, F};
use std::cell::RefCell;
thread_local! {static FRAMES:RefCell<Vec<F>>=const{RefCell::new(Vec::new())};}
#[no_mangle]
pub extern "C" fn frames() -> *const F {
    FRAMES.with_borrow(|f| f.as_ptr())
}
#[no_mangle]
pub extern "C" fn fight(
    life: F,
    shield: F,
    mana: F,
    armour: F,
    res: F,
    hp: F,
    raw: F,
    kind: usize,
    interval: F,
    window: F,
    rotate: bool,
    duration: F,
    cycle: F,
    rate: F,
    uses: F,
    hit: F,
    duty: F,
    life_net: F,
    mana_net: F,
    life_diff: F,
    mana_diff: F,
) -> *const F {
    let rotating = rotate && duration > 0. && cycle > 0.;
    let step = if rotating {
        duration
    } else if rate > 0. {
        (if uses > 0. {
            1. / uses
        } else if hit > 0. {
            hit / rate
        } else {
            1.
        })
        .max(0.01)
    } else {
        F::INFINITY
    };
    let period = if duty > 0. { step / duty } else { F::INFINITY };
    let mitigation = if kind == 0 {
        reduction(armour, raw.max(0.01))
    } else {
        (res / 100.).min(0.75)
    };
    let landed = raw * (1. - mitigation);
    let cost = if kind == 4 { 2. } else { 1. };
    let mut life_rate = life_net;
    let mut mana_rate = mana_net;
    if !rotating && cycle > 0. && rate > 0. {
        life_rate += duty * life_diff;
        mana_rate += duty * mana_diff
    }
    let (mut t, mut h, mut e, mut m, mut enemy, mut loss, mut impact, mut hits, mut casts) =
        (0., life, shield, mana, hp, 0., 0., 0., 0.);
    let (mut incoming, mut outgoing) = (interval, period);
    let mut result = 5.;
    let length = FRAMES.with_borrow_mut(|f| {
        f.clear();
        macro_rules! record {
            ($code:expr) => {
                f.extend_from_slice(&[t, h, e, m, enemy, $code, hits, casts, loss, impact])
            };
        }
        record!(0.);
        for _ in 0..30000 {
            if t >= window {
                break;
            }
            let life_end = if life_rate < 0. {
                t + h / -life_rate
            } else {
                F::INFINITY
            };
            let mana_end = if mana_rate < 0. {
                t + m / -mana_rate
            } else {
                F::INFINITY
            };
            let end = window
                .min(incoming)
                .min(outgoing)
                .min(life_end)
                .min(mana_end);
            h = (h + (end - t) * life_rate).clamp(0., life);
            m = (m + (end - t) * mana_rate).clamp(0., mana);
            t = end;
            if t == life_end || t == mana_end {
                result = if t == life_end { 1. } else { 2. };
                record!(result);
                break;
            }
            if t == incoming {
                let absorbed = (e / cost).min(landed);
                e = (e - absorbed * cost).max(0.);
                h = (h - (landed - absorbed)).max(0.);
                hits += 1.;
                loss = landed;
                incoming = (hits + 1.) * interval;
                record!(3.);
                if h <= 0. {
                    result = 6.;
                    break;
                }
            }
            if t == outgoing {
                impact = if rotating { cycle } else { rate } * step;
                enemy = (enemy - impact).max(0.);
                casts += 1.;
                outgoing = (casts + 1.) * period;
                record!(4.);
                if enemy < 0.000001 {
                    result = 7.;
                    break;
                }
            }
            if t == window {
                record!(5.);
                break;
            }
        }
        f.len()
    });
    super::reply([
        result,
        t,
        landed,
        life_rate,
        mana_rate,
        step,
        period,
        if rotating { 1. } else { 0. },
        length as F,
    ])
}
