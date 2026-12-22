# Settings screen

Grouped rows mixing toggles, value pickers and drill-ins. Small section labels, values right-aligned.

![Settings screen, Start](/docs/screens/settings-1.png)
![Settings screen, After swipe down](/docs/screens/settings-2.png)
![Settings screen, After swipe down twice, A](/docs/screens/settings-3.png)
![Settings screen, After swipe down twice, A, swipe right](/docs/screens/settings-4.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

ROWS = [("DISPLAY",), ("Units", "units"), ("Refresh", "refresh"),
        ("LIGHTS & SOUND",), ("Light strip", "led"), ("Chime", "chime")]

def draw(d, st):
    y, k = 34, 0
    for row in ROWS:
        if len(row) == 1:
            d.text((12, y + 1), row[0], font=F(10), fill=0)
            y += 15
            continue
        on = k == st.focus
        ink = 1 if on else 0
        if on:
            d.rectangle((4, y, 395, y + 25), fill=0)
        d.text((14, y + 5), row[0], font=F(12), fill=ink)
        value = st.prefs[row[1]]
        if isinstance(value, bool):
            switch(d, 342, y + 4, value)          # Components > Toggles
        else:
            d.text((368, y + 5), str(value), font=F(12, True), fill=ink, anchor="ra")
        y += 27
        k += 1
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

// Same structure as the list: enum Row { Section(&str), Toggle(&str, bool), Choice(&str, String) }
// and one draw loop that advances y by 15 for sections and 27 for rows.
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- Your app’s own preferences (units, refresh interval, light strip use).

## Avoid

- Duplicating system settings the Lapis menu owns (Stealth, Wi-Fi).
