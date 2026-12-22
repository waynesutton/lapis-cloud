# Badges & chips

Small status labels: solid = needs attention, outline = informational, dotted = stale.

![Badges & chips](/docs/screens/badges-1.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

def badge(d, x, y, label, solid=True):
    w = d.textlength(label, font=F(12, True)) + 16
    d.rounded_rectangle((x, y, x + w, y + 19), radius=9, outline=0, fill=0 if solid else 1)
    d.text((x + 8, y + 3), label, font=F(12, True), fill=1 if solid else 0)
    return w
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

let w = 6 * label.len() as u32 + 16;
RoundedRectangle::with_equal_corners(Rectangle::new(Point::new(x, y), Size::new(w, 20)), Size::new(9, 9))
    .into_styled(PrimitiveStyle::with_fill(BinaryColor::On)).draw(&mut lcd)?;
Text::new(label, Point::new(x + 8, y + 14), MonoTextStyle::new(&FONT_6X10, BinaryColor::Off)).draw(&mut lcd)?;
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- Counts on icons and states in rows (LIVE, DONE, 3).

## Avoid

- More than two badge styles per screen.
