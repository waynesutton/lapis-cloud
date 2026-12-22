# Progress bar & ring

Determinate progress as a bar, ring or segments; a dithered remainder suggests a track without grey.

![Progress bar & ring, Bar](/docs/screens/progress-1.png)
![Progress bar & ring, Ring](/docs/screens/progress-2.png)
![Progress bar & ring, Segments](/docs/screens/progress-3.png)
![Progress bar & ring, A few seconds later](/docs/screens/progress-4.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

def bar(d, x, y, w, h, p):
    d.rectangle((x, y, x + w - 1, y + h - 1), outline=0)
    d.rectangle((x + 2, y + 2, x + 2 + round((w - 4) * p), y + h - 3), fill=0)

def ring(d, cx, cy, r, p, width=10):
    d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=0)        # track
    d.arc((cx - r, cy - r, cx + r, cy + r), -90, -90 + 360 * p, fill=0, width=width)
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

use embedded_graphics::primitives::Arc;
Rectangle::new(Point::new(22, 82), Size::new((356.0 * p) as u32, 16))
    .into_styled(PrimitiveStyle::with_fill(BinaryColor::On)).draw(&mut lcd)?;
Arc::with_center(Point::new(200, 105), 140, (-90.0f32).deg(), (360.0 * p).deg())
    .into_styled(PrimitiveStyle::with_stroke(BinaryColor::On, 10)).draw(&mut lcd)?;
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- Bar for linear tasks, ring around a number for timers.

## Avoid

- A percentage with no shape.
