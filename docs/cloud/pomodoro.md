# Pomodoro timer

Countdown, focus/pause state and session dots. Sediment Pomodoro adds falling sand while you focus and a tilt-driven sandbox on breaks (IMU).

![Pomodoro timer, Ring](/docs/screens/pomodoro-1.png)
![Pomodoro timer, Sand](/docs/screens/pomodoro-2.png)
![Pomodoro timer, After swipe down twice, A](/docs/screens/pomodoro-3.png)
![Pomodoro timer, After swipe down twice, A, swipe right, tap, hold](/docs/screens/pomodoro-4.png)
![Pomodoro timer, A few seconds later](/docs/screens/pomodoro-5.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

def draw(d, st):
    cx, cy, r = 110, 107, 88
    p = 1 - st.remaining / st.length
    d.arc((cx - r, cy - r, cx + r, cy + r), -90 + 360 * p, 270, fill=0, width=8)
    mm, ss = divmod(st.remaining, 60)
    d.text((cx, cy - 6), f"{mm:02d}:{ss:02d}", font=F(32, True), fill=0, anchor="mm")
    d.text((cx, cy + 22), "FOCUS" if st.running else "PAUSED", font=F(12, True), fill=0, anchor="mm")
    for i in range(4):
        x = 240 + i * 22
        d.ellipse((x - 7, 53, x + 7, 67), outline=0, fill=0 if i < st.sessions else 1)
# Persist st under ~/.local/state/<app>/ (Sediment Pomodoro does) so a restart resumes.
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

let label = format!("{:02}:{:02}", st.remaining / 60, st.remaining % 60);
Text::with_alignment(&label, Point::new(110, 112), MonoTextStyle::new(&FONT_10X20, BinaryColor::On), Alignment::Center).draw(&mut lcd)?;
Arc::with_center(Point::new(110, 107), 176, (-90.0f32 + 360.0 * p).deg(), (360.0f32 * (1.0 - p)).deg())
    .into_styled(PrimitiveStyle::with_stroke(BinaryColor::On, 8)).draw(&mut lcd)?;
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- A starts/pauses, hold resets; dots survive a reset.
- Light the strip when time is up (LedControl, while shown).

## Avoid

- Redrawing the countdown more than once a second unless animating.

## References

- [Dhwanit2501/pomodoro-app](https://github.com/Dhwanit2501/pomodoro-app)
