# Slider / stepper

Swipe left/right to change a value, A to confirm. Ticks give scale without labels.

![Slider / stepper, Slider](/docs/screens/slider-1.png)
![Slider / stepper, Stepper](/docs/screens/slider-2.png)
![Slider / stepper, After swipe down](/docs/screens/slider-3.png)
![Slider / stepper, After swipe down twice, A](/docs/screens/slider-4.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

def slider(d, x, y, w, steps, value):
    d.rectangle((x, y, x + w, y + 3), fill=0)
    for i in range(steps + 1):
        tx = x + i * w // steps
        d.line((tx, y + 12, tx, y + (20 if i % 3 == 0 else 16)), fill=0)
    kx = x + value * w // steps
    d.rectangle((x, y - 2, kx, y + 5), fill=0)
    d.ellipse((kx - 10, y - 8, kx + 10, y + 12), fill=0)
    d.ellipse((kx - 6, y - 4, kx + 6, y + 8), fill=1)
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

let kx = 20 + 30 * st.value;
Circle::with_center(Point::new(kx, 102), 20).into_styled(PrimitiveStyle::with_fill(BinaryColor::On)).draw(&mut lcd)?;
Circle::with_center(Point::new(kx, 102), 12).into_styled(PrimitiveStyle::with_fill(BinaryColor::Off)).draw(&mut lcd)?;
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- Volume, refresh interval, focus length.

## Avoid

- More than ~20 steps: use a stepper with big jumps.
