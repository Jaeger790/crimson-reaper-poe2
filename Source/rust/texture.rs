// Build-time slate and copper texture with domain-warped ridged noise.
fn hash(x: i32, y: i32) -> f64 {
    let v = (x as u32).wrapping_mul(0x6193525d) ^ (y as u32).wrapping_mul(0xa31fa7d3);
    let n = (v ^ (v >> 13)).wrapping_mul(0x1b873593);
    (n ^ (n >> 15)) as f64 / u32::MAX as f64
}
fn noise(x: f64, y: f64) -> f64 {
    let (a, b) = (x.floor() as i32, y.floor() as i32);
    let smooth = |t: f64| t * t * (3. - 2. * t);
    let (u, v) = (smooth(x - x.floor()), smooth(y - y.floor()));
    let row = |j| hash(a, j) * (1. - u) + hash(a + 1, j) * u;
    row(b) * (1. - v) + row(b + 1) * v
}
fn fb(mut x: f64, mut y: f64) -> f64 {
    let (mut amp, mut total) = (0.5, 0.);
    for _ in 0..8 {
        total += amp * noise(x, y);
        (x, y) = (1.7 * x + 1.1 * y, 1.7 * y - 1.1 * x);
        amp *= 0.52;
    }
    total
}
fn main() {
    let mut bytes = b"P6\n1400 1000\n255\n".to_vec();
    for j in 0..1000 {
        for i in 0..1400 {
            let (x, y) = (i as f64 / 220., j as f64 / 220.);
            let n = fb(x, y);
            let k = fb(x + n * 2., y - n * 1.5);
            let f = fb(x + 2. * k, y - 2. * k);
            let ridge = (1. - (f - 0.48).abs() * 38.).max(0.).powi(3);
            let grain = hash(i, j);
            let base =
                7. + 16. * k * k + 7. * (grain - 0.5) + if grain > 0.9993 { 55. } else { 0. };
            let copper = (n - 0.36).max(0.) * (0.6 + ridge * 5.);
            let lapis = (k - 0.43).max(0.);
            for c in [
                base + 32. * copper,
                base + 16. * copper + 18. * lapis,
                base + 9. + 9. * copper + 38. * lapis,
            ] {
                bytes.push(c as u8)
            }
        }
    }
    std::fs::write(std::env::args().nth(1).unwrap(), bytes).unwrap();
}
