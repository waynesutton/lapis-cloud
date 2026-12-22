# System dashboard

CPU, temperature, battery, fans and storage at a glance, gauge-first like Fusion Pocket Dash (and Pamir’s own OBD2 gauge demo on X). Values here are simulated.

![System dashboard, Start](/docs/screens/sysdash-1.png)
![System dashboard, A few seconds later](/docs/screens/sysdash-2.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

# Read values in a helper task every few seconds and set dirty = True.
# Interface names and properties: run "lapis hw battery" and "lapis hw thermal"
# (docs.pamir.ai/hardware/battery, /hardware/thermal); don't guess them.

def gauge(d, cx, cy, r, p):
    d.arc((cx - r, cy - r, cx + r, cy + r), 140, 400, fill=0, width=1)
    d.arc((cx - r, cy - r, cx + r, cy + r), 140, 140 + 260 * p, fill=0, width=12)

def draw(d, st):
    gauge(d, 100, 118, 82, st.cpu / 100)
    d.text((100, 100), f"{st.cpu:.0f}%", font=F(32, True), fill=0, anchor="mm")
    for i, (label, value) in enumerate(st.rows):
        d.text((242, 16 + i * 48), label, font=F(10), fill=0)
        d.text((242, 30 + i * 48), value, font=F(16, True), fill=0)
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

Arc::with_center(Point::new(100, 118), 164, 140.0f32.deg(), (260.0 * st.cpu / 100.0).deg())
    .into_styled(PrimitiveStyle::with_stroke(BinaryColor::On, 12)).draw(&mut lcd)?;
// Read battery and thermal values over D-Bus (zbus, or busctl); see "lapis hw battery".
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- One hero gauge plus 3 to 4 secondary values; swipe for more pages.

## Avoid

- Polling sensors faster than you redraw.

## References

- [can970/fusion-pocket-dash](https://github.com/can970/fusion-pocket-dash)
- [@pamir_ai OBD2 demo](https://x.com/pamir_ai/status/2130795709532078082)
