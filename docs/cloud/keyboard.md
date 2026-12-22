# Text input & keyboard

Use sensor swipes to enter a few characters in a screen app. For longer commands, [Pamir’s terminal guide](https://docs.pamir.ai/device/terminal) covers the on-screen keyboard and external keyboards.

![Text input & keyboard, Start](/docs/screens/keyboard-1.png)
![Text input & keyboard, After swipe down](/docs/screens/keyboard-2.png)
![Text input & keyboard, After swipe down twice, A](/docs/screens/keyboard-3.png)
![Text input & keyboard, After swipe down twice, A, swipe right](/docs/screens/keyboard-4.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

KEYS = "1234567890QWERTYUIOPASDFGHJKL<ZXCVBNM_.>"   # < backspace, _ space, > done

def draw(d, st):
    d.rectangle((10, 6, 389, 35), outline=0, width=2)
    d.text((18, 13), st.text + "_", font=F(12), fill=0)
    for r in range(4):
        for c in range(10):
            x, y = 10 + c * 38, 42 + r * 42
            on = (r, c) == (st.row, st.col)
            d.rounded_rectangle((x, y, x + 33, y + 37), radius=4, outline=0, fill=0 if on else 1)
            d.text((x + 17, y + 19), KEYS[r * 10 + c], font=F(12, True), fill=1 if on else 0, anchor="mm")
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

for r in 0..4 { for c in 0..10 {
    let on = (r, c) == (st.row, st.col);
    let cell = Rectangle::new(Point::new(10 + 38 * c, 42 + 42 * r), Size::new(34, 38));
    let style = if on { PrimitiveStyle::with_fill(BinaryColor::On) } else { PrimitiveStyle::with_stroke(BinaryColor::On, 1) };
    cell.into_styled(style).draw(&mut lcd)?;
} }
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- PINs and short names (16 chars or fewer).
- Presets over typing.

## Avoid

- Long-form typing on-device.
