# Fleet / session monitor

Counts across the top, a session list with state badges below. Inspired by the Harmux fleet monitor shown on X (a third-party product; no public code). Data here is made up.

![Fleet / session monitor, Start](/docs/screens/fleet-1.png)
![Fleet / session monitor, After swipe down](/docs/screens/fleet-2.png)
![Fleet / session monitor, After swipe down twice, A](/docs/screens/fleet-3.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

def draw(d, st):
    for i, (label, value) in enumerate(st.counts):
        x = 4 + i * 98
        d.rectangle((x, 4, x + 93, 57), outline=0)
        d.text((x + 8, 10), label, font=F(10), fill=0)
        d.text((x + 8, 24), str(value), font=F(20, True), fill=0)
    for i, s in enumerate(st.sessions[:5]):
        y = 64 + i * 29
        on = i == st.focus
        if on:
            d.rectangle((4, y, 395, y + 26), fill=0)
        d.text((14, y + 6), s.name, font=F(12, True), fill=1 if on else 0)
        badge(d, 230, y + 5, s.state, solid=s.state == "RUNNING")   # Components > Badges
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

// Same pattern as Flight tracker: counters in a row of Rectangles, then a focus list.
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- Watching agents, CI jobs or servers from your desk.

## Avoid

- More than 4 counters.

## References

- [@useharmux on X](https://x.com/useharmux/status/2127994961169981599)
