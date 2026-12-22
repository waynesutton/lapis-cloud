# Display & layout grid

The canvas every Lapis app gets: 400×240 landscape pixels, 1 bit each, a 4 px safe area, and the system status bar drawn over rows 215 to 239.

![Display & layout grid, Grid](/docs/screens/display-1.png)
![Display & layout grid, Safe area](/docs/screens/display-2.png)
![Display & layout grid, Zones](/docs/screens/display-3.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

W, H, SAFE, BAR_TOP = 400, 240, 4, 215   # GetCapabilities / GetChromeCapabilities

def draw(d, st):
    d.rectangle((SAFE, SAFE, W - SAFE - 1, BAR_TOP - SAFE - 1), outline=0)
    for x in range(0, W, 8):
        for y in range(0, BAR_TOP, 8):
            d.point((x, y), fill=0)

```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

let caps = manager.get_capabilities().await?; // size, stride, safe-area inset, status bar bounds
Rectangle::new(Point::new(4, 4), Size::new(392, 207))
    .into_styled(PrimitiveStyle::with_stroke(BinaryColor::On, 1))
    .draw(&mut lcd)?;
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- Lay out for x 4 to 395, y 4 to 210.
- Use an 8 px grid; header 0 to 30, body 36 to 186, hint row 192 to 210.

## Avoid

- Anything important in rows 215 to 239: the system bar covers it.
- Portrait layouts: frames are always 400×240 (no rotation in the window protocol).
