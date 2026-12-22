# Weather card

Big temperature, condition icon, five-slot forecast. Lapis Weather goes further: a dithered landscape that follows the sun, with type on a solid ink footer (the second variant is a nod to it).

![Weather card, Card](/docs/screens/weather-1.png)
![Weather card, Scene + footer](/docs/screens/weather-2.png)
![Weather card, After swipe down twice, A](/docs/screens/weather-3.png)
![Weather card, After swipe down twice, A, swipe right](/docs/screens/weather-4.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

def draw(d, st):
    d.text((10, 8), st.city, font=F(16, True), fill=0)
    d.text((10, 30), st.summary, font=F(12), fill=0)
    d.text((10, 44), f"{st.temp}°", font=F(56, True), fill=0)
    d.line((4, 138, 395, 138), fill=0)
    for i, slot in enumerate(st.hourly[:5]):
        x = 14 + i * 78
        d.text((x + 30, 143), slot.label, font=F(10), fill=0, anchor="mt")
        draw_icon(d, slot.icon, x + 20, 158)
        d.text((x + 30, 186), f"{slot.temp}°", font=F(12, True), fill=0, anchor="mt")
# Data: https://api.open-meteo.com/v1/forecast?latitude=..&longitude=..&current=temperature_2m,weather_code
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

Text::new(&st.city, Point::new(10, 22), MonoTextStyle::new(&FONT_10X20, BinaryColor::On)).draw(&mut lcd)?;
// FONT_10X20 is the largest built-in embedded-graphics font; for a 56 px numeral,
// blit pre-rendered digit bitmaps into the frame.
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- Ambient desk display; fetch every few minutes, redraw on change.
- Open-Meteo needs no API key (what Lapis Weather uses).

## Avoid

- Text straight over dithered sky.

## References

- [JohnLHolloway/lapis-weather](https://github.com/JohnLHolloway/lapis-weather)
