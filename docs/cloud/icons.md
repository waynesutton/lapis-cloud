# Icons

Draw in-app icons from primitives on a 16 px box with 2 px strokes. The app-switcher icon is a name from ListIcons().

![Icons, Set](/docs/screens/icons-1.png)
![Icons, Inverted](/docs/screens/icons-2.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

def icon_battery(d, x, y, pct):
    d.rectangle((x, y + 2, x + 16, y + 10), outline=0)
    d.rectangle((x + 17, y + 4, x + 18, y + 8), fill=0)
    d.rectangle((x + 2, y + 4, x + 2 + round(12 * pct), y + 8), fill=0)

# Switcher icon must be one of ListIcons():
icons = await manager.call_list_icons()
icon = "sun" if "sun" in icons else icons[0]
await manager.call_create_window("Weather", icon, daemon.fileno())
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

let names = manager.list_icons().await?;
let icon = AppWindowIcon::parse_exact("sun").unwrap_or(AppWindowIcon::Terminal);
let created = manager.create_window("Weather", icon).await?;
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

[Download Lapis One icons](/docs/device-icons)

## When to use

- Solid 16 px shapes; outlines only at 2 px.
- Window icon from ListIcons(): community apps pass sun, info, information and barPlot; the Rust example uses AppWindowIcon::Terminal.

## Avoid

- 1 px hairline icons.
- Hard-coding a window icon without checking ListIcons(): CreateWindow refuses unknown names.
