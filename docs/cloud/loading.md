# Loading states

Spinner, skeleton rows and bouncing dots. The panel is fast enough for small animations; keep them small and stop when hidden.

![Loading states, Spinner](/docs/screens/loading-1.png)
![Loading states, Skeleton](/docs/screens/loading-2.png)
![Loading states, Dots](/docs/screens/loading-3.png)
![Loading states, A few seconds later](/docs/screens/loading-4.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

import math
def spinner(d, cx, cy, t):
    head = int(t * 8) % 8
    for k in range(8):
        a = k * math.pi / 4
        age = (k - head) % 8
        r = 6 if age < 1 else 4 if age < 3 else 2
        x, y = cx + math.cos(a) * 26, cy + math.sin(a) * 26
        d.ellipse((x - r, y - r, x + r, y + r), fill=0)
# A timer task sets dirty = True ~10x a second; frames still go out only on frame_requested.
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

for k in 0..8u32 {
    let a = k as f32 * core::f32::consts::FRAC_PI_4;
    let age = (k + 8 - head) % 8;
    let dia = if age < 1 { 12 } else if age < 3 { 8 } else { 4 };
    let c = Point::new(200 + (a.cos() * 26.0) as i32, 95 + (a.sin() * 26.0) as i32);
    Circle::with_center(c, dia).into_styled(PrimitiveStyle::with_fill(BinaryColor::On)).draw(&mut lcd)?;
}
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- Spinner for short waits; skeleton rows while a list loads.

## Avoid

- Full-screen animation while waiting on the network.
- Animating while hidden (you get no frame requests anyway).
