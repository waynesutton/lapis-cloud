# Toggles & checkboxes

On/off rows. A or FP flips the focused one; the knob position and fill both change, so it reads at a glance.

![Toggles & checkboxes, Switch](/docs/screens/toggles-1.png)
![Toggles & checkboxes, Checkbox](/docs/screens/toggles-2.png)
![Toggles & checkboxes, After swipe down](/docs/screens/toggles-3.png)
![Toggles & checkboxes, After swipe down twice, A](/docs/screens/toggles-4.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

def switch(d, x, y, on):
    d.rounded_rectangle((x, y, x + 43, y + 21), radius=10, outline=0, fill=0 if on else 1)
    cx = x + 33 if on else x + 11
    d.ellipse((cx - 7, y + 4, cx + 7, y + 18), fill=1 if on else 0)

def checkbox(d, x, y, on):
    d.rectangle((x, y, x + 17, y + 17), outline=0, width=2)
    if on:
        d.line([(x + 3, y + 9), (x + 7, y + 13), (x + 14, y + 4)], fill=0, width=2)
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

let track = RoundedRectangle::with_equal_corners(Rectangle::new(Point::new(x, y), Size::new(44, 22)), Size::new(10, 10));
let style = if on { PrimitiveStyle::with_fill(BinaryColor::On) } else { PrimitiveStyle::with_stroke(BinaryColor::On, 1) };
track.into_styled(style).draw(&mut lcd)?;
let kx = if on { x + 33 } else { x + 11 };
Circle::with_center(Point::new(kx, y + 11), 14)
    .into_styled(PrimitiveStyle::with_fill(if on { BinaryColor::Off } else { BinaryColor::On })).draw(&mut lcd)?;
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- Switch at the right of a list row.
- Checkbox for multi-select.

## Avoid

- ON/OFF text with no shape change.
