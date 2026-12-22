# Flight tracker

Nearby aircraft list and a detail card with route bar and telemetry, after Flight App’s LIST and DETAIL screens. Data here is made up.

![Flight tracker, List](/docs/screens/flight-1.png)
![Flight tracker, Detail](/docs/screens/flight-2.png)
![Flight tracker, After swipe down](/docs/screens/flight-3.png)
![Flight tracker, After swipe down twice, A](/docs/screens/flight-4.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

def draw_list(d, st):
    d.text((10, 8), "LIST", font=F(16, True), fill=0)
    for i, f in enumerate(st.flights[:5]):
        y = 34 + i * 35
        on = i == st.focus
        ink = 1 if on else 0
        if on:
            d.rectangle((4, y, 395, y + 33), fill=0)
        d.text((36, y + 2), f.callsign, font=F(16, True), fill=ink)
        d.text((36, y + 20), f"{f.type} · {f.route}", font=F(10), fill=ink)
        d.text((388, y + 3), f"{f.dist:.1f} mi", font=MONO12, fill=ink, anchor="ra")
# Flight App: six pages, swipe left/right, tilt (ai.pamir.Lapis1.Imu) to pick aircraft,
# installed as systemd --user services (deploy/ in the repo).
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

for (i, f) in st.flights.iter().take(5).enumerate() {
    let y = 34 + 35 * i as i32;
    let on = i == st.focus;
    if on { Rectangle::new(Point::new(4, y), Size::new(392, 34)).into_styled(PrimitiveStyle::with_fill(BinaryColor::On)).draw(&mut lcd)?; }
    let ink = if on { BinaryColor::Off } else { BinaryColor::On };
    Text::new(&f.callsign, Point::new(36, y + 16), MonoTextStyle::new(&FONT_10X20, ink)).draw(&mut lcd)?;
}
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- Nearest first; callsign bold, distance right-aligned in mono.
- Pause polling and map tiles while hidden (Flight App does).

## Avoid

- Re-dithering map tiles every frame.

## References

- [Dhwanit2501/flight-app](https://github.com/Dhwanit2501/flight-app)
