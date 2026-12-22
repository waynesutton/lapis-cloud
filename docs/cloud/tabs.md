# Tabs & pages

Swipe left/right between pages, like Flight App’s six screens and Fusion Pocket Dash’s gauges. Show position with tabs or page dots.

![Tabs & pages, Tabs](/docs/screens/tabs-1.png)
![Tabs & pages, Dots](/docs/screens/tabs-2.png)
![Tabs & pages, After swipe down twice, A, swipe right](/docs/screens/tabs-3.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

PAGES = ["PATH", "TRAFFIC", "LIST", "STATS"]

def draw_tabs(d, page):
    for i, name in enumerate(PAGES):
        x = 4 + i * 98
        on = i == page
        d.rectangle((x, 4, x + 95, 27), fill=0 if on else 1)
        if not on:
            d.line((x, 27, x + 95, 27), fill=0)
        d.text((x + 48, 16), name, font=F(12, True), fill=1 if on else 0, anchor="mm")
# SWIPE_RIGHT: page = (page + 1) % len(PAGES); SWIPE_LEFT: (page - 1) % len(PAGES)
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

for (i, name) in PAGES.iter().enumerate() {
    let on = i == st.page;
    let cell = Rectangle::new(Point::new(4 + 98 * i as i32, 4), Size::new(96, 24));
    if on { cell.into_styled(PrimitiveStyle::with_fill(BinaryColor::On)).draw(&mut lcd)?; }
    let ink = if on { BinaryColor::Off } else { BinaryColor::On };
    Text::with_alignment(name, cell.center() + Point::new(0, 3), MonoTextStyle::new(&FONT_6X10, ink), Alignment::Center).draw(&mut lcd)?;
}
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- 3 to 6 pages with one job each.
- Dots for long titles, tabs for up to 4 short names.

## Avoid

- Pages with no position indicator.

## References

- [Dhwanit2501/flight-app](https://github.com/Dhwanit2501/flight-app)
- [can970/fusion-pocket-dash](https://github.com/can970/fusion-pocket-dash)
