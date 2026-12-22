# Buttons & selection

Without a pointer, a button is a focus target. Show focus with full inversion; keep heavy outlines for the primary action.

![Buttons & selection, Inverted](/docs/screens/buttons-1.png)
![Buttons & selection, Outline](/docs/screens/buttons-2.png)
![Buttons & selection, Pill](/docs/screens/buttons-3.png)
![Buttons & selection, After swipe down twice, A](/docs/screens/buttons-4.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

def button(d, x, y, w, h, label, focused, font):
    d.rounded_rectangle((x, y, x + w - 1, y + h - 1), radius=4, outline=0, fill=0 if focused else 1)
    d.text((x + w / 2, y + h / 2), label, font=font, fill=1 if focused else 0, anchor="mm")

def draw(d, st):
    for i, label in enumerate(["Cancel", "Later", "Save"]):
        button(d, 20 + i * 126, 90, 110, 34, label, st.focus == i, F(16, True))
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

for (i, label) in ["Cancel", "Later", "Save"].iter().enumerate() {
    let on = st.focus == i;
    let r = Rectangle::new(Point::new(20 + 126 * i as i32, 90), Size::new(110, 34));
    let style = if on { PrimitiveStyle::with_fill(BinaryColor::On) } else { PrimitiveStyle::with_stroke(BinaryColor::On, 1) };
    RoundedRectangle::with_equal_corners(r, Size::new(4, 4)).into_styled(style).draw(&mut lcd)?;
    let ink = if on { BinaryColor::Off } else { BinaryColor::On };
    Text::with_alignment(label, r.center() + Point::new(0, 5), MonoTextStyle::new(&FONT_10X20, ink), Alignment::Center).draw(&mut lcd)?;
}
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- Inverted fill for the focused button.
- Name the hardware key when it is not obvious (A Save).

## Avoid

- More than 3 buttons in a row; use a list.
- A thin outline as the only focus cue.
