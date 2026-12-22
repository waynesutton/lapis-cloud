# Status bar & app header

Lapis draws the real status bar (menu, CPU chart, Wi-Fi, battery %) over rows 215 to 239 of every app; it is approximated here. Put time, Tailscale or connection state in your own header row.

![Status bar & app header, Light header](/docs/screens/statusbar-1.png)
![Status bar & app header, Inverted header](/docs/screens/statusbar-2.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

import time
def header(d, title):
    d.text((10, 7), title, font=F(16, True), fill=0)
    d.text((390, 7), time.strftime("%-I:%M"), font=F(16, True), fill=0, anchor="ra")
    d.line((4, 30, 395, 30), fill=0)
# Never draw at y >= 215: GetChromeCapabilities() returns (4, 0, 215, 400, 25)
# (safe-area inset, status bar x, y, width, height) per lapis-app-window-notes.
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

let style = MonoTextStyle::new(&FONT_10X20, BinaryColor::On);
Text::new("Agent Desk", Point::new(10, 22), style).draw(&mut lcd)?;
Text::with_alignment(&clock, Point::new(390, 22), style, Alignment::Right).draw(&mut lcd)?;
Line::new(Point::new(4, 30), Point::new(395, 30)).into_styled(PrimitiveStyle::with_stroke(BinaryColor::On, 1)).draw(&mut lcd)?;
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- A 24 to 30 px header: title left, time or state right.
- Show network/Tailscale state only when the app depends on it.

## Avoid

- Re-drawing battery and Wi-Fi: the system shows them.
- Drawing in rows 215 to 239.
