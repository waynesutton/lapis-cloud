# Charts: sparkline & bars

Telemetry reads well in 1-bit: 2 px lines, solid bars, dotted gridlines, dithered areas. Fusion Pocket Dash and Flight App STATS use these patterns.

![Charts: sparkline & bars, Sparkline](/docs/screens/charts-1.png)
![Charts: sparkline & bars, Bars](/docs/screens/charts-2.png)
![Charts: sparkline & bars, Area](/docs/screens/charts-3.png)
![Charts: sparkline & bars, A few seconds later](/docs/screens/charts-4.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

def sparkline(d, box, values, lo=0, hi=100):
    x0, y0, x1, y1 = box
    n = len(values)
    pts = [(x0 + i * (x1 - x0) / (n - 1), y1 - (v - lo) / (hi - lo) * (y1 - y0)) for i, v in enumerate(values)]
    for g in range(5):
        gy = y1 - g * (y1 - y0) / 4
        for x in range(x0, x1, 3):
            d.point((x, gy), fill=0)                 # dotted gridline
    d.line(pts, fill=0, width=2)
    lx, ly = pts[-1]
    d.ellipse((lx - 4, ly - 4, lx + 4, ly + 4), fill=0)

def bars(d, box, values, hi=100):
    x0, y0, x1, y1 = box
    bw = (x1 - x0) / len(values)
    for i, v in enumerate(values):
        d.rectangle((x0 + i * bw, y1 - v / hi * (y1 - y0), x0 + i * bw + bw - 5, y1), fill=0)
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

use embedded_graphics::primitives::Polyline;
let pts: Vec<Point> = st.values.iter().enumerate()
    .map(|(i, v)| Point::new(10 + (i as i32 * 380) / 59, 200 - (*v as i32 * 150) / 100)).collect();
Polyline::new(&pts).into_styled(PrimitiveStyle::with_stroke(BinaryColor::On, 2)).draw(&mut lcd)?;
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- A dot on the latest value; label only the current number.

## Avoid

- More than two series: solid vs dithered is all you have.

## References

- [can970/fusion-pocket-dash](https://github.com/can970/fusion-pocket-dash)
