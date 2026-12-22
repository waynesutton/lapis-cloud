# Shades & dithering

There are no greys. Fake them with ordered (Bayer) patterns for fills, or error diffusion for photos. Lapis Weather uses an 8×8 ordered dither; the DOOM port uses Atkinson.

![Shades & dithering, Bayer ramp](/docs/screens/shade-1.png)
![Shades & dithering, Gradient](/docs/screens/shade-2.png)
![Shades & dithering, Text on dither](/docs/screens/shade-3.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

from PIL import Image
BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

def shade(d, box, level):                 # 0 = white .. 16 = black
    x0, y0, x1, y1 = box
    for y in range(y0, y1):
        for x in range(x0, x1):
            d.point((x, y), fill=0 if BAYER4[(y & 3) * 4 + (x & 3)] < level else 1)

photo = Image.open("map.png").convert("L").convert("1")          # Floyd-Steinberg (default)
hard = Image.open("map.png").convert("L").convert("1", dither=Image.Dither.NONE)
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

const BAYER4: [u8; 16] = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
let px = (y0..y1).flat_map(|y| (x0..x1).map(move |x| (x, y))).map(|(x, y)| {
    let on = BAYER4[((y & 3) * 4 + (x & 3)) as usize] < level;
    Pixel(Point::new(x, y), if on { BinaryColor::On } else { BinaryColor::Off })
});
lcd.draw_iter(px)?;
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- Ordered dither for UI fills: stable between frames.
- Error diffusion for photos and maps, converted once and cached.

## Avoid

- Text over dither without a solid plate or 1 px halo.
- Error-diffusing moving content: it crawls.

## References

- [JohnLHolloway/lapis-weather](https://github.com/JohnLHolloway/lapis-weather)
- [K95M65/LapisOne_Doom](https://github.com/K95M65/LapisOne_Doom)
