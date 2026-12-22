# Card game table

After Pocket Guandan: a fanned hand, lifted cards for selection, other seats’ plays beside their names, the last play in the middle.

![Card game table, Start](/docs/screens/cards-1.png)
![Card game table, After swipe down twice, A](/docs/screens/cards-2.png)
![Card game table, After swipe down twice, A, swipe right](/docs/screens/cards-3.png)
![Card game table, After swipe down twice, A, swipe right, tap, hold](/docs/screens/cards-4.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

def draw_hand(d, st):
    for i, card in enumerate(st.hand):
        x = 14 + i * 30
        y = 126 if i in st.lifted else 144
        on = i == st.cursor
        d.rounded_rectangle((x, y, x + 39, y + 61), radius=4, outline=0, fill=0 if on else 1)
        d.text((x + 5, y + 4), card.rank, font=F(12, True), fill=1 if on else 0)
# Pocket Guandan renders with Cairo; Pillow works the same way for this layout.
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

for (i, card) in st.hand.iter().enumerate() {
    let x = 14 + 30 * i as i32;
    let y = if st.lifted.contains(&i) { 126 } else { 144 };
    RoundedRectangle::with_equal_corners(Rectangle::new(Point::new(x, y), Size::new(40, 62)), Size::new(4, 4))
        .into_styled(PrimitiveStyleBuilder::new().fill_color(BinaryColor::Off).stroke_color(BinaryColor::On).stroke_width(1).build())
        .draw(&mut lcd)?;
}
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- Swipe to move, A to lift/drop a card, hold to play or clear.
- Multiplayer across devices (Pocket Guandan uses tailcat over Tailscale).

## Avoid

- Relying on suit colors.

## References

- [TianqiYe/pocket-guandan](https://github.com/TianqiYe/pocket-guandan)
